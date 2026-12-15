import type { Metadata } from 'next';
import PageContainer from '@/components/layout/page-container';
import { getCurrentStaff } from '@/features/auth/api/data';
import { CreateAuthor } from '@/features/authors/components/create-author';
import { can } from '@/lib/permissions';

export const metadata: Metadata = { title: 'Add an author' };

export default async function NewAuthorPage() {
  const staff = await getCurrentStaff();
  if (!staff || !can(staff.role, 'books.manage')) {
    return <PageContainer access={false}>{null}</PageContainer>;
  }
  return (
    <PageContainer
      pageTitle='Add an author'
      pageDescription='Only the name is needed. You can fill in the rest later.'
    >
      <CreateAuthor />
    </PageContainer>
  );
}
