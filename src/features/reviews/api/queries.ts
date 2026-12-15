import { mutationOptions, queryOptions } from '@tanstack/react-query';
import { getReviews, moderateReview } from './service';
import type { ReviewFilters } from './types';

export const reviewQueries = {
  all: () => ['reviews'] as const,
  list: (filters: ReviewFilters) =>
    queryOptions({
      queryKey: [...reviewQueries.all(), 'list', filters] as const,
      queryFn: ({ signal }) => getReviews(filters, signal)
    })
};

export const reviewMutations = {
  moderate: () => mutationOptions({ mutationFn: moderateReview })
};
