import { expect, test } from '@playwright/test';
import { createBook, editBook, open, signIn, toast, unique } from './support';

test.beforeEach(({ page }) => signIn(page.request, 'CONTENT_EDITOR'));

test('add a book, then get warned before adding it twice', async ({ page }) => {
  const title = unique('Blue Ocean Strategy');
  const fillIn = async () => {
    await open(page, '/dashboard/books/new');
    await page.getByRole('radio', { name: /^Title and author only/ }).click();
    await page.getByLabel('Title *').fill(title);
    await page.getByLabel(/^Authors/).fill('eric');
    await page.getByRole('option', { name: 'Eric Ries' }).click();
    await page.getByRole('button', { name: 'Add book' }).click();
  };

  await fillIn();
  await expect(page).toHaveURL(/\/dashboard\/books\/book_/);
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();

  await fillIn();
  const dialog = page.getByRole('alertdialog');
  await expect(dialog).toContainText('may already be in the library');
  await expect(dialog).toContainText(title);
  await dialog.getByRole('button', { name: 'Go back' }).click();
  await expect(page.getByLabel('Title *')).toHaveValue(title);
});

test('two people editing one book lose nothing', async ({ page }) => {
  const book = await createBook(page.request, unique('Shared book'));
  await open(page, `/dashboard/books/${book.id}`);
  await page.getByLabel('Who it’s for').fill('Founders');

  await signIn(page.request, 'SUPER_ADMIN');
  await editBook(page.request, book.id, { description: 'Written by the other person' });

  await page.getByRole('button', { name: 'Save changes' }).click();
  const dialog = page.getByRole('alertdialog');
  await expect(dialog).toContainText('Sana Malik saved this book first');
  await expect(dialog).toContainText('changed the description');
  await dialog.getByRole('button', { name: 'Save my changes' }).click();
  await expect(toast(page, 'Changes saved')).toBeVisible();

  await page.reload({ waitUntil: 'networkidle' });
  await expect(page.getByLabel('Who it’s for')).toHaveValue('Founders');
  await expect(page.getByLabel('Description')).toHaveValue('Written by the other person');
});

test('leaving with unsaved changes asks first', async ({ page }) => {
  const book = await createBook(page.request, unique('Unsaved book'));
  await open(page, `/dashboard/books/${book.id}`);
  await expect(page.getByText('Everything is saved')).toBeVisible();
  await page.getByLabel('Subtitle').fill('Half finished');

  const nav = page.getByRole('link', { name: 'Categories and topics' });
  await nav.click();
  await page.getByRole('button', { name: 'Keep editing' }).click();
  await expect(page.getByLabel('Subtitle')).toHaveValue('Half finished');
  await nav.click();
  await page.getByRole('button', { name: 'Leave without saving' }).click();
  await expect(page).toHaveURL(/\/dashboard\/categories/);
});

test('search, then tag several books at once', async ({ page }) => {
  const group = unique('Batch');
  await createBook(page.request, `${group} one`);
  await createBook(page.request, `${group} two`);
  await open(page, '/dashboard/books');
  await page.getByLabel('Search title, author or ISBN').fill(group);
  await expect(page.getByRole('link', { name: `${group} one` })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Deep Work' })).toHaveCount(0);

  await page.getByRole('checkbox', { name: 'Select every book on this page' }).click();
  const bar = page.getByRole('region', { name: 'Selected books' });
  await expect(bar).toContainText('2 books selected');
  await bar.getByRole('button', { name: 'Set categories and tags' }).click();
  await page.getByRole('combobox', { name: 'Main category' }).click();
  await page.getByPlaceholder('Search categories').last().fill('Pricing');
  await page.getByRole('option', { name: 'Finance › Pricing' }).click();
  await page.getByRole('button', { name: 'Update 2 books' }).click();
  await expect(toast(page, '2 books updated')).toBeVisible();
  await expect(page.getByRole('row').filter({ hasText: 'Pricing' })).toHaveCount(2);
});

test('a Designer can read a book but not change it', async ({ page }) => {
  const book = await createBook(page.request, unique('Read-only book'));
  await signIn(page.request, 'DESIGNER');
  await open(page, `/dashboard/books/${book.id}`);
  await expect(page.getByRole('heading', { level: 1, name: book.title })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Save changes' })).toHaveCount(0);
  const response = await page.request.patch(`/api/admin/books/${book.id}`, {
    data: { revision: book.revision, title: 'Changed' },
    headers: { origin: 'http://localhost:3001' }
  });
  expect(response.status()).toBe(403);
});
