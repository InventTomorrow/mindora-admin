import { dehydrate, HydrationBoundary, noop } from '@tanstack/react-query';
import { Suspense } from 'react';
import { DataTableSkeleton } from '@/components/data-table/data-table-skeleton';
import { getQueryClient } from '@/lib/query-client';
import { getListFilters, searchParamsCache } from '@/lib/searchparams';
import { getUsers } from '../api/data';
import { userQueries } from '../api/queries';
import { UserTable } from './user-table';

export function UserListing() {
  const filters = {
    ...getListFilters(),
    plan: searchParamsCache.get('plan') ?? undefined,
    status: searchParamsCache.get('status') ?? undefined
  };
  const queryClient = getQueryClient();
  void queryClient
    .query({ ...userQueries.list(filters), queryFn: () => getUsers(filters) })
    .catch(noop);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <Suspense fallback={<DataTableSkeleton columnCount={5} filterCount={3} />}>
        <UserTable />
      </Suspense>
    </HydrationBoundary>
  );
}
