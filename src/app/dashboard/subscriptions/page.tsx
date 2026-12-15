import type { Metadata } from 'next';
import PageContainer from '@/components/layout/page-container';
import { hasPermission } from '@/features/auth/api/data';
import { SubscriptionListing } from '@/features/billing/components/subscription-listing';
import { StartSubscription } from '@/features/billing/components/subscription-sheet';
import { searchParamsCache } from '@/lib/searchparams';

export const metadata: Metadata = { title: 'Subscriptions' };

export default async function SubscriptionsPage({
  searchParams
}: PageProps<'/dashboard/subscriptions'>) {
  if (!(await hasPermission('billing.manage'))) {
    return <PageContainer access={false}>{null}</PageContainer>;
  }
  await searchParamsCache.parse(searchParams);

  return (
    <PageContainer
      pageTitle='Subscriptions'
      pageDescription='We send an invoice when each period ends. App store subscribers pay Apple or Google.'
      pageHeaderAction={<StartSubscription />}
    >
      <SubscriptionListing />
    </PageContainer>
  );
}
