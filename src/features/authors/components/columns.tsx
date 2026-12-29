'use client';

import { authorPath } from '@/lib/catalog-paths';
import type { ColumnDef } from '@tanstack/react-table';
import Link from 'next/link';
import { DataTableColumnHeader } from '@/components/data-table/data-table-column-header';
import { RelativeTime } from '@/components/relative-time';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Icons } from '@/components/icons';
import type { DataTableFeatures } from '@/lib/data-table-features';
import { plural } from '@/lib/plural';
import type { Author } from '../api/types';
import { authorEra, LIFE_STATUSES, lifeStatus } from '../author-metadata';
import { AuthorRowActions } from './author-row-actions';

export const columns: ColumnDef<DataTableFeatures, Author>[] = [
  {
    id: 'name',
    accessorKey: 'name',
    header: ({ column }) => <DataTableColumnHeader column={column} label='Author' />,
    cell: ({ row: { original: author } }) => (
      <div className='flex min-w-0 items-center gap-3'>
        <Avatar aria-hidden='true'>
          {author.profileImageUrl && (
            <AvatarImage src={author.profileImageUrl} referrerPolicy='no-referrer' alt='' />
          )}
          <AvatarFallback>
            <Icons.user className='size-4' />
          </AvatarFallback>
        </Avatar>
        <span className='flex min-w-0 flex-col gap-0.5'>
          <Link
            href={authorPath(author)}
            className='focus-visible:ring-ring truncate rounded-sm font-medium outline-none hover:underline focus-visible:ring-2 focus-visible:ring-inset'
          >
            {author.name}
          </Link>
          {author.nationality && (
            <span className='text-muted-foreground truncate text-xs'>{author.nationality}</span>
          )}
        </span>
      </div>
    ),
    size: 360,
    meta: { label: 'Author', placeholder: 'Search authors or books', variant: 'text' },
    enableColumnFilter: true,
    enableHiding: false
  },
  {
    id: 'eraYear',
    accessorKey: 'eraStartYear',
    header: 'Era',
    cell: ({ row }) => authorEra(row.original) ?? <span className='text-muted-foreground'>—</span>,
    size: 150,
    meta: { label: 'Active in year', placeholder: 'Active in year', variant: 'number' },
    enableColumnFilter: true,
    enableSorting: false
  },
  {
    id: 'lifeStatus',
    accessorKey: 'isAlive',
    header: 'Life status',
    cell: ({ row }) => (
      <span className={row.original.isAlive === null ? 'text-muted-foreground' : undefined}>
        {lifeStatus(row.original.isAlive)}
      </span>
    ),
    size: 125,
    meta: { label: 'Life status', options: LIFE_STATUSES, variant: 'multiSelect' },
    enableColumnFilter: true,
    enableSorting: false
  },
  {
    id: 'bookCount',
    accessorKey: 'bookCount',
    header: ({ column }) => <DataTableColumnHeader column={column} label='Books' />,
    cell: ({ row }) => (
      <span className={row.original.bookCount ? undefined : 'text-muted-foreground'}>
        {plural(row.original.bookCount, 'book')}
      </span>
    ),
    size: 120,
    meta: { label: 'Books' }
  },
  {
    id: 'updatedAt',
    accessorKey: 'updatedAt',
    header: ({ column }) => <DataTableColumnHeader column={column} label='Updated' />,
    cell: ({ row }) => <RelativeTime value={row.original.updatedAt} />,
    size: 120,
    meta: { label: 'Updated' }
  },
  {
    id: 'actions',
    header: () => <span className='sr-only'>Actions</span>,
    cell: ({ row }) => <AuthorRowActions author={row.original} />,
    size: 56,
    enableHiding: false
  }
];
