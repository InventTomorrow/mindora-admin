import 'server-only';
import { toSearchParams } from '@/lib/api-client';
import { backendFetch } from '@/lib/server/backend';
import type { TeamFilters, TeamResponse } from './types';

export const getTeam = (filters: TeamFilters) =>
  backendFetch<TeamResponse>(`/admin/team?${toSearchParams(filters)}`);
