import { z } from 'zod';

export const createInterviewSchema = z.object({
  company: z
    .string()
    .min(1)
    .max(100)
    .trim()
    .optional()
    .default('General'),
  role: z
    .string()
    .min(2, 'Role is required')
    .max(100)
    .trim(),
  experienceLevel: z.enum(['student', 'fresher', '0-1', '0-2', '1-3', '3-5', '5+'], {
    errorMap: () => ({ message: 'Invalid experience level' }),
  }),
  interviewType: z.enum(['technical', 'behavioral', 'hr', 'mixed', 'coding'], {
    errorMap: () => ({ message: 'Invalid interview type' }),
  }),
  interviewRound: z
    .enum([
      'general',
      'online_assessment',
      'coding_round',
      'technical_round',
      'dsa',
      'sql',
      'system_design',
      'hr',
    ])
    .optional()
    .default('general'),
  preferredLanguage: z
    .enum(['java', 'python', 'cpp', 'javascript', 'c', ''])
    .optional()
    .default(''),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced', 'easy', 'medium', 'hard'], {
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
    .max(15000, 'Answer must not exceed 15000 characters')
    .trim(),
  timeSpentSeconds: z
    .number()
    .min(0)
    .max(7200)
    .optional()
    .default(0),
});

export const runCodeSchema = z.object({
  questionId: z.string().min(1, 'Question ID is required'),
  language: z.enum(['java', 'python', 'cpp', 'javascript', 'c']),
  code: z.string().min(1, 'Code cannot be empty').max(30000),
  customInput: z.string().max(5000).optional(),
});

export const submitCodeSchema = z.object({
  questionId: z.string().min(1, 'Question ID is required'),
  language: z.enum(['java', 'python', 'cpp', 'javascript', 'c']),
  code: z.string().min(1, 'Code cannot be empty').max(30000),
  timeSpentSeconds: z.number().min(0).max(7200).optional().default(0),
});

export const followUpReplySchema = z.object({
  questionId: z.string().min(1, 'Question ID is required'),
  followUpQuestion: z.string().min(1, 'Follow-up question is required').max(1500).trim(),
  userReply: z.string().min(1, 'Your reply is required').max(5000).trim(),
});
