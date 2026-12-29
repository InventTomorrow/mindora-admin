import 'server-only';
import { NextResponse } from 'next/server';
import type { ZodType } from 'zod';
import { requestBackend } from '@/lib/server/backend';
import { setSessionCookie } from '@/lib/server/session';
import type { SessionResponse } from './types';

/** Sends credentials to the backend and keeps the returned token in the HttpOnly cookie. */
export async function startSession(request: Request, path: string, schema: ZodType) {
  const input = schema.safeParse(await request.json().catch(() => null));
  if (!input.success) {
    const message = input.error.issues[0]?.message ?? 'Check the highlighted fields';
    return NextResponse.json(
      { code: 'VALIDATION_FAILED', statusCode: 422, message },
      { status: 422 }
    );
  }

  const { status, body } = await requestBackend({ method: 'POST', path, body: input.data });
  if (status >= 400) return NextResponse.json(body, { status });
  const headers = { 'Cache-Control': 'no-store' };
  if (body && typeof body === 'object' && 'mfa' in body)
    return NextResponse.json(body, { headers });

  const { token, expiresAt, user, recoveryCodes } = body as SessionResponse;
  await setSessionCookie(token, expiresAt);
  return NextResponse.json(recoveryCodes ? { recoveryCodes } : user, { headers });
}
