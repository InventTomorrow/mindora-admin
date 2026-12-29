import { dehydrate, HydrationBoundary, noop } from '@tanstack/react-query';
import { Suspense } from 'react';
import { DataTableSkeleton } from '@/components/data-table/data-table-skeleton';
import { getQueryClient } from '@/lib/query-client';
import { getListFilters, searchParamsCache } from '@/lib/searchparams';
import { getInvoices } from '../api/data';
import { invoiceQueries } from '../api/queries';
import { InvoiceTable } from './invoice-table';

export function InvoiceListing() {
  const filters = {
    ...getListFilters(),
    status: searchParamsCache.get('status') ?? undefined,
    source: searchParamsCache.get('source') ?? undefined,
    delivery: searchParamsCache.get('delivery') ?? undefined
  };
  const queryClient = getQueryClient();
  void queryClient
    .query({ ...invoiceQueries.list(filters), queryFn: () => getInvoices(filters) })
    .catch(noop);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <Suspense fallback={<DataTableSkeleton columnCount={5} filterCount={3} />}>
        <InvoiceTable />
      </Suspense>
    </HydrationBoundary>
  );
}
