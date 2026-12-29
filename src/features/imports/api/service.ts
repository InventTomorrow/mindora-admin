import { apiClient } from '@/lib/api-client';
import type { ImportInput } from '../schemas/import';
import type { BookImport, ImportsResponse, StartedImport } from './types';

export const getImports = (signal?: AbortSignal) =>
  apiClient<ImportsResponse>('/admin/imports', { signal });

export const startImport = (input: ImportInput, signal?: AbortSignal) =>
  apiClient<StartedImport>('/admin/imports', {
    method: 'POST',
    body: JSON.stringify(input),
    signal
  });

export const completeImport = (id: string, signal?: AbortSignal) =>
  apiClient<BookImport>(`/admin/imports/${id}/complete`, { method: 'POST', signal });

export const retryImport = (id: string) =>
  apiClient<BookImport>(`/admin/imports/${id}/retry`, { method: 'POST' });

export const removeImport = (id: string) =>
  apiClient<void>(`/admin/imports/${id}`, { method: 'DELETE' });
