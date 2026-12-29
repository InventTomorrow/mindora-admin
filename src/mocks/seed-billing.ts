import { addDays, addMonths, today } from '@/lib/calendar-date';
import { toSlug } from '@/features/categories/schemas/category';
import type { Channel } from '@/lib/channels';
import type { InvoiceRecord, MockDb, PlanRecord, SubscriptionRecord, UserRecord } from './db';

/** Invented people on a reserved domain. `plan` is the plan they subscribe to. */
const PEOPLE: {
  name: string;
  channels?: Channel[];
  countryCode?: UserRecord['countryCode'];
  preferredCurrency?: UserRecord['preferredCurrency'];
  plan?: 'monthly' | 'yearly';
  biller?: 'DIRECT' | 'STORE';
  /** Days since the current period began. */
  daysIn?: number;
  ending?: boolean;
  suspended?: string;
  unverified?: boolean;
}[] = [
  { name: 'Aisha Khan', plan: 'monthly', biller: 'DIRECT', daysIn: 33 },
  { name: 'Bilal Ahmed', plan: 'monthly', biller: 'DIRECT', daysIn: 12, channels: ['IN_APP'] },
  { name: 'Carla Mendes', plan: 'yearly', biller: 'DIRECT', daysIn: 200 },
  { name: 'Daniel Okafor', plan: 'monthly', biller: 'STORE', daysIn: 8 },
  { name: 'Elif Demir', plan: 'yearly', biller: 'STORE', daysIn: 90 },
  { name: 'Farid Haddad', channels: [], countryCode: 'AE', preferredCurrency: 'AED' },
  { name: 'Grace Lin', plan: 'monthly', biller: 'DIRECT', daysIn: 26, ending: true },
  { name: 'Hassan Raza', suspended: 'Shared their account with a class' },
  { name: 'Ines Moreau' },
  { name: 'Jonas Weber', channels: ['EMAIL'] },
  { name: 'Kavya Iyer', plan: 'monthly', biller: 'STORE', daysIn: 20 },
  { name: 'Liam Byrne', unverified: true }
];

const PLANS: Omit<PlanRecord, 'featureIds'>[] = [
  {
    id: 'plan_monthly',
    name: 'Premium monthly',
    features: ['The full library', 'Offline reading', 'The AI book assistant'],
    price: 899,
    currency: 'USD',
    prices: [
      { currency: 'EUR', price: 773, isCustom: false },
      { currency: 'GBP', price: 674, isCustom: false },
      { currency: 'PKR', price: 150000, isCustom: true },
      { currency: 'AED', price: 3299, isCustom: false }
    ],
    interval: 'MONTH',
    status: 'ACTIVE',
    visibility: 'PUBLIC'
  },
  {
    id: 'plan_yearly',
    name: 'Premium yearly',
    features: [
      'The full library',
      'Offline reading',
      'The AI book assistant',
      'A lower price for the year'
    ],
    price: 5999,
    currency: 'USD',
    prices: [
      { currency: 'EUR', price: 5159, isCustom: false },
      { currency: 'GBP', price: 4499, isCustom: false },
      { currency: 'PKR', price: 1000000, isCustom: true },
      { currency: 'AED', price: 22016, isCustom: false }
    ],
    interval: 'YEAR',
    status: 'ACTIVE',
    visibility: 'PUBLIC'
  }
];

const isoDaysAgo = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();

export const seedFeatureId = (name: string) => `feature_${toSlug(name)}`;

export function createBilling(): Pick<
  MockDb,
  'users' | 'plans' | 'subscriptions' | 'invoices' | 'settings'
> {
  const now = today();
  const users = PEOPLE.map((person, i): UserRecord => {
    const [first, last] = person.name.toLowerCase().split(' ');
    return {
      id: `user_${i + 1}`,
      name: person.name,
      email: `${first}.${last}@example.com`,
      emailVerifiedAt: person.unverified ? null : isoDaysAgo(400 - i * 31),
      joinedAt: isoDaysAgo(400 - i * 31),
      suspension: person.suspended ? { reason: person.suspended, at: isoDaysAgo(3) } : null,
      countryCode: person.countryCode,
      preferredCurrency: person.preferredCurrency,
      billingChannels: person.channels ?? ['IN_APP', 'EMAIL']
    };
  });

  const subscriptions = PEOPLE.flatMap((person, i): SubscriptionRecord[] => {
    const plan = PLANS.find((p) => p.id === `plan_${person.plan}`);
    if (!plan) return [];
    const periodStart = addDays(now, -(person.daysIn ?? 0));
    return [
      {
        id: `sub_${i + 1}`,
        userId: `user_${i + 1}`,
        planId: plan.id,
        biller: person.biller ?? 'DIRECT',
        status: person.ending ? 'ENDING' : 'ACTIVE',
        price: plan.price,
        currency: plan.currency,
        interval: plan.interval,
        startedOn: periodStart,
        periodStart,
        periodEnd: addMonths(periodStart, plan.interval === 'YEAR' ? 12 : 1),
        periodsBilled: 0
      }
    ];
  });

  const base = {
    source: 'MANUAL',
    currency: 'USD',
    plan: null,
    note: null,
    period: null,
    cancelReason: null,
    subscriptionId: null,
    createdBy: { id: 'user_admin', name: 'Sana Malik' }
  } as const;
  const sent = (days: number) => [
    { channel: 'IN_APP', kind: 'INVOICE', status: 'SENT', at: isoDaysAgo(days) } as const,
    { channel: 'EMAIL', kind: 'INVOICE', status: 'SENT', at: isoDaysAgo(days) } as const
  ];
  const invoices: InvoiceRecord[] = [
    {
      ...base,
      id: 'inv_1',
      number: 'INV-0001',
      userId: 'user_9',
      status: 'PAID',
      lines: [{ description: 'Team workshop: Deep Work', quantity: 1, unitPrice: 25000 }],
      issuedOn: addDays(now, -45),
      dueOn: addDays(now, -31),
      payment: {
        method: 'ONLINE',
        paidOn: addDays(now, -40),
        reference: null,
        recordedBy: null
      },
      deliveries: sent(45),
      overdueReported: true
    },
    {
      ...base,
      id: 'inv_2',
      number: 'INV-0002',
      userId: 'user_10',
      status: 'UNPAID',
      plan: { id: 'plan_yearly', name: 'Premium yearly' },
      lines: [
        { description: 'Premium yearly', quantity: 3, unitPrice: 5999 },
        { description: 'Setting up team accounts', quantity: 1, unitPrice: 4000 }
      ],
      note: 'Three seats for the product team.',
      period: { start: addDays(now, -20), end: addMonths(addDays(now, -20), 12) },
      issuedOn: addDays(now, -20),
      dueOn: addDays(now, -6),
      payment: null,
      deliveries: sent(20),
      overdueReported: false
    },
    {
      ...base,
      id: 'inv_3',
      number: 'INV-0003',
      userId: 'user_12',
      status: 'CANCELLED',
      period: { start: addDays(now, -15), end: addMonths(addDays(now, -15), 1) },
      plan: { id: 'plan_monthly', name: 'Premium monthly' },
      lines: [{ description: 'Premium monthly', quantity: 1, unitPrice: 899 }],
      issuedOn: addDays(now, -15),
      dueOn: addDays(now, -1),
      payment: null,
      cancelReason: 'Sent to the wrong person',
      deliveries: [],
      overdueReported: true
    }
  ];

  return {
    users,
    plans: structuredClone(PLANS).map((plan) => ({
      ...plan,
      featureIds: plan.features.map(seedFeatureId)
    })),
    subscriptions,
    invoices,
    settings: {
      businessName: 'Mindora',
      billingEmail: 'billing@example.com',
      businessAddress: null,
      currency: 'USD',
      paymentTermsDays: 14,
      invoiceNotify: { mode: 'PREFERENCES', channels: [] },
      automaticNotify: { mode: 'PREFERENCES', channels: [] }
    }
  };
}
