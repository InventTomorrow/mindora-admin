import { dehydrate, HydrationBoundary, noop } from '@tanstack/react-query';
import type { Metadata } from 'next';
import { Suspense } from 'react';
import PageContainer from '@/components/layout/page-container';
import { getCategories, getTags } from '@/features/categories/api/data';
import { categoryQueries, tagQueries } from '@/features/categories/api/queries';
import { TaxonomyView } from '@/features/categories/components/taxonomy-view';
import { getQueryClient } from '@/lib/query-client';

export const metadata: Metadata = { title: 'Categories and topics' };

export default function CategoriesPage() {
  const queryClient = getQueryClient();
  void queryClient.query({ ...categoryQueries.list(), queryFn: getCategories }).catch(noop);
  void queryClient.query({ ...tagQueries.list(), queryFn: getTags }).catch(noop);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <Suspense fallback={<PageContainer isLoading>{null}</PageContainer>}>
        <TaxonomyView />
      </Suspense>
    </HydrationBoundary>
  );
}
