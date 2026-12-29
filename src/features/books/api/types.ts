import type { NamedRef, Paginated } from '@/lib/api-types';
import type { CategoryStatus } from '@/features/categories/api/types';

export const BOOK_STATUSES = [
  'DRAFT',
  'GENERATING',
  'IN_REVIEW',
  'CHANGES_REQUESTED',
  'APPROVED',
  'PUBLISHED',
  'ARCHIVED'
] as const;
export type BookStatus = (typeof BOOK_STATUSES)[number];

export const BOOK_INTAKES = ['FILE', 'TITLE_AUTHOR', 'SUMMARY', 'RESEARCH'] as const;
export type BookIntake = (typeof BOOK_INTAKES)[number];

export const BOOK_DIFFICULTIES = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'] as const;
export type BookDifficulty = (typeof BOOK_DIFFICULTIES)[number];

export type CategoryRef = NamedRef & { parentName: string | null; status: CategoryStatus };

/** What still stops this book from being published. Computed by the backend. */
export type ReadinessKey = 'PRIMARY_CATEGORY' | 'EVIDENCE' | 'RIGHTS';
export type ReadinessCheck = { key: ReadinessKey; ready: boolean };

export type BookVersion = {
  id: string;
  status: 'DRAFT' | 'REVIEW' | 'APPROVED' | 'PUBLISHED' | 'SUPERSEDED' | 'ARCHIVED';
  updatedAt: string;
};

export type Book = {
  id: string;
  slug?: string;
  title: string;
  subtitle: string | null;
  authors: NamedRef[];
  edition: string | null;
  isbn: string | null;
  language: string;
  coverUrl: string | null;
  coverColor?: string;
  isPremium?: boolean;
  rating?: number;
  ratingCount?: number;
  completedReaders?: number;
  description: string | null;
  difficulty: BookDifficulty | null;
  audience: string | null;
  readingMinutes: number | null;
  status: BookStatus;
  intake: BookIntake;
  primaryCategory: CategoryRef | null;
  secondaryCategories: CategoryRef[];
  tags: NamedRef[];
  assignedEditor: NamedRef | null;
  readiness: ReadinessCheck[];
  latestVersion?: BookVersion | null;
  revision: number;
  createdAt: string;
  updatedAt: string;
  updatedBy: NamedRef | null;
};

export type BookFilters = {
  page: number;
  pageSize: number;
  search?: string;
  status?: string;
  category?: string;
  language?: string;
  editor?: string;
  sort?: string;
};

export type BooksResponse = Paginated<Book>;

/** Choices for the filters and forms, so each screen makes one request for them. */
export type BookOptions = { editors: NamedRef[] };

export type DuplicateMatch = {
  id: string;
  slug?: string;
  title: string;
  authors: NamedRef[];
  edition: string | null;
  reason: 'ISBN' | 'TITLE_AUTHOR_EDITION';
};

export type TaxonomySuggestion = {
  primaryCategoryId: string | null;
  tagIds: string[];
  /** True while the AI module returns dummy records. */
  placeholder: boolean;
};
