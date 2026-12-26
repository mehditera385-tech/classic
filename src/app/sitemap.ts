import type { MetadataRoute } from 'next';
import { publicOrigin } from '@/lib/server/public-origin';

export const dynamic = 'force-dynamic';
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = await publicOrigin();
  return origin ? ['/', '/products', '/about', '/contact', '/survey'].map(path => ({url:origin+path})) : [];
}
