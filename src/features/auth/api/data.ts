import 'server-only';
import { cache } from 'react';
import { toApiError } from '@/lib/api-error';
import { can, type Permission } from '@/lib/permissions';
import { backendFetch, requestBackend } from '@/lib/server/backend';
import { getSessionToken } from '@/lib/server/session';
import type { CurrentStaff, InvitePreview } from './types';

/** The signed-in person, or null when there is no valid session. Once per request. */
export const getCurrentStaff = cache(async (): Promise<CurrentStaff | null> => {
  const token = await getSessionToken();
  if (!token) return null;

  const { status, body } = await requestBackend({ path: '/admin/auth/me', token });
  if (status === 401) return null;
  if (status >= 400) throw toApiError(status, body);
  return body as CurrentStaff;
});

/** Whether to show a page at all. The server checks again on every request. */
export async function hasPermission(permission: Permission) {
  const staff = await getCurrentStaff();
  return staff !== null && can(staff.role, permission);
}

export const getInvite = (token: string) =>
  backendFetch<InvitePreview>(`/admin/invites/${encodeURIComponent(token)}`);
