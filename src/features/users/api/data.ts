import 'server-only';
import { cache } from 'react';
import { toSearchParams } from '@/lib/api-client';
import { backendFetch } from '@/lib/server/backend';
import type { UserDetail, UserFilters, UsersResponse } from './types';

export const getUsers = (filters: UserFilters) =>
  backendFetch<UsersResponse>(`/admin/users?${toSearchParams(filters)}`);

/** Once per request: the page title and the page both need it. */
export const getUser = cache((id: string) =>
  backendFetch<UserDetail>(`/admin/users/${encodeURIComponent(id)}`)
);
