import type { Author, AuthorDetail } from '@/features/authors/api/types';
import { authorInputSchema } from '@/features/authors/schemas/author';
import { catalogSlug, getDb, newId, type AuthorRecord, type BookRecord } from '../db';
import { MockHttpError, notFound, paginate, parseBody, sortBy, type MockRoute } from '../http';

const isBy = (id: string) => (book: BookRecord) => book.authorIds.includes(id);
const americanAliases = [
  'America',
  'United States',
  'United States of America',
  'US',
  'U.S.',
  'USA',
  'U.S.A.'
];

function normalizeNationality(input: string | null | undefined) {
  const name = input?.trim().replace(/\s+/g, ' ').toLowerCase();
  if (!name) return null;
  if (americanAliases.some((alias) => alias.toLowerCase() === name)) return 'American';
  return name.replace(/\p{L}+/gu, (word) => word.charAt(0).toUpperCase() + word.slice(1));
}

const toAuthor = (author: AuthorRecord): Author => ({
  ...author,
  profileImageUrl: author.profileImageUrl ?? null,
  nationality: normalizeNationality(author.nationality),
  bookCount: getDb().books.filter(isBy(author.id)).length
});

function toDetail(author: AuthorRecord): AuthorDetail {
  const { books, authors } = getDb();
  return {
    ...toAuthor(author),
    books: books
      .filter(isBy(author.id))
      .toSorted((a, b) => a.title.localeCompare(b.title))
      .map(({ id, slug, title, authorIds, edition, coverUrl, status }) => ({
        id,
        slug,
        title,
        authors: authors
          .filter((a) => authorIds.includes(a.id))
          .map((a) => ({ id: a.id, name: a.name, slug: a.slug })),
        edition,
        coverUrl,
        status
      }))
  };
}

function findAuthor(id: string, allowSlug = false) {
  const author = getDb().authors.find((a) => a.id === id || (allowSlug && a.slug === id));
  if (!author) throw notFound('author');
  return author;
}

/** "José  Díaz" and "jose diaz" are the same name. */
const normalize = (name: string) =>
  name
    .normalize('NFKD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '');

function assertNameIsFree(name: string, exceptId?: string) {
  const match = getDb().authors.find(
    (a) => a.id !== exceptId && normalize(a.name) === normalize(name)
  );
  if (match) {
    throw new MockHttpError(
      409,
      'AUTHOR_EXISTS',
      `${match.name} is already an author. If this is someone else, add something that tells them apart, such as a middle initial`
    );
  }
}

const permission = 'books.manage' as const;
const now = () => new Date().toISOString();

export const authorRoutes: MockRoute[] = [
  {
    method: 'GET',
    path: '/admin/authors',
    handle: ({ query }) => {
      const search = normalize(query.get('search') ?? '');
      const statuses = query.get('lifeStatus')?.split(',') ?? [];
      const year = Number(query.get('eraYear'));
      const matches = getDb()
        .authors.filter((author) => {
          const nameOrBook =
            normalize(author.name).includes(search) ||
            getDb().books.some(
              (book) => isBy(author.id)(book) && normalize(book.title).includes(search)
            );
          const status =
            author.isAlive === null ? 'unknown' : author.isAlive ? 'living' : 'deceased';
          const matchesEra =
            !year ||
            ((author.eraStartYear != null || author.eraEndYear != null) &&
              (author.eraStartYear == null || author.eraStartYear <= year) &&
              (author.eraEndYear == null || author.eraEndYear >= year));
          return nameOrBook && matchesEra && (statuses.length === 0 || statuses.includes(status));
        })
        .map(toAuthor);
      const fields = {
        name: (author: Author) => author.name,
        bookCount: (author: Author) => author.bookCount,
        updatedAt: (author: Author) => author.updatedAt
      };
      return paginate(sortBy(matches, query, fields, 'name.asc'), query);
    }
  },
  {
    method: 'GET',
    path: '/admin/authors/options',
    handle: () =>
      getDb()
        .authors.map(({ id, name, slug }) => ({ id, name, slug }))
        .toSorted((a, b) => a.name.localeCompare(b.name))
  },
  {
    method: 'GET',
    path: '/admin/authors/nationalities',
    handle: () =>
      [...new Set(getDb().authors.map(({ nationality }) => normalizeNationality(nationality)))]
        .filter((name) => name !== null)
        .toSorted((a, b) => a.localeCompare(b))
        .map((name) => ({ name, aliases: name === 'American' ? americanAliases : [] }))
  },
  {
    method: 'POST',
    path: '/admin/authors',
    permission,
    handle: ({ body }) => {
      const input = parseBody(authorInputSchema, body);
      assertNameIsFree(input.name);
      const author: AuthorRecord = {
        ...input,
        profileImageUrl: input.profileImageUrl ?? null,
        eraStartYear: input.eraStartYear ?? null,
        eraEndYear: input.eraEndYear ?? null,
        isAlive: input.isAlive ?? null,
        nationality: normalizeNationality(input.nationality),
        id: newId('author'),
        slug: catalogSlug(input.name, 'author', getDb().authors),
        updatedAt: now()
      };
      getDb().authors.push(author);
      return toDetail(author);
    }
  },
  {
    method: 'GET',
    path: '/admin/authors/:id',
    handle: ({ params }) => toDetail(findAuthor(params.id, true))
  },
  {
    method: 'PATCH',
    path: '/admin/authors/:id',
    permission,
    handle: ({ params, body }) => {
      const author = findAuthor(params.id);
      const input = parseBody(authorInputSchema, { ...author, ...(body as object) });
      assertNameIsFree(input.name, author.id);
      return toDetail(
        Object.assign(author, input, {
          nationality: normalizeNationality(input.nationality),
          updatedAt: now()
        })
      );
    }
  },
  {
    method: 'DELETE',
    path: '/admin/authors/:id',
    permission,
    handle: ({ params }) => {
      const author = findAuthor(params.id);
      const db = getDb();
      if (db.books.some(isBy(author.id))) {
        throw new MockHttpError(409, 'AUTHOR_IN_USE', 'Books still list this author');
      }
      db.authors = db.authors.filter((a) => a.id !== author.id);
    }
  }
];
