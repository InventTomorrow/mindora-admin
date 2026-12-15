import 'server-only';
import { toApiError, type ApiErrorBody } from '@/lib/api-error';
import { getSessionToken } from '@/lib/server/session';

/**
 * The only way this app reaches data. `mock` answers from src/mocks, `live` calls BACKEND_URL.
 * Development defaults to mock because the studio API does not exist yet; a production
 * deployment never serves mock data.
 */
export type ApiMode = 'mock' | 'live';

const TIMEOUT_MS = 10_000;

export function getApiMode(): ApiMode {
  const configured = process.env.ADMIN_API_MODE;
  const isProduction = process.env.NODE_ENV === 'production';

  if (configured && configured !== 'mock' && configured !== 'live') {
    throw new Error('ADMIN_API_MODE must be "mock" or "live"');
  }
  if (configured === 'mock' && isProduction) {
    throw new Error('ADMIN_API_MODE=mock is not allowed in production');
  }
  return (configured as ApiMode | undefined) ?? (isProduction ? 'live' : 'mock');
}

function getBackendUrl() {
  const url = process.env.BACKEND_URL;
  if (!url) throw new Error('BACKEND_URL is required when ADMIN_API_MODE is live');

  const { protocol, hostname } = new URL(url);
  const isLocal = hostname === 'localhost' || hostname === '127.0.0.1';
  if (protocol !== 'https:' && !isLocal) throw new Error('BACKEND_URL must use https');
  return url.replace(/\/$/, '');
}

export type BackendRequest = {
  method?: string;
  /** Starts with `/admin/`, query string included. */
  path: string;
  body?: unknown;
  token?: string;
  idempotencyKey?: string;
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

  try {
    const res = await fetch(`${getBackendUrl()}${path}`, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
        ...(idempotencyKey && { 'Idempotency-Key': idempotencyKey })
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(TIMEOUT_MS)
    });
    const isEmpty = res.status === 204;
    return { status: res.status, body: isEmpty ? undefined : await res.json() };
  } catch (error) {
    console.error('Backend request failed', {
      method,
      path: path.split('?')[0],
      reason: error instanceof Error ? error.name : 'unknown'
    });
    return { status: unavailable.statusCode, body: unavailable };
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
