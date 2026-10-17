import { z } from 'zod';

export const evaluateAnswerSchema = z.object({
  questionId: z
    .string()
    .min(1, 'Question ID is required'),
  answerText: z
    .string()
    .min(1, 'Answer text is required')
    .max(10000)
    .trim(),
});
