import { expect, test } from '@playwright/test';
import { open, send, signIn, toast, unique } from './support';

test.beforeEach(({ page }) => signIn(page.request, 'SUPER_ADMIN'));

const uniqueEmail = () => `reader.${Date.now().toString(36)}@example.com`;
const createUser = (page: Parameters<typeof open>[0], name: string) =>
  send<{ id: string }>(page.request, 'POST', '/users', {
    name,
    email: uniqueEmail(),
    emailVerified: true
  });

test('archive a plan, then delete it from the archive', async ({ page }) => {
  const name = unique('Trial');
  const response = await page.request.get('/api/admin/options/plan-features');
  const options: { id: string }[] = await response.json();
  await send(page.request, 'POST', '/plans', {
    name,
    featureIds: options.slice(0, 3).map((option) => option.id),
    price: 100,
    currency: 'USD',
    prices: [],
    interval: 'MONTH'
  });
  await open(page, '/dashboard/plans');
  await page.getByRole('button', { name: `Actions for ${name}` }).click();
  await page.getByRole('menuitem', { name: 'Archive' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Archive' }).click();
  await expect(page.getByRole('listitem', { name })).toHaveCount(0);

  await page.getByRole('tab', { name: /^Archived/ }).click();
  await expect(page).toHaveURL(/tab=archived/);
  await page.getByRole('button', { name: `Actions for ${name}` }).click();
  await page.getByRole('menuitem', { name: 'Delete' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete plan' }).click();
  await expect(toast(page, `${name} deleted`)).toBeVisible();
  await expect(page.getByRole('listitem', { name })).toHaveCount(0);
});

test('a plan with subscribers can be archived instead of deleted', async ({ page }) => {
  await open(page, '/dashboard/plans');
  await page.getByRole('button', { name: 'Actions for Premium monthly' }).click();
  await page.getByRole('menuitem', { name: 'Delete' }).click();
  const dialog = page.getByRole('alertdialog');
  await expect(dialog.getByRole('button', { name: 'Archive instead' })).toBeVisible();
  await dialog.getByRole('button', { name: 'Cancel' }).click();
});

test('add a user, verify their email, rename them and delete them', async ({ page }) => {
  const name = unique('Nadia');
  await open(page, '/dashboard/users');
  await page.getByRole('button', { name: 'Add a user' }).click();
  const sheet = page.getByRole('dialog');
  await sheet.getByLabel('Name *').fill(name);
  await sheet.getByLabel('Email *').fill('liam.byrne@example.com');
  await sheet.getByRole('button', { name: 'Add user' }).click();
  await expect(sheet.getByText('Another user already has this email')).toBeVisible();
  await sheet.getByLabel('Email *').fill(uniqueEmail());
  await sheet.getByRole('button', { name: 'Add user' }).click();

  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
  await page.getByRole('button', { name: 'Mark as verified' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Mark as verified' }).click();
  await expect(page.getByText(/^Verified on/)).toBeVisible();

  await page.getByRole('button', { name: 'More actions' }).click();
  await page.getByRole('menuitem', { name: 'Edit' }).click();
  await sheet.getByLabel('Name *').fill(`${name} Aziz`);
  await sheet.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByRole('heading', { level: 1, name: `${name} Aziz` })).toBeVisible();

  const setup = page.getByRole('region', { name: 'Password setup' });
  const link = setup.getByRole('textbox', { name: 'Password setup link' });
  await expect(link).toHaveCount(0);
  await setup.getByRole('button', { name: 'Generate link' }).click();
  await expect(link).toHaveValue(/\/reset-password\?token=/);
  const original = await link.inputValue();
  await setup.getByRole('button', { name: 'Resend password email' }).click();
  await expect(setup.getByText(/Password email sent/)).toBeVisible();
  await expect(link).not.toHaveValue(original);

  await page.getByRole('button', { name: 'More actions' }).click();
  await page.getByRole('menuitem', { name: 'Delete' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete user' }).click();
  await expect(page).toHaveURL(/\/dashboard\/users$/);
});

test('activate a subscription with a paid invoice and end access from billing', async ({
  page
}) => {
  const name = unique('Omar');
  const user = await createUser(page, name);
  await open(page, `/dashboard/users/${user.id}`);
  await page.getByRole('link', { name: 'Add subscription' }).click();
  const sheet = page.getByRole('dialog', { name: 'Add subscription' });
  await expect(sheet.getByRole('combobox', { name: /^User/ })).toHaveValue(name);
  await sheet.getByRole('combobox', { name: 'Plan' }).click();
  await page.getByRole('option', { name: /Premium monthly/ }).click();
  await sheet.getByRole('checkbox', { name: 'Mark as paid' }).click();
  await sheet.getByRole('button', { name: 'Create paid invoice' }).click();
  await expect(page.getByText('Paid', { exact: true })).toBeVisible();

  await open(page, '/dashboard/invoices?view=subscriptions');
  await page.getByRole('button', { name: `Subscription actions for ${name}` }).click();
  await page.getByRole('menuitem', { name: 'End access now' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'End subscription' }).click();
  await expect(toast(page, `${name}’s subscription ended`)).toBeVisible();
});

test('edit an unsent invoice, then delete it', async ({ page }) => {
  const user = await createUser(page, unique('Priya'));
  const invoice = await send<{ id: string; number: string }>(page.request, 'POST', '/invoices', {
    userId: user.id,
    currency: 'USD',
    plan: null,
    lines: [{ description: 'Workshop', quantity: 1, unitPrice: 5000 }],
    dueOn: '2099-01-01',
    note: null,
    notify: { mode: 'NONE', channels: [] }
  });
  await open(page, `/dashboard/invoices/${invoice.id}`);
  await page.getByRole('button', { name: 'More actions' }).click();
  await page.getByRole('menuitem', { name: 'Edit' }).click();
  await page.getByLabel('Price in USD *').fill('75');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(toast(page, `${invoice.number} saved`)).toBeVisible();
  await expect(page.getByText('$75.00').first()).toBeVisible();

  await page.getByRole('button', { name: 'More actions' }).click();
  await page.getByRole('menuitem', { name: 'Delete' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete invoice' }).click();
  await expect(page).toHaveURL(/\/dashboard\/invoices$/);
});

test('remove a notification', async ({ page }) => {
  await open(page, '/dashboard/notifications');
  const buttons = page.getByRole('button', { name: /^Remove “/ });
  const before = await buttons.count();
  await buttons.last().click();
  await expect(toast(page, 'Notification removed')).toBeVisible();
  await expect(buttons).toHaveCount(before - 1);
});
