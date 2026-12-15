import * as z from 'zod';
import { STAFF_ROLES } from '@/lib/permissions';

export const inviteSchema = z.object({
  email: z.email('Enter a valid email address').transform((email) => email.toLowerCase()),
  role: z.enum(STAFF_ROLES, 'Choose a role')
});

export type InviteInput = z.infer<typeof inviteSchema>;

export const memberUpdateSchema = z
  .object({
    role: z.enum(STAFF_ROLES).optional(),
    status: z.enum(['ACTIVE', 'DEACTIVATED']).optional()
  })
  .refine((value) => value.role || value.status, 'Nothing to change');
