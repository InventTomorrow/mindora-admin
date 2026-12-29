'use client';

import { useSuspenseQuery } from '@tanstack/react-query';
import { Icons } from '@/components/icons';
import { Alert, AlertTitle } from '@/components/ui/alert';
import { useCan } from '@/features/auth/components/user-provider';
import { bookQueries } from '../api/queries';
import { BookSummary } from './book-summary';
import { BookCoverPanel } from './book-cover-panel';
import { BookFacts } from './book-facts';
import { BookForm } from './book-form';

/** The book's details. Its title, tabs and actions are in BookShell. */
export function BookDetail({ id }: { id: string }) {
  const { data: book } = useSuspenseQuery(bookQueries.detail(id));
  const canManage = useCan('books.manage');
  const isArchived = book.status === 'ARCHIVED';

  return (
    <div className='grid max-w-[96rem] gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(16rem,2fr)] lg:gap-8'>
      {canManage && !isArchived ? (
        <BookForm key={book.id} book={book} />
      ) : (
        <>
          <BookSummary book={book}>
            <BookCoverPanel book={book} value={book.coverUrl} />
          </BookSummary>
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
        </>
      )}
    </div>
  );
}
