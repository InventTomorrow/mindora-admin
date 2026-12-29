import PageContainer from '@/components/layout/page-container';
import { getCurrentUser } from '@/features/auth/api/data';
import { AddBookLink } from '@/features/books/components/add-book-link';
import { BookListing } from '@/features/books/components/book-listing';
import { UploadBooksButton } from '@/features/imports/components/upload-books-button';
import { can } from '@/lib/permissions';
import { searchParamsCache } from '@/lib/searchparams';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Books' };

export default async function BooksPage({ searchParams }: PageProps<'/dashboard/books'>) {
  const [user] = await Promise.all([getCurrentUser(), searchParamsCache.parse(searchParams)]);
  if (!user) return null;

  return (
    <PageContainer
      pageTitle='Books'
      pageDescription='Every book in the library, and what each one still needs before it can be published.'
      pageHeaderAction={
        can(user.role, 'books.manage') && (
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
