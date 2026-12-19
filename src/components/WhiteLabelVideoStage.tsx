import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Film,
  Maximize,
  Minimize,
  Pause,
  Play,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  DEFAULT_VIDEO_BUTTON_COLOR,
  DEFAULT_VIDEO_PLAYING_HUD,
  GalleryVideoItem,
  VideoPlayerStyleId,
  VideoPlayingHudConfig,
  formatVideoDurationSec,
  getVideoButtonInk,
  hexToRgbaSafe,
  parseVideoUrl,
} from '../lib/videoGallery';

export interface WhiteLabelVideoStageProps {
  item: GalleryVideoItem;
  hudConfig?: Partial<VideoPlayingHudConfig>;
  playButtonStyle?: VideoPlayerStyleId;
  buttonColor?: string;
  autoStart?: boolean;
  fitMode?: 'contain' | 'cover';
  className?: string;
  onEnded?: () => void;
}

/** Renders the 10 customizable central Play buttons (reused on pause mask & pre-play overlay) */
export function StagePlayButtonGlyph({
  styleId = 'frosted-circle',
  buttonColor = DEFAULT_VIDEO_BUTTON_COLOR,
  label,
}: {
  styleId?: VideoPlayerStyleId;
  buttonColor?: string;
  label?: string;
}) {
  const color = buttonColor || DEFAULT_VIDEO_BUTTON_COLOR;
  const ink = getVideoButtonInk(color);

  switch (styleId) {
    case 'crisp-white':
      return (
        <span
          className="w-16 h-16 sm:w-18 sm:h-18 rounded-full flex items-center justify-center shadow-2xl transition-transform duration-300 hover:scale-105"
          style={{ backgroundColor: color, color: ink }}
        >
          <Play className="w-6 h-6 fill-current ml-0.5" />
        </span>
      );
    case 'glass-pill':
      return (
        <span
          className="inline-flex items-center gap-2.5 px-6 py-3 rounded-full backdrop-blur-md shadow-2xl border border-white/40 transition-transform duration-300 hover:scale-105"
          style={{ backgroundColor: color, color: ink }}
        >
          <Play className="w-4 h-4 fill-current shrink-0" />
          <span className="text-xs sm:text-sm font-medium tracking-tight">{label || 'Assistir'}</span>
        </span>
      );
    case 'hairline-ring':
      return (
        <span
          className="w-16 h-16 sm:w-18 sm:h-18 rounded-full flex items-center justify-center bg-black/25 backdrop-blur-sm transition-transform duration-300 hover:scale-105"
          style={{ border: `1.75px solid ${color}`, color }}
        >
          <Play className="w-6 h-6 fill-current ml-0.5" />
        </span>
      );
    case 'square-swiss':
      return (
        <span
          className="w-16 h-16 rounded-xl flex items-center justify-center shadow-2xl transition-transform duration-300 hover:scale-105"
          style={{ backgroundColor: color, color: ink }}
        >
          <Play className="w-6 h-6 fill-current ml-0.5" />
        </span>
      );
    case 'double-halo':
      return (
        <span
          className="p-2 rounded-full transition-transform duration-300 hover:scale-105"
          style={{ border: `1.5px solid ${color}B3` }}
        >
          <span
            className="w-14 h-14 rounded-full flex items-center justify-center shadow-xl"
            style={{ backgroundColor: color, color: ink }}
          >
            <Play className="w-5 h-5 fill-current ml-0.5" />
          </span>
        </span>
      );
    case 'quiet-mono':
      return (
        <span
          className="w-14 h-14 flex items-center justify-center drop-shadow-[0_4px_18px_rgba(0,0,0,0.55)] transition-transform duration-300 hover:scale-110"
          style={{ color }}
        >
          <Play className="w-8 h-8 fill-current ml-0.5" />
        </span>
      );
    default:
      return (
        <span
          className="w-16 h-16 sm:w-18 sm:h-18 rounded-full flex items-center justify-center backdrop-blur-md border border-white/35 shadow-2xl transition-transform duration-300 hover:scale-105"
          style={{ backgroundColor: `${color}CC`, color: ink }}
        >
          <Play className="w-6 h-6 fill-current ml-0.5" />
        </span>
      );
  }
}

/** White-label editable HUD overlay shared by WhiteLabelVideoStage & settings live preview */
export function WhiteLabelHudBar({
  hud,
  isPlaying,
  isMuted,
  currentTime,
  duration,
  playbackRate,
  isFullscreen,
  isVisible = true,
  onTogglePlay,
  onToggleMute,
  onSeekRatio,
  onCycleRate,
  onToggleFullscreen,
  isDriveDirectFallbackAvailable,
  onSwitchDriveEmbed,
  previewOnly = false,
}: {
  hud: VideoPlayingHudConfig;
  isPlaying: boolean;
  isMuted: boolean;
  currentTime: number;
  duration: number;
  playbackRate: number;
  isFullscreen: boolean;
  isVisible?: boolean;
  onTogglePlay?: (e?: React.MouseEvent) => void;
  onToggleMute?: (e: React.MouseEvent) => void;
  onSeekRatio?: (ratio: number) => void;
  onCycleRate?: (e: React.MouseEvent) => void;
  onToggleFullscreen?: (e: React.MouseEvent) => void;
  isDriveDirectFallbackAvailable?: boolean;
  onSwitchDriveEmbed?: () => void;
  previewOnly?: boolean;
}) {
  if (hud.hudStyle === 'none') return null;

  const progressPercent =
    duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : previewOnly ? 42 : 0;
  const displayCur = previewOnly ? 68 : currentTime;
  const displayDur = previewOnly ? 162 : duration;

  const barBgOpacity =
    hud.hudStyle === 'bar' && hud.barOpacity === 0 ? 72 : hud.barOpacity;
  const barStyle: React.CSSProperties | undefined =
    barBgOpacity > 0
      ? { backgroundColor: hexToRgbaSafe(hud.barColor, barBgOpacity) }
      : hud.hudStyle === 'bar'
        ? { backgroundColor: 'rgba(15, 23, 42, 0.72)' }
        : undefined;

  const textColor = hud.textColor || '#FFFFFF';
  const progressColor = hud.progressColor || DEFAULT_VIDEO_BUTTON_COLOR;
  const iconShadow = 'drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)]';

  const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (!onSeekRatio) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    onSeekRatio(ratio);
  };

  const progressTrack = hud.showProgressBar ? (
    <div
      role="slider"
      aria-label="Progresso do vídeo"
      aria-valuemin={0}
      aria-valuemax={Math.round(displayDur || 100)}
      aria-valuenow={Math.round(displayCur)}
      onClick={handleProgressClick}
      className="group/prog relative flex-1 h-5 flex items-center cursor-pointer"
    >
      <div className="w-full h-1 rounded-full bg-white/30 overflow-hidden shadow-[0_1px_3px_rgba(0,0,0,0.5)]">
        <div
          className="h-full rounded-full transition-[width] duration-150"
          style={{ width: `${progressPercent}%`, backgroundColor: progressColor }}
        />
      </div>
      <span
        className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full shadow-md opacity-0 group-hover/prog:opacity-100 transition-opacity pointer-events-none"
        style={{ left: `${progressPercent}%`, backgroundColor: progressColor }}
      />
    </div>
  ) : (
    <div className="flex-1" />
  );

  // 1. Minimal style: clean floating icons + thin bottom edge bar
  if (hud.hudStyle === 'minimal') {
    return (
      <div
        className={`absolute inset-x-0 bottom-0 z-30 transition-opacity duration-300 ${
          isVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        style={barStyle}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-3.5 pb-2 pt-3 bg-gradient-to-t from-black/55 to-transparent">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={isPlaying ? 'Pausar vídeo' : 'Reproduzir vídeo'}
              className={`p-1 bg-transparent border-0 hover:scale-110 transition-transform cursor-pointer ${iconShadow}`}
              style={{ color: textColor }}
            >
              {isPlaying ? (
                <Pause className="w-4 h-4 fill-current" />
              ) : (
                <Play className="w-4 h-4 fill-current ml-0.5" />
              )}
            </button>
            {hud.showTime && displayDur > 0 && (
              <span
                className={`text-[11px] font-medium tabular-nums ${iconShadow}`}
                style={{ color: textColor }}
              >
                {formatVideoDurationSec(displayCur) || '0:00'} /{' '}
                {formatVideoDurationSec(displayDur) || '0:00'}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            {hud.showSpeedControl && !previewOnly && (
              <button
                type="button"
                onClick={onCycleRate}
                className={`px-1.5 py-0.5 rounded bg-black/35 text-[10px] font-medium tabular-nums cursor-pointer hover:bg-black/55 transition-colors ${iconShadow}`}
                style={{ color: textColor }}
                title="Velocidade"
              >
                {playbackRate.toFixed(2)}x
              </button>
            )}
            {hud.showVolumeControl && (
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={isMuted ? 'Ativar som' : 'Silenciar'}
                className={`p-1 bg-transparent border-0 hover:scale-110 transition-transform cursor-pointer ${iconShadow}`}
                style={{ color: textColor }}
              >
                {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
            )}
            {hud.showFullscreenControl && (
              <button
                type="button"
                onClick={onToggleFullscreen}
                aria-label={isFullscreen ? 'Sair da tela cheia' : 'Tela cheia'}
                className={`p-1 bg-transparent border-0 hover:scale-110 transition-transform cursor-pointer ${iconShadow}`}
                style={{ color: textColor }}
              >
                {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
              </button>
            )}
          </div>
        </div>

        {hud.showProgressBar && (
          <div
            onClick={handleProgressClick}
            className="w-full h-1 bg-white/25 cursor-pointer hover:h-1.5 transition-all"
          >
            <div
              className="h-full transition-[width] duration-150"
              style={{ width: `${progressPercent}%`, backgroundColor: progressColor }}
            />
          </div>
        )}
      </div>
    );
  }

  // 2. Editorial style: thin progress line above split action strip
  if (hud.hudStyle === 'editorial') {
    return (
      <div
        className={`absolute inset-x-0 bottom-0 z-30 px-4 sm:px-5 pb-3 pt-4 space-y-1.5 bg-gradient-to-t from-black/65 via-black/25 to-transparent transition-opacity duration-300 ${
          isVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        style={barStyle}
        onClick={(e) => e.stopPropagation()}
      >
        {hud.showProgressBar && (
          <div
            onClick={handleProgressClick}
            className="group/prog relative w-full h-4 flex items-center cursor-pointer"
          >
            <div className="w-full h-[3px] rounded-full bg-white/30 overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.45)]">
              <div
                className="h-full rounded-full transition-[width] duration-150"
                style={{ width: `${progressPercent}%`, backgroundColor: progressColor }}
              />
            </div>
            <span
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full shadow opacity-0 group-hover/prog:opacity-100 transition-opacity pointer-events-none"
              style={{ left: `${progressPercent}%`, backgroundColor: progressColor }}
            />
          </div>
        )}

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onTogglePlay}
              className={`p-0.5 bg-transparent border-0 hover:scale-110 transition-transform cursor-pointer ${iconShadow}`}
              style={{ color: textColor }}
            >
              {isPlaying ? (
                <Pause className="w-4 h-4 fill-current" />
              ) : (
                <Play className="w-4 h-4 fill-current ml-0.5" />
              )}
            </button>
            {hud.showTime && (
              <span
                className={`text-[11px] font-medium tabular-nums ${iconShadow}`}
                style={{ color: textColor }}
              >
                {formatVideoDurationSec(displayCur) || '0:00'}
                {displayDur > 0 ? ` / ${formatVideoDurationSec(displayDur)}` : ''}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            {hud.showSpeedControl && !previewOnly && (
              <button
                type="button"
                onClick={onCycleRate}
                className={`px-1.5 py-0.5 rounded bg-white/10 text-[10px] font-medium tabular-nums cursor-pointer hover:bg-white/20 ${iconShadow}`}
                style={{ color: textColor }}
              >
                {playbackRate.toFixed(2)}x
              </button>
            )}
            {hud.showVolumeControl && (
              <button
                type="button"
                onClick={onToggleMute}
                className={`p-0.5 bg-transparent border-0 hover:scale-110 transition-transform cursor-pointer ${iconShadow}`}
                style={{ color: textColor }}
              >
                {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
            )}
            {hud.showFullscreenControl && (
              <button
                type="button"
                onClick={onToggleFullscreen}
                className={`p-0.5 bg-transparent border-0 hover:scale-110 transition-transform cursor-pointer ${iconShadow}`}
                style={{ color: textColor }}
              >
                {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // 3 & 4. 'cinema' (default clean floating borderless) and 'bar' (editable solid/translucent dock)
  return (
    <div
      className={`absolute inset-x-0 bottom-0 z-30 px-3.5 sm:px-5 py-3 transition-opacity duration-300 ${
        hud.hudStyle === 'cinema' && !barStyle
          ? 'bg-gradient-to-t from-black/65 via-black/20 to-transparent pt-8'
          : 'backdrop-blur-md'
      } ${isVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
      style={barStyle}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-center gap-2.5 sm:gap-3.5 w-full">
        <button
          type="button"
          onClick={onTogglePlay}
          aria-label={isPlaying ? 'Pausar vídeo' : 'Reproduzir vídeo'}
          className={`p-1 bg-transparent border-0 hover:scale-110 transition-transform cursor-pointer shrink-0 ${iconShadow}`}
          style={{ color: textColor }}
        >
          {isPlaying ? (
            <Pause className="w-4 h-4 sm:w-[18px] sm:h-[18px] fill-current" />
          ) : (
            <Play className="w-4 h-4 sm:w-[18px] sm:h-[18px] fill-current ml-0.5" />
          )}
        </button>

        {hud.showTime && (
          <span
            className={`text-[11px] sm:text-xs font-medium tabular-nums shrink-0 ${iconShadow}`}
            style={{ color: textColor }}
          >
            {formatVideoDurationSec(displayCur) || '0:00'}
            {displayDur > 0 ? ` / ${formatVideoDurationSec(displayDur)}` : ''}
          </span>
        )}

        {progressTrack}

        {isDriveDirectFallbackAvailable && onSwitchDriveEmbed && (
          <button
            type="button"
            onClick={onSwitchDriveEmbed}
            className="text-[10px] text-white/75 hover:text-white px-2 py-0.5 rounded bg-white/10 cursor-pointer shrink-0"
          >
            Drive
          </button>
        )}

        {hud.showSpeedControl && !previewOnly && (
          <button
            type="button"
            onClick={onCycleRate}
            className={`px-1.5 py-0.5 rounded bg-black/35 hover:bg-black/55 text-[10px] font-medium tabular-nums transition-colors cursor-pointer shrink-0 ${iconShadow}`}
            style={{ color: textColor }}
            title="Velocidade de reprodução"
          >
            {playbackRate.toFixed(2)}x
          </button>
        )}

        {hud.showVolumeControl && (
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={isMuted ? 'Ativar som' : 'Silenciar'}
            className={`p-1 bg-transparent border-0 hover:scale-110 transition-transform cursor-pointer shrink-0 ${iconShadow}`}
            style={{ color: textColor }}
          >
            {isMuted ? (
              <VolumeX className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
            ) : (
              <Volume2 className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
            )}
          </button>
        )}

        {hud.showFullscreenControl && (
          <button
            type="button"
            onClick={onToggleFullscreen}
            aria-label={isFullscreen ? 'Sair da tela cheia' : 'Tela cheia'}
            className={`p-1 bg-transparent border-0 hover:scale-110 transition-transform cursor-pointer shrink-0 ${iconShadow}`}
            style={{ color: textColor }}
          >
            {isFullscreen ? (
              <Minimize className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
            ) : (
              <Maximize className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
            )}
          </button>
        )}
      </div>
    </div>
  );
}

/**
 * White-Label Zero-YouTube-Logo Video Player Engine:
 * 1. Uses youtube-nocookie + controls=1 + loop=0 (no center icons, no playlist overlays)
 * 2. Zero-zoom vertical dead-zone wrapper (top: -160px, height: calc(100% + 320px)) clips top title & bottom logo cleanly
 * 3. Invisible pointer-events z-20 shield blocks all iframe hover/clicks
 * 4. Opaque bg-black paused overlay hides YT "Mais vídeos" pause screen
 * 5. postMessage JS bridge drives play/pause, seek bar, mute/unmute, speed, loop, & container fullscreen
 */
export const WhiteLabelVideoStage: React.FC<WhiteLabelVideoStageProps> = ({
  item,
  hudConfig,
  playButtonStyle = 'frosted-circle',
  buttonColor = DEFAULT_VIDEO_BUTTON_COLOR,
  autoStart = true,
  fitMode = 'contain',
  className = '',
  onEnded,
}) => {
  const hud: VideoPlayingHudConfig = {
    ...DEFAULT_VIDEO_PLAYING_HUD,
    ...(hudConfig || {}),
  };

  const [hasActivated, setHasActivated] = useState(Boolean(autoStart));
  const [forceDriveEmbed, setForceDriveEmbed] = useState(false);

  const parsed = useMemo(
    () =>
      parseVideoUrl(item?.url || '', {
        autoplay: hasActivated,
        muted: false,
        controls: false,
        loop: hud.loop,
        youtubeDeadZone: true,
      }),
    [item?.url, hasActivated, hud.loop]
  );

  const stageRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const hideTimerRef = useRef<number | null>(null);
  const revealTimerRef = useRef<number | null>(null);
  const onEndedRef = useRef(onEnded);
  onEndedRef.current = onEnded;

  const [posterStep, setPosterStep] = useState(0);
  const [iframeLoaded, setIframeLoaded] = useState(false);
  const [iframePlaybackStarted, setIframePlaybackStarted] = useState(false);
  const [playingState, setPlayingState] = useState(Boolean(autoStart));
  const [mutedState, setMutedState] = useState(false);
  const [isVideoBuffering, setIsVideoBuffering] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [hudVisible, setHudVisible] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const playerInstanceId = useMemo(
    () => `fp-wl-${item?.id || 'vid'}-${Math.random().toString(36).slice(2, 7)}`,
    [item?.id]
  );

  const isHtml5Active = parsed.playableType === 'html5' && Boolean(parsed.streamUrl) && !forceDriveEmbed;
  const isEmbedActive = !isHtml5Active && Boolean(parsed.embedUrl || item?.url);
  const usesCustomDeadZone =
    parsed.provider === 'youtube' || parsed.provider === 'vimeo';

  const posterCandidates = useMemo(() => {
    const arr: string[] = [];
    if (item?.posterUrl) arr.push(item.posterUrl);
    if (parsed.defaultPosterUrl && parsed.defaultPosterUrl !== item?.posterUrl) {
      arr.push(parsed.defaultPosterUrl);
    }
    if (parsed.fallbackPosterUrl) arr.push(parsed.fallbackPosterUrl);
    return arr;
  }, [item?.posterUrl, parsed.defaultPosterUrl, parsed.fallbackPosterUrl]);

  const resolvedPoster = posterCandidates[posterStep] || '';

  const scheduleIframeReveal = useCallback((delayMs = 0) => {
    if (delayMs <= 0) {
      if (revealTimerRef.current) {
        window.clearTimeout(revealTimerRef.current);
        revealTimerRef.current = null;
      }
      setIframePlaybackStarted(true);
      return;
    }
    if (revealTimerRef.current) return;
    revealTimerRef.current = window.setTimeout(() => {
      revealTimerRef.current = null;
      setIframePlaybackStarted(true);
    }, delayMs);
  }, []);

  // Reset per-video state
  useEffect(() => {
    if (revealTimerRef.current) {
      window.clearTimeout(revealTimerRef.current);
      revealTimerRef.current = null;
    }
    setForceDriveEmbed(false);
    setHasActivated(Boolean(autoStart));
    setPosterStep(0);
    setIframeLoaded(false);
    setIframePlaybackStarted(false);
    setPlayingState(Boolean(autoStart));
    setMutedState(false);
    setIsVideoBuffering(Boolean(autoStart));
    setCurrentTime(0);
    setDuration(0);
    setPlaybackRate(1);
    setHudVisible(true);
  }, [item?.id, item?.url, autoStart]);

  useEffect(() => {
    return () => {
      if (revealTimerRef.current) window.clearTimeout(revealTimerRef.current);
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    };
  }, []);

  // Automatically pause gallery music while this video stage plays and release when paused/ended/unmounted
  useEffect(() => {
    if (!hasActivated || !playingState) return;
    const source = `video-stage-${playerInstanceId}`;
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('frameplus:pause-gallery-music', { detail: { source } }));
    }
    return () => {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('frameplus:resume-gallery-music', { detail: { source } }));
      }
    };
  }, [hasActivated, playingState, playerInstanceId]);

  // Fast safety reveal fallback after iframe loads
  useEffect(() => {
    if (!hasActivated || !iframeLoaded || iframePlaybackStarted) return;
    if (parsed.provider !== 'youtube' && parsed.provider !== 'vimeo') return;
    const t = window.setTimeout(() => setIframePlaybackStarted(true), 650);
    return () => window.clearTimeout(t);
  }, [hasActivated, iframeLoaded, iframePlaybackStarted, parsed.provider, parsed.embedUrl]);

  // Native Fullscreen sync
  useEffect(() => {
    const onFs = () => {
      const fsEl = document.fullscreenElement;
      setIsFullscreen(Boolean(fsEl && stageRef.current && fsEl === stageRef.current));
    };
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  // Auto-hide HUD when playing
  const bumpHud = useCallback(() => {
    setHudVisible(true);
    if (hideTimerRef.current) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
    if (hud.autoHide && playingState) {
      hideTimerRef.current = window.setTimeout(() => {
        setHudVisible(false);
      }, 2600);
    }
  }, [hud.autoHide, playingState]);

  useEffect(() => {
    if (!playingState || !hud.autoHide) {
      setHudVisible(true);
      if (hideTimerRef.current) {
        window.clearTimeout(hideTimerRef.current);
        hideTimerRef.current = null;
      }
      return;
    }
    bumpHud();
  }, [playingState, hud.autoHide, bumpHud]);

  const sendEmbedCommand = useCallback(
    (
      action: 'play' | 'pause' | 'mute' | 'unmute' | 'seek' | 'rate' | 'listen',
      value?: number
    ) => {
      const win = iframeRef.current?.contentWindow;
      if (!win) return;
      try {
        if (parsed.provider === 'youtube') {
          if (action === 'listen') {
            win.postMessage(
              JSON.stringify({ event: 'listening', id: playerInstanceId, channel: 'widget' }),
              '*'
            );
            win.postMessage(
              JSON.stringify({
                event: 'command',
                func: 'addEventListener',
                args: ['onStateChange'],
                id: playerInstanceId,
              }),
              '*'
            );
          } else if (action === 'play') {
            win.postMessage(JSON.stringify({ event: 'command', func: 'playVideo', args: [] }), '*');
          } else if (action === 'pause') {
            win.postMessage(JSON.stringify({ event: 'command', func: 'pauseVideo', args: [] }), '*');
          } else if (action === 'mute') {
            win.postMessage(JSON.stringify({ event: 'command', func: 'mute', args: [] }), '*');
          } else if (action === 'unmute') {
            win.postMessage(JSON.stringify({ event: 'command', func: 'unMute', args: [] }), '*');
            win.postMessage(JSON.stringify({ event: 'command', func: 'setVolume', args: [100] }), '*');
          } else if (action === 'seek' && typeof value === 'number') {
            win.postMessage(
              JSON.stringify({ event: 'command', func: 'seekTo', args: [value, true] }),
              '*'
            );
          } else if (action === 'rate' && typeof value === 'number') {
            win.postMessage(
              JSON.stringify({ event: 'command', func: 'setPlaybackRate', args: [value] }),
              '*'
            );
          }
        } else if (parsed.provider === 'vimeo') {
          if (action === 'listen') {
            ['timeupdate', 'play', 'pause', 'ended'].forEach((evt) => {
              win.postMessage(JSON.stringify({ method: 'addEventListener', value: evt }), '*');
            });
            win.postMessage(JSON.stringify({ method: 'getDuration' }), '*');
          } else if (action === 'play') {
            win.postMessage(JSON.stringify({ method: 'play' }), '*');
          } else if (action === 'pause') {
            win.postMessage(JSON.stringify({ method: 'pause' }), '*');
          } else if (action === 'mute') {
            win.postMessage(JSON.stringify({ method: 'setVolume', value: 0 }), '*');
          } else if (action === 'unmute') {
            win.postMessage(JSON.stringify({ method: 'setVolume', value: 1 }), '*');
          } else if (action === 'seek' && typeof value === 'number') {
            win.postMessage(JSON.stringify({ method: 'setCurrentTime', value }), '*');
          } else if (action === 'rate' && typeof value === 'number') {
            win.postMessage(JSON.stringify({ method: 'setPlaybackRate', value }), '*');
          }
        }
      } catch {}
    },
    [parsed.provider, playerInstanceId]
  );

  // postMessage listener for YouTube & Vimeo telemetry
  useEffect(() => {
    if (!hasActivated || !isEmbedActive) return;
    if (parsed.provider !== 'youtube' && parsed.provider !== 'vimeo') return;

    const handleMessage = (event: MessageEvent) => {
      if (!iframeRef.current || event.source !== iframeRef.current.contentWindow) return;
      let data: any = event.data;
      if (typeof data === 'string') {
        try {
          data = JSON.parse(data);
        } catch {
          return;
        }
      }
      if (!data || typeof data !== 'object') return;

      if (parsed.provider === 'youtube') {
        if (data.event === 'infoDelivery' && data.info) {
          if (typeof data.info.duration === 'number' && data.info.duration > 0) {
            setDuration(data.info.duration);
          }
          if (typeof data.info.currentTime === 'number' && data.info.currentTime >= 0) {
            setCurrentTime(data.info.currentTime);
            if (data.info.currentTime > 0) {
              setIframePlaybackStarted(true);
            }
          }
          if (typeof data.info.playerState === 'number') {
            if (data.info.playerState === 1) {
              setPlayingState(true);
              scheduleIframeReveal(0);
            } else if (data.info.playerState === 2) {
              setPlayingState(false);
            } else if (data.info.playerState === 0) {
              if (hud.loop) {
                sendEmbedCommand('seek', 0.1);
                sendEmbedCommand('play');
              } else {
                setPlayingState(false);
                onEndedRef.current?.();
              }
            }
          }
        } else if (data.event === 'onStateChange') {
          if (data.info === 1) {
            setPlayingState(true);
            scheduleIframeReveal(0);
          } else if (data.info === 2) {
            setPlayingState(false);
          } else if (data.info === 0) {
            if (hud.loop) {
              sendEmbedCommand('seek', 0.1);
              sendEmbedCommand('play');
            } else {
              setPlayingState(false);
              onEndedRef.current?.();
            }
          }
        }
      } else if (parsed.provider === 'vimeo') {
        if (data.event === 'timeupdate' && data.data) {
          if (typeof data.data.seconds === 'number') {
            setCurrentTime(data.data.seconds);
            if (data.data.seconds > 0) setIframePlaybackStarted(true);
          }
          if (typeof data.data.duration === 'number' && data.data.duration > 0) {
            setDuration(data.data.duration);
          }
        } else if (data.method === 'getDuration' && typeof data.value === 'number') {
          setDuration(data.value);
        } else if (data.event === 'play') {
          setPlayingState(true);
          scheduleIframeReveal(0);
        } else if (data.event === 'pause') {
          setPlayingState(false);
        } else if (data.event === 'ended') {
          if (hud.loop) {
            sendEmbedCommand('seek', 0.1);
            sendEmbedCommand('play');
          } else {
            setPlayingState(false);
            onEndedRef.current?.();
          }
        }
      }
    };

    window.addEventListener('message', handleMessage);
    const handshakeTimer = window.setInterval(() => {
      sendEmbedCommand('listen');
    }, 350);
    const stopHandshake = window.setTimeout(() => window.clearInterval(handshakeTimer), 4000);

    return () => {
      window.removeEventListener('message', handleMessage);
      window.clearInterval(handshakeTimer);
      window.clearTimeout(stopHandshake);
    };
  }, [hasActivated, isEmbedActive, parsed.provider, parsed.embedUrl, hud.loop, sendEmbedCommand, scheduleIframeReveal]);

  // Direct HTML5 <video> autoplay + graceful audio unlock
  useEffect(() => {
    const el = videoRef.current;
    if (!el || !isHtml5Active || !hasActivated) return;

    let cancelled = false;
    el.muted = mutedState;
    if (!mutedState) el.volume = 1;
    el.play()
      .then(() => {
        if (!cancelled) setPlayingState(true);
      })
      .catch(() => {
        if (cancelled) return;
        el.muted = true;
        setMutedState(true);
        el.play()
          .then(() => {
            if (!cancelled) setPlayingState(true);
          })
          .catch(() => {});
      });
    return () => {
      cancelled = true;
    };
  }, [isHtml5Active, hasActivated, parsed.streamUrl]);

  const handleTogglePlay = useCallback(
    (e?: React.MouseEvent) => {
      e?.stopPropagation();
      bumpHud();

      if (!hasActivated) {
        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('frameplus:pause-gallery-music', { detail: { source: `video-stage-${playerInstanceId}` } })
          );
        }
        setHasActivated(true);
        setPlayingState(true);
        return;
      }

      if (isHtml5Active && videoRef.current) {
        if (videoRef.current.paused) {
          if (typeof window !== 'undefined') {
            window.dispatchEvent(
              new CustomEvent('frameplus:pause-gallery-music', { detail: { source: `video-stage-${playerInstanceId}` } })
            );
          }
          videoRef.current.play().catch(() => {});
          setPlayingState(true);
        } else {
          videoRef.current.pause();
          setPlayingState(false);
        }
        return;
      }

      if (playingState) {
        sendEmbedCommand('pause');
        setPlayingState(false);
      } else {
        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('frameplus:pause-gallery-music', { detail: { source: `video-stage-${playerInstanceId}` } })
          );
        }
        sendEmbedCommand('play');
        setPlayingState(true);
      }
    },
    [bumpHud, hasActivated, isHtml5Active, playingState, sendEmbedCommand, playerInstanceId]
  );

  const handleToggleMute = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      bumpHud();
      const next = !mutedState;
      setMutedState(next);
      if (isHtml5Active && videoRef.current) {
        videoRef.current.muted = next;
        if (!next) videoRef.current.volume = 1;
      } else {
        sendEmbedCommand(next ? 'mute' : 'unmute');
      }
    },
    [bumpHud, mutedState, isHtml5Active, sendEmbedCommand]
  );

  const handleSeekRatio = useCallback(
    (ratio: number) => {
      bumpHud();
      if (!duration || duration <= 0) return;
      const targetSec = ratio * duration;
      setCurrentTime(targetSec);
      if (isHtml5Active && videoRef.current) {
        videoRef.current.currentTime = targetSec;
      } else {
        sendEmbedCommand('seek', targetSec);
      }
    },
    [bumpHud, duration, isHtml5Active, sendEmbedCommand]
  );

  const handleCycleRate = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      bumpHud();
      const rates = [1, 1.25, 1.5, 2];
      const next = rates[(rates.indexOf(playbackRate) + 1) % rates.length];
      setPlaybackRate(next);
      if (isHtml5Active && videoRef.current) {
        videoRef.current.playbackRate = next;
      } else {
        sendEmbedCommand('rate', next);
      }
    },
    [bumpHud, playbackRate, isHtml5Active, sendEmbedCommand]
  );

  const handleToggleFullscreen = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      bumpHud();
      const target = stageRef.current;
      if (!target) return;
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      } else if (target.requestFullscreen) {
        target.requestFullscreen().catch(() => {});
      }
    },
    [bumpHud]
  );

  // Spacebar shortcut for play/pause
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === ' ') {
        e.preventDefault();
        handleTogglePlay();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleTogglePlay]);

  if (!item?.url) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-black text-zinc-500">
        <Film className="w-10 h-10 opacity-40" />
      </div>
    );
  }

  return (
    <div
      ref={stageRef}
      onMouseMove={bumpHud}
      onMouseEnter={bumpHud}
      className={`group/wlstage relative w-full h-full overflow-hidden bg-black select-none ${className}`}
    >
      {/* 1. Direct HTML5 Video (<video> for MP4, WebM, MOV, R2, Google Drive stream) */}
      {hasActivated && isHtml5Active && parsed.streamUrl ? (
        <video
          key={`${item.id}-${parsed.streamUrl}`}
          ref={videoRef}
          src={parsed.streamUrl}
          poster={resolvedPoster || undefined}
          preload="auto"
          autoPlay
          muted={mutedState}
          loop={hud.loop}
          playsInline
          controls={false}
          disablePictureInPicture
          controlsList="nodownload noplaybackrate noremoteplayback"
          onLoadStart={() => setIsVideoBuffering(true)}
          onWaiting={() => setIsVideoBuffering(true)}
          onLoadedMetadata={(e) => {
            const d = e.currentTarget.duration;
            if (Number.isFinite(d) && d > 0) setDuration(d);
            e.currentTarget.playbackRate = playbackRate;
          }}
          onLoadedData={() => setIsVideoBuffering(false)}
          onCanPlay={() => setIsVideoBuffering(false)}
          onPlaying={() => {
            setIsVideoBuffering(false);
            setPlayingState(true);
          }}
          onTimeUpdate={(e) => {
            setIsVideoBuffering(false);
            setCurrentTime(e.currentTarget.currentTime);
          }}
          onPlay={() => setPlayingState(true)}
          onPause={() => setPlayingState(false)}
          onEnded={() => {
            setPlayingState(false);
            onEndedRef.current?.();
          }}
          onError={() => {
            setIsVideoBuffering(false);
            if (parsed.embedUrl) setForceDriveEmbed(true);
          }}
          className={`absolute inset-0 w-full h-full ${
            fitMode === 'cover' ? 'object-cover' : 'object-contain'
          } bg-black pointer-events-none`}
        />
      ) : null}

      {/* Buffering Indicator while video seeks/buffers (e.g. .mov moov atom or Drive proxy) */}
      {hasActivated && isHtml5Active && isVideoBuffering && playingState && (
        <div className="absolute inset-0 z-15 flex items-center justify-center pointer-events-none">
          <div className="w-11 h-11 rounded-full bg-black/55 backdrop-blur-md border border-white/15 flex items-center justify-center">
            <div className="w-5 h-5 rounded-full border-2 border-white/25 border-t-white animate-spin" />
          </div>
        </div>
      )}

      {/* 2. White-Label Embed Frame (YouTube zero-zoom dead-zone or Vimeo or Drive /preview fallback) */}
      {hasActivated && isEmbedActive ? (
        <div className={`absolute inset-0 overflow-hidden ${usesCustomDeadZone ? 'pointer-events-none' : 'pointer-events-auto'}`}>
          <iframe
            key={`${item.id}-${parsed.embedUrl || item.url}`}
            ref={iframeRef}
            src={parsed.embedUrl || item.url}
            title={item.title || 'Vídeo'}
            tabIndex={usesCustomDeadZone ? -1 : 0}
            allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
            referrerPolicy="strict-origin-when-cross-origin"
            onLoad={() => {
              setIframeLoaded(true);
              sendEmbedCommand('listen');
            }}
            className={`absolute left-0 w-full border-0 opacity-100 ${
              usesCustomDeadZone ? 'pointer-events-none' : 'pointer-events-auto'
            }`}
            style={
              parsed.provider === 'youtube'
                ? {
                    // Zero-zoom vertical dead-zone: keeps 100% width with 0% horizontal zoom
                    // while clipping top title bar & bottom YouTube bar/logo cleanly outside!
                    top: '-160px',
                    height: 'calc(100% + 320px)',
                  }
                : {
                    top: 0,
                    height: '100%',
                  }
            }
          />
          {/* Startup mask using poster until postMessage confirms frame started playing (no YouTube flash) */}
          {resolvedPoster && usesCustomDeadZone && (
            <div
              className={`absolute inset-0 z-10 pointer-events-none bg-black transition-opacity duration-200 ${
                iframePlaybackStarted ? 'opacity-0' : 'opacity-100'
              }`}
            >
              <img
                src={resolvedPoster}
                alt={item.title || 'Vídeo'}
                draggable={false}
                referrerPolicy="no-referrer"
                onError={() => setPosterStep((p) => p + 1)}
                className="w-full h-full object-cover opacity-85"
              />
            </div>
          )}
        </div>
      ) : null}

      {/* 3. Full-bleed invisible shield over YouTube/Vimeo/HTML5 stage blocking native hover chrome */}
      {hasActivated && usesCustomDeadZone && (
        <div
          role="button"
          tabIndex={0}
          aria-label={playingState ? 'Pausar vídeo' : 'Continuar vídeo'}
          onClick={handleTogglePlay}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleTogglePlay();
            }
          }}
          className="absolute inset-0 z-20 cursor-pointer bg-transparent"
        />
      )}

      {/* For HTML5 direct video, click anywhere on video toggles play/pause cleanly */}
      {hasActivated && isHtml5Active && (
        <div
          role="button"
          tabIndex={0}
          aria-label={playingState ? 'Pausar vídeo' : 'Continuar vídeo'}
          onClick={handleTogglePlay}
          className="absolute inset-0 z-20 cursor-pointer bg-transparent"
        />
      )}

      {/* 4. Opaque Paused Overlay (completely hides YouTube paused "Mais vídeos" & red logo!) */}
      {hasActivated && !playingState && (usesCustomDeadZone || isHtml5Active) && (
        <div
          onClick={handleTogglePlay}
          className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-black cursor-pointer overflow-hidden"
        >
          {resolvedPoster && (
            <img
              src={resolvedPoster}
              alt={item.title || 'Vídeo pausado'}
              draggable={false}
              referrerPolicy="no-referrer"
              onError={() => setPosterStep((p) => p + 1)}
              className="absolute inset-0 w-full h-full object-cover opacity-70 pointer-events-none"
            />
          )}
          <div className="relative z-10">
            <StagePlayButtonGlyph styleId={playButtonStyle as VideoPlayerStyleId} buttonColor={buttonColor} />
          </div>
        </div>
      )}

      {/* 5. Pre-Play Cover (when autoStart is false) */}
      {!hasActivated && (
        <button
          type="button"
          onClick={handleTogglePlay}
          className="absolute inset-0 z-20 w-full h-full bg-black flex items-center justify-center cursor-pointer border-0 p-0"
        >
          {resolvedPoster && (
            <img
              src={resolvedPoster}
              alt={item.title || 'Vídeo'}
              draggable={false}
              referrerPolicy="no-referrer"
              onError={() => setPosterStep((p) => p + 1)}
              className="absolute inset-0 w-full h-full object-cover opacity-80"
            />
          )}
          <div className="relative z-10">
            <StagePlayButtonGlyph styleId={playButtonStyle as VideoPlayerStyleId} buttonColor={buttonColor} />
          </div>
        </button>
      )}

      {/* Optional Editable Watermark Badge */}
      {hud.watermarkText && hud.watermarkText.trim() !== '' && (
        <div
          className="absolute top-3.5 left-4 z-30 px-2.5 py-1 rounded-full text-[10px] font-semibold tracking-wider uppercase backdrop-blur-md border border-white/15 pointer-events-none"
          style={{
            backgroundColor: hexToRgbaSafe(hud.barColor, Math.max(40, Math.min(85, hud.barOpacity || 55))),
            color: hud.textColor,
          }}
        >
          {hud.watermarkText}
        </div>
      )}

      {/* Title pill shown subtly at top-left when HUD visible */}
      {item.title && hud.hudStyle !== 'none' && (
        <div
          className={`absolute top-3.5 left-4 z-30 max-w-[70%] pointer-events-none transition-opacity duration-300 ${
            hud.watermarkText?.trim() ? 'top-11' : ''
          } ${!hud.autoHide || hudVisible || !playingState ? 'opacity-100' : 'opacity-0'}`}
        >
          <span
            className="text-xs sm:text-sm font-medium drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)] truncate block"
            style={{ color: hud.textColor }}
          >
            {item.title}
          </span>
        </div>
      )}

      {/* Editable White-Label Control HUD */}
      {hasActivated && (usesCustomDeadZone || isHtml5Active) && (
        <WhiteLabelHudBar
          hud={hud}
          isPlaying={playingState}
          isMuted={mutedState}
          currentTime={currentTime}
          duration={duration}
          playbackRate={playbackRate}
          isFullscreen={isFullscreen}
          isVisible={!hud.autoHide || hudVisible || !playingState}
          onTogglePlay={handleTogglePlay}
          onToggleMute={handleToggleMute}
          onSeekRatio={handleSeekRatio}
          onCycleRate={handleCycleRate}
          onToggleFullscreen={handleToggleFullscreen}
          isDriveDirectFallbackAvailable={parsed.provider === 'drive' && Boolean(parsed.embedUrl)}
          onSwitchDriveEmbed={() => setForceDriveEmbed(true)}
        />
      )}
    </div>
  );
};
