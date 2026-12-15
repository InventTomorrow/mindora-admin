import { NextResponse } from 'next/server';
import { MAX_FILE_BYTES } from '@/features/imports/schemas/import';
import { getApiMode } from '@/lib/server/backend';
import { getSessionToken } from '@/lib/server/session';

/**
 * Stands in for the signed storage address a real upload goes to. It counts the bytes, looks at
 * the first ones and throws the file away. Outside mock mode it doesn't exist.
 */
export async function PUT(request: Request, ctx: RouteContext<'/api/mock-uploads/[id]'>) {
  if (getApiMode() !== 'mock') return new NextResponse(null, { status: 404 });
  if (!(await getSessionToken())) return new NextResponse(null, { status: 401 });

  let size = 0;
  let head = new Uint8Array();
  const reader = request.body?.getReader();
  while (reader) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > MAX_FILE_BYTES) {
      await reader.cancel();
      return new NextResponse(null, { status: 413 });
    }
    if (head.length < 1024) head = new Uint8Array([...head, ...value.slice(0, 1024)]);
  }

  const { receiveFile } = await import('@/mocks/imports');
  const { id } = await ctx.params;
  return new NextResponse(null, { status: receiveFile(id, { size, head }) ? 204 : 404 });
}
