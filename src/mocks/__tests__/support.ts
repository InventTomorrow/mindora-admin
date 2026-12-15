import type { SessionResponse } from '@/features/auth/api/types';
import type { StaffRole } from '@/lib/permissions';
import { handleMockRequest } from '../router';

/** Signs in as a role and returns a function that calls the mock backend as that person. */
export async function signIn(role: StaffRole) {
  const { body } = await handleMockRequest({
    method: 'POST',
    path: '/admin/auth/mock-login',
    body: { role }
  });
  const { token } = body as SessionResponse;
  return async <T>(method: string, path: string, requestBody?: unknown) => {
    const res = await handleMockRequest({ method, path, body: requestBody, token });
    return { status: res.status, body: res.body as T, code: (res.body as { code?: string })?.code };
  };
}
