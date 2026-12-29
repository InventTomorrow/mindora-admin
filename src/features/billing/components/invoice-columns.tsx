'use client';

import type { ColumnDef } from '@tanstack/react-table';
import Link from 'next/link';
import { DataTableColumnHeader } from '@/components/data-table/data-table-column-header';
import { StatusLabel } from '@/components/status-label';
import { formatDay } from '@/lib/calendar-date';
import type { DataTableFeatures } from '@/lib/data-table-features';
import { formatMoney } from '@/lib/money';
import type { Invoice } from '../api/types';
import {
  INVOICE_STATUS_OPTIONS,
  invoiceStatus,
  SOURCE_LABELS,
  SOURCE_OPTIONS
} from '../constants/options';
import { DownloadInvoice } from './download-invoice';

export const invoiceColumns: ColumnDef<DataTableFeatures, Invoice>[] = [
  {
    // The search box filters on `name` in every list
    id: 'name',
    accessorKey: 'number',
    header: ({ column }) => <DataTableColumnHeader column={column} label='Invoice' />,
    cell: ({ row: { original: invoice } }) => (
      <Link
        href={`/dashboard/invoices/${invoice.id}`}
        className='group/invoice focus-visible:ring-ring block rounded-sm py-1 outline-none focus-visible:ring-2 focus-visible:ring-inset'
      >
        <span className='block truncate font-medium group-hover/invoice:underline'>
          {invoice.number}
        </span>
        <span className='text-muted-foreground block truncate text-sm'>{invoice.user.name}</span>
      </Link>
    ),
    size: 250,
    meta: { label: 'Invoice', placeholder: 'Search number, name or email', variant: 'text' },
    enableColumnFilter: true,
    enableHiding: false
  },
  {
    id: 'status',
    accessorKey: 'status',
    header: ({ column }) => <DataTableColumnHeader column={column} label='Status' />,
    cell: ({ row }) => <StatusLabel {...invoiceStatus(row.original)} />,
    size: 150,
    meta: { label: 'Status', variant: 'multiSelect', options: INVOICE_STATUS_OPTIONS },
    enableColumnFilter: true,
    enableSorting: false
  },
  {
    id: 'total',
    accessorKey: 'total',
    header: ({ column }) => <DataTableColumnHeader column={column} label='Amount' />,
    cell: ({ row: { original: invoice } }) => (
      <span className='tabular-nums'>{formatMoney(invoice.total, invoice.currency)}</span>
    ),
    size: 150,
    meta: { label: 'Amount' }
  },
  {
    id: 'dueOn',
    accessorKey: 'dueOn',
    header: ({ column }) => <DataTableColumnHeader column={column} label='Due' />,
    cell: ({ row }) => formatDay(row.original.dueOn),
    size: 150,
    meta: { label: 'Due' }
  },
  {
    id: 'source',
    accessorKey: 'source',
    header: ({ column }) => <DataTableColumnHeader column={column} label='Made by' />,
    cell: ({ row }) =>
      SOURCE_LABELS[row.original.requestedByReader ? 'READER_REQUEST' : row.original.source],
    size: 180,
    meta: { label: 'Made by', variant: 'multiSelect', options: SOURCE_OPTIONS },
    enableColumnFilter: true,
    enableSorting: false
  },
  {
    id: 'actions',
    header: () => <span className='sr-only'>Download</span>,
    cell: ({ row }) => <DownloadInvoice invoice={row.original} compact />,
    size: 56,
    enableSorting: false,
    enableHiding: false
  }
];
