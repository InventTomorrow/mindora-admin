import { AxeBuilder } from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { createBook, editBook, open, send, signIn, toast, unique } from './support';

test('settings keep what was saved and refuse a bad email', async ({ page }) => {
  await signIn(page.request, 'SUPER_ADMIN');
  await open(page, '/dashboard/settings');
  await page.getByLabel('Billing email *').fill('not-an-email');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByLabel('Billing email *')).toBeFocused();
  await page.getByLabel('Billing email *').fill('accounts@example.com');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(toast(page, 'Settings saved')).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('Billing email *')).toHaveValue('accounts@example.com');
});

test('an assigned book reaches the editor, unless they turned that off', async ({ page }) => {
  await signIn(page.request, 'SUPER_ADMIN');
  const book = await createBook(page.request, unique('Assigned book'));
  await editBook(page.request, book.id, { assignedEditorId: 'staff_editor' });

  await signIn(page.request, 'CONTENT_EDITOR');
  await open(page, '/dashboard/notifications');
  await page.getByRole('link', { name: new RegExp(book.title) }).click();
  await expect(page).toHaveURL(new RegExp(`/dashboard/books/${book.id}`));

  await open(page, '/dashboard/preferences');
  const inApp = page.getByRole('checkbox', { name: 'Books assigned to you: in this app' });
  await inApp.click();
  await expect(inApp).not.toBeChecked();
  await page.waitForLoadState('networkidle');

  await signIn(page.request, 'SUPER_ADMIN');
  const second = await createBook(page.request, unique('Quiet book'));
  await editBook(page.request, second.id, { assignedEditorId: 'staff_editor' });
  await signIn(page.request, 'CONTENT_EDITOR');
  await open(page, '/dashboard/notifications');
  await expect(page.getByText(second.title)).toHaveCount(0);

  await open(page, '/dashboard/preferences');
  await inApp.click();
  await expect(inApp).toBeChecked();
});

test('change your name and password', async ({ page }) => {
  await signIn(page.request, 'DESIGNER');
  await open(page, '/dashboard/profile');
  const original = await page.getByLabel('Full name *').inputValue();
  const name = unique('Noor');
  await page.getByLabel('Full name *').fill(name);
  await page.getByRole('button', { name: 'Save name' }).click();
  await expect(toast(page, 'Name saved')).toBeVisible();
  await expect(page.getByRole('button', { name: new RegExp(name) })).toBeVisible();
  await page.getByLabel('Full name *').fill(original);
  await page.getByRole('button', { name: 'Save name' }).click();

  await page.getByLabel('Current password *').fill('the old passphrase');
  await page.getByLabel('New password *', { exact: true }).fill('a new long passphrase');
  await page.getByLabel('New password again *').fill('a different passphrase');
  await page.getByRole('button', { name: 'Change password' }).click();
  await expect(page.getByLabel('New password again *')).toBeFocused();
  await page.getByLabel('New password again *').fill('a new long passphrase');
  await page.getByRole('button', { name: 'Change password' }).click();
  await expect(toast(page, 'Password changed')).toBeVisible();
  await expect(page.getByLabel('Current password *')).toHaveValue('');
});

test('the bell opens recent notifications with actions', async ({ page }) => {
  await signIn(page.request, 'SUPER_ADMIN');
  const title = unique('Handed over book');
  await send(page.request, 'PUT', '/me/preferences', {
    currency: null,
    notifications: { BILLING: ['IN_APP'], TEAM: ['IN_APP'], BOOKS: ['IN_APP'] }
  });
  await signIn(page.request, 'CONTENT_EDITOR');
  const book = await createBook(page.request, title);
  await editBook(page.request, book.id, { assignedEditorId: 'staff_admin' });

  await signIn(page.request, 'SUPER_ADMIN');
  await open(page, '/dashboard/books');
  const bell = page.getByRole('button', { name: /^Notifications/ });
  await bell.click();
  const panel = page.getByRole('dialog', { name: 'Notifications' });
  await expect(panel.getByText(`${title} was assigned to you`)).toBeVisible();

  const { violations } = await new AxeBuilder({ page }).include('[role=dialog]').analyze();
  expect(violations).toEqual([]);

  await panel.getByRole('button', { name: `Mark “${title} was assigned to you” as read` }).click();
  await expect(
    panel.getByRole('button', { name: `Mark “${title} was assigned to you” as read` })
  ).toHaveCount(0);

  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  await expect(bell).toBeFocused();

  await bell.click();
  await panel.getByRole('button', { name: 'Mark all as read' }).click();
  await expect(bell).toHaveAccessibleName('Notifications');
  await panel.getByRole('link', { name: 'View all notifications' }).click();
  await expect(page).toHaveURL(/\/dashboard\/notifications$/);
  await expect(panel).toBeHidden();
});
