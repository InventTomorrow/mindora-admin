'use client';

import { useSuspenseQuery } from '@tanstack/react-query';
import Link from 'next/link';
import PageContainer from '@/components/layout/page-container';
import { RelativeTime } from '@/components/relative-time';
import { StatusLabel } from '@/components/status-label';
import { settingsQueries } from '@/features/settings/api/queries';
import { useBreadcrumbTitle } from '@/hooks/use-breadcrumbs';
import { formatDay } from '@/lib/calendar-date';
import { CHANNEL_LABELS } from '@/lib/channels';
import { invoiceQueries } from '../api/queries';
import type { Invoice } from '../api/types';
import { invoiceStatus, PAYMENT_METHOD_LABELS } from '../constants/options';
import { InvoiceActions } from './invoice-actions';
import { InvoiceDocument } from './invoice-document';

export function InvoiceDetail({ id }: { id: string }) {
  const { data: invoice } = useSuspenseQuery(invoiceQueries.detail(id));
  const { data: settings } = useSuspenseQuery(settingsQueries.current());
  useBreadcrumbTitle(invoice.number);

  return (
    <PageContainer
      pageTitle={invoice.number}
      pageDescription={`For ${invoice.user.name}`}
      pageHeaderAction={<InvoiceActions invoice={invoice} />}
    >
      <div className='grid gap-8 lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-10'>
        <aside aria-label='Invoice status' className='flex flex-col gap-6 lg:order-last'>
          <section className='flex flex-col gap-2'>
            <h2 className='text-sm font-semibold'>Payment</h2>
            <StatusLabel {...invoiceStatus(invoice)} />
            <PaymentFacts invoice={invoice} />
          </section>
          <section className='flex flex-col gap-2 border-t pt-6'>
            <h2 className='text-sm font-semibold'>Delivery to {invoice.user.name}</h2>
            <DeliveryLog invoice={invoice} />
          </section>
          <p className='text-muted-foreground border-t pt-6 text-sm'>
            {invoice.createdBy
              ? `Created by ${invoice.createdBy.name}. `
              : 'Created automatically when the subscription period ended. '}
            {invoice.user.isDeleted ? (
              'This user’s account has been deleted.'
            ) : (
              <Link
                href={`/dashboard/users/${invoice.user.id}`}
                className='text-foreground focus-visible:ring-ring rounded-sm underline underline-offset-4 outline-none focus-visible:ring-2'
              >
                See this user
              </Link>
            )}
          </p>
        </aside>
        <InvoiceDocument invoice={invoice} settings={settings} />
      </div>
    </PageContainer>
  );
}

function PaymentFacts({ invoice }: { invoice: Invoice }) {
  const { status, dueOn, payment, cancelReason } = invoice;
  if (payment) {
    return (
      <p className='text-muted-foreground text-sm'>
        {PAYMENT_METHOD_LABELS[payment.method]} on {formatDay(payment.paidOn)}.
        {payment.reference && ` Reference ${payment.reference}.`}
        {payment.recordedBy && ` Recorded by ${payment.recordedBy.name}.`}
      </p>
    );
  }
  if (status === 'CANCELLED') {
    return <p className='text-muted-foreground text-sm'>{cancelReason}</p>;
  }
  return (
    <p className='text-muted-foreground text-sm'>
      Due {formatDay(dueOn)}. It becomes paid when the user pays in the app, or when you record a
      payment.
    </p>
  );
}

function DeliveryLog({ invoice: { deliveries } }: { invoice: Invoice }) {
  if (deliveries.length === 0) {
    return <p className='text-muted-foreground text-sm'>Not sent yet.</p>;
  }
  return (
    <ol className='flex flex-col gap-3 text-sm'>
      {deliveries.toReversed().map((delivery) => (
        <li key={delivery.id ?? `${delivery.at}-${delivery.channel}`}>
          <p>
            {CHANNEL_LABELS[delivery.channel]}
            {delivery.kind === 'REMINDER' && ', reminder'}
          </p>
          <p className='text-muted-foreground'>
            {delivery.status === 'FAILED' ? (
              <StatusLabel label='Couldn’t be delivered' icon='alertCircle' tone='destructive' />
            ) : delivery.status === 'QUEUED' ? (
              'Queued for delivery'
            ) : (
              <RelativeTime value={delivery.at} />
            )}
          </p>
        </li>
      ))}
    </ol>
  );
}
