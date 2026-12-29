import { expect, test } from '@playwright/test';
import { createBook, editBook, open, send, signIn, toast, unique } from './support';

test.beforeEach(({ page }) => signIn(page.request, 'CONTENT_EDITOR'));

test('legacy book and author links resolve to slugs and save controls follow the active tab', async ({
  page
}) => {
  test.slow();
  const book = await createBook(page.request, unique('Editorial draft'));
  const path = `/dashboard/books/${book.slug}`;
  const section = `/books/${book.id}/content/flashcards`;
  await send(page.request, 'PUT', section, {
    revision: 0,
    value: {
      items: [
        { id: 'first-card', front: 'First card', back: 'Answer', isActive: true },
        { id: 'second-card', front: 'Second card', back: 'Answer', isActive: true }
      ]
    }
  });
  await open(page, `/dashboard/books/${book.id}/flashcards?from=legacy`);
  await expect(page).toHaveURL(new RegExp(`${path}/flashcards\\?from=legacy$`));
  const draft = page.getByRole('button', { name: 'Save draft' });
  const save = page.getByRole('button', { name: 'Save changes' });
  await expect(draft).toBeDisabled();
  await expect(save).toBeDisabled();
  const move = page.getByRole('button', { name: 'Move Second card up' });
  await expect(async () => {
    if (!(await draft.isEnabled())) await move.click();
    await expect(draft).toBeEnabled({ timeout: 1000 });
  }).toPass();
  const before = await (await page.request.get(`/api/admin${section}`)).json();
  expect(before.value.items[0].id).toBe('first-card');
  await draft.click();
  await expect(toast(page, 'Changes saved')).toBeVisible();
  const after = await (await page.request.get(`/api/admin${section}`)).json();
  expect(after.value.items[0].id).toBe('second-card');

  for (const tab of ['About', 'Summary', 'Chapters Summary', 'Quiz', 'Details']) {
    await page
      .getByRole('navigation', { name: 'Parts of this book' })
      .getByRole('link', { name: new RegExp(`^${tab}`) })
      .click();
    await expect(save).toBeVisible();
    await expect(draft).toBeVisible();
  }
  await open(page, '/dashboard/authors/author_eric-ries');
  await expect(page).toHaveURL(/\/dashboard\/authors\/eric-ries$/);
});

test('publish beside Archive after confirming', async ({ page }) => {
  const result = await page.request.get('/api/admin/books?search=Deep%20Work');
  const { items } = await result.json();
  const book = items.find(({ title }: { title: string }) => title === 'Deep Work');
  const details = `/dashboard/books/${book.id}`;
  await open(page, details);
  await expect(page.getByRole('button', { name: 'Publish', exact: true })).toHaveCount(0);

  await signIn(page.request, 'SUPER_ADMIN');
  const section = `/books/${book.id}/content/flashcards`;
  const { revision } = await (await page.request.get(`/api/admin${section}`)).json();
  await send(page.request, 'PUT', section, {
    revision,
    value: { items: [{ id: 'publish-check', front: 'Question', back: 'Answer', isActive: true }] }
  });
  await open(page, details);
  const publish = page.getByRole('button', { name: 'Publish', exact: true });
  await expect(page.getByRole('button', { name: 'Archive', exact: true })).toBeVisible();
  const dialog = page.getByRole('alertdialog', { name: 'Publish Deep Work?' });
  await expect(async () => {
    if (!(await dialog.isVisible())) await publish.click();
    await expect(dialog).toBeVisible({ timeout: 1000 });
  }).toPass();
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(publish).toBeVisible();
  await publish.click();
  await dialog.getByRole('button', { name: /publish/i }).click();
  await expect(toast(page, 'Deep Work published')).toBeVisible();
  await expect(publish).toHaveCount(0);
});

test('confirm rights in the Publish dialog when approval is missing', async ({ page }) => {
  await signIn(page.request, 'SUPER_ADMIN');
  const book = await createBook(page.request, unique('Publish with rights'));
  const categories = await (await page.request.get('/api/admin/categories')).json();
  await editBook(page.request, book.id, {
    primaryCategoryId: categories.find(({ name }: { name: string }) => name === 'Finance').id
  });
  await send(page.request, 'PUT', `/books/${book.id}/content/flashcards`, {
    revision: 0,
    value: { items: [{ id: 'rights-check', front: 'Question', back: 'Answer', isActive: true }] }
  });
  await open(page, `/dashboard/books/${book.id}`);

  const publish = page.getByRole('button', { name: 'Publish', exact: true });
  const dialog = page.getByRole('alertdialog', { name: `Publish ${book.title}?` });
  const rights = dialog.getByRole('checkbox', { name: /I confirm I have the rights/ });
  const submit = dialog.getByRole('button', { name: 'Publish book' });
  await expect(publish).toHaveCSS('cursor', 'pointer');
  await expect(async () => {
    if (!(await dialog.isVisible())) await publish.click();
    await expect(submit).toBeDisabled({ timeout: 1000 });
  }).toPass();
  await rights.check();
  await expect(submit).toHaveCSS('cursor', 'pointer');
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await publish.click();
  await expect(rights).not.toBeChecked();
  await rights.check();
  await submit.click();
  await expect(toast(page, `${book.title} published`)).toBeVisible();
  await expect(page.getByText('Rights approved', { exact: false })).toBeVisible();
});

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
  await expect(page).toHaveURL(/\/dashboard\/books\/blue-ocean-strategy-[a-z0-9]+$/);
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();

  await fillIn();
  const dialog = page.getByRole('alertdialog');
  await expect(dialog).toContainText('may already be in the library');
  await expect(dialog).toContainText(title);
  await dialog.getByRole('button', { name: 'Go back' }).click();
  await expect(page.getByLabel('Title *')).toHaveValue(title);
});

test('New Book uses the edit layout and saves the selected categories and tags', async ({
  page
}) => {
  const title = unique('Book with labels');
  const [{ name: tagName }] = await (await page.request.get('/api/admin/tags')).json();
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, '/dashboard/books');
  await page.getByRole('link', { name: 'New Book' }).click();
  await expect(page).toHaveURL(/\/dashboard\/books\/new$/);
  await expect(page.getByRole('heading', { name: 'Where it belongs' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Manage categories' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Manage tags' })).toBeVisible();

  await page.getByLabel('Title *').fill(title);
  await page.getByLabel(/^Authors/).fill('eric');
  await page.getByRole('option', { name: 'Eric Ries' }).click();
  await page.getByRole('radio', { name: 'Approved research' }).click();
  await page.getByRole('combobox', { name: 'Main category' }).click();
  await page.getByPlaceholder('Search categories').last().fill('Finance');
  await page.getByRole('option', { name: 'Finance', exact: true }).click();
  await page.getByRole('combobox', { name: 'Additional categories' }).fill('Pricing');
  await page.getByRole('option', { name: 'Finance › Pricing' }).click();
  await page.getByRole('combobox', { name: 'Tags', exact: true }).fill(tagName);
  await page.getByRole('option', { name: tagName, exact: true }).click();

  const preview = page.getByRole('region', { name: 'Live book preview' });
  await expect(preview.getByRole('heading', { name: title })).toBeVisible();
  await expect(preview.getByText(tagName, { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Add book' }).click();
  await expect(page).toHaveURL(/\/dashboard\/books\/book-with-labels-[a-z0-9]+$/);

  const id = new URL(page.url()).pathname.split('/').at(-1);
  const saved = await (await page.request.get(`/api/admin/books/${id}`)).json();
  expect(saved).toMatchObject({
    title,
    status: 'DRAFT',
    intake: 'RESEARCH',
    primaryCategory: { name: 'Finance' },
    secondaryCategories: [{ name: 'Pricing' }],
    tags: [{ name: tagName }]
  });
});

test('two people editing one book lose nothing', async ({ page }) => {
  const book = await createBook(page.request, unique('Shared book'));
  await open(page, `/dashboard/books/${book.id}`);
  const audience = page.getByRole('combobox', { name: 'Who it’s for' });
  const founders = page.getByRole('option', { name: 'Founders and small business owners' });
  await expect(async () => {
    if ((await audience.getAttribute('aria-expanded')) !== 'true') await audience.click();
    await expect(founders).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 15_000 });
  await founders.click();

  await signIn(page.request, 'SUPER_ADMIN');
  await editBook(page.request, book.id, { description: 'Written by the other person' });

  await page.getByRole('button', { name: 'Save changes' }).click();
  const dialog = page.getByRole('alertdialog');
  await expect(dialog).toContainText('Sana Malik saved this book first');
  await expect(dialog).toContainText('changed the description');
  await dialog.getByRole('button', { name: 'Save my changes' }).click();
  await expect(toast(page, 'Changes saved')).toBeVisible();

  await page.reload({ waitUntil: 'networkidle' });
  await expect(page.getByRole('combobox', { name: 'Who it’s for' })).toContainText(
    'Founders and small business owners'
  );
  await expect(page.getByLabel('Description')).toHaveValue('Written by the other person');
});

test('scrolling over the details preview moves the same page from top to bottom', async ({
  page
}) => {
  const book = await createBook(page.request, unique('Long book preview'));
  await editBook(page.request, book.id, {
    description: 'This description keeps the preview tall enough to cover several lines. '.repeat(
      14
    )
  });
  await page.setViewportSize({ width: 1280, height: 720 });
  await open(page, `/dashboard/books/${book.id}`);

  const summary = page.getByRole('complementary', { name: 'Book summary' });
  const scroller = page.locator('[data-slot="page-scroller"]');
  const position = () => scroller.evaluate((element) => element.scrollTop);
  const bounds = (await summary.boundingBox())!;
  const start = await position();
  await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + 80);
  await page.mouse.wheel(0, 240);
  await expect.poll(position).toBeGreaterThan(start);
  await expect.poll(() => summary.evaluate((element) => element.scrollTop)).toBe(0);

  await page.mouse.wheel(0, 5000);
  await expect
    .poll(() =>
      scroller.evaluate(
        (element) => element.scrollHeight - element.clientHeight - element.scrollTop
      )
    )
    .toBeLessThanOrEqual(1);
  const end = await position();
  const endBounds = (await summary.boundingBox())!;
  expect(endBounds.y + end).toBeCloseTo(bounds.y + start, 0);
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
  await expect(page.locator('tr[data-state="selected"]')).toHaveCount(2);
  await expect(page.getByRole('checkbox', { name: `Select ${group} one` })).toBeChecked();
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

test('manage languages and see book details update in the preview before saving', async ({
  page
}) => {
  const book = await createBook(page.request, unique('Live preview'));
  await open(page, `/dashboard/books/${book.id}`);
  const preview = page.getByRole('region', { name: 'Live book preview' });
  const name = unique('Italian');
  const title = page.getByRole('textbox', { name: 'Title *' });
  await expect(async () => {
    await title.fill('');
    await title.pressSequentially('Working title');
    await expect(preview.getByRole('heading', { name: 'Working title' })).toBeVisible({
      timeout: 1500
    });
  }).toPass({ timeout: 20_000 });
  await page.getByRole('radio', { name: 'Intermediate' }).click();
  await expect(preview.getByText('Intermediate')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Upload cover' })).toBeVisible();

  await page.getByRole('button', { name: 'Manage languages' }).click();
  const sheet = page.getByRole('dialog', { name: 'Languages' });
  await sheet.getByLabel('New language').fill(name);
  await sheet.getByLabel('Code', { exact: true }).fill(`it-${Date.now().toString(36).slice(-5)}`);
  await sheet.getByRole('button', { name: 'Add language' }).click();
  await expect(sheet.getByRole('switch', { name: `Show ${name}` })).toBeChecked();
  await sheet.getByRole('button', { name: 'Close' }).click();
  await expect(page.getByRole('combobox', { name: /^Language/ })).toContainText(name);
  await expect(preview.getByText(name, { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(toast(page, 'Changes saved')).toBeVisible();
});

test('manage categories and tags while keeping unsaved book details', async ({ page }) => {
  const book = await createBook(page.request, unique('Taxonomy editor'));
  await open(page, `/dashboard/books/${book.id}`);
  await expect(async () => {
    await page.getByLabel('Subtitle').clear();
    await page.getByLabel('Subtitle').fill('Unsaved subtitle');
    await expect(
      page.getByRole('region', { name: 'Live book preview' }).getByText('Unsaved subtitle')
    ).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 15_000 });

  const categoryName = unique('New topic area');
  await page.getByRole('button', { name: 'Manage categories' }).click();
  const categories = page.getByRole('dialog', { name: 'Manage categories' });
  await categories.getByRole('button', { name: 'Add a category' }).click();
  const category = page.getByRole('dialog', { name: 'Add a category' });
  await category.getByLabel(/^Name/).fill(categoryName);
  await category.getByRole('button', { name: 'Add category' }).click();
  await expect(categories.getByRole('button', { name: categoryName, exact: true })).toBeVisible();
  await categories.getByRole('button', { name: 'Close' }).click();
  const mainCategory = page.getByRole('combobox', { name: 'Main category' });
  await mainCategory.click();
  await page.getByPlaceholder('Search categories').last().fill(categoryName);
  await page.getByRole('option', { name: categoryName, exact: true }).click();
  await expect(mainCategory).toContainText(categoryName);

  const tagName = unique('book topic').toLowerCase();
  await page.getByRole('button', { name: 'Manage tags' }).click();
  const tags = page.getByRole('dialog', { name: 'Manage tags' });
  await tags.getByRole('button', { name: 'Add a tag' }).click();
  const tag = page.getByRole('dialog', { name: 'Add a tag' });
  await tag.getByLabel(/^Tag name/).fill(tagName);
  await tag.getByRole('button', { name: 'Add tag' }).click();
  await expect(tags.getByRole('button', { name: `Rename ${tagName}` })).toBeVisible();
  await tags.getByRole('button', { name: 'Close' }).click();
  await page.getByRole('combobox', { name: 'Tags', exact: true }).fill(tagName);
  await page.getByRole('option', { name: tagName, exact: true }).click();

  await expect(page.getByLabel('Subtitle')).toHaveValue('Unsaved subtitle');
  const persisted = await (await page.request.get(`/api/admin/books/${book.id}`)).json();
  expect(persisted.revision).toBe(book.revision);
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(toast(page, 'Changes saved')).toBeVisible();
  const saved = await (await page.request.get(`/api/admin/books/${book.id}`)).json();
  expect(saved.primaryCategory.name).toBe(categoryName);
  expect(saved.tags).toEqual([expect.objectContaining({ name: tagName })]);
});

test('switch book views, keep selection and use the row actions', async ({ page }) => {
  const book = await createBook(page.request, unique('Bookshelf'));
  await open(page, '/dashboard/books');
  await page.getByRole('searchbox', { name: 'Search title, author or ISBN' }).fill(book.title);
  const table = page.getByRole('table', { name: 'Books' });
  await table.getByRole('checkbox', { name: `Select ${book.title}` }).check();
  await table.getByRole('button', { name: `Actions for ${book.title}` }).click();
  await expect(page.getByRole('menuitem', { name: 'Edit details' })).toHaveAttribute(
    'href',
    `/dashboard/books/${book.slug}`
  );
  await expect(page.getByRole('menuitem', { name: 'Reader preview' })).toHaveAttribute(
    'href',
    `/dashboard/books/${book.slug}/reader-preview`
  );
  await page.keyboard.press('Escape');

  await page.getByRole('button', { name: 'Card view' }).click();
  const grid = page.getByRole('region', { name: 'Book cards' });
  await expect(grid.getByRole('checkbox', { name: `Select ${book.title}` })).toBeChecked();
  await expect(grid.getByRole('listitem')).toHaveCount(1);
  await expect(page).toHaveURL(/view=cards/);
  await page.getByRole('button', { name: 'Sort books' }).click();
  await page.getByRole('menuitemradio', { name: 'Title A–Z' }).click();
  await page.reload({ waitUntil: 'networkidle' });
  await expect(grid.getByRole('link', { name: book.title })).toBeVisible();

  await grid.getByRole('button', { name: `Actions for ${book.title}` }).click();
  await page.getByRole('menuitem', { name: 'Archive' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Archive' }).click();
  await expect(toast(page, `${book.title} archived`)).toBeVisible();
  await expect(grid).toBeHidden();
  await open(
    page,
    `/dashboard/books?status=ARCHIVED&name=${encodeURIComponent(book.title)}&view=cards`
  );
  await grid.getByRole('button', { name: `Actions for ${book.title}` }).click();
  await page.getByRole('menuitem', { name: 'Restore' }).click();
  await expect(toast(page, `${book.title} restored as a draft`)).toBeVisible();
  const saved = await (await page.request.get(`/api/admin/books/${book.id}`)).json();
  expect(saved.status).toBe('DRAFT');
});

test('table and cards share the current page and page size', async ({ page }) => {
  const group = unique('Paginated books');
  const titles = Array.from(
    { length: 12 },
    (_, index) => `${group} ${String(index + 1).padStart(2, '0')}`
  );
  await Promise.all(titles.map((title) => createBook(page.request, title)));

  const filters = new URLSearchParams({ name: group, perPage: '10', sort: 'name.asc' });
  await open(page, `/dashboard/books?${filters}`);
  const table = page.getByRole('table', { name: 'Books' });
  await expect(table.getByRole('link', { name: titles[0] })).toBeVisible();
  await page.getByRole('button', { name: 'Go to next page' }).click();
  await expect(table.getByRole('link', { name: titles[10] })).toBeVisible();

  await page.getByRole('button', { name: 'Card view' }).click();
  const cards = page.getByRole('region', { name: 'Book cards' });
  await expect(page.getByText('Page 2 of 2')).toBeVisible();
  await expect(cards.getByRole('link')).toHaveText(titles.slice(10));
  const pageSize = page.getByRole('combobox', { name: 'Books per page' });
  await expect(pageSize.getByText('10', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Go to next page' })).toBeDisabled();

  await page.setViewportSize({ width: 360, height: 800 });
  const list = cards.getByRole('list');
  await expect(list).toBeVisible();
  const search = page.getByRole('searchbox', { name: 'Search title, author or ISBN' });
  expect((await search.boundingBox())?.width).toBeGreaterThan(180);
  const { width, scrollWidth } = await list.evaluate((element) => ({
    width: element.clientWidth,
    scrollWidth: element.scrollWidth
  }));
  expect(scrollWidth).toBeLessThanOrEqual(width);
  await pageSize.click();
  await page.getByRole('option', { name: '20', exact: true }).click();
  await expect(cards.getByRole('link')).toHaveText(titles);
  await expect(page.getByText('Page 1 of 1')).toBeVisible();

  await page.getByRole('button', { name: 'Table view' }).click();
  await expect(table.getByRole('link', { name: titles[11] })).toBeVisible();
  await expect(pageSize.getByText('20', { exact: true })).toBeVisible();
});
