import { ApiError, toApiError } from '@/lib/api-error';
import { can, type Permission } from '@/lib/permissions';
import { backendFetch, requestBackend } from '@/lib/server/backend';
import { getSessionToken } from '@/lib/server/session';
import { cache } from 'react';
import 'server-only';
import type { EmailAction } from '../schemas/auth';
import type { CurrentUser, InvitePreview } from './types';

/** Resolve the staff session once, including when layouts and pages render in parallel. */
export const getUserForShell = cache(async () => {
  const token = await getSessionToken();
  if (!token) return { user: null, unavailable: false };

  const { status, body } = await requestBackend({
    path: '/admin/auth/me',
    token
  });
  if (status === 401) return { user: null, unavailable: false };
  if (status === 502 || status === 503 || status === 504) {
    return { user: null, unavailable: true };
  }
  if (status >= 400) throw toApiError(status, body);
  return { user: body as CurrentUser, unavailable: false };
});

/** Staff identity for permission checks. The shell handles unavailable and expired sessions. */
export async function getCurrentUser() {
  return (await getUserForShell()).user;
}

/** Whether to show a page at all. The server checks again on every request. */
export async function hasPermission(permission: Permission) {
  const user = await getCurrentUser();
  return user !== null && can(user.role, permission);
}

export function submitEmailAction({ action, ...body }: EmailAction) {
  return requestBackend({ method: 'POST', path: `/admin/auth/${action}`, body });
}

export async function findInvite(token: string | string[] | undefined) {
  if (typeof token !== 'string' || !/^[\w-]{20,256}$/.test(token)) return null;
  try {
    const invite = await backendFetch<InvitePreview>(`/admin/invites/${token}`);
    return { ...invite, token };
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}
