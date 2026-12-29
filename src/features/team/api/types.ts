import type { UserRole } from '@/lib/permissions';
import type { Paginated } from '@/lib/api-types';

export const MEMBER_STATUSES = ['ACTIVE', 'INVITED', 'DEACTIVATED'] as const;
export type MemberStatus = (typeof MEMBER_STATUSES)[number];

export type TeamMember = {
  id: string;
  /** Null until an invited person sets up their account. */
  name: string | null;
  email: string;
  role: UserRole;
  status: MemberStatus;
  lastActiveAt: string | null;
  activeSessions: number;
  /** Shown once when email delivery is unavailable. */
  invitePath?: string;
  emailQueued?: boolean;
  /** Mock backend only: stands in for the invite email. */
  previewInvitePath?: string;
};

export type TeamFilters = {
  page: number;
  pageSize: number;
  search?: string;
  role?: string;
  status?: string;
  sort?: string;
};

export type TeamResponse = Paginated<TeamMember>;
export type MemberUpdate = { role?: UserRole; status?: 'ACTIVE' | 'DEACTIVATED' };
