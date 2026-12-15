import type { StatusStyle } from '@/components/status-label';
import { REVIEW_STATUSES, type ReviewStatus } from '../api/types';

export const REVIEW_FACETS = ['rating', 'status'] as const;

export const REVIEW_STATUS: Record<ReviewStatus, StatusStyle> = {
  VISIBLE: { label: 'Shown', icon: 'eye', tone: 'neutral' },
  HIDDEN: { label: 'Hidden', icon: 'eyeOff', tone: 'warning' }
};

export const REVIEW_STATUS_OPTIONS = REVIEW_STATUSES.map((value) => ({
  value,
  label: REVIEW_STATUS[value].label
}));

export const RATING_OPTIONS = [5, 4, 3, 2, 1].map((stars) => ({
  value: String(stars),
  label: stars === 1 ? '1 star' : `${stars} stars`
}));
