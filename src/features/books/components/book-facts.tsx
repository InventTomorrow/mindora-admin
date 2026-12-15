import { FactList } from '@/components/fact-list';
import type { Book, CategoryRef } from '../api/types';
import { DIFFICULTY_LABELS, getLanguageLabel } from '../constants/options';

const nameOf = (category: CategoryRef) =>
  category.parentName ? `${category.parentName} › ${category.name}` : category.name;

/** The book's details for people who can't edit them. */
export function BookFacts({ book }: { book: Book }) {
  const facts: [string, string | null][] = [
    ['Subtitle', book.subtitle],
    ['Edition', book.edition],
    ['ISBN', book.isbn],
    ['Language', getLanguageLabel(book.language)],
    ['Main category', book.primaryCategory && nameOf(book.primaryCategory)],
    ['Additional categories', book.secondaryCategories.map(nameOf).join(', ')],
    ['Tags', book.tags.map((tag) => tag.name).join(', ')],
    ['Description', book.description],
    ['Difficulty', book.difficulty && DIFFICULTY_LABELS[book.difficulty]],
    ['Who it’s for', book.audience],
    ['Reading time', book.readingMinutes ? `${book.readingMinutes} minutes` : null],
    ['Assigned editor', book.assignedEditor?.name ?? null]
  ];

  return <FactList facts={facts} />;
}
