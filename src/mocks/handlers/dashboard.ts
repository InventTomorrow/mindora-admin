import type { DashboardSummary } from '@/features/overview/api/types';
import { getDb } from '../db';
import type { MockRoute } from '../http';

export const dashboardRoutes: MockRoute[] = [
  {
    method: 'GET',
    path: '/admin/dashboard',
    handle: (): DashboardSummary => {
      const { books, reviews } = getDb();
      const booksByStatus: DashboardSummary['booksByStatus'] = {};
      for (const { status } of books) {
        if (status !== 'ARCHIVED') booksByStatus[status] = (booksByStatus[status] ?? 0) + 1;
      }
      const ratings = reviews.filter((review) => review.status === 'VISIBLE');
      // As in the catalog seed, each sample review represents a completed read.
      const dailyActivity = Array.from({ length: 30 }, (_, i) => {
        const date = new Date(Date.now() - (29 - i) * 86_400_000).toISOString().slice(0, 10);
        const reads = reviews.filter((review) => review.createdAt.startsWith(date));
        return {
          date,
          readers: new Set(reads.map((read) => read.userId)).size,
          completions: reads.length
        };
      });
      const recent = reviews.filter((review) => review.createdAt >= dailyActivity[0].date);
      return {
        dailyActivity,
        mostPopularBooks: books
          .filter((book) => book.status !== 'ARCHIVED')
          .map(({ id, slug, title }) => ({
            id,
            slug,
            title,
            completedReaderCount: reviews.filter((review) => review.bookId === id).length
          }))
          .sort((a, b) => b.completedReaderCount - a.completedReaderCount)
          .slice(0, 5),
        booksByStatus,
        publishedBooks: booksByStatus.PUBLISHED ?? 0,
        ratingCount: ratings.length,
        averageRating: ratings.length
          ? ratings.reduce((sum, review) => sum + review.rating, 0) / ratings.length
          : 0,
        activeUsersLast30Days: new Set(recent.map((read) => read.userId)).size,
        completedReads: reviews.length
      };
    }
  }
];
