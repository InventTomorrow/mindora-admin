import { NextResponse, type NextRequest } from 'next/server';
import { requestBackend } from '@/lib/server/backend';
import { getSessionToken } from '@/lib/server/session';

/**
 * The browser's only way to the studio API. It adds the session from the HttpOnly cookie and
 * forwards the request; every permission check happens in the backend.
 */
const MAX_BODY_BYTES = 1_000_000;
// These return session tokens, so they are reachable only through /api/auth/*
const PRIVATE_SEGMENTS = new Set(['auth', 'invites']);

const fail = (statusCode: number, code: string, message: string) =>
  NextResponse.json({ code, statusCode, message }, { status: statusCode });

async function forward(request: NextRequest, ctx: RouteContext<'/api/admin/[...path]'>) {
  const { path } = await ctx.params;
  if (PRIVATE_SEGMENTS.has(path[0]) || path.some((part) => part === '.' || part === '..')) {
    return fail(404, 'NOT_FOUND', 'Not found');
  }

  const token = await getSessionToken();
  if (!token) return fail(401, 'SESSION_MISSING', 'Sign in to continue');

  let body: unknown;
  if (request.method !== 'GET') {
    const text = await request.text();
    if (text.length > MAX_BODY_BYTES) {
      return fail(413, 'PAYLOAD_TOO_LARGE', 'This request is too large');
    }
    try {
      body = text ? JSON.parse(text) : undefined;
    } catch {
      return fail(400, 'BAD_REQUEST', 'The request body isn’t valid JSON');
    }
  }

  const result = await requestBackend({
    method: request.method,
    path: `/admin/${path.map(encodeURIComponent).join('/')}${request.nextUrl.search}`,
    body,
    token,
    idempotencyKey: request.headers.get('idempotency-key') ?? undefined
  });

  return result.status === 204
    ? new NextResponse(null, { status: 204 })
    : NextResponse.json(result.body, { status: result.status });
}

export { forward as DELETE, forward as GET, forward as PATCH, forward as POST, forward as PUT };
