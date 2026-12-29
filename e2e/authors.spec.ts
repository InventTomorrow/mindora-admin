import { expect, test } from '@playwright/test';
import { createBook, open, signIn, toast, unique } from './support';

test.beforeEach(({ page }) => signIn(page.request, 'CONTENT_EDITOR'));

test('add consecutive authors, then edit and delete a profile', async ({ page }) => {
  const name = unique('Renée Mauborgne');
  await open(page, '/dashboard/authors');
  await page.getByRole('button', { name: 'Add an author' }).click();
  const add = page.getByRole('dialog', { name: 'Add an author' });
  const fullName = add.getByLabel('Full name *');
  const fallback = add.getByRole('img', { name: 'Default author avatar' });
  await expect(fallback).toBeVisible();
  await expect
    .poll(() =>
      add.evaluate((dialog) => {
        const avatar = dialog
          .querySelector('[aria-label="Default author avatar"]')!
          .getBoundingClientRect();
        const name = dialog.querySelector('input[name="name"]')!.getBoundingClientRect();
        return avatar.right < name.left && Math.abs(avatar.top - name.top) < 40;
      })
    )
    .toBe(true);
  await add.getByRole('button', { name: 'Add author' }).click();
  await expect(fullName).toBeFocused();
  await fullName.fill(name);
  await add
    .getByRole('group', { name: 'Profile image', exact: true })
    .locator('input[type=file]')
    .setInputFiles('public/covers/the-focused-mind.png');
  await expect(add.getByAltText('Author portrait preview')).toBeVisible();
  const portrait = (await add.getByAltText('Author portrait preview').boundingBox())!;
  expect(portrait.width).toBe(portrait.height);
  await add.getByRole('combobox', { name: 'Nationality' }).click();
  await page.getByPlaceholder('Search nationalities').fill('Canadian');
  await page.getByRole('option', { name: /^(Canadian|Add “Canadian”)$/ }).click();
  await add.getByLabel('Life status').selectOption('true');
  await add.getByLabel('From year').fill('1990');
  await add.getByLabel('To year').fill('2020');
  await add.getByRole('button', { name: 'Add author' }).click();
  const success = toast(page, `${name} added`);
  await expect(success).toBeVisible();
  await expect(success).toHaveAttribute('data-type', 'success');
  await expect(success).toHaveCSS('color', 'rgb(22, 101, 52)');
  await expect(page).toHaveURL(/\/dashboard\/authors$/);
  await expect(add).toBeVisible();
  await expect(fullName).toHaveValue('');
  await expect(fullName).toBeFocused();
  await expect(add.getByAltText('Author portrait preview')).toHaveCount(0);
  await expect(fallback).toBeVisible();
  await expect(add.getByRole('combobox', { name: 'Nationality' })).toContainText(
    'Choose or add a nationality'
  );
  await expect(add.getByLabel('Life status')).toHaveValue('');
  await expect(add.getByLabel('From year')).toHaveValue('');
  await expect(add.getByLabel('To year')).toHaveValue('');
  const secondName = unique('Second author');
  await fullName.fill(secondName);
  await add.getByRole('combobox', { name: 'Nationality' }).click();
  await page.getByPlaceholder('Search nationalities').fill('America');
  await page.getByRole('option', { name: /^(American|Add “America”)$/ }).click();
  await add.getByRole('button', { name: 'Add author' }).click();
  await expect(toast(page, `${secondName} added`)).toBeVisible();
  await expect(fullName).toHaveValue('');
  await add.getByRole('combobox', { name: 'Nationality' }).click();
  await page.getByPlaceholder('Search nationalities').fill('american');
  await expect(page.getByRole('option', { name: 'American', exact: true })).toBeVisible();
  await expect(page.getByRole('option', { name: 'Add “american”', exact: true })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await add.getByRole('button', { name: 'Cancel' }).click();

  await page.getByLabel('Search authors or books').fill(name);
  await page.getByRole('link', { name, exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
  await expect(page.getByAltText('Author portrait preview')).toBeVisible();
  await page.getByAltText('Author portrait preview').hover();
  await page.getByRole('button', { name: 'Remove profile image' }).click();

  await page.getByLabel('Website').fill('example.com');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText('Enter a full web address')).toBeVisible();
  await page.getByLabel('Website').fill('https://example.com');
  await page.getByLabel('Short bio').fill('Professor of strategy.');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(toast(page, 'Changes saved')).toBeVisible();
  await expect(page.getByAltText('Author portrait preview')).toHaveCount(0);

  await open(page, '/dashboard/authors?lifeStatus=living&eraYear=2000');
  const row = page.getByRole('row').filter({ hasText: name });
  await expect(row).toContainText('1990–2020');
  await expect(row).toContainText('Canadian');
  await expect(row.getByRole('cell').first().getByRole('img')).toHaveCount(0);
  await row.getByRole('button', { name: `Actions for ${name}` }).click();
  await page.getByRole('menuitem', { name: 'Edit' }).click();
  const sheet = page.getByRole('dialog', { name: 'Edit author' });
  await sheet.getByRole('combobox', { name: 'Nationality' }).click();
  await page.getByPlaceholder('Search nationalities').fill('French');
  await page.getByRole('option', { name: /^(French|Add “French”)$/ }).click();
  await sheet.getByRole('button', { name: 'Save changes' }).click();
  await expect(row).toContainText('French');
  await row.getByRole('button', { name: `Actions for ${name}` }).click();
  await page.getByRole('menuitem', { name: 'Delete', exact: true }).click();
  await page.getByRole('button', { name: 'Delete author' }).click();
  await page.getByLabel('Search authors or books').fill(name);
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
  await expect(page.getByRole('option', { name: `Add “${name}” as a new author` })).toBeVisible();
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
  await open(page, '/dashboard/authors');
  await page.getByLabel('Search authors or books').fill(book.title);
  await expect(page.getByRole('link', { name: 'Eric Ries', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Cal Newport', exact: true })).toBeVisible();
});

test('adds an author portrait from a direct image link', async ({ page }) => {
  const portraitUrl = 'https://portraits.example.test/author.png';
  await page.route(portraitUrl, (route) =>
    route.fulfill({ path: 'public/covers/the-focused-mind.png', contentType: 'image/png' })
  );
  const brokenUrl = 'https://portraits.example.test/missing.png';
  await page.route(brokenUrl, (route) => route.fulfill({ status: 404 }));

  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, '/dashboard/authors');
  await page.getByRole('button', { name: 'Add an author' }).click();
  const author = page.getByRole('dialog', { name: 'Add an author', exact: true });
  const name = unique('Linked portrait');
  await author.getByLabel('Full name *').fill(name);
  await author.getByRole('img', { name: 'Default author avatar' }).hover();
  await author.getByRole('button', { name: 'Link profile image' }).click();

  const link = page.getByRole('dialog', { name: 'Link profile image', exact: true });
  const url = link.getByRole('textbox', { name: 'Image URL' });
  await url.fill('/author.png');
  await link.getByRole('button', { name: 'Use image' }).click();
  await expect(link.getByText('Enter a full HTTP or HTTPS image link.')).toBeVisible();
  await url.fill(brokenUrl);
  await url.press('Enter');
  await expect(link.getByText('This link couldn’t load an image.', { exact: false })).toBeVisible();
  await expect(author.getByRole('img', { name: 'Default author avatar' })).toBeVisible();
  await expect(toast(page, `${name} added`)).toHaveCount(0);

  await url.fill(portraitUrl);
  await url.press('Enter');
  await expect(link).toBeHidden();
  await expect(author.getByAltText('Author portrait preview')).toHaveAttribute('src', portraitUrl);
  await author.getByRole('button', { name: 'Add author' }).click();
  await expect(toast(page, `${name} added`)).toBeVisible();
  await expect(author.getByRole('img', { name: 'Default author avatar' })).toBeVisible();
  await author.getByRole('button', { name: 'Cancel' }).click();

  await page.getByLabel('Search authors or books').fill(name);
  await page.getByRole('link', { name, exact: true }).click();
  await expect(page.getByAltText('Author portrait preview')).toHaveAttribute('src', portraitUrl);
});

test('the standalone form preserves a failed submission and resets after saving', async ({
  page
}) => {
  await open(page, '/dashboard/authors/new');
  const fullName = page.getByLabel('Full name *');
  await expect(async () => {
    await fullName.clear();
    await fullName.fill('eric ries');
    await page.getByRole('button', { name: 'Add author' }).click();
    await expect(page.getByText('Eric Ries is already an author')).toBeVisible({ timeout: 1500 });
  }).toPass({ timeout: 15_000 });
  await expect(fullName).toHaveValue('eric ries');

  const name = unique('New author');
  await fullName.fill(name);
  await page.getByRole('button', { name: 'Add author' }).click();
  await expect(toast(page, `${name} added`)).toBeVisible();
  await expect(page).toHaveURL(/\/dashboard\/authors\/new$/);
  await expect(fullName).toHaveValue('');
  await expect(fullName).toBeFocused();
});

test('a Designer can read a profile but not change it', async ({ page }) => {
  await signIn(page.request, 'DESIGNER');
  await open(page, '/dashboard/authors/author_cal-newport');
  await expect(page.getByText('You can look but not edit')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Save changes' })).toHaveCount(0);
  await open(page, '/dashboard/authors');
  await expect(page.getByRole('button', { name: 'Add an author' })).toHaveCount(0);
});
