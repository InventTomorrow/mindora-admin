/** The backend's error body: `{ code, statusCode, message, details?, requestId? }`. */
export type ApiErrorBody = {
  code: string;
  statusCode: number;
  message: string;
  details?: unknown;
  /** Finds the matching entry in the server's log. */
  requestId?: string;
};

/**
 * Failures this app words itself. Every other 5xx message comes from a fault and may describe the
 * server's insides, so people see the screen's own fallback instead.
 */
export const APP_ERRORS = {
  DELIVERY_UNAVAILABLE: { statusCode: 503, message: 'Email delivery is unavailable.' },
  NETWORK: { statusCode: 0, message: 'Can’t reach the server. Check your connection.' },
  TIMEOUT: {
    statusCode: 504,
    message: 'The server took too long to answer. Try again in a moment.'
  },
  BACKEND_UNAVAILABLE: {
    statusCode: 503,
    message: 'The server isn’t responding. Try again in a moment.'
  },
  BACKEND_BAD_RESPONSE: {
    statusCode: 502,
    message: 'The server sent something we couldn’t read. Try again in a moment.'
  },
  NOT_ON_SERVER: { statusCode: 501, message: 'The server can’t do this yet.' },
  TOO_MANY_RESULTS: {
    statusCode: 501,
    message: 'Too many results to filter this way. Search for something more specific.'
  }
} as const;
export type AppErrorCode = keyof typeof APP_ERRORS;

export const appError = (code: AppErrorCode): ApiErrorBody => ({ code, ...APP_ERRORS[code] });

/** A write may have gone through even though its answer never arrived. */
export const timeoutError = (method = 'GET'): ApiErrorBody =>
  method === 'GET'
    ? appError('TIMEOUT')
    : {
        ...appError('TIMEOUT'),
        message: 'The server took too long to answer. Check whether it was saved, then try again.'
      };

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: unknown;
  readonly requestId: string | undefined;

  constructor(body: ApiErrorBody) {
    super(body.message);
    this.name = 'ApiError';
    this.status = body.statusCode;
    this.code = body.code;
    this.details = body.details;
    this.requestId = body.requestId;
  }
}

/** Turns any failed response body into an ApiError, including bodies that aren't ours. */
export function toApiError(status: number, body: unknown) {
  const known = typeof body === 'object' && body !== null ? (body as Partial<ApiErrorBody>) : {};
  return new ApiError({
    code: typeof known.code === 'string' ? known.code : 'UNKNOWN',
    statusCode: status,
    message:
      typeof known.message === 'string' ? known.message : 'The server couldn’t complete this.',
    details: known.details,
    requestId: typeof known.requestId === 'string' ? known.requestId : undefined
  });
}

export function hasErrorCode(error: unknown, code: string): error is ApiError {
  return error instanceof ApiError && error.code === code;
}

const isAppError = (error: ApiError) => Object.hasOwn(APP_ERRORS, error.code);

/** What to show a person: the reason when there is a readable one, otherwise the fallback. */
export function getErrorMessage(error: unknown, fallback: string) {
  if (!(error instanceof ApiError)) return fallback;
  if (error.status < 500 || isAppError(error)) return error.message;
  return error.requestId ? `${fallback} Reference: ${error.requestId}` : fallback;
}

/** Worth asking again without anyone's help. A refusal, a missing feature or a slow answer isn't. */
export const isTransient = (error: unknown) =>
  error instanceof ApiError &&
  (error.code === 'NETWORK' ||
    (error.status >= 500 && error.status !== 501 && error.code !== 'TIMEOUT'));

/** The fields a refused form has to fix, from `details: [{ path, message }]`. */
export function getFieldErrors(error: unknown): { path: string; message: string }[] {
  if (!(error instanceof ApiError) || !Array.isArray(error.details)) return [];
  return error.details.flatMap((detail: unknown) => {
    if (typeof detail !== 'object' || detail === null) return [];
    const { path, message } = detail as { path?: unknown; message?: unknown };
    const name = Array.isArray(path) ? path.join('.') : path;
    return typeof name === 'string' && name && typeof message === 'string'
      ? [{ path: name, message }]
      : [];
  });
}
