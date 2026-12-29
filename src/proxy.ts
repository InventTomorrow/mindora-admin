import { SESSION_COOKIE } from '@/lib/session-cookie';
import { NextResponse, type NextRequest } from 'next/server';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/** Browsers always send Origin on writes, so a missing or foreign one is not our own page. */
function isSameOrigin(request: NextRequest) {
  const origin = request.headers.get('origin');
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  if (!origin || !host || !URL.canParse(origin)) return false;
  return new URL(origin).host === host;
}

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (pathname.startsWith('/api/')) {
    if (SAFE_METHODS.has(request.method) || isSameOrigin(request)) return NextResponse.next();
    return NextResponse.json(
      {
        code: 'ORIGIN_NOT_ALLOWED',
        statusCode: 403,
        message: 'This request isn’t allowed'
      },
      { status: 403 }
    );
  }

  // Only a fast redirect: the dashboard layout and the backend check that the session is valid
  if (!request.cookies.has(SESSION_COOKIE)) {
    const signIn = new URL('/auth/sign-in', request.url);
    signIn.searchParams.set('next', `${pathname}${search}`);
    return NextResponse.redirect(signIn);
  }

  return NextResponse.next();
}

// Next.js keeps only the first 10 MB of a request that passes through here, so uploads go around it.
// Live file uploads check Origin in the route handler before streaming.
export const config = {
  matcher: ['/dashboard/:path*', '/api/((?!mock-uploads/|admin/imports/[^/]+/file$).*)']
};
