import React, { useEffect, useState } from 'react';
import { Film, Maximize2, Pause, Play, Video as VideoIcon } from 'lucide-react';
import { formatVideoDuration } from '../utils/videoUtils';

export function GalleryVideoThumbnail({
  url,
  posterUrl,
  duration,
  className = 'w-full h-full object-cover',
  allowInlinePlay = true,
  isProtected = false,
  onExpand,
  onSelectClick,
  badgePosition = 'bottom-left'
}: {
  url: string;
  posterUrl?: string | null;
  duration?: number | null;
  className?: string;
  allowInlinePlay?: boolean;
  isProtected?: boolean;
  onExpand?: () => void;
  onSelectClick?: () => void;
  badgePosition?: 'bottom-left' | 'top-right';
}) {
  const [isPlayingInline, setIsPlayingInline] = useState(false);
  const [liveDuration, setLiveDuration] = useState<number | null>(duration || null);
  const [posterFailed, setPosterFailed] = useState(false);
  const [videoPreviewError, setVideoPreviewError] = useState(false);

  useEffect(() => {
    setIsPlayingInline(false);
    setPosterFailed(false);
    setVideoPreviewError(false);
    setLiveDuration(duration || null);
  }, [url, duration]);

  const formattedDuration = formatVideoDuration(liveDuration);

  if (isPlayingInline && allowInlinePlay) {
    return (
      <div
        className="relative w-full h-full bg-black flex items-center justify-center overflow-hidden rounded-[inherit]"
        onClick={(e) => e.stopPropagation()}
      >
        <video
          src={url}
          poster={posterUrl && !posterFailed ? posterUrl : undefined}
          controls
          autoPlay
          playsInline
          controlsList={isProtected ? 'nodownload' : undefined}
          disablePictureInPicture={isProtected}
          onContextMenu={(e) => {
            if (isProtected) e.preventDefault();
          }}
          className="w-full h-full max-h-[75vh] object-contain bg-black outline-none"
        />
        <div className="absolute top-2.5 right-2.5 z-20 flex items-center gap-1.5">
          {onExpand && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsPlayingInline(false);
                onExpand();
              }}
              className="p-2 rounded-full bg-black/65 hover:bg-black/85 text-white backdrop-blur-md border border-white/15 transition-all cursor-pointer"
              title="Abrir em tela cheia"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsPlayingInline(false);
            }}
            className="p-2 rounded-full bg-black/65 hover:bg-black/85 text-white backdrop-blur-md border border-white/15 transition-all cursor-pointer"
            title="Voltar para miniatura"
          >
            <Pause className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="relative w-full h-full overflow-hidden bg-zinc-900 rounded-[inherit] flex items-center justify-center group/video"
      onClick={(e) => {
        if (onSelectClick) {
          onSelectClick();
        } else if (allowInlinePlay) {
          e.stopPropagation();
          setIsPlayingInline(true);
        } else if (onExpand) {
          e.stopPropagation();
          onExpand();
        }
      }}
    >
      {posterUrl && !posterFailed ? (
        <img
          src={posterUrl}
          alt="Thumbnail do vídeo"
          className={`${className} transition-transform duration-500 group-hover/video:scale-[1.03]`}
          loading="lazy"
          draggable={false}
          referrerPolicy="no-referrer"
          onError={() => setPosterFailed(true)}
        />
      ) : !videoPreviewError ? (
        <video
          src={`${url}#t=0.4`}
          preload="metadata"
          muted
          playsInline
          onLoadedMetadata={(e) => {
            const vid = e.currentTarget;
            if (!liveDuration && isFinite(vid.duration) && vid.duration > 0) {
              setLiveDuration(vid.duration);
            }
          }}
          onError={() => setVideoPreviewError(true)}
          className={`${className} pointer-events-none transition-transform duration-500 group-hover/video:scale-[1.03]`}
        />
      ) : (
        <div className="w-full h-full min-h-[160px] flex flex-col items-center justify-center bg-gradient-to-br from-zinc-900 via-zinc-800 to-zinc-900 text-zinc-400 gap-2 p-4">
          <Film className="w-8 h-8 text-zinc-500" />
          <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            Vídeo
          </span>
        </div>
      )}

      {/* Subtle gradient scrim for contrast */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent pointer-events-none" />

      {/* Center Play Button */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          if (allowInlinePlay) {
            setIsPlayingInline(true);
          } else if (onExpand) {
            onExpand();
          }
        }}
        aria-label="Reproduzir vídeo"
        className="absolute inset-0 m-auto w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-black/55 hover:bg-[#D05634] text-white backdrop-blur-md border border-white/30 shadow-xl flex items-center justify-center transition-all duration-200 hover:scale-110 active:scale-95 cursor-pointer z-10"
      >
        <Play className="w-5 h-5 sm:w-6 sm:h-6 fill-current ml-0.5" />
      </button>

      {/* Expand to theater player button when inline play is enabled */}
      {allowInlinePlay && onExpand && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onExpand();
          }}
          title="Abrir player ampliado"
          className="absolute top-2.5 right-2.5 z-10 p-2 rounded-full bg-black/50 hover:bg-black/75 text-white backdrop-blur-md border border-white/15 opacity-0 group-hover/video:opacity-100 transition-opacity cursor-pointer"
        >
          <Maximize2 className="w-3.5 h-3.5" />
        </button>
      )}

      {/* Video & Duration Badge */}
      <div
        className={`absolute z-10 pointer-events-none flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/65 backdrop-blur-md text-white text-[10px] font-bold tracking-wider uppercase border border-white/15 ${
          badgePosition === 'top-right' ? 'top-2.5 right-2.5' : 'bottom-2.5 left-2.5'
        }`}
      >
        <VideoIcon className="w-3 h-3 text-[#ff8b6a]" />
        <span>{formattedDuration || 'Vídeo'}</span>
      </div>
    </div>
  );
}
