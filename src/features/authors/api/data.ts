import 'server-only';
import { cache } from 'react';
import { toSearchParams } from '@/lib/api-client';
import type { NamedRef } from '@/lib/api-types';
import { backendFetch } from '@/lib/server/backend';
import type { AuthorDetail, AuthorFilters, AuthorsResponse } from './types';

export const getAuthors = (filters: AuthorFilters) =>
  backendFetch<AuthorsResponse>(`/admin/authors?${toSearchParams(filters)}`);

export const getAuthorOptions = () => backendFetch<NamedRef[]>('/admin/authors/options');

/** Once per request: the page title and the page both need it. */
export const getAuthor = cache((id: string) =>
  backendFetch<AuthorDetail>(`/admin/authors/${encodeURIComponent(id)}`)
);
