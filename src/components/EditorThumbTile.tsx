import React, { useEffect, useRef, useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { createStore, get, set } from 'idb-keyval';

/**
 * Lightweight Browser Cache for Editor Thumbnails (Google Drive native thumbs + small WebP)
 * - ZERO server background jobs or Cloudflare R2 uploads
 * - L1 Memory cache: 0ms instant hits during session
 * - L2 IndexedDB persistent cache: keeps thumbnails saved locally with no artificial item/MB cap
 * - Concurrency-capped fetch queue (max 6 in-flight) so fast scrolling never triggers Google Drive rate limits
 */

const EDITOR_THUMB_STORE = createStore('frameplus-editor-thumbs-db', 'thumbs');
const CACHE_VERSION = 'v1';
const MAX_CONCURRENT_FETCHES = 6;
const TARGET_THUMB_W = 360;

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
  fetchUrl: string;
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

function getThumbCacheKey(originalUrl: string, driveFileId?: string | null): string {
  const fid = driveFileId || extractGoogleDriveFileId(originalUrl);
  if (fid) return `${CACHE_VERSION}:gd:${fid}:w${TARGET_THUMB_W}`;
  return `${CACHE_VERSION}:url:${originalUrl.trim()}:w${TARGET_THUMB_W}`;
}

function buildDirectGoogleFallbackUrls(originalUrl: string, driveFileId?: string | null): string[] {
  const fid = driveFileId || extractGoogleDriveFileId(originalUrl);
  if (!fid) return [originalUrl];
  const enc = encodeURIComponent(fid);
  return [
    `https://lh3.googleusercontent.com/d/${enc}=w${TARGET_THUMB_W}`,
    `https://drive.google.com/thumbnail?id=${enc}&sz=w${TARGET_THUMB_W}`,
    originalUrl,
  ];
}

function buildThumbFetchUrl(originalUrl: string, driveFileId?: string | null): string {
  const clean = String(originalUrl || '').trim();
  const fid = driveFileId || extractGoogleDriveFileId(clean);
  if (fid) {
    // Fast passthrough of Google Drive's own native lightweight thumbnail (zero Sharp CPU)
    const driveRef = `https://lh3.googleusercontent.com/d/${encodeURIComponent(fid)}=w${TARGET_THUMB_W}`;
    return `/api/thumb-small?url=${encodeURIComponent(driveRef)}&w=${TARGET_THUMB_W}&fast=1`;
  }
  return `/api/thumb-small?url=${encodeURIComponent(clean)}&w=${TARGET_THUMB_W}&fast=1`;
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
        const resp = await fetch(task.fetchUrl, { cache: 'force-cache' });
        if (!resp.ok) return null;
        const ctype = (resp.headers.get('content-type') || '').toLowerCase();
        if (!ctype.startsWith('image/')) return null;

        const blob = await resp.blob();
        if (!blob || blob.size === 0) return null;

        const objUrl = URL.createObjectURL(blob);
        memoryThumbMap.set(task.cacheKey, objUrl);

        // Persist compact thumbnail asynchronously in IndexedDB
        if (blob.size <= 250 * 1024) {
          set(
            task.cacheKey,
            { blob, bytes: blob.size, savedAt: Date.now() } satisfies StoredEditorThumb,
            EDITOR_THUMB_STORE
          ).catch(() => {});
        }
        return objUrl;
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

    // 3. Concurrency-capped fetch of Google Drive's native lightweight thumbnail
    const fetchUrl = buildThumbFetchUrl(originalUrl, driveFileId);
    return await new Promise<string | null>((resolve) => {
      fetchQueue.push({
        cacheKey,
        fetchUrl,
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
    url.startsWith('/assets/') ||
    url.startsWith('/api/media-vault/')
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

  // Resolve from L1 Memory -> L2 IndexedDB -> Google native lightweight thumb
  useEffect(() => {
    if (!cleanUrl || !inViewport) return;
    if (resolvedSrc || fallbackIdx >= 0) return;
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
        // Fallback straight to Google Drive's direct CDN thumbnail URL
        setFallbackIdx(0);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [cleanUrl, driveFileId, cacheKey, inViewport, resolvedSrc, fallbackIdx]);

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
