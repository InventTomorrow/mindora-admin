import { expect, test, type Page } from '@playwright/test';
import { createBook, editBook, open, send, signIn, toast, unique } from './support';

type Created = { id: string; name: string };
const addCategory = (page: Page, name: string, parentId: string | null = null) =>
  send<Created>(page.request, 'POST', '/categories', {
    name,
    slug: name.toLowerCase().replaceAll(' ', '-'),
    parentId: parentId ?? '',
    description: '',
    icon: ''
  });

const namesIn = (page: Page, parent: string) =>
  page
    .getByRole('listitem')
    .filter({ has: page.getByRole('button', { name: parent, exact: true }) })
    .first()
    .getByRole('listitem')
    .getByRole('button', { name: /^Actions for/ })
    .evaluateAll((buttons) =>
      buttons.map((b) => b.getAttribute('aria-label')?.replace('Actions for ', ''))
    );

test.beforeEach(({ page }) => signIn(page.request, 'CONTENT_EDITOR'));

test('add a subcategory, with the slug filled in from the name', async ({ page }) => {
  const parent = await addCategory(page, unique('Parent'));
  await open(page, '/dashboard/categories');
  await page.getByRole('button', { name: `Actions for ${parent.name}` }).click();
  await page.getByRole('menuitem', { name: 'Add a subcategory' }).click();

  const name = unique('Innovation & growth');
  await page.getByLabel(/^Name/).fill(name);
  await expect(page.getByLabel(/^Slug/)).toHaveValue(/^innovation-(and-)?growth-/);
  await page.getByRole('button', { name: 'Add category' }).click();
  await expect(toast(page, `${name} added`)).toBeVisible();
  await expect.poll(() => namesIn(page, parent.name)).toEqual([name]);

  // The address opens the same category, and Back closes it
  await page.getByRole('button', { name, exact: true }).click();
  await expect(page.getByRole('dialog', { name: `Edit ${name}` })).toBeVisible();
  await expect(page).toHaveURL(/category=cat_/);
  await page.goBack();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('reorder with the buttons and with the keyboard', async ({ page }) => {
  const parent = await addCategory(page, unique('Order'));
  const [a, b, c] = [unique('Alpha'), unique('Beta'), unique('Gamma')];
  for (const name of [a, b, c]) await addCategory(page, name, parent.id);
  await open(page, '/dashboard/categories');
  await expect.poll(() => namesIn(page, parent.name)).toEqual([a, b, c]);

  const down = page.getByRole('button', { name: `Move ${a} down` });
  await down.click();
  await expect.poll(() => namesIn(page, parent.name)).toEqual([b, a, c]);
  await expect(down).toBeFocused();
  await page.keyboard.press('Enter');
  await expect.poll(() => namesIn(page, parent.name)).toEqual([b, c, a]);

  await page.getByRole('button', { name: `Reorder ${a}` }).focus();
  await page.keyboard.press('Space');
  await page.waitForTimeout(200);
  await page.keyboard.press('ArrowUp');
  await page.waitForTimeout(300);
  await page.keyboard.press('Space');
  await expect.poll(() => namesIn(page, parent.name)).toEqual([b, a, c]);

  await page.waitForLoadState('networkidle');
  await page.reload({ waitUntil: 'networkidle' });
  expect(await namesIn(page, parent.name)).toEqual([b, a, c]);
});

test('deleting a category in use moves its books first', async ({ page }) => {
  const category = await addCategory(page, unique('Going away'));
  const book = await createBook(page.request, unique('Homeless book'));
  await editBook(page.request, book.id, { primaryCategoryId: category.id });
  await open(page, '/dashboard/categories');
  await page.getByRole('button', { name: `Actions for ${category.name}` }).click();
  await page.getByRole('menuitem', { name: 'Delete' }).click();

  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Move books and delete' }).click();
  await expect(dialog).toContainText('Choose a category');
  await dialog.getByRole('combobox', { name: 'Move 1 book to' }).click();
  await page.getByPlaceholder('Search categories').fill('Pricing');
  await page.getByRole('option', { name: 'Finance › Pricing' }).click();
  await dialog.getByRole('button', { name: 'Move books and delete' }).click();
  await expect(toast(page, `${category.name} deleted`)).toBeVisible();
  await expect(page.getByRole('button', { name: category.name, exact: true })).toHaveCount(0);

  const moved = await (await page.request.get(`/api/admin/books/${book.id}`)).json();
  expect(moved.primaryCategory.name).toBe('Pricing');
});

test('a category with subcategories can’t be deleted', async ({ page }) => {
  await open(page, '/dashboard/categories');
  await page.getByRole('button', { name: 'Actions for Finance' }).click();
  await page.getByRole('menuitem', { name: 'Delete' }).click();
  await expect(page.getByRole('dialog')).toContainText('Finance has subcategories');
  await expect(page.getByRole('dialog').getByRole('button', { name: /^Delete/ })).toHaveCount(0);
});

test('add, rename and delete a tag', async ({ page }) => {
  const name = unique('patience');
  await open(page, '/dashboard/categories?tab=tags');
  await page.getByLabel('New tag').fill(name);
  await page.getByRole('button', { name: 'Add tag' }).click();
  await expect(toast(page, `“${name}” added`)).toBeVisible();
  await expect(page.getByLabel('New tag')).toHaveValue('');

  await page.getByRole('button', { name: `Rename ${name}` }).click();
  await page.getByRole('dialog').getByLabel('Name').fill(`${name} x`);
  await page.getByRole('button', { name: 'Rename', exact: true }).click();
  await expect(toast(page, `Renamed to “${name} x”`)).toBeVisible();

  await page.getByRole('button', { name: `Delete ${name} x` }).click();
  await page.getByRole('button', { name: 'Delete tag' }).click();
  await expect(toast(page, `“${name} x” deleted`)).toBeVisible();
});

test('a Designer sees the categories without the controls', async ({ page }) => {
  await signIn(page.request, 'DESIGNER');
  await open(page, '/dashboard/categories?category=cat_finance');
  await expect(page.getByText('Understanding money in a business.')).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^(Reorder|Move|Actions for)/ })).toHaveCount(0);
});
