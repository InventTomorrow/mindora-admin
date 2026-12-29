import { can } from '@/lib/permissions';
import { runBilling } from './billing';
import { getDb } from './db';
import { accountRoutes } from './handlers/account';
import { authRoutes } from './handlers/auth';
import { authorRoutes } from './handlers/authors';
import { billingRoutes } from './handlers/billing';
import { bookRoutes } from './handlers/books';
import { categoryRoutes } from './handlers/categories';
import { contentRoutes } from './handlers/content';
import { dashboardRoutes } from './handlers/dashboard';
import { importRoutes } from './handlers/imports';
import { imageRoutes } from './handlers/images';
import { optionRoutes } from './handlers/options';
import { notificationRoutes } from './handlers/notifications';
import { reviewRoutes } from './handlers/reviews';
import { settingsRoutes } from './handlers/settings';
import { teamRoutes } from './handlers/team';
import { userRoutes } from './handlers/users';
import { MockHttpError, type MockContext, type MockRoute } from './http';
import { runImports } from './imports';

/**
 * Stands in for the studio API until the server exists. Same paths, shapes and error codes,
 * held in memory. Used only in mock mode, from lib/server/backend.ts and the stand-in for file
 * storage at /api/mock-uploads.
 */
const routes: MockRoute[] = [
  ...authRoutes,
  ...dashboardRoutes,
  ...teamRoutes,
  ...categoryRoutes,
  ...authorRoutes,
  ...bookRoutes,
  ...optionRoutes,
  ...contentRoutes,
  ...importRoutes,
  ...imageRoutes,
  ...reviewRoutes,
  ...userRoutes,
  ...billingRoutes,
  ...settingsRoutes,
  ...notificationRoutes,
  ...accountRoutes
];

function matchPath(pattern: string, pathname: string) {
  const expected = pattern.split('/');
  const actual = pathname.split('/');
  if (expected.length !== actual.length) return null;

  const params: Record<string, string> = {};
  for (const [i, part] of expected.entries()) {
    if (part.startsWith(':')) params[part.slice(1)] = decodeURIComponent(actual[i]);
    else if (part !== actual[i]) return null;
  }
  return params;
}

function authenticate(token: string | undefined) {
  const db = getDb();
  const session = token ? db.sessions.get(token) : undefined;
  const user = db.adminUsers.find((person) => person.id === session?.userId);
  const isExpired = session && Date.parse(session.expiresAt) < Date.now();
  if (!user || isExpired || user.status !== 'ACTIVE') {
    throw new MockHttpError(401, 'SESSION_INVALID', 'Your session has ended. Sign in again');
  }
  user.lastActiveAt = new Date().toISOString();
  return user;
}

function pathnameWritesImport(method: string, path: string) {
  return (
    (method === 'POST' || method === 'PUT') &&
    (path === '/admin/imports' || path.startsWith('/admin/imports/'))
  );
}

export type MockRequest = { method: string; path: string; body?: unknown; token?: string };

export async function handleMockRequest({ method, path, body, token }: MockRequest) {
  const url = new URL(path, 'http://mock');

  try {
    for (const route of routes) {
      const params = route.method === method ? matchPath(route.path, url.pathname) : null;
      if (!params) continue;

      const ctx = { params, query: url.searchParams, body, token } as MockContext;
      if (!route.isPublic) {
        ctx.user = authenticate(token);
        if (route.permission && !can(ctx.user.role, route.permission)) {
          throw new MockHttpError(403, 'PERMISSION_DENIED', 'Your role can’t do this');
        }
      }
      if (
        process.env.NEXT_PUBLIC_BOOK_UPLOADS_ENABLED !== 'true' &&
        pathnameWritesImport(method, url.pathname)
      ) {
        throw new MockHttpError(
          403,
          'BOOK_UPLOADS_PAUSED',
          'Book file uploads are paused. Add the book manually.'
        );
      }
      // Stand in for the server's daily billing job and its upload queue
      runBilling();
      runImports();
      const result = route.handle(ctx);
      if (result === undefined) return { status: 204, body: undefined };
      // A copy, so callers can't change the store by holding on to a response
      return { status: method === 'POST' ? 201 : 200, body: structuredClone(result) };
    }
    throw new MockHttpError(404, 'NOT_FOUND', 'This address doesn’t exist');
  } catch (error) {
    if (!(error instanceof MockHttpError)) throw error;
    const { status, code, message, details } = error;
    return { status, body: { code, statusCode: status, message, details } };
  }
}
