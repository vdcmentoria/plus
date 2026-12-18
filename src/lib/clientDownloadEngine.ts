import JSZip from 'jszip';
import { extractDriveFileIdFromUrl, getDriveAccessToken } from './googleDrive';

export interface BatchDownloadItem {
  url: string;
  fileName: string;
  isVideo: boolean;
  driveFileId?: string | null;
}

export interface BatchDownloadProgress {
  completed: number;
  total: number;
  percent: number;
  currentFile: string;
  phase: 'downloading' | 'packaging' | 'done';
}

// ============================================================================
// MULTI-CORE CLIENT IMAGE RESIZE WORKER POOL
// Uses all available client CPU cores (OffscreenCanvas + createImageBitmap)
// so resizing never blocks gallery scrolling or UI responsiveness.
// ============================================================================
const DOWNLOAD_RESIZE_WORKER_SRC = `
self.onmessage = async (event) => {
  const { id, buffer, mimeType, targetPx, quality } = event.data;
  try {
    const srcBlob = new Blob([buffer], { type: mimeType || 'image/jpeg' });
    let bitmap;
    try {
      bitmap = await createImageBitmap(srcBlob, { imageOrientation: 'from-image' });
    } catch {
      bitmap = await createImageBitmap(srcBlob);
    }

    const srcW = bitmap.width;
    const srcH = bitmap.height;
    const longestSide = Math.max(srcW, srcH);

    if (!targetPx || longestSide <= targetPx) {
      bitmap.close();
      self.postMessage({ id, ok: true, unchanged: true, buffer }, [buffer]);
      return;
    }

    const ratio = targetPx / longestSide;
    const targetW = Math.max(1, Math.round(srcW * ratio));
    const targetH = Math.max(1, Math.round(srcH * ratio));

    const canvas = new OffscreenCanvas(targetW, targetH);
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) {
      bitmap.close();
      throw new Error('OffscreenCanvas 2D context unavailable');
    }
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bitmap, 0, 0, targetW, targetH);
    bitmap.close();

    const outBlob = await canvas.convertToBlob({ type: 'image/jpeg', quality: quality || 0.94 });
    const outBuffer = await outBlob.arrayBuffer();
    self.postMessage({ id, ok: true, unchanged: false, buffer: outBuffer }, [outBuffer]);
  } catch (err) {
    self.postMessage({
      id,
      ok: false,
      error: (err && err.message) ? String(err.message) : 'Worker resize failed',
    });
  }
};
`;

class DownloadResizeWorkerPool {
  private workers: Worker[] = [];
  private idle: Worker[] = [];
  private workerUrl: string | null = null;
  private nextId = 1;
  private pending = new Map<
    number,
    { resolve: (buf: ArrayBuffer) => void; reject: (err: Error) => void; worker: Worker }
  >();
  private waitQueue: Array<() => void> = [];
  private supported: boolean;

  constructor(poolSize: number) {
    this.supported =
      typeof Worker !== 'undefined' &&
      typeof OffscreenCanvas !== 'undefined' &&
      typeof createImageBitmap === 'function';

    if (this.supported && poolSize > 0) {
      try {
        const blob = new Blob([DOWNLOAD_RESIZE_WORKER_SRC], { type: 'application/javascript' });
        this.workerUrl = URL.createObjectURL(blob);
        for (let i = 0; i < poolSize; i++) {
          const w = new Worker(this.workerUrl);
          w.onmessage = (ev: MessageEvent) => this.onMsg(w, ev);
          w.onerror = (err) => this.onErr(w, err);
          this.workers.push(w);
          this.idle.push(w);
        }
      } catch {
        this.supported = false;
        this.destroy();
      }
    }
  }

  private onMsg(worker: Worker, ev: MessageEvent) {
    const data = ev.data;
    const task = this.pending.get(data?.id);
    if (!task) return;
    this.pending.delete(data.id);
    this.release(worker);

    if (data?.ok && data.buffer instanceof ArrayBuffer) {
      task.resolve(data.buffer);
    } else {
      task.reject(new Error(data?.error || 'Falha ao redimensionar imagem.'));
    }
  }

  private onErr(worker: Worker, err: ErrorEvent) {
    for (const [id, task] of this.pending.entries()) {
      if (task.worker === worker) {
        this.pending.delete(id);
        task.reject(new Error(err?.message || 'Erro no worker de download.'));
      }
    }
    this.release(worker);
  }

  private release(worker: Worker) {
    if (!this.workers.includes(worker)) return;
    this.idle.push(worker);
    const next = this.waitQueue.shift();
    if (next) next();
  }

  private async acquire(): Promise<Worker> {
    if (this.idle.length > 0) return this.idle.pop()!;
    return new Promise((resolve) => {
      this.waitQueue.push(() => resolve(this.idle.pop()!));
    });
  }

  async resize(buffer: ArrayBuffer, mimeType: string, targetPx: number): Promise<ArrayBuffer> {
    if (!this.supported || this.workers.length === 0) {
      return resizeBufferMainThread(buffer, mimeType, targetPx);
    }
    const worker = await this.acquire();
    const id = this.nextId++;
    return new Promise<ArrayBuffer>((resolve, reject) => {
      this.pending.set(id, { resolve, reject, worker });
      try {
        worker.postMessage({ id, buffer, mimeType, targetPx, quality: 0.94 }, [buffer]);
      } catch (err: any) {
        this.pending.delete(id);
        this.release(worker);
        reject(new Error(err?.message || 'Erro ao enviar imagem para worker.'));
      }
    });
  }

  destroy() {
    for (const w of this.workers) {
      try {
        w.terminate();
      } catch {}
    }
    this.workers = [];
    this.idle = [];
    for (const [, task] of this.pending.entries()) {
      task.reject(new Error('Download encerrado.'));
    }
    this.pending.clear();
    this.waitQueue = [];
    if (this.workerUrl) {
      try {
        URL.revokeObjectURL(this.workerUrl);
      } catch {}
      this.workerUrl = null;
    }
  }
}

async function resizeBufferMainThread(
  buffer: ArrayBuffer,
  mimeType: string,
  targetPx: number
): Promise<ArrayBuffer> {
  const srcBlob = new Blob([buffer], { type: mimeType || 'image/jpeg' });
  const objUrl = URL.createObjectURL(srcBlob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Falha ao carregar imagem.'));
      el.src = objUrl;
    });
    const longestSide = Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height);
    if (longestSide <= targetPx) return buffer;

    const ratio = targetPx / longestSide;
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round((img.naturalWidth || img.width) * ratio));
    canvas.height = Math.max(1, Math.round((img.naturalHeight || img.height) * ratio));
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return buffer;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    const outBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Canvas toBlob failed'))), 'image/jpeg', 0.94);
    });
    return await outBlob.arrayBuffer();
  } finally {
    URL.revokeObjectURL(objUrl);
  }
}

function getOptimalConcurrency(mode: 'disk' | 'zip'): number {
  const cores =
    typeof navigator !== 'undefined' && navigator.hardwareConcurrency
      ? navigator.hardwareConcurrency
      : 4;
  const memGb =
    typeof navigator !== 'undefined' && (navigator as any).deviceMemory
      ? Number((navigator as any).deviceMemory)
      : 4;

  if (mode === 'disk') {
    // Disk streaming uses minimal RAM, so push higher concurrency to saturate client internet + CPU cores
    return Math.max(4, Math.min(10, Math.round(cores * 1.25)));
  }
  // ZIP keeps active buffers in client RAM until flushed — scale sensibly with cores & memory
  const memCap = memGb <= 2 ? 3 : memGb <= 4 ? 5 : 8;
  return Math.max(3, Math.min(memCap, cores));
}

function getZipChunkMaxBytes(): number {
  const memGb =
    typeof navigator !== 'undefined' && (navigator as any).deviceMemory
      ? Number((navigator as any).deviceMemory)
      : 4;
  const isMobile =
    typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');
  if (isMobile || memGb <= 2) return 220 * 1024 * 1024; // 220 MB per ZIP part on mobile
  if (memGb <= 4) return 420 * 1024 * 1024; // 420 MB per ZIP part on 4GB devices
  return 750 * 1024 * 1024; // 750 MB per ZIP part on 8GB+ desktops
}

function sanitizeZipBaseName(raw: string): string {
  return (
    String(raw || 'fotos')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9_-]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 60) || 'fotos'
  );
}

function makeUniqueFileName(rawName: string, usedNames: Set<string>): string {
  const clean = String(rawName || 'foto.jpg')
    .replace(/[\r\n\\/:*?"<>|]+/g, '_')
    .trim() || 'foto.jpg';
  const lower = clean.toLowerCase();
  if (!usedNames.has(lower)) {
    usedNames.add(lower);
    return clean;
  }
  const dotIdx = clean.lastIndexOf('.');
  const base = dotIdx > 0 ? clean.slice(0, dotIdx) : clean;
  const ext = dotIdx > 0 ? clean.slice(dotIdx) : '';
  let counter = 2;
  while (true) {
    const candidate = `${base} (${counter})${ext}`;
    if (!usedNames.has(candidate.toLowerCase())) {
      usedNames.add(candidate.toLowerCase());
      return candidate;
    }
    counter++;
  }
}

function triggerBlobDownload(blob: Blob, fileName: string) {
  const blobUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = fileName;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(blobUrl), 15000);
}

/**
 * Fetches a media Response directly from the fastest available source:
 * 1. Vault URLs -> /api/media-vault/:token?download=1
 * 2. Google Drive URLs -> direct browser -> Google Drive API when OAuth token exists,
 *    otherwise streaming /api/drive-media/:fileId (with optional ?w= for small/medium edge CDN speed)
 * 3. Public CDN/R2 URLs -> direct CORS fetch straight to client device FIRST (zero VPS bandwidth!),
 *    falling back to /api/download-media only if CORS is blocked.
 */
export async function fetchMediaResponseFast({
  url,
  fileName,
  driveFileId,
  clientEmail,
  targetPx = null,
  isVideo = false,
  signal,
}: {
  url: string;
  fileName: string;
  driveFileId?: string | null;
  clientEmail?: string;
  targetPx?: number | null;
  isVideo?: boolean;
  signal?: AbortSignal;
}): Promise<Response> {
  // 1. Vault-protected media
  if (url.startsWith('/api/media-vault/')) {
    const vaultUrl = `${url}${url.includes('?') ? '&' : '?'}download=1&filename=${encodeURIComponent(fileName)}&clientEmail=${encodeURIComponent(clientEmail || '')}`;
    const res = await fetch(vaultUrl, {
      headers: { 'X-Vault-Client': 'frame-vault-1' },
      signal,
    });
    if (!res.ok) throw new Error(`Download bloqueado ou indisponível (${res.status}).`);
    return res;
  }

  // 2. Google Drive media
  const resolvedDriveId = driveFileId || extractDriveFileIdFromUrl(url);
  if (resolvedDriveId) {
    const fid = encodeURIComponent(resolvedDriveId);
    const driveToken = getDriveAccessToken();

    // Direct Google Drive API download straight to client device when OAuth token is active (zero VPS!)
    if (driveToken && (!targetPx || isVideo)) {
      try {
        const directDriveRes = await fetch(
          `https://www.googleapis.com/drive/v3/files/${fid}?alt=media&supportsAllDrives=true`,
          {
            headers: { Authorization: `Bearer ${driveToken}` },
            signal,
          }
        );
        const ct = (directDriveRes.headers.get('content-type') || '').toLowerCase();
        if (directDriveRes.ok && !ct.includes('text/html') && !ct.includes('application/json')) {
          return directDriveRes;
        }
      } catch (err: any) {
        if (err?.name === 'AbortError') throw err;
      }
    }

    // Streaming proxy with optional ?w= for small/medium (Google Edge CDN, tiny payload, zero VPS CPU)
    const widthParam = !isVideo && targetPx && targetPx <= 2048 ? `&w=${targetPx}` : '';
    const driveProxyUrl = `/api/drive-media/${fid}?download=1&filename=${encodeURIComponent(fileName)}${widthParam}`;
    const res = await fetch(driveProxyUrl, { signal });
    if (!res.ok) throw new Error(`Falha ao baixar arquivo do Google Drive (${res.status}).`);
    return res;
  }

  // 3. Local/data/blob URLs
  if (url.startsWith('/') || url.startsWith('blob:') || url.startsWith('data:')) {
    const res = await fetch(url, { signal });
    if (!res.ok) throw new Error(`Falha ao baixar arquivo (${res.status}).`);
    return res;
  }

  // 4. Direct CDN/R2/HTTP URL -> try direct CORS fetch to client device FIRST (bypasses VPS 100%!)
  try {
    const directRes = await fetch(url, { mode: 'cors', signal });
    const ct = (directRes.headers.get('content-type') || '').toLowerCase();
    if (directRes.ok && !ct.includes('text/html')) {
      return directRes;
    }
  } catch (err: any) {
    if (err?.name === 'AbortError') throw err;
    // CORS not allowed on origin -> fall back to streaming proxy
  }

  const proxyUrl = `/api/download-media?url=${encodeURIComponent(url)}&filename=${encodeURIComponent(fileName)}`;
  const proxyRes = await fetch(proxyUrl, { signal });
  if (!proxyRes.ok) throw new Error(`Falha ao baixar mídia (${proxyRes.status}).`);
  return proxyRes;
}

async function fetchWithRetry(
  params: Parameters<typeof fetchMediaResponseFast>[0],
  maxAttempts = 3
): Promise<Response> {
  let lastErr: any = null;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    if (params.signal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }
    try {
      return await fetchMediaResponseFast(params);
    } catch (err: any) {
      if (err?.name === 'AbortError' || params.signal?.aborted) throw err;
      lastErr = err;
      if (attempt < maxAttempts - 1) {
        await new Promise((r) => window.setTimeout(r, 450 * (attempt + 1) + Math.random() * 250));
      }
    }
  }
  throw lastErr || new Error('Erro de rede ao baixar arquivo.');
}

/**
 * High-speed parallel batch downloader powered by the client's CPU cores, RAM, and bandwidth.
 * - With `directoryHandle` (Chrome/Edge desktop): streams/writes directly to disk in parallel (zero sleep, minimal RAM).
 * - Without `directoryHandle` (Safari/Firefox/Mobile): builds instant STORE ZIP part(s) in parallel with memory-safe chunking.
 */
export async function runClientBatchDownload({
  items,
  galleryTitle,
  targetPx,
  directoryHandle,
  clientEmail,
  signal,
  onProgress,
}: {
  items: BatchDownloadItem[];
  galleryTitle: string;
  targetPx: number | null;
  directoryHandle: any | null;
  clientEmail?: string;
  signal?: AbortSignal;
  onProgress?: (progress: BatchDownloadProgress) => void;
}): Promise<{ completed: number; failed: number; cancelled: boolean }> {
  const total = items.length;
  if (total === 0) return { completed: 0, failed: 0, cancelled: false };

  const cores =
    typeof navigator !== 'undefined' && navigator.hardwareConcurrency
      ? navigator.hardwareConcurrency
      : 4;
  const needClientResize = Boolean(targetPx && items.some((it) => !it.isVideo));
  const resizePool = needClientResize
    ? new DownloadResizeWorkerPool(Math.max(2, Math.min(10, cores)))
    : null;

  const usedNames = new Set<string>();
  const uniqueNames = items.map((it) => makeUniqueFileName(it.fileName, usedNames));

  let completed = 0;
  let failed = 0;
  let nextIndex = 0;
  let lastReportTs = 0;

  const report = (currentFile: string, phase: BatchDownloadProgress['phase'] = 'downloading', force = false) => {
    const now = Date.now();
    if (!force && now - lastReportTs < 90) return;
    lastReportTs = now;
    const pct = total > 0 ? Math.min(100, Math.round((completed / total) * 100)) : 100;
    onProgress?.({ completed, total, percent: pct, currentFile, phase });
  };

  report(uniqueNames[0] || '', 'downloading', true);

  try {
    if (directoryHandle) {
      // ======================================================================
      // MODE A: Direct-to-Disk Parallel Streaming (Desktop Chrome/Edge)
      // Uses max client bandwidth + multi-core worker resize + direct disk I/O
      // ======================================================================
      const concurrency = Math.min(getOptimalConcurrency('disk'), total);

      const worker = async () => {
        while (true) {
          if (signal?.aborted) return;
          const idx = nextIndex++;
          if (idx >= total) return;

          const item = items[idx];
          const safeFileName = uniqueNames[idx];
          report(safeFileName, 'downloading');

          try {
            const resp = await fetchWithRetry({
              url: item.url,
              fileName: safeFileName,
              driveFileId: item.driveFileId,
              clientEmail,
              targetPx: item.isVideo ? null : targetPx,
              isVideo: item.isVideo,
              signal,
            });
            if (signal?.aborted) return;

            const shouldResizeLocally = Boolean(!item.isVideo && targetPx && resizePool);

            // Fast path: stream directly from network to disk when no local resize is needed
            if (!shouldResizeLocally && resp.body && typeof resp.body.pipeTo === 'function') {
              try {
                const fileHandle = await directoryHandle.getFileHandle(safeFileName, { create: true });
                const writable = await fileHandle.createWritable();
                await resp.body.pipeTo(writable);
                completed++;
                report(safeFileName, 'downloading');
                continue;
              } catch (streamErr: any) {
                if (signal?.aborted || streamErr?.name === 'AbortError') return;
                // Fall through to buffer write if stream pipe fails
              }
            }

            const mimeType = (resp.headers.get('content-type') || 'image/jpeg').split(';')[0];
            let dataBuf = await resp.arrayBuffer();
            if (signal?.aborted) return;

            if (shouldResizeLocally && targetPx && resizePool) {
              try {
                dataBuf = await resizePool.resize(dataBuf, mimeType, targetPx);
              } catch {
                // Keep original bytes if resize fails on unusual format
              }
            }
            if (signal?.aborted) return;

            try {
              const fileHandle = await directoryHandle.getFileHandle(safeFileName, { create: true });
              const writable = await fileHandle.createWritable();
              await writable.write(dataBuf);
              await writable.close();
            } catch {
              triggerBlobDownload(new Blob([dataBuf], { type: mimeType }), safeFileName);
            }

            completed++;
            report(safeFileName, 'downloading');
          } catch (err: any) {
            if (signal?.aborted || err?.name === 'AbortError') return;
            failed++;
            completed++;
            console.warn(`[ClientDownload] Falha em ${safeFileName}:`, err?.message || err);
            report(safeFileName, 'downloading');
          }
        }
      };

      await Promise.all(Array.from({ length: concurrency }, () => worker()));
      report('', 'done', true);
      return { completed: completed - failed, failed, cancelled: Boolean(signal?.aborted) };
    }

    // ========================================================================
    // MODE B: Parallel Fast-STORE ZIP Download (Safari / Firefox / Mobile)
    // Memory-safe chunked ZIPs so even 750+ photo galleries never crash RAM
    // ========================================================================
    const concurrency = Math.min(getOptimalConcurrency('zip'), total);
    const maxChunkBytes = getZipChunkMaxBytes();
    const safeTitle = sanitizeZipBaseName(galleryTitle);

    let zip = new JSZip();
    let zipFileCount = 0;
    let zipAccumBytes = 0;
    let partNumber = 1;
    let flushLock: Promise<void> = Promise.resolve();

    const flushCurrentZip = async (isFinal: boolean) => {
      if (zipFileCount === 0) return;
      const zipToEmit = zip;
      const emitPart = partNumber;
      const hadMultipleParts = partNumber > 1 || !isFinal;

      zip = new JSZip();
      zipFileCount = 0;
      zipAccumBytes = 0;
      partNumber++;

      report(
        hadMultipleParts ? `Gerando pacote ZIP (parte ${emitPart})...` : 'Gerando arquivo ZIP...',
        'packaging',
        true
      );
      const blob = await zipToEmit.generateAsync({
        type: 'blob',
        compression: 'STORE',
      });
      const zipName = hadMultipleParts ? `${safeTitle}_parte${emitPart}.zip` : `${safeTitle}.zip`;
      triggerBlobDownload(blob, zipName);
      // Small breather so browser registers multiple part downloads cleanly
      if (!isFinal) {
        await new Promise((r) => window.setTimeout(r, 350));
      }
    };

    const enqueueFileIntoZip = async (fileName: string, buffer: ArrayBuffer) => {
      const prev = flushLock;
      let release!: () => void;
      flushLock = new Promise<void>((r) => {
        release = r;
      });
      await prev;
      try {
        if (signal?.aborted) return;
        // If adding this file would exceed safe RAM chunk and we already have files, flush first
        if (zipFileCount > 0 && zipAccumBytes + buffer.byteLength > maxChunkBytes) {
          await flushCurrentZip(false);
        }
        zip.file(fileName, buffer, { compression: 'STORE', binary: true });
        zipFileCount++;
        zipAccumBytes += buffer.byteLength;
      } finally {
        release();
      }
    };

    const worker = async () => {
      while (true) {
        if (signal?.aborted) return;
        const idx = nextIndex++;
        if (idx >= total) return;

        const item = items[idx];
        const safeFileName = uniqueNames[idx];
        report(safeFileName, 'downloading');

        try {
          const resp = await fetchWithRetry({
            url: item.url,
            fileName: safeFileName,
            driveFileId: item.driveFileId,
            clientEmail,
            targetPx: item.isVideo ? null : targetPx,
            isVideo: item.isVideo,
            signal,
          });
          if (signal?.aborted) return;

          const mimeType = (resp.headers.get('content-type') || 'image/jpeg').split(';')[0];
          let dataBuf = await resp.arrayBuffer();
          if (signal?.aborted) return;

          if (!item.isVideo && targetPx && resizePool) {
            try {
              dataBuf = await resizePool.resize(dataBuf, mimeType, targetPx);
            } catch {}
          }
          if (signal?.aborted) return;

          await enqueueFileIntoZip(safeFileName, dataBuf);
          completed++;
          report(safeFileName, 'downloading');
        } catch (err: any) {
          if (signal?.aborted || err?.name === 'AbortError') return;
          failed++;
          completed++;
          console.warn(`[ClientZip] Falha em ${safeFileName}:`, err?.message || err);
          report(safeFileName, 'downloading');
        }
      }
    };

    await Promise.all(Array.from({ length: concurrency }, () => worker()));
    await flushLock;

    if (!signal?.aborted) {
      await flushCurrentZip(true);
    }

    report('', 'done', true);
    return { completed: completed - failed, failed, cancelled: Boolean(signal?.aborted) };
  } finally {
    resizePool?.destroy();
  }
}

/**
 * Parallel fast-STORE ZIP builder for purchased / cart photos.
 */
export async function downloadItemsAsFastZip({
  items,
  zipFileName,
  clientEmail,
  onProgress,
}: {
  items: BatchDownloadItem[];
  zipFileName: string;
  clientEmail?: string;
  onProgress?: (percent: number) => void;
}): Promise<void> {
  const total = items.length;
  if (total === 0) return;

  const zip = new JSZip();
  const usedNames = new Set<string>();
  const uniqueNames = items.map((it) => makeUniqueFileName(it.fileName, usedNames));
  const concurrency = Math.min(getOptimalConcurrency('zip'), total);

  let nextIndex = 0;
  let completed = 0;
  onProgress?.(5);

  const worker = async () => {
    while (true) {
      const idx = nextIndex++;
      if (idx >= total) return;
      const item = items[idx];
      const safeName = uniqueNames[idx];
      try {
        const resp = await fetchWithRetry({
          url: item.url,
          fileName: safeName,
          driveFileId: item.driveFileId,
          clientEmail,
          isVideo: item.isVideo,
        });
        const buf = await resp.arrayBuffer();
        zip.file(safeName, buf, { compression: 'STORE', binary: true });
      } catch (err) {
        console.warn(`[PurchasedZip] Falha ao baixar ${safeName}:`, err);
      }
      completed++;
      onProgress?.(Math.min(92, Math.round((completed / total) * 87) + 5));
    }
  };

  await Promise.all(Array.from({ length: concurrency }, () => worker()));

  const content = await zip.generateAsync(
    { type: 'blob', compression: 'STORE' },
    (meta) => {
      onProgress?.(Math.min(99, Math.round(92 + meta.percent * 0.07)));
    }
  );
  triggerBlobDownload(content, zipFileName);
  onProgress?.(100);
}
