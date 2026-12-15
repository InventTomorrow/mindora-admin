import type { Metadata } from 'next';
import PageContainer from '@/components/layout/page-container';
import { getCurrentStaff } from '@/features/auth/api/data';
import { AddAuthorLink } from '@/features/authors/components/add-author-link';
import { AuthorListing } from '@/features/authors/components/author-listing';
import { can } from '@/lib/permissions';
import { searchParamsCache } from '@/lib/searchparams';

export const metadata: Metadata = { title: 'Authors' };

export default async function AuthorsPage({ searchParams }: PageProps<'/dashboard/authors'>) {
  const staff = await getCurrentStaff();
  await searchParamsCache.parse(searchParams);

  return (
    <PageContainer
      pageTitle='Authors'
      pageDescription='The people behind the books. Choose them when you add or edit a book.'
      pageHeaderAction={staff && can(staff.role, 'books.manage') && <AddAuthorLink />}
    >
      <AuthorListing />
    </PageContainer>
  );
}
