import { dehydrate, HydrationBoundary, noop } from '@tanstack/react-query';
import { Suspense } from 'react';
import { DataTableSkeleton } from '@/components/data-table/data-table-skeleton';
import { getCategories, getTags } from '@/features/categories/api/data';
import { categoryQueries, tagQueries } from '@/features/categories/api/queries';
import { managedOptionQueries } from '@/features/managed-options/api';
import { getManagedOptions } from '@/features/managed-options/data';
import { getQueryClient } from '@/lib/query-client';
import { getListFilters, searchParamsCache } from '@/lib/searchparams';
import { getBookOptions, getBooks } from '../api/data';
import { bookQueries } from '../api/queries';
import { toBookSort } from '../utils/book-sort';
import { BookTable } from './book-table';

export function BookListing() {
  const { sort, ...list } = getListFilters();
  const filters = {
    ...list,
    sort: toBookSort(sort),
    status: searchParamsCache.get('status') ?? undefined,
    category: searchParamsCache.get('category') ?? undefined,
    language: searchParamsCache.get('language') ?? undefined,
    editor: searchParamsCache.get('editor') ?? undefined
  };

  const queryClient = getQueryClient();
  void queryClient
    .query({
      ...managedOptionQueries.list('languages'),
      queryFn: () => getManagedOptions('languages')
    })
    .catch(noop);
  // Started together and streamed as each one arrives
  void queryClient
    .query({ ...bookQueries.list(filters), queryFn: () => getBooks(filters) })
    .catch(noop);
  void queryClient.query({ ...bookQueries.options(), queryFn: getBookOptions }).catch(noop);
  void queryClient.query({ ...categoryQueries.list(), queryFn: getCategories }).catch(noop);
  void queryClient.query({ ...tagQueries.list(), queryFn: getTags }).catch(noop);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <Suspense fallback={<DataTableSkeleton columnCount={6} filterCount={5} />}>
        <BookTable />
      </Suspense>
    </HydrationBoundary>
  );
}
