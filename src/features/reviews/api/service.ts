import { apiClient, toSearchParams } from '@/lib/api-client';
import type { ModerationInput } from '../schemas/review';
import type { Review, ReviewFilters, ReviewsResponse } from './types';

export const getReviews = (filters: ReviewFilters, signal?: AbortSignal) =>
  apiClient<ReviewsResponse>(`/admin/reviews?${toSearchParams(filters)}`, { signal });

export const moderateReview = ({ id, ...input }: ModerationInput & { id: string }) =>
  apiClient<Review>(`/admin/reviews/${id}`, { method: 'PATCH', body: JSON.stringify(input) });
