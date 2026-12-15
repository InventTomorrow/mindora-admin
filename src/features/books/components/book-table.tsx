'use client';

import { useSuspenseQueries } from '@tanstack/react-query';
import { useDeferredValue, useMemo } from 'react';
import { DataTable } from '@/components/data-table/data-table';
import { DataTableToolbar } from '@/components/data-table/data-table-toolbar';
import { ListEmpty } from '@/components/list-empty';
import { useCan } from '@/features/auth/components/staff-provider';
import { categoryQueries } from '@/features/categories/api/queries';
import { useDataTable } from '@/hooks/use-data-table';
import { useListFilters } from '@/hooks/use-list-filters';
import { DEFAULT_PAGE_SIZE } from '@/lib/searchparams';
import { bookQueries } from '../api/queries';
import { BOOK_FACETS } from '../constants/options';
import { toBookSort } from '../utils/book-sort';
import { UploadBooksButton } from '@/features/imports/components/upload-books-button';
import { AddBookLink } from './add-book-link';
import { BulkEditBar } from './bulk-edit-bar';
import { createColumns } from './columns';

export function BookTable() {
  const canManage = useCan('books.manage');
  const filters = useListFilters(BOOK_FACETS);
  // Keeps the current rows on screen while the next ones load
  const deferredFilters = useDeferredValue(filters);
  const [{ data }, { data: options }, { data: categories }] = useSuspenseQueries({
    queries: [
      bookQueries.list({ ...deferredFilters, sort: toBookSort(deferredFilters.sort) }),
      bookQueries.options(),
      categoryQueries.list()
    ]
  });

  const columns = useMemo(
    () => createColumns({ categories, editors: options.editors, canSelect: canManage }),
    [categories, options.editors, canManage]
  );

  const { table } = useDataTable({
    data: data.items,
    columns,
    pageCount: data.pages,
    getRowId: (book) => book.id,
    initialState: {
      columnVisibility: { language: false },
      pagination: { pageIndex: 0, pageSize: DEFAULT_PAGE_SIZE }
    }
  });

  const isFiltered = Boolean(filters.search) || BOOK_FACETS.some((facet) => filters[facet]);

  return (
    <DataTable
      table={table}
      aria-label='Books'
      aria-busy={filters !== deferredFilters}
      summary={data.total === 1 ? '1 book' : `${data.total} books`}
      actionBar={canManage && <BulkEditBar table={table} categories={categories} />}
      emptyState={
        isFiltered ? (
          <ListEmpty
            icon='search'
            title='No books match'
            description='Try another title, author or ISBN, or reset the filters.'
          />
        ) : (
          <ListEmpty
            icon='book'
            title='No books yet'
            description='Upload a book and the AI drafts its summary, cards, flashcards and quiz.'
            action={
              canManage && (
                <div className='flex flex-wrap justify-center gap-2'>
                  <AddBookLink />
                  <UploadBooksButton />
                </div>
              )
            }
          />
        )
      }
    >
      <DataTableToolbar table={table} />
    </DataTable>
  );
}
