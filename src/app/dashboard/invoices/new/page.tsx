import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import type { Metadata } from 'next';
import PageContainer from '@/components/layout/page-container';
import { getPreferences } from '@/features/account/api/data';
import { accountQueries } from '@/features/account/api/queries';
import { hasPermission } from '@/features/auth/api/data';
import { getPlans } from '@/features/billing/api/data';
import { planQueries } from '@/features/billing/api/queries';
import { InvoiceForm } from '@/features/billing/components/invoice-form';
import { getSettings } from '@/features/settings/api/data';
import { settingsQueries } from '@/features/settings/api/queries';
import { getUser } from '@/features/users/api/data';
import { getQueryClient } from '@/lib/query-client';
import { orNotFound } from '@/lib/server/or-not-found';

export const metadata: Metadata = { title: 'Create an invoice' };

export default async function NewInvoicePage({
  searchParams
}: PageProps<'/dashboard/invoices/new'>) {
  if (!(await hasPermission('billing.manage'))) {
    return <PageContainer access={false}>{null}</PageContainer>;
  }
  const { user: userId } = await searchParams;
  const queryClient = getQueryClient();
  const [user] = await Promise.all([
    typeof userId === 'string' ? orNotFound(getUser(userId)) : null,
    queryClient.query({ ...planQueries.list(), queryFn: getPlans }),
    queryClient.query({ ...settingsQueries.current(), queryFn: getSettings }),
    queryClient.query({ ...accountQueries.preferences(), queryFn: getPreferences })
  ]);

  return (
    <PageContainer
      pageTitle='Create an invoice'
      pageDescription='It stays unpaid until the user pays it.'
    >
      <HydrationBoundary state={dehydrate(queryClient)}>
        <InvoiceForm
          user={
            user && {
              id: user.id,
              name: user.name,
              email: user.email,
              billingChannels: user.billingChannels
            }
          }
        />
      </HydrationBoundary>
    </PageContainer>
  );
}
