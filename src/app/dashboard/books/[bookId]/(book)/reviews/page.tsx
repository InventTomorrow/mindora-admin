import { getBookPage } from '@/features/books/api/data';
import { dehydrate, HydrationBoundary, noop } from '@tanstack/react-query';
import { Suspense } from 'react';
import { DataTableSkeleton } from '@/components/data-table/data-table-skeleton';
import { ForbiddenState } from '@/components/status-states';
import { hasPermission } from '@/features/auth/api/data';
import { getSectionMetadata } from '@/features/book-content/components/section-page';
import { getReviews } from '@/features/reviews/api/data';
import { reviewQueries } from '@/features/reviews/api/queries';
import { ReviewTable } from '@/features/reviews/components/review-table';
import { getQueryClient } from '@/lib/query-client';
import { getListFilters, searchParamsCache } from '@/lib/searchparams';

type Props = PageProps<'/dashboard/books/[bookId]/reviews'>;

export const generateMetadata = ({ params }: Props) => getSectionMetadata('Reviews', params);

export default async function ReviewsPage({ params, searchParams }: Props) {
  if (!(await hasPermission('reviews.moderate'))) return <ForbiddenState className='py-16' />;
  const { id: bookId } = await getBookPage((await params).bookId, '/reviews', searchParams);
  await searchParamsCache.parse(searchParams);
  const filters = {
    ...getListFilters(),
    rating: searchParamsCache.get('rating') ?? undefined,
    status: searchParamsCache.get('status') ?? undefined,
    bookId
  };
  const queryClient = getQueryClient();
  void queryClient
    .query({ ...reviewQueries.list(filters), queryFn: () => getReviews(filters) })
    .catch(noop);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <Suspense fallback={<DataTableSkeleton columnCount={4} filterCount={3} />}>
        <ReviewTable bookId={bookId} />
      </Suspense>
    </HydrationBoundary>
  );
}
