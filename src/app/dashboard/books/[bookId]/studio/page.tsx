import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import { getSectionMetadata, SectionPage } from '@/features/book-content/components/section-page';
import { StudioView } from '@/features/book-content/components/studio-view';
import { getBook } from '@/features/books/api/data';
import { bookQueries } from '@/features/books/api/queries';
import { getQueryClient } from '@/lib/query-client';
import { orNotFound } from '@/lib/server/or-not-found';

type Props = PageProps<'/dashboard/books/[bookId]/studio'>;

export const generateMetadata = ({ params }: Props) => getSectionMetadata('Card studio', params);

export default async function CardStudioPage({ params, searchParams }: Props) {
  const { bookId } = await params;
  const { card } = await searchParams;
  const queryClient = getQueryClient();
  queryClient.setQueryData(bookQueries.detail(bookId).queryKey, await orNotFound(getBook(bookId)));

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <SectionPage bookId={bookId} section='visual-summary'>
        <StudioView bookId={bookId} startAt={typeof card === 'string' ? card : undefined} />
      </SectionPage>
    </HydrationBoundary>
  );
}
