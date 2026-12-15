import * as z from 'zod';

/** File types the AI can read, by extension, with the media types browsers give them. */
export const FILE_TYPES: Record<string, { label: string; mediaType: string }> = {
  pdf: { label: 'PDF', mediaType: 'application/pdf' },
  epub: { label: 'EPUB', mediaType: 'application/epub+zip' },
  txt: { label: 'text file', mediaType: 'text/plain' }
};

export const MAX_FILE_BYTES = 100 * 1024 * 1024;
/** In one go. More can be added while these are working. */
export const MAX_FILES = 50;

export const RIGHTS_MESSAGE = 'Confirm that you have the right to use these books';

export const extensionOf = (fileName: string) =>
  fileName.includes('.') ? (fileName.split('.').at(-1) ?? '').toLowerCase() : '';

export const importSchema = z.object({
  fileName: z
    .string()
    .trim()
    .min(1)
    .max(255, 'Give the file a shorter name')
    .refine((name) => Object.hasOwn(FILE_TYPES, extensionOf(name)), 'Use a PDF, EPUB or text file'),
  size: z.int().min(1, 'This file is empty').max(MAX_FILE_BYTES, 'This file is larger than 100 MB'),
  hasRights: z.literal(true, RIGHTS_MESSAGE)
});
export type ImportInput = z.infer<typeof importSchema>;

/** Why this file can't be uploaded, or null when it can. */
export function getFileProblem({ name, size }: { name: string; size: number }) {
  const result = importSchema.safeParse({ fileName: name, size, hasRights: true });
  return result.success ? null : result.error.issues[0].message;
}
