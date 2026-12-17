import { apiClient, toSearchParams } from '@/lib/api-client';
import type { InviteInput } from '../schemas/team';
import type { MemberUpdate, TeamFilters, TeamMember, TeamResponse } from './types';

export const getTeam = (filters: TeamFilters, signal?: AbortSignal) =>
  apiClient<TeamResponse>(`/admin/team?${toSearchParams(filters)}`, { signal });

export const inviteMember = (input: InviteInput) =>
  apiClient<TeamMember>('/admin/team', { method: 'POST', body: JSON.stringify(input) });

export const updateMember = ({ id, change }: { id: string; change: MemberUpdate }) =>
  apiClient<TeamMember>(`/admin/team/${id}`, { method: 'PATCH', body: JSON.stringify(change) });

export const signOutMember = (id: string) =>
  apiClient<TeamMember>(`/admin/team/${id}/revoke-sessions`, { method: 'POST' });
