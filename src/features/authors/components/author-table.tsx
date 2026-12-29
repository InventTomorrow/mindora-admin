'use client';

import { useSuspenseQuery } from '@tanstack/react-query';
import { useDeferredValue } from 'react';
import { DataTable } from '@/components/data-table/data-table';
import { DataTableToolbar } from '@/components/data-table/data-table-toolbar';
import { ListEmpty } from '@/components/list-empty';
import { useDataTable } from '@/hooks/use-data-table';
import { useListFilters } from '@/hooks/use-list-filters';
import { DEFAULT_PAGE_SIZE } from '@/lib/searchparams';
import { authorQueries } from '../api/queries';
import { AUTHOR_FACETS, AUTHOR_FACET_VARIANTS } from '../author-metadata';
import { columns } from './columns';

export function AuthorTable() {
  const filters = useListFilters(AUTHOR_FACETS, AUTHOR_FACET_VARIANTS);
  // Keeps the current rows on screen while the next ones load
  const deferredFilters = useDeferredValue(filters);
  const { data } = useSuspenseQuery(authorQueries.list(deferredFilters));

  const { table } = useDataTable({
    data: data.items,
    columns,
    pageCount: data.pages,
    getRowId: (author) => author.id,
    initialState: { pagination: { pageIndex: 0, pageSize: DEFAULT_PAGE_SIZE } }
  });

  return (
    <DataTable
      table={table}
      aria-label='Authors'
      aria-busy={filters !== deferredFilters}
      summary={data.total === 1 ? '1 author' : `${data.total} authors`}
      emptyState={
        filters.search || filters.lifeStatus || filters.eraYear ? (
          <ListEmpty
            icon='search'
            title='No authors match'
            description='Try another author or book title, or reset the filters.'
          />
        ) : (
          <ListEmpty
            icon='user'
            title='No authors yet'
            description='Add the first author, then choose them when you add a book.'
          />
        )
      }
    >
      <DataTableToolbar table={table} />
    </DataTable>
  );
}
