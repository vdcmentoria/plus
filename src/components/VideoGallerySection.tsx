import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Film,
  Loader2,
  Play,
} from 'lucide-react';
import { X } from 'lucide-react';
import {
  DEFAULT_VIDEO_BUTTON_COLOR,
  GalleryVideoItem,
  VideoLayoutStyleId,
  VideoOrientation,
  VideoPlayerStyleId,
  VideoPlayingHudConfig,
  getVideoButtonInk,
  getVideoThumbnailCandidates,
  parseVideoUrl,
  triggerMaxQualityVideoDownload,
} from '../lib/videoGallery';
import { WhiteLabelVideoStage } from './WhiteLabelVideoStage';

export interface VideoGallerySectionProps {
  videos: GalleryVideoItem[];
  layoutStyle?: VideoLayoutStyleId;
  playerStyle?: VideoPlayerStyleId;
  buttonColor?: string;
  orientation?: VideoOrientation;
  sectionTitle?: string;
  sectionSubtitle?: string;
  isDarkTheme?: boolean;
  fullWidthGrid?: boolean;
  mode?: 'integrated' | 'videos_only';
  hudConfig?: Partial<VideoPlayingHudConfig>;
  allowDownload?: boolean;
}

function resolveCardOrientation(
  item: GalleryVideoItem,
  globalOrientation: VideoOrientation
): VideoOrientation {
  if (item.orientation === 'vertical' || item.orientation === 'horizontal') {
    return item.orientation;
  }
  const parsed = parseVideoUrl(item.url);
  if (parsed.suggestedOrientation) return parsed.suggestedOrientation;
  return globalOrientation;
}

function getAspectClass(orientation: VideoOrientation, variant: 'default' | 'coverflow' | 'hero' = 'default'): string {
  if (variant === 'hero') {
    return orientation === 'vertical'
      ? 'aspect-[9/16] max-w-[440px] mx-auto'
      : 'aspect-[16/9]';
  }
  if (variant === 'coverflow') {
    return orientation === 'vertical'
      ? 'aspect-[2/3]'
      : 'aspect-[16/10]';
  }
  return orientation === 'vertical' ? 'aspect-[9/16]' : 'aspect-[16/10]';
}

/** Minimalist, clean poster media with fallback chain (posterUrl -> yt/vimeo/drive -> neutral video frame / Swiss minimal surface) */
function VideoPosterSurface({
  item,
  className = '',
}: {
  item: GalleryVideoItem;
  className?: string;
}) {
  const parsed = useMemo(() => parseVideoUrl(item.url), [item.url]);
  const candidates = useMemo(
    () => getVideoThumbnailCandidates(item.url, item.posterUrl),
    [item.url, item.posterUrl]
  );

  const [candidateIdx, setCandidateIdx] = useState(0);
  const [videoReadyError, setVideoReadyError] = useState(false);

  useEffect(() => {
    setCandidateIdx(0);
    setVideoReadyError(false);
  }, [item.url, item.posterUrl]);

  const activePoster = candidateIdx < candidates.length ? candidates[candidateIdx] : null;

  if (activePoster) {
    return (
      <img
        src={activePoster}
        alt={item.title || 'Vídeo'}
        loading="lazy"
        onError={() => setCandidateIdx((i) => i + 1)}
        className={`w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.03] ${className}`}
      />
    );
  }

  // If no image poster available, render subtle paused first-frame video for direct/drive streams
  if (parsed.playableType === 'html5' && parsed.streamUrl && !videoReadyError) {
    const streamSrc = parsed.streamUrl.includes('#')
      ? parsed.streamUrl
      : `${parsed.streamUrl}#t=0.5`;
    return (
      <video
        src={streamSrc}
        muted
        playsInline
        preload="metadata"
        onError={() => setVideoReadyError(true)}
        className={`w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.03] ${className}`}
      />
    );
  }

  return (
    <div
      className={`w-full h-full bg-gradient-to-br from-zinc-100 via-zinc-50 to-zinc-200 flex flex-col items-center justify-center p-6 text-zinc-400 ${className}`}
    >
      <Film className="w-8 h-8 stroke-[1.25] opacity-45" />
    </div>
  );
}

/** 10 Custom Minimalist Play Button Styles with customizable buttonColor (starts at light gray #D4D4D8) */
export function VideoPlayerButtonGlyph({
  styleId = 'frosted-circle',
  buttonColor = DEFAULT_VIDEO_BUTTON_COLOR,
  size = 'md',
  label,
}: {
  styleId?: VideoPlayerStyleId;
  buttonColor?: string;
  size?: 'sm' | 'md' | 'lg';
  label?: string;
}) {
  const color = buttonColor || DEFAULT_VIDEO_BUTTON_COLOR;
  const ink = getVideoButtonInk(color);
  const scaleCls =
    size === 'sm' ? 'scale-[0.72]' : size === 'lg' ? 'scale-105' : 'scale-100';

  switch (styleId) {
    case 'crisp-white':
      return (
        <span
          className={`${scaleCls} w-14 h-14 rounded-full flex items-center justify-center shadow-[0_8px_28px_rgba(0,0,0,0.22)] transition-transform duration-300 group-hover:scale-110`}
          style={{ backgroundColor: color, color: ink }}
        >
          <Play className="w-5 h-5 fill-current ml-0.5" />
        </span>
      );

    case 'glass-pill':
      return (
        <span
          className={`${scaleCls} inline-flex items-center gap-2 px-5 py-2.5 rounded-full backdrop-blur-md shadow-[0_10px_28px_rgba(0,0,0,0.22)] border border-white/40 transition-transform duration-300 group-hover:scale-105`}
          style={{ backgroundColor: color, color: ink }}
        >
          <Play className="w-3.5 h-3.5 fill-current shrink-0" />
          <span className="text-xs font-medium tracking-tight whitespace-nowrap">
            {label || 'Assistir'}
          </span>
        </span>
      );

    case 'hairline-ring':
      return (
        <span
          className={`${scaleCls} w-14 h-14 rounded-full flex items-center justify-center bg-black/15 backdrop-blur-sm transition-all duration-300 group-hover:scale-110`}
          style={{ border: `1.75px solid ${color}`, color }}
        >
          <Play className="w-5 h-5 fill-current ml-0.5" />
        </span>
      );

    case 'editorial-corner':
      return (
        <span
          className={`${scaleCls} w-11 h-11 rounded-full flex items-center justify-center shadow-lg transition-transform duration-300 group-hover:scale-110`}
          style={{ backgroundColor: color, color: ink }}
        >
          <Play className="w-4 h-4 fill-current ml-0.5" />
        </span>
      );

    case 'cinema-bar':
      return (
        <span
          className={`${scaleCls} inline-flex items-center gap-2.5 px-4 py-2 rounded-xl backdrop-blur-md shadow-md border border-white/25 transition-all duration-300 group-hover:scale-[1.03]`}
          style={{ backgroundColor: `${color}E6`, color: ink }}
        >
          <Play className="w-3.5 h-3.5 fill-current shrink-0" />
          <span className="text-[11px] font-semibold uppercase tracking-[0.12em]">
            {label || 'Reproduzir'}
          </span>
        </span>
      );

    case 'floating-capsule':
      return (
        <span
          className={`${scaleCls} inline-flex items-center justify-center w-16 h-10 rounded-full shadow-[0_10px_25px_rgba(0,0,0,0.22)] transition-transform duration-300 group-hover:scale-110`}
          style={{ backgroundColor: color, color: ink }}
        >
          <Play className="w-4 h-4 fill-current ml-0.5" />
        </span>
      );

    case 'square-swiss':
      return (
        <span
          className={`${scaleCls} w-13 h-13 rounded-lg flex items-center justify-center shadow-[0_8px_24px_rgba(0,0,0,0.2)] transition-transform duration-300 group-hover:scale-105`}
          style={{ backgroundColor: color, color: ink }}
        >
          <Play className="w-4.5 h-4.5 fill-current ml-0.5" />
        </span>
      );

    case 'double-halo':
      return (
        <span
          className={`${scaleCls} p-1.5 rounded-full transition-transform duration-300 group-hover:scale-110`}
          style={{ border: `1.5px solid ${color}B3` }}
        >
          <span
            className="w-12 h-12 rounded-full flex items-center justify-center shadow-lg"
            style={{ backgroundColor: color, color: ink }}
          >
            <Play className="w-4.5 h-4.5 fill-current ml-0.5" />
          </span>
        </span>
      );

    case 'quiet-mono':
      return (
        <span
          className={`${scaleCls} w-12 h-12 flex items-center justify-center drop-shadow-[0_4px_16px_rgba(0,0,0,0.45)] transition-transform duration-300 group-hover:scale-125`}
          style={{ color }}
        >
          <Play className="w-7 h-7 fill-current ml-0.5" />
        </span>
      );

    case 'frosted-circle':
    default:
      return (
        <span
          className={`${scaleCls} w-14 h-14 rounded-full flex items-center justify-center backdrop-blur-md border border-white/35 shadow-[0_8px_28px_rgba(0,0,0,0.25)] transition-transform duration-300 group-hover:scale-110`}
          style={{ backgroundColor: `${color}CC`, color: ink }}
        >
          <Play className="w-5 h-5 fill-current ml-0.5" />
        </span>
      );
  }
}

/** Positioned play trigger overlay respecting editorial-corner vs centered styles */
function VideoCardPlayOverlay({
  styleId,
  buttonColor,
  item,
}: {
  styleId: VideoPlayerStyleId;
  buttonColor: string;
  item: GalleryVideoItem;
}) {
  if (styleId === 'editorial-corner') {
    return (
      <div className="pointer-events-none absolute inset-0 flex items-end justify-start p-4 sm:p-5">
        <VideoPlayerButtonGlyph styleId={styleId} buttonColor={buttonColor} />
      </div>
    );
  }

  if (styleId === 'cinema-bar') {
    return (
      <div className="pointer-events-none absolute inset-0 flex items-end justify-between p-4 sm:p-5">
        <VideoPlayerButtonGlyph
          styleId={styleId}
          buttonColor={buttonColor}
          label={item.durationLabel || 'Assistir'}
        />
      </div>
    );
  }

  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-4">
      <VideoPlayerButtonGlyph styleId={styleId} buttonColor={buttonColor} />
    </div>
  );
}

/** Fullscreen / Real-Size White-Label Video Dialog Modal (zero YouTube logo, editable HUD, Drive/Vimeo/MP4 support) */
export function VideoFullscreenModal({
  videos,
  activeIndex,
  onClose,
  onChangeIndex,
  playerStyle = 'frosted-circle',
  buttonColor = DEFAULT_VIDEO_BUTTON_COLOR,
  globalOrientation = 'horizontal',
  hudConfig,
  allowDownload = false,
}: {
  videos: GalleryVideoItem[];
  activeIndex: number;
  onClose: () => void;
  onChangeIndex: (nextIndex: number) => void;
  playerStyle?: VideoPlayerStyleId;
  buttonColor?: string;
  globalOrientation?: VideoOrientation;
  hudConfig?: Partial<VideoPlayingHudConfig>;
  allowDownload?: boolean;
}) {
  const item = videos[activeIndex];
  const [downloadState, setDownloadState] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const [downloadFeedback, setDownloadFeedback] = useState<string | null>(null);
  const [downloadFallbackUrl, setDownloadFallbackUrl] = useState<string | null>(null);

  useEffect(() => {
    setDownloadState('idle');
    setDownloadFeedback(null);
    setDownloadFallbackUrl(null);
  }, [activeIndex, item?.url]);

  const handleDownloadCurrentVideo = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!item?.url || downloadState === 'loading') return;
    setDownloadState('loading');
    setDownloadFeedback('Preparando vídeo na qualidade máxima...');
    setDownloadFallbackUrl(null);
    const result = await triggerMaxQualityVideoDownload(item.url, item.title);
    if (result.ok) {
      setDownloadState('done');
      setDownloadFeedback(
        result.qualityLabel
          ? `Download iniciado (${result.qualityLabel})`
          : 'Download iniciado em qualidade máxima'
      );
      window.setTimeout(() => {
        setDownloadState('idle');
        setDownloadFeedback(null);
      }, 3200);
    } else {
      setDownloadState('error');
      setDownloadFeedback(
        result.error || 'Não foi possível baixar este vídeo automaticamente.'
      );
      if (result.fallbackUrl) setDownloadFallbackUrl(result.fallbackUrl);
    }
  };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('frameplus:pause-gallery-music', { detail: { source: 'video-modal' } })
      );
    }
    return () => {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('frameplus:resume-gallery-music', { detail: { source: 'video-modal' } })
        );
      }
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' && videos.length > 1) {
        onChangeIndex((activeIndex + 1) % videos.length);
      }
      if (e.key === 'ArrowLeft' && videos.length > 1) {
        onChangeIndex((activeIndex - 1 + videos.length) % videos.length);
      }
    };
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose, onChangeIndex, activeIndex, videos.length]);

  if (!item) return null;

  const orientation = resolveCardOrientation(item, globalOrientation);
  const isVertical = orientation === 'vertical';

  return (
    <div
      className="fixed inset-0 z-[210] bg-zinc-950/92 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={item.title || 'Reprodutor de vídeo'}
    >
      {/* Floating top-right circular action bar (Max-quality Download + Close) */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="fixed top-4 right-4 sm:top-6 sm:right-6 z-[220] flex items-center gap-2.5"
      >
        {allowDownload && (
          <button
            type="button"
            disabled={downloadState === 'loading'}
            onClick={handleDownloadCurrentVideo}
            aria-label="Baixar vídeo em qualidade máxima"
            title="Baixar vídeo em qualidade máxima"
            className="h-11 px-4 rounded-full bg-white/15 hover:bg-white/25 text-white backdrop-blur-md border border-white/20 shadow-2xl flex items-center gap-2 text-xs font-semibold transition-all active:scale-95 cursor-pointer disabled:opacity-60"
          >
            {downloadState === 'loading' ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : downloadState === 'done' ? (
              <Check className="w-4 h-4 text-emerald-400" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            <span className="hidden sm:inline">
              {downloadState === 'loading'
                ? 'Preparando...'
                : downloadState === 'done'
                  ? 'Baixado'
                  : 'Baixar'}
            </span>
          </button>
        )}
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar vídeo"
          className="w-11 h-11 rounded-full bg-white text-zinc-900 shadow-2xl flex items-center justify-center hover:scale-105 active:scale-95 transition-transform cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {downloadFeedback && (
        <div
          onClick={(e) => e.stopPropagation()}
          className={`fixed top-18 sm:top-20 right-4 sm:right-6 z-[225] max-w-xs px-4 py-2.5 rounded-2xl text-xs font-medium shadow-2xl backdrop-blur-md border flex flex-col gap-1.5 ${
            downloadState === 'error'
              ? 'bg-zinc-900/95 border-amber-400/40 text-amber-100'
              : 'bg-zinc-900/95 border-white/15 text-white'
          }`}
        >
          <span>{downloadFeedback}</span>
          {downloadState === 'error' && downloadFallbackUrl && (
            <a
              href={downloadFallbackUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300 hover:underline w-fit"
            >
              <ExternalLink className="w-3 h-3" />
              Abrir vídeo original
            </a>
          )}
        </div>
      )}

      {/* Prev / Next arrows for multi-video playlists */}
      {videos.length > 1 && (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onChangeIndex((activeIndex - 1 + videos.length) % videos.length);
            }}
            aria-label="Vídeo anterior"
            className="hidden sm:flex fixed left-4 sm:left-6 top-1/2 -translate-y-1/2 z-[220] w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white backdrop-blur-md items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onChangeIndex((activeIndex + 1) % videos.length);
            }}
            aria-label="Próximo vídeo"
            className="hidden sm:flex fixed right-4 sm:right-6 top-1/2 -translate-y-1/2 z-[220] w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white backdrop-blur-md items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </>
      )}

      {/* Real-Size White-Label Stage Container */}
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative w-full overflow-hidden rounded-2xl bg-black shadow-[0_32px_90px_rgba(0,0,0,0.65)] ring-1 ring-white/15 flex items-center justify-center ${
          isVertical
            ? 'max-w-[440px] h-[82dvh] max-h-[840px]'
            : 'max-w-[min(94vw,1220px)] aspect-video max-h-[86dvh]'
        }`}
      >
        <WhiteLabelVideoStage
          key={`${item.id}-${item.url}-${activeIndex}`}
          item={item}
          hudConfig={hudConfig}
          playButtonStyle={playerStyle}
          buttonColor={buttonColor}
          autoStart={true}
          fitMode={isVertical ? 'cover' : 'contain'}
          onEnded={() => {
            if (!hudConfig?.loop && videos.length > 1) {
              onChangeIndex((activeIndex + 1) % videos.length);
            }
          }}
        />
      </div>

      {/* Caption footer when multi-video on mobile */}
      {videos.length > 1 && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="fixed bottom-4 inset-x-0 flex sm:hidden items-center justify-center gap-4 z-[220]"
        >
          <button
            type="button"
            onClick={() => onChangeIndex((activeIndex - 1 + videos.length) % videos.length)}
            className="w-10 h-10 rounded-full bg-white/15 text-white flex items-center justify-center backdrop-blur-md"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <span className="text-xs text-white/80 tabular-nums">
            {String(activeIndex + 1).padStart(2, '0')} / {String(videos.length).padStart(2, '0')}
          </span>
          <button
            type="button"
            onClick={() => onChangeIndex((activeIndex + 1) % videos.length)}
            className="w-10 h-10 rounded-full bg-white/15 text-white flex items-center justify-center backdrop-blur-md"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      )}
    </div>
  );
}

/** Main Minimalist Video Gallery Component (10 Layouts, Horizontal & Vertical, Light Minimalist White Canvas) */
export function VideoGallerySection({
  videos,
  layoutStyle = 'editorial-split',
  playerStyle = 'frosted-circle',
  buttonColor = DEFAULT_VIDEO_BUTTON_COLOR,
  orientation = 'horizontal',
  sectionTitle,
  sectionSubtitle,
  isDarkTheme = false,
  mode = 'integrated',
  hudConfig,
  allowDownload = false,
}: VideoGallerySectionProps) {
  const [modalIndex, setModalIndex] = useState<number | null>(null);
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const dragStartXRef = useRef<number | null>(null);
  const filmstripRef = useRef<HTMLDivElement | null>(null);

  const validVideos = useMemo(
    () => (Array.isArray(videos) ? videos.filter((v) => v && v.url) : []),
    [videos]
  );

  useEffect(() => {
    if (activeSlideIdx >= validVideos.length && validVideos.length > 0) {
      setActiveSlideIdx(0);
    }
  }, [activeSlideIdx, validVideos.length]);

  if (validVideos.length === 0) {
    if (mode === 'videos_only') {
      return (
        <section className="py-20 bg-white text-zinc-900 rounded-2xl border border-zinc-100 text-center px-6 my-6">
          <Film className="w-10 h-10 mx-auto mb-3 text-zinc-300 stroke-[1.25]" />
          <p className="text-base font-medium text-zinc-800">Nenhum vídeo adicionado ainda</p>
          <p className="text-xs text-zinc-400 mt-1">
            Adicione links do YouTube, Vimeo, Google Drive ou envie arquivos na aba Vídeos.
          </p>
        </section>
      );
    }
    return null;
  }

  const resolvedButtonColor = buttonColor || DEFAULT_VIDEO_BUTTON_COLOR;
  const ink = isDarkTheme && mode !== 'videos_only' ? 'text-white' : 'text-zinc-900';
  const subInk = isDarkTheme && mode !== 'videos_only' ? 'text-zinc-300' : 'text-zinc-500';
  // Enforce pure crisp white minimalist canvas whenever in videos_only or default light themes
  const surfaceWrapperClass =
    mode === 'videos_only' || !isDarkTheme
      ? 'bg-white text-zinc-900'
      : 'bg-transparent text-white';

  const openVideo = (idx: number) => setModalIndex(idx);

  const nextSlide = () => setActiveSlideIdx((i) => (i + 1) % validVideos.length);
  const prevSlide = () =>
    setActiveSlideIdx((i) => (i - 1 + validVideos.length) % validVideos.length);

  const renderSectionHeader = () => {
    if (!sectionTitle && !sectionSubtitle) return null;
    if (layoutStyle === 'editorial-split' && validVideos.length === 1) return null;
    return (
      <div className="mb-8 sm:mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          {sectionTitle && (
            <h2 className={`text-2xl sm:text-3xl font-semibold tracking-tight ${ink}`}>
              {sectionTitle}
            </h2>
          )}
          {sectionSubtitle && (
            <p className={`text-sm mt-1.5 max-w-xl leading-relaxed ${subInk}`}>
              {sectionSubtitle}
            </p>
          )}
        </div>
        <span className="text-xs tracking-[0.18em] uppercase text-zinc-400 tabular-nums shrink-0">
          {validVideos.length} {validVideos.length === 1 ? 'Filme' : 'Filmes'}
        </span>
      </div>
    );
  };

  /** Renders all 10 minimalist video gallery layouts */
  const renderLayout = () => {
    switch (layoutStyle) {
      /* 1. Split Editorial — direct clean adaptation of GooseUI VideoDialog reference */
      case 'editorial-split':
        return (
          <div className="space-y-14 sm:space-y-20">
            {validVideos.map((item, idx) => {
              const cardOri = resolveCardOrientation(item, orientation);
              const reverse = idx % 2 === 1;
              return (
                <div
                  key={item.id || idx}
                  className="grid grid-cols-1 md:grid-cols-12 items-center gap-8 sm:gap-12"
                >
                  <div
                    className={`md:col-span-5 space-y-2.5 ${
                      reverse ? 'md:order-2' : 'md:order-1'
                    }`}
                  >
                    <h3 className={`text-2xl sm:text-[28px] font-semibold tracking-tight leading-tight ${ink}`}>
                      {item.title || sectionTitle || 'Filme da História'}
                    </h3>
                    {(item.subtitle || sectionSubtitle) && (
                      <p className={`text-sm sm:text-base leading-relaxed ${subInk}`}>
                        {item.subtitle || sectionSubtitle}
                      </p>
                    )}
                    {item.durationLabel && (
                      <p className="text-xs text-zinc-400 tabular-nums pt-1">
                        Duração · {item.durationLabel}
                      </p>
                    )}
                  </div>

                  <div
                    className={`md:col-span-7 ${
                      reverse ? 'md:order-1' : 'md:order-2'
                    } ${cardOri === 'vertical' ? 'flex justify-center md:justify-end' : ''}`}
                  >
                    <button
                      type="button"
                      onClick={() => openVideo(idx)}
                      className={`group relative overflow-hidden rounded-2xl shadow-[0_18px_50px_rgba(15,23,42,0.12)] bg-zinc-100 cursor-pointer text-left block focus:outline-none ${
                        cardOri === 'vertical'
                          ? 'w-full max-w-[330px] aspect-[9/16]'
                          : 'w-full aspect-[4/3] sm:aspect-[16/10]'
                      }`}
                    >
                      <VideoPosterSurface item={item} />
                      <VideoCardPlayOverlay
                        styleId={playerStyle}
                        buttonColor={resolvedButtonColor}
                        item={item}
                      />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        );

      /* 2. Grid Minimal — 3-column crisp cards like Ref 3 (Mountain ridge / City at night / Working from above) */
      case 'grid-minimal': {
        const hasVerticalOnly =
          orientation === 'vertical' &&
          validVideos.every((v) => resolveCardOrientation(v, orientation) === 'vertical');
        return (
          <div
            className={`grid gap-5 sm:gap-7 ${
              hasVerticalOnly
                ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4'
                : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
            }`}
          >
            {validVideos.map((item, idx) => {
              const cardOri = resolveCardOrientation(item, orientation);
              return (
                <button
                  key={item.id || idx}
                  type="button"
                  onClick={() => openVideo(idx)}
                  className="group text-left cursor-pointer focus:outline-none block w-full"
                >
                  <div
                    className={`relative w-full overflow-hidden rounded-2xl bg-zinc-100 shadow-[0_8px_28px_rgba(15,23,42,0.08)] transition-all duration-300 group-hover:shadow-[0_18px_45px_rgba(15,23,42,0.14)] ${getAspectClass(
                      cardOri
                    )}`}
                  >
                    <VideoPosterSurface item={item} />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-80 group-hover:opacity-90 transition-opacity" />
                    <VideoCardPlayOverlay
                      styleId={playerStyle}
                      buttonColor={resolvedButtonColor}
                      item={item}
                    />
                    <div className="absolute inset-x-0 bottom-0 p-4 flex items-end justify-between gap-2 text-white">
                      <span className="text-sm font-medium tracking-tight truncate drop-shadow-sm">
                        {item.title || `Filme ${idx + 1}`}
                      </span>
                      {item.durationLabel && (
                        <span className="text-xs font-medium tabular-nums opacity-90 shrink-0">
                          {item.durationLabel}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        );
      }

      /* 3. Cinema Hero — wide card like "Building the Future" + secondary grid */
      case 'cinema-hero': {
        const [hero, ...rest] = validVideos;
        const heroOri = resolveCardOrientation(hero, orientation);
        return (
          <div className="space-y-8">
            <button
              type="button"
              onClick={() => openVideo(0)}
              className={`group relative overflow-hidden rounded-2xl sm:rounded-3xl bg-zinc-100 shadow-[0_24px_65px_rgba(15,23,42,0.14)] cursor-pointer text-left block w-full focus:outline-none ${getAspectClass(
                heroOri,
                'hero'
              )}`}
            >
              <VideoPosterSurface item={hero} />
              <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent" />
              <VideoCardPlayOverlay
                styleId={playerStyle}
                buttonColor={resolvedButtonColor}
                item={hero}
              />
              <div className="absolute inset-x-0 bottom-0 p-6 sm:p-10 text-white">
                <h3 className="text-xl sm:text-3xl font-semibold tracking-tight leading-snug">
                  {hero.title || sectionTitle || 'Filme Principal'}
                </h3>
                {hero.subtitle && (
                  <p className="text-xs sm:text-sm text-white/85 mt-1.5 max-w-xl">
                    {hero.subtitle}
                  </p>
                )}
              </div>
            </button>

            {rest.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
                {rest.map((item, rIdx) => {
                  const realIdx = rIdx + 1;
                  const ori = resolveCardOrientation(item, orientation);
                  return (
                    <button
                      key={item.id || realIdx}
                      type="button"
                      onClick={() => openVideo(realIdx)}
                      className="group text-left cursor-pointer focus:outline-none block w-full"
                    >
                      <div
                        className={`relative overflow-hidden rounded-xl bg-zinc-100 shadow-sm ${getAspectClass(
                          ori
                        )}`}
                      >
                        <VideoPosterSurface item={item} />
                        <VideoCardPlayOverlay
                          styleId={playerStyle}
                          buttonColor={resolvedButtonColor}
                          item={item}
                        />
                      </div>
                      <div className="mt-2.5 flex items-baseline justify-between gap-3">
                        <p className={`text-sm font-medium truncate ${ink}`}>
                          {item.title || `Capítulo ${realIdx + 1}`}
                        </p>
                        {item.durationLabel && (
                          <span className="text-xs text-zinc-400 tabular-nums shrink-0">
                            {item.durationLabel}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        );
      }

      /* 4. Coverflow 3D Glass — adapted from user's GlassyCarousel reference */
      case 'coverflow-glass': {
        const current = validVideos[activeSlideIdx] || validVideos[0];
        const cardOri = resolveCardOrientation(current, orientation);
        const isVert = cardOri === 'vertical';
        const cardW = isVert ? 260 : 440;
        const total = validVideos.length;

        return (
          <div className="relative py-4 sm:py-6 select-none overflow-hidden">
            <div
              className="relative flex items-center justify-center touch-pan-y"
              style={{
                height: isVert ? 420 : 320,
                perspective: '1200px',
              }}
              onPointerDown={(e) => {
                dragStartXRef.current = e.clientX;
              }}
              onPointerUp={(e) => {
                if (dragStartXRef.current === null) return;
                const dx = e.clientX - dragStartXRef.current;
                dragStartXRef.current = null;
                if (dx < -45) nextSlide();
                else if (dx > 45) prevSlide();
              }}
            >
              {validVideos.map((item, idx) => {
                let offset = idx - activeSlideIdx;
                if (total > 2) {
                  if (offset > total / 2) offset -= total;
                  if (offset < -total / 2) offset += total;
                }
                const abs = Math.abs(offset);
                if (abs > 2) return null;

                const isCenter = offset === 0;
                const translateX = offset * (isVert ? 155 : 220);
                const translateZ = -abs * 130;
                const rotateY = offset * -14;
                const scale = isCenter ? 1 : Math.max(0.76, 1 - abs * 0.12);
                const opacity = isCenter ? 1 : Math.max(0.55, 1 - abs * 0.28);

                return (
                  <div
                    key={item.id || idx}
                    onClick={() => (isCenter ? openVideo(idx) : setActiveSlideIdx(idx))}
                    style={{
                      width: `min(${cardW}px, 78vw)`,
                      transform: `translateX(${translateX}px) translateZ(${translateZ}px) rotateY(${rotateY}deg) scale(${scale})`,
                      zIndex: 20 - abs,
                      opacity,
                    }}
                    className={`group absolute rounded-2xl overflow-hidden bg-zinc-100 border-[3px] border-white shadow-[0_24px_60px_rgba(15,23,42,0.16)] transition-all duration-500 ease-out cursor-pointer ${getAspectClass(
                      resolveCardOrientation(item, orientation),
                      'coverflow'
                    )}`}
                  >
                    <VideoPosterSurface item={item} />
                    {isCenter && (
                      <VideoCardPlayOverlay
                        styleId={playerStyle}
                        buttonColor={resolvedButtonColor}
                        item={item}
                      />
                    )}
                  </div>
                );
              })}
            </div>

            {/* Active Meta + Frosted Minimalist Dock */}
            <div className="mt-6 text-center space-y-1">
              <h3 className={`text-xl font-semibold tracking-tight ${ink}`}>
                {current.title || `Filme ${activeSlideIdx + 1}`}
              </h3>
              {current.subtitle && (
                <p className={`text-xs ${subInk}`}>{current.subtitle}</p>
              )}
            </div>

            <div className="mt-5 flex justify-center">
              <div className="inline-flex items-center gap-4 px-5 py-2 rounded-full bg-white border border-zinc-200/80 shadow-[0_10px_30px_rgba(15,23,42,0.08)]">
                <span className="text-xs font-medium text-zinc-400 tabular-nums pr-3 border-r border-zinc-200">
                  <strong className="text-zinc-900">
                    {String(activeSlideIdx + 1).padStart(2, '0')}
                  </strong>{' '}
                  / {String(total).padStart(2, '0')}
                </span>
                <button
                  type="button"
                  onClick={prevSlide}
                  aria-label="Anterior"
                  className="w-8 h-8 rounded-full hover:bg-zinc-100 text-zinc-700 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => openVideo(activeSlideIdx)}
                  aria-label="Reproduzir vídeo selecionado"
                  className="w-10 h-10 rounded-full flex items-center justify-center shadow-sm hover:scale-105 transition-transform cursor-pointer"
                  style={{
                    backgroundColor: resolvedButtonColor,
                    color: getVideoButtonInk(resolvedButtonColor),
                  }}
                >
                  <Play className="w-4 h-4 fill-current ml-0.5" />
                </button>
                <button
                  type="button"
                  onClick={nextSlide}
                  aria-label="Próximo"
                  className="w-8 h-8 rounded-full hover:bg-zinc-100 text-zinc-700 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        );
      }

      /* 5. Coverflow Strip Minimalist — Ref "COVERS" / Paper Rooms on clean crisp white canvas */
      case 'coverflow-strip': {
        const current = validVideos[activeSlideIdx] || validVideos[0];
        const total = validVideos.length;
        const isVert = orientation === 'vertical';
        return (
          <div className="py-2 sm:py-4 select-none">
            <div className="flex items-center justify-between gap-4 mb-6">
              <span className="text-[11px] font-medium tracking-[0.26em] uppercase text-zinc-400">
                {sectionTitle || 'FILMES'}
              </span>
              <div className="flex items-center gap-3">
                <span className="text-xs font-medium tracking-widest text-zinc-500 tabular-nums">
                  {String(activeSlideIdx + 1).padStart(2, '0')} /{' '}
                  {String(total).padStart(2, '0')}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={prevSlide}
                    aria-label="Anterior"
                    className="w-9 h-9 rounded-lg border border-zinc-200 hover:border-zinc-400 text-zinc-700 flex items-center justify-center transition-colors cursor-pointer bg-white"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={nextSlide}
                    aria-label="Próximo"
                    className="w-9 h-9 rounded-lg border border-zinc-200 hover:border-zinc-400 text-zinc-700 flex items-center justify-center transition-colors cursor-pointer bg-white"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            <div
              className="relative flex items-center justify-center overflow-hidden"
              style={{ height: isVert ? 390 : 320, perspective: '1100px' }}
            >
              {validVideos.map((item, idx) => {
                let offset = idx - activeSlideIdx;
                if (total > 2) {
                  if (offset > total / 2) offset -= total;
                  if (offset < -total / 2) offset += total;
                }
                const abs = Math.abs(offset);
                if (abs > 3) return null;
                const isCenter = offset === 0;
                const tx = offset * (isVert ? 120 : 165);
                const tz = -abs * 110;
                const ry = offset * -18;
                const sc = isCenter ? 1 : Math.max(0.75, 1 - abs * 0.1);
                return (
                  <div
                    key={item.id || idx}
                    onClick={() => (isCenter ? openVideo(idx) : setActiveSlideIdx(idx))}
                    style={{
                      width: isVert ? 240 : 'min(390px, 76vw)',
                      transform: `translateX(${tx}px) translateZ(${tz}px) rotateY(${ry}deg) scale(${sc})`,
                      zIndex: 20 - abs,
                      opacity: isCenter ? 1 : Math.max(0.45, 1 - abs * 0.22),
                    }}
                    className={`group absolute rounded-2xl overflow-hidden bg-zinc-100 shadow-[0_18px_48px_rgba(0,0,0,0.14)] transition-all duration-500 ease-out cursor-pointer ${getAspectClass(
                      resolveCardOrientation(item, orientation),
                      'coverflow'
                    )}`}
                  >
                    <VideoPosterSurface item={item} />
                    <div className="absolute inset-x-4 top-3.5 flex items-center justify-between text-[10px] tracking-[0.2em] uppercase text-white/90 drop-shadow-sm">
                      <span className="truncate max-w-[75%]">
                        {item.title || 'Capítulo'}
                      </span>
                      <span className="tabular-nums">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                    </div>
                    <div className="absolute inset-x-4 bottom-8 h-px bg-white/45" />
                    <div className="absolute inset-x-4 bottom-3 flex items-center justify-between text-[10px] tracking-[0.16em] uppercase text-white/85">
                      <span>{item.subtitle || 'Cinema'}</span>
                      {item.durationLabel && <span>{item.durationLabel}</span>}
                    </div>
                    {isCenter && (
                      <VideoCardPlayOverlay
                        styleId={playerStyle}
                        buttonColor={resolvedButtonColor}
                        item={item}
                      />
                    )}
                  </div>
                );
              })}
            </div>

            <div className="mt-5 text-center">
              <p className={`text-sm font-semibold ${ink}`}>{current.title}</p>
              {current.subtitle && (
                <p className={`text-xs mt-0.5 ${subInk}`}>{current.subtitle}</p>
              )}
            </div>
          </div>
        );
      }

      /* 6. Carousel Vertical / Focal 3D Card — adapted cleanly from Ref "#Signature" onto pure white canvas */
      case 'carousel-vertical': {
        const current = validVideos[activeSlideIdx] || validVideos[0];
        const total = validVideos.length;
        const cardOri = resolveCardOrientation(current, orientation);
        const isVert = cardOri === 'vertical';
        return (
          <div className="relative py-4 flex flex-col items-center">
            <div className="relative w-full max-w-4xl flex items-center justify-center gap-3 sm:gap-6">
              <button
                type="button"
                onClick={prevSlide}
                aria-label="Vídeo anterior"
                className="w-10 h-10 rounded-full border border-zinc-200 bg-white hover:border-zinc-400 text-zinc-700 flex items-center justify-center shadow-sm transition-colors cursor-pointer shrink-0 z-20"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div
                className="relative flex items-center justify-center overflow-hidden flex-1"
                style={{ height: isVert ? 470 : 350 }}
              >
                {validVideos.map((item, idx) => {
                  let offset = idx - activeSlideIdx;
                  if (total > 2) {
                    if (offset > total / 2) offset -= total;
                    if (offset < -total / 2) offset += total;
                  }
                  const abs = Math.abs(offset);
                  if (abs > 1) return null;
                  const isCenter = offset === 0;
                  const ori = resolveCardOrientation(item, orientation);
                  return (
                    <div
                      key={item.id || idx}
                      onClick={() => (isCenter ? openVideo(idx) : setActiveSlideIdx(idx))}
                      style={{
                        width: ori === 'vertical' ? 'min(290px, 68vw)' : 'min(480px, 75vw)',
                        transform: `translateX(${offset * (ori === 'vertical' ? 210 : 260)}px) scale(${
                          isCenter ? 1 : 0.84
                        })`,
                        zIndex: isCenter ? 20 : 10,
                        opacity: isCenter ? 1 : 0.35,
                      }}
                      className={`group absolute rounded-2xl overflow-hidden bg-zinc-100 shadow-[0_24px_60px_rgba(15,23,42,0.16)] transition-all duration-500 cursor-pointer ${getAspectClass(
                        ori
                      )}`}
                    >
                      <VideoPosterSurface item={item} />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
                      {isCenter && (
                        <VideoCardPlayOverlay
                          styleId={playerStyle}
                          buttonColor={resolvedButtonColor}
                          item={item}
                        />
                      )}
                      <div className="absolute inset-x-0 bottom-0 p-5 text-white text-center">
                        <h3 className="text-lg sm:text-xl font-semibold tracking-tight">
                          {item.title || `Filme ${idx + 1}`}
                        </h3>
                        {item.subtitle && (
                          <p className="text-xs text-white/80 mt-1 line-clamp-2">
                            {item.subtitle}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={nextSlide}
                aria-label="Próximo vídeo"
                className="w-10 h-10 rounded-full border border-zinc-200 bg-white hover:border-zinc-400 text-zinc-700 flex items-center justify-center shadow-sm transition-colors cursor-pointer shrink-0 z-20"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        );
      }

      /* 7. Filmstrip Horizontal */
      case 'filmstrip-horizontal':
        return (
          <div className="relative">
            <div
              ref={filmstripRef}
              className="flex gap-5 overflow-x-auto pb-4 snap-x snap-mandatory scroll-smooth no-scrollbar"
            >
              {validVideos.map((item, idx) => {
                const cardOri = resolveCardOrientation(item, orientation);
                return (
                  <button
                    key={item.id || idx}
                    type="button"
                    onClick={() => openVideo(idx)}
                    className={`group shrink-0 snap-start text-left cursor-pointer focus:outline-none ${
                      cardOri === 'vertical'
                        ? 'w-[220px] sm:w-[250px]'
                        : 'w-[300px] sm:w-[400px]'
                    }`}
                  >
                    <div
                      className={`relative overflow-hidden rounded-2xl bg-zinc-100 shadow-sm ${getAspectClass(
                        cardOri
                      )}`}
                    >
                      <VideoPosterSurface item={item} />
                      <VideoCardPlayOverlay
                        styleId={playerStyle}
                        buttonColor={resolvedButtonColor}
                        item={item}
                      />
                    </div>
                    <div className="mt-2.5 flex items-baseline justify-between gap-2">
                      <span className={`text-sm font-medium truncate ${ink}`}>
                        {item.title || `Cena ${idx + 1}`}
                      </span>
                      {item.durationLabel && (
                        <span className="text-xs text-zinc-400 tabular-nums shrink-0">
                          {item.durationLabel}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        );

      /* 8. Masonry Editorial — Featured large frame on left, minimalist vertical list of cards on right */
      case 'masonry-editorial': {
        const [first, ...others] = validVideos;
        const firstOri = resolveCardOrientation(first, orientation);
        return (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
            <button
              type="button"
              onClick={() => openVideo(0)}
              className={`group lg:col-span-7 relative overflow-hidden rounded-2xl bg-zinc-100 shadow-md cursor-pointer text-left block w-full focus:outline-none ${getAspectClass(
                firstOri
              )}`}
            >
              <VideoPosterSurface item={first} />
              <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
              <VideoCardPlayOverlay
                styleId={playerStyle}
                buttonColor={resolvedButtonColor}
                item={first}
              />
              <div className="absolute inset-x-0 bottom-0 p-6 text-white">
                <h3 className="text-xl font-semibold tracking-tight">{first.title}</h3>
                {first.subtitle && (
                  <p className="text-xs text-white/80 mt-1">{first.subtitle}</p>
                )}
              </div>
            </button>

            <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-5">
              {others.map((item, idx) => {
                const realIdx = idx + 1;
                const ori = resolveCardOrientation(item, orientation);
                return (
                  <button
                    key={item.id || realIdx}
                    type="button"
                    onClick={() => openVideo(realIdx)}
                    className="group flex items-center gap-4 text-left cursor-pointer focus:outline-none w-full"
                  >
                    <div
                      className={`relative shrink-0 overflow-hidden rounded-xl bg-zinc-100 shadow-sm ${
                        ori === 'vertical' ? 'w-24 aspect-[9/16]' : 'w-40 aspect-[16/10]'
                      }`}
                    >
                      <VideoPosterSurface item={item} />
                      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                        <VideoPlayerButtonGlyph
                          styleId={playerStyle}
                          buttonColor={resolvedButtonColor}
                          size="sm"
                        />
                      </div>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className={`text-sm font-medium truncate ${ink}`}>
                        {item.title || `Filme ${realIdx + 1}`}
                      </p>
                      {item.subtitle && (
                        <p className={`text-xs line-clamp-2 mt-0.5 ${subInk}`}>
                          {item.subtitle}
                        </p>
                      )}
                      {item.durationLabel && (
                        <p className="text-[11px] text-zinc-400 tabular-nums mt-1">
                          {item.durationLabel}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        );
      }

      /* 9. Showcase Chapters — Main Preview + Clean Index Selector */
      case 'showcase-chapters': {
        const current = validVideos[activeSlideIdx] || validVideos[0];
        const ori = resolveCardOrientation(current, orientation);
        return (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-center">
            <div className="lg:col-span-8">
              <button
                type="button"
                onClick={() => openVideo(activeSlideIdx)}
                className={`group relative overflow-hidden rounded-2xl bg-zinc-100 shadow-[0_18px_50px_rgba(15,23,42,0.12)] cursor-pointer text-left block w-full focus:outline-none ${getAspectClass(
                  ori,
                  'hero'
                )}`}
              >
                <VideoPosterSurface item={current} />
                <VideoCardPlayOverlay
                  styleId={playerStyle}
                  buttonColor={resolvedButtonColor}
                  item={current}
                />
              </button>
            </div>

            <div className="lg:col-span-4 divide-y divide-zinc-200/80 border-t border-b border-zinc-200/80">
              {validVideos.map((item, idx) => {
                const isSelected = idx === activeSlideIdx;
                return (
                  <button
                    key={item.id || idx}
                    type="button"
                    onClick={() => {
                      if (isSelected) openVideo(idx);
                      else setActiveSlideIdx(idx);
                    }}
                    className={`w-full py-3.5 px-2 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                      isSelected ? 'opacity-100' : 'opacity-50 hover:opacity-85'
                    }`}
                  >
                    <div className="flex items-baseline gap-3 min-w-0">
                      <span className="text-xs font-medium tabular-nums text-zinc-400">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <div className="min-w-0">
                        <p className={`text-sm font-medium truncate ${ink}`}>
                          {item.title || `Capítulo ${idx + 1}`}
                        </p>
                        {item.subtitle && (
                          <p className={`text-xs truncate ${subInk}`}>{item.subtitle}</p>
                        )}
                      </div>
                    </div>
                    {item.durationLabel && (
                      <span className="text-xs text-zinc-400 tabular-nums shrink-0">
                        {item.durationLabel}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        );
      }

      /* 11. Sala de Cinema + Playlist — Dark screening room stage + thumbnail queue */
      case 'theater-playlist': {
        const current = validVideos[activeSlideIdx] || validVideos[0];
        const ori = resolveCardOrientation(current, orientation);
        return (
          <div className="rounded-2xl sm:rounded-3xl bg-zinc-950 text-white p-4 sm:p-6 shadow-[0_28px_70px_rgba(0,0,0,0.28)] border border-white/10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              <div className="lg:col-span-8 flex flex-col justify-between gap-4">
                <button
                  type="button"
                  onClick={() => openVideo(activeSlideIdx)}
                  className={`group relative overflow-hidden rounded-2xl bg-black w-full text-left cursor-pointer focus:outline-none ring-1 ring-white/10 ${getAspectClass(
                    ori,
                    'hero'
                  )}`}
                >
                  <VideoPosterSurface item={current} />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
                  <VideoCardPlayOverlay
                    styleId={playerStyle}
                    buttonColor={resolvedButtonColor}
                    item={current}
                  />
                  <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7">
                    <span className="inline-block text-[10px] font-semibold uppercase tracking-[0.22em] text-white/70 mb-1">
                      Em exibição · {String(activeSlideIdx + 1).padStart(2, '0')} / {String(validVideos.length).padStart(2, '0')}
                    </span>
                    <h3 className="text-lg sm:text-2xl font-semibold tracking-tight leading-snug text-white">
                      {current.title || `Filme ${activeSlideIdx + 1}`}
                    </h3>
                    {current.subtitle && (
                      <p className="text-xs sm:text-sm text-white/75 mt-1 line-clamp-2 max-w-xl">
                        {current.subtitle}
                      </p>
                    )}
                  </div>
                </button>
              </div>

              <div className="lg:col-span-4 flex flex-col gap-2 max-h-[440px] overflow-y-auto pr-1">
                <div className="flex items-center justify-between px-1 pb-1.5 border-b border-white/10 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/55">
                  <span>Playlist</span>
                  <span>{validVideos.length} {validVideos.length === 1 ? 'vídeo' : 'vídeos'}</span>
                </div>
                {validVideos.map((item, idx) => {
                  const isSelected = idx === activeSlideIdx;
                  const itemOri = resolveCardOrientation(item, orientation);
                  return (
                    <button
                      key={item.id || idx}
                      type="button"
                      onClick={() => {
                        if (isSelected) openVideo(idx);
                        else setActiveSlideIdx(idx);
                      }}
                      className={`group w-full flex items-center gap-3 p-2 rounded-xl text-left transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-white/12 ring-1 ring-white/25'
                          : 'hover:bg-white/6 opacity-75 hover:opacity-100'
                      }`}
                    >
                      <div
                        className={`relative shrink-0 overflow-hidden rounded-lg bg-zinc-900 ${
                          itemOri === 'vertical' ? 'w-12 aspect-[9/16]' : 'w-24 aspect-[16/10]'
                        }`}
                      >
                        <VideoPosterSurface item={item} />
                        {isSelected && (
                          <div className="absolute inset-0 bg-black/35 flex items-center justify-center">
                            <Play className="w-3.5 h-3.5 fill-white text-white" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-white truncate">
                          {item.title || `Filme ${idx + 1}`}
                        </p>
                        {item.subtitle && (
                          <p className="text-[11px] text-white/60 truncate mt-0.5">
                            {item.subtitle}
                          </p>
                        )}
                        {item.durationLabel && (
                          <span className="inline-block text-[10px] text-white/45 tabular-nums mt-1">
                            {item.durationLabel}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        );
      }

      /* 12. Bento Assimétrico — Architectural bento grid with 2x2 hero cell */
      case 'bento-gallery':
        return (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 auto-rows-[210px] sm:auto-rows-[220px] gap-4 sm:gap-5">
            {validVideos.map((item, idx) => {
              const spanCls =
                idx === 0
                  ? 'sm:col-span-2 lg:col-span-2 sm:row-span-2'
                  : idx % 5 === 3
                    ? 'lg:col-span-2'
                    : '';
              return (
                <button
                  key={item.id || idx}
                  type="button"
                  onClick={() => openVideo(idx)}
                  className={`group relative overflow-hidden rounded-2xl bg-zinc-100 shadow-[0_10px_30px_rgba(15,23,42,0.08)] cursor-pointer text-left focus:outline-none ${spanCls}`}
                >
                  <VideoPosterSurface item={item} />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/10 to-transparent opacity-85 group-hover:opacity-95 transition-opacity" />
                  <VideoCardPlayOverlay
                    styleId={playerStyle}
                    buttonColor={resolvedButtonColor}
                    item={item}
                  />
                  <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5 text-white flex items-end justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-[9.5px] font-semibold uppercase tracking-[0.2em] text-white/70 block mb-0.5 tabular-nums">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <p className={`${idx === 0 ? 'text-lg sm:text-2xl' : 'text-sm'} font-semibold tracking-tight truncate`}>
                        {item.title || `Filme ${idx + 1}`}
                      </p>
                    </div>
                    {item.durationLabel && (
                      <span className="text-[11px] font-medium text-white/85 tabular-nums shrink-0">
                        {item.durationLabel}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        );

      /* 13. Moldura Editorial (Polaroid / Passe-partout Gallery Frames) */
      case 'polaroid-scatter': {
        const frameBg =
          isDarkTheme && mode !== 'videos_only'
            ? 'bg-zinc-900 border-white/12 text-white'
            : 'bg-white border-zinc-200/90 text-zinc-900';
        return (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7 sm:gap-9 py-2">
            {validVideos.map((item, idx) => {
              const cardOri = resolveCardOrientation(item, orientation);
              const tiltClass =
                idx % 3 === 0
                  ? 'sm:-rotate-[0.8deg] hover:rotate-0'
                  : idx % 3 === 2
                    ? 'sm:rotate-[0.9deg] hover:rotate-0'
                    : 'hover:scale-[1.01]';
              return (
                <button
                  key={item.id || idx}
                  type="button"
                  onClick={() => openVideo(idx)}
                  className={`group p-3.5 sm:p-4 pb-6 rounded-xl border shadow-[0_18px_45px_rgba(15,23,42,0.1)] transition-all duration-300 text-left cursor-pointer focus:outline-none ${frameBg} ${tiltClass}`}
                >
                  <div
                    className={`relative w-full overflow-hidden rounded-lg bg-zinc-100 ${getAspectClass(
                      cardOri
                    )}`}
                  >
                    <VideoPosterSurface item={item} />
                    <VideoCardPlayOverlay
                      styleId={playerStyle}
                      buttonColor={resolvedButtonColor}
                      item={item}
                    />
                  </div>
                  <div className="mt-4 px-1 flex items-baseline justify-between gap-3">
                    <div className="min-w-0">
                      <p className={`text-sm font-semibold tracking-tight truncate ${ink}`}>
                        {item.title || `Filme ${idx + 1}`}
                      </p>
                      {item.subtitle && (
                        <p className={`text-[11px] truncate mt-0.5 ${subInk}`}>
                          {item.subtitle}
                        </p>
                      )}
                    </div>
                    <span className="text-[11px] font-medium tracking-[0.18em] text-zinc-400 tabular-nums shrink-0">
                      {item.durationLabel || String(idx + 1).padStart(2, '0')}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        );
      }

      /* 14. Linha do Tempo — Alternating vertical editorial chronology */
      case 'timeline-reel':
        return (
          <div className="relative py-2">
            <div className="hidden md:block absolute left-1/2 -translate-x-px top-0 bottom-0 w-px bg-zinc-200/80 dark:bg-white/15" />
            <div className="space-y-10 sm:space-y-14">
              {validVideos.map((item, idx) => {
                const isRight = idx % 2 === 1;
                const cardOri = resolveCardOrientation(item, orientation);
                return (
                  <div
                    key={item.id || idx}
                    className="relative grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-12 items-center"
                  >
                    <div
                      className={`hidden md:flex absolute left-1/2 -translate-x-1/2 w-8 h-8 rounded-full items-center justify-center text-[10px] font-bold tabular-nums shadow-sm z-10 border ${
                        isDarkTheme && mode !== 'videos_only'
                          ? 'bg-zinc-900 border-white/20 text-white'
                          : 'bg-white border-zinc-300 text-zinc-800'
                      }`}
                    >
                      {String(idx + 1).padStart(2, '0')}
                    </div>

                    <div className={isRight ? 'md:order-2' : 'md:order-1'}>
                      <button
                        type="button"
                        onClick={() => openVideo(idx)}
                        className={`group relative overflow-hidden rounded-2xl bg-zinc-100 shadow-[0_16px_42px_rgba(15,23,42,0.12)] cursor-pointer block w-full focus:outline-none ${
                          cardOri === 'vertical'
                            ? 'max-w-[300px] mx-auto aspect-[9/16]'
                            : 'aspect-[16/10]'
                        }`}
                      >
                        <VideoPosterSurface item={item} />
                        <VideoCardPlayOverlay
                          styleId={playerStyle}
                          buttonColor={resolvedButtonColor}
                          item={item}
                        />
                      </button>
                    </div>

                    <div
                      className={`space-y-2 ${
                        isRight ? 'md:order-1 md:text-right' : 'md:order-2 md:text-left'
                      }`}
                    >
                      <span className="text-[10px] font-bold uppercase tracking-[0.26em] text-zinc-400 tabular-nums">
                        Capítulo {String(idx + 1).padStart(2, '0')}
                        {item.durationLabel ? ` · ${item.durationLabel}` : ''}
                      </span>
                      <h3 className={`text-xl sm:text-2xl font-semibold tracking-tight ${ink}`}>
                        {item.title || `Capítulo ${idx + 1}`}
                      </h3>
                      {item.subtitle && (
                        <p className={`text-sm leading-relaxed ${subInk}`}>
                          {item.subtitle}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );

      /* 15. Revista 2 Colunas — Oversized editorial magazine duo */
      case 'duo-editorial':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 sm:gap-12">
            {validVideos.map((item, idx) => {
              const cardOri = resolveCardOrientation(item, orientation);
              return (
                <button
                  key={item.id || idx}
                  type="button"
                  onClick={() => openVideo(idx)}
                  className="group text-left cursor-pointer focus:outline-none block w-full"
                >
                  <div
                    className={`relative overflow-hidden rounded-2xl bg-zinc-100 shadow-[0_18px_48px_rgba(15,23,42,0.1)] ${getAspectClass(
                      cardOri
                    )}`}
                  >
                    <VideoPosterSurface item={item} />
                    <VideoCardPlayOverlay
                      styleId={playerStyle}
                      buttonColor={resolvedButtonColor}
                      item={item}
                    />
                  </div>
                  <div className="mt-4 pt-3 border-t border-zinc-200/80 dark:border-white/15 flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-zinc-400 block mb-1 tabular-nums">
                        {String(idx + 1).padStart(2, '0')}
                        {item.subtitle ? ` · ${item.subtitle}` : ''}
                      </span>
                      <h3 className={`text-lg sm:text-xl font-semibold tracking-tight truncate ${ink}`}>
                        {item.title || `Filme ${idx + 1}`}
                      </h3>
                    </div>
                    {item.durationLabel && (
                      <span className="text-xs font-medium text-zinc-400 tabular-nums shrink-0 mt-1">
                        {item.durationLabel}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        );

      /* 10. Lookbook Stack — Full-breath architectural frames */
      case 'lookbook-stack':
      default:
        return (
          <div className="space-y-14 sm:space-y-20">
            {validVideos.map((item, idx) => {
              const cardOri = resolveCardOrientation(item, orientation);
              return (
                <div key={item.id || idx} className="max-w-4xl mx-auto">
                  <button
                    type="button"
                    onClick={() => openVideo(idx)}
                    className={`group relative overflow-hidden rounded-2xl bg-zinc-100 shadow-[0_20px_55px_rgba(15,23,42,0.1)] cursor-pointer text-left block w-full focus:outline-none ${getAspectClass(
                      cardOri,
                      'hero'
                    )}`}
                  >
                    <VideoPosterSurface item={item} />
                    <VideoCardPlayOverlay
                      styleId={playerStyle}
                      buttonColor={resolvedButtonColor}
                      item={item}
                    />
                  </button>
                  {(item.title || item.subtitle || item.durationLabel) && (
                    <div className="mt-4 flex items-baseline justify-between gap-4 px-1">
                      <div>
                        <h3 className={`text-base sm:text-lg font-medium ${ink}`}>
                          {item.title}
                        </h3>
                        {item.subtitle && (
                          <p className={`text-xs sm:text-sm mt-0.5 ${subInk}`}>
                            {item.subtitle}
                          </p>
                        )}
                      </div>
                      {item.durationLabel && (
                        <span className="text-xs text-zinc-400 tabular-nums shrink-0">
                          {item.durationLabel}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        );
    }
  };

  return (
    <>
      <section
        className={`w-full py-10 sm:py-14 px-4 sm:px-8 rounded-2xl transition-colors ${surfaceWrapperClass}`}
        data-testid="video-gallery-section"
      >
        <div className="max-w-6xl mx-auto">
          {renderSectionHeader()}
          {renderLayout()}
        </div>
      </section>

      {modalIndex !== null && (
        <VideoFullscreenModal
          videos={validVideos}
          activeIndex={modalIndex}
          onClose={() => setModalIndex(null)}
          onChangeIndex={(nextIdx) => setModalIndex(nextIdx)}
          playerStyle={playerStyle}
          buttonColor={resolvedButtonColor}
          globalOrientation={orientation}
          hudConfig={hudConfig}
          allowDownload={allowDownload}
        />
      )}
    </>
  );
}
