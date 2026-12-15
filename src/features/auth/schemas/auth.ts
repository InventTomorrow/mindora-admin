import * as z from 'zod';
import { STAFF_ROLES } from '@/lib/permissions';

export const signInSchema = z.object({
  email: z.email('Enter your work email'),
  password: z.string().min(1, 'Enter your password')
});

/** Mock backend only: sign in as a role, with no password to leak or forget. */
export const mockSignInSchema = z.object({ role: z.enum(STAFF_ROLES) });

export const MIN_PASSWORD_LENGTH = 12;

export const acceptInviteSchema = z.object({
  token: z.string().min(1),
  name: z.string().trim().min(2, 'Enter your full name').max(80, 'Use 80 characters or fewer'),
  password: z
    .string()
    .min(MIN_PASSWORD_LENGTH, `Use at least ${MIN_PASSWORD_LENGTH} characters`)
    .max(128, 'Use 128 characters or fewer')
});
