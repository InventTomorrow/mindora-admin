import * as z from 'zod';
import { CATEGORY_STATUSES } from '../api/types';

export const toSlug = (name: string) =>
  name
    .normalize('NFKD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const emptyToNull = (value: string | null) => value || null;

export const categoryInputSchema = z.object({
  coverUrl: z
    .url({ protocol: /^https?$/ })
    .max(2048)
    .nullish(),
  name: z.string().trim().min(2, 'Enter a name').max(60, 'Use 60 characters or fewer'),
  slug: z
    .string()
    .trim()
    .min(2, 'Enter a slug')
    .max(60, 'Use 60 characters or fewer')
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and single hyphens'),
  description: z
    .string()
    .trim()
    .max(280, 'Use 280 characters or fewer')
    .nullable()
    .transform(emptyToNull),
  icon: z.string().nullable().transform(emptyToNull),
  parentId: z.string().nullable().transform(emptyToNull)
});

export type CategoryFormValues = z.input<typeof categoryInputSchema>;
export type CategoryInput = z.output<typeof categoryInputSchema>;

export const categoryUpdateSchema = categoryInputSchema
  .partial()
  .extend({ status: z.enum(CATEGORY_STATUSES).optional() });

export type CategoryUpdate = z.output<typeof categoryUpdateSchema>;

export const categoryOrderSchema = z.object({
  parentId: z.string().nullable(),
  orderedIds: z.array(z.string()).min(1)
});

export type CategoryOrder = z.infer<typeof categoryOrderSchema>;

export const tagInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Use at least 2 characters')
    .max(40, 'Use 40 characters or fewer')
    .transform((name) => name.toLowerCase())
});
