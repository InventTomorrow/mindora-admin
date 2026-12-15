import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import type { Metadata } from 'next';
import PageContainer from '@/components/layout/page-container';
import { getPreferences } from '@/features/account/api/data';
import { accountQueries } from '@/features/account/api/queries';
import { PreferencesView } from '@/features/account/components/preferences-view';
import { getQueryClient } from '@/lib/query-client';

export const metadata: Metadata = { title: 'Your preferences' };

export default async function PreferencesPage() {
  const queryClient = getQueryClient();
  await queryClient.query({ ...accountQueries.preferences(), queryFn: getPreferences });

  return (
    <PageContainer pageTitle='Your preferences' pageDescription='These apply only to you.'>
      <HydrationBoundary state={dehydrate(queryClient)}>
        <PreferencesView />
      </HydrationBoundary>
    </PageContainer>
  );
}
