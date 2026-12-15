import type { Metadata } from 'next';
import PageContainer from '@/components/layout/page-container';
import { getCurrentStaff } from '@/features/auth/api/data';
import { AddBookLink } from '@/features/books/components/add-book-link';
import { BookListing } from '@/features/books/components/book-listing';
import { UploadBooksButton } from '@/features/imports/components/upload-books-button';
import { can } from '@/lib/permissions';
import { searchParamsCache } from '@/lib/searchparams';

export const metadata: Metadata = { title: 'Books' };

export default async function BooksPage({ searchParams }: PageProps<'/dashboard/books'>) {
  const [staff] = await Promise.all([getCurrentStaff(), searchParamsCache.parse(searchParams)]);

  return (
    <PageContainer
      pageTitle='Books'
      pageDescription='Every book in the library, and what each one still needs before it can be published.'
      pageHeaderAction={
        staff &&
        can(staff.role, 'books.manage') && (
          <div className='flex flex-wrap gap-2'>
            <AddBookLink />
            <UploadBooksButton />
          </div>
        )
      }
    >
      <BookListing />
    </PageContainer>
  );
}
