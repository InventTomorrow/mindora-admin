import { getBackendUrl } from '@/lib/server/backend';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ filename: string }> }
) {
  const { filename } = await params;
  if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\.webp$/i.test(filename)) {
    return new Response(null, { status: 404 });
  }

  try {
    const upstream = await fetch(`${getBackendUrl()}/images/${filename}`, {
      redirect: 'manual',
      cache: 'no-store',
      signal: AbortSignal.timeout(5000)
    });
    const location = upstream.headers.get('location');
    await upstream.body?.cancel();
    if (upstream.status === 302 && location?.startsWith('https://')) {
      return new Response(null, {
        status: 302,
        headers: { Location: location, 'Cache-Control': 'no-store' }
      });
    }
    return new Response(null, { status: upstream.status === 404 ? 404 : 502 });
  } catch {
    return new Response(null, { status: 503 });
  }
}
