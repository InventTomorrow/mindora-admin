'use client';

import type { ColumnDef } from '@tanstack/react-table';
import Link from 'next/link';
import { DataTableColumnHeader } from '@/components/data-table/data-table-column-header';
import { RelativeTime } from '@/components/relative-time';
import { StatusLabel } from '@/components/status-label';
import type { DataTableFeatures } from '@/lib/data-table-features';
import type { Review } from '../api/types';
import { RATING_OPTIONS, REVIEW_STATUS, REVIEW_STATUS_OPTIONS } from '../constants/options';
import { ModerateReview } from './moderate-review';
import { Stars } from './stars';

export const columns: ColumnDef<DataTableFeatures, Review>[] = [
  {
    id: 'name',
    accessorKey: 'text',
    header: ({ column }) => <DataTableColumnHeader column={column} label='Review' />,
    cell: ({ row: { original: review } }) => (
      <div className='min-w-56 py-1 whitespace-normal'>
        {review.text ? (
          <p className='break-words whitespace-pre-wrap'>{review.text}</p>
        ) : (
          <p className='text-muted-foreground'>No words, only a rating</p>
        )}
        <p className='text-muted-foreground mt-1 text-sm'>
          <Link
            href={`/dashboard/users/${review.user.id}`}
            className='focus-visible:ring-ring rounded-sm underline underline-offset-4 outline-none focus-visible:ring-2'
          >
            {review.user.name}
          </Link>
          , <RelativeTime value={review.createdAt} />
        </p>
      </div>
    ),
    size: 460,
    meta: { label: 'Review', placeholder: 'Search words or reader', variant: 'text' },
    enableColumnFilter: true,
    enableSorting: false,
    enableHiding: false
  },
  {
    id: 'rating',
    accessorKey: 'rating',
    header: ({ column }) => <DataTableColumnHeader column={column} label='Rating' />,
    cell: ({ row }) => <Stars rating={row.original.rating} />,
    size: 120,
    meta: { label: 'Rating', variant: 'multiSelect', options: RATING_OPTIONS },
    enableColumnFilter: true
  },
  {
    id: 'status',
    accessorKey: 'status',
    header: ({ column }) => <DataTableColumnHeader column={column} label='In the app' />,
    cell: ({ row: { original: review } }) => (
      <div className='whitespace-normal'>
        <StatusLabel {...REVIEW_STATUS[review.status]} />
        {review.hiddenReason && (
          <p className='text-muted-foreground text-sm break-words'>{review.hiddenReason}</p>
        )}
      </div>
    ),
    size: 160,
    meta: { label: 'In the app', variant: 'multiSelect', options: REVIEW_STATUS_OPTIONS },
    enableColumnFilter: true,
    enableSorting: false
  },
  {
    id: 'actions',
    cell: ({ row }) => <ModerateReview review={row.original} />,
    size: 90,
    enableSorting: false,
    enableHiding: false
  }
];
