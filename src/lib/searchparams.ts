import { createSearchParamsCache, parseAsInteger, parseAsString } from 'nuqs/server';
import { getSortingStateParser } from '@/lib/data-table-parsers';
import type { ColumnSortItem } from '@/lib/data-table-types';

export const DEFAULT_PAGE_SIZE = 20;

/** Every list keeps its page, search, filters and sort in the address, under these names. */
export const searchParamsCache = createSearchParamsCache({
  page: parseAsInteger.withDefault(1),
  perPage: parseAsInteger.withDefault(DEFAULT_PAGE_SIZE),
  sort: getSortingStateParser().withDefault([]),
  name: parseAsString,
  lifeStatus: parseAsString,
  eraYear: parseAsString,
  status: parseAsString,
  role: parseAsString,
  category: parseAsString,
  language: parseAsString,
  editor: parseAsString,
  plan: parseAsString,
  source: parseAsString,
  delivery: parseAsString,
  biller: parseAsString,
  rating: parseAsString
});

/** The backend sorts by one field: `title.desc`. */
export function toSortParam([first]: ColumnSortItem[]) {
  return first && `${first.id}.${first.desc ? 'desc' : 'asc'}`;
}

/** Paging, search and sort for a server prefetch. Must match `useListFilters` in the browser. */
export function getListFilters() {
  return {
    page: searchParamsCache.get('page'),
    pageSize: searchParamsCache.get('perPage'),
    search: searchParamsCache.get('name') ?? undefined,
    sort: toSortParam(searchParamsCache.get('sort'))
  };
}
