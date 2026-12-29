import Link from 'next/link';
import { Fragment, type ReactNode } from 'react';
import { RelativeTime } from '@/components/relative-time';
import { StatusLabel } from '@/components/status-label';
import type { Book } from '../api/types';
import { BOOK_STATUS, INTAKE } from '../constants/options';
import { ReadinessChecklist } from './book-readiness';

export function BookSummary({ book, children }: { book: Book; children: ReactNode }) {
  return (
    <aside aria-label='Book summary' className='flex min-w-0 justify-center lg:order-last'>
      <div className='flex w-full min-w-0 flex-col gap-4 sm:grid sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-6 lg:flex lg:max-w-64 lg:gap-5'>
        <div className='mx-auto w-40 lg:w-full'>{children}</div>
        <div className='flex min-w-0 flex-col gap-4 wrap-anywhere'>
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
        </div>
      </div>
    </aside>
  );
}
