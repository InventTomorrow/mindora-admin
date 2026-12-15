import type { Review, ReviewsResponse } from '@/features/reviews/api/types';
import { moderationSchema } from '@/features/reviews/schemas/review';
import { getDb, type ReviewRecord } from '../db';
import { listParam, notFound, paginate, parseBody, sortBy, type MockRoute } from '../http';

const permission = 'reviews.moderate' as const;

function toReview({ bookId, userId, ...review }: ReviewRecord): Review {
  const { books, users } = getDb();
  return {
    ...review,
    user: { id: userId, name: users.find((user) => user.id === userId)?.name ?? 'Deleted user' },
    book: { id: bookId, title: books.find((book) => book.id === bookId)?.title ?? 'Deleted book' }
  };
}

export const reviewRoutes: MockRoute[] = [
  {
    method: 'GET',
    path: '/admin/reviews',
    permission,
    handle: ({ query }): ReviewsResponse => {
      const search = query.get('search')?.trim().toLowerCase() ?? '';
      const statuses = listParam(query, 'status');
      const ratings = listParam(query, 'rating').map(Number);
      const bookId = query.get('bookId');
      const ofBook = getDb()
        .reviews.filter((review) => !bookId || review.bookId === bookId)
        .map(toReview);
      const matches = ofBook.filter(
        (review) =>
          `${review.text} ${review.user.name}`.toLowerCase().includes(search) &&
          (!statuses.length || statuses.includes(review.status)) &&
          (!ratings.length || ratings.includes(review.rating))
      );
      const visible = ofBook.filter((review) => review.status === 'VISIBLE');
      const fields = {
        rating: (review: Review) => review.rating,
        createdAt: (review: Review) => review.createdAt
      };
      return {
        ...paginate(sortBy(matches, query, fields, 'createdAt.desc'), query),
        visible: visible.length,
        average: visible.length
          ? visible.reduce((sum, review) => sum + review.rating, 0) / visible.length
          : null
      };
    }
  },
  {
    method: 'PATCH',
    path: '/admin/reviews/:id',
    permission,
    handle: ({ params, body }) => {
      const review = getDb().reviews.find(({ id }) => id === params.id);
      if (!review) throw notFound('review');
      const { status, reason } = parseBody(moderationSchema, body);
      Object.assign(review, {
        status,
        hiddenReason: status === 'HIDDEN' ? (reason ?? null) : null
      });
      return toReview(review);
    }
  }
];
