import { NextResponse } from 'next/server';
import { MAX_FILE_BYTES } from '@/features/imports/schemas/import';
import { getApiMode } from '@/lib/server/backend';
import { getSessionToken } from '@/lib/server/session';

/**
 * Stands in for the signed storage address a real upload goes to. Book sources are discarded after validation.
 * Mock covers and illustrations are kept in memory for previews. Outside mock mode it doesn't exist.
 */
export async function PUT(request: Request, ctx: RouteContext<'/api/mock-uploads/[id]'>) {
  if (getApiMode() !== 'mock') return new NextResponse(null, { status: 404 });
  const token = await getSessionToken();
  if (!token) return new NextResponse(null, { status: 401 });

  const { id } = await ctx.params;
  const { getDb } = await import('@/mocks/db');
  const image = getDb().images.get(id);
  if (image) {
    if (getDb().sessions.get(token)?.userId !== image.owner || image.bytes)
      return new NextResponse(null, { status: 403 });
    if (Number(request.headers.get('content-length')) !== image.size)
      return new NextResponse(null, { status: 409 });
    const { default: sharp } = await import('sharp');
    try {
      const input = Buffer.from(await request.arrayBuffer());
      const decoder = sharp(input, { limitInputPixels: 25_000_000 });
      if (!['jpeg', 'png', 'webp'].includes((await decoder.metadata()).format))
        return new NextResponse(null, { status: 415 });
      image.bytes = new Uint8Array(await decoder.rotate().webp().toBuffer());
      return new NextResponse(null, { status: 204 });
    } catch {
      return new NextResponse(null, { status: 422 });
    }
  }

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

  return new NextResponse(null, { status: receiveFile(id, { size, head }) ? 204 : 404 });
}

export async function GET(_request: Request, ctx: RouteContext<'/api/mock-uploads/[id]'>) {
  if (getApiMode() !== 'mock' || !(await getSessionToken()))
    return new NextResponse(null, { status: 404 });
  const { getDb } = await import('@/mocks/db');
  const image = getDb().images.get((await ctx.params).id);
  if (!image?.bytes) return new NextResponse(null, { status: 404 });
  return new NextResponse(image.bytes, { headers: { 'Content-Type': 'image/webp' } });
}
