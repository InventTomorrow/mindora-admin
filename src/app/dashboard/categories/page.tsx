import { dehydrate, HydrationBoundary, noop } from '@tanstack/react-query';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { createLoader, parseAsInteger, parseAsString } from 'nuqs/server';
import { Suspense } from 'react';
import PageContainer from '@/components/layout/page-container';
import { getCategoryPage } from '@/features/categories/api/data';
import { categoryQueries } from '@/features/categories/api/queries';
import { TaxonomyView } from '@/features/categories/components/taxonomy-view';
import { getQueryClient } from '@/lib/query-client';

export const metadata: Metadata = { title: 'Categories and topics' };
const loadSearchParams = createLoader({ page: parseAsInteger.withDefault(1), tab: parseAsString });

export default async function CategoriesPage({ searchParams }: PageProps<'/dashboard/categories'>) {
  const { page: pageParam, tab } = await loadSearchParams(searchParams);
  if (tab === 'tags') redirect('/dashboard/tags');
  const page = Math.max(1, pageParam);
  const queryClient = getQueryClient();
  void queryClient
    .query({ ...categoryQueries.page(page), queryFn: () => getCategoryPage(page) })
    .catch(noop);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <Suspense fallback={<PageContainer isLoading>{null}</PageContainer>}>
        <TaxonomyView />
      </Suspense>
    </HydrationBoundary>
  );
}
