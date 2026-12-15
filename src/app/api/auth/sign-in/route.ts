import { startSession } from '@/features/auth/api/start-session';
import { mockSignInSchema, signInSchema } from '@/features/auth/schemas/auth';
import { getApiMode } from '@/lib/server/backend';

export function POST(request: Request) {
  return getApiMode() === 'mock'
    ? startSession(request, '/admin/auth/mock-login', mockSignInSchema)
    : startSession(request, '/admin/auth/login', signInSchema);
}
