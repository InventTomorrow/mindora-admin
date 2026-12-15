import { dehydrate, HydrationBoundary, noop } from '@tanstack/react-query';
import { Suspense } from 'react';
import { DataTableSkeleton } from '@/components/data-table/data-table-skeleton';
import { getQueryClient } from '@/lib/query-client';
import { getListFilters, searchParamsCache } from '@/lib/searchparams';
import { getTeam } from '../api/data';
import { teamQueries } from '../api/queries';
import { TeamTable } from './team-table';

export function TeamListing() {
  const filters = {
    ...getListFilters(),
    role: searchParamsCache.get('role') ?? undefined,
    status: searchParamsCache.get('status') ?? undefined
  };
  const queryClient = getQueryClient();
  void queryClient
    .query({ ...teamQueries.list(filters), queryFn: () => getTeam(filters) })
    .catch(noop);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <Suspense fallback={<DataTableSkeleton columnCount={4} rowCount={6} filterCount={3} />}>
        <TeamTable />
      </Suspense>
    </HydrationBoundary>
  );
}
