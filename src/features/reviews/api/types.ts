import type { NamedRef, Paginated } from '@/lib/api-types';

export const REVIEW_STATUSES = ['VISIBLE', 'HIDDEN'] as const;
export type ReviewStatus = (typeof REVIEW_STATUSES)[number];

/** A reader's rating of a book, with the words they left beside it, if any. */
export type Review = {
  id: string;
  rating: number;
  text: string;
  status: ReviewStatus;
  /** Why a dashboard user hid it. Only dashboard users see this. */
  hiddenReason: string | null;
  createdAt: string;
  user: NamedRef;
  book: { id: string; title: string };
};

export type ReviewFilters = {
  page: number;
  pageSize: number;
  bookId: string;
  search?: string;
  status?: string;
  rating?: string;
  sort?: string;
};

/** The average counts only the reviews readers can see, as the app does. */
export type ReviewsResponse = Paginated<Review> & { average: number | null; visible: number };
