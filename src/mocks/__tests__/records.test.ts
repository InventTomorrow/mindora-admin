import { beforeEach, describe, expect, it } from 'vitest';
import type { Invoice, Subscription } from '@/features/billing/api/types';
import type { UserDetail } from '@/features/users/api/types';
import { getDb, resetDb } from '../db';
import { signIn } from './support';

beforeEach(() => resetDb());

const DUE = '2099-01-01';
const draft = {
  currency: 'USD',
  plan: null,
  lines: [{ description: 'Workshop', quantity: 1, unitPrice: 5000 }],
  dueOn: DUE,
  note: null
};
const person = { name: 'Nadia Aziz', email: 'Nadia@Example.com', emailVerified: false };

describe('users', () => {
  it('are added unverified unless dashboard users vouch for the email', async () => {
    const call = await signIn('SUPER_ADMIN');
    const { status, body } = await call<UserDetail>('POST', '/admin/users', person);
    expect(status).toBe(201);
    expect(body).toMatchObject({ email: 'nadia@example.com', status: 'UNVERIFIED', plan: 'FREE' });
    const verified = await call<UserDetail>('POST', `/admin/users/${body.id}/verify-email`);
    expect(verified.body.status).toBe('ACTIVE');
    expect((await call('POST', `/admin/users/${body.id}/send-verification`)).code).toBe(
      'ALREADY_VERIFIED'
    );
  });

  it('keep one account per email, and verify a new address again', async () => {
    const call = await signIn('SUPER_ADMIN');
    const taken = { email: 'liam.byrne@example.com' };
    expect((await call('POST', '/admin/users', { ...person, ...taken })).code).toBe('EMAIL_TAKEN');
    expect((await call('PATCH', '/admin/users/user_1', taken)).code).toBe('EMAIL_TAKEN');
    const renamed = await call<UserDetail>('PATCH', '/admin/users/user_1', { name: 'Aisha K' });
    expect(renamed.body.emailVerifiedAt).not.toBeNull();
    const moved = await call<UserDetail>('PATCH', '/admin/users/user_1', {
      email: 'a@example.com'
    });
    expect(moved.body).toMatchObject({ name: 'Aisha K', emailVerifiedAt: null });
  });

  it('can’t be deleted while they owe us, and leave their invoices behind', async () => {
    const call = await signIn('SUPER_ADMIN');
    expect((await call('DELETE', '/admin/users/user_2')).code).toBe('USER_HAS_BILLING');
    expect((await call('DELETE', '/admin/users/user_9')).status).toBe(204);
    const invoice = await call<Invoice>('GET', '/admin/invoices/inv_1');
    expect(invoice.body.user).toMatchObject({ name: 'Ines Moreau', isDeleted: true });
  });

  it('are out of reach for editors', async () => {
    const call = await signIn('CONTENT_EDITOR');
    expect((await call('POST', '/admin/users', person)).status).toBe(403);
    expect((await call('POST', '/admin/users/user_1/verify-email')).status).toBe(403);
    expect((await call('DELETE', '/admin/users/user_9')).status).toBe(403);
  });
});

describe('subscriptions', () => {
  it('start once per user, and only ours can be cancelled', async () => {
    const call = await signIn('SUPER_ADMIN');
    const input = { userId: 'user_9', planId: 'plan_monthly', currency: 'PKR' };
    const { body } = await call<Subscription>('POST', '/admin/subscriptions', input);
    expect(body).toMatchObject({ biller: 'DIRECT', status: 'ACTIVE', price: 150000 });
    expect((await call('POST', '/admin/subscriptions', input)).code).toBe('ALREADY_SUBSCRIBED');
    const ending = await call<Subscription>('PATCH', `/admin/subscriptions/${body.id}`, {
      status: 'ENDING'
    });
    expect(ending.body.status).toBe('ENDING');
    const store = getDb().subscriptions.find((s) => s.biller === 'STORE');
    const refused = await call('PATCH', `/admin/subscriptions/${store?.id}`, { status: 'ENDING' });
    expect(refused.code).toBe('STORE_SUBSCRIPTION');
  });

  it('keep the plan they’re on from being deleted', async () => {
    const call = await signIn('SUPER_ADMIN');
    expect((await call('DELETE', '/admin/plans/plan_monthly')).code).toBe('PLAN_IN_USE');
  });
});

describe('invoices', () => {
  it('can be changed and deleted until someone has received them', async () => {
    const call = await signIn('SUPER_ADMIN');
    const create = (mode: string) =>
      call<Invoice>('POST', '/admin/invoices', {
        ...draft,
        userId: 'user_9',
        notify: { mode, channels: [] }
      });
    const kept = (await create('NONE')).body;
    const edited = await call<Invoice>('PATCH', `/admin/invoices/${kept.id}`, {
      ...draft,
      lines: [{ description: null, quantity: 2, unitPrice: 5000 }]
    });
    expect(edited.body.total).toBe(10000);
    expect((await call('DELETE', `/admin/invoices/${kept.id}`)).status).toBe(204);

    const sent = (await create('PREFERENCES')).body;
    expect(sent.deliveries.length).toBeGreaterThan(0);
    expect((await call('DELETE', `/admin/invoices/${sent.id}`)).code).toBe('INVOICE_ON_RECORD');
    expect((await call('PATCH', '/admin/invoices/inv_1', draft)).code).toBe('INVOICE_CLOSED');
  });
});
