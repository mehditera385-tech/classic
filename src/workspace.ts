import type { NextRequest } from 'next/server';

// Never request an installation receipt in the shared review environment.
export const installedPackage = false;

// This module and the entire delivery page are omitted from both distributions.
// No decision here affects the session checks in the real administration area.
export function workspaceTarget(request: NextRequest): string | null {
  const {headers, nextUrl, method} = request;
  if (nextUrl.pathname !== '/' || !['GET','HEAD'].includes(method) || headers.has('rsc')) return null;
  const choice = nextUrl.searchParams.get('preview');
  if (choice === 'store') return null;
  if (choice === 'admin' || choice === 'customer') return `/previews/${choice}.html`;
  if (choice === 'delivery') return '/delivery';
  if (choice === 'source') return '/delivery/source';
  const override = process.env.CLASSIC_PREVIEW_LANDING;
  if (override === 'store') return null;
  const host = (headers.get('x-forwarded-host') || headers.get('host') || nextUrl.host).split(',')[0].trim();
  const embedded = headers.get('sec-fetch-dest') === 'iframe';
  const local = /^(?:localhost|127\.0\.0\.1|\[::1\]|[a-z0-9-]+\.e2b\.app)(?::\d+)?$/i.test(host);
  if (!local && !embedded && override !== 'delivery' && override !== 'source') return null;
  if (override === 'admin') return '/previews/admin.html';
  if(override==='source') return '/delivery/source';
  return override === 'delivery' ? '/delivery' : '/delivery/source/archive';
}
