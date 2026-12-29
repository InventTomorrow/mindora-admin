import { dehydrate, HydrationBoundary, noop } from '@tanstack/react-query';
import { getOverview } from '@/features/book-content/api/data';
import { contentQueries } from '@/features/book-content/api/queries';
import { BookShell } from '@/features/book-content/components/book-shell';
import { getBook } from '@/features/books/api/data';
import { bookQueries } from '@/features/books/api/queries';
import { getQueryClient } from '@/lib/query-client';
import { orNotFound } from '@/lib/server/or-not-found';

/** The title, actions and tabs every page of a book shares. The card studio has the screen to itself. */
export default async function BookLayout({
  params,
  children
}: LayoutProps<'/dashboard/books/[bookId]'>) {
  const { bookId } = await params;
  const queryClient = getQueryClient();
  // Render tab counts from the same snapshot on the server and in the browser.
  const [book] = await Promise.all([
    orNotFound(getBook(bookId)),
    queryClient
      .query({ ...contentQueries.overview(bookId), queryFn: () => getOverview(bookId) })
      .catch(noop)
  ]);
  queryClient.setQueryData(bookQueries.detail(bookId).queryKey, book);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <BookShell id={bookId}>{children}</BookShell>
    </HydrationBoundary>
  );
}
