import { apiClient, toSearchParams } from '@/lib/api-client';
import type { BookCreateInput, BookUpdateInput, BulkUpdateInput } from '../schemas/book';
import type { Book, BookFilters, BookOptions, BooksResponse } from './types';

const send = <T>(method: string, path: string, body?: unknown) =>
  apiClient<T>(`/admin/books${path}`, {
    method,
    body: body === undefined ? null : JSON.stringify(body)
  });

/** Set after the person confirms that this really is a separate book. */
type DuplicateChoice = { allowDuplicate?: true };

export const getBooks = (filters: BookFilters, signal?: AbortSignal) =>
  apiClient<BooksResponse>(`/admin/books?${toSearchParams(filters)}`, { signal });
export const getBook = (id: string) => apiClient<Book>(`/admin/books/${id}`);
export const getBookOptions = () => apiClient<BookOptions>('/admin/books/options');

export const createBook = (input: BookCreateInput & DuplicateChoice) =>
  send<Book>('POST', '', input);

export type BookSave = BookUpdateInput & DuplicateChoice & { id: string; revision: number };
export const updateBook = ({ id, ...change }: BookSave) => send<Book>('PATCH', `/${id}`, change);

export const publishBook = ({
  id,
  ...snapshot
}: {
  id: string;
  versionId: string;
  revision: number;
  updatedAt: string;
  confirmRights?: true;
}) => send<Book>('POST', `/${id}/publication`, snapshot);

export const bulkUpdateBooks = (input: BulkUpdateInput) =>
  send<{ updated: number }>('PATCH', '/bulk', input);
export const archiveBook = (id: string) => send<Book>('POST', `/${id}/archive`);
export const restoreBook = (id: string) => send<Book>('POST', `/${id}/restore`);
