import type { StatusStyle } from '@/components/status-label';
import { USER_PLANS, USER_STATUSES, type UserPlan, type UserStatus } from '../api/types';

export const USER_FACETS = ['plan', 'status'] as const;

export const USER_STATUS: Record<UserStatus, StatusStyle> = {
  ACTIVE: { label: 'Active', icon: 'circleCheck', tone: 'success' },
  UNVERIFIED: { label: 'Not verified', icon: 'clock', tone: 'warning' },
  SUSPENDED: { label: 'Suspended', icon: 'circleX', tone: 'destructive' }
};

export const USER_PLAN_LABELS: Record<UserPlan, string> = { FREE: 'Free', PREMIUM: 'Premium' };

export const USER_STATUS_OPTIONS = USER_STATUSES.map((value) => ({
  value,
  label: USER_STATUS[value].label
}));
export const USER_PLAN_OPTIONS = USER_PLANS.map((value) => ({
  value,
  label: USER_PLAN_LABELS[value]
}));
