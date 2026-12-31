import React from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  FolderOpen,
  Loader2,
  Share2,
  X,
  AlertCircle,
} from 'lucide-react';
import {
  cancelVideoDownloadJob,
  dismissVideoDownloadJob,
  formatBytesCompact,
  formatEtaPortuguese,
  saveReadyVideoJob,
  shareDownloadedVideoOnMobile,
  useVideoDownloadJobs,
  type VideoDownloadJobState,
} from '../lib/videoDownloadManager';

function getPhaseLabel(job: VideoDownloadJobState): string {
  switch (job.phase) {
    case 'analyzing':
      return 'Preparando vídeo';
    case 'rendering':
      return 'Renderizando para download';
    case 'remuxing':
      return 'Compatibilizando MP4 (celular)';
    case 'ready_to_save':
      return 'Pronto para salvar';
    case 'downloading':
      return 'Baixando no seu dispositivo';
    case 'done':
      return 'Download concluído';
    case 'cancelled':
      return 'Cancelado';
    case 'error':
      return 'Erro no download';
    default:
      return 'Download';
  }
}

export function VideoDownloadDock() {
  const jobs = useVideoDownloadJobs();
  if (jobs.length === 0) return null;

  return (
    <div
      className="fixed bottom-4 left-3 right-3 sm:left-auto sm:right-5 sm:bottom-5 z-[260] sm:w-[370px] flex flex-col gap-2.5 pointer-events-none"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      aria-live="polite"
    >
      {jobs.map((job) => {
        const isActive =
          job.phase === 'analyzing' ||
          job.phase === 'rendering' ||
          job.phase === 'remuxing' ||
          job.phase === 'downloading';
        const isReady = job.phase === 'ready_to_save';
        const isDone = job.phase === 'done';
        const isError = job.phase === 'error';
        const isCancelled = job.phase === 'cancelled';
        const etaLabel = formatEtaPortuguese(job.etaSeconds);
        const showProgressBar = isActive || isReady;

        return (
          <div
            key={job.id}
            className="pointer-events-auto rounded-2xl bg-zinc-950/95 text-white border border-white/15 shadow-2xl backdrop-blur-xl p-3.5 sm:p-4 flex flex-col gap-2.5"
          >
            {/* Header */}
            <div className="flex items-start gap-3">
              <div
                className={`w-9 h-9 rounded-xl shrink-0 flex items-center justify-center border ${
                  isDone
                    ? 'bg-emerald-500/15 border-emerald-400/30 text-emerald-400'
                    : isError
                      ? 'bg-amber-500/15 border-amber-400/30 text-amber-300'
                      : isReady
                        ? 'bg-[#D05634]/20 border-[#D05634]/40 text-[#FF8C6B]'
                        : 'bg-white/10 border-white/15 text-white'
                }`}
              >
                {isActive ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : isDone ? (
                  <CheckCircle2 className="w-4 h-4" />
                ) : isError ? (
                  <AlertCircle className="w-4 h-4" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 truncate">
                    {getPhaseLabel(job)}
                  </span>
                  {(isActive || isReady) && (
                    <span className="text-xs font-bold tabular-nums text-white shrink-0">
                      {Math.round(job.percent)}%
                    </span>
                  )}
                </div>
                <p className="text-sm font-semibold text-white truncate mt-0.5">{job.title}</p>
                {job.qualityLabel && (
                  <p className="text-[11px] text-zinc-400 truncate">{job.qualityLabel}</p>
                )}
              </div>

              {(isDone || isError || isCancelled) && (
                <button
                  type="button"
                  onClick={() => dismissVideoDownloadJob(job.id)}
                  aria-label="Fechar aviso"
                  className="p-1 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Progress bar */}
            {showProgressBar && (
              <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    isReady ? 'bg-emerald-400' : 'bg-[#D05634]'
                  }`}
                  style={{ width: `${Math.max(3, Math.min(100, job.percent))}%` }}
                />
              </div>
            )}

            {/* Status text + speed + ETA */}
            <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-300 leading-snug">
              <span className="truncate">{job.message}</span>
              <span className="shrink-0 tabular-nums text-zinc-400">
                {[job.speedText, etaLabel].filter(Boolean).join(' · ')}
              </span>
            </div>

            {/* Action buttons */}
            <div className="flex items-center gap-2 pt-0.5">
              {isReady && (
                <button
                  type="button"
                  onClick={() => void saveReadyVideoJob(job.id, true)}
                  className="flex-1 h-9 px-3.5 rounded-xl bg-[#D05634] hover:bg-[#b84a2b] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer active:scale-[0.98]"
                >
                  {job.canPickLocation ? (
                    <FolderOpen className="w-3.5 h-3.5" />
                  ) : (
                    <Download className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {job.canPickLocation ? 'Escolher onde salvar' : 'Salvar vídeo'}
                    {job.totalBytes ? ` (${formatBytesCompact(job.totalBytes)})` : ''}
                  </span>
                </button>
              )}

              {(isActive || isReady) && (
                <button
                  type="button"
                  onClick={() => void cancelVideoDownloadJob(job.id)}
                  className={`h-9 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-zinc-200 text-xs font-semibold transition-colors cursor-pointer ${
                    isReady ? '' : 'ml-auto'
                  }`}
                >
                  Cancelar
                </button>
              )}

              {isDone && job.hasShareableBlob && (
                <button
                  type="button"
                  onClick={() => void shareDownloadedVideoOnMobile(job.id)}
                  className="flex-1 h-9 px-3 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/30 text-emerald-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Salvar no Fotos / Compartilhar</span>
                </button>
              )}

              {isDone && job.downloadUrl && (
                <button
                  type="button"
                  onClick={() => void saveReadyVideoJob(job.id, true)}
                  className="h-9 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-zinc-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Baixar novamente</span>
                </button>
              )}

              {isError && job.fallbackUrl && (
                <a
                  href={job.fallbackUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 h-9 px-3 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/30 text-amber-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Abrir vídeo original</span>
                </a>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
