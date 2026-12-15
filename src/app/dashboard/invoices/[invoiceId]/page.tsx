import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import type { Metadata } from 'next';
import PageContainer from '@/components/layout/page-container';
import { hasPermission } from '@/features/auth/api/data';
import { getInvoice } from '@/features/billing/api/data';
import { invoiceQueries } from '@/features/billing/api/queries';
import { InvoiceDetail } from '@/features/billing/components/invoice-detail';
import { getSettings } from '@/features/settings/api/data';
import { settingsQueries } from '@/features/settings/api/queries';
import { getQueryClient } from '@/lib/query-client';
import { orNotFound } from '@/lib/server/or-not-found';

type Props = PageProps<'/dashboard/invoices/[invoiceId]'>;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  if (!(await hasPermission('billing.manage'))) return { title: 'Invoice' };
  return { title: (await orNotFound(getInvoice((await params).invoiceId))).number };
}

export default async function InvoicePage({ params }: Props) {
  if (!(await hasPermission('billing.manage'))) {
    return <PageContainer access={false}>{null}</PageContainer>;
  }
  const { invoiceId } = await params;
  const queryClient = getQueryClient();
  const invoice = await orNotFound(getInvoice(invoiceId));
  queryClient.setQueryData(invoiceQueries.detail(invoiceId).queryKey, invoice);
  await queryClient.query({ ...settingsQueries.current(), queryFn: getSettings });

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <InvoiceDetail id={invoiceId} />
    </HydrationBoundary>
  );
}
