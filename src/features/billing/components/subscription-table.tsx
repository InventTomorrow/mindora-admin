'use client';

import { useSuspenseQuery } from '@tanstack/react-query';
import { useDeferredValue } from 'react';
import { DataTable } from '@/components/data-table/data-table';
import { DataTableToolbar } from '@/components/data-table/data-table-toolbar';
import { ListEmpty } from '@/components/list-empty';
import { useDataTable } from '@/hooks/use-data-table';
import { useListFilters } from '@/hooks/use-list-filters';
import { plural } from '@/lib/plural';
import { DEFAULT_PAGE_SIZE } from '@/lib/searchparams';
import { subscriptionQueries } from '../api/queries';
import { SUBSCRIPTION_FACETS } from '../constants/options';
import { subscriptionColumns } from './subscription-columns';

export function SubscriptionTable() {
  const filters = useListFilters(SUBSCRIPTION_FACETS);
  // Keeps the current rows on screen while the next ones load
  const deferredFilters = useDeferredValue(filters);
  const { data } = useSuspenseQuery(subscriptionQueries.list(deferredFilters));

  const { table } = useDataTable({
    data: data.items,
    columns: subscriptionColumns,
    pageCount: data.pages,
    getRowId: (subscription) => subscription.id,
    initialState: { pagination: { pageIndex: 0, pageSize: DEFAULT_PAGE_SIZE } }
  });
  const isFiltered = filters.search || filters.status || filters.biller;

  return (
    <DataTable
      table={table}
      aria-label='Subscriptions'
      aria-busy={filters !== deferredFilters}
      summary={plural(data.total, 'subscription')}
      emptyState={
        isFiltered ? (
          <ListEmpty
            icon='search'
            title='No subscriptions match'
            description='Try another name or plan, or reset the filters.'
          />
        ) : (
          <ListEmpty
            icon='renew'
            title='No subscriptions yet'
            description='They appear here when people subscribe in the app, or when you record a paid plan invoice.'
          />
        )
      }
    >
      <DataTableToolbar table={table} />
    </DataTable>
  );
}
