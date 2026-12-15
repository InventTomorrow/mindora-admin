import { apiClient } from '@/lib/api-client';
import type { StaffRole } from '@/lib/permissions';
import type { CurrentStaff } from './types';

const post = <T>(path: string, body?: unknown) =>
  apiClient<T>(`/auth${path}`, { method: 'POST', body: JSON.stringify(body ?? {}) });

export const signIn = (credentials: { email: string; password: string }) =>
  post<CurrentStaff>('/sign-in', credentials);

/** Mock backend only. */
export const signInAs = (role: StaffRole) => post<CurrentStaff>('/sign-in', { role });

export const signOut = () => post<void>('/sign-out');

export const acceptInvite = (input: { token: string; name: string; password: string }) =>
  post<CurrentStaff>('/accept-invite', input);
