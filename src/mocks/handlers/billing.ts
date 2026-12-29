import type {
  Invoice,
  InvoicesResponse,
  RegionalPrice,
  Subscription
} from '@/features/billing/api/types';
import {
  cancelInvoiceSchema,
  invoiceInputSchema,
  invoiceUpdateSchema,
  paymentInputSchema,
  planInputSchema,
  planUpdateSchema,
  subscriptionInputSchema,
  subscriptionUpdateSchema,
  type InvoiceInput
} from '@/features/billing/schemas/billing';
import { planPriceIn } from '@/features/billing/utils/plan-price';
import { today } from '@/lib/calendar-date';
import { notifyChoiceSchema } from '@/lib/channels';
import type { Currency } from '@/lib/money';
import {
  nextNumber,
  notifyReader,
  periodEndOf,
  toInvoice,
  toPlan,
  toSubscription
} from '../billing';
import {
  getDb,
  newId,
  type InvoiceRecord,
  type PlanRecord,
  type AdminUserRecord,
  type SubscriptionRecord
} from '../db';
import {
  listParam,
  MockHttpError,
  notFound,
  paginate,
  parseBody,
  sortBy,
  type MockRoute
} from '../http';
import { sampleRates } from '../exchange-rates';
import { notifyUsers } from '../notify-users';

const permission = 'billing.manage' as const;

const userRef = ({ id, name, email }: AdminUserRecord) => ({ id, name: name ?? email });

function assertPlanNameIsFree(name: string, exceptId?: string) {
  const isTaken = getDb().plans.some(
    (plan) =>
      plan.id !== exceptId &&
      plan.status === 'ACTIVE' &&
      plan.name.toLowerCase() === name.toLowerCase()
  );
  if (isTaken) throw new MockHttpError(409, 'PLAN_EXISTS', `A plan called ${name} already exists`);
}

function assertPrices(prices: RegionalPrice[], main: Currency) {
  if (!prices.some((row) => row.currency === main)) return;
  throw new MockHttpError(422, 'PRICE_REPEATED', `The price in ${main} is already the main one`);
}

function assertPlanFeatures(ids: string[], current: string[] = []) {
  const options = getDb().managedOptions.filter(
    (option) => option.kind === 'PLAN_FEATURE' && ids.includes(option.id)
  );
  if (
    options.length !== ids.length ||
    options.filter((item) => item.visible).length < 3 ||
    options.some((item) => !item.visible && !current.includes(item.id))
  ) {
    throw new MockHttpError(
      422,
      'PLAN_FEATURES_REQUIRED',
      'Choose at least three visible plan features'
    );
  }
}

const planRoutes: MockRoute[] = [
  {
    method: 'GET',
    path: '/admin/plans',
    permission,
    handle: () => getDb().plans.map(toPlan)
  },
  {
    method: 'GET',
    path: '/admin/exchange-rates',
    permission,
    handle: sampleRates
  },
  {
    method: 'POST',
    path: '/admin/plans',
    permission,
    handle: ({ body }) => {
      const input = parseBody(planInputSchema, body);
      assertPlanNameIsFree(input.name);
      assertPlanFeatures(input.featureIds);
      const db = getDb();
      assertPrices(input.prices, db.settings.currency);
      const plan: PlanRecord = {
        ...input,
        features: [],
        id: newId('plan'),
        currency: db.settings.currency,
        status: 'ACTIVE'
      };
      db.plans.push(plan);
      return toPlan(plan);
    }
  },
  {
    method: 'PATCH',
    path: '/admin/plans/:id',
    permission,
    handle: ({ params, body }) => {
      const plan = getDb().plans.find((p) => p.id === params.id);
      if (!plan) throw notFound('plan');
      const change = parseBody(planUpdateSchema, body);
      if (change.featureIds) assertPlanFeatures(change.featureIds, plan.featureIds);
      if (change.prices) assertPrices(change.prices, plan.currency);
      const isActive = (change.status ?? plan.status) === 'ACTIVE';
      if (isActive) assertPlanNameIsFree(change.name ?? plan.name, plan.id);
      // Subscriptions hold their own price and interval, so this never changes what anyone pays
      return toPlan(Object.assign(plan, change));
    }
  },
  {
    method: 'DELETE',
    path: '/admin/plans/:id',
    permission,
    handle: ({ params }) => {
      const db = getDb();
      const plan = db.plans.find((p) => p.id === params.id);
      if (!plan) throw notFound('plan');
      // Ended ones count too: people's history has to say what they had
      if (db.subscriptions.some((s) => s.planId === plan.id)) {
        throw new MockHttpError(
          409,
          'PLAN_IN_USE',
          `People have subscribed to ${plan.name}. Archive it instead`
        );
      }
      if (
        db.invoices.some(
          (invoice) =>
            invoice.status === 'UNPAID' &&
            invoice.source === 'MANUAL' &&
            invoice.plan?.id === plan.id
        )
      ) {
        throw new MockHttpError(
          409,
          'PLAN_INVOICE_PENDING',
          'This plan has unpaid invoices. Archive it to keep those invoices payable.'
        );
      }
      db.plans = db.plans.filter((p) => p !== plan);
    }
  }
];

function findInvoice(id: string) {
  const invoice = getDb().invoices.find((i) => i.id === id);
  if (!invoice) throw notFound('invoice');
  return invoice;
}

function assertUnpaid(invoice: InvoiceRecord) {
  if (invoice.status === 'UNPAID') return;
  const state = invoice.status === 'PAID' ? 'already paid' : 'cancelled';
  throw new MockHttpError(409, 'INVOICE_CLOSED', `${invoice.number} is ${state}`);
}

/** Overdue is an unpaid invoice past its due date, so it filters like a status of its own. */
const matchesStatus = (invoice: Invoice, statuses: string[]) =>
  !statuses.length ||
  statuses.includes(invoice.status) ||
  (invoice.isOverdue && statuses.includes('OVERDUE'));

function outstandingOf(invoices: Invoice[]): InvoicesResponse['outstanding'] {
  const totals = new Map<Currency, { total: number; overdue: number; count: number }>();
  for (const { status, isOverdue, currency, total } of invoices) {
    if (status !== 'UNPAID') continue;
    const sum = totals.get(currency) ?? { total: 0, overdue: 0, count: 0 };
    totals.set(currency, {
      total: sum.total + total,
      overdue: sum.overdue + (isOverdue ? total : 0),
      count: sum.count + 1
    });
  }
  return [...totals].map(([currency, sum]) => ({ currency, ...sum }));
}

/** The plan's own line and the period it covers. The name and interval come from the plan. */
function chargePlan(
  input: InvoiceInput['plan'],
  currency: Currency,
  /** The plan an invoice being edited already has. It may have been archived since. */
  current?: Pick<InvoiceRecord, 'currency' | 'plan' | 'planInterval'>
): Pick<InvoiceRecord, 'plan' | 'lines' | 'period' | 'planInterval'> {
  if (!input) return { plan: null, lines: [], period: null, planInterval: null };
  const plan = getDb().plans.find((p) => p.id === input.id);
  const isOffered = plan?.status === 'ACTIVE' && planPriceIn(plan, currency) !== null;
  const samePlan = current && plan?.id === current.plan?.id;
  if (!plan || (!isOffered && (!samePlan || current.currency !== currency))) {
    throw new MockHttpError(422, 'PLAN_UNAVAILABLE', `This plan isn’t offered in ${currency}`);
  }
  const { quantity, unitPrice, startsOn: start } = input;
  const interval = (samePlan && current.planInterval) || plan.interval;
  return {
    plan: { id: plan.id, name: plan.name },
    lines: [{ description: plan.name, quantity, unitPrice }],
    planInterval: interval,
    period: { start, end: periodEndOf(start, interval, quantity) }
  };
}

function activatePlan(invoice: InvoiceRecord) {
  const { userId, plan, planInterval, period, lines, currency } = invoice;
  if (!plan || !planInterval || !period) return;
  if (!getDb().plans.some((product) => product.id === plan.id)) throw notFound('plan');
  if (period.end <= today()) {
    throw new MockHttpError(
      422,
      'INVOICE_PERIOD_ENDED',
      'Edit the invoice to choose a plan period that has not ended'
    );
  }
  const existing = getDb().subscriptions.find((subscription) => subscription.userId === userId);
  if (existing && existing.status !== 'ENDED') {
    throw new MockHttpError(409, 'ALREADY_SUBSCRIBED', 'This reader already has a subscription');
  }
  const subscription: SubscriptionRecord = {
    id: existing?.id ?? newId('sub'),
    userId,
    planId: plan.id,
    biller: 'DIRECT',
    status: period.start > today() ? 'SCHEDULED' : 'ACTIVE',
    price: lines[0].unitPrice,
    currency,
    interval: planInterval,
    startedOn: period.start,
    periodStart: period.start,
    periodEnd: period.end,
    periodsBilled: 0,
    invoiceManaged: true
  };
  if (existing) Object.assign(existing, subscription);
  else getDb().subscriptions.push(subscription);
}

const nameExtras = (lines: InvoiceInput['lines']) =>
  lines.map((line) => ({ ...line, description: line.description ?? 'Other charge' }));

const invoiceRoutes: MockRoute[] = [
  {
    method: 'GET',
    path: '/admin/billing-worker',
    permission,
    handle: () => ({ lastSuccessAt: new Date().toISOString(), created: 0, backlog: 0 })
  },
  {
    method: 'GET',
    path: '/admin/invoices',
    permission,
    handle: ({ query }): InvoicesResponse => {
      const invoices = getDb().invoices.map(toInvoice);
      const search = query.get('search')?.trim().toLowerCase() ?? '';
      const statuses = listParam(query, 'status');
      const sources = listParam(query, 'source');
      const matches = invoices.filter(
        (invoice) =>
          `${invoice.number} ${invoice.user.name} ${invoice.user.email}`
            .toLowerCase()
            .includes(search) &&
          matchesStatus(invoice, statuses) &&
          (query.get('delivery') !== 'FAILED' ||
            invoice.deliveries.findLast(({ channel }) => channel === 'EMAIL')?.status ===
              'FAILED') &&
          (!sources.length ||
            sources.includes(invoice.requestedByReader ? 'READER_REQUEST' : invoice.source))
      );
      const fields = {
        name: (invoice: Invoice) => invoice.number,
        total: (invoice: Invoice) => invoice.total,
        dueOn: (invoice: Invoice) => invoice.dueOn
      };
      return {
        ...paginate(sortBy(matches, query, fields, 'name.desc'), query),
        outstanding: outstandingOf(invoices)
      };
    }
  },
  {
    method: 'POST',
    path: '/admin/invoices',
    permission,
    handle: ({ body, user: adminUser }) => {
      const { notify, payment, plan, lines, ...input } = parseBody(invoiceInputSchema, body);
      const db = getDb();
      if (!db.users.some((user) => user.id === input.userId)) {
        throw new MockHttpError(422, 'USER_UNKNOWN', 'This user no longer exists');
      }
      const charged = chargePlan(plan, input.currency);
      const invoice: InvoiceRecord = {
        ...input,
        ...charged,
        lines: [...charged.lines, ...nameExtras(lines)],
        id: newId('inv'),
        number: nextNumber(),
        source: 'MANUAL',
        status: payment ? 'PAID' : 'UNPAID',
        issuedOn: today(),
        payment: payment
          ? { ...payment, paidOn: payment.paidOn ?? today(), recordedBy: userRef(adminUser) }
          : null,
        cancelReason: null,
        deliveries: [],
        createdBy: userRef(adminUser),
        subscriptionId: null,
        overdueReported: false
      };
      if (invoice.payment) {
        if (invoice.payment.paidOn > today()) {
          throw new MockHttpError(422, 'PAID_IN_FUTURE', 'A payment can’t be in the future');
        }
        activatePlan(invoice);
      }
      db.invoices.push(invoice);
      notifyReader(invoice, notify ?? db.settings.invoiceNotify, 'INVOICE');
      return toInvoice(invoice);
    }
  },
  {
    method: 'GET',
    path: '/admin/invoices/:id',
    permission,
    handle: ({ params }) => toInvoice(findInvoice(params.id))
  },
  {
    method: 'PATCH',
    path: '/admin/invoices/:id',
    permission,
    handle: ({ params, body }) => {
      const invoice = findInvoice(params.id);
      const { plan, lines, ...input } = parseBody(invoiceUpdateSchema, body);
      assertUnpaid(invoice);
      if (invoice.source === 'SUBSCRIPTION') {
        throw new MockHttpError(
          409,
          'INVOICE_AUTOMATIC',
          'Invoices made for a subscription can’t be edited. Cancel it and create another'
        );
      }
      const charged = chargePlan(plan, input.currency, invoice);
      return toInvoice(
        Object.assign(invoice, input, charged, {
          lines: [...charged.lines, ...nameExtras(lines)],
          // A later due date starts the clock again
          overdueReported: invoice.overdueReported && input.dueOn < today()
        })
      );
    }
  },
  {
    method: 'DELETE',
    path: '/admin/invoices/:id',
    permission,
    handle: ({ params }) => {
      const db = getDb();
      const invoice = findInvoice(params.id);
      if (
        invoice.source !== 'MANUAL' ||
        invoice.status === 'PAID' ||
        invoice.deliveries.length > 0
      ) {
        throw new MockHttpError(
          409,
          'INVOICE_ON_RECORD',
          `${invoice.number} has to stay on record. Cancel it instead`
        );
      }
      db.invoices = db.invoices.filter((i) => i !== invoice);
    }
  },
  {
    method: 'POST',
    path: '/admin/invoices/:id/payment',
    permission,
    handle: ({ params, body, user: adminUser }) => {
      const invoice = findInvoice(params.id);
      const payment = parseBody(paymentInputSchema, body);
      assertUnpaid(invoice);
      if (payment.paidOn > today()) {
        throw new MockHttpError(422, 'PAID_IN_FUTURE', 'A payment can’t be in the future');
      }
      activatePlan(invoice);
      invoice.status = 'PAID';
      invoice.payment = { ...payment, recordedBy: userRef(adminUser) };
      const saved = toInvoice(invoice);
      notifyUsers(
        {
          topic: 'BILLING',
          title: `${invoice.number} was paid`,
          body: `Recorded by ${userRef(adminUser).name} for ${saved.user.name}`,
          href: `/dashboard/invoices/${invoice.id}`
        },
        { except: adminUser.id }
      );
      return saved;
    }
  },
  {
    method: 'POST',
    path: '/admin/invoices/:id/notify',
    permission,
    handle: ({ params, body }) => {
      const invoice = findInvoice(params.id);
      const choice = body ? parseBody(notifyChoiceSchema, body) : getDb().settings.invoiceNotify;
      assertUnpaid(invoice);
      notifyReader(invoice, choice, invoice.deliveries.length ? 'REMINDER' : 'INVOICE');
      return toInvoice(invoice);
    }
  },
  {
    method: 'POST',
    path: '/admin/invoices/:id/cancel',
    permission,
    handle: ({ params, body }) => {
      const invoice = findInvoice(params.id);
      const { reason } = parseBody(cancelInvoiceSchema, body);
      assertUnpaid(invoice);
      return toInvoice(Object.assign(invoice, { status: 'CANCELLED', cancelReason: reason }));
    }
  }
];

const subscriptionRoutes: MockRoute[] = [
  {
    method: 'GET',
    path: '/admin/subscriptions',
    permission,
    handle: ({ query }) => {
      const search = query.get('search')?.trim().toLowerCase() ?? '';
      const statuses = listParam(query, 'status');
      const billers = listParam(query, 'biller');
      const matches = getDb()
        .subscriptions.map(toSubscription)
        .filter(
          ({ user, plan, status, biller }) =>
            `${user.name} ${user.email} ${plan.name}`.toLowerCase().includes(search) &&
            (!statuses.length || statuses.includes(status)) &&
            (!billers.length || billers.includes(biller))
        );
      const fields = {
        name: (subscription: Subscription) => subscription.user.name,
        periodEnd: (subscription: Subscription) => subscription.periodEnd ?? ''
      };
      return paginate(sortBy(matches, query, fields, 'periodEnd.asc'), query);
    }
  },
  {
    method: 'POST',
    path: '/admin/subscriptions',
    permission,
    handle: ({ body }) => {
      const { userId, planId, currency } = parseBody(subscriptionInputSchema, body);
      const db = getDb();
      if (!db.users.some((user) => user.id === userId)) {
        throw new MockHttpError(422, 'USER_UNKNOWN', 'This user no longer exists');
      }
      if (db.subscriptions.some((s) => s.userId === userId && s.status !== 'ENDED')) {
        throw new MockHttpError(409, 'ALREADY_SUBSCRIBED', 'This user already has a subscription');
      }
      const plan = db.plans.find((p) => p.id === planId);
      const price = plan?.status === 'ACTIVE' ? planPriceIn(plan, currency) : null;
      if (!plan || price === null) {
        throw new MockHttpError(422, 'PLAN_UNAVAILABLE', `This plan isn’t offered in ${currency}`);
      }
      const start = today();
      const subscription: SubscriptionRecord = {
        id: newId('sub'),
        userId,
        planId,
        biller: 'DIRECT',
        status: 'ACTIVE',
        price,
        currency,
        interval: plan.interval,
        startedOn: start,
        periodStart: start,
        periodEnd: periodEndOf(start, plan.interval),
        periodsBilled: 0
      };
      db.subscriptions.push(subscription);
      return toSubscription(subscription);
    }
  },
  {
    method: 'PATCH',
    path: '/admin/subscriptions/:id',
    permission,
    handle: ({ params, body }) => {
      const subscription = getDb().subscriptions.find((s) => s.id === params.id);
      if (!subscription) throw notFound('subscription');
      const { status } = parseBody(subscriptionUpdateSchema, body);
      if (subscription.biller === 'STORE') {
        throw new MockHttpError(
          409,
          'STORE_SUBSCRIPTION',
          'Only the user can change this one, in the App Store or Google Play'
        );
      }
      if (subscription.status === 'ENDED') {
        throw new MockHttpError(409, 'SUBSCRIPTION_ENDED', 'This subscription has ended');
      }
      subscription.status = status;
      if (status === 'ENDED') subscription.periodEnd = today();
      return toSubscription(subscription);
    }
  }
];

export const billingRoutes = [...planRoutes, ...invoiceRoutes, ...subscriptionRoutes];
