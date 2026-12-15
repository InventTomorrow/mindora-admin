import * as z from 'zod';

const MAX_NAME_LENGTH = 120;

export const authorInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Enter the author’s name')
    .max(MAX_NAME_LENGTH, `Use ${MAX_NAME_LENGTH} characters or fewer`),
  bio: z
    .string()
    .trim()
    .max(1000, 'Use 1,000 characters or fewer')
    .nullable()
    .transform((value) => value || null),
  websiteUrl: z
    .string()
    .trim()
    .nullable()
    .transform((value) => value || null)
    // Only http and https: this becomes a link, and a javascript: address would run as code
    .pipe(z.httpUrl('Enter a full web address, such as https://example.com').max(300).nullable())
});

export type AuthorFormValues = z.input<typeof authorInputSchema>;
export type AuthorInput = z.output<typeof authorInputSchema>;
