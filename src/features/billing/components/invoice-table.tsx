'use client';

import { useSuspenseQuery } from '@tanstack/react-query';
import { useDeferredValue, useMemo } from 'react';
import { DataTable } from '@/components/data-table/data-table';
import { DataTableToolbar } from '@/components/data-table/data-table-toolbar';
import { ListEmpty } from '@/components/list-empty';
import { useDataTable } from '@/hooks/use-data-table';
import { useListFilters } from '@/hooks/use-list-filters';
import { formatMoney } from '@/lib/money';
import { plural } from '@/lib/plural';
import { DEFAULT_PAGE_SIZE } from '@/lib/searchparams';
import { invoiceQueries } from '../api/queries';
import type { InvoicesResponse } from '../api/types';
import { INVOICE_FACETS } from '../constants/options';
import { parseAsString, useQueryState } from 'nuqs';
import { CreateInvoiceLink } from './create-invoice-link';
import { invoiceColumns } from './invoice-columns';

export function InvoiceTable() {
  const baseFilters = useListFilters(INVOICE_FACETS);
  const [delivery] = useQueryState('delivery', parseAsString);
  const filters = useMemo(
    () => ({ ...baseFilters, delivery: delivery ?? undefined }),
    [baseFilters, delivery]
  );
  // Keeps the current rows on screen while the next ones load
  const deferredFilters = useDeferredValue(filters);
  const { data } = useSuspenseQuery(invoiceQueries.list(deferredFilters));

  const { table } = useDataTable({
    data: data.items,
    columns: invoiceColumns,
    pageCount: data.pages,
    getRowId: (invoice) => invoice.id,
    initialState: { pagination: { pageIndex: 0, pageSize: DEFAULT_PAGE_SIZE } }
  });
  const isFiltered = filters.search || filters.status || filters.source || filters.delivery;

  return (
    <div className='flex flex-1 flex-col gap-4'>
      <Outstanding totals={data.outstanding} />
      <DataTable
        table={table}
        aria-label='Invoices'
        aria-busy={filters !== deferredFilters}
        summary={plural(data.total, 'invoice')}
        emptyState={
          isFiltered ? (
            <ListEmpty
              icon='search'
              title='No invoices match'
              description='Try another number or name, or reset the filters.'
            />
          ) : (
            <ListEmpty
              icon='invoice'
              title='No invoices yet'
              description='Create one for a user, or wait for the first subscription period to end.'
              action={<CreateInvoiceLink />}
            />
          )
        }
      >
        <DataTableToolbar table={table} />
      </DataTable>
    </div>
  );
}

/** What everyone owes, whatever the filters show. */
function Outstanding({ totals }: { totals: InvoicesResponse['outstanding'] }) {
  if (totals.length === 0) return <p>Everyone has paid. No invoice is waiting.</p>;
  return (
    <ul>
      {totals.map(({ currency, total, overdue, count }) => (
        <li key={currency}>
          <strong className='font-semibold tabular-nums'>{formatMoney(total, currency)}</strong>{' '}
          waiting on {plural(count, 'invoice')}
          {overdue > 0 && (
            <>
              ,{' '}
              <strong className='font-semibold tabular-nums'>
                {formatMoney(overdue, currency)}
              </strong>{' '}
              of it overdue
            </>
          )}
        </li>
      ))}
    </ul>
  );
}
