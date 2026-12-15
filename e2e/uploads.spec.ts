import { expect, test } from '@playwright/test';
import { open, signIn, unique } from './support';

const pdf = (name: string) => ({
  name: `${name}.pdf`,
  mimeType: 'application/pdf',
  buffer: Buffer.from('%PDF-1.7\nA short book')
});

test('several books upload together and come back as AI drafts', async ({ page }) => {
  test.setTimeout(150_000);
  const [first, second] = [unique('Upload one'), unique('Upload two')];
  await signIn(page.request, 'SUPER_ADMIN');
  await open(page, '/dashboard/books');
  await page.getByRole('button', { name: 'Upload books' }).click();

  const dialog = page.getByRole('dialog', { name: 'Upload books' });
  await dialog
    .locator('input[type=file]')
    .setInputFiles([
      pdf(first),
      pdf(second),
      { name: 'notes.docx', mimeType: 'application/msword', buffer: Buffer.from('no') }
    ]);
  await expect(dialog.getByText('Use a PDF, EPUB or text file')).toBeVisible();

  await dialog.getByRole('button', { name: 'Upload 2 books' }).click();
  await expect(dialog.getByRole('checkbox')).toHaveAttribute('aria-invalid', 'true');
  await dialog.getByRole('checkbox').click();
  await dialog.getByRole('button', { name: 'Upload 2 books' }).click();

  const panel = page.getByRole('region', { name: 'Book uploads' });
  await expect(panel.getByRole('listitem').filter({ hasText: first })).toBeVisible();
  // They carry on while the person works somewhere else
  await page.getByRole('link', { name: 'Authors' }).click();
  await expect(panel.getByRole('listitem').filter({ hasText: second })).toBeVisible();

  const check = panel.getByRole('link', { name: `Check ${first}` });
  await expect(check).toBeVisible({ timeout: 120_000 });
  await check.click();
  await expect(page.getByRole('heading', { level: 1, name: first })).toBeVisible();
  await expect(page.getByRole('link', { name: /^Flashcards \d/ })).toBeVisible();
});

test('a Designer cannot upload', async ({ page }) => {
  await signIn(page.request, 'DESIGNER');
  await open(page, '/dashboard/books');
  await expect(page.getByRole('button', { name: 'Upload books' })).toHaveCount(0);
});
