import { headers } from 'next/headers';

// No preview host or private manager URL should be indexed. DNS and TLS are
// configured by the host. SITE_DOMAIN may pin a canonical bare domain.
export async function publicOrigin(): Promise<string | null> {
  const incoming = await headers();
  const domain = (process.env.SITE_DOMAIN || incoming.get('host') || '').toLowerCase().trim().replace(/:443$/, '');
  if (domain.length > 253 || !/^(?:[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?\.)+[a-z][a-z\d-]{1,62}$/.test(domain)) return null;
  if (domain.endsWith('.e2b.app') || domain.endsWith('.localhost')) return null;
  return `https://${domain}`;
}
