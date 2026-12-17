import type { ChoiceCard } from '@/components/forms/fields/choice-cards-field';
import type { StatusStyle } from '@/components/status-label';
import {
  BOOK_DIFFICULTIES,
  BOOK_INTAKES,
  BOOK_STATUSES,
  type BookDifficulty,
  type BookIntake,
  type BookStatus,
  type ReadinessKey
} from '../api/types';

export const BOOK_FACETS = ['status', 'category', 'language', 'editor'] as const;

export const BOOK_STATUS: Record<BookStatus, StatusStyle> = {
  DRAFT: { label: 'Draft', icon: 'circleDashed', tone: 'neutral' },
  GENERATING: { label: 'Generating', icon: 'progress', tone: 'info' },
  IN_REVIEW: { label: 'In review', icon: 'clock', tone: 'warning' },
  CHANGES_REQUESTED: { label: 'Changes requested', icon: 'alertCircle', tone: 'warning' },
  APPROVED: { label: 'Approved', icon: 'checks', tone: 'info' },
  PUBLISHED: { label: 'Published', icon: 'circleCheck', tone: 'success' },
  ARCHIVED: { label: 'Archived', icon: 'archive', tone: 'neutral' }
};

export const BOOK_STATUS_OPTIONS = BOOK_STATUSES.map((value) => ({
  value,
  label: BOOK_STATUS[value].label
}));

/** Languages an experience can be written in. The final list is still to be agreed. */
export const LANGUAGE_OPTIONS = [
  { value: 'en', label: 'English' },
  { value: 'ar', label: 'Arabic' },
  { value: 'de', label: 'German' },
  { value: 'es', label: 'Spanish' },
  { value: 'fr', label: 'French' },
  { value: 'ur', label: 'Urdu' }
];

export const getLanguageLabel = (code: string) =>
  LANGUAGE_OPTIONS.find((option) => option.value === code)?.label ?? code;

export const DIFFICULTY_LABELS: Record<BookDifficulty, string> = {
  BEGINNER: 'Beginner',
  INTERMEDIATE: 'Intermediate',
  ADVANCED: 'Advanced'
};

export const DIFFICULTY_OPTIONS = BOOK_DIFFICULTIES.map((value) => ({
  value,
  label: DIFFICULTY_LABELS[value]
}));

export const INTAKE: Record<BookIntake, Omit<ChoiceCard, 'value'>> = {
  FILE: {
    label: 'The full book',
    description: 'You have a PDF, EPUB or text file and the right to use it.',
    icon: 'upload'
  },
  SUMMARY: {
    label: 'A summary or notes',
    description: 'You have written material about the book, not the book itself.',
    icon: 'post'
  },
  RESEARCH: {
    label: 'Approved research',
    description: 'You’ll work from sources you can cite, such as interviews or articles.',
    icon: 'search'
  },
  TITLE_AUTHOR: {
    label: 'Title and author only',
    description: 'You’ll add sources later. It can’t be published until you do.',
    icon: 'book'
  }
};

/** For books added by hand. A book with a file is uploaded instead. */
export const INTAKE_CARDS: ChoiceCard[] = BOOK_INTAKES.filter((value) => value !== 'FILE').map(
  (value) => ({
    value,
    ...INTAKE[value]
  })
);

export const READINESS: Record<ReadinessKey, { done: string; missing: string; short: string }> = {
  PRIMARY_CATEGORY: {
    done: 'Has an active main category',
    missing: 'Choose an active main category',
    short: 'main category'
  },
  EVIDENCE: {
    done: 'Has source material',
    missing: 'Add source material to back up the cards',
    short: 'source'
  },
  RIGHTS: {
    done: 'Rights approved',
    missing: 'Get the rights to the source approved',
    short: 'rights'
  }
};
