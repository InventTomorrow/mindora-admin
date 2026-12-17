import type { ZodType } from 'zod';
import type { Paginated } from '@/lib/api-types';
import type { Permission } from '@/lib/permissions';
import type { AdminUserRecord } from './db';

export class MockHttpError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export type MockContext = {
  params: Record<string, string>;
  query: URLSearchParams;
  body: unknown;
  token: string | undefined;
  user: AdminUserRecord;
};

export type MockRoute = {
  method: string;
  /** `/admin/books/:id` style. Put fixed paths before ones with parameters. */
  path: string;
  permission?: Permission;
  /** Reachable without a session. `ctx.user` is not set. */
  isPublic?: boolean;
  /** Returns the response body. Nothing returned means 204. */
  handle: (ctx: MockContext) => unknown;
};

export const notFound = (what: string) =>
  new MockHttpError(404, 'NOT_FOUND', `This ${what} doesn’t exist any more`);

export function parseBody<T>(schema: ZodType<T>, body: unknown): T {
  const result = schema.safeParse(body);
  if (result.success) return result.data;
  throw new MockHttpError(
    422,
    'VALIDATION_FAILED',
    result.error.issues[0]?.message ?? 'Check the highlighted fields',
    result.error.issues.map(({ path, message }) => ({ path: path.join('.'), message }))
  );
}

export const listParam = (query: URLSearchParams, key: string) =>
  query.get(key)?.split(',').filter(Boolean) ?? [];

export function paginate<T>(items: T[], query: URLSearchParams): Paginated<T> {
  const pageSize = Math.min(Math.max(Number(query.get('pageSize')) || 10, 1), 100);
  const page = Math.max(Number(query.get('page')) || 1, 1);
  return {
    items: items.slice((page - 1) * pageSize, page * pageSize),
    page,
    pageSize,
    total: items.length,
    pages: Math.ceil(items.length / pageSize)
  };
}

/** `sort=title.asc`. Unknown fields fall back to the default order. */
export function sortBy<T>(
  items: T[],
  query: URLSearchParams,
  fields: Record<string, (item: T) => string | number>,
  fallback: string
) {
  const requested = (query.get('sort') ?? fallback).split('.');
  const [field, direction] = Object.hasOwn(fields, requested[0]) ? requested : fallback.split('.');
  const read = fields[field];
  const sign = direction === 'desc' ? -1 : 1;
  const compare = new Intl.Collator('en', { numeric: true }).compare;
  return items.toSorted((a, b) => sign * compare(String(read(a)), String(read(b))));
}
