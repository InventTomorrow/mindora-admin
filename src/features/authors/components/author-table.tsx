'use client';

import { useSuspenseQuery } from '@tanstack/react-query';
import { useDeferredValue } from 'react';
import { DataTable } from '@/components/data-table/data-table';
import { DataTableToolbar } from '@/components/data-table/data-table-toolbar';
import { ListEmpty } from '@/components/list-empty';
import { useCan } from '@/features/auth/components/staff-provider';
import { useDataTable } from '@/hooks/use-data-table';
import { useListFilters } from '@/hooks/use-list-filters';
import { DEFAULT_PAGE_SIZE } from '@/lib/searchparams';
import { authorQueries } from '../api/queries';
import { AddAuthorLink } from './add-author-link';
import { columns } from './columns';

const NO_FACETS = [] as const;

export function AuthorTable() {
  const canManage = useCan('books.manage');
  const filters = useListFilters(NO_FACETS);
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
        filters.search ? (
          <ListEmpty
            icon='search'
            title='No authors match'
            description='Try another spelling, or reset the search.'
          />
        ) : (
          <ListEmpty
            icon='user'
            title='No authors yet'
            description='Add the first author, then choose them when you add a book.'
            action={canManage && <AddAuthorLink />}
          />
        )
      }
    >
      <DataTableToolbar table={table} />
    </DataTable>
  );
}
