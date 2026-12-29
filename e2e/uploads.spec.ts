import { expect, test } from '@playwright/test';
import { createBook, open, signIn, toast, unique } from './support';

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
  await expect(page.getByRole('heading', { level: 1, name: first })).toBeVisible({
    timeout: 30_000
  });
  await expect(page.getByRole('link', { name: /^Flashcards \d/ })).toBeVisible();
});

test('a Designer cannot upload', async ({ page }) => {
  await signIn(page.request, 'DESIGNER');
  await open(page, '/dashboard/books');
  await expect(page.getByRole('button', { name: 'Upload books' })).toHaveCount(0);
});

test('a cover is checked, saved with the book and removable on mobile', async ({ page }) => {
  await signIn(page.request, 'CONTENT_EDITOR');
  const book = await createBook(page.request, unique('Cover'));
  await open(page, '/dashboard/books/' + book.id);
  const cover = page.getByRole('group', { name: 'Book cover', exact: true });
  const picker = cover.locator('input[type=file]');
  const toolbar = cover.getByRole('group', { name: 'Cover actions' });
  await expect(toolbar).toHaveCSS('opacity', '0');
  await cover.getByRole('button', { name: 'Upload cover' }).focus();
  await expect(toolbar).toHaveCSS('opacity', '1');
  await page.getByLabel('Subtitle').focus();
  await cover.hover();
  await expect(toolbar).toHaveCSS('opacity', '1');
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Upload cover' }).click();
  await (await chooser).setFiles(pdf('wrong type'));
  await expect(page.getByText('Choose a JPEG, PNG or WebP image.')).toBeVisible();
  await picker.setInputFiles('public/covers/the-focused-mind.png');
  const preview = page.getByAltText('Book cover preview');
  await expect(preview).toBeVisible();
  await expect
    .poll(() => preview.evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(toast(page, 'Changes saved')).toBeVisible();
  await cover.hover();
  await expect(toolbar).toHaveCSS('opacity', '1');
  await cover.getByRole('button', { name: 'View cover' }).click();
  const dialog = page.getByRole('dialog', { name: 'Cover of ' + book.title });
  await expect(dialog.getByRole('img', { name: 'Cover of ' + book.title })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);

  const saved = await preview.getAttribute('src');
  const change = page.waitForEvent('filechooser');
  await cover.getByRole('button', { name: 'Change cover' }).click();
  await (await change).setFiles('public/covers/speak-with-clarity.png');
  await expect(preview).not.toHaveAttribute('src', saved!);
  await page.getByRole('button', { name: 'Discard' }).click();
  await expect(preview).toHaveAttribute('src', saved!);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload({ waitUntil: 'networkidle' });
  await expect(preview).toBeVisible();
  await expect(toolbar).toHaveCSS('opacity', '1');
  await page.getByRole('button', { name: 'Remove cover' }).click();
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(toast(page, 'Changes saved')).toBeVisible();
  await page.reload({ waitUntil: 'networkidle' });
  await expect(preview).toHaveCount(0);
});

test('category covers persist after the sheet closes', async ({ page }) => {
  await signIn(page.request, 'CONTENT_EDITOR');
  await open(page, '/dashboard/categories');
  const category = page.getByRole('button', { name: 'Finance', exact: true });
  await category.click();
  const sheet = page.getByRole('dialog');
  await sheet.locator('input[type=file]').setInputFiles('public/covers/speak-with-clarity.png');
  await expect(sheet.getByAltText('Category cover preview')).toBeVisible();
  await sheet.getByRole('button', { name: 'Save changes' }).click();
  await expect(sheet).toHaveCount(0);
  await page.reload({ waitUntil: 'networkidle' });
  await category.click();
  await expect(sheet.getByAltText('Category cover preview')).toBeVisible();
});

test('card illustrations fill the image address and keep the description editable', async ({
  page
}) => {
  test.setTimeout(90_000);
  await signIn(page.request, 'CONTENT_EDITOR');
  const book = await createBook(page.request, unique('Illustrated'));
  await open(page, '/dashboard/books/' + book.id + '/studio');
  await page.getByRole('button', { name: 'Add a card' }).click({ timeout: 30_000 });
  await page.getByRole('menuitem', { name: /^Hook/ }).click();
  await page
    .locator('input[type=file][aria-label="Card image"]')
    .setInputFiles('public/covers/learn-how-to-learn.png');
  await expect(page.getByLabel('Image address')).toHaveValue(/mock-uploads/);
  await page.getByLabel('Describe the image').fill('The cover of Learn How to Learn');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(toast(page, 'Cards saved')).toBeVisible();
});
