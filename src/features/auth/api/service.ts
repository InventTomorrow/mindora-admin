import { apiClient } from '@/lib/api-client';
import type { UserRole } from '@/lib/permissions';
import type { EmailAction } from '../schemas/auth';
import type { CurrentUser } from './types';

const post = <T>(path: string, body?: unknown) =>
  apiClient<T>(`/auth${path}`, { method: 'POST', body: JSON.stringify(body ?? {}) });

export const signIn = (credentials: { email: string; password: string }) =>
  post<CurrentUser>('/sign-in', credentials);

/** Mock backend only. */
export const signInAs = (role: UserRole) => post<CurrentUser>('/sign-in', { role });

export const signOut = () => post<void>('/sign-out');

export const acceptInvite = (input: { token: string; name?: string; password: string }) =>
  post<CurrentUser>('/accept-invite', input);

export const emailAction = (input: EmailAction) => post<void>('/email-action', input);
