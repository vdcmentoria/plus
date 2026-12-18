import {
  DriveLowResJobStatus,
  ensureDriveAccessToken,
  getDriveAccessToken,
} from './googleDrive';

export interface ClientLowResQueueItem {
  mediaUrl: string;
  driveFileId: string;
  name?: string;
}

export interface ClientLowResSyncedEntry {
  mediaUrl: string;
  driveFileId: string;
  lowResDriveFileId: string;
  lowResUrl: string;
  lowResSizeBytes?: number;
  lowResWidth?: number;
  lowResHeight?: number;
}

interface InternalClientLowResJob {
  collectionId: string;
  collectionTitle: string;
  parentDriveFolderId: string;
  existingLowResFolderId?: string;
  ownerId?: string;
  ownerEmail?: string;
  status: 'queued' | 'running' | 'completed' | 'cancelled' | 'error';
  total: number;
  completed: number;
  skipped: number;
  failed: number;
  currentFileName?: string;
  lowResFolderId?: string;
  lowResFolderName?: string;
  usedFallbackFolder?: boolean;
  message?: string;
  error?: string;
  startedAt: string;
  updatedAt: string;
  finishedAt?: string;
  cancelled: boolean;
  queueItems: ClientLowResQueueItem[];
  syncedEntries: ClientLowResSyncedEntry[];
  unsavedEntries: ClientLowResSyncedEntry[];
}

type JobListener = (jobs: DriveLowResJobStatus[]) => void;

const clientJobs = new Map<string, InternalClientLowResJob>();
const pendingOrder: string[] = [];
const listeners = new Set<JobListener>();
let workerLoopActive = false;
let notifyTimer: number | null = null;
let unloadListenerAttached = false;

const MAX_DIMENSION = 1600;
const JPEG_QUALITY = 0.9;

function serializeJob(job: InternalClientLowResJob): DriveLowResJobStatus {
  return {
    collectionId: job.collectionId,
    collectionTitle: job.collectionTitle,
    status: job.status,
    total: job.total,
    completed: job.completed,
    skipped: job.skipped,
    failed: job.failed,
    currentFileName: job.currentFileName,
    lowResFolderId: job.lowResFolderId,
    lowResFolderName: job.lowResFolderName,
    usedFallbackFolder: job.usedFallbackFolder,
    message: job.message,
    error: job.error,
    startedAt: job.startedAt,
    updatedAt: job.updatedAt,
    finishedAt: job.finishedAt,
    syncedEntries: job.syncedEntries.slice(),
  };
}

export function getClientLowResJobs(): DriveLowResJobStatus[] {
  return Array.from(clientJobs.values()).map(serializeJob);
}

function emitNow() {
  if (notifyTimer !== null) {
    window.clearTimeout(notifyTimer);
    notifyTimer = null;
  }
  const snapshot = getClientLowResJobs();
  for (const fn of listeners) {
    try {
      fn(snapshot);
    } catch {}
  }
}

function scheduleEmit(immediate = false) {
  if (immediate) {
    emitNow();
    return;
  }
  if (notifyTimer !== null) return;
  notifyTimer = window.setTimeout(() => {
    notifyTimer = null;
    emitNow();
  }, 150);
}

export function subscribeClientLowResJobs(listener: JobListener): () => void {
  listeners.add(listener);
  try {
    listener(getClientLowResJobs());
  } catch {}
  return () => {
    listeners.delete(listener);
  };
}

function sanitizeLowResFilename(rawName: string | undefined, fallbackId: string): string {
  const clean = String(rawName || '')
    .replace(/[\r\n"\\/:*?<>|]+/g, '_')
    .trim();
  const base = clean ? clean.replace(/\.[^.]+$/, '') : `foto_${fallbackId.slice(0, 8)}`;
  return `${base.slice(0, 120)}.jpg`;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function isRetryableStatus(status: number, bodyText = ''): boolean {
  if (status === 429 || status === 500 || status === 502 || status === 503 || status === 504) {
    return true;
  }
  if (status === 403) {
    const lower = bodyText.toLowerCase();
    return (
      lower.includes('ratelimit') ||
      lower.includes('userratelimitexceeded') ||
      lower.includes('quota') ||
      lower.includes('backend')
    );
  }
  return false;
}

// ============================================================================
// MULTI-CORE WEB WORKER POOL (OffscreenCanvas + createImageBitmap)
// Runs image decoding, high-quality 1600px downscaling, and JPEG encoding
// across the user's CPU cores without blocking the browser UI thread.
// ============================================================================
const RESIZE_WORKER_SOURCE = `
self.onmessage = async (event) => {
  const { id, buffer, mimeType, maxDim, quality } = event.data;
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
    let targetW = srcW;
    let targetH = srcH;

    if (srcW > maxDim || srcH > maxDim) {
      if (srcW >= srcH) {
        targetW = maxDim;
        targetH = Math.max(1, Math.round((srcH * maxDim) / srcW));
      } else {
        targetH = maxDim;
        targetW = Math.max(1, Math.round((srcW * maxDim) / srcH));
      }
    }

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

    const outBlob = await canvas.convertToBlob({ type: 'image/jpeg', quality });
    const outBuffer = await outBlob.arrayBuffer();
    self.postMessage(
      { id, ok: true, buffer: outBuffer, width: targetW, height: targetH },
      [outBuffer]
    );
  } catch (err) {
    self.postMessage({
      id,
      ok: false,
      error: (err && err.message) ? String(err.message) : 'Resize failed',
    });
  }
};
`;

interface ResizeResult {
  buffer: ArrayBuffer;
  width: number;
  height: number;
}

class ClientImageResizePool {
  private workers: Worker[] = [];
  private idleWorkers: Worker[] = [];
  private workerUrl: string | null = null;
  private nextTaskId = 1;
  private pending = new Map<
    number,
    {
      resolve: (res: ResizeResult) => void;
      reject: (err: Error) => void;
      worker: Worker;
    }
  >();
  private waitQueue: Array<() => void> = [];
  private supported: boolean;

  constructor(poolSize: number) {
    this.supported =
      typeof Worker !== 'undefined' &&
      typeof OffscreenCanvas !== 'undefined' &&
      typeof createImageBitmap === 'function';

    if (this.supported) {
      try {
        const blob = new Blob([RESIZE_WORKER_SOURCE], { type: 'application/javascript' });
        this.workerUrl = URL.createObjectURL(blob);
        for (let i = 0; i < poolSize; i++) {
          const w = new Worker(this.workerUrl);
          w.onmessage = (ev: MessageEvent) => this.handleMessage(w, ev);
          w.onerror = (err) => this.handleWorkerError(w, err);
          this.workers.push(w);
          this.idleWorkers.push(w);
        }
      } catch {
        this.supported = false;
        this.destroy();
      }
    }
  }

  private handleMessage(worker: Worker, ev: MessageEvent) {
    const data = ev.data;
    const task = this.pending.get(data?.id);
    if (!task) return;
    this.pending.delete(data.id);
    this.releaseWorker(worker);

    if (data?.ok && data.buffer instanceof ArrayBuffer) {
      task.resolve({
        buffer: data.buffer,
        width: Number(data.width || 0),
        height: Number(data.height || 0),
      });
    } else {
      task.reject(new Error(data?.error || 'Falha ao redimensionar imagem no navegador.'));
    }
  }

  private handleWorkerError(worker: Worker, err: ErrorEvent) {
    for (const [id, task] of this.pending.entries()) {
      if (task.worker === worker) {
        this.pending.delete(id);
        task.reject(new Error(err?.message || 'Erro no worker de imagem.'));
      }
    }
    this.releaseWorker(worker);
  }

  private releaseWorker(worker: Worker) {
    if (!this.workers.includes(worker)) return;
    this.idleWorkers.push(worker);
    const next = this.waitQueue.shift();
    if (next) next();
  }

  private async acquireWorker(): Promise<Worker> {
    if (this.idleWorkers.length > 0) {
      return this.idleWorkers.pop()!;
    }
    return new Promise((resolve) => {
      this.waitQueue.push(() => {
        resolve(this.idleWorkers.pop()!);
      });
    });
  }

  async resize(buffer: ArrayBuffer, mimeType: string): Promise<ResizeResult> {
    if (!this.supported || this.workers.length === 0) {
      return resizeOnMainThreadCanvas(buffer, mimeType);
    }

    const worker = await this.acquireWorker();
    const id = this.nextTaskId++;
    return new Promise<ResizeResult>((resolve, reject) => {
      this.pending.set(id, { resolve, reject, worker });
      try {
        worker.postMessage(
          {
            id,
            buffer,
            mimeType,
            maxDim: MAX_DIMENSION,
            quality: JPEG_QUALITY,
          },
          [buffer]
        );
      } catch (err: any) {
        this.pending.delete(id);
        this.releaseWorker(worker);
        reject(new Error(err?.message || 'Erro ao enviar imagem para processamento.'));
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
    this.idleWorkers = [];
    for (const [, task] of this.pending.entries()) {
      task.reject(new Error('Processamento encerrado.'));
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

async function resizeOnMainThreadCanvas(buffer: ArrayBuffer, mimeType: string): Promise<ResizeResult> {
  const srcBlob = new Blob([buffer], { type: mimeType || 'image/jpeg' });
  let srcW = 0;
  let srcH = 0;
  let drawable: ImageBitmap | HTMLImageElement;
  let cleanup: () => void = () => {};

  if (typeof createImageBitmap === 'function') {
    let bitmap: ImageBitmap;
    try {
      bitmap = await createImageBitmap(srcBlob, { imageOrientation: 'from-image' });
    } catch {
      bitmap = await createImageBitmap(srcBlob);
    }
    srcW = bitmap.width;
    srcH = bitmap.height;
    drawable = bitmap;
    cleanup = () => bitmap.close();
  } else {
    const objUrl = URL.createObjectURL(srcBlob);
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Falha ao decodificar imagem no navegador.'));
      el.src = objUrl;
    });
    srcW = img.naturalWidth || img.width;
    srcH = img.naturalHeight || img.height;
    drawable = img;
    cleanup = () => URL.revokeObjectURL(objUrl);
  }

  try {
    let targetW = srcW;
    let targetH = srcH;
    if (srcW > MAX_DIMENSION || srcH > MAX_DIMENSION) {
      if (srcW >= srcH) {
        targetW = MAX_DIMENSION;
        targetH = Math.max(1, Math.round((srcH * MAX_DIMENSION) / srcW));
      } else {
        targetH = MAX_DIMENSION;
        targetW = Math.max(1, Math.round((srcW * MAX_DIMENSION) / srcH));
      }
    }

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('Canvas 2D indisponível.');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(drawable, 0, 0, targetW, targetH);

    const outBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Falha ao gerar JPEG 1600px.'))),
        'image/jpeg',
        JPEG_QUALITY
      );
    });
    const outBuffer = await outBlob.arrayBuffer();
    return { buffer: outBuffer, width: targetW, height: targetH };
  } finally {
    cleanup();
  }
}

// ============================================================================
// GOOGLE DRIVE DIRECT BROWSER API HELPERS
// ============================================================================
async function setDriveAnyoneReaderClient(fileOrFolderId: string, token: string): Promise<boolean> {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const resp = await fetch(
        `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileOrFolderId)}/permissions?supportsAllDrives=true`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ role: 'reader', type: 'anyone' }),
        }
      );
      if (resp.ok) return true;
      const errTxt = await resp.text().catch(() => '');
      if (isRetryableStatus(resp.status, errTxt) && attempt < 2) {
        await sleep(600 * (attempt + 1) + Math.random() * 300);
        continue;
      }
      return false;
    } catch {
      if (attempt < 2) await sleep(500 * (attempt + 1));
    }
  }
  return false;
}

async function ensureLowResSubfolderClient(
  parentFolderId: string,
  collectionTitle: string,
  existingLowResFolderId: string | undefined,
  token: string
): Promise<{ folderId: string; folderName: string; usedFallbackFolder: boolean; folderIsPublic: boolean }> {
  // 1. Reuse saved low-res folder if still accessible & not trashed
  if (existingLowResFolderId) {
    try {
      const chk = await fetch(
        `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(existingLowResFolderId)}?supportsAllDrives=true&fields=id,name,trashed`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (chk.status === 401) throw new Error('DRIVE_TOKEN_EXPIRED');
      if (chk.ok) {
        const info: any = await chk.json();
        if (info?.id && !info?.trashed) {
          const folderIsPublic = await setDriveAnyoneReaderClient(String(info.id), token);
          return {
            folderId: String(info.id),
            folderName: String(info.name || 'fotos em baixa'),
            usedFallbackFolder: false,
            folderIsPublic,
          };
        }
      }
    } catch (err: any) {
      if (String(err?.message || '').includes('DRIVE_TOKEN_EXPIRED')) throw err;
    }
  }

  // 2. Look for existing "fotos em baixa" subfolder inside parentFolderId
  if (parentFolderId) {
    try {
      const q = `'${parentFolderId.replace(/'/g, "\\'")}' in parents and mimeType = 'application/vnd.google-apps.folder' and name = 'fotos em baixa' and trashed = false`;
      const searchResp = await fetch(
        `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=files(id,name)&supportsAllDrives=true&includeItemsFromAllDrives=true`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (searchResp.status === 401) throw new Error('DRIVE_TOKEN_EXPIRED');
      if (searchResp.ok) {
        const sData: any = await searchResp.json();
        if (Array.isArray(sData?.files) && sData.files[0]?.id) {
          const fid = String(sData.files[0].id);
          const folderIsPublic = await setDriveAnyoneReaderClient(fid, token);
          return { folderId: fid, folderName: 'fotos em baixa', usedFallbackFolder: false, folderIsPublic };
        }
      }
    } catch (err: any) {
      if (String(err?.message || '').includes('DRIVE_TOKEN_EXPIRED')) throw err;
    }

    // 3. Create "fotos em baixa" subfolder directly inside the gallery's Drive folder
    try {
      const createResp = await fetch(
        'https://www.googleapis.com/drive/v3/files?fields=id,name&supportsAllDrives=true',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            name: 'fotos em baixa',
            mimeType: 'application/vnd.google-apps.folder',
            parents: [parentFolderId],
          }),
        }
      );
      if (createResp.status === 401) throw new Error('DRIVE_TOKEN_EXPIRED');
      if (createResp.ok) {
        const created: any = await createResp.json();
        if (created?.id) {
          const fid = String(created.id);
          const folderIsPublic = await setDriveAnyoneReaderClient(fid, token);
          return { folderId: fid, folderName: 'fotos em baixa', usedFallbackFolder: false, folderIsPublic };
        }
      }
    } catch (err: any) {
      if (String(err?.message || '').includes('DRIVE_TOKEN_EXPIRED')) throw err;
    }
  }

  // 4. Fallback: create/reuse "fotos em baixa - <Título>" in My Drive
  const safeTitle = String(collectionTitle || 'Galeria').replace(/[\r\n"\\/]+/g, ' ').trim().slice(0, 70);
  const fallbackName = `fotos em baixa - ${safeTitle}`;
  try {
    const q = `mimeType = 'application/vnd.google-apps.folder' and name = '${fallbackName.replace(/'/g, "\\'")}' and trashed = false`;
    const sResp = await fetch(
      `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=files(id,name)`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    if (sResp.status === 401) throw new Error('DRIVE_TOKEN_EXPIRED');
    if (sResp.ok) {
      const sData: any = await sResp.json();
      if (Array.isArray(sData?.files) && sData.files[0]?.id) {
        const fid = String(sData.files[0].id);
        const folderIsPublic = await setDriveAnyoneReaderClient(fid, token);
        return { folderId: fid, folderName: fallbackName, usedFallbackFolder: true, folderIsPublic };
      }
    }
  } catch (err: any) {
    if (String(err?.message || '').includes('DRIVE_TOKEN_EXPIRED')) throw err;
  }

  const fbResp = await fetch('https://www.googleapis.com/drive/v3/files?fields=id,name', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: fallbackName,
      mimeType: 'application/vnd.google-apps.folder',
    }),
  });
  if (fbResp.status === 401) throw new Error('DRIVE_TOKEN_EXPIRED');
  if (!fbResp.ok) {
    const errText = await fbResp.text().catch(() => '');
    throw new Error(`Não foi possível criar a pasta "fotos em baixa" no Google Drive (${fbResp.status}): ${errText.slice(0, 120)}`);
  }
  const fbData: any = await fbResp.json();
  const fid = String(fbData.id);
  const folderIsPublic = await setDriveAnyoneReaderClient(fid, token);
  return { folderId: fid, folderName: fallbackName, usedFallbackFolder: true, folderIsPublic };
}

async function listExistingLowResFilesClient(folderId: string, token: string): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  try {
    const q = `'${folderId.replace(/'/g, "\\'")}' in parents and trashed = false`;
    let pageToken: string | undefined = undefined;
    for (let page = 0; page < 15; page++) {
      const url = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=nextPageToken,files(id,name)&pageSize=500&supportsAllDrives=true&includeItemsFromAllDrives=true${pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ''}`;
      const resp = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
      if (resp.status === 401) throw new Error('DRIVE_TOKEN_EXPIRED');
      if (!resp.ok) break;
      const data: any = await resp.json();
      for (const f of Array.isArray(data?.files) ? data.files : []) {
        if (f?.id && f?.name) {
          map.set(String(f.name).toLowerCase(), String(f.id));
        }
      }
      if (data?.nextPageToken) pageToken = String(data.nextPageToken);
      else break;
    }
  } catch (err: any) {
    if (String(err?.message || '').includes('DRIVE_TOKEN_EXPIRED')) throw err;
  }
  return map;
}

async function downloadOriginalDriveImageClient(
  fileId: string,
  token: string
): Promise<{ buffer: ArrayBuffer; mimeType: string }> {
  const fid = encodeURIComponent(fileId);

  // 1. Direct browser -> Google Drive API download (fastest, zero server traffic)
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const resp = await fetch(
        `https://www.googleapis.com/drive/v3/files/${fid}?alt=media&supportsAllDrives=true`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      if (resp.status === 401) throw new Error('DRIVE_TOKEN_EXPIRED');
      const ctype = (resp.headers.get('content-type') || '').toLowerCase();
      if (resp.ok && !ctype.includes('text/html') && !ctype.includes('application/json')) {
        const buffer = await resp.arrayBuffer();
        if (buffer.byteLength > 0) {
          return { buffer, mimeType: ctype.split(';')[0] || 'image/jpeg' };
        }
      }
      if (isRetryableStatus(resp.status) && attempt < 2) {
        await sleep(700 * (attempt + 1) + Math.random() * 400);
        continue;
      }
      // 403/404 may happen if folder is public-link imported under drive.file scope -> fall through to same-origin stream proxy
      break;
    } catch (err: any) {
      if (String(err?.message || '').includes('DRIVE_TOKEN_EXPIRED')) throw err;
      if (attempt < 2) {
        await sleep(600 * (attempt + 1));
        continue;
      }
      break;
    }
  }

  // 2. Fallback: pure byte-stream proxy via same-origin /api/drive-media (zero server image processing)
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const resp = await fetch(`/api/drive-media/${fid}`);
      const ctype = (resp.headers.get('content-type') || '').toLowerCase();
      if (resp.ok && !ctype.includes('text/html') && !ctype.includes('application/json')) {
        const buffer = await resp.arrayBuffer();
        if (buffer.byteLength > 0) {
          return { buffer, mimeType: ctype.split(';')[0] || 'image/jpeg' };
        }
      }
      if (isRetryableStatus(resp.status) && attempt < 1) {
        await sleep(800);
        continue;
      }
    } catch {}
  }

  throw new Error('Falha ao baixar imagem original do Google Drive.');
}

async function uploadLowResJpegClient(
  jpegBuffer: ArrayBuffer,
  fileName: string,
  folderId: string,
  token: string,
  folderIsPublic: boolean
): Promise<string> {
  const boundary = `frameplus_client_lowres_${Math.random().toString(36).slice(2)}_${Date.now()}`;
  const metadataPart = JSON.stringify({
    name: fileName,
    parents: [folderId],
    mimeType: 'image/jpeg',
  });
  const bodyBlob = new Blob([
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadataPart}\r\n--${boundary}\r\nContent-Type: image/jpeg\r\n\r\n`,
    jpegBuffer,
    `\r\n--${boundary}--`,
  ]);

  let lastErr = 'Upload para Drive falhou.';
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const resp = await fetch(
        'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&supportsAllDrives=true&fields=id,name',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': `multipart/related; boundary=${boundary}`,
          },
          body: bodyBlob,
        }
      );
      if (resp.status === 401) {
        throw new Error('DRIVE_TOKEN_EXPIRED');
      }
      if (!resp.ok) {
        const errTxt = await resp.text().catch(() => '');
        lastErr = `Upload para Drive falhou (${resp.status}): ${errTxt.slice(0, 120)}`;
        if (isRetryableStatus(resp.status, errTxt) && attempt < 3) {
          await sleep(900 * Math.pow(2, attempt) + Math.random() * 500);
          continue;
        }
        throw new Error(lastErr);
      }
      const parsed: any = await resp.json();
      const newId = String(parsed?.id || '');
      if (!newId) throw new Error('Drive não retornou ID do arquivo em baixa.');
      if (!folderIsPublic) {
        await setDriveAnyoneReaderClient(newId, token);
      }
      return newId;
    } catch (err: any) {
      if (String(err?.message || '').includes('DRIVE_TOKEN_EXPIRED')) throw err;
      lastErr = err?.message || lastErr;
      if (attempt < 3) {
        await sleep(900 * Math.pow(2, attempt) + Math.random() * 400);
        continue;
      }
      throw err;
    }
  }
  throw new Error(lastErr);
}

// ============================================================================
// SERVER METADATA PERSISTENCE (Batch save only — ZERO server CPU processing)
// ============================================================================
async function flushJobProgressToServer(job: InternalClientLowResJob, keepalive = false): Promise<void> {
  if (!job.lowResFolderId && job.unsavedEntries.length === 0) return;
  const batch = job.unsavedEntries.splice(0, job.unsavedEntries.length);
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (job.ownerId) headers['x-user-id'] = job.ownerId;
    if (job.ownerEmail) headers['x-user-email'] = job.ownerEmail;
    await fetch('/api/drive/low-res-jobs/save-progress', {
      method: 'POST',
      headers,
      keepalive,
      body: JSON.stringify({
        collectionId: job.collectionId,
        lowResFolderId: job.lowResFolderId,
        lowResFolderName: job.lowResFolderName,
        entries: batch,
      }),
    });
  } catch {
    // Re-queue unsaved entries on transient network failure so next flush retries them
    if (!keepalive && batch.length > 0) {
      job.unsavedEntries.unshift(...batch);
    }
  }
}

function attachUnloadGuard() {
  if (unloadListenerAttached || typeof window === 'undefined') return;
  unloadListenerAttached = true;

  window.addEventListener('pagehide', () => {
    for (const job of clientJobs.values()) {
      if (job.unsavedEntries.length > 0 || (job.status === 'running' && job.lowResFolderId)) {
        void flushJobProgressToServer(job, true);
      }
    }
  });

  window.addEventListener('beforeunload', (e) => {
    let hasRunning = false;
    for (const job of clientJobs.values()) {
      if (job.unsavedEntries.length > 0) {
        void flushJobProgressToServer(job, true);
      }
      if (job.status === 'running' || job.status === 'queued') {
        hasRunning = true;
      }
    }
    if (hasRunning) {
      e.preventDefault();
      e.returnValue = '';
    }
  });
}

// ============================================================================
// MAIN PARALLEL QUEUE ENGINE (Uses full user CPU cores via Web Worker pool)
// ============================================================================
async function runClientQueueLoop() {
  if (workerLoopActive) return;
  workerLoopActive = true;

  const cores = typeof navigator !== 'undefined' && navigator.hardwareConcurrency
    ? navigator.hardwareConcurrency
    : 4;
  // Use up to all available user CPU cores for resizing (capped at 12 workers for memory safety)
  const resizePoolSize = Math.max(2, Math.min(12, cores));
  // Concurrent download -> resize -> upload pipelines (balanced for fast Drive throughput + full CPU saturation)
  const pipelineConcurrency = Math.max(4, Math.min(8, cores));

  const resizePool = new ClientImageResizePool(resizePoolSize);

  try {
    while (pendingOrder.length > 0) {
      const colId = pendingOrder.shift()!;
      const job = clientJobs.get(colId);
      if (!job || job.cancelled || job.status === 'cancelled') continue;

      job.status = 'running';
      job.updatedAt = new Date().toISOString();
      job.message = 'Preparando pasta "fotos em baixa" no Google Drive...';
      scheduleEmit(true);

      let tokenExpiredError: Error | null = null;

      try {
        const getActiveToken = () => getDriveAccessToken() || '';
        const initialToken = getActiveToken();
        if (!initialToken) {
          throw new Error('Conecte sua conta do Google Drive para gerar as amostras leves.');
        }

        const folderInfo = await ensureLowResSubfolderClient(
          job.parentDriveFolderId,
          job.collectionTitle,
          job.existingLowResFolderId,
          initialToken
        );

        job.lowResFolderId = folderInfo.folderId;
        job.lowResFolderName = folderInfo.folderName;
        job.usedFallbackFolder = folderInfo.usedFallbackFolder;
        job.updatedAt = new Date().toISOString();
        scheduleEmit(true);
        await flushJobProgressToServer(job);

        const existingByName = await listExistingLowResFilesClient(folderInfo.folderId, initialToken);

        let nextIndex = 0;
        let lastFlushAt = Date.now();

        const processWorkerSlot = async () => {
          while (true) {
            if (job.cancelled || tokenExpiredError) return;
            const myIndex = nextIndex++;
            if (myIndex >= job.queueItems.length) return;

            const item = job.queueItems[myIndex];
            const outFileName = sanitizeLowResFilename(item.name, item.driveFileId);
            job.currentFileName = item.name || outFileName;
            job.updatedAt = new Date().toISOString();
            scheduleEmit(false);

            const token = getActiveToken() || initialToken;

            // Fast reuse if already uploaded inside "fotos em baixa"
            const existingLowId = existingByName.get(outFileName.toLowerCase());
            if (existingLowId) {
              if (!folderInfo.folderIsPublic) {
                await setDriveAnyoneReaderClient(existingLowId, token);
              }
              const synced: ClientLowResSyncedEntry = {
                mediaUrl: item.mediaUrl,
                driveFileId: item.driveFileId,
                lowResDriveFileId: existingLowId,
                lowResUrl: `https://lh3.googleusercontent.com/d/${encodeURIComponent(existingLowId)}=w1600`,
              };
              job.syncedEntries.push(synced);
              job.unsavedEntries.push(synced);
              job.completed += 1;
              job.skipped += 1;
              job.message = `Sincronizando amostras leves (${job.completed}/${job.total})...`;
              job.updatedAt = new Date().toISOString();
              scheduleEmit(false);

              if (job.unsavedEntries.length >= 12 || Date.now() - lastFlushAt >= 4000) {
                lastFlushAt = Date.now();
                void flushJobProgressToServer(job);
              }
              continue;
            }

            try {
              const { buffer: rawBuffer, mimeType } = await downloadOriginalDriveImageClient(
                item.driveFileId,
                token
              );
              if (job.cancelled || tokenExpiredError) return;

              const resized = await resizePool.resize(rawBuffer, mimeType);
              if (job.cancelled || tokenExpiredError) return;

              const uploadedLowId = await uploadLowResJpegClient(
                resized.buffer,
                outFileName,
                folderInfo.folderId,
                token,
                folderInfo.folderIsPublic
              );
              existingByName.set(outFileName.toLowerCase(), uploadedLowId);

              const synced: ClientLowResSyncedEntry = {
                mediaUrl: item.mediaUrl,
                driveFileId: item.driveFileId,
                lowResDriveFileId: uploadedLowId,
                lowResUrl: `https://lh3.googleusercontent.com/d/${encodeURIComponent(uploadedLowId)}=w1600`,
                lowResSizeBytes: resized.buffer.byteLength,
                lowResWidth: resized.width,
                lowResHeight: resized.height,
              };
              job.syncedEntries.push(synced);
              job.unsavedEntries.push(synced);
              job.completed += 1;
              job.message = `Sincronizando amostras leves (${job.completed}/${job.total})...`;
              job.updatedAt = new Date().toISOString();
              scheduleEmit(false);

              if (job.unsavedEntries.length >= 6 || Date.now() - lastFlushAt >= 4000) {
                lastFlushAt = Date.now();
                void flushJobProgressToServer(job);
              }
            } catch (itemErr: any) {
              if (String(itemErr?.message || '').includes('DRIVE_TOKEN_EXPIRED')) {
                tokenExpiredError = new Error(
                  'Sua autorização do Google Drive expirou durante o processo. Clique no botão novamente para continuar de onde parou.'
                );
                return;
              }
              job.failed += 1;
              job.updatedAt = new Date().toISOString();
              scheduleEmit(false);
              console.warn(`[ClientLowRes] Falha no item ${item.driveFileId}:`, itemErr?.message || itemErr);
            }
          }
        };

        const activeSlots = Math.min(pipelineConcurrency, Math.max(1, job.queueItems.length));
        await Promise.all(Array.from({ length: activeSlots }, () => processWorkerSlot()));

        // Flush any remaining synced entries before finalizing
        await flushJobProgressToServer(job);

        if (tokenExpiredError) {
          throw tokenExpiredError;
        }

        if (job.cancelled) {
          job.status = 'cancelled';
          job.message = `Pausado em ${job.completed}/${job.total} fotos. As fotos já geradas foram salvas.`;
        } else {
          job.status = 'completed';
          job.message =
            job.failed > 0
              ? `${job.completed} amostras leves prontas (${job.failed} com falha).`
              : `${job.completed} amostras leves (1600px) prontas na pasta "${folderInfo.folderName}"!`;
        }
        job.currentFileName = undefined;
        job.finishedAt = new Date().toISOString();
        job.updatedAt = job.finishedAt;
        scheduleEmit(true);
      } catch (jobErr: any) {
        await flushJobProgressToServer(job);
        const rawMsg = String(jobErr?.message || '');
        job.status = 'error';
        job.error = rawMsg.includes('DRIVE_TOKEN_EXPIRED')
          ? 'Sua autorização do Google Drive expirou. Clique no botão novamente para continuar de onde parou.'
          : rawMsg || 'Erro ao gerar amostras leves no Google Drive.';
        job.message = job.error;
        job.currentFileName = undefined;
        job.finishedAt = new Date().toISOString();
        job.updatedAt = job.finishedAt;
        scheduleEmit(true);
      }
    }
  } finally {
    resizePool.destroy();
    workerLoopActive = false;
  }
}

export async function startClientDriveLowResJob(
  collectionId: string,
  options: {
    collectionTitle?: string;
    driveFolderId?: string;
    existingLowResFolderId?: string;
    lowResFolderName?: string;
    items: ClientLowResQueueItem[];
    ownerId?: string;
    ownerEmail?: string;
  }
): Promise<DriveLowResJobStatus> {
  attachUnloadGuard();

  const colId = String(collectionId || '').trim();
  if (!colId) {
    throw new Error('ID da galeria inválido.');
  }

  const existing = clientJobs.get(colId);
  if (existing && (existing.status === 'running' || existing.status === 'queued')) {
    return serializeJob(existing);
  }

  // Ensure valid OAuth token while inside user click gesture
  const token = await ensureDriveAccessToken();
  if (!token) {
    throw new Error('Conecte sua conta do Google Drive para gerar as amostras leves.');
  }

  const queueItems = Array.isArray(options.items) ? options.items.filter((it) => it?.driveFileId && it?.mediaUrl) : [];
  const nowIso = new Date().toISOString();

  if (queueItems.length === 0) {
    const completedJob: InternalClientLowResJob = {
      collectionId: colId,
      collectionTitle: options.collectionTitle || 'Galeria',
      parentDriveFolderId: options.driveFolderId || '',
      existingLowResFolderId: options.existingLowResFolderId,
      ownerId: options.ownerId,
      ownerEmail: options.ownerEmail,
      status: 'completed',
      total: 0,
      completed: 0,
      skipped: 0,
      failed: 0,
      lowResFolderId: options.existingLowResFolderId,
      lowResFolderName: options.lowResFolderName || 'fotos em baixa',
      message: 'Todas as fotos desta galeria já possuem amostra leve (1600px) gerada!',
      startedAt: nowIso,
      updatedAt: nowIso,
      finishedAt: nowIso,
      cancelled: false,
      queueItems: [],
      syncedEntries: [],
      unsavedEntries: [],
    };
    clientJobs.set(colId, completedJob);
    scheduleEmit(true);
    return serializeJob(completedJob);
  }

  const job: InternalClientLowResJob = {
    collectionId: colId,
    collectionTitle: options.collectionTitle || 'Galeria',
    parentDriveFolderId: options.driveFolderId || '',
    existingLowResFolderId: options.existingLowResFolderId,
    ownerId: options.ownerId,
    ownerEmail: options.ownerEmail,
    status: 'queued',
    total: queueItems.length,
    completed: 0,
    skipped: 0,
    failed: 0,
    lowResFolderId: options.existingLowResFolderId,
    lowResFolderName: options.lowResFolderName || 'fotos em baixa',
    message: `Preparando ${queueItems.length} amostras leves (1600px)...`,
    startedAt: nowIso,
    updatedAt: nowIso,
    cancelled: false,
    queueItems,
    syncedEntries: [],
    unsavedEntries: [],
  };

  clientJobs.set(colId, job);
  if (!pendingOrder.includes(colId)) {
    pendingOrder.push(colId);
  }
  scheduleEmit(true);
  void runClientQueueLoop();

  return serializeJob(job);
}

export function cancelClientDriveLowResJob(collectionId: string): void {
  const colId = String(collectionId || '').trim();
  const job = clientJobs.get(colId);
  if (!job) return;
  job.cancelled = true;
  if (job.status === 'queued') {
    job.status = 'cancelled';
    job.finishedAt = new Date().toISOString();
    job.updatedAt = job.finishedAt;
    job.message = 'Geração de amostras leves pausada.';
  } else if (job.status === 'running') {
    job.message = 'Pausando e salvando progresso...';
    job.updatedAt = new Date().toISOString();
  }
  scheduleEmit(true);
}

export function dismissClientDriveLowResJob(collectionId: string): void {
  const colId = String(collectionId || '').trim();
  const job = clientJobs.get(colId);
  if (job && job.status !== 'running' && job.status !== 'queued') {
    clientJobs.delete(colId);
    scheduleEmit(true);
  }
}
