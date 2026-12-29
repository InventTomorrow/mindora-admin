import 'server-only';
import { cache } from 'react';
import { redirect } from 'next/navigation';
import { toSearchParams } from '@/lib/api-client';
import { bookPath } from '@/lib/catalog-paths';
import { backendFetch } from '@/lib/server/backend';
import { orNotFound } from '@/lib/server/or-not-found';
import type { Book, BookFilters, BookOptions, BooksResponse } from './types';

export const getBooks = (filters: BookFilters) =>
  backendFetch<BooksResponse>(`/admin/books?${toSearchParams(filters)}`);

export const getBookOptions = () => backendFetch<BookOptions>('/admin/books/options');

/** Once per request: the page title and the page both need it. */
export const getBook = cache((id: string) =>
  backendFetch<Book>(`/admin/books/${encodeURIComponent(id)}`)
);

export async function getBookPage(
  locator: string,
  tab = '',
  searchParams?: Promise<Record<string, string | string[] | undefined>>
) {
  const book = await orNotFound(getBook(locator));
  if (book.slug && book.slug !== locator) {
    const query = new URLSearchParams();
    for (const [name, values] of Object.entries((await searchParams) ?? {})) {
      for (const value of Array.isArray(values) ? values : [values]) {
        if (value !== undefined) query.append(name, value);
      }
    }
    redirect(bookPath(book) + tab + (query.size ? `?${query}` : ''));
  }
  return book;
}
