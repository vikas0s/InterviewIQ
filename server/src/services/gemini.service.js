import getModel from '../config/gemini.js';
import env from '../config/env.js';
import logger from '../utils/logger.js';

const REQUEST_TIMEOUT_MS = 15000;

const getModelCandidates = () => {
  const candidates = [
    env.GEMINI_MODEL,
    'gemini-flash-lite-latest',
    'gemini-3-flash-preview',
    'gemini-3.1-flash-lite-preview',
    'gemini-flash-latest',
    'gemini-3.8-flash',
  ];
  return [...new Set(candidates.filter(Boolean))];
};

/**
 * Call Gemini with fast failover across models and per-request timeout.
 * @param {string} prompt - The prompt to send
 * @param {string} systemInstruction - System-level instruction
 * @param {Object} options - Additional options
 * @returns {string} The text response
 */
async function callGemini(prompt, systemInstruction = '', options = {}) {
  const modelCandidates = getModelCandidates();
  let lastError;

  const generationConfig = {
    temperature: options.temperature ?? 0.7,
    maxOutputTokens: options.maxOutputTokens || 8192,
    responseMimeType: options.json ? 'application/json' : 'text/plain',
  };

  const contents = [{ role: 'user', parts: [{ text: prompt }] }];

  const requestOptions = {};
  if (systemInstruction) {
    requestOptions.systemInstruction = { parts: [{ text: systemInstruction }] };
  }

  for (let i = 0; i < modelCandidates.length; i++) {
    const modelName = modelCandidates[i];
    const model = getModel(modelName);
    let timeoutId;

    try {
      const timeoutPromise = new Promise((_, reject) => {
        timeoutId = setTimeout(
          () => reject(new Error(`Request timed out on ${modelName}`)),
          REQUEST_TIMEOUT_MS
        );
      });

      const result = await Promise.race([
        model.generateContent({
          contents,
          generationConfig,
          ...requestOptions,
        }),
        timeoutPromise,
      ]);

      clearTimeout(timeoutId);

      const response = result.response;
      const text = response.text();

      if (!text || text.trim().length === 0) {
        throw new Error(`Empty response from ${modelName}`);
      }

      if (i > 0) {
        logger.info(`Gemini succeeded using fallback model: ${modelName}`);
      }

      return text;
    } catch (error) {
      clearTimeout(timeoutId);
      lastError = error;

      const msg = error.message || '';
      const isFailoverError =
        msg.includes('503') ||
        msg.includes('429') ||
        msg.includes('404') ||
        msg.includes('timed out') ||
        msg.includes('RESOURCE_EXHAUSTED') ||
        msg.includes('Empty response') ||
        msg.includes('high demand');

      if (isFailoverError && i < modelCandidates.length - 1) {
        logger.warn(`Gemini model ${modelName} unavailable/slow, failing over to next model`, {
          error: msg.slice(0, 160),
        });
        continue;
      }

      logger.error('Gemini API call failed', {
        model: modelName,
        error: msg,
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
