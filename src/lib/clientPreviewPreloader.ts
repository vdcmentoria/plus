import { extractDriveFileIdFromUrl } from './googleDrive';

export interface PreviewLookupIndex {
  byUrl: Map<string, any>;
  byDriveId: Map<string, any>;
}

const lookupCache = new WeakMap<object, { metaRef: any; index: PreviewLookupIndex }>();

/**
 * Builds an O(1) lookup index from a collection's mediaMetadata (cached per collection+metadata reference)
 * so 750+ photo galleries resolve 1600px preview IDs instantaneously with zero O(N^2) loops.
 */
export function getCollectionPreviewIndex(collection?: any): PreviewLookupIndex | null {
  if (!collection || typeof collection !== 'object') return null;
  const metaArr = collection.mediaMetadata;
  if (!Array.isArray(metaArr) || metaArr.length === 0) return null;

  const cached = lookupCache.get(collection);
  if (cached && cached.metaRef === metaArr) {
    return cached.index;
  }

  const byUrl = new Map<string, any>();
  const byDriveId = new Map<string, any>();

  for (let i = 0; i < metaArr.length; i++) {
    const m = metaArr[i];
    if (!m || typeof m !== 'object') continue;
    if (typeof m.url === 'string' && m.url) {
      byUrl.set(m.url, m);
      const urlDriveId = extractDriveFileIdFromUrl(m.url);
      if (urlDriveId && !byDriveId.has(urlDriveId)) {
        byDriveId.set(urlDriveId, m);
      }
    }
    if (typeof m.driveFileId === 'string' && m.driveFileId) {
      byDriveId.set(m.driveFileId, m);
    }
  }

  const index: PreviewLookupIndex = { byUrl, byDriveId };
  lookupCache.set(collection, { metaRef: metaArr, index });
  return index;
}

export function findPreviewMetadata(rawUrl: string, collection?: any): any | null {
  const clean = String(rawUrl || '').trim();
  if (!clean) return null;
  const idx = getCollectionPreviewIndex(collection);
  if (!idx) return null;

  const direct = idx.byUrl.get(clean);
  if (direct) return direct;

  const driveId = extractDriveFileIdFromUrl(clean);
  if (driveId) {
    const byId = idx.byDriveId.get(driveId);
    if (byId) return byId;
  }
  return null;
}

/**
 * Returns the ordered candidate URLs for viewing an image in the gallery (Cover, Banner, Grid, Lightbox).
 * - Whenever a 1600px "fotos em baixa" preview exists (`lowResDriveFileId`), ONLY the lightweight preview
 *   is used for viewing (keeping original high-res files strictly for downloads).
 * - Uses Google's fast HTTP/3 image edge CDN (`lh3.googleusercontent.com`) first, with reliable fallbacks.
 */
export function getClientPreviewCandidateUrls(
  rawUrl: string,
  collection?: any,
  preferredWidth = 1600
): string[] {
  const clean = String(rawUrl || '').trim();
  if (!clean) return [];
  if (clean.startsWith('/api/media-vault/') || clean.startsWith('data:') || clean.startsWith('blob:')) {
    return [clean];
  }

  const clampedW = Math.max(320, Math.min(1600, Math.round(preferredWidth || 1600)));
  const meta = findPreviewMetadata(clean, collection);

  if (meta && (meta.isVideo || meta.type === 'video')) {
    return [clean];
  }

  const candidates: string[] = [];
  const pushUnique = (u: string) => {
    if (u && !candidates.includes(u)) candidates.push(u);
  };

  if (meta?.lowResDriveFileId) {
    const encLow = encodeURIComponent(String(meta.lowResDriveFileId));
    // 1. Primary: Google's fast HTTP/3 edge CDN serving the lightweight 1600px copy at exact needed width
    pushUnique(`https://lh3.googleusercontent.com/d/${encLow}=w${clampedW}`);
    // 2. Backup 1: Drive thumbnail of the lightweight 1600px copy
    pushUnique(`https://drive.google.com/thumbnail?id=${encLow}&sz=w${clampedW}`);
    // 3. Backup 2: Direct stream of the 1600px copy (always works even if Google throttles direct CDN)
    pushUnique(`/api/drive-media/${encLow}`);
    return candidates;
  }

  if (typeof meta?.lowResUrl === 'string' && meta.lowResUrl.trim()) {
    const lowUrl = meta.lowResUrl.trim();
    const lowId = extractDriveFileIdFromUrl(lowUrl);
    if (lowId) {
      const encLow = encodeURIComponent(lowId);
      pushUnique(`https://lh3.googleusercontent.com/d/${encLow}=w${clampedW}`);
      pushUnique(`https://drive.google.com/thumbnail?id=${encLow}&sz=w${clampedW}`);
      pushUnique(`/api/drive-media/${encLow}`);
      return candidates;
    }
    pushUnique(lowUrl);
    pushUnique(clean);
    return candidates;
  }

  // No 1600px preview yet — still prefer Google's faster lh3 edge CDN over drive.google.com/thumbnail
  const origDriveId = meta?.driveFileId || extractDriveFileIdFromUrl(clean);
  if (origDriveId) {
    const encOrig = encodeURIComponent(String(origDriveId));
    pushUnique(`https://lh3.googleusercontent.com/d/${encOrig}=w${clampedW}`);
    pushUnique(`https://drive.google.com/thumbnail?id=${encOrig}&sz=w${clampedW}`);
    if (clean.includes('drive.google.com/thumbnail?')) {
      pushUnique(clean.replace(/sz=w\d+/i, `sz=w${clampedW}`));
    }
    pushUnique(clean);
    return candidates;
  }

  pushUnique(clean);
  return candidates;
}

export function getPrimaryPreviewImageUrl(
  rawUrl: string,
  collection?: any,
  preferredWidth = 1600
): string {
  const candidates = getClientPreviewCandidateUrls(rawUrl, collection, preferredWidth);
  return candidates[0] || String(rawUrl || '').trim();
}

// ============================================================================
// CLIENT-SIDE HARDWARE-SCALED IMAGE PRELOADER & DECODE ACCELERATOR
// Uses the client's full internet bandwidth, CPU cores (async img.decode()),
// and browser memory cache to warm previews ahead of scroll.
// ============================================================================
let preconnectInjected = false;

export function ensureImageCdnPreconnect(): void {
  if (preconnectInjected || typeof document === 'undefined') return;
  preconnectInjected = true;
  try {
    const origins = ['https://lh3.googleusercontent.com', 'https://drive.google.com'];
    for (const href of origins) {
      if (!document.head.querySelector(`link[rel="preconnect"][href="${href}"]`)) {
        const link = document.createElement('link');
        link.rel = 'preconnect';
        link.href = href;
        link.crossOrigin = 'anonymous';
        document.head.appendChild(link);
      }
      if (!document.head.querySelector(`link[rel="dns-prefetch"][href="${href}"]`)) {
        const dns = document.createElement('link');
        dns.rel = 'dns-prefetch';
        dns.href = href;
        document.head.appendChild(dns);
      }
    }
  } catch {}
}

export function preloadHeroCoverLink(url: string): () => void {
  if (!url || typeof document === 'undefined' || url.startsWith('data:') || url.startsWith('blob:') || url.startsWith('/api/media-vault/')) {
    return () => {};
  }
  ensureImageCdnPreconnect();
  try {
    const existing = document.head.querySelector('link[data-frameplus-hero-preload="1"]');
    if (existing) existing.remove();
    const link = document.createElement('link');
    link.rel = 'preload';
    link.as = 'image';
    link.href = url;
    link.setAttribute('referrerpolicy', 'no-referrer');
    link.setAttribute('fetchpriority', 'high');
    link.setAttribute('data-frameplus-hero-preload', '1');
    document.head.appendChild(link);
    return () => {
      try {
        link.remove();
      } catch {}
    };
  } catch {
    return () => {};
  }
}

const warmedUrlSet = new Set<string>();
const retainedDecodedImgs: HTMLImageElement[] = [];

function getMaxRetainedDecodedImages(): number {
  if (typeof navigator === 'undefined') return 120;
  const memGb = Number((navigator as any).deviceMemory || 4);
  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');
  if (isMobile || memGb <= 2) return 48;
  if (memGb <= 4) return 110;
  return 220;
}

function getPreloadConcurrency(): number {
  if (typeof navigator === 'undefined') return 8;
  const cores = navigator.hardwareConcurrency || 4;
  const memGb = Number((navigator as any).deviceMemory || 4);
  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');
  if (isMobile) return Math.max(6, Math.min(10, cores * 2));
  if (memGb <= 2) return 8;
  return Math.max(10, Math.min(20, cores * 2));
}

function warmSingleImage(url: string, highPriority = false): Promise<void> {
  return new Promise((resolve) => {
    const img = new Image();
    img.referrerPolicy = 'no-referrer';
    img.decoding = 'async';
    try {
      (img as any).fetchPriority = highPriority ? 'high' : 'auto';
    } catch {}

    let settled = false;
    const finish = (keepInMem: boolean) => {
      if (settled) return;
      settled = true;
      img.onload = null;
      img.onerror = null;
      if (keepInMem) {
        const maxKeep = getMaxRetainedDecodedImages();
        retainedDecodedImgs.push(img);
        if (retainedDecodedImgs.length > maxKeep) {
          retainedDecodedImgs.splice(0, retainedDecodedImgs.length - maxKeep);
        }
      }
      resolve();
    };

    img.onload = () => {
      if (typeof img.decode === 'function') {
        img.decode().then(() => finish(true)).catch(() => finish(true));
      } else {
        finish(true);
      }
    };
    img.onerror = () => finish(false);
    img.src = url;
  });
}

/**
 * Proactively downloads & decodes a list of preview URLs in parallel using the client's
 * full internet connection, CPU decode threads, and browser memory cache.
 */
export function startClientPreviewPreload(
  urls: string[],
  options: { highPriorityCount?: number } = {}
): () => void {
  if (typeof window === 'undefined' || !Array.isArray(urls) || urls.length === 0) {
    return () => {};
  }
  ensureImageCdnPreconnect();

  const queue: string[] = [];
  for (const u of urls) {
    if (!u || warmedUrlSet.has(u) || u.startsWith('data:') || u.startsWith('blob:') || u.startsWith('/api/media-vault/')) {
      continue;
    }
    warmedUrlSet.add(u);
    queue.push(u);
  }
  if (queue.length === 0) return () => {};

  let cancelled = false;
  let nextIdx = 0;
  const highCount = options.highPriorityCount ?? 12;
  const concurrency = Math.min(getPreloadConcurrency(), queue.length);

  const worker = async () => {
    while (!cancelled) {
      const idx = nextIdx++;
      if (idx >= queue.length) return;
      const url = queue[idx];
      await warmSingleImage(url, idx < highCount);
    }
  };

  for (let i = 0; i < concurrency; i++) {
    void worker();
  }

  return () => {
    cancelled = true;
  };
}
