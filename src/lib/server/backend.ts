import 'server-only';
import { setTimeout as delay } from 'node:timers/promises';
import { toApiError, type ApiErrorBody } from '@/lib/api-error';
import { getSessionToken } from '@/lib/server/session';

/**
 * The only way this app reaches data. `mock` answers from src/mocks, `live` calls BACKEND_URL.
 * Local development uses the same API as production by default. A production
 * deployment never serves mock data.
 */
export type ApiMode = 'mock' | 'live';

const TIMEOUT_MS = 10_000;
const READ_RETRY_MS = [200, 600];
const RETRYABLE_CODES = new Set([
  'ECONNREFUSED',
  'ECONNRESET',
  'EPIPE',
  'EAI_AGAIN',
  'UND_ERR_SOCKET'
]);
const RETRYABLE_STATUS = new Set([502, 503, 504]);

export function getApiMode(): ApiMode {
  const configured = process.env.ADMIN_API_MODE;
  const isProduction = process.env.NODE_ENV === 'production';

  if (configured && configured !== 'mock' && configured !== 'live') {
    throw new Error('ADMIN_API_MODE must be "mock" or "live"');
  }
  if (configured === 'mock' && isProduction) {
    throw new Error('ADMIN_API_MODE=mock is not allowed in production');
  }
  return configured === 'mock' ? 'mock' : 'live';
}

export function getBackendUrl() {
  const url =
    process.env.BACKEND_URL ||
    (process.env.NODE_ENV !== 'production' ? 'http://127.0.0.1:3000' : '');
  if (!url) throw new Error('BACKEND_URL is required when ADMIN_API_MODE is live');

  const { protocol, hostname, username, password, search, hash } = new URL(url);
  const isLocal = ['localhost', '127.0.0.1', '[::1]'].includes(hostname);
  if (
    username ||
    password ||
    search ||
    hash ||
    (protocol !== 'https:' && (protocol !== 'http:' || !isLocal))
  ) {
    throw new Error('BACKEND_URL must be an HTTPS API origin without credentials');
  }
  const root = url.replace(/\/+$/, '');
  return root.endsWith('/api/v1') ? root : root + '/api/v1';
}

export type BackendRequest = {
  method?: string;
  /** Starts with `/admin/`, query string included. */
  path: string;
  body?: unknown;
  token?: string;
  idempotencyKey?: string;
  signal?: AbortSignal;
};

export type BackendResponse = { status: number; body: unknown };

const unavailable: ApiErrorBody = {
  code: 'BACKEND_UNAVAILABLE',
  statusCode: 503,
  message: 'The server isn’t responding. Try again in a moment.'
};

export async function requestBackend(request: BackendRequest): Promise<BackendResponse> {
  const { method = 'GET', path, body, token, idempotencyKey } = request;

  if (getApiMode() === 'mock') {
    const { handleMockRequest } = await import('@/mocks/router');
    await new Promise((done) => setTimeout(done, Number(process.env.MOCK_LATENCY_MS ?? 200)));
    return handleMockRequest({ method, path, body, token });
  }

  const timeout = AbortSignal.timeout(TIMEOUT_MS);
  const signal = request.signal ? AbortSignal.any([request.signal, timeout]) : timeout;
  const retries = method === 'GET' ? READ_RETRY_MS : [];
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(`${getBackendUrl()}${path}`, {
        method,
        headers: {
          Accept: 'application/vnd.mindora.studio+json',
          ...(body !== undefined && { 'Content-Type': 'application/json' }),
          ...(token && { Authorization: `Bearer ${token}` }),
          ...(idempotencyKey && { 'Idempotency-Key': idempotencyKey })
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        cache: 'no-store',
        redirect: 'error',
        signal
      });
      if (RETRYABLE_STATUS.has(res.status) && retries[attempt] !== undefined && !signal.aborted) {
        await res.body?.cancel();
        await delay(retries[attempt]);
        continue;
      }
      if (res.status === 204) return { status: res.status, body: undefined };
      const payload = await res.json().catch((error: unknown) => {
        if (RETRYABLE_STATUS.has(res.status) && error instanceof SyntaxError) return unavailable;
        throw error;
      });
      return { status: res.status, body: payload };
    } catch (error) {
      if (request.signal?.aborted) return { status: 499, body: null };
      const cause =
        error instanceof Error ? (error.cause as { code?: unknown } | undefined) : undefined;
      const retryable = typeof cause?.code === 'string' && RETRYABLE_CODES.has(cause.code);
      if (retryable && retries[attempt] !== undefined && !signal.aborted) {
        await delay(retries[attempt]);
        continue;
      }
      console.error('Backend request failed', {
        method,
        path: path.startsWith('/admin/invites/') ? '/admin/invites' : path.split('?')[0],
        reason: retryable
          ? cause.code
          : timeout.aborted
            ? 'TIMEOUT'
            : error instanceof Error
              ? error.name
              : 'unknown'
      });
      return { status: unavailable.statusCode, body: unavailable };
    }
  }
}

/** For server components and prefetches: sends the signed-in person's session, throws ApiError. */
export async function backendFetch<T>(
  path: string,
  init: Omit<BackendRequest, 'path' | 'token'> = {}
): Promise<T> {
  const { status, body } = await requestBackend({ ...init, path, token: await getSessionToken() });
  if (status >= 400) throw toApiError(status, body);
  return body as T;
}
