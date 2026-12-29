import { beforeEach, describe, expect, it } from 'vitest';
import type { AuthorDetail, AuthorsResponse } from '@/features/authors/api/types';
import type { Book, BooksResponse } from '@/features/books/api/types';
import type { Category } from '@/features/categories/api/types';
import type { TeamMember, TeamResponse } from '@/features/team/api/types';
import { resetDb } from '../db';
import { handleMockRequest } from '../router';
import { signIn } from './support';

const toUpdate = (book: Book, change: Record<string, unknown> = {}) => ({
  revision: book.revision,
  title: book.title,
  subtitle: book.subtitle,
  authorIds: book.authors.map((author) => author.id),
  edition: book.edition,
  isbn: book.isbn,
  language: book.language,
  description: book.description,
  difficulty: book.difficulty,
  audience: book.audience,
  readingMinutes: book.readingMinutes,
  assignedEditorId: book.assignedEditor?.id ?? null,
  primaryCategoryId: book.primaryCategory?.id ?? null,
  secondaryCategoryIds: book.secondaryCategories.map((c) => c.id),
  tagIds: book.tags.map((t) => t.id),
  ...change
});

const newBook = {
  title: 'Blue Ocean Strategy',
  authorIds: ['author_eric-ries'],
  edition: 'Expanded edition',
  isbn: '978-1-62527-449-6',
  language: 'en',
  primaryCategoryId: null,
  intake: 'TITLE_AUTHOR'
};

beforeEach(() => resetDb());

describe('sessions and roles', () => {
  it('refuses requests without a session', async () => {
    const res = await handleMockRequest({ method: 'GET', path: '/admin/books' });
    expect(res.status).toBe(401);
  });

  it.each([
    ['CONTENT_EDITOR', 'GET', '/admin/team'],
    ['DESIGNER', 'GET', '/admin/team'],
    ['DESIGNER', 'POST', '/admin/books'],
    ['DESIGNER', 'PATCH', '/admin/books/book_1'],
    ['DESIGNER', 'PATCH', '/admin/books/bulk'],
    ['DESIGNER', 'POST', '/admin/authors'],
    ['DESIGNER', 'POST', '/admin/categories'],
    ['DESIGNER', 'DELETE', '/admin/tags/tag_feedback']
  ] as const)('%s gets 403 for %s %s', async (role, method, path) => {
    const call = await signIn(role);
    expect((await call(method, path, {})).status).toBe(403);
  });

  it('ends access as soon as someone is deactivated', async () => {
    const editor = await signIn('CONTENT_EDITOR');
    const admin = await signIn('SUPER_ADMIN');
    expect((await editor('GET', '/admin/books')).status).toBe(200);
    await admin('PATCH', '/admin/team/user_editor', { status: 'DEACTIVATED' });
    expect((await editor('GET', '/admin/books')).status).toBe(401);
  });

  it('stops people changing their own access', async () => {
    const admin = await signIn('SUPER_ADMIN');
    const res = await admin('PATCH', '/admin/team/user_admin', { role: 'DESIGNER' });
    expect(res.code).toBe('CANNOT_CHANGE_SELF');
  });

  it('accepts an invite once', async () => {
    const admin = await signIn('SUPER_ADMIN');
    const invited = await admin<TeamMember>('POST', '/admin/team', {
      email: 'New.Person@example.com',
      role: 'DESIGNER'
    });
    const token = new URL(invited.body.previewInvitePath!, 'http://x').searchParams.get('token');
    const accept = {
      method: 'POST',
      path: '/admin/invites/accept',
      body: { token, name: 'New Person', password: 'a long enough password' }
    };
    expect(await handleMockRequest(accept)).toMatchObject({
      status: 201,
      body: { user: { id: invited.body.id, name: 'New Person', role: 'DESIGNER' } }
    });
    expect((await handleMockRequest(accept)).status).toBe(404);

    const team = await admin<TeamResponse>('GET', '/admin/team?search=new.person');
    expect(team.body.items[0]).toMatchObject({ name: 'New Person', status: 'ACTIVE' });
  });
});

describe('library acceptance scenario', () => {
  it('creates Innovation, assigns both categories and finds the book by either', async () => {
    const editor = await signIn('CONTENT_EDITOR');
    const innovation = await editor<Category>('POST', '/admin/categories', {
      name: 'Innovation',
      slug: 'innovation',
      description: null,
      icon: null,
      parentId: 'cat_business-strategy'
    });
    expect(innovation.body.visibleInApp).toBe(true);

    const created = await editor<Book>('POST', '/admin/books', newBook);
    expect(created.body).toMatchObject({ status: 'DRAFT', isbn: '9781625274496', revision: 1 });

    const updated = await editor<Book>(
      'PATCH',
      `/admin/books/${created.body.id}`,
      toUpdate(created.body, {
        primaryCategoryId: innovation.body.id,
        secondaryCategoryIds: ['cat_entrepreneurship']
      })
    );
    expect(updated.body.revision).toBe(2);

    for (const id of [innovation.body.id, 'cat_entrepreneurship', 'cat_business-strategy']) {
      const found = await editor<BooksResponse>('GET', `/admin/books?category=${id}&pageSize=50`);
      expect(found.body.items.map((b) => b.title)).toContain('Blue Ocean Strategy');
    }
  });
});

describe('books', () => {
  it('returns 409 instead of overwriting a newer revision', async () => {
    const editor = await signIn('CONTENT_EDITOR');
    const { body: book } = await editor<Book>('GET', '/admin/books/book_1');
    await editor('PATCH', '/admin/books/book_1', toUpdate(book, { audience: 'Founders' }));
    const stale = await editor('PATCH', '/admin/books/book_1', toUpdate(book, { audience: 'X' }));
    expect([stale.status, stale.code]).toEqual([409, 'REVISION_CONFLICT']);
  });

  it('warns about duplicates, then allows a confirmed one', async () => {
    const editor = await signIn('CONTENT_EDITOR');
    const copy = {
      ...newBook,
      title: 'the LEAN startup!',
      authorIds: ['author_eric-ries'],
      edition: '',
      isbn: ''
    };
    const warned = await editor('POST', '/admin/books', copy);
    expect([warned.status, warned.code]).toEqual([409, 'DUPLICATE_BOOK']);
    expect((await editor('POST', '/admin/books', { ...copy, allowDuplicate: true })).status).toBe(
      201
    );
    expect((await editor('POST', '/admin/books', { ...copy, edition: '2nd' })).status).toBe(201);
  });

  it('rejects an ISBN with a wrong check digit', async () => {
    const editor = await signIn('CONTENT_EDITOR');
    const res = await editor('POST', '/admin/books', { ...newBook, isbn: '9781625274497' });
    expect(res.status).toBe(422);
  });

  it('finds books by a hyphenated ISBN and hides archived ones by default', async () => {
    const editor = await signIn('CONTENT_EDITOR');
    const byIsbn = await editor<BooksResponse>('GET', '/admin/books?search=978-0-307-88789-4');
    expect(byIsbn.body.items.map((b) => b.title)).toEqual(['The Lean Startup']);
    const active = await editor<BooksResponse>('GET', '/admin/books?search=mindset');
    expect(active.body.total).toBe(0);
    const archived = await editor<BooksResponse>('GET', '/admin/books?status=ARCHIVED');
    expect(archived.body.items[0].title).toBe('Mindset');
  });

  it('keeps an active main category on published books, in bulk too', async () => {
    const editor = await signIn('CONTENT_EDITOR');
    const { body: book } = await editor<Book>('GET', '/admin/books/book_1');
    const cleared = await editor(
      'PATCH',
      '/admin/books/book_1',
      toUpdate(book, { primaryCategoryId: null })
    );
    expect(cleared.code).toBe('ACTIVE_CATEGORY_REQUIRED');

    const bulk = await editor('PATCH', '/admin/books/bulk', {
      ids: ['book_8', 'book_1'],
      primaryCategoryId: 'cat_digital-business',
      addCategoryIds: [],
      addTagIds: []
    });
    expect(bulk.status).toBe(422);
    const { body: untouched } = await editor<Book>('GET', '/admin/books/book_8');
    expect(untouched.primaryCategory?.name).toBe('Branding');
  });

  it('refuses to archive a published book', async () => {
    const editor = await signIn('CONTENT_EDITOR');
    expect((await editor('POST', '/admin/books/book_1/archive')).code).toBe('BOOK_PUBLISHED');
  });
});

describe('categories', () => {
  it('blocks deleting a category in use until its books are moved', async () => {
    const editor = await signIn('CONTENT_EDITOR');
    const path = '/admin/categories/cat_branding';
    expect((await editor('DELETE', path)).code).toBe('CATEGORY_IN_USE');
    await editor('POST', `${path}/reassign`, { toCategoryId: 'cat_positioning' });
    expect((await editor('DELETE', path)).status).toBe(204);
    const { body: book } = await editor<Book>('GET', '/admin/books/book_8');
    expect(book.primaryCategory?.name).toBe('Positioning');
  });

  it('blocks hiding a parent whose subcategory holds a published book', async () => {
    const editor = await signIn('CONTENT_EDITOR');
    const res = await editor('PATCH', '/admin/categories/cat_entrepreneurship', {
      status: 'ARCHIVED'
    });
    expect(res.code).toBe('PUBLISHED_BOOKS_NEED_CATEGORY');
  });

  it('allows one parent level and unique slugs', async () => {
    const editor = await signIn('CONTENT_EDITOR');
    const category = { name: 'Nested', slug: 'nested', description: null, icon: null };
    const nested = await editor('POST', '/admin/categories', {
      ...category,
      parentId: 'cat_teams'
    });
    expect(nested.code).toBe('PARENT_NOT_ALLOWED');
    const moved = await editor('PATCH', '/admin/categories/cat_finance', {
      parentId: 'cat_entrepreneurship'
    });
    expect(moved.code).toBe('PARENT_NOT_ALLOWED');
    const taken = await editor('POST', '/admin/categories', {
      ...category,
      slug: 'finance',
      parentId: null
    });
    expect(taken.code).toBe('SLUG_IN_USE');
  });

  it('reorders siblings and refuses an outdated list', async () => {
    const editor = await signIn('CONTENT_EDITOR');
    const parentId = 'cat_finance';
    const orderedIds = ['cat_pricing', 'cat_financial-literacy', 'cat_cash-flow'];
    expect((await editor('PUT', '/admin/categories/order', { parentId, orderedIds })).status).toBe(
      204
    );
    const { body } = await editor<Category[]>('GET', '/admin/categories');
    expect(body.filter((c) => c.parentId === parentId).map((c) => c.id)).toEqual(orderedIds);
    const stale = await editor('PUT', '/admin/categories/order', {
      parentId,
      orderedIds: orderedIds.slice(1)
    });
    expect(stale.code).toBe('ORDER_STALE');
  });
});

describe('authors', () => {
  const blank = { bio: '', websiteUrl: '' };

  it('shows an author’s books, and a new name on every one of them', async () => {
    const call = await signIn('CONTENT_EDITOR');
    const { body: author } = await call<AuthorDetail>('GET', '/admin/authors/author_eric-ries');
    expect(author.books.map((book) => book.title)).toEqual(['The Lean Startup']);

    await call('PATCH', `/admin/authors/${author.id}`, { ...author, name: 'Eric T. Ries' });
    const { body: book } = await call<Book>('GET', `/admin/books/${author.books[0].id}`);
    expect(book.authors).toEqual([{ id: author.id, name: 'Eric T. Ries', slug: 'eric-ries' }]);
  });

  it('refuses a second profile for the same name, whatever the accents or spacing', async () => {
    const call = await signIn('CONTENT_EDITOR');
    const res = await call('POST', '/admin/authors', { ...blank, name: 'Éric  RIES' });
    expect([res.status, res.code]).toEqual([409, 'AUTHOR_EXISTS']);
  });

  it('only accepts web addresses as a website', async () => {
    const call = await signIn('CONTENT_EDITOR');
    const add = (websiteUrl: string) =>
      call('POST', '/admin/authors', { ...blank, name: 'Someone New', websiteUrl });
    expect((await add('javascript:alert(1)')).status).toBe(422);
    expect((await add('https://example.com')).status).toBe(201);
  });

  it('keeps an author while books list them', async () => {
    const call = await signIn('CONTENT_EDITOR');
    const used = await call('DELETE', '/admin/authors/author_eric-ries');
    expect([used.status, used.code]).toEqual([409, 'AUTHOR_IN_USE']);

    const { body: added } = await call<AuthorDetail>('POST', '/admin/authors', {
      ...blank,
      name: 'Someone New'
    });
    expect((await call('DELETE', `/admin/authors/${added.id}`)).status).toBe(204);
    const { body: list } = await call<AuthorsResponse>('GET', '/admin/authors?search=someone');
    expect(list.total).toBe(0);
  });

  it('refuses a book with an author that doesn’t exist', async () => {
    const call = await signIn('CONTENT_EDITOR');
    const res = await call('POST', '/admin/books', { ...newBook, authorIds: ['author_gone'] });
    expect([res.status, res.code]).toEqual([422, 'AUTHOR_UNKNOWN']);
  });
});
