import { requestBackend } from '@/lib/server/backend';
import { clearSessionCookie, getSessionToken } from '@/lib/server/session';

export async function POST() {
  const token = await getSessionToken();
  if (token) await requestBackend({ method: 'POST', path: '/admin/auth/logout', token });
  // Clear it even if the backend couldn't be reached: this browser is signed out either way
  await clearSessionCookie();
  return new Response(null, { status: 204 });
}
