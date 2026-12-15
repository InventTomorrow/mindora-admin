import { dehydrate, HydrationBoundary, noop } from '@tanstack/react-query';
import type { Metadata } from 'next';
import { Suspense } from 'react';
import PageContainer from '@/components/layout/page-container';
import { getCurrentStaff } from '@/features/auth/api/data';
import { getAuthorOptions } from '@/features/authors/api/data';
import { authorQueries } from '@/features/authors/api/queries';
import { UploadBooksButton } from '@/features/imports/components/upload-books-button';
import { CreateBookForm } from '@/features/books/components/create-book-form';
import { getCategories } from '@/features/categories/api/data';
import { categoryQueries } from '@/features/categories/api/queries';
import { can } from '@/lib/permissions';
import { getQueryClient } from '@/lib/query-client';

export const metadata: Metadata = { title: 'Add a book by hand' };

export default async function NewBookPage() {
  const staff = await getCurrentStaff();
  if (!staff || !can(staff.role, 'books.manage')) {
    return <PageContainer access={false}>{null}</PageContainer>;
  }
  const queryClient = getQueryClient();
  void queryClient.query({ ...authorQueries.options(), queryFn: getAuthorOptions }).catch(noop);
  void queryClient.query({ ...categoryQueries.list(), queryFn: getCategories }).catch(noop);

  return (
    <PageContainer
      pageTitle='Add a book by hand'
      pageDescription='For a book you write yourself. If you have the file, upload it and the AI drafts everything.'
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
