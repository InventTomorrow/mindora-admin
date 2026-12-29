import { expect, test, type Page } from '@playwright/test';
import { format } from 'date-fns';
import { addMonths, fromCalendarDate, today } from '../src/lib/calendar-date';
import { open, send, signIn, toast, unique } from './support';

test.beforeEach(({ page }) => signIn(page.request, 'SUPER_ADMIN'));

async function fillInvoice(page: Page, user: { search: string; name: string }) {
  await page.getByRole('combobox', { name: /^User/ }).fill(user.search);
  await page.getByRole('option', { name: user.name }).click();
  await page.getByRole('button', { name: 'Add an item' }).click();
  const item = page.getByRole('listitem', { name: 'Item 1' });
  await item.getByLabel('Description (optional)').fill('Team workshop');
  await item.getByLabel('Price in USD *').fill('1,250.50');
}

test('create an invoice, send it by the user’s preferences and mark it paid', async ({ page }) => {
  await open(page, '/dashboard/invoices');
  await page.getByRole('button', { name: 'Create invoice' }).click();
  const sheet = page.getByRole('dialog', { name: 'Create invoice' });
  await sheet.getByRole('button', { name: 'Create invoice' }).click();
  await expect(page.getByText('Choose a user')).toBeVisible();
  await expect(page.getByText('Choose a plan or add an item')).toBeVisible();

  await fillInvoice(page, { search: 'jonas', name: 'Jonas Weber' });
  await page.getByRole('combobox', { name: 'Plan' }).click();
  await page.getByRole('option', { name: /Premium monthly/ }).click();
  const plan = page.getByRole('group', { name: 'Premium monthly' });
  await expect(plan.getByLabel('Price per month (USD) *')).toHaveValue('8.99');
  await plan.getByLabel('Months').fill('2');
  await expect(sheet.getByLabel('Due date *')).toHaveText(
    format(fromCalendarDate(addMonths(today(), 2)), 'PPP')
  );
  await expect(plan.getByText(/^Covers .+ to .+\.$/)).toBeVisible();
  await expect(sheet.getByText('$1,268.48')).toBeVisible();
  await expect(sheet.getByRole('link', { name: 'invoice settings' })).toBeVisible();
  await sheet.getByRole('button', { name: 'Create invoice' }).click();

  await expect(page.getByRole('heading', { level: 1, name: /^INV-/ })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Delivery to Jonas Weber' })).toBeVisible();
  await expect(page.getByText('Unpaid', { exact: true })).toBeVisible();

  const file = page.waitForEvent('download', { timeout: 30_000 });
  await page.getByRole('button', { name: 'Download PDF' }).click();
  expect((await file).suggestedFilename()).toMatch(/^INV-\d+\.pdf$/);

  await page.getByRole('button', { name: 'Mark as paid' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Reference').fill('HBL-20931');
  await dialog.getByRole('button', { name: 'Mark as paid' }).click();
  await expect(toast(page, 'marked as paid')).toBeVisible();
  await expect(page.getByText('Paid', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Mark as paid' })).toHaveCount(0);
});

test('control invoice and reminder delivery in settings', async ({ page }) => {
  const response = await page.request.get('/api/admin/settings');
  expect(response.ok()).toBe(true);
  const settings: Record<string, unknown> = await response.json();
  try {
    await send(page.request, 'PUT', '/settings', {
      ...settings,
      invoiceNotify: { mode: 'NONE', channels: [] }
    });
    await open(page, '/dashboard/invoices?create=true');
    await fillInvoice(page, { search: 'ines', name: 'Ines Moreau' });
    await page.getByRole('dialog').getByRole('button', { name: 'Create invoice' }).click();
    await page
      .getByRole('row', { name: /Ines Moreau Unpaid/ })
      .getByRole('link', { name: /^INV-\d+ Ines Moreau$/ })
      .click();
    await expect(page.getByRole('button', { name: 'Send', exact: true })).toBeVisible();

    await send(page.request, 'PUT', '/settings', {
      ...settings,
      invoiceNotify: { mode: 'CHANNELS', channels: ['IN_APP'] }
    });
    await page.getByRole('button', { name: 'Send', exact: true }).click();
    const dialog = page.getByRole('dialog');
    await expect(
      dialog.getByRole('link', { name: 'View invoice delivery settings' })
    ).toBeVisible();
    await dialog.getByRole('button', { name: 'Send invoice' }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByRole('heading', { name: 'Delivery to Ines Moreau' })).toBeVisible();
  } finally {
    await send(page.request, 'PUT', '/settings', settings);
  }

  await page.getByRole('button', { name: 'More actions' }).click();
  await page.getByRole('menuitem', { name: 'Cancel invoice' }).click();
  await page.getByRole('dialog').getByLabel('Reason *').fill('Sent by mistake');
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel invoice' }).click();
  await expect(toast(page, 'cancelled')).toBeVisible();
});

test('a finished subscription period shows up as an unpaid invoice', async ({ page }) => {
  await page.clock.install();
  await open(page, '/dashboard/invoices?name=aisha');
  await expect(
    page.getByRole('row', { name: /Aisha Khan Unpaid.*Subscription, automatically/ })
  ).toBeVisible();
  await open(page, '/dashboard/invoices?name=aisha&page=2');

  const invoiceRequests: URLSearchParams[] = [];
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (request.method() === 'GET' && url.pathname === '/api/admin/invoices') {
      invoiceRequests.push(url.searchParams);
    }
  });
  const filters = page.getByRole('dialog', { name: 'Filters' });
  await expect(async () => {
    const trigger = page.getByRole('button', { name: 'Filters', exact: true });
    if ((await trigger.getAttribute('aria-expanded')) !== 'true') await trigger.click();
    await expect(filters).toBeVisible({ timeout: 500 });
  }).toPass();
  const apply = filters.getByRole('button', { name: 'Apply filters' });
  const reset = filters.getByRole('button', { name: 'Reset filters' });
  await expect(apply).toBeDisabled();
  await filters.getByRole('button', { name: 'Made by', exact: true }).click();
  await page.getByRole('option', { name: 'Subscription, automatically' }).click();
  await page.keyboard.press('Escape');
  await filters.getByRole('button', { name: 'Status', exact: true }).click();
  await page.getByRole('option', { name: 'Unpaid', exact: true }).click();
  await page.keyboard.press('Escape');
  await page.clock.runFor(500);
  expect(invoiceRequests).toHaveLength(0);
  expect(new URL(page.url()).searchParams.get('page')).toBe('2');
  expect(new URL(page.url()).searchParams.has('source')).toBe(false);
  expect(new URL(page.url()).searchParams.has('status')).toBe(false);

  await apply.click();
  await expect(page.getByRole('button', { name: 'Filters (2)', exact: true })).toBeVisible();
  await expect
    .poll(() => invoiceRequests.map((params) => Object.fromEntries(params)))
    .toEqual([
      expect.objectContaining({
        page: '1',
        search: 'aisha',
        source: 'SUBSCRIPTION',
        status: 'UNPAID'
      })
    ]);

  await page.getByRole('button', { name: 'Filters (2)', exact: true }).click();
  await expect(apply).toBeDisabled();
  await reset.click();
  await page.keyboard.press('Escape');
  await expect(filters).toBeHidden();
  await page.getByRole('button', { name: 'Filters (2)', exact: true }).click();
  await expect(apply).toBeDisabled();
  await reset.click();
  await page.clock.runFor(500);
  expect(invoiceRequests).toHaveLength(1);
  await expect(page).toHaveURL(/source=SUBSCRIPTION/);
  await apply.click();
  await expect(page.getByRole('button', { name: 'Filters', exact: true })).toBeVisible();
  await expect(page).toHaveURL(/name=aisha/);
  await expect(page).not.toHaveURL(/[?&](source|status)=/);
});

test('add a plan, with a price that has to be an amount', async ({ page }) => {
  const name = unique('Student');
  await open(page, '/dashboard/plans');
  await page.getByRole('button', { name: 'Add a plan' }).click();
  const sheet = page.getByRole('dialog');
  await sheet.getByLabel('Name *').fill(name);
  await sheet.getByLabel('Price in USD *').fill('free');
  await sheet.getByRole('button', { name: 'Add plan' }).click();
  await expect(sheet.getByText('Enter an amount, such as 8.99')).toBeVisible();
  await sheet.getByLabel('Price in USD *').fill('4.5');
  await sheet.getByRole('button', { name: 'Add plan' }).click();
  await expect(sheet.getByText('Choose at least three visible features')).toBeVisible();
  for (const label of ['The full library', 'Offline reading', 'The AI book assistant']) {
    await sheet.getByRole('checkbox', { name: label, exact: true }).check();
  }
  await sheet.getByRole('button', { name: 'Add plan' }).click();
  await expect(toast(page, `${name} added`)).toBeVisible();
  await expect(page.getByText('$4.50')).toBeVisible();
});

test('pick catalog features and set one regional price by hand', async ({ page }) => {
  const name = unique('Family');
  await open(page, '/dashboard/plans');
  await page.getByRole('button', { name: 'Add a plan' }).click();
  const sheet = page.getByRole('dialog');
  await sheet.getByLabel('Name *').fill(name);
  for (const label of ['The full library', 'Offline reading', 'The AI book assistant']) {
    await sheet.getByRole('checkbox', { name: label, exact: true }).check();
  }

  await sheet.getByLabel('Price in USD *').fill('1');
  await sheet.getByRole('button', { name: /^Regional prices/ }).click();
  const euro = sheet.getByLabel('EUR Euro');
  const rupee = sheet.getByLabel('PKR Pakistani Rupee');
  await expect(euro).toHaveValue('0.86');
  await expect(rupee).toHaveValue('281.00');

  await rupee.fill('250');
  await expect(sheet.getByText('11% below the converted 281.00')).toBeVisible();
  await sheet.getByLabel('Price in USD *').fill('10');
  await expect(euro).toHaveValue('8.60');
  await expect(rupee).toHaveValue('250');
  await sheet.getByRole('button', { name: 'Use the converted price in PKR' }).click();
  await expect(rupee).toHaveValue('2810.00');

  await rupee.fill('cheap');
  await sheet.getByRole('button', { name: /^Regional prices/ }).click();
  await sheet.getByRole('button', { name: 'Add plan' }).click();
  await expect(rupee).toBeFocused();
  await expect(sheet.getByText('Enter an amount, or leave it empty')).toBeVisible();
  await rupee.fill('');
  await sheet.getByRole('button', { name: 'Add plan' }).click();
  await expect(toast(page, `${name} added`)).toBeVisible();
  const row = page.getByRole('listitem').filter({ hasText: name });
  await expect(row.getByText('Offline reading')).toBeVisible();
  await expect(row.getByText(/In other currencies: €8\.60/)).not.toContainText('PKR');
});

test('a default currency picks each plan’s own price', async ({ page }) => {
  await open(page, '/dashboard/preferences');
  await page.getByRole('combobox', { name: 'Default currency' }).click();
  const saved = page.waitForResponse((res) => res.request().method() === 'PUT' && res.ok());
  await page.getByRole('option', { name: /PKR/ }).click();
  await saved;

  await open(page, '/dashboard/invoices/new');
  await page.getByRole('combobox', { name: 'Plan' }).click();
  await page.getByRole('option', { name: /Premium monthly/ }).click();
  await expect(page.getByLabel('Price per month (PKR) *')).toHaveValue('1500.00');
  await page.getByRole('combobox', { name: 'Currency *' }).click();
  await page.getByRole('option', { name: /GBP/ }).click();
  await expect(page.getByLabel('Price per month (GBP) *')).toHaveValue('6.74');
  await page.getByRole('combobox', { name: /^User/ }).fill('farid');
  await page.getByRole('option', { name: 'Farid Haddad' }).click();
  await expect(page.getByRole('combobox', { name: 'Currency *' })).toContainText('AED');
  await expect(page.getByLabel('Price per month (AED) *')).toHaveValue('32.99');

  await open(page, '/dashboard/preferences');
  await page.getByRole('combobox', { name: 'Default currency' }).click();
  const reset = page.waitForResponse((res) => res.request().method() === 'PUT' && res.ok());
  await page.getByRole('option', { name: 'Same as the business' }).click();
  await reset;
});

test('suspend a user and end the suspension', async ({ page }) => {
  await open(page, '/dashboard/users/user_12');
  await page.getByRole('button', { name: 'Suspend' }).click();
  await page.getByRole('alertdialog').getByLabel('Reason').fill('Shared their account');
  await page.getByRole('alertdialog').getByRole('button', { name: 'Suspend' }).click();
  await expect(page.getByText('Shared their account')).toBeVisible();
  await page.getByRole('button', { name: 'End suspension' }).click();
  await expect(page.getByText('Shared their account')).toHaveCount(0);
});

test('editors can’t open anything about money', async ({ page }) => {
  await signIn(page.request, 'CONTENT_EDITOR');
  await open(page, '/dashboard/books');
  await expect(page.getByRole('link', { name: 'Invoices' })).toHaveCount(0);
  for (const path of ['users', 'plans', 'subscriptions', 'invoices', 'invoices/new', 'settings']) {
    await page.goto(`/dashboard/${path}`);
    await expect(page.getByText('You don’t have access')).toBeVisible();
  }
});
