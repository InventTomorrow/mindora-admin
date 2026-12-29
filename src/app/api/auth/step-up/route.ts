import { NextResponse } from 'next/server';
import * as z from 'zod';
import { getSessionToken } from '@/lib/server/session';
import { requestBackend } from '@/lib/server/backend';

export async function POST(request: Request) {
  const token = await getSessionToken();
  if (!token)
    return NextResponse.json(
      { code: 'SESSION_MISSING', message: 'Sign in to continue' },
      { status: 401 }
    );
  const input = z
    .object({ code: z.string().trim().min(6).max(64) })
    .safeParse(await request.json().catch(() => null));
  if (!input.success)
    return NextResponse.json(
      { code: 'VALIDATION_FAILED', message: 'Enter your code' },
      { status: 422 }
    );
  const { status, body } = await requestBackend({
    method: 'POST',
    path: '/admin/auth/step-up',
    token,
    body: input.data
  });
  const headers = { 'Cache-Control': 'no-store' };
  return status === 204
    ? new NextResponse(null, { status, headers })
    : NextResponse.json(body, { status, headers });
}
