export const RESERVED_PUBLIC_SLUGS = [
  'admin',
  'hub',
  'dashboard',
  'planos',
  'colecoes',
  'galerias',
  'lixeira',
  'inicio',
  'editor',
  'login',
  'cadastro',
  'configuracoes',
  'api',
  'site',
  'sites',
  'bio',
  'bios',
  'link-bio',
  'link',
  'ai-studio',
  'estudio-ia',
  'folder',
  'gallery',
  'uploads',
  'assets',
  'static',
];

export const RESERVED_SUBDOMAINS = [
  'www',
  'app',
  'crm',
  'cdn',
  'plus',
  'api',
  'admin',
  'hub',
  'mail',
  'site',
  'select',
  'cobalt',
  'status',
  'docs',
  'blog',
  'help',
  'support',
  'ftp',
  'ns1',
  'ns2',
  'autodiscover',
];

export function normalizeDomainHost(raw: string): string {
  return String(raw || '')
    .toLowerCase()
    .trim()
    .replace(/^https?:\/\//, '')
    .replace(/\/.*$/, '')
    .replace(/[?#].*$/, '')
    .replace(/:\d+$/, '')
    .replace(/^www\./, '');
}

export function isReservedPlatformDomain(raw: string): boolean {
  const host = normalizeDomainHost(raw);
  if (!host) return true;
  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '0.0.0.0' ||
    /^\d+\.\d+\.\d+\.\d+$/.test(host) ||
    host === 'framepro.click' ||
    host.endsWith('.framepro.click') ||
    host === 'framepro.com' ||
    host.endsWith('.framepro.com') ||
    host.endsWith('.run.app') ||
    host.endsWith('.google.com') ||
    host.endsWith('.googleusercontent.com') ||
    host.endsWith('.easypanel.host') ||
    host.includes('easypanel') ||
    host.endsWith('.railway.app') ||
    host.endsWith('.render.com') ||
    host.endsWith('.vercel.app') ||
    host.endsWith('.netlify.app') ||
    host.endsWith('.fly.dev') ||
    host.endsWith('.pages.dev')
  ) {
    return true;
  }
  return false;
}

export function getSafeCustomDomain(raw?: string | null): string {
  const host = normalizeDomainHost(String(raw || ''));
  if (!host || !host.includes('.') || isReservedPlatformDomain(host)) return '';
  return host;
}
