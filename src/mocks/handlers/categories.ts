import * as z from 'zod';
import type { Category, Tag } from '@/features/categories/api/types';
import {
  categoryInputSchema,
  categoryOrderSchema,
  categoryUpdateSchema,
  tagInputSchema
} from '@/features/categories/schemas/category';
import { getDb, newId, type BookRecord, type CategoryRecord, type TagRecord } from '../db';
import { MockHttpError, notFound, paginate, parseBody, type MockRoute } from '../http';

const usesCategory = (id: string) => (book: BookRecord) =>
  book.primaryCategoryId === id || book.secondaryCategoryIds.includes(id);

function toCategory(category: CategoryRecord): Category {
  const { books, categories } = getDb();
  const parent = categories.find((c) => c.id === category.parentId);
  const linked = books.filter(usesCategory(category.id));
  return {
    ...category,
    visibleInApp: category.status === 'ACTIVE' && (!parent || parent.status === 'ACTIVE'),
    bookCount: linked.length,
    publishedBookCount: linked.filter((book) => book.status === 'PUBLISHED').length
  };
}

function findCategory(id: string) {
  const category = getDb().categories.find((c) => c.id === id);
  if (!category) throw notFound('category');
  return category;
}

const siblingsOf = (parentId: string | null) =>
  getDb()
    .categories.filter((c) => c.parentId === parentId)
    .toSorted((a, b) => a.sortOrder - b.sortOrder);

function assertSlugIsFree(slug: string, exceptId?: string) {
  if (getDb().categories.some((c) => c.slug === slug && c.id !== exceptId)) {
    throw new MockHttpError(409, 'SLUG_IN_USE', 'Another category already uses this slug');
  }
}

function assertParentIsAllowed(parentId: string | null, category?: CategoryRecord) {
  if (!parentId) return;
  const parent = getDb().categories.find((c) => c.id === parentId);
  if (!parent || parent.parentId || parent.id === category?.id) {
    throw new MockHttpError(422, 'PARENT_NOT_ALLOWED', 'Choose a top-level category as the parent');
  }
  if (category && siblingsOf(category.id).length > 0) {
    throw new MockHttpError(
      422,
      'PARENT_NOT_ALLOWED',
      'This category has subcategories of its own, so it has to stay at the top level'
    );
  }
}

/** Published books must keep an active main category. */
function assertNotHoldingPublishedBooks(category: CategoryRecord) {
  // Hiding a parent hides its subcategories in the app as well
  const hidden = new Set([category.id, ...siblingsOf(category.id).map((child) => child.id)]);
  const held = getDb().books.filter(
    (book) => book.status === 'PUBLISHED' && hidden.has(book.primaryCategoryId ?? '')
  ).length;
  if (held > 0) {
    throw new MockHttpError(
      409,
      'PUBLISHED_BOOKS_NEED_CATEGORY',
      held === 1
        ? '1 published book has its main category here. Move that book first'
        : `${held} published books have their main category here. Move those books first`
    );
  }
}

function toTag(tag: TagRecord): Tag {
  return { ...tag, bookCount: getDb().books.filter((b) => b.tagIds.includes(tag.id)).length };
}

function findTag(id: string) {
  const tag = getDb().tags.find((t) => t.id === id);
  if (!tag) throw notFound('tag');
  return tag;
}

function assertTagIsFree(name: string, exceptId?: string) {
  if (getDb().tags.some((t) => t.name === name && t.id !== exceptId)) {
    throw new MockHttpError(409, 'TAG_EXISTS', 'This tag already exists');
  }
}

const permission = 'categories.manage' as const;

export const categoryRoutes: MockRoute[] = [
  {
    method: 'GET',
    path: '/admin/categories',
    handle: ({ query }) => {
      const roots = siblingsOf(null);
      const withChildren = (parents: CategoryRecord[]) =>
        parents.flatMap((parent) => [parent, ...siblingsOf(parent.id)]).map(toCategory);
      if (!query.has('page') && !query.has('pageSize')) return withChildren(roots);
      const result = paginate(roots, query);
      return { ...result, items: withChildren(result.items) };
    }
  },
  {
    method: 'POST',
    path: '/admin/categories',
    permission,
    handle: ({ body }) => {
      const input = parseBody(categoryInputSchema, body);
      assertSlugIsFree(input.slug);
      assertParentIsAllowed(input.parentId);
      const category: CategoryRecord = {
        ...input,
        id: newId('cat'),
        sortOrder: siblingsOf(input.parentId).length,
        status: 'ACTIVE'
      };
      getDb().categories.push(category);
      return toCategory(category);
    }
  },
  {
    method: 'PUT',
    path: '/admin/categories/order',
    permission,
    handle: ({ body }) => {
      const { parentId, orderedIds } = parseBody(categoryOrderSchema, body);
      const siblings = siblingsOf(parentId);
      const isSameSet =
        siblings.length === orderedIds.length &&
        siblings.every((category) => orderedIds.includes(category.id));
      if (!isSameSet) {
        throw new MockHttpError(409, 'ORDER_STALE', 'The list changed while you were reordering');
      }
      for (const category of siblings) category.sortOrder = orderedIds.indexOf(category.id);
    }
  },
  {
    method: 'PATCH',
    path: '/admin/categories/:id',
    permission,
    handle: ({ params, body }) => {
      const category = findCategory(params.id);
      const change = parseBody(categoryUpdateSchema, body);
      if (change.slug) assertSlugIsFree(change.slug, category.id);
      if (change.parentId !== undefined && change.parentId !== category.parentId) {
        assertParentIsAllowed(change.parentId, category);
        category.sortOrder = siblingsOf(change.parentId).length;
      }
      if (change.status && change.status !== 'ACTIVE') assertNotHoldingPublishedBooks(category);
      return toCategory(Object.assign(category, change));
    }
  },
  {
    method: 'POST',
    path: '/admin/categories/:id/reassign',
    permission,
    handle: ({ params, body, user }) => {
      const from = findCategory(params.id);
      const { toCategoryId } = parseBody(z.object({ toCategoryId: z.string() }), body);
      const to = findCategory(toCategoryId);
      if (to.id === from.id || to.status !== 'ACTIVE') {
        throw new MockHttpError(422, 'TARGET_NOT_ALLOWED', 'Choose a different, active category');
      }
      for (const book of getDb().books.filter(usesCategory(from.id))) {
        if (book.primaryCategoryId === from.id) book.primaryCategoryId = to.id;
        const moved = book.secondaryCategoryIds.map((id) => (id === from.id ? to.id : id));
        book.secondaryCategoryIds = [...new Set(moved)].filter(
          (id) => id !== book.primaryCategoryId
        );
        book.revision += 1;
        book.updatedAt = new Date().toISOString();
        book.updatedById = user.id;
      }
      return toCategory(from);
    }
  },
  {
    method: 'DELETE',
    path: '/admin/categories/:id',
    permission,
    handle: ({ params }) => {
      const category = findCategory(params.id);
      const db = getDb();
      if (siblingsOf(category.id).length > 0) {
        throw new MockHttpError(409, 'HAS_SUBCATEGORIES', 'Move or delete its subcategories first');
      }
      if (db.books.some(usesCategory(category.id))) {
        throw new MockHttpError(409, 'CATEGORY_IN_USE', 'Books still use this category');
      }
      db.categories = db.categories.filter((c) => c.id !== category.id);
    }
  },
  {
    method: 'GET',
    path: '/admin/tags',
    handle: ({ query }) => {
      const tags = getDb().tags.toSorted((a, b) => a.name.localeCompare(b.name));
      if (!query.has('page') && !query.has('pageSize') && !query.has('q')) return tags.map(toTag);
      const search = query.get('q')?.trim().toLowerCase() ?? '';
      const result = paginate(
        tags.filter((tag) => tag.name.toLowerCase().includes(search)),
        query
      );
      return { ...result, items: result.items.map(toTag) };
    }
  },
  {
    method: 'POST',
    path: '/admin/tags',
    permission,
    handle: ({ body }) => {
      const { name } = parseBody(tagInputSchema, body);
      assertTagIsFree(name);
      const tag = { id: newId('tag'), name };
      getDb().tags.push(tag);
      return toTag(tag);
    }
  },
  {
    method: 'PATCH',
    path: '/admin/tags/:id',
    permission,
    handle: ({ params, body }) => {
      const tag = findTag(params.id);
      const { name } = parseBody(tagInputSchema, body);
      assertTagIsFree(name, tag.id);
      tag.name = name;
      return toTag(tag);
    }
  },
  {
    method: 'DELETE',
    path: '/admin/tags/:id',
    permission,
    handle: ({ params }) => {
      const tag = findTag(params.id);
      const db = getDb();
      db.tags = db.tags.filter((t) => t.id !== tag.id);
      for (const book of db.books) book.tagIds = book.tagIds.filter((id) => id !== tag.id);
    }
  }
];
