import type { MetadataRoute } from 'next';
import { publicOrigin } from '@/lib/server/public-origin';

export const dynamic = 'force-dynamic';
export default async function robots(): Promise<MetadataRoute.Robots> {
  const origin = await publicOrigin();
  if (!origin) return {rules:{userAgent:'*', disallow:'/'}};
  return {
    rules:{userAgent:'*', allow:'/',disallow:['/api/', '/account', '/support']},
    sitemap:`${origin}/sitemap.xml`,
  };
}
