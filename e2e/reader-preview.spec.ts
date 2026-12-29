import { expect, test } from '@playwright/test';
import { AxeBuilder } from '@axe-core/playwright';
import { createBook, open, signIn, unique } from './support';

test('previews draft reader content on a phone and works with a keyboard', async ({ page }) => {
  await signIn(page.request, 'CONTENT_EDITOR');
  const book = await createBook(page.request, unique('Preview book'));
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, '/dashboard/books/' + book.id + '/summary');
  const save = page.getByRole('button', { name: 'Save draft' });
  await expect(page.getByRole('button', { name: 'Save changes' })).toBeVisible();
  const summary = page.getByRole('textbox', { name: 'Book summary' });
  await expect(async () => {
    await summary.clear();
    await summary.fill('The first paragraph.\n\nThe second paragraph.');
    await expect(save).toBeEnabled({ timeout: 1000 });
  }).toPass({ timeout: 15_000 });
  await save.click();
  await expect(page.getByText('Summary saved')).toBeVisible();
  await page.getByRole('link', { name: 'Reader preview' }).click();
  await expect(page).toHaveURL(/\/reader-preview$/);
  const preview = page.getByRole('region', { name: 'Reader preview' });
  await expect(preview.getByRole('heading', { name: 'Book detail' })).toBeVisible();
  await preview.getByRole('button', { name: /Summary Read the overview/ }).focus();
  await page.keyboard.press('Enter');
  await expect(preview.getByRole('heading', { name: 'Summary', exact: true })).toBeFocused();
  await expect(preview.getByText('The first paragraph.')).toBeVisible();
  await expect(preview.getByText('The second paragraph.')).toBeVisible();
  await page.evaluate(() => {
    document.documentElement.style.fontSize = '125%';
  });
  await expect(preview.getByText('The second paragraph.')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  const { violations } = await new AxeBuilder({ page })
    .include('main')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze();
  expect(violations.map(({ id }) => id)).toEqual([]);
  await preview.getByRole('button', { name: 'Back to book detail' }).click();
  await expect(preview.getByRole('heading', { name: 'Book detail' })).toBeFocused();
  await preview.getByRole('link', { name: 'Back to editing' }).click();
  await expect(page).toHaveURL(new RegExp('/books/' + book.slug + '$'));
});

test('previews chapter cards and edits appearance separately from the text', async ({ page }) => {
  await signIn(page.request, 'CONTENT_EDITOR');
  const book = await createBook(page.request, unique('Chapter cards'));
  await open(page, '/dashboard/books/' + book.id + '/chapters-summary');
  await page.getByRole('button', { name: 'Add chapter card' }).click();
  const editor = page.getByRole('dialog', { name: 'Add a chapter card' });
  await expect(editor).toHaveAttribute('data-side', 'bottom');
  const name = editor.getByRole('textbox', { name: 'Chapter name' });
  const livePreview = editor.getByRole('region', { name: 'Chapter card preview' });
  await name.fill('Observe the garden');
  await expect(livePreview.getByRole('heading', { name: 'Observe the garden' })).toBeVisible();
  const formBounds = await name.boundingBox();
  const previewBounds = await livePreview.boundingBox();
  expect((await editor.boundingBox())!.width).toBe(1280);
  expect(formBounds!.x + formBounds!.width).toBeLessThan(previewBounds!.x);
  expect(previewBounds!.width).toBeGreaterThan(368);
  expect(previewBounds!.width / previewBounds!.height).toBeCloseTo(358 / 610, 3);
  await page.mouse.click(5, 5);
  await page.keyboard.press('Escape');
  await expect(editor).toBeVisible();
  await expect(name).toHaveValue('Observe the garden');
  const chapterText = 'Return to the same place each time. '.repeat(90).trim();
  await editor.getByRole('textbox', { name: 'Chapter details' }).fill(chapterText);
  await editor.getByRole('button', { name: 'Add chapter card', exact: true }).click();

  const preview = page.getByRole('group', { name: 'Selected chapter card' });
  await expect(preview.getByRole('heading', { name: 'Observe the garden' })).toBeVisible();
  const chapterListItem = page.getByRole('button', { name: 'Observe the garden', exact: true });
  const listCardBounds = (await preview.boundingBox())!;
  expect(listCardBounds.x).toBeGreaterThan((await chapterListItem.boundingBox())!.x);
  expect(listCardBounds.width / listCardBounds.height).toBeCloseTo(358 / 610, 3);
  expect(previewBounds!.width).toBeGreaterThan(listCardBounds.width);
  await page.getByRole('button', { name: 'Appearance', exact: true }).click();
  const appearance = page.getByRole('dialog', { name: 'Edit chapter card appearance' });
  await expect(appearance.getByRole('textbox', { name: 'Chapter name' })).toHaveCount(0);
  await appearance.getByRole('spinbutton', { name: 'Text size' }).fill('24');
  await appearance.getByLabel('Card color').fill('#123456');
  await expect(appearance.getByText(chapterText)).toHaveCSS('font-size', '24px');
  await appearance.getByRole('button', { name: 'Save changes' }).click();
  await expect(preview.getByText(chapterText)).toHaveCSS('font-size', '24px');

  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Preview on phone' }).click();
  const phone = page.getByRole('dialog', { name: 'Preview' });
  const details = phone.getByRole('region', { name: 'Chapter details' });
  await expect(details.getByText(chapterText)).toHaveCSS('font-size', '24px');
  await expect(details).toHaveCSS('background-color', 'rgb(18, 52, 86)');
  expect(
    await details.evaluate((element) => getComputedStyle(element, '::-webkit-scrollbar').width)
  ).toBe('4px');
  expect(await details.evaluate((element) => element.scrollHeight > element.clientHeight)).toBe(
    true
  );
  const heading = phone.getByRole('heading', { name: 'Observe the garden' });
  const titleOffset = () => heading.evaluate((element) => (element as HTMLElement).offsetTop);
  const initialY = await titleOffset();
  await details.evaluate((element) => {
    element.scrollTop = 150;
  });
  expect(await details.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
  expect(await titleOffset()).toBe(initialY);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);

  await phone.getByRole('button', { name: 'Close' }).click();
  await page.getByRole('button', { name: 'Appearance', exact: true }).click();
  await appearance.getByRole('button', { name: /Atkinson Hyperlegible/ }).click();
  await appearance.getByRole('button', { name: 'Bold italic', exact: true }).click();
  await appearance.getByRole('button', { name: 'Gradient', exact: true }).click();
  await appearance.getByRole('button', { name: 'Deep sea', exact: true }).click();
  await appearance.getByRole('slider', { name: 'Gradient angle' }).press('ArrowRight');
  await appearance.getByRole('slider', { name: 'Gradient balance' }).press('ArrowRight');
  await expect(appearance.getByText(chapterText)).toHaveCSS('font-family', /atkinson/i);
  await appearance.getByRole('button', { name: 'Save changes' }).click();
  await expect(preview.getByText(chapterText)).toHaveCSS('font-family', /atkinson/i);
  await expect(preview.getByText(chapterText)).toHaveCSS('font-style', 'italic');
  const background = await preview
    .getByRole('region', { name: 'Chapter details' })
    .evaluate((element) => getComputedStyle(element.parentElement!).backgroundImage);
  expect(background).toContain('linear-gradient(95deg');
  expect(background).toContain('51%');

  await page.getByRole('link', { name: 'Reader preview' }).click();
  const bookPreview = page.getByRole('region', { name: 'Reader preview' });
  await bookPreview.getByRole('button', { name: 'Start learning' }).click();
  await expect(
    bookPreview.getByRole('heading', { name: 'Chapters Summary', exact: true })
  ).toBeVisible();
  const readingCard = bookPreview.getByRole('group', { name: /Card 1 of 1/ });
  await expect(readingCard.getByText(chapterText)).toHaveCSS('font-family', /atkinson/i);
  const bounds = (await readingCard.boundingBox())!;
  expect(bounds.width / bounds.height).toBeCloseTo(358 / 610, 3);
  await bookPreview.getByRole('button', { name: 'Finish' }).click();
  await expect(bookPreview.getByRole('heading', { name: 'Book detail' })).toBeVisible();
});
