import 'server-only';
import { toSearchParams } from '@/lib/api-client';
import { backendFetch } from '@/lib/server/backend';
import type { ReviewFilters, ReviewsResponse } from './types';

export const getReviews = (filters: ReviewFilters) =>
  backendFetch<ReviewsResponse>(`/admin/reviews?${toSearchParams(filters)}`);
