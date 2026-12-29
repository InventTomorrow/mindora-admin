import { dehydrate, HydrationBoundary, noop } from '@tanstack/react-query';
import type { Metadata } from 'next';
import { createLoader, parseAsInteger, parseAsString } from 'nuqs/server';
import { Suspense } from 'react';
import PageContainer from '@/components/layout/page-container';
import { getTagPage } from '@/features/categories/api/data';
import { tagQueries } from '@/features/categories/api/queries';
import { TagsView } from '@/features/categories/components/tag-list';
import { getQueryClient } from '@/lib/query-client';

export const metadata: Metadata = { title: 'Tags' };
const loadSearchParams = createLoader({
  page: parseAsInteger.withDefault(1),
  q: parseAsString.withDefault('')
});

export default async function TagsPage({ searchParams }: PageProps<'/dashboard/tags'>) {
  const params = await loadSearchParams(searchParams);
  const page = Math.max(1, params.page);
  const search = params.q.slice(0, 60).trim();
  const queryClient = getQueryClient();
  void queryClient
    .query({ ...tagQueries.page(page, search), queryFn: () => getTagPage(page, search) })
    .catch(noop);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <Suspense fallback={<PageContainer isLoading>{null}</PageContainer>}>
        <TagsView />
      </Suspense>
    </HydrationBoundary>
  );
}
