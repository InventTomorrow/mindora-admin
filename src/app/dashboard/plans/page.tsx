import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import type { Metadata } from 'next';
import PageContainer from '@/components/layout/page-container';
import { hasPermission } from '@/features/auth/api/data';
import { getPlans } from '@/features/billing/api/data';
import { planQueries } from '@/features/billing/api/queries';
import { PlanList } from '@/features/billing/components/plan-list';
import { getSettings } from '@/features/settings/api/data';
import { settingsQueries } from '@/features/settings/api/queries';
import { getQueryClient } from '@/lib/query-client';

export const metadata: Metadata = { title: 'Plans' };

export default async function PlansPage() {
  if (!(await hasPermission('billing.manage'))) {
    return <PageContainer access={false}>{null}</PageContainer>;
  }
  const queryClient = getQueryClient();
  await Promise.all([
    queryClient.query({ ...planQueries.list(), queryFn: getPlans }),
    queryClient.query({ ...settingsQueries.current(), queryFn: getSettings })
  ]);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <PlanList />
    </HydrationBoundary>
  );
}
