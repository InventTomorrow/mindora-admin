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
import { userQueries } from '../api/queries';
import { USER_FACETS } from '../constants/options';
import { columns } from './columns';

export function UserTable() {
  const filters = useListFilters(USER_FACETS);
  // Keeps the current rows on screen while the next ones load
  const deferredFilters = useDeferredValue(filters);
  const { data } = useSuspenseQuery(userQueries.list(deferredFilters));

  const { table } = useDataTable({
    data: data.items,
    columns,
    pageCount: data.pages,
    getRowId: (user) => user.id,
    initialState: { pagination: { pageIndex: 0, pageSize: DEFAULT_PAGE_SIZE } }
  });
  const isFiltered = filters.search || filters.plan || filters.status;

  return (
    <DataTable
      table={table}
      aria-label='Users'
      aria-busy={filters !== deferredFilters}
      summary={plural(data.total, 'user')}
      emptyState={
        isFiltered ? (
          <ListEmpty
            icon='search'
            title='No users match'
            description='Try another name or email, or reset the filters.'
          />
        ) : (
          <ListEmpty
            icon='teams'
            title='No users yet'
            description='People appear here when they make an account in the app, or when you add them.'
          />
        )
      }
    >
      <DataTableToolbar table={table} />
    </DataTable>
  );
}
