import * as z from 'zod';
import { REVIEW_STATUSES } from '../api/types';

export const moderationSchema = z.object({
  status: z.enum(REVIEW_STATUSES),
  reason: z
    .string()
    .trim()
    .max(500, 'Use 500 characters or fewer')
    .transform((reason) => reason || null)
    .nullish()
});
export type ModerationInput = z.input<typeof moderationSchema>;
