'use client';

import { useSuspenseQuery } from '@tanstack/react-query';
import { useDeferredValue } from 'react';
import { DataTable } from '@/components/data-table/data-table';
import { DataTableToolbar } from '@/components/data-table/data-table-toolbar';
import { ListEmpty } from '@/components/list-empty';
import { useDataTable } from '@/hooks/use-data-table';
import { useListFilters } from '@/hooks/use-list-filters';
import { DEFAULT_PAGE_SIZE } from '@/lib/searchparams';
import { teamQueries } from '../api/queries';
import { TEAM_FACETS } from '../constants/options';
import { columns } from './columns';

export function TeamTable() {
  const filters = useListFilters(TEAM_FACETS);
  // Keeps the current rows on screen while the next ones load
  const deferredFilters = useDeferredValue(filters);
  const { data } = useSuspenseQuery(teamQueries.list(deferredFilters));

  const { table } = useDataTable({
    data: data.items,
    columns,
    pageCount: data.pages,
    getRowId: (member) => member.id,
    initialState: {
      columnPinning: { start: [], end: ['actions'] },
      pagination: { pageIndex: 0, pageSize: DEFAULT_PAGE_SIZE }
    }
  });

  return (
    <DataTable
      table={table}
      aria-label='Team'
      aria-busy={filters !== deferredFilters}
      summary={data.total === 1 ? '1 person' : `${data.total} people`}
      emptyState={
        <ListEmpty
          icon='search'
          title='No one matches'
          description='Try another name or email, or reset the filters.'
        />
      }
    >
      <DataTableToolbar table={table} />
    </DataTable>
  );
}
