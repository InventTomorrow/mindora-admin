import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import PageContainer from '@/components/layout/page-container';
import { getPreferences } from '@/features/account/api/data';
import { accountQueries } from '@/features/account/api/queries';
import { hasPermission } from '@/features/auth/api/data';
import { getInvoice, getPlans } from '@/features/billing/api/data';
import { planQueries } from '@/features/billing/api/queries';
import { InvoiceForm } from '@/features/billing/components/invoice-form';
import { canEditInvoice } from '@/features/billing/utils/invoice-rules';
import { getSettings } from '@/features/settings/api/data';
import { settingsQueries } from '@/features/settings/api/queries';
import { getQueryClient } from '@/lib/query-client';
import { orNotFound } from '@/lib/server/or-not-found';

export const metadata: Metadata = { title: 'Edit invoice' };

export default async function EditInvoicePage({
  params
}: PageProps<'/dashboard/invoices/[invoiceId]/edit'>) {
  if (!(await hasPermission('billing.manage'))) {
    return <PageContainer access={false}>{null}</PageContainer>;
  }
  const { invoiceId } = await params;
  const queryClient = getQueryClient();
  const [invoice] = await Promise.all([
    orNotFound(getInvoice(invoiceId)),
    queryClient.query({ ...planQueries.list(), queryFn: getPlans }),
    queryClient.query({ ...settingsQueries.current(), queryFn: getSettings }),
    queryClient.query({ ...accountQueries.preferences(), queryFn: getPreferences })
  ]);
  // Paid, cancelled or automatic: the invoice's own page says which
  if (!canEditInvoice(invoice)) redirect(`/dashboard/invoices/${invoice.id}`);

  return (
    <PageContainer
      pageTitle={`Edit ${invoice.number}`}
      pageDescription={`For ${invoice.user.name}. They aren’t told about changes unless you send it again.`}
    >
      <HydrationBoundary state={dehydrate(queryClient)}>
        <InvoiceForm user={{ ...invoice.user, billingChannels: [] }} invoice={invoice} />
      </HydrationBoundary>
    </PageContainer>
  );
}
