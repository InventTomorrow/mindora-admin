// Browser-side fetch for this app's own route handlers. Requests are same-origin, so the
// HttpOnly session cookie goes along and no token is ever readable here.
import { ApiError, appError, timeoutError, toApiError } from '@/lib/api-error';

/** Longer than the server-side limit, so a slow backend is reported by its own error. */
const TIMEOUT_MS = 20_000;

async function send(endpoint: string, { signal, ...options }: RequestInit = {}) {
  const timeout = AbortSignal.timeout(TIMEOUT_MS);
  let res: Response;
  try {
    res = await fetch(`/api${endpoint}`, {
      ...options,
      headers: {
        ...(options.body != null && { 'Content-Type': 'application/json' }),
        ...options.headers
      },
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout
    });
  } catch (error) {
    // The caller no longer wants it, for example because a newer search replaced it
    if (signal?.aborted) throw error;
    throw new ApiError(timeout.aborted ? timeoutError(options.method) : appError('NETWORK'));
  }
  if (res.ok) return res;

  if (res.status === 401 && !endpoint.startsWith('/auth/')) {
    const next = `${window.location.pathname}${window.location.search}`;
    window.location.assign(`/auth/sign-in?next=${encodeURIComponent(next)}`);
  }
  throw toApiError(res.status, await res.json().catch(() => undefined));
}

export async function apiClient<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const res = await send(endpoint, options);
  if (res.status === 204) return undefined as T;
  try {
    return (await res.json()) as T;
  } catch (error) {
    if (options?.signal?.aborted) throw error;
    throw new ApiError(appError('BACKEND_BAD_RESPONSE'));
  }
}

/** Saves a file from this app's API. Goes through fetch so a failure can be explained on the page. */
export async function downloadFile(endpoint: string, filename: string) {
  const url = URL.createObjectURL(await (await send(endpoint)).blob());
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  // Some browsers read the file only after the click has finished
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Builds a query string from filters, skipping empty values. */
export function toSearchParams(filters: Record<string, string | number | undefined>) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== '') params.set(key, String(value));
  }
  return params.toString();
}
