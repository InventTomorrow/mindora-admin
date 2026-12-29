import { apiClient, toSearchParams } from '@/lib/api-client';
import type { SuspensionInput, UserInput, UserUpdateInput } from '../schemas/user';
import type { PasswordLink, UserDetail, UserFilters, UsersResponse } from './types';

export const getUsers = (filters: UserFilters, signal?: AbortSignal) =>
  apiClient<UsersResponse>(`/admin/users?${toSearchParams(filters)}`, { signal });
export const getUser = (id: string) => apiClient<UserDetail>(`/admin/users/${id}`);

export const createUser = (input: UserInput) =>
  apiClient<UserDetail>('/admin/users', { method: 'POST', body: JSON.stringify(input) });
export const updateUser = ({ id, ...input }: UserUpdateInput & { id: string }) =>
  apiClient<UserDetail>(`/admin/users/${id}`, { method: 'PATCH', body: JSON.stringify(input) });
export const deleteUser = (id: string) =>
  apiClient<void>(`/admin/users/${id}`, { method: 'DELETE' });

export const verifyEmail = (id: string) =>
  apiClient<UserDetail>(`/admin/users/${id}/verify-email`, { method: 'POST' });
export const sendVerification = (id: string) =>
  apiClient<{ delivery: 'QUEUED' } | undefined>(`/admin/users/${id}/send-verification`, {
    method: 'POST'
  });
export const createPasswordLink = (id: string, sendEmail: boolean) =>
  apiClient<PasswordLink>(`/admin/users/${id}/password-link`, {
    method: 'POST',
    body: JSON.stringify({ sendEmail })
  });
export const revokeUserSessions = (id: string) =>
  apiClient<void>(`/admin/users/${id}/revoke-sessions`, { method: 'POST' });

export const setSuspension = ({ id, ...input }: SuspensionInput & { id: string }) =>
  apiClient<UserDetail>(`/admin/users/${id}/suspension`, {
    method: 'PATCH',
    body: JSON.stringify(input)
  });
