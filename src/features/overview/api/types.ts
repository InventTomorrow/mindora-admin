import type { BookStatus } from '@/features/books/api/types';

export type DashboardSummary = {
  dailyActivity: { date: string; readers: number; completions: number }[];
  mostPopularBooks: { id: string; slug?: string; title: string; completedReaderCount: number }[];
  activeUsersLast30Days: number;
  publishedBooks: number;
  completedReads: number;
  averageRating: number;
  ratingCount: number;
  booksByStatus: Partial<Record<BookStatus, number>>;
};
