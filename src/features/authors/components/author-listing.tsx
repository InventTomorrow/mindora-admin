import { dehydrate, HydrationBoundary, noop } from '@tanstack/react-query';
import { Suspense } from 'react';
import { DataTableSkeleton } from '@/components/data-table/data-table-skeleton';
import { getQueryClient } from '@/lib/query-client';
import { getListFilters } from '@/lib/searchparams';
import { getAuthors } from '../api/data';
import { authorQueries } from '../api/queries';
import { AuthorTable } from './author-table';

export function AuthorListing() {
  const filters = getListFilters();
  const queryClient = getQueryClient();
  void queryClient
    .query({ ...authorQueries.list(filters), queryFn: () => getAuthors(filters) })
    .catch(noop);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <Suspense fallback={<DataTableSkeleton columnCount={3} filterCount={1} />}>
        <AuthorTable />
      </Suspense>
    </HydrationBoundary>
  );
}
