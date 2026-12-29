import type { Metadata } from 'next';
import Link from 'next/link';
import PageContainer from '@/components/layout/page-container';
import { hasPermission } from '@/features/auth/api/data';
import { InvoiceSheet } from '@/features/billing/components/invoice-sheet';
import { SubscriptionListing } from '@/features/billing/components/subscription-listing';
import { buttonVariants } from '@/components/ui/button';
import { InvoiceListing } from '@/features/billing/components/invoice-listing';
import { BillingWorkerStatus } from '@/features/billing/components/billing-worker-status';
import { searchParamsCache } from '@/lib/searchparams';

export const metadata: Metadata = { title: 'Invoices' };

export default async function InvoicesPage({ searchParams }: PageProps<'/dashboard/invoices'>) {
  if (!(await hasPermission('billing.manage'))) {
    return <PageContainer access={false}>{null}</PageContainer>;
  }
  const params = await searchParams;
  await searchParamsCache.parse(params);
  const subscriptions = params.view === 'subscriptions';
  const savedViews = [
    {
      label: 'All invoices',
      query: '',
      active: !params.source && !params.status && !params.delivery
    },
    {
      label: 'Reader requests',
      query: '?source=READER_REQUEST',
      active: params.source === 'READER_REQUEST'
    },
    { label: 'Overdue', query: '?status=OVERDUE', active: params.status === 'OVERDUE' },
    { label: 'Failed email', query: '?delivery=FAILED', active: params.delivery === 'FAILED' }
  ];

  return (
    <PageContainer
      pageTitle='Invoices'
      pageDescription='Manage invoices, payments and subscription access.'
      pageHeaderAction={<InvoiceSheet subscriptions={subscriptions} />}
    >
      <div className='flex flex-col gap-5'>
        <nav aria-label='Billing views' className='flex flex-wrap items-center gap-2'>
          <Link
            href='/dashboard/invoices'
            aria-current={subscriptions ? undefined : 'page'}
            className={buttonVariants({ variant: subscriptions ? 'ghost' : 'secondary' })}
          >
            Invoices
          </Link>
          <Link
            href='/dashboard/invoices?view=subscriptions'
            aria-current={subscriptions ? 'page' : undefined}
            className={buttonVariants({ variant: subscriptions ? 'secondary' : 'ghost' })}
          >
            Subscriptions
          </Link>
        </nav>
        <BillingWorkerStatus />
        {!subscriptions && (
          <nav aria-label='Saved invoice views' className='flex flex-wrap gap-2'>
            {savedViews.map(({ label, query, active }) => (
              <Link
                key={label}
                href={'/dashboard/invoices' + query}
                aria-current={active ? 'page' : undefined}
                className={buttonVariants({
                  variant: active ? 'secondary' : 'outline',
                  size: 'sm'
                })}
              >
                {label}
              </Link>
            ))}
          </nav>
        )}
        {subscriptions ? <SubscriptionListing /> : <InvoiceListing />}
      </div>
    </PageContainer>
  );
}
