import * as z from 'zod';
import { BOOK_DIFFICULTIES, BOOK_INTAKES } from '../api/types';

export const normalizeIsbn = (value: string) => value.replace(/[\s-]/g, '').toUpperCase();

export function isValidIsbn(value: string) {
  const isbn = normalizeIsbn(value);
  if (/^\d{13}$/.test(isbn)) {
    const sum = [...isbn].reduce((acc, digit, i) => acc + Number(digit) * (i % 2 ? 3 : 1), 0);
    return sum % 10 === 0;
  }
  if (/^\d{9}[\dX]$/.test(isbn)) {
    const sum = [...isbn].reduce((acc, c, i) => acc + (c === 'X' ? 10 : Number(c)) * (10 - i), 0);
    return sum % 11 === 0;
  }
  return false;
}

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Use ${max} characters or fewer`)
    .nullable()
    .transform((value) => value || null);

const optionalId = z
  .string()
  .nullable()
  .transform((value) => value || null);

const identity = {
  coverUrl: z
    .url({ protocol: /^https?$/ })
    .max(2048)
    .nullish(),
  title: z.string().trim().min(1, 'Enter the book’s title').max(200, 'Use 200 characters or fewer'),
  authorIds: z
    .array(z.string())
    .min(1, 'Choose at least one author')
    .max(10, 'Choose up to 10 authors'),
  edition: optionalText(60),
  isbn: z
    .string()
    .nullable()
    .refine((value) => !value?.trim() || isValidIsbn(value), 'Check the ISBN: it isn’t valid')
    .transform((value) => (value?.trim() ? normalizeIsbn(value) : null)),
  language: z.string().min(2, 'Choose a language'),
  primaryCategoryId: optionalId
};

export const bookCreateSchema = z.object({
  ...identity,
  intake: z.enum(BOOK_INTAKES, 'Choose how you’re adding this book')
});

export type BookCreateValues = z.input<typeof bookCreateSchema>;
export type BookCreateInput = z.output<typeof bookCreateSchema>;

export const bookUpdateSchema = z
  .object({
    ...identity,
    subtitle: optionalText(200),
    description: optionalText(2000),
    difficulty: z
      .enum(BOOK_DIFFICULTIES)
      .or(z.literal(''))
      .nullable()
      .transform((value) => value || null),
    audience: optionalText(200),
    readingMinutes: z
      .number()
      .int('Use whole minutes')
      .min(1, 'Use at least 1 minute')
      .max(6000, 'Use 6,000 minutes or fewer')
      .nullish()
      .transform((value) => value ?? null),
    assignedEditorId: optionalId,
    secondaryCategoryIds: z.array(z.string()).max(5, 'Choose up to 5 categories'),
    tagIds: z.array(z.string()).max(12, 'Choose up to 12 tags')
  })
  .refine(
    (book) =>
      !book.primaryCategoryId || !book.secondaryCategoryIds.includes(book.primaryCategoryId),
    {
      path: ['secondaryCategoryIds'],
      message: 'The main category can’t also be an additional one'
    }
  );

export type BookFormValues = z.input<typeof bookUpdateSchema>;
export type BookUpdateInput = z.output<typeof bookUpdateSchema>;

export const bulkUpdateSchema = z
  .object({
    ids: z.array(z.string()).min(1).max(100),
    primaryCategoryId: optionalId,
    addCategoryIds: z.array(z.string()),
    addTagIds: z.array(z.string())
  })
  .refine((v) => v.primaryCategoryId || v.addCategoryIds.length > 0 || v.addTagIds.length > 0, {
    path: ['primaryCategoryId'],
    message: 'Choose at least one change'
  });

export type BulkUpdateInput = z.output<typeof bulkUpdateSchema>;
