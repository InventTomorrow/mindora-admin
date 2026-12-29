'use client';

import type { ColumnDef } from '@tanstack/react-table';
import { DataTableColumnHeader } from '@/components/data-table/data-table-column-header';
import { PersonLink } from '@/components/person-link';
import { StatusLabel } from '@/components/status-label';
import type { DataTableFeatures } from '@/lib/data-table-features';
import { formatMoney } from '@/lib/money';
import type { Subscription } from '../api/types';
import {
  BILLER_LABELS,
  BILLER_OPTIONS,
  INTERVAL_LABELS,
  SUBSCRIPTION_STATUS,
  SUBSCRIPTION_STATUS_OPTIONS
} from '../constants/options';
import { describePeriodEnd } from '../utils/describe-subscription';
import { SubscriptionActions } from './subscription-actions';

export const subscriptionColumns: ColumnDef<DataTableFeatures, Subscription>[] = [
  {
    // The search box filters on `name` in every list
    id: 'name',
    accessorFn: (subscription) => subscription.user.name,
    header: ({ column }) => <DataTableColumnHeader column={column} label='User' />,
    cell: ({ row: { original: subscription } }) => (
      <PersonLink
        href={`/dashboard/users/${subscription.user.id}`}
        name={subscription.user.name}
        detail={subscription.user.email}
      />
    ),
    size: 225,
    meta: { label: 'User', placeholder: 'Search user or plan', variant: 'text' },
    enableColumnFilter: true,
    enableHiding: false
  },
  {
    id: 'plan',
    header: ({ column }) => <DataTableColumnHeader column={column} label='Plan' />,
    cell: ({ row: { original: subscription } }) => (
      <div className='min-w-0'>
        <p className='truncate'>{subscription.plan.name}</p>
        <p className='text-muted-foreground truncate text-sm'>
          {subscription.price == null || !subscription.currency || !subscription.interval
            ? 'Store pricing'
            : `${formatMoney(subscription.price, subscription.currency)} ${INTERVAL_LABELS[subscription.interval]}`}
        </p>
      </div>
    ),
    size: 140,
    meta: { label: 'Plan' },
    enableSorting: false
  },
  {
    id: 'biller',
    accessorKey: 'biller',
    header: ({ column }) => <DataTableColumnHeader column={column} label='Billed by' />,
    cell: ({ row }) => BILLER_LABELS[row.original.biller],
    size: 112,
    meta: { label: 'Billed by', variant: 'multiSelect', options: BILLER_OPTIONS },
    enableColumnFilter: true,
    enableSorting: false
  },
  {
    id: 'status',
    accessorKey: 'status',
    header: ({ column }) => <DataTableColumnHeader column={column} label='Status' />,
    cell: ({ row }) => <StatusLabel {...SUBSCRIPTION_STATUS[row.original.status]} />,
    size: 190,
    meta: { label: 'Status', variant: 'multiSelect', options: SUBSCRIPTION_STATUS_OPTIONS },
    enableColumnFilter: true,
    enableSorting: false
  },
  {
    id: 'periodEnd',
    accessorKey: 'periodEnd',
    header: ({ column }) => <DataTableColumnHeader column={column} label='What’s next' />,
    cell: ({ row }) => describePeriodEnd(row.original),
    size: 205,
    meta: { label: 'What’s next' }
  },
  {
    id: 'actions',
    header: () => <span className='sr-only'>Actions</span>,
    cell: ({ row }) => <SubscriptionActions subscription={row.original} />,
    size: 90,
    enableSorting: false,
    enableHiding: false
  }
];
