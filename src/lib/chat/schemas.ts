import { z } from 'zod';

export const chatHistoryTurnSchema = z.object({
  role: z.enum(['user', 'model']),
  content: z.string(),
});

export type ChatHistoryTurn = z.infer<typeof chatHistoryTurnSchema>;

export const chatOutputSchema = z.object({
  cannotAnswer: z.boolean(),
  reply: z.string(),
  topic: z.string().optional(),
});

export type ChatOutput = z.infer<typeof chatOutputSchema>;

export const NO_KB_REPLY =
  'No hotel information has been uploaded yet. Please ask an administrator to upload the hotel PDF.';

/** Shown when the KB has no answer; matches escalation UX copy in requirements. */
export const CANNOT_ANSWER_REPLY =
  "I'm sorry, I don't have that information right now.";
