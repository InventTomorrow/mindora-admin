import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import type { Metadata } from 'next';
import { getAuthor } from '@/features/authors/api/data';
import { authorQueries } from '@/features/authors/api/queries';
import { AuthorDetail } from '@/features/authors/components/author-detail';
import { getQueryClient } from '@/lib/query-client';
import { orNotFound } from '@/lib/server/or-not-found';

type Props = PageProps<'/dashboard/authors/[authorId]'>;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await orNotFound(getAuthor((await params).authorId))).name };
}

export default async function AuthorPage({ params }: Props) {
  const { authorId } = await params;
  const queryClient = getQueryClient();
  queryClient.setQueryData(
    authorQueries.detail(authorId).queryKey,
    await orNotFound(getAuthor(authorId))
  );

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <AuthorDetail id={authorId} />
    </HydrationBoundary>
  );
}
