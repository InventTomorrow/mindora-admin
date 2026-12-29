import { bookPath } from '@/lib/catalog-paths';
import Link from 'next/link';
import { Icons } from '@/components/icons';
import { RelativeTime } from '@/components/relative-time';
import { StatusLabel } from '@/components/status-label';
import { Card, CardAction, CardHeader } from '@/components/ui/card';
import type { Book } from '@/features/books/api/types';
import { BookCover } from '@/features/books/components/book-cover';
import { BOOK_STATUS } from '@/features/books/constants/options';
import { joinNames } from '@/lib/api-types';

export function RecentBooks({ books }: { books: Book[] }) {
  return (
    <Card className='@container/recent min-w-0 gap-0 pb-0'>
      <CardHeader className='border-b'>
        <h2 className='text-base font-semibold'>Recently updated</h2>
        <CardAction>
          <Link
            href='/dashboard/books'
            className='text-muted-foreground hover:text-foreground flex items-center gap-1 text-sm font-medium hover:underline'
          >
            All books <Icons.arrowRight aria-hidden='true' className='size-4' />
          </Link>
        </CardAction>
      </CardHeader>
      {books.length ? (
        <ul className='divide-y'>
          {books.map((book) => (
            <li key={book.id}>
              <Link
                href={bookPath(book)}
                className='hover:bg-muted/60 focus-visible:ring-ring flex items-center gap-3 px-4 py-3 outline-none focus-visible:ring-2 focus-visible:ring-inset'
              >
                <BookCover
                  size='thumb'
                  title={book.title}
                  authors={book.authors}
                  coverUrl={book.coverUrl}
                />
                <span className='min-w-0 flex-1'>
                  <span className='block truncate font-medium'>{book.title}</span>
                  <span className='text-muted-foreground block truncate'>
                    {joinNames(book.authors)}
                  </span>
                  <StatusLabel
                    {...BOOK_STATUS[book.status]}
                    className='mt-1 text-xs @md/recent:hidden'
                  />
                </span>
                <span className='flex shrink-0 flex-col items-end gap-1'>
                  <StatusLabel
                    {...BOOK_STATUS[book.status]}
                    className='hidden @md/recent:inline-flex'
                  />
                  <RelativeTime value={book.updatedAt} className='text-muted-foreground text-xs' />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className='flex min-h-48 flex-1 flex-col items-center justify-center gap-2 p-6 text-center'>
          <Icons.book className='text-muted-foreground size-7' aria-hidden='true' />
          <p className='font-medium'>No books yet</p>
          <p className='text-muted-foreground'>New books and edits will appear here.</p>
        </div>
      )}
    </Card>
  );
}
