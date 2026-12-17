import React, { useEffect, useRef, useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';

export interface EditorThumbJobStatus {
  collectionId: string;
  status: 'queued' | 'running' | 'completed' | 'error';
  total: number;
  completed: number;
  failed: number;
  avgBytes?: number;
  startedAt: string;
  updatedAt: string;
  finishedAt?: string;
  error?: string;
}

export async function startEditorThumbsBackgroundJob(
  collectionId: string,
  mediaUrls?: string[],
  accessToken?: string | null
): Promise<{ job: EditorThumbJobStatus | null; editorThumbnails: Record<string, string> }> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  const res = await fetch(`/api/collections/${encodeURIComponent(collectionId)}/editor-thumbs/start`, {
    method: 'POST',
    headers,
    body: JSON.stringify(mediaUrls ? { mediaUrls } : {})
  });
  if (!res.ok) {
    return { job: null, editorThumbnails: {} };
  }
  const data = await res.json();
  return {
    job: data?.job || null,
    editorThumbnails: data?.editorThumbnails || {}
  };
}

export async function fetchEditorThumbsStatus(
  collectionId: string
): Promise<{ job: EditorThumbJobStatus | null; editorThumbnails: Record<string, string> }> {
  const res = await fetch(`/api/collections/${encodeURIComponent(collectionId)}/editor-thumbs/status`);
  if (!res.ok) {
    return { job: null, editorThumbnails: {} };
  }
  const data = await res.json();
  return {
    job: data?.job || null,
    editorThumbnails: data?.editorThumbnails || {}
  };
}

function buildFallbackThumbSrc(originalUrl: string): string {
  const clean = String(originalUrl || '').trim();
  if (!clean) return '';
  if (
    clean.startsWith('data:') ||
    clean.startsWith('blob:') ||
    clean.startsWith('/uploads/') ||
    clean.startsWith('/assets/') ||
    clean.startsWith('/api/media-vault/') ||
    clean.startsWith('/api/thumb-small')
  ) {
    return clean;
  }
  // Route Drive & heavy remote URLs through compact 300px WebP server proxy until R2 thumb is ready
  return `/api/thumb-small?url=${encodeURIComponent(clean)}&w=300`;
}

export const EditorMediaThumb = React.memo(function EditorMediaThumb({
  originalUrl,
  r2ThumbUrl,
  className = 'max-h-full max-w-full object-contain pointer-events-none'
}: {
  originalUrl: string;
  r2ThumbUrl?: string;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [useDirectFallback, setUseDirectFallback] = useState(false);
  const [hardFailed, setHardFailed] = useState(false);

  // Lazy mount image only when near viewport (prevents 757 concurrent Drive requests!)
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '260px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Reset error/retry whenever Cloudflare R2 thumb arrives in background!
  useEffect(() => {
    if (r2ThumbUrl) {
      setHardFailed(false);
      setUseDirectFallback(false);
      setRetryCount(0);
    }
  }, [r2ThumbUrl]);

  const baseSrc = r2ThumbUrl
    ? r2ThumbUrl
    : useDirectFallback
      ? originalUrl
      : buildFallbackThumbSrc(originalUrl);

  const activeSrc =
    retryCount > 0 && baseSrc && !baseSrc.startsWith('data:') && !baseSrc.startsWith('blob:')
      ? `${baseSrc}${baseSrc.includes('?') ? '&' : '?'}rt=${retryCount}`
      : baseSrc;

  const handleError = () => {
    if (retryCount < 2) {
      const nextRetry = retryCount + 1;
      window.setTimeout(() => {
        setRetryCount(nextRetry);
      }, 600 * nextRetry + Math.round(Math.random() * 400));
      return;
    }
    if (!r2ThumbUrl && !useDirectFallback && originalUrl && buildFallbackThumbSrc(originalUrl) !== originalUrl) {
      setUseDirectFallback(true);
      setRetryCount(0);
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
      ) : isVisible && activeSrc ? (
        <img
          src={activeSrc}
          alt=""
          loading="lazy"
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={handleError}
          className={`${className} transition-opacity duration-200 ${loaded ? 'opacity-100' : 'opacity-0'}`}
        />
      ) : null}
    </div>
  );
});
