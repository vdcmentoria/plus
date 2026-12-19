// Real Music Catalog & Hybrid Slideshow Audio Engine
// Connects to Deezer Public Catalog & YouTube Music (youtubei.js) via server proxy (/api/music/*)
// Supports:
//  1. Full-length songs from Spotify/Deezer/YouTube Music catalogs via official YouTube IFrame Player API
//  2. Deezer 30s MP3 preview fallback when a track has embed restrictions
//  3. Photographer-uploaded MP3/M4A/WAV/OGG files & direct audio URLs (with real Web Audio FFT analyser waves)

export interface SlideshowTrack {
  id: string;
  title: string;
  artist: string;
  source: 'catalog' | 'youtube' | 'upload' | 'url' | 'builtin';
  coverUrl?: string;
  youtubeId?: string;
  previewUrl?: string;
  url?: string;
  searchQuery?: string;
  tag?: string;
  mood?: string;
  durationSec?: number;
  durationLabel?: string;
}

export interface SlideshowSettings {
  slideshowEnabled?: boolean;
  slideshowIntervalSec?: number;
  slideshowShowWaves?: boolean;
  slideshowAutoplayMusic?: boolean;
  slideshowAllowVisitorTrackSwitch?: boolean;
  slideshowDefaultTrackId?: string;
  slideshowTracks?: SlideshowTrack[];
}

export const SUGGESTED_WEDDING_TRACKS: SlideshowTrack[] = [
  { id: 'seed:dog-days', title: 'Dog Days Are Over', artist: 'Florence + The Machine', tag: 'Festa & Entrada', source: 'catalog', searchQuery: 'Dog Days Are Over Florence The Machine' },
  { id: 'seed:thousand-years', title: 'A Thousand Years', artist: 'Christina Perri', tag: 'Cerimônia', source: 'catalog', searchQuery: 'A Thousand Years Christina Perri' },
  { id: 'seed:perfect', title: 'Perfect', artist: 'Ed Sheeran', tag: 'Primeira Dança', source: 'catalog', searchQuery: 'Perfect Ed Sheeran' },
  { id: 'seed:barao-vermelho', title: 'Pro Dia Nascer Feliz', artist: 'Barão Vermelho', tag: 'Clássico BR', source: 'catalog', searchQuery: 'Pro Dia Nascer Feliz Barao Vermelho' },
  { id: 'seed:por-voce-barao', title: 'Por Você', artist: 'Barão Vermelho', tag: 'Clássico BR', source: 'catalog', searchQuery: 'Por Voce Barao Vermelho' },
  { id: 'seed:die-with-a-smile', title: 'Die With A Smile', artist: 'Lady Gaga & Bruno Mars', tag: 'Hit 2026', source: 'catalog', searchQuery: 'Die With A Smile Lady Gaga Bruno Mars' },
  { id: 'seed:ordinary', title: 'Ordinary', artist: 'Alex Warren', tag: 'Tendência 2026', source: 'catalog', searchQuery: 'Ordinary Alex Warren' },
  { id: 'seed:birds-of-a-feather', title: 'Birds of a Feather', artist: 'Billie Eilish', tag: 'Tendência 2026', source: 'catalog', searchQuery: 'Birds of a Feather Billie Eilish' },
  { id: 'seed:beautiful-things', title: 'Beautiful Things', artist: 'Benson Boone', tag: 'Tendência 2026', source: 'catalog', searchQuery: 'Beautiful Things Benson Boone' },
  { id: 'seed:until-i-found-you', title: 'Until I Found You', artist: 'Stephen Sanchez', tag: 'Romântica', source: 'catalog', searchQuery: 'Until I Found You Stephen Sanchez' },
  { id: 'seed:lover', title: 'Lover', artist: 'Taylor Swift', tag: 'Primeira Dança', source: 'catalog', searchQuery: 'Lover Taylor Swift' },
  { id: 'seed:yellow', title: 'Yellow', artist: 'Coldplay', tag: 'Emocionante', source: 'catalog', searchQuery: 'Yellow Coldplay' },
  { id: 'seed:all-of-me', title: 'All of Me', artist: 'John Legend', tag: 'Cerimônia', source: 'catalog', searchQuery: 'All of Me John Legend' },
  { id: 'seed:cant-help-falling', title: "Can't Help Falling in Love", artist: 'Haley Reinhart', tag: 'Altar', source: 'catalog', searchQuery: "Can't Help Falling in Love Haley Reinhart" },
  { id: 'seed:partilhar', title: 'Partilhar', artist: 'Rubel & ANAVITÓRIA', tag: 'Casamento BR', source: 'catalog', searchQuery: 'Partilhar Rubel Anavitoria' },
  { id: 'seed:trevo-tu', title: 'Trevo (Tu)', artist: 'ANAVITÓRIA & Tiago Iorc', tag: 'Casamento BR', source: 'catalog', searchQuery: 'Trevo Tu Anavitoria Tiago Iorc' },
  { id: 'seed:janeiro-a-janeiro', title: 'De Janeiro a Janeiro', artist: 'Roberta Campos & Nando Reis', tag: 'Casamento BR', source: 'catalog', searchQuery: 'De Janeiro a Janeiro Roberta Campos Nando Reis' },
  { id: 'seed:pra-voce-guardei', title: 'Pra Você Guardei o Amor', artist: 'Nando Reis & Ana Cañas', tag: 'Casamento BR', source: 'catalog', searchQuery: 'Pra Voce Guardei o Amor Nando Reis Ana Canas' },
];

export function formatTrackDuration(sec?: number): string {
  if (!sec || !Number.isFinite(sec) || sec <= 0) return '';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function resolveGallerySlideshowPlaylist(
  collection: any,
  suggestedOverride?: SlideshowTrack[]
): SlideshowTrack[] {
  const customTracks: SlideshowTrack[] = Array.isArray(collection?.slideshowTracks)
    ? collection.slideshowTracks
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
        }))
    : [];

  const suggested = Array.isArray(suggestedOverride) && suggestedOverride.length > 0
    ? suggestedOverride
    : SUGGESTED_WEDDING_TRACKS;

  const seen = new Set(customTracks.map((t) => t.id));
  const merged = [...customTracks];
  for (const s of suggested) {
    if (!seen.has(s.id)) {
      merged.push(s);
    }
  }
  return merged;
}

let cachedSuggestedClient: SlideshowTrack[] | null = null;
const clientSearchCache = new Map<string, SlideshowTrack[]>();
const clientResolveCache = new Map<string, { youtubeId?: string; previewUrl?: string; coverUrl?: string }>();
const clientResolveInFlight = new Map<string, Promise<{ youtubeId?: string; previewUrl?: string; coverUrl?: string }>>();

export async function fetchSuggestedWeddingTracks(): Promise<SlideshowTrack[]> {
  if (cachedSuggestedClient && cachedSuggestedClient.length > 0) return cachedSuggestedClient;
  try {
    const resp = await fetch('/api/music/suggested');
    if (!resp.ok) return SUGGESTED_WEDDING_TRACKS;
    const data = await resp.json();
    if (Array.isArray(data?.tracks) && data.tracks.length > 0) {
      cachedSuggestedClient = data.tracks;
      return data.tracks;
    }
  } catch {}
  return SUGGESTED_WEDDING_TRACKS;
}

export async function searchMusicCatalog(query: string): Promise<SlideshowTrack[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const key = q.toLowerCase();
  if (clientSearchCache.has(key)) return clientSearchCache.get(key)!;
  try {
    const resp = await fetch(`/api/music/search?q=${encodeURIComponent(q)}`);
    if (!resp.ok) return [];
    const data = await resp.json();
    const list = Array.isArray(data?.results) ? data.results : [];
    if (list.length > 0) {
      clientSearchCache.set(key, list);
    }
    return list;
  } catch {
    return [];
  }
}

export async function resolveTrackPlayable(
  track: SlideshowTrack
): Promise<{ youtubeId?: string; previewUrl?: string; coverUrl?: string }> {
  if (track.youtubeId) {
    return { youtubeId: track.youtubeId, previewUrl: track.previewUrl, coverUrl: track.coverUrl };
  }
  const q = (track.searchQuery || `${track.title} ${track.artist}`).trim();
  if (!q) return { previewUrl: track.previewUrl, coverUrl: track.coverUrl };
  const key = q.toLowerCase();
  if (clientResolveCache.has(key)) return clientResolveCache.get(key)!;
  const inflight = clientResolveInFlight.get(key);
  if (inflight) return inflight;

  const promise = (async () => {
    try {
      const resp = await fetch(`/api/music/resolve?q=${encodeURIComponent(q)}`);
      if (resp.ok) {
        const data = await resp.json();
        const resolved = data?.resolved;
        if (resolved) {
          const entry = {
            youtubeId: resolved.youtubeId || undefined,
            previewUrl: resolved.previewUrl || track.previewUrl,
            coverUrl: resolved.coverUrl || track.coverUrl,
          };
          clientResolveCache.set(key, entry);
          return entry;
        }
      }
    } catch {}
    return { previewUrl: track.previewUrl, coverUrl: track.coverUrl };
  })().finally(() => {
    clientResolveInFlight.delete(key);
  });

  clientResolveInFlight.set(key, promise);
  return promise;
}

// Sync cache lookup so already-preloaded tracks start without awaiting a network tick
export function getCachedResolvedTrack(
  track?: SlideshowTrack | null
): { youtubeId?: string; previewUrl?: string; coverUrl?: string } | null {
  if (!track) return null;
  if (track.youtubeId) {
    return { youtubeId: track.youtubeId, previewUrl: track.previewUrl, coverUrl: track.coverUrl };
  }
  const q = (track.searchQuery || `${track.title} ${track.artist}`).trim().toLowerCase();
  if (!q) return null;
  return clientResolveCache.get(q) || null;
}

// Switch iOS 17+ Safari audio session into 'playback' mode so audio can play
// even when the hardware silent/ringer switch is turned on.
function activatePlaybackAudioSession() {
  try {
    const nav = navigator as any;
    if (nav?.audioSession && nav.audioSession.type !== 'playback') {
      nav.audioSession.type = 'playback';
    }
  } catch {}
}

// Module-level AudioContext unlocked synchronously on the user's tap on "Slideshow"
let sharedUnlockCtx: AudioContext | null = null;
export function unlockSlideshowAudioOnGesture(): void {
  if (typeof window === 'undefined') return;
  activatePlaybackAudioSession();
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (AudioCtx) {
      if (!sharedUnlockCtx || sharedUnlockCtx.state === 'closed') {
        sharedUnlockCtx = new AudioCtx();
      }
      if (sharedUnlockCtx.state === 'suspended') {
        sharedUnlockCtx.resume().catch(() => {});
      }
      // Classic iOS Safari silent buffer unlock inside synchronous gesture
      const buffer = sharedUnlockCtx.createBuffer(1, 1, 22050);
      const source = sharedUnlockCtx.createBufferSource();
      source.buffer = buffer;
      source.connect(sharedUnlockCtx.destination);
      source.start(0);
    }
  } catch {}
  // Kick off YT IFrame API load immediately while gesture/network warms up
  void loadYouTubeIframeApi();
}

// Pre-warmed singleton YouTube player host so mobile taps execute unMute()+playVideo()
// synchronously inside the user's click/tap gesture without losing the activation token.
const SILENT_WAV_DATA_URI =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

let sharedYtHostEl: HTMLDivElement | null = null;
let sharedYtPlayer: any = null;
let sharedYtReady = false;
let sharedYtCreating = false;
let sharedYtVideoId: string | null = null;
let sharedYtPendingCueId: string | null = null;
let activeYtOwner: SlideshowAudioEngine | null = null;
const failedYtEmbedIds = new Set<string>();

function ensureSharedYtHost(): HTMLDivElement | null {
  if (typeof document === 'undefined') return null;
  if (sharedYtHostEl && document.body.contains(sharedYtHostEl)) {
    return sharedYtHostEl;
  }
  const host = document.createElement('div');
  host.setAttribute('aria-hidden', 'true');
  host.style.position = 'fixed';
  host.style.width = '2px';
  host.style.height = '2px';
  host.style.opacity = '0.01';
  host.style.pointerEvents = 'none';
  host.style.bottom = '0';
  host.style.right = '0';
  host.style.overflow = 'hidden';
  host.style.zIndex = '0';
  const inner = document.createElement('div');
  inner.id = `fp-yt-audio-${Math.random().toString(36).slice(2, 9)}`;
  host.appendChild(inner);
  document.body.appendChild(host);
  sharedYtHostEl = host;
  sharedYtPlayer = null;
  sharedYtReady = false;
  sharedYtCreating = false;
  return host;
}

async function prewarmSharedYoutubePlayer(videoId?: string): Promise<void> {
  if (typeof window === 'undefined') return;
  if (videoId) {
    sharedYtPendingCueId = videoId;
  }
  const YT = (window as any).YT?.Player ? (window as any).YT : await loadYouTubeIframeApi();
  if (!YT?.Player) return;

  const host = ensureSharedYtHost();
  const targetNode = host?.firstElementChild as HTMLElement | null;
  if (!targetNode) return;

  if (!sharedYtPlayer && !sharedYtCreating) {
    const initialVideoId = sharedYtPendingCueId || videoId;
    if (!initialVideoId) return;
    sharedYtCreating = true;
    sharedYtReady = false;
    sharedYtVideoId = initialVideoId;
    sharedYtPendingCueId = null;

    sharedYtPlayer = new YT.Player(targetNode, {
      width: '2',
      height: '2',
      videoId: initialVideoId,
      playerVars: {
        autoplay: activeYtOwner?.shouldAutoplayOnYtReady() ? 1 : 0,
        controls: 0,
        disablekb: 1,
        fs: 0,
        modestbranding: 1,
        playsinline: 1,
        rel: 0,
        origin: window.location.origin,
      },
      events: {
        onReady: (ev: any) => {
          sharedYtReady = true;
          sharedYtCreating = false;
          if (activeYtOwner && activeYtOwner.shouldAutoplayOnYtReady()) {
            activeYtOwner.onSharedYtReady(ev.target);
            return;
          }
          if (sharedYtPendingCueId && sharedYtPendingCueId !== sharedYtVideoId) {
            try {
              sharedYtVideoId = sharedYtPendingCueId;
              ev.target.cueVideoById?.(sharedYtPendingCueId);
              sharedYtPendingCueId = null;
            } catch {}
          }
        },
        onStateChange: (ev: any) => {
          activeYtOwner?.onSharedYtStateChange(ev);
        },
        onError: (ev: any) => {
          activeYtOwner?.onSharedYtError(ev);
        },
      },
    });
    return;
  }

  if (
    sharedYtPlayer &&
    sharedYtReady &&
    videoId &&
    sharedYtVideoId !== videoId &&
    !activeYtOwner?.shouldAutoplayOnYtReady()
  ) {
    try {
      sharedYtVideoId = videoId;
      sharedYtPendingCueId = null;
      sharedYtPlayer.cueVideoById?.(videoId);
    } catch {}
  }
}

// Preload YouTube IFrame API, resolve the default track & cue the hidden YT.Player early
// so tapping Play on mobile calls unMute() + playVideo() synchronously in the tap gesture.
export function preloadSlideshowAudioResources(defaultTrack?: SlideshowTrack | null): void {
  if (typeof window === 'undefined') return;
  void loadYouTubeIframeApi();
  if (!defaultTrack || defaultTrack.source === 'upload' || defaultTrack.source === 'url') {
    return;
  }
  if (defaultTrack.youtubeId) {
    void prewarmSharedYoutubePlayer(defaultTrack.youtubeId);
    return;
  }
  void resolveTrackPlayable(defaultTrack).then((resolved) => {
    if (resolved?.youtubeId) {
      void prewarmSharedYoutubePlayer(resolved.youtubeId);
    }
  });
}

// Lazy loader for official YouTube IFrame Player API (plays full-length catalog tracks)
let ytApiLoadPromise: Promise<any> | null = null;
function loadYouTubeIframeApi(): Promise<any> {
  if (typeof window === 'undefined') return Promise.resolve(null);
  if ((window as any).YT?.Player) return Promise.resolve((window as any).YT);
  if (ytApiLoadPromise) return ytApiLoadPromise;

  ytApiLoadPromise = new Promise((resolve) => {
    const existingCb = (window as any).onYouTubeIframeAPIReady;
    (window as any).onYouTubeIframeAPIReady = () => {
      if (typeof existingCb === 'function') {
        try { existingCb(); } catch {}
      }
      resolve((window as any).YT);
    };

    if (!document.querySelector('script[data-frameplus-yt-api]')) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      tag.setAttribute('data-frameplus-yt-api', 'true');
      tag.onerror = () => resolve(null);
      document.head.appendChild(tag);
    }

    // Safety timeout in case YouTube script is blocked by browser extensions
    window.setTimeout(() => {
      resolve((window as any).YT || null);
    }, 6000);
  });

  return ytApiLoadPromise;
}

export class SlideshowAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private audioEl: HTMLAudioElement | null = null;
  private mediaSourceNode: MediaElementAudioSourceNode | null = null;
  private mediaConnectedToAnalyser = false;
  private silentUnlockInFlight = false;

  private ytPendingVideoId: string | null = null;
  private ytMode = false;
  private ytVerifyTimer: number | null = null;
  private ytRetryAttempted = false;
  private intentionallyPaused = false;
  private consecutiveErrorSkips = 0;

  private currentTrack: SlideshowTrack | null = null;
  private playSeq = 0;
  private isPlaying = false;
  private wantsToPlay = false;
  private playbackBlocked = false;
  private isMuted = false;
  private volume = 0.6;
  private onEndedCallback: (() => void) | null = null;
  private onErrorCallback: ((errMsg: string) => void) | null = null;
  private onResolvedMetaCallback: ((meta: { coverUrl?: string; youtubeId?: string; isPreview?: boolean }) => void) | null = null;
  private onPlayingChangeCallback: ((playing: boolean) => void) | null = null;
  private onPlaybackBlockedCallback: (() => void) | null = null;

  constructor(callbacks?: {
    onEnded?: () => void;
    onError?: (errMsg: string) => void;
    onResolvedMeta?: (meta: { coverUrl?: string; youtubeId?: string; isPreview?: boolean }) => void;
    onPlayingChange?: (playing: boolean) => void;
    onPlaybackBlocked?: () => void;
  }) {
    this.onEndedCallback = callbacks?.onEnded || null;
    this.onErrorCallback = callbacks?.onError || null;
    this.onResolvedMetaCallback = callbacks?.onResolvedMeta || null;
    this.onPlayingChangeCallback = callbacks?.onPlayingChange || null;
    this.onPlaybackBlockedCallback = callbacks?.onPlaybackBlocked || null;
  }

  public shouldAutoplayOnYtReady(): boolean {
    return this.ytMode && this.wantsToPlay && !this.intentionallyPaused;
  }

  public onSharedYtReady(playerTarget: any) {
    try {
      activatePlaybackAudioSession();
      playerTarget.setVolume?.(Math.round(this.volume * 100));
      if (this.isMuted) playerTarget.mute?.();
      else playerTarget.unMute?.();

      const targetId = this.ytPendingVideoId || sharedYtPendingCueId;
      this.ytPendingVideoId = null;
      sharedYtPendingCueId = null;

      if (targetId && targetId !== sharedYtVideoId) {
        sharedYtVideoId = targetId;
        playerTarget.loadVideoById?.(targetId);
      }
      if (this.wantsToPlay && !this.intentionallyPaused) {
        let state = -1;
        try {
          state = Number(playerTarget.getPlayerState?.());
        } catch {}
        if (state !== 1 && state !== 3) {
          playerTarget.playVideo?.();
        } else if (state === 1) {
          this.isPlaying = true;
          this.playbackBlocked = false;
          this.onPlayingChangeCallback?.(true);
        }
        this.scheduleYtPlaybackVerify(this.playSeq);
      }
    } catch {}
  }

  public onSharedYtStateChange(ev: any) {
    if (!this.ytMode) return;
    // 0 = ENDED
    if (ev.data === 0) {
      this.clearYtVerifyTimer();
      this.onEndedCallback?.();
    } else if (ev.data === 1) {
      // 1 = PLAYING
      this.clearYtVerifyTimer();
      this.isPlaying = true;
      this.playbackBlocked = false;
      this.consecutiveErrorSkips = 0;
      this.onPlayingChangeCallback?.(true);
    } else if (ev.data === 2 && this.intentionallyPaused) {
      // 2 = PAUSED (intentional)
      this.isPlaying = false;
      this.onPlayingChangeCallback?.(false);
    }
  }

  public onSharedYtError(ev?: any) {
    if (!this.ytMode) return;
    this.clearYtVerifyTimer();
    const errCode = Number(ev?.data || 0);
    if (sharedYtVideoId && (errCode === 100 || errCode === 101 || errCode === 150 || errCode === 153 || errCode === 2)) {
      failedYtEmbedIds.add(sharedYtVideoId);
    }
    const cached = getCachedResolvedTrack(this.currentTrack);
    const fb = this.currentTrack?.previewUrl || cached?.previewUrl;
    if (fb) {
      this.consecutiveErrorSkips = 0;
      this.onResolvedMetaCallback?.({ isPreview: true });
      void this.playHtmlAudio(fb, this.playSeq, true);
      return;
    }
    // Avoid infinite rapid-skipping through every track in the playlist when embeds are blocked
    if (this.consecutiveErrorSkips < 1) {
      this.consecutiveErrorSkips += 1;
      this.onEndedCallback?.();
      return;
    }
    this.isPlaying = false;
    this.wantsToPlay = false;
    this.onPlayingChangeCallback?.(false);
    this.onErrorCallback?.('Esta faixa não permite reprodução incorporada.');
  }

  private clearYtVerifyTimer() {
    if (this.ytVerifyTimer !== null) {
      window.clearTimeout(this.ytVerifyTimer);
      this.ytVerifyTimer = null;
    }
  }

  private scheduleYtPlaybackVerify(seq: number) {
    this.clearYtVerifyTimer();
    this.ytVerifyTimer = window.setTimeout(() => {
      this.ytVerifyTimer = null;
      if (seq !== this.playSeq || !this.ytMode || !this.wantsToPlay || this.intentionallyPaused) {
        return;
      }
      if (!sharedYtPlayer || !sharedYtReady) return;
      let state = -1;
      try {
        state = Number(sharedYtPlayer.getPlayerState?.());
      } catch {}
      // 1 = PLAYING, 3 = BUFFERING
      if (state === 1 || state === 3) {
        this.playbackBlocked = false;
        if (state === 1) {
          this.isPlaying = true;
          this.onPlayingChangeCallback?.(true);
        }
        return;
      }
      // Retry once automatically
      if (!this.ytRetryAttempted) {
        this.ytRetryAttempted = true;
        try {
          activatePlaybackAudioSession();
          if (!this.isMuted) {
            sharedYtPlayer.unMute?.();
            sharedYtPlayer.setVolume?.(Math.round(this.volume * 100));
          }
          sharedYtPlayer.playVideo?.();
        } catch {}
        this.scheduleYtPlaybackVerify(seq);
        return;
      }
      // If YouTube embed still didn't enter playing state on mobile, fall back to unlocked HTMLAudio preview
      const fb =
        this.currentTrack?.previewUrl ||
        getCachedResolvedTrack(this.currentTrack)?.previewUrl;
      if (fb) {
        this.onResolvedMetaCallback?.({ isPreview: true });
        void this.playHtmlAudio(fb, seq, true);
        return;
      }
      this.isPlaying = false;
      this.playbackBlocked = true;
      this.onPlayingChangeCallback?.(false);
      this.onPlaybackBlockedCallback?.();
    }, 1350);
  }

  private ensureAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.isMuted ? 0 : this.volume;
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 128;
      this.analyser.smoothingTimeConstant = 0.85;
      this.masterGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private ensureAudioElement(isPreview: boolean): HTMLAudioElement {
    if (!this.audioEl) {
      const el = new Audio();
      el.preload = 'auto';
      el.setAttribute('playsinline', 'true');
      el.setAttribute('webkit-playsinline', 'true');
      if (!isPreview) {
        el.crossOrigin = 'anonymous';
      }
      el.addEventListener('ended', () => {
        if (this.silentUnlockInFlight) return;
        if (!this.ytMode) this.onEndedCallback?.();
      });
      el.addEventListener('playing', () => {
        if (this.silentUnlockInFlight) return;
        if (!this.ytMode) {
          this.isPlaying = true;
          this.playbackBlocked = false;
          this.onPlayingChangeCallback?.(true);
        }
      });
      el.addEventListener('pause', () => {
        if (this.silentUnlockInFlight) return;
        if (!this.ytMode && this.intentionallyPaused) {
          this.isPlaying = false;
          this.onPlayingChangeCallback?.(false);
        }
      });
      el.addEventListener('error', () => {
        if (this.silentUnlockInFlight) return;
        if (!this.ytMode) {
          this.isPlaying = false;
          this.onPlayingChangeCallback?.(false);
          this.onErrorCallback?.('Não foi possível reproduzir esta faixa.');
        }
      });
      this.audioEl = el;
    }
    return this.audioEl;
  }

  // Synchronously unlocks the HTMLAudioElement inside a user tap so async fallback streams
  // (e.g. Deezer preview if YouTube embed fails) also play without requiring a second tap.
  private primeHtmlAudioOnGesture() {
    try {
      const el = this.ensureAudioElement(true);
      if (el.src && el.src !== SILENT_WAV_DATA_URI && !el.paused) return;
      this.silentUnlockInFlight = true;
      const hadRealSrc = Boolean(el.src && el.src !== SILENT_WAV_DATA_URI);
      if (!hadRealSrc) {
        el.src = SILENT_WAV_DATA_URI;
      }
      const p = el.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          if (!hadRealSrc) {
            try { el.pause(); } catch {}
          }
          window.setTimeout(() => {
            this.silentUnlockInFlight = false;
          }, 80);
        }).catch(() => {
          this.silentUnlockInFlight = false;
        });
      } else {
        this.silentUnlockInFlight = false;
      }
    } catch {
      this.silentUnlockInFlight = false;
    }
  }

  private stopAudioElement() {
    if (this.audioEl) {
      try {
        this.audioEl.pause();
      } catch {}
    }
  }

  private stopYoutube() {
    if (sharedYtPlayer && sharedYtReady) {
      try {
        sharedYtPlayer.pauseVideo?.();
      } catch {}
    }
    this.ytPendingVideoId = null;
  }

  // Pre-prepares track metadata & cues the YouTube iframe while awaiting mobile Play tap
  public async prepareTrack(track: SlideshowTrack): Promise<void> {
    this.currentTrack = track;
    if ((track.source === 'upload' || track.source === 'url') && track.url) {
      const el = this.ensureAudioElement(false);
      if (el.src !== track.url) {
        el.src = track.url;
        el.preload = 'auto';
      }
      return;
    }
    const cached = getCachedResolvedTrack(track);
    const knownId = track.youtubeId || cached?.youtubeId;
    if (knownId) {
      if (cached?.coverUrl) {
        this.onResolvedMetaCallback?.({
          coverUrl: cached.coverUrl,
          youtubeId: knownId,
          isPreview: false,
        });
      }
      await prewarmSharedYoutubePlayer(knownId);
      return;
    }
    const resolved = await resolveTrackPlayable(track);
    if (resolved?.coverUrl || resolved?.youtubeId) {
      this.onResolvedMetaCallback?.({
        coverUrl: resolved.coverUrl,
        youtubeId: resolved.youtubeId,
        isPreview: !resolved.youtubeId && Boolean(resolved.previewUrl),
      });
    }
    if (resolved?.youtubeId) {
      await prewarmSharedYoutubePlayer(resolved.youtubeId);
    }
  }

  private async playHtmlAudio(url: string, seq: number, isPreview = false): Promise<boolean> {
    this.ytMode = false;
    this.silentUnlockInFlight = false;
    this.clearYtVerifyTimer();
    this.stopYoutube();
    activatePlaybackAudioSession();
    try {
      const el = this.ensureAudioElement(isPreview);
      if (el.src !== url) {
        el.src = url;
      }
      el.volume = this.isMuted ? 0 : this.volume;

      const isMobile =
        typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
      if (!isPreview && !isMobile) {
        const ctx = this.ensureAudioContext();
        if (ctx && this.masterGain && !this.mediaSourceNode) {
          try {
            this.mediaSourceNode = ctx.createMediaElementSource(el);
            this.mediaSourceNode.connect(this.masterGain);
            this.mediaConnectedToAnalyser = true;
            el.volume = 1;
          } catch {
            this.mediaConnectedToAnalyser = false;
          }
        }
      }
      if (this.mediaConnectedToAnalyser) {
        el.volume = 1;
      }

      await el.play();
      if (seq !== this.playSeq) {
        el.pause();
        return false;
      }
      this.isPlaying = true;
      this.playbackBlocked = false;
      this.consecutiveErrorSkips = 0;
      this.onPlayingChangeCallback?.(true);
      return true;
    } catch {
      this.isPlaying = false;
      this.playbackBlocked = true;
      this.onPlayingChangeCallback?.(false);
      this.onPlaybackBlockedCallback?.();
      return false;
    }
  }

  private async playYoutubeVideoId(videoId: string, fallbackPreviewUrl: string | undefined, seq: number): Promise<boolean> {
    if (failedYtEmbedIds.has(videoId) && fallbackPreviewUrl) {
      this.onResolvedMetaCallback?.({ isPreview: true });
      return this.playHtmlAudio(fallbackPreviewUrl, seq, true);
    }
    this.stopAudioElement();
    this.ytMode = true;
    this.ytRetryAttempted = false;
    this.wantsToPlay = true;
    this.intentionallyPaused = false;
    this.playbackBlocked = false;
    activeYtOwner = this;
    activatePlaybackAudioSession();

    const YT = (window as any).YT?.Player ? (window as any).YT : await loadYouTubeIframeApi();
    if (seq !== this.playSeq) return false;
    if (!YT?.Player) {
      if (fallbackPreviewUrl) {
        this.onResolvedMetaCallback?.({ isPreview: true });
        return this.playHtmlAudio(fallbackPreviewUrl, seq, true);
      }
      this.isPlaying = false;
      this.onPlayingChangeCallback?.(false);
      this.onErrorCallback?.('Player de catálogo indisponível no momento.');
      return false;
    }

    if (!sharedYtPlayer) {
      this.ytPendingVideoId = videoId;
      await prewarmSharedYoutubePlayer(videoId);
      if (seq !== this.playSeq) return false;
      if (sharedYtPlayer && sharedYtReady) {
        this.onSharedYtReady(sharedYtPlayer);
      }
      return true;
    }

    if (sharedYtReady) {
      try {
        sharedYtPlayer.setVolume?.(Math.round(this.volume * 100));
        if (this.isMuted) sharedYtPlayer.mute?.();
        else sharedYtPlayer.unMute?.();
        if (sharedYtVideoId === videoId) {
          sharedYtPlayer.playVideo?.();
        } else {
          sharedYtVideoId = videoId;
          sharedYtPlayer.loadVideoById?.(videoId);
          sharedYtPlayer.playVideo?.();
        }
        this.scheduleYtPlaybackVerify(seq);
        return true;
      } catch {
        if (fallbackPreviewUrl) {
          this.onResolvedMetaCallback?.({ isPreview: true });
          return this.playHtmlAudio(fallbackPreviewUrl, seq, true);
        }
        this.isPlaying = false;
        this.onPlayingChangeCallback?.(false);
        return false;
      }
    } else {
      this.ytPendingVideoId = videoId;
      sharedYtPendingCueId = videoId;
      return true;
    }
  }

  public async playTrack(track: SlideshowTrack): Promise<boolean> {
    const seq = ++this.playSeq;
    this.currentTrack = track;
    this.wantsToPlay = true;
    this.intentionallyPaused = false;
    this.playbackBlocked = false;
    activeYtOwner = this;
    activatePlaybackAudioSession();

    // 1. Direct upload / external audio URL
    if ((track.source === 'upload' || track.source === 'url') && track.url) {
      return this.playHtmlAudio(track.url, seq, false);
    }

    // 2. Direct YouTube ID already known (no async fetch needed!)
    if (track.youtubeId) {
      return this.playYoutubeVideoId(track.youtubeId, track.previewUrl, seq);
    }

    // 3. Check synchronous resolve cache first to keep mobile gesture token alive
    const cached = getCachedResolvedTrack(track);
    if (cached?.youtubeId) {
      this.onResolvedMetaCallback?.({
        coverUrl: cached.coverUrl,
        youtubeId: cached.youtubeId,
        isPreview: false,
      });
      return this.playYoutubeVideoId(cached.youtubeId, cached.previewUrl || track.previewUrl, seq);
    }

    // 4. Catalog track (Deezer / curated wedding 2026-2027) -> resolve full song via YouTube.js proxy
    const resolved = await resolveTrackPlayable(track);
    if (seq !== this.playSeq) return false;

    if (resolved.coverUrl || resolved.youtubeId) {
      this.onResolvedMetaCallback?.({
        coverUrl: resolved.coverUrl,
        youtubeId: resolved.youtubeId,
        isPreview: !resolved.youtubeId && Boolean(resolved.previewUrl),
      });
    }

    if (resolved.youtubeId) {
      return this.playYoutubeVideoId(resolved.youtubeId, resolved.previewUrl || track.previewUrl, seq);
    }

    const preview = resolved.previewUrl || track.previewUrl;
    if (preview) {
      this.onResolvedMetaCallback?.({ isPreview: true });
      return this.playHtmlAudio(preview, seq, true);
    }

    this.isPlaying = false;
    this.wantsToPlay = false;
    this.onPlayingChangeCallback?.(false);
    this.onErrorCallback?.('Faixa indisponível para reprodução agora.');
    return false;
  }

  public isPlaybackBlocked(): boolean {
    return this.playbackBlocked;
  }

  public isActuallyPlaying(): boolean {
    return this.isPlaying;
  }

  // Must be called SYNCHRONOUSLY inside a user click/tap gesture on mobile (e.g. center Play button).
  // Runs unlockSlideshowAudioOnGesture() + audioEl unlock + direct unMute/playVideo without awaiting.
  public unlockAndPlayTrack(track?: SlideshowTrack | null): boolean {
    activatePlaybackAudioSession();
    unlockSlideshowAudioOnGesture();
    const targetTrack = track || this.currentTrack;
    if (!targetTrack) return false;

    this.currentTrack = targetTrack;
    this.wantsToPlay = true;
    this.intentionallyPaused = false;
    this.playbackBlocked = false;
    this.ytRetryAttempted = false;
    activeYtOwner = this;

    // 1. Direct upload / URL track -> play synchronously in gesture
    if ((targetTrack.source === 'upload' || targetTrack.source === 'url') && targetTrack.url) {
      const seq = ++this.playSeq;
      void this.playHtmlAudio(targetTrack.url, seq, false);
      return true;
    }

    // 2. If cached YT embed previously failed, jump straight to fallback HTMLAudio preview inside the gesture
    //    (skipping primeHtmlAudioOnGesture so we don't replace the src with silent WAV and abort play()).
    const cached = getCachedResolvedTrack(targetTrack);
    const youtubeId = targetTrack.youtubeId || cached?.youtubeId;
    const previewUrl = targetTrack.previewUrl || cached?.previewUrl;
    if (youtubeId && failedYtEmbedIds.has(youtubeId) && previewUrl) {
      const seq = ++this.playSeq;
      this.onResolvedMetaCallback?.({ isPreview: true });
      void this.playHtmlAudio(previewUrl, seq, true);
      return true;
    }

    // Prime HTMLAudio synchronously in case we later fall back to Deezer 30s preview
    this.primeHtmlAudioOnGesture();

    // 3. If YT player is already pre-warmed and track YouTube ID is known -> unMute + playVideo synchronously!
    if (youtubeId && sharedYtPlayer && sharedYtReady) {
      const seq = ++this.playSeq;
      this.stopAudioElement();
      this.ytMode = true;
      if (cached?.coverUrl) {
        this.onResolvedMetaCallback?.({
          coverUrl: cached.coverUrl,
          youtubeId,
          isPreview: false,
        });
      }
      try {
        sharedYtPlayer.setVolume?.(Math.round(this.volume * 100));
        if (this.isMuted) sharedYtPlayer.mute?.();
        else sharedYtPlayer.unMute?.();
        if (sharedYtVideoId === youtubeId) {
          sharedYtPlayer.playVideo?.();
        } else {
          sharedYtVideoId = youtubeId;
          sharedYtPlayer.loadVideoById?.(youtubeId);
          sharedYtPlayer.playVideo?.();
        }
        this.scheduleYtPlaybackVerify(seq);
        return true;
      } catch {}
    }

    // 3. Fallback when YT iframe or track resolution is still completing -> async playTrack (audioEl is already unlocked)
    void this.playTrack(targetTrack);
    return true;
  }

  // Must be called synchronously inside a touchend/click/pointerdown gesture on mobile
  public unlockAndPlay(): boolean {
    if (this.currentTrack) {
      return this.unlockAndPlayTrack(this.currentTrack);
    }
    activatePlaybackAudioSession();
    unlockSlideshowAudioOnGesture();
    this.wantsToPlay = true;
    this.intentionallyPaused = false;
    this.playbackBlocked = false;
    this.ytRetryAttempted = false;
    activeYtOwner = this;

    if (this.ytMode && sharedYtPlayer && sharedYtReady) {
      try {
        if (!this.isMuted) {
          sharedYtPlayer.unMute?.();
          sharedYtPlayer.setVolume?.(Math.round(this.volume * 100));
        }
        sharedYtPlayer.playVideo?.();
        this.scheduleYtPlaybackVerify(this.playSeq);
        return true;
      } catch {}
    }

    if (!this.ytMode && this.audioEl && this.audioEl.src) {
      this.ensureAudioContext();
      this.audioEl.play().then(() => {
        this.isPlaying = true;
        this.playbackBlocked = false;
        this.onPlayingChangeCallback?.(true);
      }).catch(() => {});
      return true;
    }

    return false;
  }

  public pause() {
    this.isPlaying = false;
    this.wantsToPlay = false;
    this.intentionallyPaused = true;
    this.playbackBlocked = false;
    this.clearYtVerifyTimer();
    if (this.ytMode) {
      this.stopYoutube();
    } else {
      this.stopAudioElement();
    }
    this.onPlayingChangeCallback?.(false);
  }

  public async resume(): Promise<boolean> {
    if (!this.currentTrack) return false;
    this.wantsToPlay = true;
    this.intentionallyPaused = false;
    this.playbackBlocked = false;
    this.ytRetryAttempted = false;
    activeYtOwner = this;
    activatePlaybackAudioSession();
    const cached = getCachedResolvedTrack(this.currentTrack);
    const expectedYtId = this.currentTrack.youtubeId || cached?.youtubeId;
    if (
      this.ytMode &&
      sharedYtPlayer &&
      sharedYtReady &&
      expectedYtId &&
      sharedYtVideoId === expectedYtId &&
      !failedYtEmbedIds.has(expectedYtId)
    ) {
      try {
        if (!this.isMuted) {
          sharedYtPlayer.unMute?.();
          sharedYtPlayer.setVolume?.(Math.round(this.volume * 100));
        }
        sharedYtPlayer.playVideo?.();
        this.scheduleYtPlaybackVerify(this.playSeq);
        return true;
      } catch {}
    }
    if (!this.ytMode && this.audioEl && this.audioEl.src) {
      this.ensureAudioContext();
      try {
        await this.audioEl.play();
        this.isPlaying = true;
        this.onPlayingChangeCallback?.(true);
        return true;
      } catch {}
    }
    return this.playTrack(this.currentTrack);
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (sharedYtPlayer && sharedYtReady) {
      try {
        sharedYtPlayer.setVolume?.(Math.round(this.volume * 100));
        if (this.volume > 0 && !this.isMuted) sharedYtPlayer.unMute?.();
      } catch {}
    }
    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
      this.masterGain.gain.linearRampToValueAtTime(this.isMuted ? 0 : this.volume, now + 0.08);
    }
    if (this.audioEl && !this.mediaConnectedToAnalyser) {
      this.audioEl.volume = this.isMuted ? 0 : this.volume;
    }
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (sharedYtPlayer && sharedYtReady) {
      try {
        if (muted) sharedYtPlayer.mute?.();
        else {
          sharedYtPlayer.unMute?.();
          sharedYtPlayer.setVolume?.(Math.round(this.volume * 100));
        }
      } catch {}
    }
    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
      this.masterGain.gain.linearRampToValueAtTime(muted ? 0 : this.volume, now + 0.1);
    }
    if (this.audioEl && !this.mediaConnectedToAnalyser) {
      this.audioEl.volume = muted ? 0 : this.volume;
    }
  }

  public getFrequencyData(target: Uint8Array<ArrayBuffer>): boolean {
    if (!this.isPlaying || this.isMuted) {
      target.fill(0);
      return false;
    }
    if (this.analyser && !this.ytMode && this.mediaConnectedToAnalyser) {
      this.analyser.getByteFrequencyData(target);
      let hasEnergy = false;
      for (let i = 0; i < target.length; i++) {
        if (target[i] > 2) {
          hasEnergy = true;
          break;
        }
      }
      if (hasEnergy) return true;
    }
    // Smooth musical reactive envelope for YouTube IFrame & cross-origin preview streams
    const t = performance.now() * 0.0022;
    const pulse = 0.72 + 0.28 * Math.sin(t * 1.15);
    for (let i = 0; i < target.length; i++) {
      const wave =
        Math.sin(t * 1.3 + i * 0.24) * 0.45 +
        Math.sin(t * 0.74 + i * 0.13) * 0.35 +
        0.58;
      target[i] = Math.round(Math.max(14, Math.min(200, wave * pulse * 128 * Math.max(0.25, this.volume))));
    }
    return true;
  }

  public destroy() {
    this.playSeq += 1;
    this.isPlaying = false;
    this.wantsToPlay = false;
    this.playbackBlocked = false;
    this.clearYtVerifyTimer();
    this.stopAudioElement();
    if (this.audioEl) {
      this.audioEl.src = '';
      this.audioEl = null;
    }
    if (activeYtOwner === this) {
      this.stopYoutube();
      activeYtOwner = null;
    }
    try {
      this.mediaSourceNode?.disconnect();
    } catch {}
    this.mediaSourceNode = null;
    try {
      this.ctx?.close();
    } catch {}
    this.ctx = null;
    this.masterGain = null;
    this.analyser = null;
  }
}
