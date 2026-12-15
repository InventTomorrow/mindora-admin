'use client';

import type { ColumnDef } from '@tanstack/react-table';
import { DataTableColumnHeader } from '@/components/data-table/data-table-column-header';
import { PersonLink } from '@/components/person-link';
import { RelativeTime } from '@/components/relative-time';
import type { DataTableFeatures } from '@/lib/data-table-features';
import { plural } from '@/lib/plural';
import type { Author } from '../api/types';

export const columns: ColumnDef<DataTableFeatures, Author>[] = [
  {
    id: 'name',
    accessorKey: 'name',
    header: ({ column }) => <DataTableColumnHeader column={column} label='Author' />,
    cell: ({ row: { original: author } }) => (
      <PersonLink
        href={`/dashboard/authors/${author.id}`}
        name={author.name}
        detail={author.bio ?? 'No bio yet'}
      />
    ),
    size: 560,
    meta: { label: 'Author', placeholder: 'Search authors', variant: 'text' },
    enableColumnFilter: true,
    enableHiding: false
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
  }
];
