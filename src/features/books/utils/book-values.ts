import type { Book } from '../api/types';
import type { BookFormValues } from '../schemas/book';

export const toFormValues = (book: Book): BookFormValues => ({
  title: book.title,
  coverUrl: book.coverUrl,
  subtitle: book.subtitle ?? '',
  authorIds: book.authors.map((author) => author.id),
  edition: book.edition ?? '',
  isbn: book.isbn ?? '',
  language: book.language,
  primaryCategoryId: book.primaryCategory?.id ?? '',
  secondaryCategoryIds: book.secondaryCategories.map((category) => category.id),
  tagIds: book.tags.map((tag) => tag.id),
  description: book.description ?? '',
  difficulty: book.difficulty ?? '',
  audience: book.audience ?? '',
  readingMinutes: book.readingMinutes ?? undefined,
  assignedEditorId: book.assignedEditor?.id ?? ''
});

export const FIELD_LABELS: Record<keyof BookFormValues, string> = {
  title: 'title',
  coverUrl: 'cover',
  subtitle: 'subtitle',
  authorIds: 'authors',
  edition: 'edition',
  isbn: 'ISBN',
  language: 'language',
  primaryCategoryId: 'main category',
  secondaryCategoryIds: 'additional categories',
  tagIds: 'tags',
  description: 'description',
  difficulty: 'difficulty',
  audience: 'audience',
  readingMinutes: 'reading time',
  assignedEditorId: 'assigned editor'
};

type FieldName = keyof BookFormValues;

/** Fields that differ between two sets of values. */
export const getChangedFields = (before: BookFormValues, after: BookFormValues) =>
  (Object.keys(FIELD_LABELS) as FieldName[]).filter(
    (key) => JSON.stringify(before[key] ?? null) !== JSON.stringify(after[key] ?? null)
  );

export const listFields = (fields: FieldName[]) =>
  new Intl.ListFormat('en').format(fields.map((field) => FIELD_LABELS[field]));

/** Puts only what this person changed on top of what someone else saved meanwhile. */
export function mergeEdits(base: BookFormValues, mine: BookFormValues, theirs: BookFormValues) {
  const edits = getChangedFields(base, mine).map((key) => [key, mine[key]]);
  return { ...theirs, ...(Object.fromEntries(edits) as Partial<BookFormValues>) };
}
