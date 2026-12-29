import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
vi.mock('@/lib/server/session', () => ({ getSessionToken: async () => null }));

import { requestBackend } from './backend';

function live() {
  vi.stubEnv('ADMIN_API_MODE', 'live');
  vi.stubEnv('BACKEND_URL', 'http://127.0.0.1:3000');
  const warning = vi.spyOn(console, 'error').mockImplementation(() => {});
  const fetch = vi.fn();
  vi.stubGlobal('fetch', fetch);
  return { fetch, warning };
}

describe('the live API connection', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('recovers from a short API restart without invalidating the session', async () => {
    const { fetch } = live();
    fetch
      .mockRejectedValueOnce(new TypeError('fetch failed', { cause: { code: 'ECONNREFUSED' } }))
      .mockResolvedValueOnce(Response.json({ id: 'staff' }));
    await expect(requestBackend({ path: '/admin/auth/me', token: 'fixture' })).resolves.toEqual({
      status: 200,
      body: { id: 'staff' }
    });
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('reports a connection failure and never resends a write', async () => {
    const { fetch, warning } = live();
    fetch.mockRejectedValueOnce(new TypeError('fetch failed', { cause: { code: 'ECONNREFUSED' } }));
    const result = await requestBackend({ method: 'POST', path: '/admin/invoices' });
    expect(result).toMatchObject({ status: 503, body: { code: 'BACKEND_UNAVAILABLE' } });
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(warning).toHaveBeenCalledWith(
      'Backend request failed',
      expect.objectContaining({ reason: 'ECONNREFUSED' })
    );
  });
});
