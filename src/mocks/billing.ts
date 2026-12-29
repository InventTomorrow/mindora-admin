import type { Invoice, Plan, PlanInterval, Subscription } from '@/features/billing/api/types';
import { addDays, addMonths, formatDay, today, type CalendarDate } from '@/lib/calendar-date';
import { resolveChannels, type NotifyChoice } from '@/lib/channels';
import { formatMoney } from '@/lib/money';
import { getDb, newId, type InvoiceRecord, type PlanRecord, type SubscriptionRecord } from './db';
import { notifyUsers } from './notify-users';

export const totalOf = ({ lines }: Pick<InvoiceRecord, 'lines'>) =>
  lines.reduce((sum, line) => sum + line.quantity * line.unitPrice, 0);

export const monthsIn = (interval: PlanInterval) => (interval === 'YEAR' ? 12 : 1);

export const isOverdue = ({ status, dueOn }: InvoiceRecord) =>
  status === 'UNPAID' && dueOn < today();

const userRef = (userId: string) => {
  const user = getDb().users.find((u) => u.id === userId);
  return { id: userId, name: user?.name ?? 'Deleted user', email: user?.email ?? '' };
};

export function toInvoice(record: InvoiceRecord): Invoice {
  const { userId, billedTo, subscriptionId: _, overdueReported: __, ...invoice } = record;
  return {
    ...invoice,
    user: billedTo ? { id: userId, ...billedTo, isDeleted: true } : userRef(userId),
    total: totalOf(record),
    isOverdue: isOverdue(record)
  };
}

/** The first day after a period that starts on `start`. */
export const periodEndOf = (start: CalendarDate, interval: PlanInterval, count = 1) =>
  addMonths(start, monthsIn(interval) * count);

export function toSubscription(record: SubscriptionRecord): Subscription {
  const { userId, planId, periodsBilled: _, ...subscription } = record;
  const plan = getDb().plans.find((p) => p.id === planId);
  return {
    ...subscription,
    user: userRef(userId),
    plan: { id: planId, name: plan?.name ?? 'Deleted plan' }
  };
}

export const toPlan = (plan: PlanRecord): Plan => ({
  ...plan,
  features: getDb()
    .managedOptions.filter((option) => option.visible && plan.featureIds.includes(option.id))
    .map((option) => option.name),
  subscriberCount: getDb().subscriptions.filter((s) => s.planId === plan.id && s.status !== 'ENDED')
    .length
});

export const nextNumber = () => {
  const last = Math.max(0, ...getDb().invoices.map((i) => Number(i.number.replace('INV-', ''))));
  return `INV-${String(last + 1).padStart(4, '0')}`;
};

/** Records what would be sent. The mock sends nothing to anyone. */
export function notifyReader(
  invoice: InvoiceRecord,
  choice: NotifyChoice,
  kind: 'INVOICE' | 'REMINDER'
) {
  const user = getDb().users.find((u) => u.id === invoice.userId);
  const at = new Date().toISOString();
  for (const channel of resolveChannels(choice, user?.billingChannels ?? [])) {
    invoice.deliveries.push({ channel, kind, status: 'SENT', at });
  }
}

function billPeriod(subscription: SubscriptionRecord, issuedOn: CalendarDate) {
  const db = getDb();
  const plan = db.plans.find((p) => p.id === subscription.planId);
  const { interval, price, currency, userId } = subscription;
  const renewal = subscription.invoiceManaged;
  if (
    renewal &&
    (plan?.status !== 'ACTIVE' ||
      db.users.find((user) => user.id === userId)?.suspension ||
      db.invoices.some(
        (invoice) =>
          invoice.userId === userId &&
          invoice.status === 'UNPAID' &&
          invoice.planInterval &&
          invoice.period &&
          invoice.period.end > issuedOn
      ))
  )
    return;
  const start = renewal ? issuedOn : subscription.periodStart;
  const end = renewal ? periodEndOf(start, interval) : subscription.periodEnd;
  const invoice: InvoiceRecord = {
    id: newId('inv'),
    number: nextNumber(),
    userId,
    subscriptionId: subscription.id,
    source: 'SUBSCRIPTION',
    status: 'UNPAID',
    currency,
    plan: plan ? { id: plan.id, name: plan.name } : null,
    ...(renewal && { planInterval: interval }),
    lines: [
      {
        description: `${plan?.name ?? 'Subscription'}, ${formatDay(start)} to ${formatDay(addDays(end, -1))}`,
        quantity: 1,
        unitPrice: price
      }
    ],
    note: null,
    issuedOn,
    dueOn: addDays(issuedOn, db.settings.paymentTermsDays),
    period: { start, end },
    payment: null,
    cancelReason: null,
    deliveries: [],
    createdBy: null,
    overdueReported: false
  };
  db.invoices.push(invoice);
  notifyReader(invoice, db.settings.automaticNotify, 'INVOICE');
  notifyUsers({
    topic: 'BILLING',
    title: `${invoice.number} created automatically`,
    body: `${formatMoney(price, currency)} for ${userRef(userId).name}’s subscription`,
    href: `/dashboard/invoices/${invoice.id}`
  });
}

/**
 * What the server's daily billing job will do: one invoice for each period that has ended, and one
 * alert for each invoice that has become overdue. The mock runs it on every request. Safe to
 * run again, because a billed period is moved past straight away.
 */
export function runBilling() {
  const db = getDb();
  const now = today();

  for (const subscription of db.subscriptions) {
    if (subscription.status === 'SCHEDULED' && subscription.startedOn <= now)
      subscription.status = 'ACTIVE';
    while (subscription.status !== 'ENDED' && subscription.periodEnd <= now) {
      if (subscription.biller === 'DIRECT') {
        if (!subscription.invoiceManaged) billPeriod(subscription, subscription.periodEnd);
        else if (subscription.status === 'ACTIVE') billPeriod(subscription, now);
      }
      if (subscription.invoiceManaged || subscription.status === 'ENDING') {
        subscription.status = 'ENDED';
        break;
      }
      const months = monthsIn(subscription.interval);
      subscription.periodsBilled += 1;
      subscription.periodStart = subscription.periodEnd;
      // Counted from the first day, so a subscription begun on the 31st doesn't drift to the 28th
      subscription.periodEnd = addMonths(
        subscription.startedOn,
        months * (subscription.periodsBilled + 1)
      );
    }
  }

  for (const invoice of db.invoices) {
    if (!isOverdue(invoice) || invoice.overdueReported) continue;
    invoice.overdueReported = true;
    notifyUsers({
      topic: 'BILLING',
      title: `${invoice.number} is overdue`,
      body: `${userRef(invoice.userId).name} owes ${formatMoney(totalOf(invoice), invoice.currency)}`,
      href: `/dashboard/invoices/${invoice.id}`
    });
  }
}
