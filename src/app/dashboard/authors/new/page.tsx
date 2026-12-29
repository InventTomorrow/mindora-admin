import Link from 'next/link';
import type { Metadata } from 'next';
import PageContainer from '@/components/layout/page-container';
import { buttonVariants } from '@/components/ui/button';
import { getCurrentUser } from '@/features/auth/api/data';
import { AuthorForm } from '@/features/authors/components/author-form';
import { can } from '@/lib/permissions';
import { cn } from '@/lib/utils';

export const metadata: Metadata = { title: 'Add an author' };

export default async function NewAuthorPage() {
  const user = await getCurrentUser();
  if (!user || !can(user.role, 'books.manage')) {
    return <PageContainer access={false}>{null}</PageContainer>;
  }
  return (
    <PageContainer
      pageTitle='Add an author'
      pageDescription='Only the name is needed. You can fill in the rest later.'
    >
      <AuthorForm
        warnBeforeLeaving
        cancel={
          <Link href='/dashboard/authors' className={cn(buttonVariants({ variant: 'outline' }))}>
            Cancel
          </Link>
        }
      />
    </PageContainer>
  );
}
