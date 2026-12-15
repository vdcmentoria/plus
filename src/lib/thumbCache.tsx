import React, { useState, useEffect } from 'react';
import { createStore, get, set, del, keys } from 'idb-keyval';

const THUMB_STORE = createStore('frameplus-cover-thumbs-db', 'thumbs');
const CACHE_VERSION = 'v1';
const MAX_CACHE_ENTRIES = 160;
const MAX_THUMB_DIM = 520;

// Synchronous L1 in-memory cache so navigating back to "Suas Coleções" is 0ms with zero flicker
const memoryThumbMap = new Map<string, string>();
const inFlightPromises = new Map<string, Promise<string>>();

interface StoredThumbRecord {
  url: string;
  blob: Blob;
  savedAt: number;
}

function buildStorageKey(cacheKey: string): string {
  return `${CACHE_VERSION}:${cacheKey}`;
}

export function getCachedThumbSync(cacheKey: string, sourceUrl?: string | null): string | null {
  if (!cacheKey || !sourceUrl) return null;
  return memoryThumbMap.get(`${cacheKey}::${sourceUrl}`) || null;
}

async function shrinkBlobIfNeeded(blob: Blob): Promise<Blob> {
  if (blob.size <= 120 * 1024) return blob;
  if (typeof document === 'undefined' || typeof createImageBitmap === 'undefined') return blob;

  try {
    const bitmap = await createImageBitmap(blob);
    const maxSide = Math.max(bitmap.width, bitmap.height);
    if (maxSide <= MAX_THUMB_DIM && blob.size <= 200 * 1024) {
      bitmap.close();
      return blob;
    }
    const scale = maxSide > MAX_THUMB_DIM ? MAX_THUMB_DIM / maxSide : 1;
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      bitmap.close();
      return blob;
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();

    const compressed = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((res) => resolve(res), 'image/webp', 0.78);
    });
    if (compressed && compressed.size > 0 && compressed.size < blob.size) {
      return compressed;
    }
    const jpegCompressed = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((res) => resolve(res), 'image/jpeg', 0.8);
    });
    if (jpegCompressed && jpegCompressed.size > 0 && jpegCompressed.size < blob.size) {
      return jpegCompressed;
    }
  } catch {}
  return blob;
}

async function pruneOldThumbCacheIfNeeded(): Promise<void> {
  try {
    const allKeys = await keys(THUMB_STORE);
    if (allKeys.length <= MAX_CACHE_ENTRIES) return;
    const entries: Array<{ key: IDBValidKey; savedAt: number }> = [];
    for (const k of allKeys) {
      const rec = await get<StoredThumbRecord>(k, THUMB_STORE).catch(() => undefined);
      entries.push({ key: k, savedAt: rec?.savedAt || 0 });
    }
    entries.sort((a, b) => a.savedAt - b.savedAt);
    const toRemove = entries.slice(0, entries.length - Math.floor(MAX_CACHE_ENTRIES * 0.8));
    await Promise.all(toRemove.map((e) => del(e.key, THUMB_STORE).catch(() => {})));
  } catch {}
}

export async function resolveCachedCoverThumb(cacheKey: string, sourceUrl: string): Promise<string> {
  const cleanUrl = String(sourceUrl || '').trim();
  if (!cacheKey || !cleanUrl) return cleanUrl;
  if (cleanUrl.startsWith('data:') || cleanUrl.startsWith('blob:')) return cleanUrl;

  const memKey = `${cacheKey}::${cleanUrl}`;
  const memHit = memoryThumbMap.get(memKey);
  if (memHit) return memHit;

  const existingFlight = inFlightPromises.get(memKey);
  if (existingFlight) return existingFlight;

  const work = (async () => {
    const storageKey = buildStorageKey(cacheKey);
    // 1. Try IndexedDB persistent cache
    try {
      const stored = await get<StoredThumbRecord>(storageKey, THUMB_STORE);
      if (stored && stored.url === cleanUrl && stored.blob instanceof Blob && stored.blob.size > 0) {
        const objUrl = URL.createObjectURL(stored.blob);
        memoryThumbMap.set(memKey, objUrl);
        return objUrl;
      }
    } catch {}

    // 2. Cache miss -> fetch small optimized thumbnail from our same-origin endpoint
    try {
      const thumbEndpoint = `/api/thumb-small?url=${encodeURIComponent(cleanUrl)}&w=480`;
      const resp = await fetch(thumbEndpoint, { cache: 'force-cache' });
      if (resp.ok) {
        const ctype = (resp.headers.get('content-type') || '').toLowerCase();
        if (ctype.startsWith('image/')) {
          const rawBlob = await resp.blob();
          if (rawBlob.size > 0) {
            const smallBlob = await shrinkBlobIfNeeded(rawBlob);
            const objUrl = URL.createObjectURL(smallBlob);
            memoryThumbMap.set(memKey, objUrl);
            // Save to IndexedDB in background
            set(
              storageKey,
              { url: cleanUrl, blob: smallBlob, savedAt: Date.now() } satisfies StoredThumbRecord,
              THUMB_STORE
            )
              .then(() => pruneOldThumbCacheIfNeeded())
              .catch(() => {});
            return objUrl;
          }
        }
      }
    } catch {}

    // Fallback to original source URL
    return cleanUrl;
  })().finally(() => {
    inFlightPromises.delete(memKey);
  });

  inFlightPromises.set(memKey, work);
  return work;
}

export function CachedCoverImage({
  cacheKey,
  src,
  alt,
  className,
  style,
}: {
  cacheKey: string;
  src: string;
  alt: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  const [displaySrc, setDisplaySrc] = useState<string | null>(() => getCachedThumbSync(cacheKey, src));

  useEffect(() => {
    let active = true;
    const syncHit = getCachedThumbSync(cacheKey, src);
    if (syncHit) {
      setDisplaySrc(syncHit);
      return;
    }

    resolveCachedCoverThumb(cacheKey, src)
      .then((resolved) => {
        if (active) setDisplaySrc(resolved);
      })
      .catch(() => {
        if (active) setDisplaySrc(src);
      });

    return () => {
      active = false;
    };
  }, [cacheKey, src]);

  if (!displaySrc) {
    return <div className={`bg-gray-100 animate-pulse ${className || ''}`} />;
  }

  return (
    <img
      src={displaySrc}
      alt={alt}
      className={className}
      style={style}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={(e) => {
        const el = e.currentTarget;
        if (el.src !== src) {
          el.src = src;
        }
      }}
    />
  );
}
