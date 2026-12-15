import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import type { Metadata } from 'next';
import PageContainer from '@/components/layout/page-container';
import { hasPermission } from '@/features/auth/api/data';
import { getSettings } from '@/features/settings/api/data';
import { settingsQueries } from '@/features/settings/api/queries';
import { SettingsForm } from '@/features/settings/components/settings-form';
import { getQueryClient } from '@/lib/query-client';

export const metadata: Metadata = { title: 'Settings' };

export default async function SettingsPage() {
  if (!(await hasPermission('settings.manage'))) {
    return <PageContainer access={false}>{null}</PageContainer>;
  }
  const queryClient = getQueryClient();
  await queryClient.query({ ...settingsQueries.current(), queryFn: getSettings });

  return (
    <PageContainer pageTitle='Settings' pageDescription='These apply to everyone who uses Mindora.'>
      <HydrationBoundary state={dehydrate(queryClient)}>
        <SettingsForm />
      </HydrationBoundary>
    </PageContainer>
  );
}
