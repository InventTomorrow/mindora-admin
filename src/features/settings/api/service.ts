import { apiClient } from '@/lib/api-client';
import type { Settings } from '../schemas/settings';

export const getSettings = () => apiClient<Settings>('/admin/settings');
export const updateSettings = (input: Settings) =>
  apiClient<Settings>('/admin/settings', { method: 'PUT', body: JSON.stringify(input) });
