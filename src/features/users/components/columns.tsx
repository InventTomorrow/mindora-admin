'use client';

import type { ColumnDef } from '@tanstack/react-table';
import { DataTableColumnHeader } from '@/components/data-table/data-table-column-header';
import { PersonLink } from '@/components/person-link';
import { RelativeTime } from '@/components/relative-time';
import { StatusLabel } from '@/components/status-label';
import type { DataTableFeatures } from '@/lib/data-table-features';
import type { User } from '../api/types';
import {
  USER_PLAN_LABELS,
  USER_PLAN_OPTIONS,
  USER_STATUS,
  USER_STATUS_OPTIONS
} from '../constants/options';
import { Owes } from './owes';

export const columns: ColumnDef<DataTableFeatures, User>[] = [
  {
    id: 'name',
    accessorKey: 'name',
    header: ({ column }) => <DataTableColumnHeader column={column} label='User' />,
    cell: ({ row: { original: user } }) => (
      <PersonLink href={`/dashboard/users/${user.id}`} name={user.name} detail={user.email} />
    ),
    size: 330,
    meta: { label: 'User', placeholder: 'Search name or email', variant: 'text' },
    enableColumnFilter: true,
    enableHiding: false
  },
  {
    id: 'plan',
    accessorKey: 'plan',
    header: ({ column }) => <DataTableColumnHeader column={column} label='Access' />,
    cell: ({ row }) => USER_PLAN_LABELS[row.original.plan],
    size: 110,
    meta: { label: 'Access', variant: 'multiSelect', options: USER_PLAN_OPTIONS },
    enableColumnFilter: true,
    enableSorting: false
  },
  {
    id: 'owes',
    header: ({ column }) => <DataTableColumnHeader column={column} label='Owes' />,
    cell: ({ row }) => <Owes user={row.original} />,
    size: 220,
    meta: { label: 'Owes' },
    enableSorting: false
  },
  {
    id: 'status',
    accessorKey: 'status',
    header: ({ column }) => <DataTableColumnHeader column={column} label='Status' />,
    cell: ({ row }) => <StatusLabel {...USER_STATUS[row.original.status]} />,
    size: 140,
    meta: { label: 'Status', variant: 'multiSelect', options: USER_STATUS_OPTIONS },
    enableColumnFilter: true,
    enableSorting: false
  },
  {
    id: 'joinedAt',
    accessorKey: 'joinedAt',
    header: ({ column }) => <DataTableColumnHeader column={column} label='Joined' />,
    cell: ({ row }) => <RelativeTime value={row.original.joinedAt} />,
    size: 140,
    meta: { label: 'Joined' }
  }
];
