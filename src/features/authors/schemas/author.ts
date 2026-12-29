import * as z from 'zod';
import { imageUrlSchema } from '@/features/images/schemas/image-url';

const MAX_NAME_LENGTH = 120;
export const CURRENT_YEAR = new Date().getUTCFullYear();
const year = z
  .number()
  .int()
  .min(-5000)
  .max(CURRENT_YEAR)
  .refine((value) => value !== 0, 'Use a year before or after 1 CE; there is no year zero')
  .nullish();

export const authorInputSchema = z
  .object({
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
    eraStartYear: year,
    eraEndYear: year,
    isAlive: z.boolean().nullish(),
    nationality: z
      .string()
      .trim()
      .max(80)
      .nullish()
      .transform((value) => (value === '' ? null : value)),
    websiteUrl: z
      .string()
      .trim()
      .nullable()
      .transform((value) => value || null)
      // Only http and https: this becomes a link, and a javascript: address would run as code
      .pipe(z.httpUrl('Enter a full web address, such as https://example.com').max(300).nullable()),
    profileImageUrl: imageUrlSchema.nullish()
  })
  .refine(
    ({ eraStartYear, eraEndYear }) =>
      eraStartYear == null || eraEndYear == null || eraStartYear <= eraEndYear,
    {
      path: ['eraEndYear'],
      message: 'Enter an end year on or after the start year'
    }
  );

export type AuthorFormValues = z.input<typeof authorInputSchema>;
export type AuthorInput = z.output<typeof authorInputSchema>;
