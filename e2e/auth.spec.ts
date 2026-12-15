import { expect, test } from '@playwright/test';
import { open, signIn } from './support';

test('a signed-out visitor signs in and lands where they were going', async ({ page }) => {
  await open(page, '/dashboard/categories');
  await expect(page).toHaveURL(/\/auth\/sign-in\?next=/);
  await page.getByRole('button', { name: 'Continue as Content Editor' }).click();
  await expect(page).toHaveURL(/\/dashboard\/categories$/);

  await page.getByRole('button', { name: /^Account/ }).click();
  await page.getByRole('menuitem', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/auth\/sign-in$/);
  await open(page, '/dashboard/books');
  await expect(page).toHaveURL(/\/auth\/sign-in/);
});

test('sign-in never sends people to another site', async ({ page }) => {
  await open(page, '/auth/sign-in?next=//example.com');
  await page.getByRole('button', { name: 'Continue as Designer' }).click();
  await expect(page).toHaveURL(/localhost:3001\/dashboard\/books$/);
});

test('only a Super Admin reaches the team', async ({ page }) => {
  await signIn(page.request, 'CONTENT_EDITOR');
  await open(page, '/dashboard/team');
  const nav = page.getByRole('navigation', { name: 'Main' });
  await expect(nav.getByRole('link', { name: 'Books' })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Team and roles' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Invite someone' })).toHaveCount(0);
  expect((await page.request.get('/api/admin/team')).status()).toBe(403);
});

test('requests from another site are refused', async ({ request }) => {
  await signIn(request, 'SUPER_ADMIN');
  const response = await request.post('/api/admin/tags', {
    data: { name: 'from elsewhere' },
    headers: { origin: 'https://example.com' }
  });
  expect(response.status()).toBe(403);
});
