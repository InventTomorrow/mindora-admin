import { apiClient, toSearchParams } from '@/lib/api-client';
import type { NamedRef } from '@/lib/api-types';
import type { AuthorInput } from '../schemas/author';
import type { AuthorDetail, AuthorFilters, AuthorsResponse } from './types';

export const getAuthors = (filters: AuthorFilters, signal?: AbortSignal) =>
  apiClient<AuthorsResponse>(`/admin/authors?${toSearchParams(filters)}`, { signal });
export const getAuthor = (id: string) => apiClient<AuthorDetail>(`/admin/authors/${id}`);
export const getAuthorOptions = () => apiClient<NamedRef[]>('/admin/authors/options');
export const getNationalities = () =>
  apiClient<{ name: string; aliases: string[] }[]>('/admin/authors/nationalities');

export const createAuthor = (input: AuthorInput) =>
  apiClient<AuthorDetail>('/admin/authors', { method: 'POST', body: JSON.stringify(input) });
export const updateAuthor = ({ id, ...input }: AuthorInput & { id: string }) =>
  apiClient<AuthorDetail>(`/admin/authors/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input)
  });
export const deleteAuthor = (id: string) =>
  apiClient<void>(`/admin/authors/${id}`, { method: 'DELETE' });
