import type { ChoiceCard } from '@/components/forms/fields/choice-cards-field';
import type { StatusStyle } from '@/components/status-label';
import { ROLE_DESCRIPTIONS, ROLE_LABELS, STAFF_ROLES } from '@/lib/permissions';
import { MEMBER_STATUSES, type MemberStatus } from '../api/types';

export const TEAM_FACETS = ['role', 'status'] as const;

export const ROLE_CARDS: ChoiceCard[] = STAFF_ROLES.map((role) => ({
  value: role,
  label: ROLE_LABELS[role],
  description: ROLE_DESCRIPTIONS[role]
}));

export const ROLE_OPTIONS = STAFF_ROLES.map((value) => ({ value, label: ROLE_LABELS[value] }));

export const MEMBER_STATUS: Record<MemberStatus, StatusStyle> = {
  ACTIVE: { label: 'Active', icon: 'circleCheck', tone: 'success' },
  INVITED: { label: 'Invited', icon: 'clock', tone: 'info' },
  DEACTIVATED: { label: 'Deactivated', icon: 'circleX', tone: 'neutral' }
};

export const MEMBER_STATUS_OPTIONS = MEMBER_STATUSES.map((value) => ({
  value,
  label: MEMBER_STATUS[value].label
}));
