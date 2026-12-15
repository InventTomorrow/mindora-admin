import { dehydrate, HydrationBoundary, noop } from '@tanstack/react-query';
import { Suspense } from 'react';
import { DataTableSkeleton } from '@/components/data-table/data-table-skeleton';
import { getQueryClient } from '@/lib/query-client';
import { getListFilters, searchParamsCache } from '@/lib/searchparams';
import { getSubscriptions } from '../api/data';
import { subscriptionQueries } from '../api/queries';
import { SubscriptionTable } from './subscription-table';

export function SubscriptionListing() {
  const filters = {
    ...getListFilters(),
    status: searchParamsCache.get('status') ?? undefined,
    biller: searchParamsCache.get('biller') ?? undefined
  };
  const queryClient = getQueryClient();
  void queryClient
    .query({ ...subscriptionQueries.list(filters), queryFn: () => getSubscriptions(filters) })
    .catch(noop);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <Suspense fallback={<DataTableSkeleton columnCount={5} filterCount={3} />}>
        <SubscriptionTable />
      </Suspense>
    </HydrationBoundary>
  );
}
