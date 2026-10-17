import { callGemini, parseGeminiJSON } from './gemini.service.js';
import logger from '../utils/logger.js';

const SYSTEM_INSTRUCTION = `You are an expert technical interviewer and question designer for job interviews. Your role is to generate high-quality, realistic interview questions that accurately test candidates at different experience levels.

Rules:
- Generate questions appropriate for the specified role, experience level, and interview type.
- Vary question difficulty within the specified difficulty range.
- Include clear evaluation criteria for each question.
- For technical questions, focus on practical knowledge and problem-solving, not trivia.
- For behavioral questions, ask about specific situations, decisions, and outcomes.
- For HR questions, focus on motivation, culture fit, and professional goals.
- Never repeat questions within the same set.
- Always respond with valid JSON.`;

/**
 * Generate a set of interview questions using Gemini.
 */
async function generateQuestions({
  role,
  experienceLevel,
  interviewType,
  difficulty,
  questionCount,
  jobDescription = '',
  focusSkills = [],
  avoidTopics = [],
}) {
  const prompt = buildQuestionPrompt({
    role,
    experienceLevel,
    interviewType,
    difficulty,
    questionCount,
    jobDescription,
    focusSkills,
    avoidTopics,
  });

  try {
    const responseText = await callGemini(prompt, SYSTEM_INSTRUCTION, {
      json: true,
      temperature: 0.8,
    });

    const parsed = parseGeminiJSON(responseText);
    const questions = validateQuestionResponse(parsed, questionCount);

    logger.info(`Generated ${questions.length} questions for ${role} (${interviewType})`);
    return questions;
  } catch (error) {
    logger.error('Failed to generate questions', { error: error.message });
    throw new Error(`Question generation failed: ${error.message}`);
  }
}

function buildQuestionPrompt({
  role,
  experienceLevel,
  interviewType,
  difficulty,
  questionCount,
  jobDescription,
  focusSkills,
  avoidTopics,
}) {
  const experienceMap = {
    student: 'a student or fresher with no professional experience',
    '0-2': 'a junior professional with 0-2 years of experience',
    '3-5': 'a mid-level professional with 3-5 years of experience',
    '5+': 'a senior professional with 5+ years of experience',
  };

  const typeInstructions = {
    technical: 'Focus on technical concepts, coding problems, system design, and practical technical skills.',
    behavioral: 'Focus on past experiences, decision-making, teamwork, leadership, and handling challenges. Ask candidates to describe specific situations.',
    hr: 'Focus on career goals, motivation, culture fit, salary expectations, strengths/weaknesses, and professional development.',
    mixed: 'Include a balanced mix of technical, behavioral, and HR questions. Start with HR/behavioral to warm up, then move to technical.',
  };

  let prompt = `Generate exactly ${questionCount} interview questions for a ${role} position.

Candidate Profile:
- Experience Level: ${experienceMap[experienceLevel] || experienceLevel}
- Interview Type: ${interviewType}
- Difficulty Level: ${difficulty}

Interview Focus:
${typeInstructions[interviewType]}
`;

  if (jobDescription) {
    prompt += `\nJob Description Context:\n${jobDescription}\n`;
  }

  if (focusSkills.length > 0) {
    prompt += `\nSkills to Focus On: ${focusSkills.join(', ')}\n`;
  }

  if (avoidTopics.length > 0) {
    prompt += `\nTopics to Avoid: ${avoidTopics.join(', ')}\n`;
  }

  prompt += `
Respond with a JSON object containing a "questions" array. Each question object must have:
{
  "questions": [
    {
      "questionText": "The interview question",
      "category": "Category (e.g., 'JavaScript', 'System Design', 'Leadership', 'Communication')",
      "difficulty": "${difficulty}",
      "expectedCompetency": "What this question tests (e.g., 'Problem Solving', 'Technical Knowledge')",
      "evaluationCriteria": ["Criterion 1", "Criterion 2", "Criterion 3"],
      "followUpDirection": "Optional direction for a follow-up question"
    }
  ]
}

Ensure questions are practical, specific, and appropriate for the experience level. Do not include generic or trivially easy questions for experienced candidates.`;

  return prompt;
}

function validateQuestionResponse(parsed, expectedCount) {
  if (!parsed || !Array.isArray(parsed.questions)) {
    throw new Error('Invalid response format: expected { questions: [...] }');
  }

  const questions = parsed.questions.slice(0, expectedCount);

  return questions.map((q, i) => {
    if (!q.questionText || typeof q.questionText !== 'string') {
      throw new Error(`Question ${i + 1}: missing or invalid questionText`);
    }

    return {
      questionText: q.questionText.trim(),
      category: (q.category || 'General').trim(),
      difficulty: q.difficulty || 'intermediate',
      expectedCompetency: (q.expectedCompetency || '').trim(),
      evaluationCriteria: Array.isArray(q.evaluationCriteria) ? q.evaluationCriteria : [],
      followUpDirection: (q.followUpDirection || '').trim(),
    };
  });
}

export default { generateQuestions };
