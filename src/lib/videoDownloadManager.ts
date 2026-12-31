import { useEffect, useState } from 'react';
import { sanitizeVideoSourceUrl } from './videoGallery';

export type VideoDownloadPhase =
  | 'analyzing'
  | 'rendering'
  | 'remuxing'
  | 'ready_to_save'
  | 'downloading'
  | 'done'
  | 'error'
  | 'cancelled';

export interface VideoDownloadJobState {
  id: string;
  serverJobId?: string;
  title: string;
  sourceUrl: string;
  posterUrl?: string;
  phase: VideoDownloadPhase;
  percent: number;
  etaSeconds: number | null;
  speedText: string;
  downloadedBytes: number;
  totalBytes: number | null;
  message: string;
  filename: string;
  qualityLabel?: string;
  downloadUrl?: string;
  fallbackProxyUrl?: string;
  fallbackUrl?: string;
  isDirect?: boolean;
  error?: string;
  startedAt: number;
  updatedAt: number;
  canPickLocation: boolean;
  savedViaPicker?: boolean;
  hasShareableBlob?: boolean;
}

type Listener = (jobs: VideoDownloadJobState[]) => void;

const jobsMap = new Map<string, VideoDownloadJobState>();
const pollTimers = new Map<string, number>();
const abortControllers = new Map<string, AbortController>();
const shareableBlobs = new Map<string, { blob: Blob; filename: string }>();
const listeners = new Set<Listener>();

const MOBILE_STREAM_BLOB_LIMIT_BYTES = 110 * 1024 * 1024; // 110 MB safe ceiling for mobile RAM

function isMobileDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /iPhone|iPad|iPod|Android|Mobile/i.test(navigator.userAgent || '');
}

function canUseSaveFilePicker(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof (window as any).showSaveFilePicker === 'function' &&
    !isMobileDevice()
  );
}

function notify() {
  const snapshot = Array.from(jobsMap.values()).sort((a, b) => b.startedAt - a.startedAt);
  listeners.forEach((fn) => fn(snapshot));
}

function updateJob(id: string, patch: Partial<VideoDownloadJobState>) {
  const existing = jobsMap.get(id);
  if (!existing) return;
  jobsMap.set(id, {
    ...existing,
    ...patch,
    updatedAt: Date.now(),
  });
  notify();
}

function clearPollTimer(id: string) {
  const timer = pollTimers.get(id);
  if (timer !== undefined) {
    window.clearInterval(timer);
    pollTimers.delete(id);
  }
}

function sanitizeLocalFilename(raw: string, fallback = 'video.mp4'): string {
  const clean = String(raw || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\\/:*?"<>|]+/g, ' ')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 80);
  if (!clean) return fallback;
  return /\.(mp4|mov|webm|m4v|mkv)$/i.test(clean) ? clean : `${clean}.mp4`;
}

export function formatBytesCompact(bytes?: number | null): string {
  if (!bytes || !Number.isFinite(bytes) || bytes <= 0) return '';
  if (bytes >= 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${Math.round(bytes)} B`;
}

export function formatEtaPortuguese(seconds?: number | null): string {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds) || seconds < 0) {
    return '';
  }
  const rounded = Math.ceil(seconds);
  if (rounded <= 1) return 'Quase pronto...';
  if (rounded < 60) return `~${rounded}s restantes`;
  const mins = Math.floor(rounded / 60);
  const secs = rounded % 60;
  if (mins < 60) {
    return secs > 0 ? `~${mins}m ${secs}s restantes` : `~${mins}min restantes`;
  }
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  return `~${hrs}h ${remMins}m restantes`;
}

function triggerNativeAnchorDownload(url: string, filename: string) {
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener noreferrer';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  window.setTimeout(() => {
    try {
      document.body.removeChild(a);
    } catch {}
  }, 500);
}

function startServerJobPolling(localId: string, serverJobId: string) {
  clearPollTimer(localId);

  const pollOnce = async () => {
    const current = jobsMap.get(localId);
    if (!current || current.phase === 'cancelled' || current.phase === 'done' || current.phase === 'error') {
      clearPollTimer(localId);
      return;
    }
    try {
      const resp = await fetch(`/api/video-download/status/${encodeURIComponent(serverJobId)}`, {
        cache: 'no-store',
      });
      if (!resp.ok) {
        clearPollTimer(localId);
        updateJob(localId, {
          phase: 'error',
          error: 'A preparação do vídeo expirou. Tente baixar novamente.',
          message: 'Preparação expirada.',
        });
        return;
      }
      const data: any = await resp.json();
      if (data.phase === 'cancelled') {
        clearPollTimer(localId);
        updateJob(localId, { phase: 'cancelled', message: 'Download cancelado.' });
        return;
      }
      if (data.phase === 'error') {
        clearPollTimer(localId);
        updateJob(localId, {
          phase: 'error',
          error: data.error || 'Não foi possível preparar o vídeo para download.',
          message: data.error || 'Erro ao preparar vídeo.',
          fallbackUrl: data.fallbackUrl || current.sourceUrl,
        });
        return;
      }
      if (data.phase === 'ready') {
        clearPollTimer(localId);
        const totalBytes = Number(data.fileSizeBytes || 0) || null;
        updateJob(localId, {
          phase: 'ready_to_save',
          percent: 100,
          etaSeconds: null,
          speedText: '',
          totalBytes,
          filename: data.filename || current.filename,
          qualityLabel: data.qualityLabel || current.qualityLabel || 'MP4 compatível com celular',
          downloadUrl: data.fileUrl || `/api/video-download/file/${encodeURIComponent(serverJobId)}`,
          isDirect: false,
          message: totalBytes
            ? `Pronto (${formatBytesCompact(totalBytes)})! Escolha onde salvar.`
            : 'Pronto! Escolha onde salvar.',
        });
        return;
      }

      const phaseMap: Record<string, VideoDownloadPhase> = {
        queued: 'analyzing',
        analyzing: 'analyzing',
        rendering: 'rendering',
        remuxing: 'remuxing',
      };
      const nextPhase = phaseMap[String(data.phase)] || 'rendering';
      const nextPct = Math.max(0, Math.min(99, Number(data.percent || 0)));
      updateJob(localId, {
        phase: nextPhase,
        percent: nextPct,
        etaSeconds: typeof data.etaSeconds === 'number' ? data.etaSeconds : null,
        speedText: String(data.speedText || ''),
        totalBytes: typeof data.fileSizeBytes === 'number' ? data.fileSizeBytes : current.totalBytes,
        qualityLabel: data.qualityLabel || current.qualityLabel,
        message:
          data.message ||
          (nextPhase === 'remuxing'
            ? 'Ajustando áudio e vídeo para tocar em qualquer celular...'
            : nextPhase === 'analyzing'
              ? 'Analisando vídeo na maior resolução compatível...'
              : 'Renderizando vídeo para download...'),
      });
    } catch {
      // Transient polling hiccup on mobile networks — keep retrying silently
    }
  };

  void pollOnce();
  const intervalId = window.setInterval(pollOnce, 900);
  pollTimers.set(localId, intervalId);
}

export async function startVideoBackgroundDownload(params: {
  url: string;
  title?: string;
  posterUrl?: string;
}): Promise<string> {
  const cleanUrl = sanitizeVideoSourceUrl(params.url);
  if (!cleanUrl) {
    throw new Error('URL de vídeo inválida.');
  }

  // Reuse an active job for the same URL if already running
  for (const job of jobsMap.values()) {
    if (
      job.sourceUrl === cleanUrl &&
      (job.phase === 'analyzing' ||
        job.phase === 'rendering' ||
        job.phase === 'remuxing' ||
        job.phase === 'ready_to_save' ||
        job.phase === 'downloading')
    ) {
      return job.id;
    }
  }

  const localId = `vdl_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const initialFilename = sanitizeLocalFilename(params.title || 'video');
  const job: VideoDownloadJobState = {
    id: localId,
    title: params.title?.trim() || 'Vídeo',
    sourceUrl: cleanUrl,
    posterUrl: params.posterUrl,
    phase: 'analyzing',
    percent: 2,
    etaSeconds: null,
    speedText: '',
    downloadedBytes: 0,
    totalBytes: null,
    message: 'Conectando ao vídeo...',
    filename: initialFilename,
    startedAt: Date.now(),
    updatedAt: Date.now(),
    canPickLocation: canUseSaveFilePicker(),
  };

  jobsMap.set(localId, job);
  notify();

  try {
    const resp = await fetch('/api/video-download/prepare', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        url: cleanUrl,
        title: params.title || '',
      }),
    });
    const data: any = await resp.json().catch(() => ({}));

    const latest = jobsMap.get(localId);
    if (!latest || latest.phase === 'cancelled') return localId;

    if (!resp.ok) {
      updateJob(localId, {
        phase: 'error',
        error: data?.error || 'Não foi possível preparar este vídeo para download.',
        message: data?.error || 'Erro ao preparar o vídeo.',
        fallbackUrl: data?.fallbackUrl || cleanUrl,
      });
      return localId;
    }

    if (data.mode === 'direct' && data.directUrl) {
      const sizeBytes = Number(data.fileSizeBytes || 0) || null;
      updateJob(localId, {
        phase: 'ready_to_save',
        percent: 100,
        etaSeconds: null,
        totalBytes: sizeBytes,
        filename: data.filename || initialFilename,
        qualityLabel: data.qualityLabel || 'Original',
        downloadUrl: data.directUrl,
        fallbackProxyUrl: data.fallbackProxyUrl,
        isDirect: true,
        message: sizeBytes
          ? `Pronto (${formatBytesCompact(sizeBytes)})! Baixa direto pela sua internet.`
          : 'Pronto! Escolha onde salvar para baixar direto pela sua internet.',
      });
      return localId;
    }

    if (data.mode === 'job' && data.jobId) {
      updateJob(localId, {
        serverJobId: data.jobId,
        filename: data.filename || initialFilename,
        phase: 'analyzing',
        percent: 4,
        message: 'Renderizando vídeo para download em MP4 universal...',
      });
      startServerJobPolling(localId, data.jobId);
      return localId;
    }

    updateJob(localId, {
      phase: 'error',
      error: 'Resposta inesperada ao preparar o download.',
      fallbackUrl: cleanUrl,
    });
  } catch (err: any) {
    const latest = jobsMap.get(localId);
    if (latest && latest.phase !== 'cancelled') {
      updateJob(localId, {
        phase: 'error',
        error: err?.message || 'Erro de conexão ao preparar o download.',
        message: 'Erro de conexão.',
        fallbackUrl: cleanUrl,
      });
    }
  }

  return localId;
}

export async function saveReadyVideoJob(localId: string, usePicker = true): Promise<void> {
  const job = jobsMap.get(localId);
  if (!job || !job.downloadUrl) return;
  if (job.phase === 'downloading') return;

  const targetUrl = job.downloadUrl;
  const filename = sanitizeLocalFilename(job.filename || job.title || 'video');
  const mobile = isMobileDevice();
  const knownTotal = job.totalBytes || 0;

  // 1. Desktop Chrome/Edge: native File System Access API (streams directly to disk — 0 MB RAM!)
  let fileHandle: any = null;
  if (usePicker && canUseSaveFilePicker()) {
    try {
      fileHandle = await (window as any).showSaveFilePicker({
        suggestedName: filename,
        types: [
          {
            description: 'Vídeo MP4',
            accept: { 'video/mp4': ['.mp4'] },
          },
        ],
      });
    } catch (pickerErr: any) {
      if (pickerErr?.name === 'AbortError') {
        // User cancelled the save dialog — keep job ready so they can try again
        return;
      }
      fileHandle = null;
    }
  }

  // 2. Huge files on mobile: hand directly to native browser downloader so mobile RAM never overflows
  if (mobile && knownTotal > MOBILE_STREAM_BLOB_LIMIT_BYTES) {
    triggerNativeAnchorDownload(
      job.isDirect ? targetUrl : `${targetUrl}${targetUrl.includes('?') ? '&' : '?'}dl=1`,
      filename
    );
    updateJob(localId, {
      phase: 'done',
      percent: 100,
      etaSeconds: null,
      speedText: '',
      message: 'Download iniciado no gerenciador do seu celular!',
    });
    return;
  }

  const controller = new AbortController();
  abortControllers.set(localId, controller);

  updateJob(localId, {
    phase: 'downloading',
    percent: 1,
    downloadedBytes: 0,
    etaSeconds: null,
    speedText: '',
    message: 'Iniciando download no seu dispositivo...',
    error: undefined,
  });

  const runStreamFetch = async (urlToFetch: string): Promise<boolean> => {
    const resp = await fetch(urlToFetch, {
      method: 'GET',
      signal: controller.signal,
    });
    if (!resp.ok || !resp.body) {
      throw new Error(`HTTP ${resp.status}`);
    }
    const ct = (resp.headers.get('content-type') || '').toLowerCase();
    if (ct.includes('text/html') || ct.includes('application/json')) {
      throw new Error('non_video_response');
    }

    const headerLen = Number(resp.headers.get('content-length') || 0);
    const totalBytes = headerLen > 0 ? headerLen : job.totalBytes || null;
    updateJob(localId, { totalBytes });

    // If desktop user picked exact location, stream straight to disk (zero memory overhead!)
    let writable: any = null;
    if (fileHandle) {
      writable = await fileHandle.createWritable();
    }

    const reader = resp.body.getReader();
    const chunks: Uint8Array[] = [];
    let received = 0;
    const startMs = Date.now();
    let lastEmitMs = 0;

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (!value) continue;

        if (writable) {
          await writable.write(value);
        } else {
          chunks.push(value);
        }
        received += value.byteLength;

        const now = Date.now();
        if (now - lastEmitMs >= 160) {
          lastEmitMs = now;
          const elapsedSec = Math.max(0.25, (now - startMs) / 1000);
          const bytesPerSec = received / elapsedSec;
          const speedText = `${formatBytesCompact(bytesPerSec)}/s`;
          const percent = totalBytes
            ? Math.min(99, Math.max(1, Math.round((received / totalBytes) * 100)))
            : Math.min(95, Math.round(10 + Math.log10(1 + received / (1024 * 1024)) * 38));
          const etaSeconds =
            totalBytes && bytesPerSec > 0 ? Math.max(1, (totalBytes - received) / bytesPerSec) : null;

          updateJob(localId, {
            phase: 'downloading',
            percent,
            downloadedBytes: received,
            totalBytes,
            speedText,
            etaSeconds,
            message: totalBytes
              ? `Baixando ${formatBytesCompact(received)} de ${formatBytesCompact(totalBytes)}`
              : `Baixando ${formatBytesCompact(received)}...`,
          });
        }
      }

      if (writable) {
        await writable.close();
        abortControllers.delete(localId);
        updateJob(localId, {
          phase: 'done',
          percent: 100,
          downloadedBytes: received,
          totalBytes: received,
          etaSeconds: null,
          speedText: '',
          savedViaPicker: true,
          message: `Vídeo salvo (${formatBytesCompact(received)})!`,
        });
        return true;
      }

      const blob = new Blob(chunks as BlobPart[], { type: 'video/mp4' });
      if (blob.size === 0) throw new Error('empty_blob');

      const blobUrl = URL.createObjectURL(blob);
      triggerNativeAnchorDownload(blobUrl, filename);
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);

      let hasShare = false;
      if (mobile && blob.size <= MOBILE_STREAM_BLOB_LIMIT_BYTES) {
        shareableBlobs.set(localId, { blob, filename });
        hasShare = typeof navigator.share === 'function';
      }

      abortControllers.delete(localId);
      updateJob(localId, {
        phase: 'done',
        percent: 100,
        downloadedBytes: blob.size,
        totalBytes: blob.size,
        etaSeconds: null,
        speedText: '',
        hasShareableBlob: hasShare,
        message: `Download concluído (${formatBytesCompact(blob.size)})!`,
      });
      return true;
    } catch (streamErr) {
      if (writable) {
        try {
          await writable.abort();
        } catch {}
      }
      throw streamErr;
    }
  };

  try {
    await runStreamFetch(targetUrl);
  } catch (err: any) {
    abortControllers.delete(localId);
    if (err?.name === 'AbortError') {
      updateJob(localId, {
        phase: 'cancelled',
        etaSeconds: null,
        speedText: '',
        message: 'Download cancelado.',
      });
      return;
    }

    // If direct CORS fetch failed on client, try native browser direct download (still uses user's own connection!)
    if (job.isDirect) {
      try {
        triggerNativeAnchorDownload(targetUrl, filename);
        updateJob(localId, {
          phase: 'done',
          percent: 100,
          etaSeconds: null,
          speedText: '',
          message: 'Download iniciado diretamente no seu navegador!',
        });
        return;
      } catch {}

      if (job.fallbackProxyUrl) {
        triggerNativeAnchorDownload(job.fallbackProxyUrl, filename);
        updateJob(localId, {
          phase: 'done',
          percent: 100,
          etaSeconds: null,
          speedText: '',
          message: 'Download iniciado no seu dispositivo!',
        });
        return;
      }
    }

    // Last-resort native anchor download for prepared server file (mobile-safe, supports HTTP Range)
    triggerNativeAnchorDownload(`${targetUrl}${targetUrl.includes('?') ? '&' : '?'}dl=1`, filename);
    updateJob(localId, {
      phase: 'done',
      percent: 100,
      etaSeconds: null,
      speedText: '',
      message: 'Download iniciado no seu dispositivo!',
    });
  }
}

export async function shareDownloadedVideoOnMobile(localId: string): Promise<void> {
  const entry = shareableBlobs.get(localId);
  if (!entry || typeof navigator.share !== 'function') return;
  try {
    const file = new File([entry.blob], entry.filename, { type: 'video/mp4' });
    if (typeof (navigator as any).canShare === 'function' && !(navigator as any).canShare({ files: [file] })) {
      const url = URL.createObjectURL(entry.blob);
      triggerNativeAnchorDownload(url, entry.filename);
      window.setTimeout(() => URL.revokeObjectURL(url), 30000);
      return;
    }
    await navigator.share({
      files: [file],
      title: entry.filename,
    });
  } catch (err: any) {
    if (err?.name !== 'AbortError') {
      const url = URL.createObjectURL(entry.blob);
      triggerNativeAnchorDownload(url, entry.filename);
      window.setTimeout(() => URL.revokeObjectURL(url), 30000);
    }
  }
}

export async function cancelVideoDownloadJob(localId: string): Promise<void> {
  const job = jobsMap.get(localId);
  if (!job) return;

  clearPollTimer(localId);
  const controller = abortControllers.get(localId);
  if (controller) {
    try {
      controller.abort();
    } catch {}
    abortControllers.delete(localId);
  }
  shareableBlobs.delete(localId);

  if (job.serverJobId) {
    fetch(`/api/video-download/job/${encodeURIComponent(job.serverJobId)}`, {
      method: 'DELETE',
    }).catch(() => {});
  }

  updateJob(localId, {
    phase: 'cancelled',
    etaSeconds: null,
    speedText: '',
    message: 'Download cancelado.',
  });
}

export function dismissVideoDownloadJob(localId: string): void {
  clearPollTimer(localId);
  shareableBlobs.delete(localId);
  jobsMap.delete(localId);
  notify();
}

export function useVideoDownloadJobs(): VideoDownloadJobState[] {
  const [jobs, setJobs] = useState<VideoDownloadJobState[]>(() =>
    Array.from(jobsMap.values()).sort((a, b) => b.startedAt - a.startedAt)
  );

  useEffect(() => {
    const listener: Listener = (next) => setJobs(next);
    listeners.add(listener);
    setJobs(Array.from(jobsMap.values()).sort((a, b) => b.startedAt - a.startedAt));
    return () => {
      listeners.delete(listener);
    };
  }, []);

  return jobs;
}
