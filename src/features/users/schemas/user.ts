import * as z from 'zod';

export const suspensionSchema = z.object({
  suspended: z.boolean(),
  reason: z
    .string()
    .trim()
    .max(500, 'Use 500 characters or fewer')
    .nullable()
    .transform((value) => value || null)
});

export type SuspensionInput = z.output<typeof suspensionSchema>;

const userFields = z.object({
  name: z.string().trim().min(2, 'Enter a name').max(100, 'Use 100 characters or fewer'),
  email: z.email('Enter a valid email address').transform((email) => email.toLowerCase())
});

/** Someone added by a dashboard user. They choose their own password from a link we email. */
export const userInputSchema = userFields.extend({ emailVerified: z.boolean() });
export const userUpdateSchema = userFields.partial();

export type UserFormValues = z.input<typeof userInputSchema>;
export type UserInput = z.output<typeof userInputSchema>;
export type UserUpdateInput = z.output<typeof userUpdateSchema>;
