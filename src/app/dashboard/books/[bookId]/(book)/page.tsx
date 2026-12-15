import { dehydrate, HydrationBoundary, noop } from '@tanstack/react-query';
import type { Metadata } from 'next';
import { getAuthorOptions } from '@/features/authors/api/data';
import { authorQueries } from '@/features/authors/api/queries';
import { getBook, getBookOptions } from '@/features/books/api/data';
import { bookQueries } from '@/features/books/api/queries';
import { BookDetail } from '@/features/books/components/book-detail';
import { getCategories, getTags } from '@/features/categories/api/data';
import { categoryQueries, tagQueries } from '@/features/categories/api/queries';
import { getQueryClient } from '@/lib/query-client';
import { orNotFound } from '@/lib/server/or-not-found';

type Props = PageProps<'/dashboard/books/[bookId]'>;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await orNotFound(getBook((await params).bookId))).title };
}

export default async function BookPage({ params }: Props) {
  const { bookId } = await params;
  const queryClient = getQueryClient();
  void queryClient.query({ ...bookQueries.options(), queryFn: getBookOptions }).catch(noop);
  void queryClient.query({ ...authorQueries.options(), queryFn: getAuthorOptions }).catch(noop);
  void queryClient.query({ ...categoryQueries.list(), queryFn: getCategories }).catch(noop);
  void queryClient.query({ ...tagQueries.list(), queryFn: getTags }).catch(noop);
  queryClient.setQueryData(bookQueries.detail(bookId).queryKey, await orNotFound(getBook(bookId)));

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <BookDetail id={bookId} />
    </HydrationBoundary>
  );
}
