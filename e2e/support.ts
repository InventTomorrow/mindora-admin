import { expect, type APIRequestContext, type Page } from '@playwright/test';
import type { UserRole } from '../src/lib/permissions';

const origin = 'http://localhost:3001';

export async function signIn(request: APIRequestContext, role: UserRole) {
  const response = await request.post('/api/auth/sign-in', { data: { role }, headers: { origin } });
  expect(response.ok()).toBe(true);
  const user = await response.json();
  expect(user).toMatchObject({ id: expect.any(String), role });
  expect(user).not.toHaveProperty('token');
}

/** Calls the backend the way the browser does, to set up records a test needs. */
export async function send<T>(
  request: APIRequestContext,
  method: 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  path: string,
  data?: object
): Promise<T> {
  const response = await request.fetch(`/api/admin${path}`, { method, data, headers: { origin } });
  expect(response.ok(), `${method} ${path}: ${await response.text()}`).toBe(true);
  return (response.status() === 204 ? undefined : await response.json()) as T;
}

/** Opens a page and waits until it responds to clicks. */
export async function open(page: Page, path: string) {
  await page.goto(path, { waitUntil: 'networkidle' });
}

export const unique = (name: string) => `${name} ${Date.now().toString(36)}`;

export const toast = (page: Page, text: string | RegExp) =>
  page.locator('[data-sonner-toast]').filter({ hasText: text });

/** Saves a change over the whole record, the way the book form does. */
export async function editBook(request: APIRequestContext, id: string, change: object) {
  const book = await (await request.get(`/api/admin/books/${id}`)).json();
  const ids = (refs: { id: string }[]) => refs.map((ref) => ref.id);
  return send(request, 'PATCH', `/books/${id}`, {
    ...book,
    authorIds: ids(book.authors),
    primaryCategoryId: book.primaryCategory?.id ?? null,
    secondaryCategoryIds: ids(book.secondaryCategories),
    tagIds: ids(book.tags),
    assignedEditorId: book.assignedEditor?.id ?? null,
    ...change
  });
}

type CreatedBook = { id: string; slug: string; title: string; revision: number };
export const createBook = (request: APIRequestContext, title: string) =>
  send<CreatedBook>(request, 'POST', '/books', {
    intake: 'TITLE_AUTHOR',
    title,
    authorIds: ['author_eric-ries'],
    edition: '',
    isbn: '',
    language: 'en',
    primaryCategoryId: ''
  });
