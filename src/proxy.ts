import { NextResponse, type NextRequest } from 'next/server';
import { randomBytes } from 'node:crypto';
import { workspaceTarget } from './workspace';

export function proxy(request: NextRequest) {
  const preview = workspaceTarget(request);
  const privacy = {
    'Cache-Control': 'private, no-store',
    'X-Robots-Tag': 'noindex, nofollow, noarchive',
    'Referrer-Policy': 'no-referrer',
  };
  if (preview?.endsWith('.html')) {
    // Each self-contained sample supplies its own hash-based script policy.
    return NextResponse.rewrite(new URL(preview, request.url), {headers: privacy});
  }
  const nonce = randomBytes(20).toString('base64');
  const protectedPage = request.nextUrl.pathname.startsWith('/daftar-kd');
  const policy = [
    "default-src 'self'", "object-src 'none'", "base-uri 'none'", "form-action 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : ''}`,
    "script-src-attr 'none'", "style-src 'self' 'unsafe-inline'", "img-src 'self' blob: data:",
    "font-src 'self'", "connect-src 'self'", "frame-src 'none'",
    ...(protectedPage ? ["frame-ancestors 'self'"] : []),
  ].join('; ');
  const headers = new Headers(request.headers);
  headers.set('x-nonce', nonce);
  headers.set('Content-Security-Policy', policy);
  const response = preview
    ? NextResponse.rewrite(new URL(preview,request.url), {request:{headers}, headers:privacy})
    : NextResponse.next({request:{headers}, headers:request.nextUrl.pathname.startsWith('/delivery/source') ? privacy : undefined});
  response.headers.set('Content-Security-Policy',policy);
  return response;
}
export const config = {
  matcher: ['/', '/about', '/contact', '/products', '/survey', '/support', '/login', '/register', '/account', '/daftar-kd/:path*', '/delivery', '/delivery/source/:path*'],
};
