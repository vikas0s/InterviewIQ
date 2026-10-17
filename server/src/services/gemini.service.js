import getModel from '../config/gemini.js';
import logger from '../utils/logger.js';

const MAX_RETRIES = 3;
const BASE_DELAY_MS = 1000;
const REQUEST_TIMEOUT_MS = 30000;

/**
 * Call Gemini with retry logic and timeout.
 * @param {string} prompt - The prompt to send
 * @param {string} systemInstruction - System-level instruction
 * @param {Object} options - Additional options
 * @returns {string} The text response
 */
async function callGemini(prompt, systemInstruction = '', options = {}) {
  const model = getModel();
  let lastError;

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const generationConfig = {
        temperature: options.temperature || 0.7,
        maxOutputTokens: options.maxOutputTokens || 8192,
        responseMimeType: options.json ? 'application/json' : 'text/plain',
      };

      const contents = [{ role: 'user', parts: [{ text: prompt }] }];

      const requestOptions = {};
      if (systemInstruction) {
        requestOptions.systemInstruction = { parts: [{ text: systemInstruction }] };
      }

      const result = await Promise.race([
        model.generateContent({
          contents,
          generationConfig,
          ...requestOptions,
        }),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Request timed out')), REQUEST_TIMEOUT_MS)
        ),
      ]);

      const response = result.response;
      const text = response.text();

      if (!text || text.trim().length === 0) {
        throw new Error('Empty response from Gemini');
      }

      return text;
    } catch (error) {
      lastError = error;
      const isRetryable =
        error.message?.includes('429') ||
        error.message?.includes('503') ||
        error.message?.includes('timed out') ||
        error.message?.includes('RESOURCE_EXHAUSTED');

      if (isRetryable && attempt < MAX_RETRIES) {
        const delay = BASE_DELAY_MS * Math.pow(2, attempt - 1);
        logger.warn(`Gemini retry ${attempt}/${MAX_RETRIES} after ${delay}ms`, {
          error: error.message,
        });
        await new Promise((resolve) => setTimeout(resolve, delay));
        continue;
      }

      logger.error('Gemini API call failed', {
        attempt,
        error: error.message,
      });
      throw error;
    }
  }

  throw lastError;
}

/**
 * Parse JSON from Gemini response, handling markdown code blocks.
 */
function parseGeminiJSON(text) {
  let cleaned = text.trim();

  // Remove markdown code fences if present
  if (cleaned.startsWith('```json')) {
    cleaned = cleaned.slice(7);
  } else if (cleaned.startsWith('```')) {
    cleaned = cleaned.slice(3);
  }
  if (cleaned.endsWith('```')) {
    cleaned = cleaned.slice(0, -3);
  }
  cleaned = cleaned.trim();

  return JSON.parse(cleaned);
}

export { callGemini, parseGeminiJSON };
export default { callGemini, parseGeminiJSON };
