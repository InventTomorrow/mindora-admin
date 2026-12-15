import { expect, test } from '@playwright/test';
import { createBook, open, signIn, toast, unique } from './support';

test.beforeEach(({ page }) => signIn(page.request, 'CONTENT_EDITOR'));

test('add an author, edit the profile and delete it', async ({ page }) => {
  const name = unique('Renée Mauborgne');
  await open(page, '/dashboard/authors');
  await page.getByRole('link', { name: 'Add an author' }).click();
  await page.getByRole('button', { name: 'Add author' }).click();
  await expect(page.getByLabel('Full name *')).toBeFocused();
  await page.getByLabel('Full name *').fill(name);
  await page.getByRole('button', { name: 'Add author' }).click();
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();

  await page.getByLabel('Website').fill('example.com');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText('Enter a full web address')).toBeVisible();
  await page.getByLabel('Website').fill('https://example.com');
  await page.getByLabel('Short bio').fill('Professor of strategy.');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(toast(page, 'Changes saved')).toBeVisible();

  await page.getByRole('button', { name: 'Delete' }).click();
  await page.getByRole('button', { name: 'Delete author' }).click();
  await expect(page).toHaveURL(/\/dashboard\/authors$/);
  await page.getByLabel('Search authors').fill(name);
  await expect(page.getByText('No authors match')).toBeVisible();
});

test('choose an author for a book, and add one who isn’t listed', async ({ page }) => {
  const book = await createBook(page.request, unique('Co-written book'));
  const name = unique('W. Chan Kim');
  await open(page, `/dashboard/books/${book.id}`);

  const authors = page.getByRole('combobox', { name: /^Authors/ });
  await authors.fill('cal new');
  await page.getByRole('option', { name: 'Cal Newport' }).click();
  await authors.fill(name);
  // Type and press Enter: the new author is a choice in the list like any other
  await expect(page.getByRole('option', { name: `Add “${name}”` })).toBeVisible();
  await page.keyboard.press('Enter');

  const dialog = page.getByRole('dialog', { name: 'Add an author' });
  await expect(dialog.getByLabel('Full name *')).toHaveValue(name);
  await dialog.getByLabel('Short bio').fill('Professor of strategy.');
  await dialog.getByRole('button', { name: 'Add author' }).click();
  await expect(toast(page, `${name} added`)).toBeVisible();
  // Adding an author must not save the book behind the dialog
  await expect(page.getByText('You have unsaved changes')).toBeVisible();

  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(toast(page, 'Changes saved')).toBeVisible();
  const saved = await (await page.request.get(`/api/admin/books/${book.id}`)).json();
  expect(saved.authors.map((author: { name: string }) => author.name)).toEqual([
    'Eric Ries',
    'Cal Newport',
    name
  ]);

  await page.getByRole('link', { name }).click();
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
  await expect(page.getByRole('link', { name: book.title })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Delete' })).toHaveCount(0);
});

test('a name that is already taken is explained', async ({ page }) => {
  await open(page, '/dashboard/authors/new');
  await page.getByLabel('Full name *').fill('eric ries');
  await page.getByRole('button', { name: 'Add author' }).click();
  await expect(page.getByText('Eric Ries is already an author')).toBeVisible();
});

test('a Designer can read a profile but not change it', async ({ page }) => {
  await signIn(page.request, 'DESIGNER');
  await open(page, '/dashboard/authors/author_cal-newport');
  await expect(page.getByText('You can look but not edit')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Save changes' })).toHaveCount(0);
  await open(page, '/dashboard/authors');
  await expect(page.getByRole('link', { name: 'Add an author' })).toHaveCount(0);
});
