import 'server-only';
import { NextResponse } from 'next/server';
import { ApiError } from '@/lib/api-error';

/** A route handler's failure: the backend's own answer, or a plain 500 that gives nothing away. */
export function toErrorResponse(error: unknown, label: string) {
  if (error instanceof ApiError) {
    const { status, code, message, requestId } = error;
    return NextResponse.json({ code, statusCode: status, message, requestId }, { status });
  }
  console.error(label, error);
  return NextResponse.json(
    { code: 'INTERNAL_ERROR', statusCode: 500, message: 'Something went wrong' },
    { status: 500 }
  );
}
