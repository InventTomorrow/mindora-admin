import { dehydrate, HydrationBoundary, noop } from '@tanstack/react-query';
import { getOverview } from '@/features/book-content/api/data';
import { contentQueries } from '@/features/book-content/api/queries';
import { BookShell } from '@/features/book-content/components/book-shell';
import { getBook } from '@/features/books/api/data';
import { bookQueries } from '@/features/books/api/queries';
import { getQueryClient } from '@/lib/query-client';
import { orNotFound } from '@/lib/server/or-not-found';

/** The title, actions and tabs shared by the book pages. */
export default async function BookLayout({
  params,
  children
}: LayoutProps<'/dashboard/books/[bookId]'>) {
  const { bookId } = await params;
  const queryClient = getQueryClient();
  // Render tab counts from the same snapshot on the server and in the browser.
  const book = await orNotFound(getBook(bookId));
  await queryClient
    .query({ ...contentQueries.overview(book.id), queryFn: () => getOverview(book.id) })
    .catch(noop);
  queryClient.setQueryData(bookQueries.detail(book.id).queryKey, book);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <BookShell id={book.id}>{children}</BookShell>
    </HydrationBoundary>
  );
}
