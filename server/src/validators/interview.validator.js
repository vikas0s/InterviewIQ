import { z } from 'zod';

export const createInterviewSchema = z.object({
  role: z
    .string()
    .min(2, 'Role is required')
    .max(100)
    .trim(),
  experienceLevel: z.enum(['student', '0-2', '3-5', '5+'], {
    errorMap: () => ({ message: 'Invalid experience level' }),
  }),
  interviewType: z.enum(['technical', 'behavioral', 'hr', 'mixed'], {
    errorMap: () => ({ message: 'Invalid interview type' }),
  }),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced'], {
    errorMap: () => ({ message: 'Invalid difficulty' }),
  }),
  questionCount: z
    .number()
    .int()
    .min(3, 'Minimum 3 questions')
    .max(20, 'Maximum 20 questions')
    .default(5),
  durationMinutes: z
    .number()
    .int()
    .min(5)
    .max(120)
    .default(30),
  jobDescription: z
    .string()
    .max(2000)
    .trim()
    .optional()
    .default(''),
  focusSkills: z
    .array(z.string().max(100))
    .max(10)
    .optional()
    .default([]),
  avoidTopics: z
    .array(z.string().max(100))
    .max(10)
    .optional()
    .default([]),
});

export const submitAnswerSchema = z.object({
  questionId: z
    .string()
    .min(1, 'Question ID is required'),
  answerText: z
    .string()
    .min(1, 'Answer text is required')
    .max(10000, 'Answer must not exceed 10000 characters')
    .trim(),
});
