import * as z from 'zod';
import type {
  Book,
  BookOptions,
  BookVersion,
  DuplicateMatch,
  TaxonomySuggestion
} from '@/features/books/api/types';
import {
  bookCreateSchema,
  bookUpdateSchema,
  bulkUpdateSchema
} from '@/features/books/schemas/book';
import { joinNames } from '@/lib/api-types';
import { bookPath } from '@/lib/catalog-paths';
import { catalogSlug, getDb, newId, type BookRecord, type AdminUserRecord } from '../db';
import {
  listParam,
  MockHttpError,
  notFound,
  paginate,
  parseBody,
  sortBy,
  type MockRoute
} from '../http';
import { notifyUsers } from '../notify-users';

const isPresent = <T>(value: T | null | undefined): value is T => value != null;

function toCategoryRef(id: string | null) {
  const { categories } = getDb();
  const category = categories.find((c) => c.id === id);
  if (!category) return null;
  const parentName = categories.find((c) => c.id === category.parentId)?.name ?? null;
  return { id: category.id, name: category.name, parentName, status: category.status };
}

export function toUserRef(id: string | null) {
  const person = getDb().adminUsers.find((s) => s.id === id);
  return person ? { id: person.id, name: person.name ?? person.email } : null;
}

function toAuthorRefs(ids: string[]) {
  const { authors } = getDb();
  return ids
    .map((id) => authors.find((author) => author.id === id))
    .filter(isPresent)
    .map(({ id, name, slug }) => ({ id, name, slug }));
}

function toBook(book: BookRecord): Book {
  const {
    authorIds,
    primaryCategoryId,
    secondaryCategoryIds,
    tagIds,
    assignedEditorId,
    updatedById,
    hasEvidence,
    hasRights,
    ...fields
  } = book;
  const primaryCategory = toCategoryRef(primaryCategoryId);

  return {
    ...fields,
    authors: toAuthorRefs(authorIds),
    primaryCategory,
    secondaryCategories: secondaryCategoryIds.map(toCategoryRef).filter(isPresent),
    tags: tagIds.map((id) => getDb().tags.find((tag) => tag.id === id)).filter(isPresent),
    assignedEditor: toUserRef(assignedEditorId),
    updatedBy: toUserRef(updatedById),
    readiness: [
      { key: 'PRIMARY_CATEGORY', ready: primaryCategory?.status === 'ACTIVE' },
      { key: 'EVIDENCE', ready: hasEvidence },
      { key: 'RIGHTS', ready: hasRights }
    ]
  };
}

function latestVersion(book: BookRecord): BookVersion {
  const status = book.status === 'IN_REVIEW' ? 'REVIEW' : book.status;
  return {
    id: `${book.id}-version`,
    status: status === 'CHANGES_REQUESTED' || status === 'GENERATING' ? 'DRAFT' : status,
    updatedAt: book.updatedAt
  };
}

const toBookDetail = (book: BookRecord) => ({
  ...toBook(book),
  latestVersion: latestVersion(book)
});

export function findBook(id: string, allowSlug = false) {
  const book = getDb().books.find((b) => b.id === id || (allowSlug && b.slug === id));
  if (!book) throw notFound('book');
  return book;
}

const normalize = (value: string | null) =>
  (value ?? '')
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '');

type Identity = Pick<BookRecord, 'title' | 'authorIds' | 'edition' | 'isbn'>;

const identityKey = ({ title, authorIds, edition }: Identity) =>
  [normalize(title), authorIds.toSorted().join(), normalize(edition)].join('|');

/** Warns once. The person confirms a different edition by sending `allowDuplicate`. */
function assertNotDuplicate(input: Identity, body: unknown, exceptId?: string) {
  if (z.object({ allowDuplicate: z.literal(true) }).safeParse(body).success) return;

  const matches = getDb().books.flatMap((book): DuplicateMatch[] => {
    const isSameIsbn = input.isbn !== null && input.isbn === book.isbn;
    if (book.id === exceptId || (!isSameIsbn && identityKey(input) !== identityKey(book))) {
      return [];
    }
    const { id, slug, title, authorIds, edition } = book;
    const reason = isSameIsbn ? 'ISBN' : 'TITLE_AUTHOR_EDITION';
    return [{ id, slug, title, authors: toAuthorRefs(authorIds), edition, reason }];
  });
  if (matches.length > 0) {
    throw new MockHttpError(
      409,
      'DUPLICATE_BOOK',
      'This book may already be in the library',
      matches
    );
  }
}

function assertRevision(book: BookRecord, body: unknown) {
  const { revision } = parseBody(z.object({ revision: z.number() }), body);
  if (revision !== book.revision) {
    throw new MockHttpError(409, 'REVISION_CONFLICT', 'Someone else saved this book first', {
      updatedBy: toUserRef(book.updatedById),
      updatedAt: book.updatedAt
    });
  }
}

function assertCategoriesExist(ids: (string | null)[]) {
  const known = new Set(getDb().categories.map((category) => category.id));
  if (ids.some((id) => id && !known.has(id))) {
    throw new MockHttpError(422, 'CATEGORY_UNKNOWN', 'One of these categories no longer exists');
  }
}

function assertAuthorsExist(ids: string[]) {
  const known = new Set(getDb().authors.map((author) => author.id));
  if (ids.some((id) => !known.has(id))) {
    throw new MockHttpError(422, 'AUTHOR_UNKNOWN', 'One of these authors no longer exists');
  }
}

function assertTagsExist(ids: string[]) {
  const known = new Set(getDb().tags.map((tag) => tag.id));
  if (ids.some((id) => !known.has(id))) {
    throw new MockHttpError(422, 'TAG_UNKNOWN', 'One of these tags no longer exists');
  }
}

function assertPublishedKeepsCategory(book: BookRecord, primaryCategoryId: string | null) {
  const category = getDb().categories.find((c) => c.id === primaryCategoryId);
  if (book.status === 'PUBLISHED' && category?.status !== 'ACTIVE') {
    throw new MockHttpError(
      422,
      'ACTIVE_CATEGORY_REQUIRED',
      'A published book needs an active main category'
    );
  }
}

const save = (book: BookRecord, change: Partial<BookRecord>, user: AdminUserRecord) =>
  Object.assign(book, change, {
    revision: book.revision + 1,
    updatedAt: new Date().toISOString(),
    updatedById: user.id
  });

const permission = 'books.manage' as const;

export const bookRoutes: MockRoute[] = [
  {
    method: 'GET',
    path: '/admin/books',
    handle: ({ query }) => {
      const db = getDb();
      const search = query.get('search')?.trim().toLowerCase() ?? '';
      const isbnSearch = search.replace(/[\s-]/g, '');
      const statuses = listParam(query, 'status');
      const languages = listParam(query, 'language');
      const editors = listParam(query, 'editor');
      const chosen = listParam(query, 'category');
      // Choosing a top-level category includes its subcategories
      const categories = new Set([
        ...chosen,
        ...db.categories.filter((c) => c.parentId && chosen.includes(c.parentId)).map((c) => c.id)
      ]);

      const matches = db.books.filter((book) => {
        const text = [book.title, book.subtitle, joinNames(toAuthorRefs(book.authorIds))]
          .join(' ')
          .toLowerCase();
        const isTextMatch = text.includes(search);
        const isIsbnMatch = isbnSearch.length > 3 && book.isbn?.toLowerCase().includes(isbnSearch);
        const bookCategories = [book.primaryCategoryId, ...book.secondaryCategoryIds];
        return (
          (isTextMatch || isIsbnMatch) &&
          (statuses.length ? statuses.includes(book.status) : book.status !== 'ARCHIVED') &&
          (!languages.length || languages.includes(book.language)) &&
          (!editors.length || editors.includes(book.assignedEditorId ?? 'none')) &&
          (!categories.size || bookCategories.some((id) => id && categories.has(id)))
        );
      });
      const fields = {
        title: (book: BookRecord) => book.title,
        updatedAt: (book: BookRecord) => book.updatedAt
      };
      return paginate(sortBy(matches, query, fields, 'updatedAt.desc').map(toBook), query);
    }
  },
  {
    method: 'GET',
    path: '/admin/books/options',
    handle: (): BookOptions => ({
      editors: getDb()
        .adminUsers.filter((p) => p.status === 'ACTIVE' && p.role !== 'DESIGNER')
        .map(({ id, name, email }) => ({ id, name: name ?? email }))
    })
  },
  {
    method: 'POST',
    path: '/admin/books',
    permission,
    handle: ({ body, user }) => {
      const input = parseBody(bookCreateSchema, body);
      assertAuthorsExist(input.authorIds);
      assertCategoriesExist([input.primaryCategoryId, ...(input.secondaryCategoryIds ?? [])]);
      assertTagsExist(input.tagIds ?? []);
      assertNotDuplicate(input, body);
      const now = new Date().toISOString();
      const book: BookRecord = {
        ...input,
        id: newId('book'),
        slug: catalogSlug(input.title, 'book', getDb().books),
        subtitle: input.subtitle ?? null,
        coverUrl: input.coverUrl ?? null,
        description: input.description ?? null,
        difficulty: input.difficulty ?? null,
        audience: input.audience ?? null,
        readingMinutes: input.readingMinutes ?? null,
        status: 'DRAFT',
        secondaryCategoryIds: input.secondaryCategoryIds ?? [],
        tagIds: input.tagIds ?? [],
        assignedEditorId: input.assignedEditorId === undefined ? user.id : input.assignedEditorId,
        hasEvidence: false,
        hasRights: false,
        revision: 1,
        createdAt: now,
        updatedAt: now,
        updatedById: user.id
      };
      getDb().books.push(book);
      return toBookDetail(book);
    }
  },
  {
    method: 'PATCH',
    path: '/admin/books/bulk',
    permission,
    handle: ({ body, user }) => {
      const input = parseBody(bulkUpdateSchema, body);
      const books = input.ids.map((id) => findBook(id));
      assertCategoriesExist([input.primaryCategoryId, ...input.addCategoryIds]);
      assertTagsExist(input.addTagIds);
      // Check every book before changing any, so a refusal leaves them all as they were
      if (input.primaryCategoryId) {
        for (const book of books) assertPublishedKeepsCategory(book, input.primaryCategoryId);
      }
      for (const book of books) {
        const primaryCategoryId = input.primaryCategoryId ?? book.primaryCategoryId;
        const secondary = new Set([...book.secondaryCategoryIds, ...input.addCategoryIds]);
        const change = {
          primaryCategoryId,
          secondaryCategoryIds: [...secondary].filter((id) => id !== primaryCategoryId),
          tagIds: [...new Set([...book.tagIds, ...input.addTagIds])]
        };
        save(book, change, user);
      }
      return { updated: books.length };
    }
  },
  {
    method: 'GET',
    path: '/admin/books/:id',
    handle: ({ params }) => toBookDetail(findBook(params.id, true))
  },
  {
    method: 'POST',
    path: '/admin/books/:id/publication',
    permission: 'content.approve',
    handle: ({ params, body, user }) => {
      const book = findBook(params.id);
      const input = parseBody(
        z.object({
          versionId: z.string(),
          revision: z.int(),
          updatedAt: z.string(),
          confirmRights: z.literal(true).optional()
        }),
        body
      );
      const version = latestVersion(book);
      if (version.id !== input.versionId || version.updatedAt !== input.updatedAt) {
        throw new MockHttpError(
          409,
          'REVISION_CONFLICT',
          'This book changed. Review the latest version.'
        );
      }
      assertRevision(book, body);
      if (
        book.status === 'GENERATING' ||
        !['DRAFT', 'REVIEW', 'APPROVED'].includes(version.status)
      ) {
        throw new MockHttpError(
          409,
          'BOOK_VERSION_NOT_PUBLISHABLE',
          'This version cannot be published'
        );
      }
      const flashcards = getDb().content.get(book.id)?.flashcards?.value as
        | { items: { isActive: boolean }[] }
        | undefined;
      if (!flashcards?.items.some((item) => item.isActive)) {
        throw new MockHttpError(
          400,
          'PUBLISH_REQUIRES_FLASHCARDS',
          'Add an active flashcard before publishing.'
        );
      }
      if ((!book.hasEvidence || !book.hasRights) && !input.confirmRights) {
        throw new MockHttpError(
          400,
          'APPROVAL_REQUIRES_RIGHTS',
          'Source and rights are required before publishing.'
        );
      }
      if (toCategoryRef(book.primaryCategoryId)?.status !== 'ACTIVE') {
        throw new MockHttpError(
          400,
          'PUBLISH_REQUIRES_CATEGORY',
          'Choose an active main category before publishing.'
        );
      }
      return toBookDetail(
        save(
          book,
          { status: 'PUBLISHED', hasRights: book.hasRights || input.confirmRights === true },
          user
        )
      );
    }
  },
  {
    method: 'PATCH',
    path: '/admin/books/:id',
    permission,
    handle: ({ params, body, user }) => {
      const book = findBook(params.id);
      const input = parseBody(bookUpdateSchema, body);
      assertRevision(book, body);
      if (book.status === 'ARCHIVED') {
        throw new MockHttpError(409, 'BOOK_ARCHIVED', 'Restore this book before editing it');
      }
      if (book.status === 'GENERATING') {
        throw new MockHttpError(409, 'BOOK_BUSY', 'Wait for the AI to finish, then edit');
      }
      assertAuthorsExist(input.authorIds);
      assertCategoriesExist([input.primaryCategoryId, ...input.secondaryCategoryIds]);
      assertTagsExist(input.tagIds);
      assertPublishedKeepsCategory(book, input.primaryCategoryId);
      assertNotDuplicate(input, body, book.id);
      const isReassigned = input.assignedEditorId !== book.assignedEditorId;
      const saved = toBookDetail(save(book, input, user));
      if (isReassigned && input.assignedEditorId) {
        notifyUsers(
          {
            topic: 'BOOKS',
            title: `${book.title} was assigned to you`,
            body: `${toUserRef(user.id)?.name} asked you to work on this book.`,
            href: bookPath(book)
          },
          { to: input.assignedEditorId, except: user.id }
        );
      }
      return saved;
    }
  },
  {
    method: 'POST',
    path: '/admin/books/:id/archive',
    permission,
    handle: ({ params, user }) => {
      const book = findBook(params.id);
      if (book.status === 'PUBLISHED') {
        throw new MockHttpError(409, 'BOOK_PUBLISHED', 'Unpublish this book before archiving it');
      }
      if (book.status === 'GENERATING') {
        throw new MockHttpError(409, 'BOOK_BUSY', 'Wait for generation to finish, then archive');
      }
      return toBook(save(book, { status: 'ARCHIVED' }, user));
    }
  },
  {
    method: 'POST',
    path: '/admin/books/:id/restore',
    permission,
    handle: ({ params, user }) => {
      const book = findBook(params.id);
      if (book.status !== 'ARCHIVED') {
        throw new MockHttpError(409, 'BOOK_NOT_ARCHIVED', 'This book isn’t archived');
      }
      return toBook(save(book, { status: 'DRAFT' }, user));
    }
  },
  {
    method: 'POST',
    path: '/admin/books/:id/suggest-taxonomy',
    permission,
    handle: ({ params }): TaxonomySuggestion => {
      const book = findBook(params.id);
      // A dummy record: always the same answer for the same title
      const { categories, tags } = getDb();
      const choices = categories.filter((c) => c.parentId && c.status === 'ACTIVE');
      const seed = [...book.title].reduce((sum, char) => sum + char.charCodeAt(0), 0);
      const picked = [tags[seed % tags.length], tags[(seed + 3) % tags.length]].filter(isPresent);
      return {
        primaryCategoryId: choices[seed % choices.length]?.id ?? null,
        tagIds: [...new Set(picked.map((tag) => tag.id))],
        placeholder: true
      };
    }
  }
];
