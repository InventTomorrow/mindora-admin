'use client';

import { useSuspenseQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { Fragment } from 'react';
import { Icons } from '@/components/icons';
import { RelativeTime } from '@/components/relative-time';
import { StatusLabel } from '@/components/status-label';
import { Alert, AlertTitle } from '@/components/ui/alert';
import { useCan } from '@/features/auth/components/staff-provider';
import { bookQueries } from '../api/queries';
import { BOOK_STATUS, INTAKE } from '../constants/options';
import { BookCover } from './book-cover';
import { BookFacts } from './book-facts';
import { BookForm } from './book-form';
import { ReadinessChecklist } from './book-readiness';

/** The book's details. Its title, tabs and actions are in BookShell. */
export function BookDetail({ id }: { id: string }) {
  const { data: book } = useSuspenseQuery(bookQueries.detail(id));
  const canManage = useCan('books.manage');
  const isArchived = book.status === 'ARCHIVED';

  return (
    <div className='grid gap-8 lg:grid-cols-[minmax(0,1fr)_16rem] lg:gap-10'>
      <aside aria-label='Book summary' className='flex flex-col gap-6 lg:order-last'>
        <BookCover
          title={book.title}
          authors={book.authors}
          coverUrl={book.coverUrl}
          className='hidden lg:block'
        />
        <section className='flex flex-col gap-3'>
          <div className='flex items-center justify-between gap-2'>
            <h2 className='text-sm font-semibold'>Before publishing</h2>
            <StatusLabel {...BOOK_STATUS[book.status]} />
          </div>
          <ReadinessChecklist checks={book.readiness} />
        </section>
        <dl className='text-muted-foreground flex flex-col gap-1 border-t pt-4 text-sm'>
          <div>
            <dt className='inline'>{book.authors.length === 1 ? 'Author: ' : 'Authors: '}</dt>
            <dd className='text-foreground inline'>
              {book.authors.map((author, i) => (
                <Fragment key={author.id}>
                  {i > 0 && ', '}
                  <Link
                    href={`/dashboard/authors/${author.id}`}
                    className='focus-visible:ring-ring rounded-sm underline underline-offset-4 outline-none focus-visible:ring-2'
                  >
                    {author.name}
                  </Link>
                </Fragment>
              ))}
            </dd>
          </div>
          <div>
            <dt className='inline'>Working from: </dt>
            <dd className='text-foreground inline'>{INTAKE[book.intake].label}</dd>
          </div>
          <div>
            <dt className='inline'>Last saved: </dt>
            <dd className='text-foreground inline'>
              <RelativeTime value={book.updatedAt} />
              {book.updatedBy && ` by ${book.updatedBy.name}`}
            </dd>
          </div>
        </dl>
      </aside>

      {canManage && !isArchived ? (
        <BookForm key={book.id} book={book} />
      ) : (
        <div className='flex min-w-0 flex-col gap-6'>
          <Alert>
            <Icons.lock />
            <AlertTitle>
              {isArchived
                ? 'This book is archived and hidden from the library. Restore it to make changes.'
                : 'You can look but not edit. Content Editors and Super Admins manage book details.'}
            </AlertTitle>
          </Alert>
          <BookFacts book={book} />
        </div>
      )}
    </div>
  );
}
