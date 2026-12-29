import type { Metadata } from 'next';
import PageContainer from '@/components/layout/page-container';
import { hasPermission } from '@/features/auth/api/data';
import { CreateInvoiceLink } from '@/features/billing/components/create-invoice-link';
import { InvoiceListing } from '@/features/billing/components/invoice-listing';
import { searchParamsCache } from '@/lib/searchparams';

export const metadata: Metadata = { title: 'Invoices' };

export default async function InvoicesPage({ searchParams }: PageProps<'/dashboard/invoices'>) {
  if (!(await hasPermission('billing.manage'))) {
    return <PageContainer access={false}>{null}</PageContainer>;
  }
  await searchParamsCache.parse(searchParams);

  return (
    <PageContainer
      pageTitle='Invoices'
      pageDescription='Invoices created by dashboard users or generated automatically for subscriptions.'
      pageHeaderAction={<CreateInvoiceLink />}
    >
      <InvoiceListing />
    </PageContainer>
  );
}
