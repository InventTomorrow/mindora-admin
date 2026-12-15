import * as z from 'zod';
import { MIN_PASSWORD_LENGTH } from '@/features/auth/schemas/auth';
import { NOTIFICATION_TOPICS } from '@/features/notifications/api/types';
import { CURRENCIES } from '@/lib/money';

export const profileSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name').max(100, 'Use 100 characters or fewer')
});

export const passwordInputSchema = z.object({
  currentPassword: z.string().min(1, 'Enter your current password').max(128),
  newPassword: z
    .string()
    .min(MIN_PASSWORD_LENGTH, `Use at least ${MIN_PASSWORD_LENGTH} characters`)
    .max(128, 'Use 128 characters or fewer')
});
export const passwordFormSchema = passwordInputSchema
  .extend({ confirmPassword: z.string() })
  .refine((v) => v.newPassword === v.confirmPassword, {
    path: ['confirmPassword'],
    message: 'The two passwords don’t match'
  })
  .refine((v) => v.newPassword !== v.currentPassword, {
    path: ['newPassword'],
    message: 'Choose a password you aren’t using now'
  });

/** Staff only get in-app messages and email; there is no staff phone app to push to. */
export const STAFF_CHANNELS = ['IN_APP', 'EMAIL'] as const;
const channels = z.array(z.enum(STAFF_CHANNELS));

export const preferencesSchema = z.object({
  /** Where new invoices start. Null follows the business currency in Settings. */
  currency: z.enum(CURRENCIES).nullable(),
  notifications: z.object(
    Object.fromEntries(NOTIFICATION_TOPICS.map((topic) => [topic, channels])) as Record<
      (typeof NOTIFICATION_TOPICS)[number],
      typeof channels
    >
  )
});

export type PasswordInput = z.infer<typeof passwordInputSchema>;
export type Preferences = z.infer<typeof preferencesSchema>;
