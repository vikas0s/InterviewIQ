import { callGemini, parseGeminiJSON } from './gemini.service.js';
import researchService from './research.service.js';
import logger from '../utils/logger.js';

const SYSTEM_INSTRUCTION = `You are an expert technical interviewer, hiring manager, and coding problem architect. Your role is to design realistic, company-aligned interview questions and deterministic coding challenges.

Rules:
- Generate questions tailored to the target company, role, experience level, difficulty, and interview round.
- Never claim a question is guaranteed to be asked by the company.
- If verified public research sources are provided, use them as inspiration and mark groundingType as "public_report_grounded" ONLY when genuinely informed by those sources; otherwise mark groundingType as "ai_generated_likely".
- Never invent or fabricate source URLs. Only reference exact URLs from the provided research sources, if any.
- For coding questions, provide complete stdin/stdout specifications, constraints, examples, hints, and deterministic testCases (with exact stdin input and exact expectedOutput).
- CRITICAL: NEVER include the solution, algorithm implementation, or answer code inside questionText, examples, or anywhere in the response. Only describe the problem statement.
- Always respond with valid JSON.`;

const DEFAULT_STARTER_CODE = {
  javascript: `const fs = require('fs');\n\nfunction solve(input) {\n  // Write your solution here\n}\n\nconst input = fs.readFileSync(0, 'utf8').trim();\nconst output = solve(input);\nif (output !== undefined) console.log(output);`,
  python: `import sys\n\ndef solve(data):\n    # Write your solution here\n    pass\n\nif __name__ == '__main__':\n    data = sys.stdin.read().strip()\n    result = solve(data)\n    if result is not None:\n        print(result)`,
  java: `import java.util.*;\n\npublic class Main {\n    public static void solve(Scanner sc) {\n        // Write your solution here\n    }\n\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        solve(sc);\n    }\n}`,
  cpp: `#include <bits/stdc++.h>\nusing namespace std;\n\nvoid solve() {\n    // Write your solution here\n}\n\nint main() {\n    ios::sync_with_stdio(false);\n    cin.tie(nullptr);\n    solve();\n    return 0;\n}`,
  c: `#include <stdio.h>\n\nvoid solve() {\n    // Write your solution here\n}\n\nint main() {\n    solve();\n    return 0;\n}`,
};

/**
 * Generate a set of company- and round-specific interview questions using Gemini + real search grounding.
 */
async function generateQuestions({
  company = 'General',
  role,
  experienceLevel,
  interviewType,
  interviewRound = 'general',
  preferredLanguage = '',
  difficulty,
  questionCount,
  jobDescription = '',
  focusSkills = [],
  avoidTopics = [],
}) {
  // 1. Perform genuine backend search for company interview reports
  const researchSummary = await researchService.researchCompanyInterview({
    company,
    role,
    interviewRound,
  });

  // 2. Build prompt with research context & coding schema if needed
  const prompt = buildQuestionPrompt({
    company,
    role,
    experienceLevel,
    interviewType,
    interviewRound,
    preferredLanguage,
    difficulty,
    questionCount,
    jobDescription,
    focusSkills,
    avoidTopics,
    researchSummary,
  });

  try {
    const responseText = await callGemini(prompt, SYSTEM_INSTRUCTION, {
      json: true,
      temperature: 0.7,
      maxOutputTokens: 8192,
    });

    const parsed = parseGeminiJSON(responseText);
    const questions = validateQuestionResponse(parsed, {
      expectedCount: questionCount,
      difficulty,
      interviewType,
      interviewRound,
      researchSources: researchSummary.sources,
    });

    logger.info(
      `Generated ${questions.length} questions for ${company} - ${role} (${interviewType}/${interviewRound})`
    );

    return { questions, researchSummary };
  } catch (error) {
    logger.error('Failed to generate questions', { error: error.message });
    throw new Error(`Question generation failed: ${error.message}`);
  }
}

function buildQuestionPrompt({
  company,
  role,
  experienceLevel,
  interviewType,
  interviewRound,
  preferredLanguage,
  difficulty,
  questionCount,
  jobDescription,
  focusSkills,
  avoidTopics,
  researchSummary,
}) {
  const experienceMap = {
    student: 'a student or fresher with no full-time experience',
    fresher: 'a fresher / recent graduate with 0 years of experience',
    '0-1': 'an entry-level candidate with 0-1 years of experience',
    '0-2': 'a junior professional with 0-2 years of experience',
    '1-3': 'an engineer with 1-3 years of experience',
    '3-5': 'a mid-level professional with 3-5 years of experience',
    '5+': 'a senior professional with 5+ years of experience',
  };

  const isCodingFocus =
    interviewType === 'coding' ||
    ['online_assessment', 'coding_round', 'dsa'].includes(interviewRound);

  const isSqlRound = interviewRound === 'sql';
  const roundReadable = (interviewRound || 'general').replace(/_/g, ' ');

  let prompt = `Generate exactly ${questionCount} realistic interview questions.

Target Context:
- Target Company: ${company}
- Job Role: ${role}
- Experience Level: ${experienceMap[experienceLevel] || experienceLevel}
- Interview Type: ${interviewType}
- Interview Round: ${roundReadable}
- Difficulty Level: ${difficulty}
${preferredLanguage ? `- Preferred Programming Language: ${preferredLanguage}` : ''}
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

  if (researchSummary?.sources?.length > 0) {
    prompt += `\nVerified Public Interview Research Sources (Retrieved via ${researchSummary.searchProvider}):\n`;
    researchSummary.sources.forEach((s, idx) => {
      prompt += `[${idx + 1}] Title: ${s.title} | Date: ${s.publishedAt || 'N/A'} | URL: ${s.url}\n    Snippet: ${s.snippet}\n`;
    });
  } else {
    prompt += `\nNote: No live external source excerpts were retrieved for this query. Mark all questions with groundingType "ai_generated_likely".\n`;
  }

  if (isCodingFocus) {
    prompt += `
IMPORTANT: This is a CODING interview round. Every question (or at least majority for mixed) MUST have "questionType": "coding" and include complete "codingDetails" with stdin/stdout examples, constraints, and deterministic testCases.
Do NOT write any solution code anywhere. Keep testCases simple stdin strings and exact stdout strings (no trailing extra spaces).`;
  } else if (isSqlRound) {
    prompt += `
IMPORTANT: This is an SQL interview round. Include realistic company-style SQL questions ("questionType": "sql") with clear schema descriptions in questionText.`;
  } else if (interviewType === 'technical' || interviewType === 'mixed') {
    prompt += `
Include realistic ${company} questions matching the "${roundReadable}" round. For coding/DSA questions, set "questionType": "coding" and provide complete "codingDetails" (without solution code). For conceptual/architecture/behavioral questions, use "theory" or "hr".`;
  }

  prompt += `
Respond with a JSON object containing a "questions" array:
{
  "questions": [
    {
      "title": "Concise 3-7 word question title",
      "questionText": "Full clear question or problem statement",
      "questionType": "theory" | "coding" | "sql" | "hr",
      "category": "Topic/Category (e.g., 'Arrays & Hashing', 'React', 'System Design', 'SQL Joins', 'Leadership Principles')",
      "difficulty": "${difficulty}",
      "interviewRound": "${roundReadable}",
      "estimatedMinutes": 15,
      "expectedCompetency": "Core skill tested",
      "evaluationCriteria": ["Criterion 1", "Criterion 2", "Criterion 3"],
      "followUpDirection": "Follow-up direction for interviewer",
      "groundingType": "public_report_grounded" | "ai_generated_likely",
      "sourceIndices": [],
      "codingDetails": {
        "inputFormat": "Describe exact stdin format (only for coding questions)",
        "outputFormat": "Describe exact stdout format",
        "constraints": ["1 <= n <= 10^5"],
        "examples": [
          { "input": "4\\n2 7 11 15\\n9", "output": "0 1", "explanation": "nums[0] + nums[1] == 9" }
        ],
        "testCases": [
          { "input": "4\\n2 7 11 15\\n9", "expectedOutput": "0 1", "isSample": true },
          { "input": "3\\n3 2 4\\n6", "expectedOutput": "1 2", "isSample": true },
          { "input": "2\\n3 3\\n6", "expectedOutput": "0 1", "isSample": false }
        ],
        "hints": ["Consider using a hash map for O(n) lookup."]
      }
    }
  ]
}
Note: Only populate "codingDetails" when "questionType" is "coding". For "theory", "sql", or "hr", omit "codingDetails" or leave it empty. Only put 1-based indices into "sourceIndices" if the question genuinely connects to one of the numbered public sources above.`;

  return prompt;
}

function validateQuestionResponse(
  parsed,
  { expectedCount, difficulty, interviewType, interviewRound, researchSources = [] }
) {
  if (!parsed || !Array.isArray(parsed.questions)) {
    throw new Error('Invalid response format: expected { questions: [...] }');
  }

  const questions = parsed.questions.slice(0, expectedCount);
  const validTypes = ['theory', 'coding', 'sql', 'hr'];
  const validDifficulties = ['beginner', 'intermediate', 'advanced', 'easy', 'medium', 'hard'];

  return questions.map((q, i) => {
    if (!q.questionText || typeof q.questionText !== 'string') {
      throw new Error(`Question ${i + 1}: missing or invalid questionText`);
    }

    const defaultType =
      interviewType === 'coding' ||
      ['online_assessment', 'coding_round', 'dsa'].includes(interviewRound)
        ? 'coding'
        : interviewRound === 'sql'
        ? 'sql'
        : interviewType === 'hr'
        ? 'hr'
        : 'theory';

    const questionType = validTypes.includes(q.questionType) ? q.questionType : defaultType;
    const resolvedDiff = validDifficulties.includes(q.difficulty) ? q.difficulty : difficulty;

    // Validate genuine source links ONLY from verified retrieved sources
    const sourceLinks = [];
    if (Array.isArray(q.sourceIndices) && researchSources.length > 0) {
      for (const idx of q.sourceIndices) {
        const src = researchSources[Number(idx) - 1];
        if (src && src.url) {
          sourceLinks.push({
            title: src.title,
            url: src.url,
            publishedAt: src.publishedAt || '',
          });
        }
      }
    }

    const groundingType =
      q.groundingType === 'public_report_grounded' && sourceLinks.length > 0
        ? 'public_report_grounded'
        : 'ai_generated_likely';

    let codingDetails;
    if (questionType === 'coding') {
      const cd = q.codingDetails || {};
      const examples = Array.isArray(cd.examples)
        ? cd.examples.map((ex) => ({
            input: String(ex.input ?? ''),
            output: String(ex.output ?? ''),
            explanation: String(ex.explanation ?? ''),
          }))
        : [];

      let testCases = Array.isArray(cd.testCases)
        ? cd.testCases
            .filter((tc) => tc.expectedOutput !== undefined)
            .map((tc, idx) => ({
              input: String(tc.input ?? ''),
              expectedOutput: String(tc.expectedOutput ?? ''),
              isSample: typeof tc.isSample === 'boolean' ? tc.isSample : idx < 2,
            }))
        : [];

      if (testCases.length === 0 && examples.length > 0) {
        testCases = examples.map((ex) => ({
          input: ex.input,
          expectedOutput: ex.output,
          isSample: true,
        }));
      }

      // Always use clean boilerplate stubs so the candidate writes the solution themselves
      codingDetails = {
        inputFormat: String(cd.inputFormat || 'Standard input'),
        outputFormat: String(cd.outputFormat || 'Standard output'),
        constraints: Array.isArray(cd.constraints) ? cd.constraints.map(String) : [],
        examples,
        testCases,
        hints: Array.isArray(cd.hints) ? cd.hints.map(String) : [],
        starterCode: { ...DEFAULT_STARTER_CODE },
      };
    }

    return {
      title: (q.title || `${q.category || 'Interview'} Question ${i + 1}`).trim(),
      questionText: q.questionText.trim(),
      questionType,
      category: (q.category || 'General').trim(),
      difficulty: resolvedDiff,
      interviewRound: (q.interviewRound || interviewRound || 'general').replace(/_/g, ' '),
      estimatedMinutes: Number(q.estimatedMinutes) > 0 ? Number(q.estimatedMinutes) : 15,
      expectedCompetency: (q.expectedCompetency || '').trim(),
      evaluationCriteria: Array.isArray(q.evaluationCriteria) ? q.evaluationCriteria : [],
      followUpDirection: (q.followUpDirection || '').trim(),
      groundingType,
      sourceLinks,
      ...(codingDetails ? { codingDetails } : {}),
    };
  });
}

export default { generateQuestions };
