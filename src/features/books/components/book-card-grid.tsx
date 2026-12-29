'use client';

import { bookPath } from '@/lib/catalog-paths';
import type { ReactTable } from '@tanstack/react-table';
import Link from 'next/link';
import { StatusLabel } from '@/components/status-label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader } from '@/components/ui/card';
import { joinNames } from '@/lib/api-types';
import type { DataTableFeatures } from '@/lib/data-table-features';
import type { Book } from '../api/types';
import { BOOK_STATUS } from '../constants/options';
import { BookCover } from './book-cover';
import { ReadinessSummary } from './book-readiness';
import { BookRowActions } from './book-row-actions';
import { SelectBook, SelectBookPage } from './columns';

export function BookCardGrid({
  table,
  canManage
}: {
  table: ReactTable<DataTableFeatures, Book, unknown>;
  canManage: boolean;
}) {
  return (
    <section aria-label='Book cards' className='flex min-w-0 flex-1 flex-col gap-3'>
      {canManage && (
        <div className='text-muted-foreground flex items-center gap-2 text-sm'>
          <SelectBookPage table={table} />
          <span>Select page</span>
        </div>
      )}
      <ul className='grid grid-cols-[repeat(auto-fill,minmax(min(100%,18.5rem),1fr))] gap-4'>
        {table.getRowModel().rows.map((row) => {
          const book = row.original;
          const href = bookPath(book);
          return (
            <li key={book.id} className='min-w-0'>
              <Card className='h-full'>
                <CardHeader className='flex gap-3'>
                  <BookCover
                    title={book.title}
                    authors={book.authors}
                    coverUrl={book.coverUrl}
                    size='compact'
                    className='w-16 shadow-sm [&>img]:object-contain'
                  />
                  <div className='flex min-w-0 flex-1 flex-col gap-1.5'>
                    <h2 className='text-base leading-snug font-semibold wrap-anywhere'>
                      <Link
                        href={href}
                        prefetch={false}
                        className='focus-visible:ring-ring block rounded-sm outline-none hover:underline focus-visible:ring-2'
                      >
                        <span className='line-clamp-3'>{book.title}</span>
                      </Link>
                    </h2>
                    <CardDescription className='line-clamp-2 wrap-anywhere'>
                      {joinNames(book.authors)}
                    </CardDescription>
                    {book.primaryCategory && (
                      <span className='text-muted-foreground line-clamp-2 wrap-anywhere'>
                        {book.primaryCategory.name}
                      </span>
                    )}
                  </div>
                </CardHeader>
                <CardContent className='mt-auto'>
                  <ReadinessSummary checks={book.readiness} />
                </CardContent>
                <CardFooter className='justify-between gap-2 py-1.5'>
                  <StatusLabel {...BOOK_STATUS[book.status]} className='whitespace-normal' />
                  <div className='flex shrink-0 items-center gap-3'>
                    {canManage && <SelectBook row={row} />}
                    <BookRowActions
                      book={book}
                      canManage={canManage}
                      onStatusChange={() => row.toggleSelected(false)}
                    />
                  </div>
                </CardFooter>
              </Card>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
