import { expect, test } from '@playwright/test';
import { open, signIn } from './support';

test('passwords are visible only while their own eye button is held', async ({ page }) => {
  await open(page, '/auth/reset-password?token=example-reset-token-for-testing');
  const password = page.getByLabel('New password', { exact: true });
  const confirmation = page.getByLabel('Confirm password', { exact: true });
  const eyes = page.getByRole('button', { name: 'Hold to show password' });
  await expect(eyes).toHaveCount(2);
  await password.fill('example password');
  await expect(password).toHaveAttribute('type', 'password');
  await eyes.first().hover();
  await page.mouse.down();
  await expect(password).toHaveAttribute('type', 'text');
  await expect(password).toBeFocused();
  await expect(confirmation).toHaveAttribute('type', 'password');
  await page.mouse.move(0, 0);
  await page.mouse.up();
  await expect(password).toHaveAttribute('type', 'password');
  await expect(password).toHaveValue('example password');

  await eyes.last().focus();
  for (const key of ['Space', 'Enter']) {
    await page.keyboard.down(key);
    await expect(confirmation).toHaveAttribute('type', 'text');
    await page.keyboard.up(key);
    await expect(confirmation).toHaveAttribute('type', 'password');
  }
  await page.keyboard.down('Space');
  await password.focus();
  await expect(confirmation).toHaveAttribute('type', 'password');
  await page.keyboard.up('Space');
  await expect(page.getByRole('main').getByRole('alert')).toHaveCount(0);
});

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
  await expect(page).toHaveURL(/localhost:3001\/dashboard\/overview$/);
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

test('successful sign-in shows the splash until the dashboard opens', async ({ page }) => {
  await open(page, '/auth/sign-in');
  const pending = Promise.withResolvers<void>();
  await page.route('**/dashboard/overview', async (route) => {
    await pending.promise;
    await route.continue();
  });
  const splash = page.getByRole('status', { name: 'Loading dashboard' });
  await expect(splash).toHaveCount(0);
  await page.getByRole('button', { name: 'Continue as Super Admin' }).click({ noWaitAfter: true });
  try {
    await expect(splash).toBeVisible();
  } finally {
    pending.resolve();
  }
  await expect(page).toHaveURL(/\/dashboard\/overview$/);
  await expect(page.getByRole('heading', { name: 'Overview' })).toBeVisible();
  await expect(splash).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Dashboard', exact: true })).toHaveAttribute(
    'aria-current',
    'page'
  );
  await page.getByRole('link', { name: /^Draft / }).click();
  await expect(page).toHaveURL(/\/dashboard\/books\?status=DRAFT$/);
});
