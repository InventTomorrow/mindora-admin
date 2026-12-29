import { expect, test } from '@playwright/test';
import { createBook, open, signIn, toast, unique } from './support';

const pdf = (name: string) => ({
  name: `${name}.pdf`,
  mimeType: 'application/pdf',
  buffer: Buffer.from('%PDF-1.7\nA short book')
});

test('book file uploads are paused and manual entry is available', async ({ page }) => {
  await signIn(page.request, 'SUPER_ADMIN');
  await open(page, '/dashboard/books');
  await expect(page.getByRole('button', { name: 'Upload books' })).toHaveCount(0);
  await page.getByRole('link', { name: 'Add by hand' }).click();
  await expect(page.getByRole('heading', { name: 'Add a book manually' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Upload cover' })).toBeVisible();
  const response = await page.request.post('/api/admin/imports', {
    data: { fileName: 'Manuscript.pdf', size: 1000, hasRights: true }
  });
  expect(response.status()).toBe(403);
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
  await expect(toolbar.getByRole('button', { name: 'Upload cover' })).toBeVisible();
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
  await expect(toolbar.getByRole('button', { name: 'View cover' })).toBeVisible();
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
  await expect(async () => {
    const remove = toolbar.getByRole('button', { name: 'Remove cover' });
    if (await remove.isVisible()) await remove.click();
    await expect(preview).toHaveCount(0, { timeout: 1500 });
  }).toPass({ timeout: 20_000 });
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

test('studio redirects to chapter cards with long details and text styling', async ({ page }) => {
  await signIn(page.request, 'SUPER_ADMIN');
  const book = await createBook(page.request, unique('Chapter cards'));
  await open(page, `/dashboard/books/${book.id}/studio`);
  await expect(page).toHaveURL(/\/chapters-summary$/);
  await expect(
    page.getByRole('navigation', { name: 'Parts of this book' }).getByRole('link')
  ).toHaveText([
    /^Details$/,
    /^About$/,
    /^Summary\b/,
    /^Chapters Summary\b/,
    /^Flashcards\b/,
    /^Quiz\b/,
    /^Reviews$/
  ]);
  await expect(page.getByRole('link', { name: 'Open card studio' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Add chapter card' }).click();
  const sheet = page.getByRole('dialog', { name: 'Add a chapter card' });
  const details = 'A turning point in the chapter. '.repeat(65).trim();
  await sheet.getByLabel('Chapter name *').fill('The first chapter');
  await sheet.getByLabel('Chapter details *').fill(details);
  await sheet.getByRole('radio', { name: 'Italic' }).click();
  await sheet.getByLabel('Text size *').fill('22');
  await sheet.getByLabel('Text color *').fill('#ffffff');
  await sheet.getByLabel('Card color *').fill('#19392c');
  const preview = sheet.getByRole('region', { name: 'Chapter card preview' });
  const heading = preview.getByText('The first chapter');
  const body = preview.getByRole('region', { name: 'Chapter details preview' });
  await expect(heading).toBeVisible();
  await expect(preview).toHaveCSS('background-color', 'rgb(25, 57, 44)');
  await expect(body).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(body).toHaveCSS('overflow-y', 'auto');
  const top = await heading.evaluate((element) => element.getBoundingClientRect().top);
  expect(await body.evaluate((element) => (element.scrollTop = 100))).toBe(100);
  expect(await heading.evaluate((element) => element.getBoundingClientRect().top)).toBe(top);
  await sheet.getByRole('button', { name: 'Add chapter card', exact: true }).click();
  await expect(sheet).toBeHidden();
  const response = await page.request.get(`/api/admin/books/${book.id}/content/visual-summary`);
  expect(response.ok()).toBe(true);
  const saved = await response.json();
  expect(saved.value.cards[0]).toMatchObject({
    content: { headline: 'The first chapter', body: details },
    chapterStyle: {
      fontStyle: 'italic',
      fontSize: 22,
      foreground: '#ffffff',
      background: '#19392c'
    }
  });
});
