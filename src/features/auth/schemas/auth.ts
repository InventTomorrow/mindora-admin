import { USER_ROLES } from '@/lib/permissions';
import * as z from 'zod';

export const signInSchema = z.object({
  email: z.email('Enter your work email'),
  password: z.string().min(1, 'Enter your password'),
  code: z.string().trim().min(6).max(64).optional(),
  enrollment: z.string().length(43).optional()
});

/** Mock backend only: sign in as a role, with no password to leak or forget. */
export const mockSignInSchema = z.object({ role: z.enum(USER_ROLES) });

export const MIN_PASSWORD_LENGTH = 12;

const fullName = z
  .string()
  .trim()
  .min(2, 'Enter your full name')
  .max(80, 'Use 80 characters or fewer');
export const inviteSignInSchema = signInSchema.pick({ password: true });
export const acceptInviteSchema = z.object({
  token: z.string().min(1),
  name: fullName.optional(),
  password: z.string().min(1, 'Enter a password').max(128, 'Use 128 characters or fewer')
});

export const emailLinkSchema = signInSchema.pick({ email: true });
export const emailTokenSchema = z.string().min(20).max(256);
const newPassword = z
  .string()
  .min(MIN_PASSWORD_LENGTH, `Use at least ${MIN_PASSWORD_LENGTH} characters`)
  .max(128, 'Use 128 characters or fewer');

export const resetPasswordSchema = z
  .object({
    password: newPassword,
    confirmation: z.string()
  })
  .refine(({ password, confirmation }) => password === confirmation, {
    path: ['confirmation'],
    message: 'Passwords don’t match'
  });

export const inviteSetupSchema = resetPasswordSchema.safeExtend({ name: fullName });

const inviteToken = emailTokenSchema.optional();
export const emailActionSchema = z.discriminatedUnion('action', [
  emailLinkSchema.extend({ action: z.literal('forgot-password'), inviteToken }),
  z.object({
    action: z.literal('reset-password'),
    token: emailTokenSchema,
    password: newPassword,
    inviteToken
  })
]);

export type EmailAction = z.infer<typeof emailActionSchema>;
