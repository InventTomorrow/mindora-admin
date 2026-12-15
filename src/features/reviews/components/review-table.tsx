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
import { reviewQueries } from '../api/queries';
import { REVIEW_FACETS } from '../constants/options';
import { columns } from './columns';

export function ReviewTable({ bookId }: { bookId: string }) {
  const filters = useListFilters(REVIEW_FACETS);
  // Keeps the current rows on screen while the next ones load
  const deferredFilters = useDeferredValue(filters);
  const { data } = useSuspenseQuery(reviewQueries.list({ ...deferredFilters, bookId }));

  const { table } = useDataTable({
    data: data.items,
    columns,
    pageCount: data.pages,
    getRowId: (review) => review.id,
    initialState: { pagination: { pageIndex: 0, pageSize: DEFAULT_PAGE_SIZE } }
  });
  const isFiltered = filters.search || filters.rating || filters.status;

  return (
    <section aria-label='Reviews' className='flex flex-1 flex-col'>
      <header className='mb-5 max-w-prose'>
        <h2 className='text-lg font-semibold'>Reviews</h2>
        <p className='text-muted-foreground text-sm'>
          What readers say after finishing the book. Hide one only when it breaks the rules, not
          because it’s critical.
        </p>
        {data.average !== null && (
          <p className='mt-2 text-sm'>
            <span className='text-lg font-semibold tabular-nums'>{data.average.toFixed(1)}</span>{' '}
            out of 5 from {plural(data.visible, 'review')} readers can see
          </p>
        )}
      </header>
      <DataTable
        table={table}
        aria-label='Reviews'
        aria-busy={filters !== deferredFilters}
        summary={plural(data.total, 'review')}
        emptyState={
          isFiltered ? (
            <ListEmpty
              icon='search'
              title='No reviews match'
              description='Try another word, or reset the filters.'
            />
          ) : (
            <ListEmpty
              icon='star'
              title='No reviews yet'
              description='Readers can rate a book once they’ve finished it.'
            />
          )
        }
      >
        <DataTableToolbar table={table} />
      </DataTable>
    </section>
  );
}
