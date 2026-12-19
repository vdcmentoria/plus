import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Heart,
  Lightbulb,
  LightbulbOff,
  ListMusic,
  Loader2,
  Maximize2,
  Minimize2,
  Music2,
  Pause,
  Play,
  Search,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  SUGGESTED_WEDDING_TRACKS,
  SlideshowAudioEngine,
  SlideshowTrack,
  fetchSuggestedWeddingTracks,
  formatTrackDuration,
  resolveGallerySlideshowPlaylist,
  searchMusicCatalog,
  unlockSlideshowAudioOnGesture,
} from '../lib/slideshowAudioEngine';
import { SecureCanvasViewer } from './SecurePhotoProtection';

export interface SlideshowThemeVars {
  bg: string;
  text: string;
  isDark: boolean;
  primary: string;
}

export interface GallerySlideshowProps {
  isOpen: boolean;
  initialIndex?: number;
  media: string[];
  collection: any;
  isVideoUrl: (url: string, meta?: any) => boolean;
  getMediaThumbnailUrl: (url: string, collection?: any) => string | null;
  resolveImageCandidates?: (url: string, width?: number) => string[];
  photobookSelection: string[];
  togglePhotobookSelection?: (url: string) => void;
  allowDownload: boolean;
  downloadedIndices?: number[];
  onDownloadSingle?: (url: string, index: number) => Promise<void> | void;
  isDownloadingSingle?: boolean;
  effectiveAntiPrint: boolean;
  clientEmail?: string;
  sessionId?: string;
  sessionSecret?: string;
  accentColor?: string;
  themeVars?: SlideshowThemeVars;
  onClose: () => void;
}

const INTERVAL_OPTIONS = [4, 6, 9, 12];

export function GallerySlideshow({
  isOpen,
  initialIndex = 0,
  media,
  collection,
  isVideoUrl,
  getMediaThumbnailUrl,
  resolveImageCandidates,
  photobookSelection,
  togglePhotobookSelection,
  allowDownload,
  downloadedIndices = [],
  onDownloadSingle,
  isDownloadingSingle = false,
  effectiveAntiPrint,
  clientEmail = 'anon@anon.com',
  sessionId = '',
  sessionSecret = '',
  accentColor = '#D05634',
  themeVars,
  onClose,
}: GallerySlideshowProps) {
  // Build slideshow playlist skipping video-only items (keeping photos crisp)
  const slides = useMemo(() => {
    const out: { url: string; originalIndex: number }[] = [];
    (media || []).forEach((url, idx) => {
      if (!url) return;
      if (isVideoUrl(url, collection?.mediaMetadata)) return;
      out.push({ url, originalIndex: idx });
    });
    return out;
  }, [media, collection?.mediaMetadata, isVideoUrl]);

  // Enriched suggested wedding catalog (artworks + Deezer 30s fallback + durations)
  const [suggestedTracks, setSuggestedTracks] = useState<SlideshowTrack[]>(SUGGESTED_WEDDING_TRACKS);

  useEffect(() => {
    if (!isOpen) return;
    let alive = true;
    fetchSuggestedWeddingTracks()
      .then((list) => {
        if (alive && Array.isArray(list) && list.length > 0) {
          setSuggestedTracks(list);
        }
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [isOpen]);

  const customTracks = useMemo<SlideshowTrack[]>(() => {
    if (!Array.isArray(collection?.slideshowTracks)) return [];
    return collection.slideshowTracks
      .filter((t: any) => t && t.id && t.title && t.source !== 'builtin')
      .map((t: any) => ({
        id: String(t.id),
        title: String(t.title),
        artist: String(t.artist || 'Música da Galeria'),
        source:
          t.source === 'upload' || t.source === 'url' || t.source === 'youtube' || t.source === 'catalog'
            ? t.source
            : 'catalog',
        coverUrl: t.coverUrl ? String(t.coverUrl) : undefined,
        youtubeId: t.youtubeId ? String(t.youtubeId) : undefined,
        previewUrl: t.previewUrl ? String(t.previewUrl) : undefined,
        url: t.url ? String(t.url).trim() : undefined,
        searchQuery: t.searchQuery ? String(t.searchQuery) : `${t.title} ${t.artist || ''}`.trim(),
        tag: t.tag ? String(t.tag) : undefined,
        durationSec: t.durationSec ? Number(t.durationSec) : undefined,
      }));
  }, [collection?.slideshowTracks]);

  const tracks = useMemo(
    () => resolveGallerySlideshowPlaylist(collection, suggestedTracks),
    [collection, suggestedTracks]
  );

  const defaultTrackId = useMemo(() => {
    const preferred = collection?.slideshowDefaultTrackId;
    if (preferred && tracks.some((t) => t.id === preferred)) return preferred;
    const firstCustom = customTracks[0];
    if (firstCustom) return firstCustom.id;
    const dogDays = tracks.find((t) => t.id === 'seed:dog-days');
    return dogDays?.id || tracks[0]?.id || 'seed:dog-days';
  }, [collection?.slideshowDefaultTrackId, customTracks, tracks]);

  const configuredInterval = useMemo(() => {
    const v = Number(collection?.slideshowIntervalSec);
    return Number.isFinite(v) && v >= 1 && v <= 60 ? v : 6;
  }, [collection?.slideshowIntervalSec]);

  const showWaves = collection?.slideshowShowWaves !== false;
  const allowVisitorTrackSwitch = collection?.slideshowAllowVisitorTrackSwitch !== false;
  const autoplayMusic = collection?.slideshowAutoplayMusic !== false;

  const [currentIdx, setCurrentIdx] = useState(0);
  const [prevIdx, setPrevIdx] = useState<number | null>(null);
  const [isPlayingSlide, setIsPlayingSlide] = useState(true);
  const [intervalSec, setIntervalSec] = useState(configuredInterval);
  const [slideProgress, setSlideProgress] = useState(0);

  // Audio state
  const engineRef = useRef<SlideshowAudioEngine | null>(null);
  const [activeTrackId, setActiveTrackId] = useState<string>(defaultTrackId);
  const [activeSearchTrack, setActiveSearchTrack] = useState<SlideshowTrack | null>(null);
  const [trackMetaMap, setTrackMetaMap] = useState<
    Record<string, { coverUrl?: string; youtubeId?: string; isPreview?: boolean }>
  >({});
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const [isMusicLoading, setIsMusicLoading] = useState(false);
  const [isAudioBlocked, setIsAudioBlocked] = useState(false);
  const [awaitingMobileStart, setAwaitingMobileStart] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(0.6);
  const [audioHint, setAudioHint] = useState<string | null>(null);
  const [isTrackMenuOpen, setIsTrackMenuOpen] = useState(false);

  const isMobileDevice = useMemo(() => {
    if (typeof window === 'undefined') return false;
    const ua = navigator.userAgent || '';
    const coarse = Boolean(window.matchMedia?.('(pointer: coarse)').matches);
    return /Android|iPhone|iPad|iPod|Mobile/i.test(ua) || (coarse && window.innerWidth <= 900);
  }, []);

  // Live music catalog search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SlideshowTrack[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  // Cinema "Apagar a luz" & chrome auto-hide
  const [lightsOut, setLightsOut] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const hideControlsTimerRef = useRef<number | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const waveCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const dockRef = useRef<HTMLDivElement | null>(null);
  const slideStartedAtRef = useRef<number>(Date.now());
  const progressRafRef = useRef<number | null>(null);

  const effectiveAccent = accentColor || themeVars?.primary || '#D05634';
  const stageBg = lightsOut ? '#000000' : themeVars?.bg || '#FFFFFF';
  const isDarkStage = lightsOut || Boolean(themeVars?.isDark);

  const activeTrack: SlideshowTrack | undefined = useMemo(() => {
    if (activeSearchTrack && activeSearchTrack.id === activeTrackId) {
      return activeSearchTrack;
    }
    return tracks.find((t) => t.id === activeTrackId) || tracks[0];
  }, [activeSearchTrack, activeTrackId, tracks]);

  const activeTrackIdRef = useRef<string>(activeTrackId);
  useEffect(() => {
    activeTrackIdRef.current = activeTrackId;
  }, [activeTrackId]);

  const activeTrackMeta = activeTrack ? trackMetaMap[activeTrack.id] : undefined;
  const activeCoverUrl = activeTrackMeta?.coverUrl || activeTrack?.coverUrl;
  const activeIsPreview = Boolean(activeTrackMeta?.isPreview);

  // Respect prefers-reduced-motion
  const [reducedMotion, setReducedMotion] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  // Sync initial slide index on open
  useEffect(() => {
    if (!isOpen) return;
    const mappedIdx = slides.findIndex((s) => s.originalIndex === initialIndex);
    setCurrentIdx(mappedIdx >= 0 ? mappedIdx : 0);
    setPrevIdx(null);
    setIsPlayingSlide(!isMobileDevice);
    setAwaitingMobileStart(isMobileDevice);
    setSlideProgress(0);
    setIntervalSec(configuredInterval);
    setActiveTrackId(defaultTrackId);
    setActiveSearchTrack(null);
    setLightsOut(false);
    setControlsVisible(true);
    setIsTrackMenuOpen(false);
    setSearchQuery('');
    setSearchResults([]);
    setHasSearched(false);
    setAudioHint(null);
    setIsAudioBlocked(false);
    slideStartedAtRef.current = Date.now();
  }, [isOpen, initialIndex, slides, configuredInterval, defaultTrackId, isMobileDevice]);

  // If mobile autoplay was still blocked on first load, unlock synchronously on the very first touch/click anywhere
  useEffect(() => {
    if (!isOpen || !isAudioBlocked) return;
    const handleFirstGesture = () => {
      const engine = engineRef.current;
      if (!engine) return;
      if (engine.unlockAndPlay()) {
        setIsAudioBlocked(false);
      }
    };
    document.addEventListener('touchend', handleFirstGesture, { passive: true, once: true });
    document.addEventListener('click', handleFirstGesture, { passive: true, once: true });
    return () => {
      document.removeEventListener('touchend', handleFirstGesture);
      document.removeEventListener('click', handleFirstGesture);
    };
  }, [isOpen, isAudioBlocked]);

  // Body scroll lock while slideshow is open
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  // Debounced live catalog search inside popover
  useEffect(() => {
    if (!isTrackMenuOpen) return;
    const q = searchQuery.trim();
    if (q.length < 2) {
      setSearchResults([]);
      setIsSearching(false);
      setHasSearched(false);
      return;
    }
    let alive = true;
    setIsSearching(true);
    const timer = window.setTimeout(async () => {
      const results = await searchMusicCatalog(q);
      if (!alive) return;
      setSearchResults(results);
      setIsSearching(false);
      setHasSearched(true);
    }, 360);
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [searchQuery, isTrackMenuOpen]);

  // Focus search input nicely on desktop when track popover opens
  useEffect(() => {
    if (isTrackMenuOpen && allowVisitorTrackSwitch) {
      const t = window.setTimeout(() => {
        if (window.innerWidth >= 640) {
          searchInputRef.current?.focus();
        }
      }, 60);
      return () => window.clearTimeout(t);
    }
  }, [isTrackMenuOpen, allowVisitorTrackSwitch]);

  // Play track helper
  const startTrack = useCallback(async (track: SlideshowTrack, fromSearch = false) => {
    setActiveTrackId(track.id);
    if (fromSearch) {
      setActiveSearchTrack(track);
    } else {
      setActiveSearchTrack(null);
    }
    setAudioHint(null);
    setIsMusicLoading(true);
    if (!engineRef.current) {
      setIsMusicLoading(false);
      return;
    }
    const ok = await engineRef.current.playTrack(track);
    setIsMusicLoading(false);
    setIsMusicPlaying(ok);
  }, []);

  const tracksRef = useRef(tracks);
  useEffect(() => {
    tracksRef.current = tracks;
  }, [tracks]);

  const handleSkipTrack = useCallback(
    (direction: 1 | -1) => {
      const list = tracksRef.current;
      if (!list.length) return;
      const curIdx = list.findIndex((t) => t.id === activeTrackIdRef.current);
      const nextIdx = curIdx >= 0 ? (curIdx + direction + list.length) % list.length : 0;
      const nextTrack = list[nextIdx];
      if (nextTrack) {
        void startTrack(nextTrack, false);
      }
    },
    [startTrack]
  );

  // Create & destroy hybrid audio engine when slideshow opens/closes
  useEffect(() => {
    if (!isOpen) return;
    const engine = new SlideshowAudioEngine({
      onEnded: () => {
        if (!allowVisitorTrackSwitch && customTracks.length === 1) {
          void engine.playTrack(customTracks[0]);
          return;
        }
        handleSkipTrack(1);
      },
      onError: (msg) => {
        setAudioHint(msg);
        setIsMusicPlaying(false);
        setIsMusicLoading(false);
        window.setTimeout(() => setAudioHint(null), 4000);
      },
      onPlayingChange: (playing) => {
        setIsMusicPlaying(playing);
        if (playing) {
          setIsMusicLoading(false);
          setIsAudioBlocked(false);
        }
      },
      onPlaybackBlocked: () => {
        setIsMusicPlaying(false);
        setIsMusicLoading(false);
        setIsAudioBlocked(true);
      },
      onResolvedMeta: (meta) => {
        const tid = activeTrackIdRef.current;
        if (!tid) return;
        setTrackMetaMap((prev) => ({
          ...prev,
          [tid]: {
            ...prev[tid],
            ...(meta.coverUrl ? { coverUrl: meta.coverUrl } : {}),
            ...(meta.youtubeId ? { youtubeId: meta.youtubeId } : {}),
            isPreview: Boolean(meta.isPreview),
          },
        }));
      },
    });
    engine.setVolume(volume);
    engine.setMuted(isMuted);
    engineRef.current = engine;

    if (autoplayMusic && activeTrack && !isMobileDevice) {
      setIsMusicLoading(true);
      engine
        .playTrack(activeTrack)
        .then((ok) => {
          setIsMusicPlaying(ok);
          setIsMusicLoading(false);
        })
        .catch(() => {
          setIsMusicPlaying(false);
          setIsMusicLoading(false);
        });
    }

    return () => {
      engine.destroy();
      engineRef.current = null;
      setIsMusicPlaying(false);
      setIsMusicLoading(false);
      setIsAudioBlocked(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const handleStartMobileSlideshow = useCallback(() => {
    unlockSlideshowAudioOnGesture();
    setAwaitingMobileStart(false);
    setIsAudioBlocked(false);
    setIsPlayingSlide(true);
    slideStartedAtRef.current = Date.now();
    setSlideProgress(0);
    if (autoplayMusic && activeTrack && engineRef.current) {
      setIsMusicLoading(true);
      engineRef.current
        .playTrack(activeTrack)
        .then((ok) => {
          setIsMusicPlaying(ok);
          setIsMusicLoading(false);
        })
        .catch(() => {
          setIsMusicPlaying(false);
          setIsMusicLoading(false);
        });
    }
  }, [autoplayMusic, activeTrack]);

  // Subtle reactive harmonic sound waves canvas behind the photograph (adapts cleanly to light & dark themes)
  useEffect(() => {
    if (!isOpen || !showWaves || reducedMotion) return;
    const canvas = waveCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const freqBuf = new Uint8Array(new ArrayBuffer(64));
    let smoothBass = 0;
    let smoothMid = 0;
    let smoothHigh = 0;
    let phase = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.floor(window.innerWidth * dpr));
      canvas.height = Math.max(1, Math.floor(window.innerHeight * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const drawWaveRibbon = (
      w: number,
      h: number,
      baselineY: number,
      amplitude: number,
      freq: number,
      speedPhase: number,
      strokeColor: string,
      fillColor: string,
      lineWidth: number
    ) => {
      ctx.beginPath();
      const step = Math.max(14, Math.floor(w / 68));
      for (let x = 0; x <= w + step; x += step) {
        const nx = x / Math.max(1, w);
        const taper = Math.sin(Math.min(1, nx) * Math.PI);
        const y =
          baselineY +
          Math.sin(nx * Math.PI * freq + speedPhase) * amplitude * (0.45 + 0.55 * taper) +
          Math.cos(nx * Math.PI * (freq * 1.65) - speedPhase * 0.72) * (amplitude * 0.34) * taper;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = lineWidth;
      ctx.stroke();

      ctx.lineTo(w + step, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fillStyle = fillColor;
      ctx.fill();
    };

    const hexToRgba = (hex: string, alpha: number) => {
      const clean = (hex || '').replace('#', '');
      if (clean.length !== 6) return `rgba(208, 86, 52, ${alpha})`;
      const r = parseInt(clean.slice(0, 2), 16);
      const g = parseInt(clean.slice(2, 4), 16);
      const b = parseInt(clean.slice(4, 6), 16);
      if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) {
        return `rgba(208, 86, 52, ${alpha})`;
      }
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    };

    const render = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);

      const active = engineRef.current?.getFrequencyData(freqBuf) ?? false;
      let bass = 0;
      let mid = 0;
      let high = 0;
      if (active) {
        for (let i = 0; i < 8; i++) bass += freqBuf[i];
        for (let i = 8; i < 24; i++) mid += freqBuf[i];
        for (let i = 24; i < 48; i++) high += freqBuf[i];
        bass /= 8 * 255;
        mid /= 16 * 255;
        high /= 24 * 255;
      }

      smoothBass += (bass - smoothBass) * 0.08;
      smoothMid += (mid - smoothMid) * 0.07;
      smoothHigh += (high - smoothHigh) * 0.06;
      phase += active ? 0.011 + smoothBass * 0.012 : 0.004;

      const baseAlpha = isDarkStage ? (lightsOut ? 0.17 : 0.14) : 0.13;
      const ambientBreath = active ? 1 : 0.36;

      // Delicate ambient aura behind photograph
      const glowRadius = Math.min(w, h) * (0.48 + smoothBass * 0.12);
      const grad = ctx.createRadialGradient(w * 0.5, h * 0.52, 10, w * 0.5, h * 0.52, glowRadius);
      grad.addColorStop(
        0,
        hexToRgba(effectiveAccent, (isDarkStage ? 0.055 : 0.045) * ambientBreath + smoothBass * 0.04)
      );
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      const neutralStroke = isDarkStage
        ? `rgba(255, 248, 240, ${baseAlpha * 0.85})`
        : `rgba(24, 24, 27, ${baseAlpha * 0.42})`;
      const neutralFill = isDarkStage
        ? `rgba(255, 248, 240, ${baseAlpha * 0.14})`
        : `rgba(24, 24, 27, ${baseAlpha * 0.09})`;

      drawWaveRibbon(
        w,
        h,
        h * 0.78,
        (16 + smoothBass * 42) * ambientBreath,
        2.6,
        phase,
        hexToRgba(effectiveAccent, baseAlpha * (isDarkStage ? 1.15 : 0.95)),
        hexToRgba(effectiveAccent, baseAlpha * (isDarkStage ? 0.25 : 0.16)),
        1.1
      );
      drawWaveRibbon(
        w,
        h,
        h * 0.84,
        (13 + smoothMid * 34) * ambientBreath,
        3.4,
        -phase * 0.85 + 1.4,
        neutralStroke,
        neutralFill,
        1
      );
      drawWaveRibbon(
        w,
        h,
        h * 0.9,
        (10 + smoothHigh * 28) * ambientBreath,
        4.2,
        phase * 1.18 + 2.8,
        hexToRgba(effectiveAccent, baseAlpha * (isDarkStage ? 0.72 : 0.58)),
        'rgba(0, 0, 0, 0)',
        0.9
      );

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [isOpen, showWaves, reducedMotion, effectiveAccent, isDarkStage, lightsOut]);

  // Slide navigation helpers
  const goNext = useCallback(() => {
    if (slides.length <= 1) return;
    setCurrentIdx((curr) => {
      setPrevIdx(curr);
      return (curr + 1) % slides.length;
    });
    slideStartedAtRef.current = Date.now();
    setSlideProgress(0);
  }, [slides.length]);

  const goPrev = useCallback(() => {
    if (slides.length <= 1) return;
    setCurrentIdx((curr) => {
      setPrevIdx(curr);
      return (curr - 1 + slides.length) % slides.length;
    });
    slideStartedAtRef.current = Date.now();
    setSlideProgress(0);
  }, [slides.length]);

  // Smooth slide autoplay timer & progress hairline
  useEffect(() => {
    if (!isOpen || !isPlayingSlide || slides.length <= 1) {
      if (progressRafRef.current) window.cancelAnimationFrame(progressRafRef.current);
      return;
    }

    slideStartedAtRef.current = Date.now() - slideProgress * intervalSec * 1000;

    const tick = () => {
      const elapsed = (Date.now() - slideStartedAtRef.current) / 1000;
      const pct = Math.min(1, elapsed / intervalSec);
      setSlideProgress(pct);
      if (elapsed >= intervalSec) {
        goNext();
        return;
      }
      progressRafRef.current = window.requestAnimationFrame(tick);
    };

    progressRafRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (progressRafRef.current) window.cancelAnimationFrame(progressRafRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, isPlayingSlide, currentIdx, intervalSec, slides.length, goNext]);

  // Preload next 3 non-protected images for zero-flicker cinema transitions
  useEffect(() => {
    if (!isOpen || slides.length <= 1 || effectiveAntiPrint || collection?.storeEnabled) return;
    for (let offset = 1; offset <= 3; offset++) {
      const item = slides[(currentIdx + offset) % slides.length];
      if (!item || item.url.startsWith('/api/media-vault/')) continue;
      const candidates = resolveImageCandidates ? resolveImageCandidates(item.url, 1600) : [item.url];
      const img = new Image();
      img.decoding = 'async';
      img.referrerPolicy = 'no-referrer';
      img.src = candidates[0] || item.url;
    }
  }, [isOpen, currentIdx, slides, effectiveAntiPrint, collection?.storeEnabled, resolveImageCandidates]);

  // Track controls auto-hide when moving mouse in Lights Out cinema mode
  const pokeControls = useCallback(() => {
    setControlsVisible(true);
    if (hideControlsTimerRef.current !== null) {
      window.clearTimeout(hideControlsTimerRef.current);
    }
    if (lightsOut && !isTrackMenuOpen) {
      hideControlsTimerRef.current = window.setTimeout(() => {
        setControlsVisible(false);
      }, 2400);
    }
  }, [lightsOut, isTrackMenuOpen]);

  useEffect(() => {
    if (!lightsOut) {
      setControlsVisible(true);
      if (hideControlsTimerRef.current !== null) {
        window.clearTimeout(hideControlsTimerRef.current);
      }
    } else {
      pokeControls();
    }
    return () => {
      if (hideControlsTimerRef.current !== null) {
        window.clearTimeout(hideControlsTimerRef.current);
      }
    };
  }, [lightsOut, pokeControls]);

  // Fullscreen listener
  useEffect(() => {
    if (!isOpen) return;
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, [isOpen]);

  const toggleFullscreen = useCallback(() => {
    try {
      if (!document.fullscreenElement) {
        rootRef.current?.requestFullscreen?.().catch(() => {});
      } else {
        document.exitFullscreen?.().catch(() => {});
      }
    } catch {}
  }, []);

  // Outside click closes track menu
  useEffect(() => {
    if (!isTrackMenuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (dockRef.current && !dockRef.current.contains(e.target as Node)) {
        setIsTrackMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [isTrackMenuOpen]);

  // Music toggle handlers
  const handleToggleMusic = useCallback(async () => {
    const engine = engineRef.current;
    if (!engine || !activeTrack) return;
    if (isMusicPlaying) {
      engine.pause();
      setIsMusicPlaying(false);
    } else {
      setIsMusicLoading(true);
      const ok = await engine.resume();
      if (!ok) {
        const played = await engine.playTrack(activeTrack);
        setIsMusicPlaying(played);
      } else {
        setIsMusicPlaying(true);
      }
      setIsMusicLoading(false);
    }
  }, [activeTrack, isMusicPlaying]);

  const handleToggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      engineRef.current?.setMuted(next);
      return next;
    });
  }, []);

  const handleVolumeChange = useCallback(
    (nextVol: number) => {
      const clamped = Math.max(0, Math.min(1, nextVol));
      setVolume(clamped);
      engineRef.current?.setVolume(clamped);
      if (clamped > 0 && isMuted) {
        setIsMuted(false);
        engineRef.current?.setMuted(false);
      }
    },
    [isMuted]
  );

  // Keyboard shortcuts (ignore text inputs so search works smoothly)
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);

      if (e.key === 'Escape') {
        if (isTrackMenuOpen) {
          setIsTrackMenuOpen(false);
          return;
        }
        onClose();
        return;
      }
      if (isTyping) return;

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        goNext();
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
        return;
      }
      if (e.key === ' ') {
        e.preventDefault();
        setIsPlayingSlide((p) => !p);
        return;
      }
      const lower = e.key.toLowerCase();
      if (lower === 'm') {
        handleToggleMute();
      } else if (lower === 'l') {
        setLightsOut((v) => !v);
      } else if (lower === 'f') {
        toggleFullscreen();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, isTrackMenuOpen, goNext, goPrev, handleToggleMute, toggleFullscreen, onClose]);

  if (!isOpen || slides.length === 0) return null;

  const currentSlide = slides[currentIdx] || slides[0];
  const prevSlide = prevIdx !== null ? slides[prevIdx] : null;
  const isSelected = photobookSelection.includes(currentSlide.url);
  const canDownloadCurrent =
    allowDownload &&
    (!collection?.storeEnabled || downloadedIndices.includes(currentSlide.originalIndex));
  const needsProtectedCanvas =
    effectiveAntiPrint ||
    Boolean(collection?.storeEnabled) ||
    String(currentSlide.url || '').startsWith('/api/media-vault/');

  const chromeOpacityClass =
    !lightsOut || controlsVisible || isTrackMenuOpen
      ? 'opacity-100 translate-y-0 pointer-events-auto'
      : 'opacity-0 pointer-events-none';

  const renderTrackRow = (track: SlideshowTrack, fromSearch: boolean, badge?: string) => {
    const selected = track.id === activeTrack?.id;
    const cover = trackMetaMap[track.id]?.coverUrl || track.coverUrl;
    const dur = track.durationLabel || formatTrackDuration(track.durationSec);
    return (
      <button
        key={track.id}
        type="button"
        onClick={() => {
          void startTrack(track, fromSearch);
        }}
        className={`w-full flex items-center gap-2.5 px-2 py-2 rounded-lg text-left transition-colors cursor-pointer ${
          selected
            ? isDarkStage
              ? 'bg-white/12 text-white'
              : 'bg-black/[0.06] text-zinc-900'
            : isDarkStage
            ? 'text-white/80 hover:bg-white/[0.06] hover:text-white'
            : 'text-zinc-800 hover:bg-black/[0.04]'
        }`}
      >
        <div
          className={`w-9 h-9 rounded-md overflow-hidden shrink-0 flex items-center justify-center ${
            isDarkStage ? 'bg-white/10' : 'bg-zinc-100'
          }`}
        >
          {cover ? (
            <img src={cover} alt="" className="w-full h-full object-cover" loading="lazy" />
          ) : (
            <Music2 className={`w-4 h-4 ${isDarkStage ? 'text-white/50' : 'text-zinc-400'}`} />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[12.5px] font-medium truncate flex items-center gap-1.5">
            <span className="truncate">{track.title}</span>
          </div>
          <div
            className={`text-[11px] truncate flex items-center gap-1 ${
              isDarkStage ? 'text-white/50' : 'text-zinc-500'
            }`}
          >
            <span className="truncate">{track.artist}</span>
            {(badge || track.tag) && (
              <span className="shrink-0 opacity-75">· {badge || track.tag}</span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {dur && (
            <span
              className={`text-[10.5px] tabular-nums ${
                isDarkStage ? 'text-white/40' : 'text-zinc-400'
              }`}
            >
              {dur}
            </span>
          )}
          {selected ? (
            <Check className="w-3.5 h-3.5" style={{ color: effectiveAccent }} />
          ) : (
            <Play className={`w-3 h-3 ${isDarkStage ? 'text-white/35' : 'text-zinc-400'}`} />
          )}
        </div>
      </button>
    );
  };

  return (
    <div
      ref={rootRef}
      onMouseMove={pokeControls}
      onTouchStart={pokeControls}
      className="fixed inset-0 z-[180] select-none overflow-hidden transition-colors duration-700"
      style={{ backgroundColor: stageBg }}
      role="dialog"
      aria-modal="true"
      aria-label="Slideshow da galeria"
    >
      {/* Subtle reactive audio wave canvas behind the photograph */}
      {showWaves && !reducedMotion && (
        <canvas
          ref={waveCanvasRef}
          className="fixed inset-0 w-full h-full pointer-events-none z-0 transition-opacity duration-700"
          style={{ opacity: lightsOut ? 0.85 : 0.95 }}
          aria-hidden="true"
        />
      )}

      {/* Subtle ambient vignette (pure black depth in Lights Out; feather-light in light mode) */}
      <div
        className="fixed inset-0 pointer-events-none z-[1] transition-opacity duration-700"
        style={{
          background: lightsOut
            ? 'radial-gradient(circle at center, rgba(0,0,0,0) 45%, rgba(0,0,0,0.72) 100%)'
            : isDarkStage
            ? 'radial-gradient(circle at center, rgba(255,255,255,0.02) 0%, rgba(0,0,0,0.42) 100%)'
            : 'radial-gradient(circle at center, rgba(255,255,255,0) 60%, rgba(0,0,0,0.035) 100%)',
        }}
        aria-hidden="true"
      />

      {/* Main Photo Stage with smooth crossfade + calm Ken Burns */}
      <div className="absolute inset-0 z-[2] flex items-center justify-center px-4 sm:px-14 pt-16 pb-24 sm:pb-28">
        <div
          className={`relative w-full h-full flex items-center justify-center ${
            lightsOut ? 'max-w-[96vw]' : 'max-w-6xl'
          } transition-all duration-700`}
        >
          {/* Previous slide fading out for seamless crossfade */}
          {!needsProtectedCanvas && prevSlide && prevSlide.url !== currentSlide.url && (
            <img
              key={`prev-${prevSlide.originalIndex}`}
              src={getMediaThumbnailUrl(prevSlide.url, collection) ? prevSlide.url : prevSlide.url}
              alt=""
              className="absolute inset-0 m-auto max-w-full max-h-full w-auto h-auto object-contain rounded-[4px] opacity-0 transition-opacity duration-700 pointer-events-none"
              aria-hidden="true"
            />
          )}

          {needsProtectedCanvas ? (
            <div
              key={`canvas-${currentSlide.originalIndex}`}
              onContextMenu={(e) => {
                e.preventDefault();
                e.stopPropagation();
              }}
              className="protected-photo-surface w-full h-full flex items-center justify-center animate-in fade-in duration-700"
            >
              <SecureCanvasViewer
                imageIndex={currentSlide.originalIndex}
                url={currentSlide.url}
                clientEmail={clientEmail || 'anon@anon.com'}
                clientName={
                  localStorage.getItem(`client_name_${collection?.id}`) ||
                  clientEmail?.split('@')[0] ||
                  'Cliente'
                }
                sessionId={sessionId}
                sessionSecret={sessionSecret}
                expires={Date.now() + 12 * 60 * 60 * 1000}
                signature=""
                antiPrintEnabled={effectiveAntiPrint}
                collectionId={collection?.id}
                isPurchased={downloadedIndices.includes(currentSlide.originalIndex)}
                collection={collection}
                watermarkVariant="lightbox"
                fillMode="contain"
                aspectRatioClass="w-full h-full"
              />
            </div>
          ) : (
            (() => {
              const slideCandidates = resolveImageCandidates
                ? resolveImageCandidates(currentSlide.url, 1600)
                : [currentSlide.url];
              return (
                <img
                  key={`slide-${currentSlide.originalIndex}`}
                  src={slideCandidates[0] || currentSlide.url}
                  data-fb-idx="0"
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    const el = e.currentTarget as HTMLImageElement;
                    const cur = Number(el.dataset.fbIdx || '0');
                    if (cur + 1 < slideCandidates.length) {
                      el.dataset.fbIdx = String(cur + 1);
                      el.src = slideCandidates[cur + 1];
                    }
                  }}
                  alt={`${collection?.title || 'Foto'} ${currentIdx + 1}`}
                  onContextMenu={(e) => {
                    if (effectiveAntiPrint) e.preventDefault();
                  }}
                  className={`max-w-full max-h-full w-auto h-auto object-contain rounded-[3px] animate-in fade-in zoom-in-[0.985] duration-700 ease-out ${
                    isDarkStage
                      ? 'shadow-[0_28px_80px_-20px_rgba(0,0,0,0.85)]'
                      : 'shadow-[0_24px_60px_-22px_rgba(0,0,0,0.22)]'
                  }`}
                  style={
                    !reducedMotion && isPlayingSlide
                      ? {
                          transition: `transform ${intervalSec + 1}s ease-out, opacity 700ms ease`,
                          transform: 'scale(1.024)',
                        }
                      : undefined
                  }
                />
              );
            })()
          )}
        </div>
      </div>

      {/* Top Reference Bar */}
      <div
        className={`fixed top-0 left-0 right-0 z-20 flex items-center justify-between gap-3 px-4 sm:px-7 py-4 transition-all duration-500 ${
          isDarkStage
            ? 'bg-gradient-to-b from-black/75 to-transparent'
            : 'bg-gradient-to-b from-black/[0.03] to-transparent'
        } ${chromeOpacityClass}`}
      >
        <div className="flex items-center gap-3 sm:gap-5 min-w-0">
          <button
            type="button"
            onClick={onClose}
            className={`inline-flex items-center gap-2 text-[13px] font-medium transition-colors cursor-pointer shrink-0 ${
              isDarkStage ? 'text-white/85 hover:text-white' : 'text-zinc-800 hover:text-black'
            }`}
            title="Fechar slideshow (Esc)"
          >
            <X className="w-4 h-4" />
            <span>Fechar</span>
          </button>

          <span
            className={`hidden sm:inline-block h-4 w-px shrink-0 ${
              isDarkStage ? 'bg-white/15' : 'bg-black/15'
            }`}
            aria-hidden="true"
          />

          <div
            className={`flex items-center gap-2 text-[12px] sm:text-[13px] truncate tabular-nums ${
              isDarkStage ? 'text-white/65' : 'text-zinc-500'
            }`}
          >
            <span className={`font-medium ${isDarkStage ? 'text-white/90' : 'text-zinc-900'}`}>
              {currentIdx + 1} de {slides.length}
            </span>
            <span className={`hidden md:inline ${isDarkStage ? 'text-white/45' : 'text-zinc-400'}`}>
              · as setas assumem o controle
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {togglePhotobookSelection &&
            (Boolean(collection?.albumEnabled) || Boolean(collection?.storeEnabled)) && (
              <button
                type="button"
                onClick={() => togglePhotobookSelection(currentSlide.url)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium border transition-colors cursor-pointer ${
                  isSelected
                    ? isDarkStage
                      ? 'border-white/70 bg-white text-black'
                      : 'border-zinc-900 bg-zinc-900 text-white'
                    : isDarkStage
                    ? 'border-white/20 bg-white/5 hover:bg-white/12 text-white/90'
                    : 'border-black/12 bg-white/75 hover:bg-white text-zinc-800'
                }`}
                style={{ borderRadius: '6px' }}
                title={isSelected ? 'Remover da seleção' : 'Escolher esta foto'}
              >
                <Heart className={`w-3.5 h-3.5 ${isSelected ? 'fill-current' : ''}`} />
                <span className="hidden sm:inline">{isSelected ? 'Escolhida' : 'Escolher'}</span>
              </button>
            )}

          {canDownloadCurrent && onDownloadSingle && (
            <button
              type="button"
              disabled={isDownloadingSingle}
              onClick={() => onDownloadSingle(currentSlide.url, currentSlide.originalIndex)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium border transition-colors cursor-pointer disabled:opacity-50 ${
                isDarkStage
                  ? 'border-white/20 bg-white/5 hover:bg-white/12 text-white/90'
                  : 'border-black/12 bg-white/75 hover:bg-white text-zinc-800'
              }`}
              style={{ borderRadius: '6px' }}
              title="Baixar esta foto"
            >
              {isDownloadingSingle ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span className="hidden sm:inline">Baixar</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setLightsOut((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium border transition-colors cursor-pointer ${
              lightsOut
                ? 'border-amber-200/40 bg-amber-100/15 text-amber-100'
                : isDarkStage
                ? 'border-white/20 bg-white/5 hover:bg-white/12 text-white/90'
                : 'border-black/12 bg-white/75 hover:bg-white text-zinc-800'
            }`}
            style={{ borderRadius: '6px' }}
            title="Modo cinema sem distrações (tecla L)"
          >
            {lightsOut ? (
              <Lightbulb className="w-3.5 h-3.5" />
            ) : (
              <LightbulbOff className="w-3.5 h-3.5" />
            )}
            <span className="hidden sm:inline">
              {lightsOut ? 'Acender luz' : 'Apagar a luz'}
            </span>
          </button>
        </div>
      </div>

      {/* Subtle restore-lights hint when Lights Out is active and chrome is faded */}
      {lightsOut && !controlsVisible && (
        <button
          type="button"
          onClick={() => setLightsOut(false)}
          className="fixed top-4 right-4 z-30 inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] text-white/40 hover:text-white/90 transition-colors cursor-pointer"
          title="Mostrar controles / acender a luz"
        >
          <Lightbulb className="w-3.5 h-3.5" />
        </button>
      )}

      {/* Left / Right Circular Navigation Arrows */}
      {slides.length > 1 && (
        <>
          <button
            type="button"
            onClick={goPrev}
            aria-label="Foto anterior"
            className={`fixed left-3 sm:left-6 top-1/2 -translate-y-1/2 z-20 w-10 h-10 sm:w-11 sm:h-11 rounded-full border backdrop-blur-md flex items-center justify-center transition-all duration-300 cursor-pointer ${
              isDarkStage
                ? 'bg-black/45 hover:bg-black/70 border-white/15 text-white/85 hover:text-white'
                : 'bg-white/80 hover:bg-white border-black/10 text-zinc-700 hover:text-black shadow-sm'
            } ${chromeOpacityClass}`}
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Próxima foto"
            className={`fixed right-3 sm:right-6 top-1/2 -translate-y-1/2 z-20 w-10 h-10 sm:w-11 sm:h-11 rounded-full border backdrop-blur-md flex items-center justify-center transition-all duration-300 cursor-pointer ${
              isDarkStage
                ? 'bg-black/45 hover:bg-black/70 border-white/15 text-white/85 hover:text-white'
                : 'bg-white/80 hover:bg-white border-black/10 text-zinc-700 hover:text-black shadow-sm'
            } ${chromeOpacityClass}`}
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </>
      )}

      {/* Center Play overlay on mobile before starting slideshow + audio in one user gesture */}
      {awaitingMobileStart && (
        <div
          className="fixed inset-0 z-[15] flex items-center justify-center bg-black/25 backdrop-blur-[1.5px] pointer-events-auto"
          onClick={(e) => {
            e.stopPropagation();
            handleStartMobileSlideshow();
          }}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleStartMobileSlideshow();
            }}
            aria-label="Iniciar slideshow com música"
            className="w-20 h-20 rounded-full bg-white/95 text-zinc-900 shadow-[0_20px_50px_rgba(0,0,0,0.45)] flex items-center justify-center transition-transform active:scale-95 cursor-pointer border border-black/10"
          >
            <Play className="w-8 h-8 fill-current ml-1" style={{ color: effectiveAccent }} />
          </button>
        </div>
      )}

      {/* Mobile-only tap-to-enable audio pill when mobile browser still blocked autoplay */}
      {isAudioBlocked && !awaitingMobileStart && !audioHint && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            if (engineRef.current?.unlockAndPlay()) {
              setIsAudioBlocked(false);
              setIsMusicLoading(true);
            }
          }}
          className="fixed bottom-24 left-1/2 -translate-x-1/2 z-30 inline-flex items-center gap-2 px-4 py-2 rounded-full text-[12px] font-semibold backdrop-blur-md shadow-xl border cursor-pointer transition-transform active:scale-95"
          style={{
            backgroundColor: effectiveAccent,
            borderColor: 'rgba(255,255,255,0.22)',
            color: '#FFFFFF',
          }}
        >
          <Volume2 className="w-3.5 h-3.5" />
          <span>Toque para ativar o som</span>
        </button>
      )}

      {/* Audio status hint toast */}
      {audioHint && (
        <div
          className={`fixed bottom-24 left-1/2 -translate-x-1/2 z-30 px-4 py-2 rounded-lg text-[12px] backdrop-blur-md shadow-xl border ${
            isDarkStage
              ? 'bg-zinc-900/95 border-white/15 text-white/90'
              : 'bg-white/95 border-black/10 text-zinc-800'
          }`}
        >
          {audioHint}
        </div>
      )}

      {/* Bottom Floating Spotify-Clean Mini-Player & Slideshow Dock */}
      <div
        ref={dockRef}
        className={`fixed bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 z-20 w-[calc(100%-24px)] max-w-[820px] transition-all duration-500 ${
          !lightsOut || controlsVisible || isTrackMenuOpen
            ? 'opacity-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 translate-y-3 pointer-events-none'
        }`}
      >
        {/* Music Search & Library Popover (Spotify-clean) */}
        {isTrackMenuOpen && allowVisitorTrackSwitch && (
          <div
            className={`absolute bottom-full left-0 sm:left-2 mb-3 w-[min(360px,calc(100vw-24px))] max-h-[430px] flex flex-col rounded-xl backdrop-blur-2xl border shadow-[0_24px_64px_-14px_rgba(0,0,0,0.35)] overflow-hidden z-40 ${
              isDarkStage
                ? 'bg-[#161514]/96 border-white/15 text-white'
                : 'bg-white/96 border-black/10 text-zinc-900'
            }`}
          >
            {/* Header */}
            <div
              className={`px-3.5 py-2.5 flex items-center justify-between border-b shrink-0 ${
                isDarkStage ? 'border-white/10' : 'border-black/[0.07]'
              }`}
            >
              <span
                className={`text-[11px] font-semibold uppercase tracking-wider flex items-center gap-1.5 ${
                  isDarkStage ? 'text-white/65' : 'text-zinc-500'
                }`}
              >
                <ListMusic className="w-3.5 h-3.5" style={{ color: effectiveAccent }} />
                Trilha Sonora
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsTrackMenuOpen(false)}
                  className={`p-0.5 rounded cursor-pointer ${
                    isDarkStage ? 'text-white/45 hover:text-white' : 'text-zinc-400 hover:text-zinc-800'
                  }`}
                  aria-label="Fechar lista de músicas"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Live Catalog Search Bar */}
            <div
              className={`px-3 py-2.5 border-b shrink-0 ${
                isDarkStage ? 'border-white/10' : 'border-black/[0.07]'
              }`}
            >
              <div
                className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border transition-colors ${
                  isDarkStage
                    ? 'bg-white/[0.06] border-white/12 focus-within:border-white/30'
                    : 'bg-zinc-100/90 border-black/[0.06] focus-within:border-zinc-400'
                }`}
              >
                {isSearching ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0 opacity-60" />
                ) : (
                  <Search className="w-3.5 h-3.5 shrink-0 opacity-50" />
                )}
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar música ou artista..."
                  className={`w-full bg-transparent text-[12.5px] focus:outline-none ${
                    isDarkStage
                      ? 'text-white placeholder:text-white/40'
                      : 'text-zinc-900 placeholder:text-zinc-400'
                  }`}
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSearchResults([]);
                      setHasSearched(false);
                      searchInputRef.current?.focus();
                    }}
                    className={`p-0.5 cursor-pointer ${
                      isDarkStage ? 'text-white/45 hover:text-white' : 'text-zinc-400 hover:text-zinc-700'
                    }`}
                    aria-label="Limpar busca"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>

            {/* Scrollable results / curated wedding list */}
            <div className="flex-1 overflow-y-auto p-2 space-y-2">
              {searchQuery.trim().length >= 2 ? (
                <div>
                  <div
                    className={`px-2 py-1 text-[10px] font-semibold uppercase tracking-wider ${
                      isDarkStage ? 'text-white/40' : 'text-zinc-400'
                    }`}
                  >
                    Resultados
                  </div>
                  {isSearching && searchResults.length === 0 ? (
                    <div className="py-6 flex items-center justify-center gap-2 text-[12px] opacity-60">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Buscando no catálogo...</span>
                    </div>
                  ) : searchResults.length > 0 ? (
                    <div className="space-y-0.5">
                      {searchResults.map((track) => renderTrackRow(track, true))}
                    </div>
                  ) : hasSearched ? (
                    <div className="py-6 px-4 text-center text-[12px] opacity-55">
                      Nenhuma música encontrada para “{searchQuery.trim()}”.
                    </div>
                  ) : null}
                </div>
              ) : (
                <>
                  {customTracks.length > 0 && (
                    <div>
                      <div
                        className={`px-2 py-1 text-[10px] font-semibold uppercase tracking-wider ${
                          isDarkStage ? 'text-white/40' : 'text-zinc-400'
                        }`}
                      >
                        Da Galeria
                      </div>
                      <div className="space-y-0.5">
                        {customTracks.map((track) => renderTrackRow(track, false))}
                      </div>
                    </div>
                  )}

                  <div>
                    <div
                      className={`px-2 py-1 text-[10px] font-semibold uppercase tracking-wider ${
                        isDarkStage ? 'text-white/40' : 'text-zinc-400'
                      }`}
                    >
                      Sugeridas · Casamentos 2026/2027
                    </div>
                    <div className="space-y-0.5">
                      {suggestedTracks.map((track) => renderTrackRow(track, false))}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        <div
          className={`relative overflow-hidden rounded-xl backdrop-blur-xl border transition-colors duration-500 ${
            isDarkStage
              ? 'bg-[#141312]/88 border-white/[0.12] shadow-[0_20px_60px_-15px_rgba(0,0,0,0.85)]'
              : 'bg-white/88 border-black/[0.09] shadow-[0_18px_48px_-18px_rgba(0,0,0,0.18)]'
          }`}
        >
          {/* Thin hairline slide timer progress along top edge */}
          <div
            className={`absolute top-0 left-0 right-0 h-[2px] overflow-hidden ${
              isDarkStage ? 'bg-white/[0.08]' : 'bg-black/[0.06]'
            }`}
          >
            <div
              className="h-full transition-none"
              style={{
                width: `${slideProgress * 100}%`,
                backgroundColor: effectiveAccent,
              }}
            />
          </div>

          <div className="px-3 sm:px-4 py-2.5 sm:py-3 flex items-center justify-between gap-2 sm:gap-3">
            {/* Left: Album Cover + Transport + Track Title */}
            <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
              {/* Album Art */}
              <button
                type="button"
                onClick={() => {
                  if (allowVisitorTrackSwitch) setIsTrackMenuOpen((v) => !v);
                }}
                className={`w-9 h-9 rounded-lg overflow-hidden shrink-0 flex items-center justify-center transition-transform ${
                  allowVisitorTrackSwitch ? 'cursor-pointer hover:scale-[1.03]' : 'cursor-default'
                } ${isDarkStage ? 'bg-white/10' : 'bg-zinc-100 border border-black/[0.06]'}`}
                title={allowVisitorTrackSwitch ? 'Buscar ou trocar música' : activeTrack?.title}
              >
                {activeCoverUrl ? (
                  <img
                    src={activeCoverUrl}
                    alt={activeTrack?.title || 'Capa da música'}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Music2 className={`w-4 h-4 ${isDarkStage ? 'text-white/55' : 'text-zinc-400'}`} />
                )}
              </button>

              {/* Prev / Play-Pause / Next */}
              <div className="flex items-center gap-0.5 shrink-0">
                {allowVisitorTrackSwitch && (
                  <button
                    type="button"
                    onClick={() => handleSkipTrack(-1)}
                    className={`hidden sm:inline-flex p-1.5 rounded-full transition-colors cursor-pointer ${
                      isDarkStage
                        ? 'text-white/65 hover:text-white hover:bg-white/10'
                        : 'text-zinc-500 hover:text-zinc-900 hover:bg-black/[0.05]'
                    }`}
                    title="Música anterior"
                    aria-label="Música anterior"
                  >
                    <SkipBack className="w-3.5 h-3.5 fill-current" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleToggleMusic}
                  className={`w-8 h-8 rounded-full hover:scale-105 transition-transform flex items-center justify-center shrink-0 cursor-pointer ${
                    isDarkStage ? 'bg-white text-black' : 'bg-zinc-900 text-white'
                  }`}
                  title={isMusicPlaying ? 'Pausar música' : 'Tocar música'}
                  aria-label={isMusicPlaying ? 'Pausar música' : 'Tocar música'}
                >
                  {isMusicLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : isMusicPlaying ? (
                    <Pause className="w-3.5 h-3.5 fill-current" />
                  ) : (
                    <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                  )}
                </button>

                {allowVisitorTrackSwitch && (
                  <button
                    type="button"
                    onClick={() => handleSkipTrack(1)}
                    className={`p-1.5 rounded-full transition-colors cursor-pointer ${
                      isDarkStage
                        ? 'text-white/65 hover:text-white hover:bg-white/10'
                        : 'text-zinc-500 hover:text-zinc-900 hover:bg-black/[0.05]'
                    }`}
                    title="Próxima música"
                    aria-label="Próxima música"
                  >
                    <SkipForward className="w-3.5 h-3.5 fill-current" />
                  </button>
                )}
              </div>

              {/* Track info + switcher/search trigger */}
              <button
                type="button"
                disabled={!allowVisitorTrackSwitch}
                onClick={() => {
                  if (allowVisitorTrackSwitch) setIsTrackMenuOpen((v) => !v);
                }}
                className={`flex flex-col text-left min-w-0 flex-1 group ${
                  allowVisitorTrackSwitch ? 'cursor-pointer' : 'cursor-default'
                }`}
                title={
                  allowVisitorTrackSwitch
                    ? 'Buscar ou trocar música'
                    : activeTrack?.title
                }
              >
                <span
                  className={`flex items-center gap-1.5 text-[12px] sm:text-[13px] font-medium truncate ${
                    isDarkStage
                      ? 'text-white/95 group-hover:text-white'
                      : 'text-zinc-900 group-hover:text-black'
                  }`}
                >
                  {isMusicPlaying && !isMuted && (
                    <span className="inline-flex items-end gap-[2px] h-3 shrink-0" aria-hidden="true">
                      <span
                        className="w-[2px] h-full rounded-full animate-pulse"
                        style={{ backgroundColor: effectiveAccent, animationDuration: '700ms' }}
                      />
                      <span
                        className="w-[2px] h-[65%] rounded-full animate-pulse"
                        style={{ backgroundColor: effectiveAccent, animationDuration: '520ms' }}
                      />
                      <span
                        className="w-[2px] h-[85%] rounded-full animate-pulse"
                        style={{ backgroundColor: effectiveAccent, animationDuration: '860ms' }}
                      />
                    </span>
                  )}
                  <span className="truncate">{activeTrack?.title || 'Trilha sonora'}</span>
                </span>
                <span
                  className={`text-[11px] truncate ${
                    isDarkStage ? 'text-white/50' : 'text-zinc-500'
                  }`}
                >
                  {activeTrack?.artist || 'Catálogo'}
                  {activeIsPreview
                    ? ' · Prévia 30s'
                    : allowVisitorTrackSwitch
                    ? ' · Trocar'
                    : ''}
                </span>
              </button>

              {/* Mute + Volume Slider (desktop) */}
              <div className="hidden md:flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleToggleMute}
                  className={`p-1.5 transition-colors cursor-pointer ${
                    isDarkStage ? 'text-white/70 hover:text-white' : 'text-zinc-500 hover:text-zinc-900'
                  }`}
                  title={isMuted ? 'Ativar som (M)' : 'Silenciar (M)'}
                  aria-label={isMuted ? 'Ativar som' : 'Silenciar'}
                >
                  {isMuted || volume === 0 ? (
                    <VolumeX className="w-4 h-4" />
                  ) : (
                    <Volume2 className="w-4 h-4" />
                  )}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={isMuted ? 0 : volume}
                  onChange={(e) => handleVolumeChange(Number(e.target.value))}
                  aria-label="Volume da música"
                  className={`w-16 h-1 rounded-full appearance-none cursor-pointer ${
                    isDarkStage ? 'bg-white/20 accent-white' : 'bg-black/15 accent-zinc-900'
                  }`}
                />
              </div>

              {/* Mobile / tablet mute button */}
              <button
                type="button"
                onClick={handleToggleMute}
                className={`md:hidden p-1.5 transition-colors cursor-pointer shrink-0 ${
                  isDarkStage ? 'text-white/75 hover:text-white' : 'text-zinc-600 hover:text-zinc-900'
                }`}
                title={isMuted ? 'Ativar som' : 'Silenciar'}
                aria-label={isMuted ? 'Ativar som' : 'Silenciar'}
              >
                {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
            </div>

            <span
              className={`h-6 w-px shrink-0 ${isDarkStage ? 'bg-white/12' : 'bg-black/10'}`}
              aria-hidden="true"
            />

            {/* Right: Slideshow Transport Controls */}
            <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  if (awaitingMobileStart) {
                    handleStartMobileSlideshow();
                    return;
                  }
                  setIsPlayingSlide((p) => !p);
                }}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[12px] font-medium transition-colors cursor-pointer ${
                  isDarkStage
                    ? 'bg-white/10 hover:bg-white/16 text-white'
                    : 'bg-black/[0.06] hover:bg-black/[0.1] text-zinc-900'
                }`}
                title={isPlayingSlide ? 'Pausar slideshow (Espaço)' : 'Retomar slideshow (Espaço)'}
              >
                {isPlayingSlide ? (
                  <Pause className="w-3.5 h-3.5" />
                ) : (
                  <Play className="w-3.5 h-3.5" />
                )}
                <span className="hidden lg:inline">{isPlayingSlide ? 'Pausar' : 'Slide'}</span>
              </button>

              {/* Speed cycler */}
              <button
                type="button"
                onClick={() => {
                  const options = Array.from(new Set([...INTERVAL_OPTIONS, configuredInterval])).sort(
                    (a, b) => a - b
                  );
                  const idx = options.indexOf(intervalSec);
                  setIntervalSec(options[(idx + 1) % options.length]);
                  slideStartedAtRef.current = Date.now();
                  setSlideProgress(0);
                }}
                className={`hidden sm:inline-flex items-center px-2 py-1.5 text-[11px] font-medium transition-colors cursor-pointer tabular-nums ${
                  isDarkStage ? 'text-white/65 hover:text-white' : 'text-zinc-500 hover:text-zinc-900'
                }`}
                title="Velocidade de transição"
              >
                {intervalSec}s
              </button>

              {allowVisitorTrackSwitch && (
                <button
                  type="button"
                  onClick={() => setIsTrackMenuOpen((v) => !v)}
                  className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                    isTrackMenuOpen
                      ? isDarkStage
                        ? 'bg-white/15 text-white'
                        : 'bg-black/10 text-zinc-900'
                      : isDarkStage
                      ? 'text-white/70 hover:text-white'
                      : 'text-zinc-500 hover:text-zinc-900'
                  }`}
                  title="Pesquisar e escolher músicas"
                  aria-label="Pesquisar e escolher músicas"
                >
                  <Search className="w-4 h-4" />
                </button>
              )}

              <button
                type="button"
                onClick={toggleFullscreen}
                className={`hidden sm:inline-flex p-1.5 transition-colors cursor-pointer ${
                  isDarkStage ? 'text-white/70 hover:text-white' : 'text-zinc-500 hover:text-zinc-900'
                }`}
                title={isFullscreen ? 'Sair da tela cheia (F)' : 'Tela cheia (F)'}
                aria-label="Tela cheia"
              >
                {isFullscreen ? (
                  <Minimize2 className="w-4 h-4" />
                ) : (
                  <Maximize2 className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
