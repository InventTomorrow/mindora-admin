import PageContainer from '@/components/layout/page-container';
import { getCurrentUser } from '@/features/auth/api/data';
import { getAuthorOptions } from '@/features/authors/api/data';
import { authorQueries } from '@/features/authors/api/queries';
import { getBookOptions } from '@/features/books/api/data';
import { bookQueries } from '@/features/books/api/queries';
import { BookForm } from '@/features/books/components/book-form';
import { BookDetailsLayout } from '@/features/books/components/book-summary';
import { getCategories, getTags } from '@/features/categories/api/data';
import { categoryQueries, tagQueries } from '@/features/categories/api/queries';
import { can } from '@/lib/permissions';
import { managedOptionQueries } from '@/features/managed-options/api';
import { getManagedOptions } from '@/features/managed-options/data';
import { getQueryClient } from '@/lib/query-client';
import { dehydrate, HydrationBoundary, noop } from '@tanstack/react-query';
import type { Metadata } from 'next';
import { Suspense } from 'react';

export const metadata: Metadata = { title: 'New book' };

export default async function NewBookPage() {
  const user = await getCurrentUser();
  if (!user || !can(user.role, 'books.manage')) {
    return <PageContainer access={false}>{null}</PageContainer>;
  }
  const queryClient = getQueryClient();
  void queryClient
    .query({
      ...managedOptionQueries.list('audiences'),
      queryFn: () => getManagedOptions('audiences')
    })
    .catch(noop);
  void queryClient
    .query({
      ...managedOptionQueries.list('languages'),
      queryFn: () => getManagedOptions('languages')
    })
    .catch(noop);
  void queryClient.query({ ...authorQueries.options(), queryFn: getAuthorOptions }).catch(noop);
  void queryClient.query({ ...categoryQueries.list(), queryFn: getCategories }).catch(noop);
  void queryClient.query({ ...tagQueries.list(), queryFn: getTags }).catch(noop);
  void queryClient.query({ ...bookQueries.options(), queryFn: getBookOptions }).catch(noop);

  return (
    <PageContainer
      pageTitle='New book'
      pageDescription='Enter the book details to start a private draft.'
    >
      <HydrationBoundary state={dehydrate(queryClient)}>
        <Suspense fallback={<div className='bg-muted h-96 max-w-3xl animate-pulse rounded-lg' />}>
          <BookDetailsLayout>
            <BookForm />
          </BookDetailsLayout>
        </Suspense>
      </HydrationBoundary>
    </PageContainer>
  );
}
