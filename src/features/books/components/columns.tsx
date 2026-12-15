'use client';

import type { ColumnDef } from '@tanstack/react-table';
import Link from 'next/link';
import { DataTableColumnHeader } from '@/components/data-table/data-table-column-header';
import { RelativeTime } from '@/components/relative-time';
import { StatusLabel } from '@/components/status-label';
import { Checkbox } from '@/components/ui/checkbox';
import type { Category } from '@/features/categories/api/types';
import { toCategoryOptions } from '@/features/categories/utils/category-options';
import { joinNames, type NamedRef } from '@/lib/api-types';
import type { DataTableFeatures } from '@/lib/data-table-features';
import type { Book } from '../api/types';
import {
  BOOK_STATUS,
  BOOK_STATUS_OPTIONS,
  getLanguageLabel,
  LANGUAGE_OPTIONS
} from '../constants/options';
import { BookCover } from './book-cover';
import { ReadinessSummary } from './book-readiness';

type BookColumn = ColumnDef<DataTableFeatures, Book>;

const none = (text: string) => <span className='text-muted-foreground'>{text}</span>;

const selectColumn: BookColumn = {
  id: 'select',
  header: ({ table }) => (
    <Checkbox
      checked={table.getIsAllPageRowsSelected()}
      indeterminate={table.getIsSomePageRowsSelected() && !table.getIsAllPageRowsSelected()}
      onCheckedChange={(checked) => table.toggleAllPageRowsSelected(checked)}
      aria-label='Select every book on this page'
    />
  ),
  cell: ({ row }) => (
    <Checkbox
      checked={row.getIsSelected()}
      onCheckedChange={(checked) => row.toggleSelected(checked)}
      aria-label={`Select ${row.original.title}`}
    />
  ),
  size: 40,
  enableSorting: false,
  enableHiding: false
};

export function createColumns({
  categories,
  editors,
  canSelect
}: {
  categories: Category[];
  editors: NamedRef[];
  canSelect: boolean;
}): BookColumn[] {
  const everyCategoryId = categories.map((category) => category.id);

  return [
    ...(canSelect ? [selectColumn] : []),
    {
      id: 'name',
      accessorKey: 'title',
      header: ({ column }) => <DataTableColumnHeader column={column} label='Book' />,
      cell: ({ row: { original: book } }) => (
        <Link
          href={`/dashboard/books/${book.id}`}
          className='group/book focus-visible:ring-ring flex items-center gap-3 rounded-sm py-0.5 outline-none focus-visible:ring-2 focus-visible:ring-inset'
        >
          <BookCover
            size='thumb'
            title={book.title}
            authors={book.authors}
            coverUrl={book.coverUrl}
          />
          <span className='min-w-0'>
            <span className='block truncate font-medium group-hover/book:underline'>
              {book.title}
            </span>
            <span className='text-muted-foreground block truncate text-sm'>
              {joinNames(book.authors)}
              {book.edition && `, ${book.edition}`}
            </span>
          </span>
        </Link>
      ),
      size: 238,
      meta: { label: 'Book', placeholder: 'Search title, author or ISBN', variant: 'text' },
      enableColumnFilter: true,
      enableHiding: false
    },
    {
      id: 'status',
      accessorKey: 'status',
      header: ({ column }) => <DataTableColumnHeader column={column} label='Status' />,
      cell: ({ row }) => <StatusLabel {...BOOK_STATUS[row.original.status]} />,
      size: 120,
      meta: { label: 'Status', variant: 'multiSelect', options: BOOK_STATUS_OPTIONS },
      enableColumnFilter: true,
      enableSorting: false
    },
    {
      id: 'category',
      accessorFn: (book) => book.primaryCategory?.name ?? '',
      header: ({ column }) => <DataTableColumnHeader column={column} label='Main category' />,
      cell: ({ row: { original: book } }) =>
        book.primaryCategory ? (
          <span className='block min-w-0'>
            <span className='block truncate'>{book.primaryCategory.name}</span>
            {book.primaryCategory.parentName && (
              <span className='text-muted-foreground block truncate text-sm'>
                {book.primaryCategory.parentName}
              </span>
            )}
          </span>
        ) : (
          none('None')
        ),
      size: 170,
      meta: {
        label: 'Category',
        variant: 'multiSelect',
        options: toCategoryOptions(categories, everyCategoryId)
      },
      enableColumnFilter: true,
      enableSorting: false
    },
    {
      id: 'readiness',
      header: ({ column }) => <DataTableColumnHeader column={column} label='Before publishing' />,
      cell: ({ row }) => <ReadinessSummary checks={row.original.readiness} />,
      size: 170,
      meta: { label: 'Before publishing' },
      enableSorting: false
    },
    {
      id: 'editor',
      accessorFn: (book) => book.assignedEditor?.name ?? '',
      header: ({ column }) => <DataTableColumnHeader column={column} label='Editor' />,
      cell: ({ row }) =>
        row.original.assignedEditor ? (
          <span className='block truncate'>{row.original.assignedEditor.name}</span>
        ) : (
          none('No one')
        ),
      size: 110,
      meta: {
        label: 'Editor',
        variant: 'multiSelect',
        options: [
          ...editors.map(({ id, name }) => ({ value: id, label: name })),
          { value: 'none', label: 'No one' }
        ]
      },
      enableColumnFilter: true,
      enableSorting: false
    },
    {
      id: 'language',
      accessorKey: 'language',
      header: ({ column }) => <DataTableColumnHeader column={column} label='Language' />,
      cell: ({ row }) => getLanguageLabel(row.original.language),
      size: 110,
      meta: { label: 'Language', variant: 'multiSelect', options: LANGUAGE_OPTIONS },
      enableColumnFilter: true,
      enableSorting: false
    },
    {
      id: 'updatedAt',
      accessorKey: 'updatedAt',
      header: ({ column }) => <DataTableColumnHeader column={column} label='Updated' />,
      cell: ({ row }) => <RelativeTime value={row.original.updatedAt} />,
      size: 108,
      meta: { label: 'Updated' }
    }
  ];
}
