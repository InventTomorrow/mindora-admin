import { expect, test, type Page } from '@playwright/test';
import { open, signIn, toast, unique } from './support';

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
  await page.getByRole('link', { name: 'Create invoice' }).click();
  await page.getByRole('button', { name: /^Create/ }).click();
  await expect(page.getByText('Choose a user')).toBeVisible();
  await expect(page.getByText('Choose a plan or add an item')).toBeVisible();

  await fillInvoice(page, { search: 'jonas', name: 'Jonas Weber' });
  await page.getByRole('combobox', { name: 'Plan' }).click();
  await page.getByRole('option', { name: /Premium monthly/ }).click();
  const plan = page.getByRole('group', { name: 'Premium monthly' });
  await expect(plan.getByLabel('Price in USD *')).toHaveValue('8.99');
  await expect(plan.getByText(/^Covers .+ to .+\.$/)).toBeVisible();
  await expect(page.getByText('$1,259.49')).toBeVisible();
  await expect(page.getByText('They chose: Email.')).toBeVisible();
  await page.getByRole('button', { name: 'Create and send' }).click();

  await expect(page.getByRole('heading', { level: 1, name: /^INV-/ })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Sent to Jonas Weber' })).toBeVisible();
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

test('create an invoice without telling the user, then send it only by push', async ({ page }) => {
  await open(page, '/dashboard/invoices/new');
  await fillInvoice(page, { search: 'ines', name: 'Ines Moreau' });
  await page.getByRole('radio', { name: /Don’t tell them/ }).click();
  await page.getByRole('button', { name: 'Create without sending' }).click();
  await expect(page.getByRole('button', { name: 'Send', exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Send', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('radio', { name: /Only the ways I choose/ }).click();
  await dialog.getByRole('button', { name: 'Send invoice' }).click();
  await expect(dialog.getByText('Choose at least one way to notify them')).toBeVisible();
  await dialog.getByRole('checkbox', { name: /Push/ }).click();
  await dialog.getByRole('button', { name: 'Send invoice' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('heading', { name: 'Sent to Ines Moreau' })).toBeVisible();

  await page.getByRole('button', { name: 'More actions' }).click();
  await page.getByRole('menuitem', { name: 'Cancel invoice' }).click();
  await page.getByRole('dialog').getByLabel('Reason *').fill('Sent by mistake');
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel invoice' }).click();
  await expect(toast(page, 'cancelled')).toBeVisible();
});

test('a finished subscription period shows up as an unpaid invoice', async ({ page }) => {
  await open(page, '/dashboard/invoices');
  await page
    .getByLabel(/^Search/)
    .first()
    .fill('aisha');
  await expect(page.getByText('Subscription, automatically').first()).toBeVisible();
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
  await expect(toast(page, `${name} added`)).toBeVisible();
  await expect(page.getByText('$4.50')).toBeVisible();
});

test('list what a plan includes and set one price by hand', async ({ page }) => {
  const name = unique('Family');
  await open(page, '/dashboard/plans');
  await page.getByRole('button', { name: 'Add a plan' }).click();
  const sheet = page.getByRole('dialog');
  await sheet.getByLabel('Name *').fill(name);
  await sheet.getByRole('textbox', { name: 'Included 1' }).fill('Five readers');
  await sheet.getByRole('textbox', { name: 'Included 1' }).press('Enter');
  await expect(sheet.getByRole('textbox', { name: 'Included 2' })).toBeFocused();
  await page.keyboard.type('Offline reading');
  await sheet.getByRole('button', { name: 'Add a line' }).click();
  await sheet.getByRole('button', { name: 'Remove included 3' }).click();
  await expect(sheet.getByRole('textbox', { name: /^Included/ })).toHaveCount(2);

  await sheet.getByLabel('Price in USD *').fill('1');
  await sheet.getByRole('button', { name: /^Prices in other currencies/ }).click();
  const euro = sheet.getByLabel('Euro (EUR)');
  const rupee = sheet.getByLabel('Pakistani Rupee (PKR)');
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
  await sheet.getByRole('button', { name: /^Prices in other currencies/ }).click();
  await sheet.getByRole('button', { name: 'Add plan' }).click();
  await expect(rupee).toBeFocused();
  await expect(sheet.getByText('Enter an amount, or leave it empty')).toBeVisible();
  await rupee.fill('');
  await sheet.getByRole('button', { name: 'Add plan' }).click();
  await expect(toast(page, `${name} added`)).toBeVisible();
  const row = page.getByRole('listitem').filter({ hasText: name });
  await expect(row.getByText('Five readers')).toBeVisible();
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
  await expect(page.getByLabel('Price in PKR *')).toHaveValue('1500.00');
  await page.getByRole('combobox', { name: 'Currency *' }).click();
  await page.getByRole('option', { name: /GBP/ }).click();
  await expect(page.getByLabel('Price in GBP *')).toHaveValue('6.74');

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
