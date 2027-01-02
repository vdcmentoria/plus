// Video Gallery Architecture: Universal Source Resolver, Per-Video Placement & White-Label Player Presets

export type VideoSourceProvider = 'drive' | 'youtube' | 'vimeo' | 'direct' | 'embed';
export type VideoOrientation = 'horizontal' | 'vertical';

export type VideoPlayerStyleId =
  | 'frosted-circle'
  | 'crisp-white'
  | 'glass-pill'
  | 'hairline-ring'
  | 'editorial-corner'
  | 'cinema-bar'
  | 'floating-capsule'
  | 'square-swiss'
  | 'double-halo'
  | 'quiet-mono';

export type VideoLayoutStyleId =
  | 'editorial-split'
  | 'grid-minimal'
  | 'cinema-hero'
  | 'coverflow-glass'
  | 'coverflow-strip'
  | 'carousel-vertical'
  | 'filmstrip-horizontal'
  | 'masonry-editorial'
  | 'showcase-chapters'
  | 'lookbook-stack'
  | 'theater-playlist'
  | 'bento-gallery'
  | 'polaroid-scatter'
  | 'timeline-reel'
  | 'duo-editorial';

export type VideoHudStyleId = 'cinema' | 'minimal' | 'bar' | 'editorial' | 'none';

export type VideoGalleryMode = 'integrated' | 'videos_only';
export type VideoPlacementSlot = 'top' | 'after_category' | 'after_n_photos' | 'bottom';
export type PerVideoPlacementSlot = 'inherit' | VideoPlacementSlot;

export interface GalleryVideoItem {
  id: string;
  title: string;
  subtitle?: string;
  url: string;
  provider?: VideoSourceProvider;
  posterUrl?: string;
  durationLabel?: string;
  orientation?: 'auto' | VideoOrientation;
  /** Optional individual placement in gallery (overrides global videoPlacement when set != 'inherit') */
  placement?: PerVideoPlacementSlot;
  placementAfterCount?: number;
  placementCategoryId?: string;
  publicReadable?: boolean;
  /** Optional direct download URL (Google Drive, Vimeo, MP4/CDN) used when streaming from YouTube */
  downloadUrl?: string;
}

export interface VideoPlayingHudConfig {
  hudStyle: VideoHudStyleId;
  progressColor: string;
  textColor: string;
  barColor: string;
  barOpacity: number;
  autoHide: boolean;
  showProgressBar: boolean;
  showTime: boolean;
  showVolumeControl: boolean;
  showSpeedControl: boolean;
  showFullscreenControl: boolean;
  loop: boolean;
  watermarkText: string;
}

export interface VideoGalleryConfig {
  galleryVideos?: GalleryVideoItem[];
  videoGalleryMode?: VideoGalleryMode;
  videoLayoutStyle?: VideoLayoutStyleId;
  videoPlayerStyle?: VideoPlayerStyleId;
  videoPlayerButtonColor?: string;
  videoOrientation?: VideoOrientation;
  videoPlacement?: VideoPlacementSlot;
  videoPlacementCategoryId?: string;
  videoPlacementAfterCount?: number;
  videoSectionTitle?: string;
  videoSectionSubtitle?: string;
  // White-label playing HUD customization
  videoHudStyle?: VideoHudStyleId;
  videoProgressColor?: string;
  videoHudTextColor?: string;
  videoHudBarColor?: string;
  videoHudBarOpacity?: number;
  videoHudAutoHide?: boolean;
  videoShowProgressBar?: boolean;
  videoShowTime?: boolean;
  videoShowVolume?: boolean;
  videoShowSpeed?: boolean;
  videoShowFullscreen?: boolean;
  videoLoop?: boolean;
  videoWatermarkText?: string;
  videoAllowDownload?: boolean;
  videoCoverUrl?: string;
}

export const DEFAULT_VIDEO_BUTTON_COLOR = '#D4D4D8'; // Cinza claro inicial

export const DEFAULT_VIDEO_PLAYING_HUD: VideoPlayingHudConfig = {
  hudStyle: 'cinema',
  progressColor: '#D4D4D8',
  textColor: '#FFFFFF',
  barColor: '#0F172A',
  barOpacity: 0,
  autoHide: true,
  showProgressBar: true,
  showTime: true,
  showVolumeControl: true,
  showSpeedControl: true,
  showFullscreenControl: true,
  loop: false,
  watermarkText: '',
};

export const VIDEO_HUD_STYLE_OPTIONS: {
  id: VideoHudStyleId;
  label: string;
  description: string;
}[] = [
  { id: 'cinema', label: 'Cinema Flutuante', description: 'Controles limpos direto sobre o filme' },
  { id: 'minimal', label: 'Linha Minimalista', description: 'Ícones leves + barra fina na base' },
  { id: 'bar', label: 'Barra Translúcida', description: 'Rodapé discreto com fundo editável' },
  { id: 'editorial', label: 'Editorial Fino', description: 'Progresso superior + linha inferior' },
  { id: 'none', label: 'Tela Pura', description: 'Sem barra visível (clique pausa/play)' },
];

export const VIDEO_LAYOUT_OPTIONS: {
  id: VideoLayoutStyleId;
  label: string;
  description: string;
}[] = [
  { id: 'editorial-split', label: 'Split Editorial', description: 'Texto lateral + card limpo em branco' },
  { id: 'grid-minimal', label: 'Grid 3 Colunas', description: 'Grade equilibrada minimalista' },
  { id: 'cinema-hero', label: 'Destaque Cinema', description: 'Vídeo principal amplo + secundários' },
  { id: 'coverflow-glass', label: 'Coverflow 3D Glass', description: 'Carrossel 3D com dock elegante' },
  { id: 'coverflow-strip', label: 'Coverflow Minimalista', description: 'Deck 3D com contador e linhas finas' },
  { id: 'carousel-vertical', label: 'Carrossel 3D Foco', description: 'Card central destacado com setas' },
  { id: 'filmstrip-horizontal', label: 'Faixa Contínua', description: 'Scroll horizontal suave tipo cinema' },
  { id: 'masonry-editorial', label: 'Mosaico Assimétrico', description: 'Destaque maior ao lado dos demais' },
  { id: 'showcase-chapters', label: 'Capítulos Numerados', description: 'Palco principal + índice editorial' },
  { id: 'lookbook-stack', label: 'Lookbook Vertical', description: 'Frames amplos empilhados com respiro' },
  { id: 'theater-playlist', label: 'Sala de Cinema', description: 'Tela principal + fila lateral de miniaturas' },
  { id: 'bento-gallery', label: 'Bento Assimétrico', description: 'Grade moderna com destaque 2x2 e ritmo' },
  { id: 'polaroid-scatter', label: 'Moldura Editorial', description: 'Quadros com passe-partout e numeração' },
  { id: 'timeline-reel', label: 'Linha do Tempo', description: 'Cronologia vertical alternada por capítulos' },
  { id: 'duo-editorial', label: 'Revista 2 Colunas', description: 'Cards amplos em dupla estilo magazine' },
];

export const VIDEO_PLAYER_STYLE_OPTIONS: {
  id: VideoPlayerStyleId;
  label: string;
  subtitle: string;
}[] = [
  { id: 'frosted-circle', label: 'Círculo Fosco', subtitle: 'Translúcido suave central' },
  { id: 'crisp-white', label: 'Disco Sólido', subtitle: 'Botão circular limpo com sombra' },
  { id: 'glass-pill', label: 'Cápsula Assistir', subtitle: 'Pílula minimalista com texto' },
  { id: 'hairline-ring', label: 'Anel Fino', subtitle: 'Contorno delicado de 1.5px' },
  { id: 'editorial-corner', label: 'Canto Editorial', subtitle: 'Botão discreto na base esquerda' },
  { id: 'cinema-bar', label: 'Barra Cinema', subtitle: 'Barra translúcida com título' },
  { id: 'floating-capsule', label: 'Cápsula Flutuante', subtitle: 'Play compacto elevado' },
  { id: 'square-swiss', label: 'Quadrado Suíço', subtitle: 'Geometria reta minimalista' },
  { id: 'double-halo', label: 'Duplo Halo', subtitle: 'Anel externo + núcleo sólido' },
  { id: 'quiet-mono', label: 'Símbolo Puro', subtitle: 'Minimalismo extremo sem borda' },
];

export interface ParsedVideoSource {
  provider: VideoSourceProvider;
  videoId?: string;
  playableType: 'html5' | 'iframe';
  /** Direct HTML5 video URL if supported (R2, MP4, Drive proxy stream) */
  streamUrl?: string;
  /** Embeddable iframe URL (YouTube white-label deadzone, Vimeo, Drive /preview fallback, Loom, etc.) */
  embedUrl?: string;
  /** Default thumbnail image candidate */
  defaultPosterUrl?: string;
  /** Fallback poster image candidate */
  fallbackPosterUrl?: string;
  suggestedOrientation?: VideoOrientation;
  isYoutubeVertical?: boolean;
}

export function extractGoogleDriveFileId(rawUrl: string): string | null {
  const clean = String(rawUrl || '').trim();
  if (!clean) return null;
  const apiMatch = clean.match(/\/api\/drive-media\/([a-zA-Z0-9_-]{10,120})/);
  if (apiMatch?.[1]) return apiMatch[1];
  if (!/drive\.google\.com|docs\.google\.com|googleusercontent\.com/i.test(clean)) {
    return null;
  }
  const patterns = [
    /\/file\/d\/([a-zA-Z0-9_-]{10,120})/,
    /\/d\/([a-zA-Z0-9_-]{10,120})/,
    /[?&]id=([a-zA-Z0-9_-]{10,120})/,
  ];
  for (const rx of patterns) {
    const m = clean.match(rx);
    if (m?.[1]) return m[1];
  }
  return null;
}

export function sanitizeVideoSourceUrl(raw?: string | null): string {
  if (!raw || typeof raw !== 'string') return '';
  let trimmed = raw.trim();
  if (!trimmed) return '';

  const iframeSrcMatch = trimmed.match(/<iframe[^>]+src=["']([^"']+)["']/i);
  if (iframeSrcMatch?.[1]) {
    trimmed = iframeSrcMatch[1].trim();
  }

  trimmed = trimmed.replace(/^["']|["']$/g, '').trim();
  if (!trimmed) return '';
  if (/^(javascript|data|vbscript|file):/i.test(trimmed)) return '';
  return trimmed;
}

export function parseVideoUrl(
  rawUrl?: string | null,
  options?: {
    autoplay?: boolean;
    muted?: boolean;
    controls?: boolean;
    loop?: boolean;
    youtubeDeadZone?: boolean;
  }
): ParsedVideoSource {
  const clean = sanitizeVideoSourceUrl(rawUrl);
  if (!clean) {
    return { provider: 'direct', playableType: 'html5', streamUrl: '' };
  }

  const autoplay = options?.autoplay !== false;
  const muted = Boolean(options?.muted);
  const showControls = Boolean(options?.controls);
  const loop = Boolean(options?.loop);
  const youtubeDeadZone = options?.youtubeDeadZone !== false;

  // 1. YouTube (watch, youtu.be, shorts, embed, live, studio.youtube.com/video/<id>, youtube-nocookie)
  const isShort = /youtube(?:-nocookie)?\.com\/shorts\//i.test(clean);
  const ytMatch = clean.match(
    /studio\.youtube\.com\/video\/([a-zA-Z0-9_-]{6,20})|(?:youtube(?:-nocookie)?\.com\/(?:(?:v|e(?:mbed)?|shorts|live)\/|.*[?&]v=)|youtu\.be\/)([^"&?/\s]{6,20})/i
  );
  const matchedYtId = ytMatch?.[1] || ytMatch?.[2];
  if (matchedYtId) {
    const id = matchedYtId;
    // White-label anti-YouTube-logo technique:
    // controls=1 pushes YT title & bottom chrome purely into top/bottom clipped dead-zones
    // with ZERO center overlay icons, while omitting playlist= prevents extra YT playlist UI.
    const useNativeBottomControls = showControls || youtubeDeadZone;
    const usePlaylistLoop = loop && !youtubeDeadZone;
    const params = new URLSearchParams({
      autoplay: autoplay ? '1' : '0',
      mute: muted ? '1' : '0',
      loop: usePlaylistLoop ? '1' : '0',
      controls: useNativeBottomControls ? '1' : '0',
      rel: '0',
      modestbranding: '1',
      iv_load_policy: '3',
      disablekb: showControls ? '0' : '1',
      fs: showControls ? '1' : '0',
      playsinline: '1',
      enablejsapi: '1',
    });
    if (usePlaylistLoop) {
      params.set('playlist', id);
    }
    if (
      typeof window !== 'undefined' &&
      window.location?.origin &&
      /^https?:\/\//i.test(window.location.origin)
    ) {
      params.set('origin', window.location.origin);
    }

    return {
      provider: 'youtube',
      videoId: id,
      playableType: 'iframe',
      embedUrl: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?${params.toString()}`,
      defaultPosterUrl: `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`,
      fallbackPosterUrl: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      suggestedOrientation: isShort ? 'vertical' : 'horizontal',
      isYoutubeVertical: isShort,
    };
  }

  // 2. Vimeo (vimeo.com/123456, vimeo.com/123456/hash, player.vimeo.com/video/123456)
  const vimeoMatch = clean.match(
    /(?:vimeo\.com\/(?:video\/|manage\/videos\/|channels\/[^/]+\/|groups\/[^/]+\/videos\/|showcase\/[^/]+\/video\/)?|player\.vimeo\.com\/video\/)(\d{5,15})(?:\/([a-zA-Z0-9]+))?/i
  );
  if (vimeoMatch?.[1]) {
    const id = vimeoMatch[1];
    let hashParam = vimeoMatch[2] || '';
    try {
      const u = new URL(clean);
      if (!hashParam && u.searchParams.get('h')) hashParam = u.searchParams.get('h') || '';
    } catch {}
    const params = new URLSearchParams({
      autoplay: autoplay ? '1' : '0',
      muted: muted ? '1' : '0',
      loop: loop ? '1' : '0',
      controls: showControls ? '1' : '0',
      title: '0',
      byline: '0',
      portrait: '0',
      dnt: '1',
      playsinline: '1',
      api: '1',
    });
    if (autoplay && muted && !showControls) {
      params.set('background', '1');
    }
    if (hashParam) {
      params.set('h', hashParam);
    }

    return {
      provider: 'vimeo',
      videoId: id,
      playableType: 'iframe',
      embedUrl: `https://player.vimeo.com/video/${encodeURIComponent(id)}?${params.toString()}`,
      defaultPosterUrl: `https://vumbnail.com/${id}.jpg`,
      suggestedOrientation: 'horizontal',
    };
  }

  // 3. Google Drive (supports native custom <video> via /api/drive-media and Drive /preview fallback)
  const driveId = extractGoogleDriveFileId(clean);
  if (driveId) {
    return {
      provider: 'drive',
      videoId: driveId,
      playableType: 'html5',
      streamUrl: `/api/drive-media/${encodeURIComponent(driveId)}`,
      embedUrl: `https://drive.google.com/file/d/${encodeURIComponent(driveId)}/preview`,
      defaultPosterUrl: `https://lh3.googleusercontent.com/d/${encodeURIComponent(driveId)}=w1200`,
      fallbackPosterUrl: `https://drive.google.com/thumbnail?id=${encodeURIComponent(driveId)}&sz=w1200`,
    };
  }

  // 4. Loom / Streamable iframe helpers
  const loomMatch = clean.match(/loom\.com\/share\/([a-zA-Z0-9]+)/);
  if (loomMatch?.[1]) {
    return {
      provider: 'embed',
      videoId: loomMatch[1],
      playableType: 'iframe',
      embedUrl: `https://www.loom.com/embed/${loomMatch[1]}?autoplay=1`,
    };
  }
  const streamableMatch = clean.match(/streamable\.com\/(?:e\/)?([a-zA-Z0-9]+)/);
  if (streamableMatch?.[1]) {
    return {
      provider: 'embed',
      videoId: streamableMatch[1],
      playableType: 'iframe',
      embedUrl: `https://streamable.com/e/${streamableMatch[1]}?autoplay=1`,
    };
  }

  // 5. Direct video file / CDN / R2 upload OR unknown link
  const looksLikeDirectVideo =
    /\.(mp4|mov|webm|m4v|ogv|ogg|m3u8)(\?|#|$)/i.test(clean) ||
    clean.startsWith('/api/r2/') ||
    clean.startsWith('/uploads/') ||
    clean.includes('.r2.dev/') ||
    clean.includes('cdn.') ||
    clean.startsWith('blob:');

  if (looksLikeDirectVideo) {
    return {
      provider: 'direct',
      playableType: 'html5',
      streamUrl: clean,
    };
  }

  const looksLikeEmbedUrl = /embed|player\.|iframe\.|mediadelivery\.net/i.test(clean);
  if (looksLikeEmbedUrl) {
    return {
      provider: 'embed',
      playableType: 'iframe',
      embedUrl: clean,
    };
  }

  return {
    provider: 'direct',
    playableType: 'html5',
    streamUrl: clean,
    embedUrl: clean,
  };
}

export function formatVideoDurationSec(seconds?: number): string {
  if (!seconds || !Number.isFinite(seconds) || seconds <= 0) return '';
  const total = Math.floor(seconds);
  const hours = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hours > 0) return `${hours}:${pad(mins)}:${pad(secs)}`;
  return `${mins}:${pad(secs)}`;
}

export function hexToRgbaSafe(hex: string, opacityPercent: number): string {
  const alpha = Math.max(0, Math.min(1, opacityPercent / 100));
  const clean = (hex || '#0F172A').trim().replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) {
    return `rgba(15, 23, 42, ${alpha})`;
  }
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function resolveVideoPlayingHudConfig(collection: any): VideoPlayingHudConfig {
  const validHudStyles: VideoHudStyleId[] = ['cinema', 'minimal', 'bar', 'editorial', 'none'];
  const hudStyle = validHudStyles.includes(collection?.videoHudStyle)
    ? (collection.videoHudStyle as VideoHudStyleId)
    : DEFAULT_VIDEO_PLAYING_HUD.hudStyle;

  const parsedOpacity = Number(collection?.videoHudBarOpacity);
  const barOpacity = Number.isFinite(parsedOpacity)
    ? Math.max(0, Math.min(95, Math.round(parsedOpacity)))
    : DEFAULT_VIDEO_PLAYING_HUD.barOpacity;

  return {
    hudStyle,
    progressColor:
      typeof collection?.videoProgressColor === 'string' && collection.videoProgressColor.trim()
        ? collection.videoProgressColor.trim()
        : collection?.videoPlayerButtonColor || DEFAULT_VIDEO_PLAYING_HUD.progressColor,
    textColor:
      typeof collection?.videoHudTextColor === 'string' && collection.videoHudTextColor.trim()
        ? collection.videoHudTextColor.trim()
        : DEFAULT_VIDEO_PLAYING_HUD.textColor,
    barColor:
      typeof collection?.videoHudBarColor === 'string' && collection.videoHudBarColor.trim()
        ? collection.videoHudBarColor.trim()
        : DEFAULT_VIDEO_PLAYING_HUD.barColor,
    barOpacity,
    autoHide:
      collection?.videoHudAutoHide !== undefined
        ? Boolean(collection.videoHudAutoHide)
        : DEFAULT_VIDEO_PLAYING_HUD.autoHide,
    showProgressBar:
      collection?.videoShowProgressBar !== undefined
        ? Boolean(collection.videoShowProgressBar)
        : DEFAULT_VIDEO_PLAYING_HUD.showProgressBar,
    showTime:
      collection?.videoShowTime !== undefined
        ? Boolean(collection.videoShowTime)
        : DEFAULT_VIDEO_PLAYING_HUD.showTime,
    showVolumeControl:
      collection?.videoShowVolume !== undefined
        ? Boolean(collection.videoShowVolume)
        : DEFAULT_VIDEO_PLAYING_HUD.showVolumeControl,
    showSpeedControl:
      collection?.videoShowSpeed !== undefined
        ? Boolean(collection.videoShowSpeed)
        : DEFAULT_VIDEO_PLAYING_HUD.showSpeedControl,
    showFullscreenControl:
      collection?.videoShowFullscreen !== undefined
        ? Boolean(collection.videoShowFullscreen)
        : DEFAULT_VIDEO_PLAYING_HUD.showFullscreenControl,
    loop: Boolean(collection?.videoLoop),
    watermarkText:
      typeof collection?.videoWatermarkText === 'string' ? collection.videoWatermarkText : '',
  };
}

export interface VideoEffectivePlacement {
  slot: VideoPlacementSlot;
  afterCount: number;
  categoryId: string | null;
}

export function resolveVideoEffectivePlacement(
  item: GalleryVideoItem,
  collection: any,
  fallbackCategoryId: string | null = null
): VideoEffectivePlacement {
  const globalSlot: VideoPlacementSlot =
    (collection?.videoPlacement as VideoPlacementSlot) || 'top';
  const itemSlot =
    item?.placement && item.placement !== 'inherit' ? item.placement : globalSlot;

  const afterCount = Math.max(
    1,
    Number(
      item?.placement === 'after_n_photos' && item?.placementAfterCount !== undefined
        ? item.placementAfterCount
        : collection?.videoPlacementAfterCount ?? 6
    ) || 6
  );

  const categoryId =
    (item?.placement === 'after_category' && item?.placementCategoryId
      ? item.placementCategoryId
      : collection?.videoPlacementCategoryId) || fallbackCategoryId;

  return {
    slot: itemSlot,
    afterCount,
    categoryId,
  };
}

export interface PartitionedGalleryVideos {
  top: GalleryVideoItem[];
  afterCountGroups: { count: number; videos: GalleryVideoItem[] }[];
  afterCategoryMap: Record<string, GalleryVideoItem[]>;
  bottom: GalleryVideoItem[];
}

export function groupGalleryVideosByPlacement(
  videos: GalleryVideoItem[],
  collection: any,
  fallbackCategoryId: string | null = null
): PartitionedGalleryVideos {
  const top: GalleryVideoItem[] = [];
  const bottom: GalleryVideoItem[] = [];
  const countBuckets = new Map<number, GalleryVideoItem[]>();
  const afterCategoryMap: Record<string, GalleryVideoItem[]> = {};

  for (const vid of videos) {
    if (!vid || !vid.url) continue;
    const eff = resolveVideoEffectivePlacement(vid, collection, fallbackCategoryId);
    if (eff.slot === 'top') {
      top.push(vid);
    } else if (eff.slot === 'bottom') {
      bottom.push(vid);
    } else if (eff.slot === 'after_category') {
      if (eff.categoryId) {
        if (!afterCategoryMap[eff.categoryId]) afterCategoryMap[eff.categoryId] = [];
        afterCategoryMap[eff.categoryId].push(vid);
      } else {
        const list = countBuckets.get(eff.afterCount) || [];
        list.push(vid);
        countBuckets.set(eff.afterCount, list);
      }
    } else {
      const list = countBuckets.get(eff.afterCount) || [];
      list.push(vid);
      countBuckets.set(eff.afterCount, list);
    }
  }

  const afterCountGroups = Array.from(countBuckets.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([count, vids]) => ({ count, videos: vids }));

  return {
    top,
    afterCountGroups,
    afterCategoryMap,
    bottom,
  };
}

export async function fetchVideoLinkMetadata(rawUrl: string): Promise<{
  provider: VideoSourceProvider;
  videoId?: string;
  publicReadable?: boolean;
  title?: string;
  posterUrl?: string;
  durationLabel?: string;
  orientation?: VideoOrientation;
}> {
  const parsed = parseVideoUrl(rawUrl);
  try {
    const resp = await fetch(`/api/video-meta?url=${encodeURIComponent(rawUrl)}`);
    if (resp.ok) {
      const data = await resp.json();
      return {
        provider: (data?.provider as VideoSourceProvider) || parsed.provider,
        videoId: data?.videoId ? String(data.videoId) : parsed.videoId,
        publicReadable: typeof data?.publicReadable === 'boolean' ? data.publicReadable : undefined,
        title: data?.title ? String(data.title) : undefined,
        posterUrl: data?.thumbnailUrl ? String(data.thumbnailUrl) : parsed.defaultPosterUrl,
        durationLabel:
          typeof data?.durationSec === 'number'
            ? formatVideoDurationSec(data.durationSec)
            : undefined,
        orientation:
          data?.orientation === 'vertical' || data?.orientation === 'horizontal'
            ? data.orientation
            : parsed.suggestedOrientation,
      };
    }
  } catch {}
  return {
    provider: parsed.provider,
    videoId: parsed.videoId,
    posterUrl: parsed.defaultPosterUrl,
    orientation: parsed.suggestedOrientation,
  };
}

export function isColorLightHex(hex?: string): boolean {
  const clean = String(hex || DEFAULT_VIDEO_BUTTON_COLOR).replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  if (full.length !== 6) return true;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  if ([r, g, b].some((n) => Number.isNaN(n))) return true;
  const luma = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luma > 0.62;
}

export function getVideoButtonInk(buttonColor?: string): string {
  return isColorLightHex(buttonColor) ? '#18181B' : '#FFFFFF';
}

export function extractYoutubeVideoId(rawUrl?: string | null): string | null {
  const clean = sanitizeVideoSourceUrl(rawUrl);
  if (!clean) return null;
  const m = clean.match(
    /studio\.youtube\.com\/video\/([a-zA-Z0-9_-]{6,20})|(?:youtube(?:-nocookie)?\.com\/(?:(?:v|e(?:mbed)?|shorts|live)\/|.*[?&]v=)|youtu\.be\/)([a-zA-Z0-9_-]{6,20})/i
  );
  return m?.[1] || m?.[2] || null;
}

export function extractVimeoVideoId(rawUrl?: string | null): string | null {
  const clean = sanitizeVideoSourceUrl(rawUrl);
  if (!clean) return null;
  const m = clean.match(
    /(?:vimeo\.com\/(?:video\/|manage\/videos\/|channels\/[^/]+\/|groups\/[^/]+\/videos\/|showcase\/[^/]+\/video\/)?|player\.vimeo\.com\/video\/)(\d{5,15})/i
  );
  return m?.[1] || null;
}

export function getVideoThumbnailCandidates(rawUrl?: string | null, customPosterUrl?: string | null): string[] {
  const out: string[] = [];
  const pushUnique = (u?: string | null) => {
    const clean = String(u || '').trim();
    if (clean && !out.includes(clean)) out.push(clean);
  };
  pushUnique(customPosterUrl);
  const ytId = extractYoutubeVideoId(rawUrl);
  if (ytId) {
    pushUnique(`https://i.ytimg.com/vi/${ytId}/maxresdefault.jpg`);
    pushUnique(`https://i.ytimg.com/vi/${ytId}/sddefault.jpg`);
    pushUnique(`https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`);
    pushUnique(`https://i.ytimg.com/vi/${ytId}/mqdefault.jpg`);
    return out;
  }
  const vimeoId = extractVimeoVideoId(rawUrl);
  if (vimeoId) {
    pushUnique(`https://vumbnail.com/${vimeoId}.jpg`);
    return out;
  }
  const driveId = extractGoogleDriveFileId(String(rawUrl || ''));
  if (driveId) {
    pushUnique(`https://lh3.googleusercontent.com/d/${encodeURIComponent(driveId)}=w1200`);
    pushUnique(`https://drive.google.com/thumbnail?id=${encodeURIComponent(driveId)}&sz=w1200`);
    return out;
  }
  const parsed = parseVideoUrl(rawUrl);
  pushUnique(parsed.defaultPosterUrl);
  pushUnique(parsed.fallbackPosterUrl);
  if (out.length === 0 && rawUrl) {
    pushUnique(`/api/video-poster?url=${encodeURIComponent(sanitizeVideoSourceUrl(rawUrl))}`);
  }
  return out;
}

export function buildVideoDownloadEndpoint(rawUrl?: string | null, title?: string | null): string {
  const clean = sanitizeVideoSourceUrl(rawUrl);
  if (!clean) return '';
  const qs = new URLSearchParams({ url: clean });
  if (title && title.trim()) qs.set('title', title.trim());
  return `/api/video-download?${qs.toString()}`;
}

/** Returns true when the video item points to YouTube (including studio.youtube.com/video/<id>/edit). */
export function isYoutubeVideoItem(
  item?: Pick<GalleryVideoItem, 'url' | 'provider'> | null
): boolean {
  if (!item) return false;
  if (item.provider === 'youtube') return true;
  if (!item.url) return false;
  return parseVideoUrl(item.url).provider === 'youtube';
}

/**
 * Resolves the effective download URL for a gallery video item.
 * - If a custom downloadUrl (Google Drive / Vimeo / direct MP4) is configured, it is always preferred.
 * - Otherwise, YouTube items are marked as blockedYoutube=true so clients never hit a broken download.
 */
export function resolveVideoDownloadTarget(
  item?: Pick<GalleryVideoItem, 'url' | 'provider' | 'downloadUrl'> | null
): { url: string | null; isCustomDownloadLink: boolean; blockedYoutube: boolean } {
  if (!item) {
    return { url: null, isCustomDownloadLink: false, blockedYoutube: false };
  }
  const customRaw = String(item.downloadUrl || '').trim();
  if (customRaw) {
    const cleanCustom = sanitizeVideoSourceUrl(customRaw);
    if (cleanCustom) {
      const customIsYt = parseVideoUrl(cleanCustom).provider === 'youtube';
      if (!customIsYt) {
        return { url: cleanCustom, isCustomDownloadLink: true, blockedYoutube: false };
      }
    }
  }
  if (isYoutubeVideoItem(item)) {
    return { url: null, isCustomDownloadLink: false, blockedYoutube: true };
  }
  const cleanMain = sanitizeVideoSourceUrl(item.url);
  return {
    url: cleanMain || null,
    isCustomDownloadLink: false,
    blockedYoutube: false,
  };
}

export async function triggerMaxQualityVideoDownload(
  rawUrl?: string | null,
  title?: string | null
): Promise<{ ok: boolean; error?: string; fallbackUrl?: string; qualityLabel?: string }> {
  const endpoint = buildVideoDownloadEndpoint(rawUrl, title);
  if (!endpoint) {
    return { ok: false, error: 'URL de vídeo inválida.' };
  }
  try {
    const resp = await fetch(endpoint, { method: 'GET' });
    const ct = (resp.headers.get('content-type') || '').toLowerCase();
    if (!resp.ok || ct.includes('application/json')) {
      const payload = await resp.json().catch(() => ({} as any));
      return {
        ok: false,
        error:
          payload?.error ||
          'Não foi possível baixar este vídeo automaticamente no momento.',
        fallbackUrl: payload?.fallbackUrl || sanitizeVideoSourceUrl(rawUrl),
      };
    }

    const qualityLabel = resp.headers.get('x-video-quality') || undefined;
    const disp = resp.headers.get('content-disposition') || '';
    const utf8M = disp.match(/filename\*=UTF-8''([^;\r\n]+)/i);
    const basicM = disp.match(/filename="?([^";\r\n]+)"?/i);
    let filename = utf8M?.[1] ? decodeURIComponent(utf8M[1]) : basicM?.[1] || '';
    if (!filename) {
      const safeBase = String(title || 'video')
        .replace(/[\\/:*?"<>|]+/g, ' ')
        .trim()
        .slice(0, 80);
      filename = `${safeBase || 'video'}.mp4`;
    }

    const blob = await resp.blob();
    if (!blob || blob.size === 0) {
      return { ok: false, error: 'O arquivo de vídeo retornou vazio.' };
    }
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(blobUrl), 4000);
    return { ok: true, qualityLabel };
  } catch (err: any) {
    return {
      ok: false,
      error: err?.message || 'Erro de conexão ao preparar o download do vídeo.',
      fallbackUrl: sanitizeVideoSourceUrl(rawUrl),
    };
  }
}

