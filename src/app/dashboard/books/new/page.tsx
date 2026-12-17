import PageContainer from '@/components/layout/page-container';
import { getCurrentUser } from '@/features/auth/api/data';
import { getAuthorOptions } from '@/features/authors/api/data';
import { authorQueries } from '@/features/authors/api/queries';
import { CreateBookForm } from '@/features/books/components/create-book-form';
import { getCategories } from '@/features/categories/api/data';
import { categoryQueries } from '@/features/categories/api/queries';
import { UploadBooksButton } from '@/features/imports/components/upload-books-button';
import { can } from '@/lib/permissions';
import { getQueryClient } from '@/lib/query-client';
import { dehydrate, HydrationBoundary, noop } from '@tanstack/react-query';
import type { Metadata } from 'next';
import { Suspense } from 'react';

export const metadata: Metadata = { title: 'Add a book' };

export default async function NewBookPage() {
  const user = await getCurrentUser();
  if (!user || !can(user.role, 'books.manage')) {
    return <PageContainer access={false}>{null}</PageContainer>;
  }
  const queryClient = getQueryClient();
  void queryClient.query({ ...authorQueries.options(), queryFn: getAuthorOptions }).catch(noop);
  void queryClient.query({ ...categoryQueries.list(), queryFn: getCategories }).catch(noop);

  return (
    <PageContainer
      pageTitle='Add a book manually'
      pageDescription='Enter the details below, or upload a file to start a private draft.'
      pageHeaderAction={<UploadBooksButton />}
    >
      <HydrationBoundary state={dehydrate(queryClient)}>
        <Suspense fallback={<div className='bg-muted h-96 max-w-3xl animate-pulse rounded-lg' />}>
          <CreateBookForm />
        </Suspense>
      </HydrationBoundary>
    </PageContainer>
  );
}
