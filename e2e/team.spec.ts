import { expect, test } from '@playwright/test';
import { open, signIn, toast, unique } from './support';

test('invite someone, have them join, change their role and deactivate them', async ({
  page,
  browser
}) => {
  // Six screens in one story
  test.slow();
  const email = `${unique('new').replace(' ', '-')}@example.com`;
  await signIn(page.request, 'SUPER_ADMIN');
  await open(page, '/dashboard/team');

  await page.getByRole('button', { name: 'Invite someone' }).click();
  await page.getByRole('button', { name: 'Send invite' }).click();
  await expect(page.getByLabel('Work email')).toBeFocused();
  await page.getByLabel('Work email').fill(email);
  await page.getByRole('button', { name: 'Send invite' }).click();
  await expect(toast(page, `Invite sent to ${email}`)).toBeVisible();

  const { items } = await (await page.request.get(`/api/admin/team?search=${email}`)).json();
  const visitor = await (await browser.newContext()).newPage();
  await open(visitor, `http://localhost:3001${items[0].previewInvitePath}`);
  const name = unique('Ada');
  await visitor.getByLabel('Full name').fill(name);
  await visitor.getByLabel('New password').fill('a long enough password');
  await visitor.getByLabel('Confirm password').fill('a long enough password');
  await visitor.getByRole('button', { name: 'Set password and join' }).click();
  await expect(visitor).toHaveURL(/\/dashboard\/overview$/);

  await open(page, `/dashboard/team?name=${encodeURIComponent(name)}`);
  const actions = page.getByRole('button', { name: `Actions for ${name}` });
  await actions.click();
  await page.getByRole('menuitem', { name: 'Change role' }).click();
  await page.getByRole('radio', { name: /Designer/ }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Change role' }).click();
  await expect(toast(page, `${name} is now a Designer`)).toBeVisible();

  await actions.click();
  await page.getByRole('menuitem', { name: 'Deactivate' }).click();
  await page.getByRole('button', { name: 'Deactivate' }).click();
  await expect(toast(page, `${name} deactivated`)).toBeVisible();

  // Their open session ends at once
  await open(visitor, '/dashboard/books');
  await expect(visitor).toHaveURL(/\/auth\/sign-in/);
});
