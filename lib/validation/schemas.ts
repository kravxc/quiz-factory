import { z } from 'zod';

// Answer validation
export const answerUpdateSchema = z.object({
  text: z.string().min(1, 'Answer text cannot be empty').max(500).optional(),
  isCorrect: z.boolean().optional(),
  imageUrl: z.string().url().nullable().optional(),
}).refine(data => Object.keys(data).length > 0, {
  message: 'At least one field must be provided'
});

// Question validation
export const questionUpdateSchema = z.object({
  text: z.string().min(1, 'Question text cannot be empty').max(1000).optional(),
  difficulty: z.number().int().min(1).max(5).optional(),
  imageUrl: z.string().url().nullable().optional(),
}).refine(data => Object.keys(data).length > 0, {
  message: 'At least one field must be provided'
});

// User answer validation
export const userAnswerSchema = z.object({
  questionId: z.string().uuid(),
  answerId: z.string().uuid(),
  isCorrect: z.boolean(),
  timeSpent: z.number().int().min(0),
});

// Attempt validation
export const attemptCreateSchema = z.object({
  quizId: z.string().uuid(),
  score: z.number().int().min(0),
  totalQuestions: z.number().int().min(1),
  userAnswers: z.array(userAnswerSchema).min(1),
});

export type AnswerUpdate = z.infer<typeof answerUpdateSchema>;
export type QuestionUpdate = z.infer<typeof questionUpdateSchema>;
export type UserAnswer = z.infer<typeof userAnswerSchema>;
export type AttemptCreate = z.infer<typeof attemptCreateSchema>;
