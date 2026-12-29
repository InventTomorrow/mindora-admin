'use client';

import { useSuspenseQueries } from '@tanstack/react-query';
import { Subscribe } from '@tanstack/react-table';
import { parseAsStringLiteral, useQueryState } from 'nuqs';
import { useDeferredValue, useMemo } from 'react';
import { DataTable } from '@/components/data-table/data-table';
import { DataTableToolbar } from '@/components/data-table/data-table-toolbar';
import { Icons } from '@/components/icons';
import { ListEmpty } from '@/components/list-empty';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useCan } from '@/features/auth/components/user-provider';
import { managedOptionQueries } from '@/features/managed-options/api';
import { categoryQueries } from '@/features/categories/api/queries';
import { useDataTable } from '@/hooks/use-data-table';
import { useListFilters } from '@/hooks/use-list-filters';
import { DEFAULT_PAGE_SIZE, toSortParam } from '@/lib/searchparams';
import { bookQueries } from '../api/queries';
import { BOOK_FACETS } from '../constants/options';
import { toBookSort } from '../utils/book-sort';
import { UploadBooksButton } from '@/features/imports/components/upload-books-button';
import { AddBookLink } from './add-book-link';
import { BookCardGrid } from './book-card-grid';
import { BulkEditBar } from './bulk-edit-bar';
import { createColumns } from './columns';

const viewParser = parseAsStringLiteral(['table', 'cards'] as const).withDefault('table');
const sortOptions = [
  { id: 'updatedAt', desc: true, label: 'Recently updated' },
  { id: 'updatedAt', desc: false, label: 'Oldest updated' },
  { id: 'name', desc: false, label: 'Title A–Z' },
  { id: 'name', desc: true, label: 'Title Z–A' }
];

export function BookTable() {
  const canManage = useCan('books.manage');
  const [view, setView] = useQueryState('view', viewParser);
  const filters = useListFilters(BOOK_FACETS);
  // Keeps the current rows on screen while the next ones load
  const deferredFilters = useDeferredValue(filters);
  const [{ data }, { data: options }, { data: categories }, { data: languages }] =
    useSuspenseQueries({
      queries: [
        bookQueries.list({ ...deferredFilters, sort: toBookSort(deferredFilters.sort) }),
        bookQueries.options(),
        categoryQueries.list(),
        managedOptionQueries.list('languages')
      ]
    });

  const columns = useMemo(
    () => createColumns({ categories, editors: options.editors, canSelect: canManage, languages }),
    [categories, options.editors, canManage, languages]
  );

  const { table } = useDataTable({
    data: data.items,
    columns,
    pageCount: data.pages,
    getRowId: (book) => book.id,
    initialState: {
      columnPinning: { start: [], end: ['actions'] },
      columnVisibility: { language: false },
      pagination: { pageIndex: 0, pageSize: DEFAULT_PAGE_SIZE }
    }
  });

  const isFiltered = Boolean(filters.search) || BOOK_FACETS.some((facet) => filters[facet]);
  const emptyState = isFiltered ? (
    <ListEmpty
      icon='search'
      title='No books match'
      description='Try another title, author or ISBN, or reset the filters.'
    />
  ) : (
    <ListEmpty
      icon='book'
      title='No books yet'
      description='Add a title and author to start a private draft.'
      action={
        canManage && (
          <div className='flex flex-wrap justify-center gap-2'>
            <AddBookLink />
            <UploadBooksButton />
          </div>
        )
      }
    />
  );

  return (
    <DataTable
      table={table}
      aria-label='Books'
      aria-busy={filters !== deferredFilters}
      summary={data.total === 1 ? '1 book' : `${data.total} books`}
      actionBar={canManage && <BulkEditBar table={table} categories={categories} />}
      emptyState={emptyState}
      pageContent={
        view === 'table' ? undefined : data.items.length > 0 ? (
          <BookCardGrid table={table} canManage={canManage} />
        ) : (
          <div className='flex-1 rounded-lg border'>{emptyState}</div>
        )
      }
      pageSizeLabel='Books per page'
    >
      <DataTableToolbar
        table={table}
        showColumnOptions={view === 'table'}
        className='flex-col items-stretch sm:flex-row sm:flex-wrap sm:items-start max-sm:[&_[data-slot=input-group]]:flex-1'
      >
        {view === 'cards' && (
          <Subscribe source={table.atoms.sorting}>
            {(sorting) => (
              <DropdownMenu>
                <DropdownMenuTrigger render={<Button variant='outline' aria-label='Sort books' />}>
                  Sort <Icons.chevronDown data-icon='inline-end' />
                </DropdownMenuTrigger>
                <DropdownMenuContent align='end'>
                  <DropdownMenuRadioGroup
                    value={toSortParam(sorting) ?? 'updatedAt.desc'}
                    onValueChange={(value) => {
                      const sort = sortOptions.find((option) => toSortParam([option]) === value);
                      if (sort) table.setSorting([{ id: sort.id, desc: sort.desc }]);
                    }}
                  >
                    {sortOptions.map((option) => (
                      <DropdownMenuRadioItem key={option.label} value={toSortParam([option])!}>
                        {option.label}
                      </DropdownMenuRadioItem>
                    ))}
                  </DropdownMenuRadioGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </Subscribe>
        )}
        <ToggleGroup
          aria-label='Book view'
          value={[view]}
          variant='outline'
          spacing={0}
          onValueChange={([next]) => {
            if (next === 'table' || next === 'cards') void setView(next);
          }}
        >
          <ToggleGroupItem value='table' aria-label='Table view'>
            <Icons.list aria-hidden='true' /> Table
          </ToggleGroupItem>
          <ToggleGroupItem value='cards' aria-label='Card view'>
            <Icons.grid aria-hidden='true' /> Cards
          </ToggleGroupItem>
        </ToggleGroup>
      </DataTableToolbar>
    </DataTable>
  );
}
