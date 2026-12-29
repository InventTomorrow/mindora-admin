'use client';

import { useSuspenseQuery } from '@tanstack/react-query';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { FactList } from '@/components/fact-list';
import { Icons } from '@/components/icons';
import PageContainer from '@/components/layout/page-container';
import { StatusLabel } from '@/components/status-label';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import type { Invoice, Subscription } from '@/features/billing/api/types';
import {
  BILLER_LABELS,
  INTERVAL_LABELS,
  invoiceStatus,
  SUBSCRIPTION_STATUS
} from '@/features/billing/constants/options';
import { CreateInvoiceLink } from '@/features/billing/components/create-invoice-link';
import { SubscriptionActions } from '@/features/billing/components/subscription-actions';
import { describePeriodEnd } from '@/features/billing/utils/describe-subscription';
import { useBreadcrumbTitle } from '@/hooks/use-breadcrumbs';
import { formatDay } from '@/lib/calendar-date';
import { listChannels } from '@/lib/channels';
import { formatDate } from '@/lib/format';
import { formatMoney } from '@/lib/money';
import { userQueries } from '../api/queries';
import { USER_STATUS } from '../constants/options';
import { EmailUnverified } from './email-unverified';
import { Owes } from './owes';
import { PasswordLinkPanel } from './password-link-panel';
import { SuspendButton } from './suspend-button';
import { UserMenu } from './user-menu';

export function UserDetail({ id }: { id: string }) {
  const { data: user } = useSuspenseQuery(userQueries.detail(id));
  useBreadcrumbTitle(user.name);
  const region: [string, ReactNode][] = user.countryCode
    ? [
        [
          'Region',
          new Intl.DisplayNames('en', { type: 'region' }).of(user.countryCode) ?? user.countryCode
        ]
      ]
    : [];

  return (
    <PageContainer
      pageTitle={user.name}
      pageDescription={user.email}
      pageHeaderAction={
        <>
          <SuspendButton user={user} />
          <CreateInvoiceLink userId={user.id} />
          <UserMenu user={user} />
        </>
      }
    >
      <div className='flex max-w-3xl flex-col gap-8'>
        {user.suspension && (
          <Alert>
            <Icons.lock />
            <AlertTitle>Suspended on {formatDate(user.suspension.at)}</AlertTitle>
            <AlertDescription>{user.suspension.reason ?? 'No reason was given.'}</AlertDescription>
          </Alert>
        )}
        {!user.emailVerifiedAt && <EmailUnverified user={user} />}
        <section aria-label='Account'>
          <FactList
            facts={[
              ['Status', <StatusLabel key='status' {...USER_STATUS[user.status]} />],
              [
                'Email',
                user.emailVerifiedAt
                  ? `Verified on ${formatDate(user.emailVerifiedAt)}`
                  : 'Not verified'
              ],
              ['Joined', formatDate(user.joinedAt)],
              ...region,
              ['Owes', <Owes key='owes' user={user} />],
              [
                'Billing messages',
                user.billingChannels.length
                  ? listChannels(user.billingChannels)
                  : 'Turned off by this user'
              ]
            ]}
          />
        </section>
        {!user.suspension && (
          <PasswordLinkPanel key={`${user.id}:${user.email}`} id={user.id} email={user.email} />
        )}
        <section className='flex flex-col gap-3'>
          <div className='flex flex-wrap items-center justify-between gap-2'>
            <h2 className='text-base font-semibold'>Subscription</h2>
            {user.subscription && user.subscription.status !== 'ENDED' ? (
              <SubscriptionActions subscription={user.subscription} />
            ) : (
              <CreateInvoiceLink userId={user.id} subscription />
            )}
          </div>
          <SubscriptionFacts subscription={user.subscription} />
        </section>
        <section className='flex flex-col gap-3'>
          <h2 className='text-base font-semibold'>Invoices</h2>
          <UserInvoices invoices={user.invoices} />
        </section>
      </div>
    </PageContainer>
  );
}

function SubscriptionFacts({ subscription }: { subscription: Subscription | null }) {
  if (!subscription) {
    return (
      <p className='text-muted-foreground text-sm'>
        No subscription. This user can open the free books.
      </p>
    );
  }
  const { plan, price, currency, interval, status, biller, startedOn } = subscription;
  return (
    <FactList
      facts={[
        [
          'Plan',
          price == null || !currency || !interval
            ? plan.name
            : `${plan.name}, ${formatMoney(price, currency)} ${INTERVAL_LABELS[interval]}`
        ],
        ['Status', <StatusLabel key='status' {...SUBSCRIPTION_STATUS[status]} />],
        ['Starts on', startedOn ? formatDay(startedOn) : 'Not reported'],
        ['Billed by', BILLER_LABELS[biller]],
        ['When the period ends', describePeriodEnd(subscription)]
      ]}
    />
  );
}

function UserInvoices({ invoices }: { invoices: Invoice[] }) {
  if (invoices.length === 0) {
    return <p className='text-muted-foreground text-sm'>No invoices yet.</p>;
  }
  return (
    <ul className='divide-y rounded-lg border'>
      {invoices.map((invoice) => (
        <li key={invoice.id}>
          <Link
            href={`/dashboard/invoices/${invoice.id}`}
            className='hover:bg-muted focus-visible:ring-ring flex flex-wrap items-center gap-x-4 gap-y-1 p-3 outline-none focus-visible:ring-2 focus-visible:ring-inset'
          >
            <span className='min-w-0 flex-1'>
              <span className='block font-medium'>{invoice.number}</span>
              <span className='text-muted-foreground block truncate text-sm'>
                Due {formatDay(invoice.dueOn)}
              </span>
            </span>
            <StatusLabel {...invoiceStatus(invoice)} />
            <span className='font-medium tabular-nums'>
              {formatMoney(invoice.total, invoice.currency)}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
