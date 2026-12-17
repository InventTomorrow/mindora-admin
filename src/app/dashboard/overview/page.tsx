import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import PageContainer from '@/components/layout/page-container';
import { getCurrentUser } from '@/features/auth/api/data';
import { getBooks } from '@/features/books/api/data';
import { AddBookLink } from '@/features/books/components/add-book-link';
import { UploadBooksButton } from '@/features/imports/components/upload-books-button';
import { getDashboardSummary } from '@/features/overview/api/data';
import { LibraryMetrics } from '@/features/overview/components/library-metrics';
import { PublishingStatus } from '@/features/overview/components/publishing-status';
import { RecentBooks } from '@/features/overview/components/recent-books';
import { can } from '@/lib/permissions';

export const metadata: Metadata = { title: 'Overview' };

export default async function OverviewPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/auth/sign-in');

  const [summary, recent] = await Promise.all([
    getDashboardSummary(),
    getBooks({ page: 1, pageSize: 5, sort: 'updatedAt.desc' })
  ]);

  return (
    <PageContainer
      pageTitle='Overview'
      pageDescription='Reader activity and publishing progress across your library.'
      pageHeaderAction={
        can(user.role, 'books.manage') && (
          <>
            <AddBookLink />
            <UploadBooksButton />
          </>
        )
      }
    >
      <div className='@container flex flex-col gap-5'>
        <LibraryMetrics summary={summary} />
        <div className='grid gap-5 @4xl:grid-cols-[minmax(0,1.6fr)_minmax(18rem,1fr)]'>
          <RecentBooks books={recent.items} />
          <PublishingStatus counts={summary.booksByStatus} />
        </div>
      </div>
    </PageContainer>
  );
}
