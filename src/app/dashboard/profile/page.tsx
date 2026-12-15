import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import type { Metadata } from 'next';
import PageContainer from '@/components/layout/page-container';
import { getAccount } from '@/features/account/api/data';
import { accountQueries } from '@/features/account/api/queries';
import { ProfileView } from '@/features/account/components/profile-view';
import { getQueryClient } from '@/lib/query-client';

export const metadata: Metadata = { title: 'Your profile' };

export default async function ProfilePage() {
  const queryClient = getQueryClient();
  await queryClient.query({ ...accountQueries.profile(), queryFn: getAccount });

  return (
    <PageContainer pageTitle='Your profile'>
      <HydrationBoundary state={dehydrate(queryClient)}>
        <ProfileView />
      </HydrationBoundary>
    </PageContainer>
  );
}
