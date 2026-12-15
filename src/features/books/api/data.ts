import 'server-only';
import { cache } from 'react';
import { toSearchParams } from '@/lib/api-client';
import { backendFetch } from '@/lib/server/backend';
import type { Book, BookFilters, BookOptions, BooksResponse } from './types';

export const getBooks = (filters: BookFilters) =>
  backendFetch<BooksResponse>(`/admin/books?${toSearchParams(filters)}`);

export const getBookOptions = () => backendFetch<BookOptions>('/admin/books/options');

/** Once per request: the page title and the page both need it. */
export const getBook = cache((id: string) =>
  backendFetch<Book>(`/admin/books/${encodeURIComponent(id)}`)
);
