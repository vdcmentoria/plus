import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Image as ImageIcon } from 'lucide-react';
import { createStore, get, set } from 'idb-keyval';

/**
 * Lightweight Browser Cache for Editor Thumbnails (Google Drive native thumbs + vault previews)
 * - ZERO server background jobs or Cloudflare R2 uploads
 * - L1 Memory cache: 0ms instant hits during session
 * - L2 IndexedDB persistent cache: keeps thumbnails saved locally from the very first fetch
 * - Concurrency-capped fetch queue (max 6 in-flight) so fast scrolling never triggers Google Drive rate limits
 * - Always sends x-vault-client header when fetching /api/media-vault/ URLs (avoids HTTP 403)
 */

const EDITOR_THUMB_STORE = createStore('frameplus-editor-thumbs-db', 'thumbs');
const CACHE_VERSION = 'v1';
const MAX_CONCURRENT_FETCHES = 6;
const TARGET_THUMB_W = 360;
const MAX_PERSIST_BYTES = 600 * 1024;
const VAULT_HEADER = { 'x-vault-client': 'frame-vault-1' } as const;

interface StoredEditorThumb {
  blob: Blob;
  bytes: number;
  savedAt: number;
}

const memoryThumbMap = new Map<string, string>();
const inFlightMap = new Map<string, Promise<string | null>>();

let activeFetches = 0;

interface QueueTask {
  cacheKey: string;
  fetchUrls: string[];
  isVault: boolean;
  isStillWanted: () => boolean;
  resolve: (val: string | null) => void;
}

const fetchQueue: QueueTask[] = [];

export function extractGoogleDriveFileId(rawUrl: string): string | null {
  const clean = String(rawUrl || '').trim();
  if (!clean) return null;
  const m =
    clean.match(/^\/api\/drive-media\/([a-zA-Z0-9_-]{10,120})(?:\?|$)/) ||
    clean.match(/drive\.google\.com\/.*?[?&]id=([a-zA-Z0-9_-]{10,120})/) ||
    clean.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]{10,120})/) ||
    clean.match(/lh3\.googleusercontent\.com\/d\/([a-zA-Z0-9_-]{10,120})/);
  return m?.[1] || null;
}

function isVaultUrl(url: string): boolean {
  return url.startsWith('/api/media-vault/');
}

function appendWidthParam(url: string, width: number): string {
  if (!url.startsWith('/api/media-vault/')) return url;
  if (/[?&]w=\d+/.test(url)) return url;
  return `${url}${url.includes('?') ? '&' : '?'}w=${width}`;
}

function getThumbCacheKey(originalUrl: string, driveFileId?: string | null): string {
  const fid = driveFileId || extractGoogleDriveFileId(originalUrl);
  if (fid) return `${CACHE_VERSION}:gd:${fid}:w${TARGET_THUMB_W}`;
  return `${CACHE_VERSION}:url:${originalUrl.trim()}:w${TARGET_THUMB_W}`;
}

function buildDirectGoogleFallbackUrls(originalUrl: string, driveFileId?: string | null): string[] {
  if (isVaultUrl(originalUrl)) return [];
  const fid = driveFileId || extractGoogleDriveFileId(originalUrl);
  if (!fid) return [originalUrl];
  const enc = encodeURIComponent(fid);
  return [
    `https://lh3.googleusercontent.com/d/${enc}=w${TARGET_THUMB_W}`,
    `https://drive.google.com/thumbnail?id=${enc}&sz=w${TARGET_THUMB_W}`,
    originalUrl,
  ];
}

function buildThumbFetchUrls(originalUrl: string, driveFileId?: string | null): string[] {
  const clean = String(originalUrl || '').trim();
  if (isVaultUrl(clean)) {
    return [appendWidthParam(clean, TARGET_THUMB_W), clean];
  }
  const fid = driveFileId || extractGoogleDriveFileId(clean);
  if (fid) {
    const enc = encodeURIComponent(fid);
    // Primary: server passthrough of Google Drive's native lightweight thumbnail (zero Sharp CPU)
    // Secondary: alternate Google Drive thumbnail endpoint via the same passthrough
    return [
      `/api/thumb-small?url=${encodeURIComponent(`https://lh3.googleusercontent.com/d/${enc}=w${TARGET_THUMB_W}`)}&w=${TARGET_THUMB_W}&fast=1`,
      `/api/thumb-small?url=${encodeURIComponent(`https://drive.google.com/thumbnail?id=${enc}&sz=w${TARGET_THUMB_W}`)}&w=${TARGET_THUMB_W}&fast=1`,
    ];
  }
  return [`/api/thumb-small?url=${encodeURIComponent(clean)}&w=${TARGET_THUMB_W}&fast=1`];
}

function persistThumbBlob(cacheKey: string, blob: Blob): string {
  const objUrl = URL.createObjectURL(blob);
  memoryThumbMap.set(cacheKey, objUrl);
  if (blob.size <= MAX_PERSIST_BYTES) {
    set(
      cacheKey,
      { blob, bytes: blob.size, savedAt: Date.now() } satisfies StoredEditorThumb,
      EDITOR_THUMB_STORE
    ).catch(() => {});
  }
  return objUrl;
}

function pumpFetchQueue() {
  while (activeFetches < MAX_CONCURRENT_FETCHES && fetchQueue.length > 0) {
    const task = fetchQueue.shift()!;
    if (!task.isStillWanted()) {
      task.resolve(null);
      continue;
    }

    activeFetches += 1;
    (async () => {
      try {
        for (const fetchUrl of task.fetchUrls) {
          if (!task.isStillWanted()) return null;
          try {
            const resp = await fetch(fetchUrl, {
              cache: 'force-cache',
              ...(task.isVault ? { headers: VAULT_HEADER } : {}),
            });
            if (!resp.ok) continue;
            const ctype = (resp.headers.get('content-type') || '').toLowerCase();
            if (!ctype.startsWith('image/')) continue;

            const blob = await resp.blob();
            if (!blob || blob.size === 0) continue;

            return persistThumbBlob(task.cacheKey, blob);
          } catch {
            // Try next candidate
          }
        }
        return null;
      } catch {
        return null;
      }
    })()
      .then((res) => task.resolve(res))
      .finally(() => {
        activeFetches = Math.max(0, activeFetches - 1);
        pumpFetchQueue();
      });
  }
}

async function resolveCachedEditorThumb(
  originalUrl: string,
  driveFileId: string | null | undefined,
  isStillWanted: () => boolean
): Promise<string | null> {
  const cacheKey = getThumbCacheKey(originalUrl, driveFileId);

  // 1. Synchronous L1 memory cache hit
  const memHit = memoryThumbMap.get(cacheKey);
  if (memHit) return memHit;

  // Deduplicate simultaneous requests for the exact same photo
  const existingFlight = inFlightMap.get(cacheKey);
  if (existingFlight) return existingFlight;

  const work = (async () => {
    // 2. Persistent L2 IndexedDB hit
    try {
      const stored = await get<StoredEditorThumb>(cacheKey, EDITOR_THUMB_STORE);
      if (stored && stored.blob instanceof Blob && stored.blob.size > 0) {
        const objUrl = URL.createObjectURL(stored.blob);
        memoryThumbMap.set(cacheKey, objUrl);
        return objUrl;
      }
    } catch {}

    if (!isStillWanted()) return null;

    // 3. Concurrency-capped fetch of Google Drive's native lightweight thumbnail (or vault thumb with header)
    const fetchUrls = buildThumbFetchUrls(originalUrl, driveFileId);
    return await new Promise<string | null>((resolve) => {
      fetchQueue.push({
        cacheKey,
        fetchUrls,
        isVault: isVaultUrl(originalUrl),
        isStillWanted,
        resolve,
      });
      pumpFetchQueue();
    });
  })().finally(() => {
    inFlightMap.delete(cacheKey);
  });

  inFlightMap.set(cacheKey, work);
  return work;
}

function isLocalOrInlineUrl(url: string): boolean {
  return (
    url.startsWith('data:') ||
    url.startsWith('blob:') ||
    url.startsWith('/uploads/') ||
    url.startsWith('/assets/')
  );
}

export const EditorMediaThumb = React.memo(function EditorMediaThumb({
  originalUrl,
  driveFileId,
  className = 'max-h-full max-w-full object-contain pointer-events-none',
}: {
  originalUrl: string;
  driveFileId?: string | null;
  className?: string;
}) {
  const cleanUrl = String(originalUrl || '').trim();
  const cacheKey = getThumbCacheKey(cleanUrl, driveFileId);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const isNearViewportRef = useRef<boolean>(false);
  const prevCacheKeyRef = useRef<string>(cacheKey);

  const [inViewport, setInViewport] = useState<boolean>(() => {
    if (!cleanUrl) return false;
    if (isLocalOrInlineUrl(cleanUrl)) return true;
    return memoryThumbMap.has(cacheKey);
  });
  const [resolvedSrc, setResolvedSrc] = useState<string | null>(() => {
    if (!cleanUrl) return null;
    if (isLocalOrInlineUrl(cleanUrl)) return cleanUrl;
    return memoryThumbMap.get(cacheKey) || null;
  });
  const [fallbackIdx, setFallbackIdx] = useState<number>(-1);
  const [loaded, setLoaded] = useState<boolean>(() => Boolean(memoryThumbMap.get(cacheKey)));
  const [hardFailed, setHardFailed] = useState<boolean>(false);

  // Reset tile state cleanly when the underlying photo URL changes (sort/filter/reorder)
  useEffect(() => {
    if (prevCacheKeyRef.current === cacheKey) return;
    prevCacheKeyRef.current = cacheKey;
    if (!cleanUrl) {
      setResolvedSrc(null);
      setFallbackIdx(-1);
      setLoaded(false);
      setHardFailed(false);
      return;
    }
    if (isLocalOrInlineUrl(cleanUrl)) {
      setResolvedSrc(cleanUrl);
      setFallbackIdx(-1);
      setLoaded(false);
      setHardFailed(false);
      return;
    }
    const memHit = memoryThumbMap.get(cacheKey) || null;
    setResolvedSrc(memHit);
    setFallbackIdx(-1);
    setLoaded(Boolean(memHit));
    setHardFailed(false);
  }, [cacheKey, cleanUrl]);

  // Lazy-observe visibility so only visible tiles (plus a 360px buffer) load thumbnails
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      isNearViewportRef.current = true;
      setInViewport(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const intersecting = entries.some((e) => e.isIntersecting);
        isNearViewportRef.current = intersecting;
        setInViewport(intersecting);
      },
      { rootMargin: '360px 0px' }
    );
    observer.observe(el);
    return () => {
      isNearViewportRef.current = false;
      observer.disconnect();
    };
  }, [cleanUrl]);

  // Resolve from L1 Memory -> L2 IndexedDB -> Google native lightweight thumb (or vault with header)
  useEffect(() => {
    if (!cleanUrl || !inViewport) return;
    if (resolvedSrc || fallbackIdx >= 0 || hardFailed) return;
    if (isLocalOrInlineUrl(cleanUrl)) {
      setResolvedSrc(cleanUrl);
      return;
    }

    const memHit = memoryThumbMap.get(cacheKey);
    if (memHit) {
      setResolvedSrc(memHit);
      setFallbackIdx(-1);
      setHardFailed(false);
      return;
    }

    let cancelled = false;
    resolveCachedEditorThumb(
      cleanUrl,
      driveFileId,
      () => !cancelled && isNearViewportRef.current
    ).then((cachedObjUrl) => {
      if (cancelled) return;
      if (cachedObjUrl) {
        setResolvedSrc(cachedObjUrl);
        setFallbackIdx(-1);
        setHardFailed(false);
      } else if (isNearViewportRef.current) {
        if (isVaultUrl(cleanUrl)) {
          setHardFailed(true);
        } else {
          // Fallback straight to Google Drive's direct CDN thumbnail URL
          setFallbackIdx(0);
        }
      }
    });

    return () => {
      cancelled = true;
    };
  }, [cleanUrl, driveFileId, cacheKey, inViewport, resolvedSrc, fallbackIdx, hardFailed]);

  const fallbackCandidates = buildDirectGoogleFallbackUrls(cleanUrl, driveFileId);
  const activeSrc =
    fallbackIdx >= 0
      ? fallbackCandidates[fallbackIdx] || ''
      : resolvedSrc || '';

  const handleError = () => {
    const nextIdx = fallbackIdx + 1;
    if (nextIdx < fallbackCandidates.length) {
      setFallbackIdx(nextIdx);
      return;
    }
    setHardFailed(true);
  };

  return (
    <div
      ref={containerRef}
      className="w-full h-full flex items-center justify-center relative overflow-hidden"
    >
      {!loaded && !hardFailed && (
        <div className="absolute inset-0 bg-gray-100 dark:bg-zinc-800/80 animate-pulse rounded-xs" />
      )}

      {hardFailed ? (
        <div className="flex flex-col items-center justify-center gap-1 text-gray-300 dark:text-zinc-600 select-none">
          <ImageIcon className="w-6 h-6" />
          <span className="text-[9px] uppercase tracking-wider font-medium">Preview</span>
        </div>
      ) : activeSrc ? (
        <img
          src={activeSrc}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={() => setLoaded(true)}
          onError={handleError}
          className={`${className} transition-opacity duration-200 ${loaded ? 'opacity-100' : 'opacity-0'}`}
        />
      ) : null}
    </div>
  );
});

const memoryPreviewMap = new Map<string, string>();

/**
 * Full-resolution preview image for the Gallery Editor lightbox.
 * - Sends x-vault-client header for /api/media-vault/ URLs (fixes broken preview icons)
 * - Displays cached Google Drive thumbnail immediately while loading the sharper preview
 * - Ensures the thumbnail gets persisted into the browser IndexedDB cache on first view
 */
export function EditorLightboxImage({
  originalUrl,
  driveFileId,
  alt = '',
  className = 'max-w-full max-h-[90vh] object-contain shadow-2xl rounded-sm',
  onClick,
}: {
  originalUrl: string;
  driveFileId?: string | null;
  alt?: string;
  className?: string;
  onClick?: (e: React.MouseEvent) => void;
}) {
  const cleanUrl = String(originalUrl || '').trim();
  const fid = driveFileId || extractGoogleDriveFileId(cleanUrl);
  const thumbCacheKey = getThumbCacheKey(cleanUrl, driveFileId);
  const isVault = isVaultUrl(cleanUrl);

  const candidates = (() => {
    if (!cleanUrl) return [];
    if (isVault) return [appendWidthParam(cleanUrl, 1400), cleanUrl];
    if (fid) {
      const enc = encodeURIComponent(fid);
      return [
        `https://lh3.googleusercontent.com/d/${enc}=w1600`,
        `https://drive.google.com/thumbnail?id=${enc}&sz=w1600`,
        `/api/thumb-small?url=${encodeURIComponent(`https://lh3.googleusercontent.com/d/${enc}=w1440`)}&w=1440&fast=1`,
        cleanUrl,
      ];
    }
    return [cleanUrl];
  })();

  const [src, setSrc] = useState<string>(() => {
    if (!cleanUrl) return '';
    if (isVault) {
      return memoryPreviewMap.get(cleanUrl) || memoryThumbMap.get(thumbCacheKey) || '';
    }
    if (isLocalOrInlineUrl(cleanUrl)) return cleanUrl;
    return memoryThumbMap.get(thumbCacheKey) || candidates[0] || cleanUrl;
  });
  const [candIdx, setCandIdx] = useState<number>(0);
  const [failed, setFailed] = useState<boolean>(false);

  useEffect(() => {
    let cancelled = false;
    setFailed(false);
    setCandIdx(0);

    if (!cleanUrl) {
      setSrc('');
      return;
    }

    if (isLocalOrInlineUrl(cleanUrl)) {
      setSrc(cleanUrl);
      return;
    }

    // Ensure lightweight Drive thumb is cached locally in IndexedDB on first preview open too
    resolveCachedEditorThumb(cleanUrl, driveFileId, () => !cancelled).then((cachedThumb) => {
      if (cancelled || !cachedThumb) return;
      setSrc((prev) => prev || cachedThumb);
    });

    if (isVault) {
      const memPrev = memoryPreviewMap.get(cleanUrl);
      if (memPrev) {
        setSrc(memPrev);
        return;
      }
      const memThumb = memoryThumbMap.get(thumbCacheKey);
      if (memThumb) setSrc(memThumb);

      (async () => {
        for (const fetchUrl of candidates) {
          if (cancelled) return;
          try {
            const resp = await fetch(fetchUrl, {
              cache: 'force-cache',
              headers: VAULT_HEADER,
            });
            if (!resp.ok) continue;
            const ctype = (resp.headers.get('content-type') || '').toLowerCase();
            if (!ctype.startsWith('image/')) continue;
            const blob = await resp.blob();
            if (!blob || blob.size === 0) continue;
            if (cancelled) return;
            const objUrl = URL.createObjectURL(blob);
            memoryPreviewMap.set(cleanUrl, objUrl);
            setSrc(objUrl);
            return;
          } catch {}
        }
        if (!cancelled && !memoryThumbMap.get(thumbCacheKey)) {
          setFailed(true);
        }
      })();
      return () => {
        cancelled = true;
      };
    }

    // Direct Google Drive / CDN preview (swap straight in when available)
    setSrc(candidates[0] || cleanUrl);
    return () => {
      cancelled = true;
    };
  }, [cleanUrl, driveFileId, thumbCacheKey, isVault]);

  if (failed) {
    return (
      <div
        onClick={onClick}
        className="flex flex-col items-center justify-center gap-3 px-8 py-10 rounded-xl bg-zinc-900/90 border border-white/10 text-white/60"
      >
        <ImageIcon className="w-10 h-10 opacity-50" />
        <p className="text-sm font-medium">Não foi possível carregar o preview desta foto</p>
      </div>
    );
  }

  if (!src) {
    return (
      <div
        onClick={onClick}
        className="w-64 h-64 rounded-lg bg-white/5 animate-pulse flex items-center justify-center"
      >
        <ImageIcon className="w-8 h-8 text-white/25" />
      </div>
    );
  }

  return (
    <motion.img
      key={cleanUrl}
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onClick={onClick}
      onError={() => {
        if (isVault) {
          const fallbackThumb = memoryThumbMap.get(thumbCacheKey);
          if (fallbackThumb && src !== fallbackThumb) {
            setSrc(fallbackThumb);
            return;
          }
          setFailed(true);
          return;
        }
        const nextIdx = candIdx + 1;
        if (nextIdx < candidates.length) {
          setCandIdx(nextIdx);
          setSrc(candidates[nextIdx]);
          return;
        }
        const cachedThumb = memoryThumbMap.get(thumbCacheKey);
        if (cachedThumb && src !== cachedThumb) {
          setSrc(cachedThumb);
          return;
        }
        setFailed(true);
      }}
      className={className}
    />
  );
}

