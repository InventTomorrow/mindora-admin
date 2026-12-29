import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Invoice, InvoicesResponse, Plan } from '@/features/billing/api/types';
import type { NotificationsResponse } from '@/features/notifications/api/types';
import type { UserDetail } from '@/features/users/api/types';
import { addDays, addMonths } from '@/lib/calendar-date';
import type { NotifyChoice } from '@/lib/channels';
import { runBilling } from '../billing';
import { getDb, resetDb, type SubscriptionRecord } from '../db';
import { signIn } from './support';

/** Local noon, so the calendar day is the same in every time zone. */
const setDay = (day: string) => vi.setSystemTime(new Date(`${day}T12:00:00`));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  setDay('2026-01-31');
  resetDb();
});
afterEach(() => vi.useRealTimers());

function only(change: Partial<SubscriptionRecord>) {
  const db = getDb();
  const subscription: SubscriptionRecord = {
    ...db.subscriptions[0],
    userId: 'user_1',
    biller: 'DIRECT',
    status: 'ACTIVE',
    interval: 'MONTH',
    startedOn: '2026-01-31',
    periodStart: '2026-01-31',
    periodEnd: '2026-02-28',
    periodsBilled: 0,
    ...change
  };
  db.subscriptions = [subscription];
  db.invoices = [];
  db.notifications = [];
  return subscription;
}

describe('automatic invoices', () => {
  it('creates one payable renewal for a prepaid plan and waits for payment', () => {
    const subscription = only({ invoiceManaged: true });
    setDay('2026-02-28');
    runBilling();
    runBilling();
    expect(subscription.status).toBe('ENDED');
    expect(getDb().invoices).toHaveLength(1);
    expect(getDb().invoices[0]).toMatchObject({
      status: 'UNPAID',
      source: 'SUBSCRIPTION',
      planInterval: 'MONTH',
      period: { start: '2026-02-28', end: '2026-03-28' }
    });
  });

  it('bills a period once, on the day it ends', () => {
    const subscription = only({});
    setDay('2026-02-27');
    runBilling();
    expect(getDb().invoices).toHaveLength(0);

    setDay('2026-02-28');
    runBilling();
    runBilling();
    expect(getDb().invoices).toHaveLength(1);
    expect(getDb().invoices[0]).toMatchObject({
      status: 'UNPAID',
      source: 'SUBSCRIPTION',
      issuedOn: '2026-02-28',
      dueOn: '2026-03-14',
      period: { start: '2026-01-31', end: '2026-02-28' },
      createdBy: null
    });
    // Back to the 31st: a short month doesn't move the day for good
    expect(subscription.periodEnd).toBe('2026-03-31');
  });

  it('catches up when several periods have ended', () => {
    only({});
    setDay('2026-05-01');
    runBilling();
    expect(getDb().invoices.map((invoice) => invoice.issuedOn)).toEqual([
      '2026-02-28',
      '2026-03-31',
      '2026-04-30'
    ]);
    expect(new Set(getDb().invoices.map((invoice) => invoice.number)).size).toBe(3);
  });

  it('never invoices people who already paid a store', () => {
    const subscription = only({ biller: 'STORE' });
    setDay('2026-03-01');
    runBilling();
    expect(getDb().invoices).toHaveLength(0);
    expect(subscription.periodStart).toBe('2026-02-28');
  });

  it('bills a cancelled subscription one last time', () => {
    const subscription = only({ status: 'ENDING' });
    setDay('2026-06-01');
    runBilling();
    expect(getDb().invoices).toHaveLength(1);
    expect(subscription.status).toBe('ENDED');
  });

  it.each<[NotifyChoice, string[]]>([
    [{ mode: 'PREFERENCES', channels: [] }, ['EMAIL']],
    [{ mode: 'CHANNELS', channels: ['PUSH'] }, ['PUSH']],
    [{ mode: 'NONE', channels: [] }, []]
  ])('tells the user by the setting %j', (automaticNotify, channels) => {
    only({ userId: 'user_10' });
    getDb().settings.automaticNotify = automaticNotify;
    setDay('2026-02-28');
    runBilling();
    expect(getDb().invoices[0].deliveries.map((d) => d.channel)).toEqual(channels);
  });

  it('tells dashboard users once when an invoice becomes overdue', () => {
    only({});
    setDay('2026-03-15');
    runBilling();
    runBilling();
    const overdue = getDb().notifications.filter((n) => n.title.includes('overdue'));
    expect(overdue).toHaveLength(1);
    expect(overdue[0].userId).toBe('user_admin');
  });
});

describe('invoices made by dashboard users', () => {
  const input = (notify: NotifyChoice, change: object = {}) => ({
    userId: 'user_10',
    currency: 'USD',
    plan: null,
    lines: [
      { description: 'Workshop', quantity: 3, unitPrice: 1010 },
      { description: 'Setup', quantity: 1, unitPrice: 5 }
    ],
    note: '',
    dueOn: '2026-02-14',
    notify,
    ...change
  });
  const silently: NotifyChoice = { mode: 'NONE', channels: [] };

  it('starts unpaid and goes out the way the dashboard user chose', async () => {
    const admin = await signIn('SUPER_ADMIN');
    const create = (notify: NotifyChoice) =>
      admin<Invoice>('POST', '/admin/invoices', input(notify));

    const { status, body } = await create(silently);
    expect(status).toBe(201);
    expect(body).toMatchObject({ status: 'UNPAID', source: 'MANUAL', total: 3035, deliveries: [] });

    const byPreference = await create({ mode: 'PREFERENCES', channels: [] });
    expect(byPreference.body.deliveries.map((d) => d.channel)).toEqual(['EMAIL']);
    const chosen = await create({ mode: 'CHANNELS', channels: ['IN_APP', 'PUSH'] });
    expect(chosen.body.deliveries.map((d) => d.channel)).toEqual(['IN_APP', 'PUSH']);
  });

  it('refuses a choice with no channels, an unknown user and no items', async () => {
    const admin = await signIn('SUPER_ADMIN');
    const create = (body: object) => admin('POST', '/admin/invoices', body);
    expect((await create(input({ mode: 'CHANNELS', channels: [] }))).status).toBe(422);
    expect((await create(input(silently, { userId: 'user_gone' }))).code).toBe('USER_UNKNOWN');
    expect((await create(input(silently, { lines: [] }))).status).toBe(422);
  });

  it('fills in the name and the period from the plan, and keeps the price that was agreed', async () => {
    const admin = await signIn('SUPER_ADMIN');
    const plan = { id: 'plan_yearly', quantity: 2, unitPrice: 5000, startsOn: '2026-02-01' };
    const { body } = await admin<Invoice>(
      'POST',
      '/admin/invoices',
      input(silently, { plan, lines: [{ description: ' ', quantity: 1, unitPrice: 100 }] })
    );
    expect(body).toMatchObject({
      plan: { id: 'plan_yearly', name: 'Premium yearly' },
      period: { start: '2026-02-01', end: '2028-02-01' },
      lines: [{ description: 'Premium yearly', unitPrice: 5000 }, { description: 'Other charge' }],
      total: 10100
    });
  });

  it('refuses a plan that is archived or has no price in the currency', async () => {
    const admin = await signIn('SUPER_ADMIN');
    const plan = { id: 'plan_monthly', quantity: 1, unitPrice: 899, startsOn: '2026-02-01' };
    const create = (currency: string) =>
      admin('POST', '/admin/invoices', input(silently, { plan, lines: [], currency }));
    expect((await create('PKR')).status).toBe(201);
    await admin('PATCH', '/admin/plans/plan_monthly', { prices: [] });
    expect((await create('PKR')).code).toBe('PLAN_UNAVAILABLE');
    expect((await create('USD')).status).toBe(201);
    await admin('PATCH', '/admin/plans/plan_monthly', { status: 'ARCHIVED' });
    expect((await create('USD')).code).toBe('PLAN_UNAVAILABLE');
  });

  it('is paid once and is then final', async () => {
    const admin = await signIn('SUPER_ADMIN');
    const { body } = await admin<Invoice>('POST', '/admin/invoices', input(silently));
    const pay = (paidOn: string) =>
      admin<Invoice>('POST', `/admin/invoices/${body.id}/payment`, {
        method: 'BANK_TRANSFER',
        paidOn,
        reference: ''
      });

    expect((await pay('2026-02-01')).code).toBe('PAID_IN_FUTURE');
    expect((await pay('2026-01-31')).body).toMatchObject({
      status: 'PAID',
      payment: { method: 'BANK_TRANSFER', paidOn: '2026-01-31', reference: null }
    });
    expect((await pay('2026-01-31')).code).toBe('INVOICE_CLOSED');
    const cancel = await admin('POST', `/admin/invoices/${body.id}/cancel`, { reason: 'Mistake' });
    expect(cancel.code).toBe('INVOICE_CLOSED');
  });

  it('counts only unpaid invoices as owed', async () => {
    const admin = await signIn('SUPER_ADMIN');
    const { body: before } = await admin<UserDetail>('GET', '/admin/users/user_10');
    expect(before).toMatchObject({ owes: [{ currency: 'USD', total: 21997 }], hasOverdue: true });
    await admin('POST', '/admin/invoices/inv_2/cancel', { reason: 'Sent twice' });
    const { body: after } = await admin<UserDetail>('GET', '/admin/users/user_10');
    expect(after).toMatchObject({ owes: [], hasOverdue: false });
  });

  it('finds overdue invoices with the status filter', async () => {
    const admin = await signIn('SUPER_ADMIN');
    const { body } = await admin<InvoicesResponse>('GET', '/admin/invoices?status=OVERDUE');
    expect(body.items.map((invoice) => invoice.number)).toEqual(['INV-0002']);
  });
});

it('keeps what subscribers pay when a plan’s price changes', async () => {
  const admin = await signIn('SUPER_ADMIN');
  await admin<Plan>('PATCH', '/admin/plans/plan_monthly', { price: 1299 });
  expect(getDb().subscriptions.find((s) => s.planId === 'plan_monthly')?.price).toBe(899);
});

it.each([
  ['GET', '/admin/users'],
  ['GET', '/admin/plans'],
  ['GET', '/admin/subscriptions'],
  ['POST', '/admin/invoices'],
  ['PUT', '/admin/settings']
])('editors and designers get 403 for %s %s', async (method, path) => {
  for (const role of ['CONTENT_EDITOR', 'DESIGNER'] as const) {
    const call = await signIn(role);
    expect((await call(method, path, {})).status).toBe(403);
  }
});

describe('user notifications', () => {
  it('belong to one person and follow their preferences', async () => {
    const admin = await signIn('SUPER_ADMIN');
    const editor = await signIn('CONTENT_EDITOR');
    const mine = (call: typeof admin) =>
      call<NotificationsResponse>('GET', '/admin/notifications?page=1&pageSize=20');

    const { body: billing } = await mine(admin);
    expect(billing.unreadCount).toBeGreaterThan(0);
    expect((await mine(editor)).body.items.map((n) => n.topic)).toEqual(['BOOKS', 'BOOKS']);

    // Someone else's id does nothing
    await editor('POST', '/admin/notifications/read', { ids: [billing.items[0].id] });
    expect((await mine(admin)).body.unreadCount).toBe(billing.unreadCount);
    await admin('POST', '/admin/notifications/read', {});
    expect((await mine(admin)).body.unreadCount).toBe(0);

    await admin('PUT', '/admin/me/preferences', {
      currency: null,
      notifications: { BILLING: [], TEAM: [], BOOKS: [] }
    });
    setDay('2027-12-01');
    const later = await signIn('SUPER_ADMIN');
    expect((await mine(later)).body.unreadCount).toBe(0);
  });
});

it('moves by whole months and days', () => {
  expect(addMonths('2026-01-31', 1)).toBe('2026-02-28');
  expect(addMonths('2028-02-29', 12)).toBe('2029-02-28');
  expect(addMonths('2026-11-15', 3)).toBe('2027-02-15');
  expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
});
