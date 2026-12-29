import { beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from '@/app/api/auth/email-action/route';
import { requestBackend } from '@/lib/server/backend';
import { resetPasswordSchema } from '../../schemas/auth';

vi.mock('@/lib/server/backend', () => ({
  getApiMode: () => 'live',
  requestBackend: vi.fn()
}));

const token = 'example-email-action-token';
const email = 'editor@example.com';
const password = 'new-staff-password';

function post(data: unknown) {
  return POST(
    new Request('https://admin.example.com/api/auth/email-action', {
      method: 'POST',
      body: JSON.stringify(data)
    })
  );
}

describe('staff email actions', () => {
  beforeEach(() => {
    vi.mocked(requestBackend).mockReset().mockResolvedValue({ status: 204, body: undefined });
  });

  it.each([
    ['forgot-password', { email }],
    ['forgot-password', { email, inviteToken: token }],
    ['reset-password', { token, password }],
    ['reset-password', { token, password, inviteToken: 'another-invitation-token' }]
  ] as const)('forwards only the fields needed for %s', async (action, body) => {
    const response = await post({ action, ...body, confirmation: password, role: 'SUPER_ADMIN' });
    expect(response.status).toBe(204);
    expect(requestBackend).toHaveBeenCalledWith({
      method: 'POST',
      path: '/admin/auth/' + action,
      body
    });
  });

  it('rejects unrelated operations and invalid input before calling the API', async () => {
    for (const data of [
      { action: 'login', email, password },
      { action: 'forgot-password', email: 'invalid' },
      { action: 'reset-password', token: 'short', password },
      { action: 'reset-password', token, password: 'too short' }
    ]) {
      expect((await post(data)).status).toBe(422);
    }
    expect(requestBackend).not.toHaveBeenCalled();
  });

  it('keeps link errors available to the retry screen', async () => {
    const body = { code: 'LINK_INVALID', message: 'Link expired', statusCode: 400 };
    vi.mocked(requestBackend).mockResolvedValue({ status: 400, body });
    const response = await post({ action: 'reset-password', token, password });
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual(body);
  });

  it('requires matching new passwords', () => {
    expect(resetPasswordSchema.safeParse({ password, confirmation: 'different' }).success).toBe(
      false
    );
    expect(resetPasswordSchema.safeParse({ password, confirmation: password }).success).toBe(true);
  });
});
