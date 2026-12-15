'use client';

import type { ColumnDef } from '@tanstack/react-table';
import { DataTableColumnHeader } from '@/components/data-table/data-table-column-header';
import { PersonAvatar } from '@/components/person-avatar';
import { RelativeTime } from '@/components/relative-time';
import { StatusLabel } from '@/components/status-label';
import type { DataTableFeatures } from '@/lib/data-table-features';
import { ROLE_LABELS } from '@/lib/permissions';
import type { TeamMember } from '../api/types';
import { MEMBER_STATUS, MEMBER_STATUS_OPTIONS, ROLE_OPTIONS } from '../constants/options';
import { MemberActions } from './member-actions';

export const columns: ColumnDef<DataTableFeatures, TeamMember>[] = [
  {
    id: 'name',
    accessorFn: (member) => member.name ?? member.email,
    header: ({ column }) => <DataTableColumnHeader column={column} label='Person' />,
    cell: ({ row: { original: member } }) => (
      <div className='flex items-center gap-3 py-1'>
        <PersonAvatar name={member.name ?? member.email} />
        <div className='min-w-0'>
          <p className='truncate font-medium'>{member.name ?? member.email}</p>
          <p className='text-muted-foreground truncate text-sm'>
            {member.name ? member.email : 'Hasn’t set up their account yet'}
          </p>
        </div>
      </div>
    ),
    size: 300,
    meta: { label: 'Person', placeholder: 'Search name or email', variant: 'text' },
    enableColumnFilter: true,
    enableHiding: false
  },
  {
    id: 'role',
    accessorKey: 'role',
    header: ({ column }) => <DataTableColumnHeader column={column} label='Role' />,
    cell: ({ row }) => ROLE_LABELS[row.original.role],
    meta: { label: 'Role', variant: 'multiSelect', options: ROLE_OPTIONS },
    enableColumnFilter: true,
    enableSorting: false
  },
  {
    id: 'status',
    accessorKey: 'status',
    header: ({ column }) => <DataTableColumnHeader column={column} label='Status' />,
    cell: ({ row }) => <StatusLabel {...MEMBER_STATUS[row.original.status]} />,
    meta: { label: 'Status', variant: 'multiSelect', options: MEMBER_STATUS_OPTIONS },
    enableColumnFilter: true,
    enableSorting: false
  },
  {
    id: 'lastActiveAt',
    accessorKey: 'lastActiveAt',
    header: ({ column }) => <DataTableColumnHeader column={column} label='Last active' />,
    cell: ({ row: { original: member } }) =>
      member.lastActiveAt ? (
        <RelativeTime value={member.lastActiveAt} />
      ) : (
        <span className='text-muted-foreground'>Never</span>
      ),
    meta: { label: 'Last active' }
  },
  {
    id: 'actions',
    header: () => <span className='sr-only'>Actions</span>,
    cell: ({ row }) => <MemberActions member={row.original} />,
    size: 56,
    enableSorting: false,
    enableHiding: false
  }
];
