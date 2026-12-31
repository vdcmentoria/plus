export const VIDEO_EXTENSIONS = [
  'mp4',
  'mov',
  'webm',
  'm4v',
  'avi',
  'mkv',
  'ogv',
  '3gp',
  'wmv',
  'flv',
  'mpeg',
  'mpg'
];

export function isVideoFile(file: File): boolean {
  if (!file) return false;
  if (file.type && file.type.toLowerCase().startsWith('video/')) {
    return true;
  }
  const cleanName = (file.name || '').toLowerCase().split('?')[0].split('#')[0];
  const ext = cleanName.split('.').pop() || '';
  return VIDEO_EXTENSIONS.includes(ext);
}

export function isVideoUrl(url?: string | null, mediaMetadata?: any[]): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;

  if (trimmed.toLowerCase().startsWith('data:video/')) {
    return true;
  }

  if (Array.isArray(mediaMetadata)) {
    const meta = mediaMetadata.find((m: any) => m && m.url === trimmed);
    if (meta) {
      if (
        meta.isVideo === true ||
        (typeof meta.type === 'string' && meta.type.toLowerCase().startsWith('video/')) ||
        (typeof meta.mimetype === 'string' && meta.mimetype.toLowerCase().startsWith('video/'))
      ) {
        return true;
      }
    }
  }

  const cleanPath = trimmed.toLowerCase().split('?')[0].split('#')[0];
  const lastSegment = cleanPath.split('/').pop() || '';
  if (!lastSegment.includes('.')) return false;
  const ext = lastSegment.split('.').pop() || '';
  return VIDEO_EXTENSIONS.includes(ext);
}

export function getMediaMetadataItem(url: string, collection?: any): any | null {
  if (!url || !collection || !Array.isArray(collection.mediaMetadata)) return null;
  return collection.mediaMetadata.find((m: any) => m && m.url === url) || null;
}

export function getMediaThumbnailUrl(url: string, collection?: any): string | null {
  if (!url) return null;
  if (collection?.mediaThumbnails && typeof collection.mediaThumbnails[url] === 'string') {
    const t = collection.mediaThumbnails[url];
    if (t) return t;
  }
  const meta = getMediaMetadataItem(url, collection);
  if (meta) {
    if (typeof meta.posterUrl === 'string' && meta.posterUrl) return meta.posterUrl;
    if (typeof meta.thumbnailUrl === 'string' && meta.thumbnailUrl) return meta.thumbnailUrl;
  }
  return null;
}

export function getMediaDuration(url: string, collection?: any): number | null {
  const meta = getMediaMetadataItem(url, collection);
  if (meta && typeof meta.duration === 'number' && isFinite(meta.duration) && meta.duration > 0) {
    return meta.duration;
  }
  return null;
}

export function formatVideoDuration(seconds?: number | null): string {
  if (!seconds || !isFinite(seconds) || seconds <= 0) return '';
  const total = Math.round(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  if (hrs > 0) {
    return `${hrs}:${String(remMins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function getFilenameFromUrl(url: string, fallbackPrefix = 'midia', index = 0): string {
  try {
    const clean = url.split('?')[0].split('#')[0];
    const last = clean.split('/').pop();
    if (last && last.includes('.')) {
      return decodeURIComponent(last);
    }
  } catch {}
  return `${fallbackPrefix}-${index + 1}.jpg`;
}

function deriveQuickVideoPosterUrl(rawUrl?: string | null): string | null {
  const clean = String(rawUrl || '').trim();
  if (!clean) return null;
  const ytMatch = clean.match(
    /studio\.youtube\.com\/video\/([a-zA-Z0-9_-]{6,20})|(?:youtube(?:-nocookie)?\.com\/(?:(?:v|e(?:mbed)?|shorts|live)\/|.*[?&]v=)|youtu\.be\/)([a-zA-Z0-9_-]{6,20})/i
  );
  const ytId = ytMatch?.[1] || ytMatch?.[2];
  if (ytId) {
    return `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`;
  }
  const vimeoMatch = clean.match(
    /(?:vimeo\.com\/(?:video\/|manage\/videos\/|channels\/[^/]+\/|groups\/[^/]+\/videos\/|showcase\/[^/]+\/video\/)?|player\.vimeo\.com\/video\/)(\d{5,15})/i
  );
  if (vimeoMatch?.[1]) {
    return `https://vumbnail.com/${vimeoMatch[1]}.jpg`;
  }
  const driveApi = clean.match(/\/api\/drive-media\/([a-zA-Z0-9_-]{10,120})/);
  if (driveApi?.[1]) {
    return `https://lh3.googleusercontent.com/d/${encodeURIComponent(driveApi[1])}=w1200`;
  }
  if (/drive\.google\.com|docs\.google\.com|googleusercontent\.com/i.test(clean)) {
    const driveM =
      clean.match(/\/file\/d\/([a-zA-Z0-9_-]{10,120})/) ||
      clean.match(/\/d\/([a-zA-Z0-9_-]{10,120})/) ||
      clean.match(/[?&]id=([a-zA-Z0-9_-]{10,120})/);
    if (driveM?.[1]) {
      return `https://lh3.googleusercontent.com/d/${encodeURIComponent(driveM[1])}=w1200`;
    }
  }
  if (/^https?:\/\//i.test(clean) || clean.startsWith('/api/r2/') || clean.startsWith('/uploads/')) {
    return `/api/video-poster?url=${encodeURIComponent(clean)}`;
  }
  return null;
}

export function getSafeImageCoverUrl(collection?: any): string | null {
  if (!collection) return null;
  const meta = collection.mediaMetadata;

  if (collection.image) {
    if (!isVideoUrl(collection.image, meta)) {
      return collection.image;
    }
    const thumbForCover = getMediaThumbnailUrl(collection.image, collection);
    if (thumbForCover) return thumbForCover;
  }

  if (collection.videoCoverUrl && typeof collection.videoCoverUrl === 'string' && collection.videoCoverUrl.trim()) {
    return collection.videoCoverUrl.trim();
  }

  if (Array.isArray(collection.media)) {
    const firstPhoto = collection.media.find((u: string) => u && !isVideoUrl(u, meta));
    if (firstPhoto) return firstPhoto;

    for (const u of collection.media) {
      const thumb = getMediaThumbnailUrl(u, collection);
      if (thumb) return thumb;
    }
  }

  // Fallback to galleryVideos thumbnails (YouTube, Vimeo, Drive, custom poster, or direct frame)
  if (Array.isArray(collection.galleryVideos)) {
    for (const v of collection.galleryVideos) {
      if (!v) continue;
      if (v.posterUrl && typeof v.posterUrl === 'string' && v.posterUrl.trim()) {
        return v.posterUrl.trim();
      }
      const derived = deriveQuickVideoPosterUrl(v.url);
      if (derived) return derived;
    }
  }

  if (collection.coverMediaType === 'video' && collection.coverVideoUrl) {
    const derivedHero = deriveQuickVideoPosterUrl(collection.coverVideoUrl);
    if (derivedHero) return derivedHero;
  }

  if (collection.image && isVideoUrl(collection.image, meta)) {
    const derivedDirect = deriveQuickVideoPosterUrl(collection.image);
    if (derivedDirect) return derivedDirect;
  }

  if (Array.isArray(collection.media)) {
    for (const u of collection.media) {
      if (u && isVideoUrl(u, meta)) {
        const derivedMedia = deriveQuickVideoPosterUrl(u);
        if (derivedMedia) return derivedMedia;
      }
    }
  }

  return null;
}

export interface VideoThumbnailResult {
  thumbnailFile: File | null;
  duration: number;
  width: number;
  height: number;
}

/**
 * Extracts a crisp thumbnail image from a local video File directly in the browser.
 * Safely resolves even if the video codec cannot be decoded into canvas (e.g. HEVC/ProRes MOV).
 */
export async function extractVideoThumbnail(file: File): Promise<VideoThumbnailResult> {
  if (typeof document === 'undefined' || !isVideoFile(file)) {
    return { thumbnailFile: null, duration: 0, width: 0, height: 0 };
  }

  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;
    video.setAttribute('playsinline', '');
    video.setAttribute('muted', '');

    let settled = false;
    const finish = (result: VideoThumbnailResult) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeoutId);
      try {
        video.pause();
        video.removeAttribute('src');
        video.load();
      } catch {}
      try {
        URL.revokeObjectURL(objectUrl);
      } catch {}
      resolve(result);
    };

    const timeoutId = setTimeout(() => {
      finish({
        thumbnailFile: null,
        duration: isFinite(video.duration) ? video.duration : 0,
        width: video.videoWidth || 0,
        height: video.videoHeight || 0
      });
    }, 6500);

    const captureFrame = () => {
      if (settled) return;
      const vw = video.videoWidth || 0;
      const vh = video.videoHeight || 0;
      const duration = isFinite(video.duration) ? video.duration : 0;

      if (vw === 0 || vh === 0) {
        finish({ thumbnailFile: null, duration, width: 0, height: 0 });
        return;
      }

      try {
        const maxDim = 1280;
        let width = vw;
        let height = vh;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, width);
        canvas.height = Math.max(1, height);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          finish({ thumbnailFile: null, duration, width: vw, height: vh });
          return;
        }

        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

        const baseName = (file.name || 'video')
          .replace(/\.[^/.]+$/, '')
          .replace(/[^a-zA-Z0-9_\-]/g, '_') || 'video';

        canvas.toBlob(
          (blob) => {
            if (blob && blob.size > 0) {
              const thumbFile = new File([blob], `thumb_${baseName}.webp`, {
                type: 'image/webp',
                lastModified: Date.now()
              });
              finish({ thumbnailFile: thumbFile, duration, width: vw, height: vh });
            } else {
              canvas.toBlob(
                (jpgBlob) => {
                  const thumbFile =
                    jpgBlob && jpgBlob.size > 0
                      ? new File([jpgBlob], `thumb_${baseName}.jpg`, {
                          type: 'image/jpeg',
                          lastModified: Date.now()
                        })
                      : null;
                  finish({ thumbnailFile: thumbFile, duration, width: vw, height: vh });
                },
                'image/jpeg',
                0.88
              );
            }
          },
          'image/webp',
          0.88
        );
      } catch {
        finish({ thumbnailFile: null, duration, width: vw, height: vh });
      }
    };

    video.onloadedmetadata = () => {
      const dur = isFinite(video.duration) && video.duration > 0 ? video.duration : 0;
      const targetSeek = dur > 0 ? Math.min(1.2, Math.max(0.1, dur * 0.12)) : 0.1;
      try {
        video.currentTime = targetSeek;
      } catch {
        captureFrame();
      }
    };

    video.onseeked = () => {
      captureFrame();
    };

    video.onloadeddata = () => {
      // Fallback if seeked never fires on some browsers
      setTimeout(() => {
        if (!settled && video.readyState >= 2) {
          captureFrame();
        }
      }, 450);
    };

    video.onerror = () => {
      finish({ thumbnailFile: null, duration: 0, width: 0, height: 0 });
    };

    video.src = objectUrl;
    video.load();
  });
}

const CHUNK_THRESHOLD_BYTES = 15 * 1024 * 1024; // 15MB (keeps every HTTP request well under proxy 32MB limit)
const CHUNK_SIZE_BYTES = 8 * 1024 * 1024; // 8MB per chunk

function isHtmlPayload(rawText: string, contentType = ''): boolean {
  const ct = contentType.toLowerCase();
  if (ct.includes('text/html')) return true;
  const trimmed = (rawText || '').trim().toLowerCase();
  return trimmed.startsWith('<!doctype') || trimmed.startsWith('<html');
}

function sendXhrOnce(
  endpoint: string,
  body: FormData | string,
  headers: Record<string, string>,
  onProgress?: (loaded: number, total: number) => void,
  registerAbort?: (abortFn: () => void) => void
): Promise<{ status: number; data: any; isWarmupHtml: boolean; rawText: string }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', endpoint, true);
    Object.entries(headers).forEach(([k, v]) => xhr.setRequestHeader(k, v));

    if (registerAbort) {
      registerAbort(() => {
        try {
          xhr.abort();
        } catch {}
      });
    }

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(event.loaded, event.total);
      }
    };

    xhr.onload = () => {
      const rawText = xhr.responseText || '';
      const contentType = xhr.getResponseHeader('content-type') || '';
      const html = isHtmlPayload(rawText, contentType);
      let data: any = {};
      if (!html && rawText) {
        try {
          data = JSON.parse(rawText);
        } catch {
          data = {};
        }
      }
      resolve({
        status: xhr.status,
        data,
        isWarmupHtml: html || xhr.status === 502 || xhr.status === 503 || xhr.status === 504,
        rawText
      });
    };

    xhr.onerror = () => {
      reject(new Error('Erro de rede ao enviar arquivo para o servidor.'));
    };

    xhr.onabort = () => {
      reject(new Error('UPLOAD_CANCELLED'));
    };

    xhr.send(body);
  });
}

async function sendWithWarmupRetry(
  endpoint: string,
  buildBody: () => FormData | string,
  headers: Record<string, string>,
  onProgress?: (loaded: number, total: number) => void,
  registerAbort?: (abortFn: () => void) => void
): Promise<any> {
  const maxAttempts = 4;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const res = await sendXhrOnce(endpoint, buildBody(), headers, onProgress, registerAbort);

    if (res.status >= 200 && res.status < 300 && !res.isWarmupHtml && res.data && Object.keys(res.data).length > 0) {
      return res.data;
    }

    if (res.isWarmupHtml && attempt < maxAttempts) {
      await new Promise((r) => setTimeout(r, 1600 * attempt));
      continue;
    }

    if (res.status === 413) {
      throw new Error('Arquivo excede o limite aceito pelo servidor/proxy.');
    }

    if (res.isWarmupHtml) {
      throw new Error(
        'O servidor está reiniciando ou indisponível no momento. Aguarde alguns segundos e tente novamente.'
      );
    }

    const msg =
      res.data?.error ||
      `Falha no envio (${res.status > 0 ? `HTTP ${res.status}` : 'resposta inválida'}).`;
    throw new Error(msg);
  }
  throw new Error('Não foi possível concluir o envio. Tente novamente.');
}

export async function uploadFileWithProgress(
  endpoint: string,
  formData: FormData,
  onProgress?: (percent: number) => void,
  registerAbort?: (abortFn: () => void) => void
): Promise<any> {
  const maybeFile = formData.get('file');
  const isChunkable =
    endpoint === '/api/upload' &&
    maybeFile instanceof Blob &&
    maybeFile.size > CHUNK_THRESHOLD_BYTES;

  if (!isChunkable) {
    const result = await sendWithWarmupRetry(
      endpoint,
      () => formData,
      {},
      (loaded, total) => {
        if (onProgress && total > 0) {
          onProgress(Math.min(98, Math.max(1, Math.round((loaded / total) * 98))));
        }
      },
      registerAbort
    );
    if (onProgress) onProgress(100);
    return result;
  }

  // Automatic chunked upload for files > 15MB (bypasses proxy 32MB request cap)
  const file = maybeFile as Blob;
  const uploadFilename = (file as File).name || 'midia';
  const totalBytes = file.size;
  const totalChunks = Math.ceil(totalBytes / CHUNK_SIZE_BYTES);
  const uploadId = `chk_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  let cancelled = false;
  let innerAbort: (() => void) | null = null;

  if (registerAbort) {
    registerAbort(() => {
      cancelled = true;
      if (innerAbort) innerAbort();
    });
  }

  for (let i = 0; i < totalChunks; i++) {
    if (cancelled) throw new Error('UPLOAD_CANCELLED');
    const start = i * CHUNK_SIZE_BYTES;
    const end = Math.min(totalBytes, start + CHUNK_SIZE_BYTES);
    const slice = file.slice(start, end);

    await sendWithWarmupRetry(
      '/api/upload-chunk',
      () => {
        const fd = new FormData();
        fd.append('uploadId', uploadId);
        fd.append('chunkIndex', String(i));
        fd.append('chunk', slice, uploadFilename);
        return fd;
      },
      {},
      (loaded) => {
        if (onProgress) {
          const uploadedSoFar = start + Math.min(loaded, end - start);
          onProgress(Math.min(96, Math.max(1, Math.round((uploadedSoFar / totalBytes) * 96))));
        }
      },
      (fn) => {
        innerAbort = fn;
      }
    );
  }

  if (cancelled) throw new Error('UPLOAD_CANCELLED');
  if (onProgress) onProgress(97);

  const completed = await sendWithWarmupRetry(
    '/api/upload-complete',
    () =>
      JSON.stringify({
        uploadId,
        totalChunks,
        filename: uploadFilename,
        mimetype: file.type || 'application/octet-stream'
      }),
    { 'Content-Type': 'application/json' },
    undefined,
    (fn) => {
      innerAbort = fn;
    }
  );

  if (onProgress) onProgress(100);
  return completed;
}
