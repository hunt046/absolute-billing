import { NextResponse } from 'next/server';
import { AUTH_COOKIE, verifyToken } from '@/lib/auth-edge';

const PUBLIC_PATHS = [
  '/',
  '/welcome',
  '/demo',
  '/login',
  '/api/auth/login',
  '/api/auth/logout',
  '/api/auth/me',
  '/api/health',
  '/api/clubs/public',
  '/api/public/lead'
];

const PUBLIC_SEO_FILES = new Set([
  '/robots.txt',
  '/sitemap.xml',
  '/manifest.webmanifest',
  '/favicon.ico',
  '/apple-touch-icon.png',
  '/logo.jpg'
]);

export async function middleware(req) {
  const { pathname } = req.nextUrl;

  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/images/') ||
    pathname.startsWith('/videos/') ||
    PUBLIC_SEO_FILES.has(pathname) ||
    /^\/google[a-z0-9]+\.html$/i.test(pathname)
  ) {
    return NextResponse.next();
  }

  const token = req.cookies.get(AUTH_COOKIE)?.value;
  const session = await verifyToken(token);

  // Serve cached static/ISR SaaS homepage to unauthenticated visitors & search bots at `/`
  if (pathname === '/') {
    if (!session?.sub) {
      return NextResponse.rewrite(new URL('/welcome', req.url));
    }
    return NextResponse.next();
  }

  if (pathname === '/login') {
    if (session?.sub) {
      return NextResponse.redirect(new URL(session.isSuperAdmin ? '/superadmin' : '/', req.url));
    }
    return NextResponse.next();
  }

  if (PUBLIC_PATHS.includes(pathname)) {
    return NextResponse.next();
  }

  if (pathname.startsWith('/api/')) {
    if (!session?.sub) {
      return NextResponse.json({ error: 'UNAUTHORIZED', message: 'Authentication required.' }, { status: 401 });
    }
    if (pathname.startsWith('/api/superadmin') && !session.isSuperAdmin) {
      return NextResponse.json({ error: 'FORBIDDEN', message: 'Platform Super Admin access required.' }, { status: 403 });
    }
    if (pathname.startsWith('/api/users') && session.role !== 'admin') {
      return NextResponse.json({ error: 'FORBIDDEN', message: 'Admin access required.' }, { status: 403 });
    }
    return NextResponse.next();
  }

  if (!session?.sub) {
    const loginUrl = new URL('/login', req.url);
    return NextResponse.redirect(loginUrl);
  }

  if (pathname.startsWith('/superadmin') && !session.isSuperAdmin) {
    return NextResponse.redirect(new URL('/', req.url));
  }

  if (pathname.startsWith('/admin') && session.role !== 'admin') {
    return NextResponse.redirect(new URL('/', req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|images/|videos/|robots\\.txt|sitemap\\.xml|manifest\\.webmanifest|favicon\\.ico|apple-touch-icon\\.png|logo\\.jpg|google[a-z0-9]+\\.html).*)'
  ]
};
