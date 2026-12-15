import { apiClient } from '@/lib/api-client';
import type { PasswordInput, Preferences } from '../schemas/account';
import type { Account } from './types';

export const getAccount = () => apiClient<Account>('/admin/me');
export const updateProfile = (input: { name: string }) =>
  apiClient<Account>('/admin/me', { method: 'PATCH', body: JSON.stringify(input) });
export const changePassword = (input: PasswordInput) =>
  apiClient<Account>('/admin/me/password', { method: 'POST', body: JSON.stringify(input) });
export const endOtherSessions = () =>
  apiClient<Account>('/admin/me/revoke-other-sessions', { method: 'POST' });

export const getPreferences = () => apiClient<Preferences>('/admin/me/preferences');
export const updatePreferences = (input: Preferences) =>
  apiClient<Preferences>('/admin/me/preferences', { method: 'PUT', body: JSON.stringify(input) });
