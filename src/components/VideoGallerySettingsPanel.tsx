import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  Download,
  ExternalLink,
  Film,
  ImagePlus,
  Link2,
  Loader2,
  Lock,
  MapPin,
  Monitor,
  PlayCircle,
  Plus,
  Share2,
  Sliders,
  Smartphone,
  Sparkles,
  Trash2,
  Type,
  Unlock,
  Upload,
  Video,
} from 'lucide-react';
import { EditorAccordionSection } from './EditorAccordionSection';
import {
  DEFAULT_VIDEO_BUTTON_COLOR,
  GalleryVideoItem,
  PerVideoPlacementSlot,
  VIDEO_HUD_STYLE_OPTIONS,
  VIDEO_LAYOUT_OPTIONS,
  VIDEO_PLAYER_STYLE_OPTIONS,
  VideoGalleryMode,
  VideoHudStyleId,
  VideoLayoutStyleId,
  VideoOrientation,
  VideoPlacementSlot,
  VideoPlayerStyleId,
  extractGoogleDriveFileId,
  fetchVideoLinkMetadata,
  formatVideoDurationSec,
  getVideoThumbnailCandidates,
  isYoutubeVideoItem,
  parseVideoUrl,
  resolveVideoDownloadTarget,
  resolveVideoEffectivePlacement,
  resolveVideoPlayingHudConfig,
  sanitizeVideoSourceUrl,
  triggerMaxQualityVideoDownload,
} from '../lib/videoGallery';
import {
  extractVideoThumbnail,
  formatVideoDuration,
  getMediaDuration,
  getMediaThumbnailUrl,
  isVideoUrl,
  uploadFileWithProgress,
} from '../utils/videoUtils';
import {
  buildDriveImageUrl,
  ensureDriveAccessToken,
  ensureDrivePublicRead,
  ensureDriveVideoUploadFolder,
  isDriveConnected,
  uploadFileToDriveFolder,
} from '../lib/googleDrive';
import { VideoPlayerButtonGlyph } from './VideoGallerySection';
import { WhiteLabelHudBar } from './WhiteLabelVideoStage';

export interface VideoGallerySettingsPanelProps {
  collection: any;
  onUpdateCollection: (id: any, updates: Record<string, any>) => void;
}

const BUTTON_COLOR_SWATCHES = [
  { hex: '#D4D4D8', label: 'Cinza Claro' },
  { hex: '#FFFFFF', label: 'Branco Puro' },
  { hex: '#E4E4E7', label: 'Gelo' },
  { hex: '#A1A1AA', label: 'Grafite Suave' },
  { hex: '#18181B', label: 'Preto Fosco' },
  { hex: '#D05634', label: 'Terracota' },
];

function LayoutMiniSchematic({ id, active }: { id: VideoLayoutStyleId; active: boolean }) {
  const blockCls = active ? 'bg-[#D05634]/35 border-[#D05634]/50' : 'bg-gray-200 border-gray-300';
  const accentCls = active ? 'bg-[#D05634]' : 'bg-gray-400';

  switch (id) {
    case 'editorial-split':
      return (
        <div className="w-full h-8 flex items-center gap-1.5 px-1">
          <div className="flex-1 space-y-1">
            <div className={`h-1.5 w-3/4 rounded-full ${accentCls}`} />
            <div className="h-1 w-full rounded-full bg-gray-200" />
          </div>
          <div className={`w-1/2 h-6 rounded border ${blockCls}`} />
        </div>
      );
    case 'grid-minimal':
      return (
        <div className="w-full h-8 grid grid-cols-3 gap-1 px-0.5 py-1">
          <div className={`rounded border ${blockCls}`} />
          <div className={`rounded border ${blockCls}`} />
          <div className={`rounded border ${blockCls}`} />
        </div>
      );
    case 'cinema-hero':
      return (
        <div className="w-full h-8 flex flex-col gap-1 px-0.5">
          <div className={`flex-1 rounded border ${blockCls}`} />
          <div className="h-2 grid grid-cols-3 gap-1">
            <div className="rounded-sm bg-gray-200" />
            <div className="rounded-sm bg-gray-200" />
            <div className="rounded-sm bg-gray-200" />
          </div>
        </div>
      );
    case 'coverflow-glass':
      return (
        <div className="w-full h-8 flex items-center justify-center relative">
          <div className="w-5 h-5 rounded-sm bg-gray-200 -mr-1.5 opacity-70" />
          <div className={`w-6 h-7 rounded border z-10 ${blockCls}`} />
          <div className="w-5 h-5 rounded-sm bg-gray-200 -ml-1.5 opacity-70" />
        </div>
      );
    case 'coverflow-strip':
      return (
        <div className="w-full h-8 flex flex-col justify-between py-0.5 px-1">
          <div className="flex justify-between items-center">
            <div className="h-1 w-4 rounded bg-gray-300" />
            <div className={`h-1 w-3 rounded ${accentCls}`} />
          </div>
          <div className="flex items-center justify-center gap-0.5">
            <div className="w-3 h-4 rounded-sm bg-gray-200" />
            <div className={`w-6 h-5 rounded border ${blockCls}`} />
            <div className="w-3 h-4 rounded-sm bg-gray-200" />
          </div>
        </div>
      );
    case 'carousel-vertical':
      return (
        <div className="w-full h-8 flex items-center justify-center gap-1">
          <div className="w-2.5 h-5 rounded-sm bg-gray-200 opacity-60" />
          <div className={`w-4 h-7 rounded border ${blockCls}`} />
          <div className="w-2.5 h-5 rounded-sm bg-gray-200 opacity-60" />
        </div>
      );
    case 'filmstrip-horizontal':
      return (
        <div className="w-full h-8 flex items-center gap-1 overflow-hidden px-0.5">
          <div className={`w-7 h-5 shrink-0 rounded border ${blockCls}`} />
          <div className={`w-7 h-5 shrink-0 rounded border ${blockCls}`} />
          <div className="w-4 h-5 shrink-0 rounded bg-gray-200" />
        </div>
      );
    case 'masonry-editorial':
      return (
        <div className="w-full h-8 grid grid-cols-12 gap-1 px-0.5 py-0.5">
          <div className={`col-span-7 rounded border ${blockCls}`} />
          <div className="col-span-5 flex flex-col gap-1">
            <div className="flex-1 rounded-sm bg-gray-200" />
            <div className="flex-1 rounded-sm bg-gray-200" />
          </div>
        </div>
      );
    case 'showcase-chapters':
      return (
        <div className="w-full h-8 grid grid-cols-12 gap-1.5 px-0.5 py-0.5">
          <div className={`col-span-8 rounded border ${blockCls}`} />
          <div className="col-span-4 flex flex-col justify-center gap-1">
            <div className={`h-1 rounded ${accentCls}`} />
            <div className="h-1 rounded bg-gray-200" />
            <div className="h-1 rounded bg-gray-200" />
          </div>
        </div>
      );
    case 'theater-playlist':
      return (
        <div className="w-full h-8 grid grid-cols-12 gap-1 p-0.5 rounded bg-zinc-900/90">
          <div className="col-span-8 rounded-sm border border-white/25 bg-white/15" />
          <div className="col-span-4 flex flex-col gap-0.5">
            <div className={`flex-1 rounded-sm ${accentCls}`} />
            <div className="flex-1 rounded-sm bg-white/20" />
            <div className="flex-1 rounded-sm bg-white/15" />
          </div>
        </div>
      );
    case 'bento-gallery':
      return (
        <div className="w-full h-8 grid grid-cols-4 grid-rows-2 gap-0.5 px-0.5 py-0.5">
          <div className={`col-span-2 row-span-2 rounded-sm border ${blockCls}`} />
          <div className="rounded-sm bg-gray-200" />
          <div className="rounded-sm bg-gray-200" />
          <div className="col-span-2 rounded-sm bg-gray-200" />
        </div>
      );
    case 'polaroid-scatter':
      return (
        <div className="w-full h-8 grid grid-cols-3 gap-1 px-0.5 py-0.5">
          <div className="rounded-sm bg-white border border-gray-300 p-0.5 pb-1.5 -rotate-2">
            <div className={`w-full h-full rounded-[1px] ${blockCls}`} />
          </div>
          <div className="rounded-sm bg-white border border-gray-300 p-0.5 pb-1.5">
            <div className={`w-full h-full rounded-[1px] ${blockCls}`} />
          </div>
          <div className="rounded-sm bg-white border border-gray-300 p-0.5 pb-1.5 rotate-2">
            <div className={`w-full h-full rounded-[1px] ${blockCls}`} />
          </div>
        </div>
      );
    case 'timeline-reel':
      return (
        <div className="w-full h-8 relative flex flex-col justify-between py-0.5 px-1">
          <div className="absolute left-1/2 top-0.5 bottom-0.5 w-px bg-gray-300" />
          <div className="flex items-center justify-between gap-2">
            <div className={`w-5/12 h-2.5 rounded-sm border ${blockCls}`} />
            <div className={`w-1.5 h-1.5 rounded-full ${accentCls}`} />
            <div className="w-5/12 h-1 rounded bg-gray-200" />
          </div>
          <div className="flex items-center justify-between gap-2">
            <div className="w-5/12 h-1 rounded bg-gray-200" />
            <div className={`w-1.5 h-1.5 rounded-full ${accentCls}`} />
            <div className={`w-5/12 h-2.5 rounded-sm border ${blockCls}`} />
          </div>
        </div>
      );
    case 'duo-editorial':
      return (
        <div className="w-full h-8 grid grid-cols-2 gap-1.5 px-0.5 py-0.5">
          <div className="flex flex-col gap-0.5">
            <div className={`flex-1 rounded-sm border ${blockCls}`} />
            <div className={`h-1 w-2/3 rounded ${accentCls}`} />
          </div>
          <div className="flex flex-col gap-0.5">
            <div className={`flex-1 rounded-sm border ${blockCls}`} />
            <div className="h-1 w-2/3 rounded bg-gray-200" />
          </div>
        </div>
      );
    case 'lookbook-stack':
    default:
      return (
        <div className="w-full h-8 flex flex-col items-center justify-center gap-1 px-2">
          <div className={`w-full h-3.5 rounded-sm border ${blockCls}`} />
          <div className="w-full h-2.5 rounded-sm bg-gray-200" />
        </div>
      );
  }
}

export function VideoGallerySettingsPanel({
  collection,
  onUpdateCollection,
}: VideoGallerySettingsPanelProps) {
  const videos: GalleryVideoItem[] = Array.isArray(collection?.galleryVideos)
    ? collection.galleryVideos
    : [];
  const mode: VideoGalleryMode =
    collection?.videoGalleryMode === 'videos_only' ? 'videos_only' : 'integrated';
  const layoutStyle: VideoLayoutStyleId =
    (collection?.videoLayoutStyle as VideoLayoutStyleId) || 'editorial-split';
  const playerStyle: VideoPlayerStyleId =
    (collection?.videoPlayerStyle as VideoPlayerStyleId) || 'frosted-circle';
  const buttonColor: string =
    collection?.videoPlayerButtonColor || DEFAULT_VIDEO_BUTTON_COLOR;
  const orientation: VideoOrientation =
    collection?.videoOrientation === 'vertical' ? 'vertical' : 'horizontal';
  const placement: VideoPlacementSlot =
    (collection?.videoPlacement as VideoPlacementSlot) || 'top';

  const categories = Array.isArray(collection?.galleryCategories)
    ? collection.galleryCategories
    : Array.isArray(collection?.categories)
      ? collection.categories
      : [];

  const [addTab, setAddTab] = useState<'link' | 'upload'>('link');
  const [linkUrl, setLinkUrl] = useState('');
  const [linkTitle, setLinkTitle] = useState('');
  const [linkSubtitle, setLinkSubtitle] = useState('');
  const [linkDownloadUrl, setLinkDownloadUrl] = useState('');
  const [inlineDownloadDrafts, setInlineDownloadDrafts] = useState<Record<string, string>>({});
  const [savingDownloadForId, setSavingDownloadForId] = useState<string | null>(null);
  const [resolvingLink, setResolvingLink] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [uploadPct, setUploadPct] = useState(0);
  const [addError, setAddError] = useState<string | null>(null);
  const [addNotice, setAddNotice] = useState<string | null>(null);
  const [unlockingVideoId, setUnlockingVideoId] = useState<string | null>(null);
  const [expandedVideoId, setExpandedVideoId] = useState<string | null>(null);
  const [uploadingPosterForId, setUploadingPosterForId] = useState<string | null>(null);
  const [downloadingVideoId, setDownloadingVideoId] = useState<string | null>(null);
  const [videoActionNotice, setVideoActionNotice] = useState<{ text: string; url?: string } | null>(null);
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({});
  const toggleSection = (key: string) =>
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));

  const isLinkUrlYoutube = useMemo(() => {
    const trimmed = linkUrl.trim();
    if (!trimmed) return false;
    return parseVideoUrl(trimmed).provider === 'youtube';
  }, [linkUrl]);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const posterInputRef = useRef<HTMLInputElement | null>(null);
  const posterTargetIdRef = useRef<string | null>(null);

  // Videos already uploaded into the Fotos/Mídia list that could be imported with 1 click
  const existingMediaVideos = useMemo(() => {
    const mediaArr = Array.isArray(collection?.media) ? collection.media : [];
    const meta = Array.isArray(collection?.mediaMetadata) ? collection.mediaMetadata : [];
    const alreadyAdded = new Set(videos.map((v) => v.url));
    return mediaArr
      .filter((u: string) => isVideoUrl(u, meta) && !alreadyAdded.has(u))
      .map((u: string, i: number) => ({
        url: u,
        posterUrl: getMediaThumbnailUrl(u, collection) || undefined,
        durationLabel: formatVideoDuration(getMediaDuration(u, collection)) || undefined,
        title: `Vídeo ${i + 1}`,
      }));
  }, [collection, videos]);

  const updateVideos = (nextVideos: GalleryVideoItem[]) => {
    onUpdateCollection(collection.id, { galleryVideos: nextVideos });
  };

  const handleUnlockDriveVideo = async (videoId: string, rawUrl: string) => {
    const driveId = extractGoogleDriveFileId(rawUrl);
    if (!driveId) return;
    setAddError(null);
    setAddNotice(null);
    setUnlockingVideoId(videoId);
    try {
      await ensureDriveAccessToken();
      const granted = await ensureDrivePublicRead(driveId);
      const recheck = await fetchVideoLinkMetadata(rawUrl);
      const isNowPublic = recheck.publicReadable === true || granted;
      updateVideos(
        videos.map((v) =>
          v.id === videoId
            ? {
                ...v,
                publicReadable: isNowPublic,
                title: v.title || recheck.title || v.title,
                posterUrl: v.posterUrl || recheck.posterUrl,
              }
            : v
        )
      );
      if (isNowPublic) {
        setAddNotice('Acesso público liberado no Google Drive com sucesso!');
      } else {
        setAddError(
          'Sua conta conectada não tem permissão para alterar o compartilhamento deste arquivo no Google Drive. Abra o Drive e marque como "Qualquer pessoa com o link".'
        );
      }
    } catch (err: any) {
      setAddError(
        err?.message === 'DRIVE_AUTH_CANCELLED'
          ? 'Conexão com o Google Drive cancelada.'
          : err?.message || 'Não foi possível liberar o acesso público deste vídeo no Drive.'
      );
    } finally {
      setUnlockingVideoId(null);
    }
  };

  const handleAddLinkVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = linkUrl.trim();
    if (!clean) return;
    setAddError(null);
    setAddNotice(null);
    setResolvingLink(true);
    try {
      const parsed = parseVideoUrl(clean);
      const rawDownload = linkDownloadUrl.trim();
      let cleanDownloadUrl = '';
      if (rawDownload) {
        const sanitizedDl = sanitizeVideoSourceUrl(rawDownload);
        if (!sanitizedDl) {
          setAddError('Link para download inválido. Informe uma URL completa (https://...).');
          return;
        }
        if (parseVideoUrl(sanitizedDl).provider === 'youtube') {
          setAddError(
            'O link para download não pode ser do YouTube. Use Google Drive, Vimeo ou um link MP4 direto.'
          );
          return;
        }
        cleanDownloadUrl = sanitizedDl;
        const dlDriveId = extractGoogleDriveFileId(cleanDownloadUrl);
        if (dlDriveId && isDriveConnected()) {
          try {
            await ensureDriveAccessToken();
            await ensureDrivePublicRead(dlDriveId);
          } catch {}
        }
      }

      const meta = await fetchVideoLinkMetadata(clean);
      let isPublicReadable = meta.publicReadable;

      // If it is a restricted Google Drive link and Drive is already connected, try unlocking automatically
      const driveId = extractGoogleDriveFileId(clean);
      if (parsed.provider === 'drive' && driveId && isPublicReadable === false && isDriveConnected()) {
        try {
          await ensureDriveAccessToken();
          const granted = await ensureDrivePublicRead(driveId);
          if (granted) {
            const recheck = await fetchVideoLinkMetadata(clean);
            isPublicReadable = recheck.publicReadable ?? true;
            if (isPublicReadable) {
              setAddNotice('Vídeo do Drive identificado e acesso público liberado automaticamente!');
            }
          }
        } catch {}
      }

      const isYt = parsed.provider === 'youtube';
      const newVideo: GalleryVideoItem = {
        id: `vid_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        title: linkTitle.trim() || meta.title || `Filme ${videos.length + 1}`,
        subtitle: linkSubtitle.trim() || undefined,
        url: clean,
        provider: meta.provider || parsed.provider,
        posterUrl: meta.posterUrl || parsed.defaultPosterUrl,
        durationLabel: meta.durationLabel,
        orientation: meta.orientation || 'auto',
        ...(parsed.provider === 'drive' ? { publicReadable: isPublicReadable !== false } : {}),
        ...(cleanDownloadUrl ? { downloadUrl: cleanDownloadUrl } : {}),
      };
      updateVideos([...videos, newVideo]);
      if (parsed.provider === 'drive' && isPublicReadable === false) {
        setAddError(
          'Este link do Google Drive parece restrito ("Privado"). Clique em "Liberar acesso público no Drive" no cartão do vídeo abaixo para liberar para qualquer pessoa.'
        );
      } else if (isYt && !cleanDownloadUrl) {
        setAddNotice(
          'Vídeo do YouTube adicionado! O download ficará desativado até você informar um link do Google Drive ou de outro local.'
        );
      } else if (isYt && cleanDownloadUrl) {
        setAddNotice('Vídeo do YouTube adicionado com link externo para download liberado!');
      }
      setLinkUrl('');
      setLinkTitle('');
      setLinkSubtitle('');
      setLinkDownloadUrl('');
    } catch (err: any) {
      setAddError(err?.message || 'Não foi possível adicionar este link.');
    } finally {
      setResolvingLink(false);
    }
  };

  const handleSaveInlineDownloadUrl = async (videoId: string) => {
    const raw = (inlineDownloadDrafts[videoId] || '').trim();
    if (!raw) return;
    setAddError(null);
    setAddNotice(null);
    const cleanDl = sanitizeVideoSourceUrl(raw);
    if (!cleanDl) {
      setVideoActionNotice({ text: 'Link inválido. Cole uma URL completa (https://...).' });
      return;
    }
    if (parseVideoUrl(cleanDl).provider === 'youtube') {
      setVideoActionNotice({
        text: 'O YouTube não permite download. Use um link do Google Drive, Vimeo ou MP4 direto.',
      });
      return;
    }
    setSavingDownloadForId(videoId);
    try {
      const dlDriveId = extractGoogleDriveFileId(cleanDl);
      if (dlDriveId && isDriveConnected()) {
        try {
          await ensureDriveAccessToken();
          await ensureDrivePublicRead(dlDriveId);
        } catch {}
      }
      updateVideos(
        videos.map((v) => (v.id === videoId ? { ...v, downloadUrl: cleanDl } : v))
      );
      setInlineDownloadDrafts((prev) => {
        const next = { ...prev };
        delete next[videoId];
        return next;
      });
      setVideoActionNotice({ text: 'Link para download salvo e liberado para os clientes!' });
      window.setTimeout(() => setVideoActionNotice(null), 3500);
    } finally {
      setSavingDownloadForId(null);
    }
  };

  const handleUploadVideoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAddError(null);
    setAddNotice(null);
    setUploadingVideo(true);
    setUploadPct(2);
    try {
      // Upload exclusively to Google Drive (never Cloudflare R2)
      await ensureDriveAccessToken();
      let targetFolderId = String(collection?.driveFolderId || '').trim();
      if (!targetFolderId) {
        const folderTitle = collection?.title
          ? `Frame+ Vídeos - ${String(collection.title).trim().slice(0, 48)}`
          : 'Frame+ Vídeos';
        targetFolderId = await ensureDriveVideoUploadFolder(folderTitle);
      } else {
        await ensureDrivePublicRead(targetFolderId);
      }

      const driveItem = await uploadFileToDriveFolder(file, targetFolderId, (pct) => setUploadPct(pct));
      if (!driveItem?.fileId) {
        throw new Error('Falha ao enviar o vídeo para o Google Drive.');
      }

      let posterUrl: string | undefined = driveItem.posterUrl || buildDriveImageUrl(driveItem.fileId, 1200);
      let durationLabel: string | undefined = driveItem.durationSec
        ? formatVideoDurationSec(driveItem.durationSec)
        : undefined;
      let detectedOrientation: 'auto' | VideoOrientation =
        driveItem.width && driveItem.height
          ? driveItem.height > driveItem.width
            ? 'vertical'
            : 'horizontal'
          : 'auto';

      // Extract local frame + duration and upload miniature only to Google Drive (never Cloudflare)
      try {
        const info = await extractVideoThumbnail(file);
        if (!durationLabel && info.duration > 0) durationLabel = formatVideoDurationSec(info.duration);
        if (info.width > 0 && info.height > 0) {
          detectedOrientation = info.height > info.width ? 'vertical' : 'horizontal';
        }
        if (info.thumbnailFile) {
          const thumbItem = await uploadFileToDriveFolder(info.thumbnailFile, targetFolderId);
          if (thumbItem?.fileId) {
            posterUrl = buildDriveImageUrl(thumbItem.fileId, 1200);
          }
        }
      } catch {}

      const cleanBaseTitle = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim();
      const newVideo: GalleryVideoItem = {
        id: `vid_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        title: cleanBaseTitle || `Filme ${videos.length + 1}`,
        url: `https://drive.google.com/file/d/${encodeURIComponent(driveItem.fileId)}/view`,
        provider: 'drive',
        posterUrl,
        durationLabel,
        orientation: detectedOrientation,
        publicReadable: true,
      };
      updateVideos([...videos, newVideo]);
      setAddNotice('Vídeo enviado para o Google Drive com acesso público liberado!');
    } catch (err: any) {
      if (err?.message !== 'UPLOAD_CANCELLED') {
        setAddError(
          err?.message === 'DRIVE_AUTH_CANCELLED'
            ? 'Conecte sua conta do Google Drive para enviar vídeos.'
            : err?.message || 'Erro ao enviar vídeo para o Google Drive.'
        );
      }
    } finally {
      setUploadingVideo(false);
      setUploadPct(0);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleUploadCustomPoster = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const targetId = posterTargetIdRef.current;
    if (!file || !targetId) return;
    setUploadingPosterForId(targetId);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await uploadFileWithProgress('/api/upload', fd);
      if (res?.url) {
        if (targetId === '__gallery_cover__') {
          onUpdateCollection(collection.id, { image: res.url, videoCoverUrl: res.url });
          setVideoActionNotice({ text: 'Capa de preview e WhatsApp atualizada!' });
        } else {
          updateVideos(videos.map((v) => (v.id === targetId ? { ...v, posterUrl: res.url } : v)));
        }
      }
    } catch {
    } finally {
      setUploadingPosterForId(null);
      posterTargetIdRef.current = null;
      if (posterInputRef.current) posterInputRef.current.value = '';
    }
  };

  const handleSetVideoAsGalleryCover = (vid: GalleryVideoItem) => {
    const thumb = getVideoThumbnailCandidates(vid.url, vid.posterUrl)[0];
    if (!thumb) {
      setVideoActionNotice({ text: 'Envie uma imagem de capa para este vídeo primeiro.' });
      return;
    }
    onUpdateCollection(collection.id, { image: thumb, videoCoverUrl: thumb });
    setVideoActionNotice({ text: 'Capa da galeria e miniatura do WhatsApp atualizadas!' });
    window.setTimeout(() => setVideoActionNotice(null), 3500);
  };

  const handleDownloadVideoItem = async (vid: GalleryVideoItem) => {
    if (!vid.url || downloadingVideoId) return;
    const target = resolveVideoDownloadTarget(vid);
    if (target.blockedYoutube || !target.url) {
      setExpandedVideoId(vid.id);
      setVideoActionNotice({
        text: 'O YouTube não permite download direto. Adicione um link do Google Drive ou de outro local no vídeo para liberar o download.',
      });
      return;
    }
    setDownloadingVideoId(vid.id);
    setVideoActionNotice({ text: 'Preparando download em qualidade máxima...' });
    const res = await triggerMaxQualityVideoDownload(target.url, vid.title);
    setDownloadingVideoId(null);
    if (res.ok) {
      setVideoActionNotice({
        text: res.qualityLabel
          ? `Download iniciado (${res.qualityLabel})`
          : 'Download iniciado em qualidade máxima!',
      });
      window.setTimeout(() => setVideoActionNotice(null), 3800);
    } else {
      setVideoActionNotice({
        text: res.error || 'Não foi possível baixar este vídeo automaticamente.',
        url: res.fallbackUrl,
      });
    }
  };

  const allowVideoDownload =
    collection?.videoAllowDownload !== undefined
      ? Boolean(collection.videoAllowDownload)
      : collection?.allowDownload !== false;

  const activePreviewCoverUrl =
    String(collection?.image || '').trim() ||
    String(collection?.videoCoverUrl || '').trim() ||
    (videos[0] ? getVideoThumbnailCandidates(videos[0].url, videos[0].posterUrl)[0] || '' : '');

  const moveVideo = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= videos.length) return;
    const copy = [...videos];
    const [removed] = copy.splice(idx, 1);
    copy.splice(target, 0, removed);
    updateVideos(copy);
  };

  const movePlacementStep = (direction: 'up' | 'down') => {
    const order: VideoPlacementSlot[] = ['top', 'after_n_photos', 'bottom'];
    const cur = placement === 'after_category' ? 'after_n_photos' : placement;
    const idx = order.indexOf(cur);
    const nextIdx = direction === 'up' ? Math.max(0, idx - 1) : Math.min(order.length - 1, idx + 1);
    onUpdateCollection(collection.id, { videoPlacement: order[nextIdx] });
  };

  const hudConfig = useMemo(() => resolveVideoPlayingHudConfig(collection), [collection]);

  const formatPlacementLabel = (vid: GalleryVideoItem) => {
    const eff = resolveVideoEffectivePlacement(vid, collection, categories[0]?.id || null);
    const isCustom = Boolean(vid.placement && vid.placement !== 'inherit');
    const prefix = isCustom ? '' : 'Padrão: ';
    if (eff.slot === 'top') return `${prefix}Topo`;
    if (eff.slot === 'bottom') return `${prefix}Final`;
    if (eff.slot === 'after_category') {
      const catName =
        categories.find((c: any) => c.id === eff.categoryId)?.name || 'Categoria';
      return `${prefix}Após ${catName}`;
    }
    return `${prefix}Após ${eff.afterCount} fotos`;
  };

  const handleAutoDistributeVideos = () => {
    if (videos.length === 0) return;
    const photoCount = Array.isArray(collection?.media) ? collection.media.length : 24;
    const distributed = videos.map((v, idx) => {
      if (videos.length === 1) {
        return { ...v, placement: 'top' as PerVideoPlacementSlot };
      }
      if (idx === 0) {
        return { ...v, placement: 'top' as PerVideoPlacementSlot };
      }
      if (idx === videos.length - 1) {
        return { ...v, placement: 'bottom' as PerVideoPlacementSlot };
      }
      const step = Math.max(4, Math.round((photoCount * idx) / videos.length));
      return {
        ...v,
        placement: 'after_n_photos' as PerVideoPlacementSlot,
        placementAfterCount: step,
      };
    });
    updateVideos(distributed);
  };

  const activeLayoutLabel =
    VIDEO_LAYOUT_OPTIONS.find((o) => o.id === layoutStyle)?.label || 'Editorial Split';
  const activePlayerLabel =
    VIDEO_PLAYER_STYLE_OPTIONS.find((o) => o.id === playerStyle)?.label || 'Círculo Fosco';
  const activeHudLabel =
    VIDEO_HUD_STYLE_OPTIONS.find((o) => o.id === hudConfig.hudStyle)?.label || 'Cinema Flutuante';
  const placementSummaryLabel =
    placement === 'top'
      ? 'Topo'
      : placement === 'bottom'
        ? 'Final'
        : placement === 'after_category'
          ? 'Após categoria'
          : 'Meio';

  return (
    <div className="space-y-3">
      {/* Hidden inputs */}
      <input
        ref={fileInputRef}
        type="file"
        accept="video/*,.mp4,.mov,.webm,.m4v"
        className="hidden"
        onChange={handleUploadVideoFile}
      />
      <input
        ref={posterInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleUploadCustomPoster}
      />

      {/* Header */}
      <div className="pb-2 border-b border-gray-100 dark:border-zinc-800">
        <h3 className="text-base font-bold text-gray-900 dark:text-white mb-0.5 flex items-center gap-2">
          <Video className="w-4 h-4 text-[#D05634]" />
          Galeria de Vídeos
        </h3>
        <p className="text-xs text-gray-500">
          Adicione vídeos do YouTube, Vimeo, Drive ou MP4 e personalize o player.
        </p>
      </div>

      <div>
        {/* 1. Modo e Posição */}
        <EditorAccordionSection
          title="Modo e Posição"
          icon={<MapPin className="w-4 h-4" />}
          summary={
            mode === 'videos_only'
              ? 'Apenas Vídeos'
              : `Fotos + Vídeos · ${placementSummaryLabel}`
          }
          isOpen={Boolean(openSections['mode'])}
          onToggle={() => toggleSection('mode')}
        >
          <div className="space-y-4">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-zinc-400 mb-2">
                Modo de Exibição
              </label>
              <div className="grid grid-cols-2 gap-3 border-b border-gray-100 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => onUpdateCollection(collection.id, { videoGalleryMode: 'integrated' })}
                  className={`pb-2.5 pt-1 border-b-2 text-left transition-colors cursor-pointer ${
                    mode === 'integrated'
                      ? 'border-[#D05634] text-[#D05634]'
                      : 'border-transparent text-gray-600 dark:text-zinc-400 hover:text-gray-900'
                  }`}
                >
                  <p className="text-xs font-bold leading-tight">Fotos + Vídeos</p>
                  <p className="text-[10px] opacity-75 mt-0.5">Espalhados entre fotos</p>
                </button>

                <button
                  type="button"
                  onClick={() => onUpdateCollection(collection.id, { videoGalleryMode: 'videos_only' })}
                  className={`pb-2.5 pt-1 border-b-2 text-left transition-colors cursor-pointer ${
                    mode === 'videos_only'
                      ? 'border-[#D05634] text-[#D05634]'
                      : 'border-transparent text-gray-600 dark:text-zinc-400 hover:text-gray-900'
                  }`}
                >
                  <p className="text-xs font-bold leading-tight">Apenas Vídeos</p>
                  <p className="text-[10px] opacity-75 mt-0.5">Galeria só de filmes</p>
                </button>
              </div>
            </div>

            {mode === 'integrated' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-zinc-400">
                    Posição Padrão
                  </label>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => movePlacementStep('up')}
                      title="Mover para cima na galeria"
                      className="p-1 text-gray-500 hover:text-[#D05634] transition-colors cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => movePlacementStep('down')}
                      title="Mover para baixo na galeria"
                      className="p-1 text-gray-500 hover:text-[#D05634] transition-colors cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="divide-y divide-gray-100 dark:divide-zinc-800">
                  {(
                    [
                      { id: 'top', label: 'No Início (Topo)' },
                      { id: 'after_n_photos', label: 'No Meio das Fotos' },
                      ...(categories.length > 0
                        ? [{ id: 'after_category', label: 'Após Categoria' }]
                        : []),
                      { id: 'bottom', label: 'No Final (Base)' },
                    ] as { id: VideoPlacementSlot; label: string }[]
                  ).map((opt) => {
                    const active = placement === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onUpdateCollection(collection.id, { videoPlacement: opt.id })}
                        className={`w-full py-2 flex items-center justify-between text-xs font-medium transition-colors cursor-pointer ${
                          active
                            ? 'text-[#D05634] font-semibold'
                            : 'text-gray-600 dark:text-zinc-400 hover:text-gray-900'
                        }`}
                      >
                        <span>{opt.label}</span>
                        {active && <Check className="w-3.5 h-3.5 text-[#D05634]" />}
                      </button>
                    );
                  })}
                </div>

                {placement === 'after_n_photos' && (
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="text-[11px] text-gray-600 dark:text-zinc-300">
                      Mostrar após quantas fotos:
                    </span>
                    <input
                      type="number"
                      min={1}
                      max={500}
                      value={Number(collection?.videoPlacementAfterCount ?? 6)}
                      onChange={(e) =>
                        onUpdateCollection(collection.id, {
                          videoPlacementAfterCount: Math.max(1, Number(e.target.value) || 1),
                        })
                      }
                      className="w-16 px-2 py-1 text-xs text-center font-semibold border-b border-gray-200 dark:border-zinc-700 bg-transparent focus:outline-none focus:border-[#D05634]"
                    />
                  </div>
                )}

                {placement === 'after_category' && categories.length > 0 && (
                  <select
                    value={collection?.videoPlacementCategoryId || categories[0]?.id || ''}
                    onChange={(e) =>
                      onUpdateCollection(collection.id, { videoPlacementCategoryId: e.target.value })
                    }
                    className="w-full py-1.5 text-xs border-b border-gray-200 dark:border-zinc-700 bg-transparent text-gray-700 dark:text-zinc-200 focus:outline-none focus:border-[#D05634]"
                  >
                    {categories.map((cat: any) => (
                      <option key={cat.id} value={cat.id}>
                        Logo após: {cat.name}
                      </option>
                    ))}
                  </select>
                )}

                {videos.length >= 2 && (
                  <button
                    type="button"
                    onClick={handleAutoDistributeVideos}
                    className="w-full py-2 text-[#D05634] hover:underline text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Distribuir vídeos (Topo · Meio · Final)</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </EditorAccordionSection>

        {/* 2. Adicionar Vídeo */}
        <EditorAccordionSection
          title="Adicionar Vídeo"
          icon={<Plus className="w-4 h-4" />}
          summary="YouTube, Vimeo, Drive ou MP4"
          isOpen={Boolean(openSections['add'])}
          onToggle={() => toggleSection('add')}
        >
          <div className="space-y-3">
            <div className="grid grid-cols-2 border-b border-gray-100 dark:border-zinc-800 text-[11px]">
              <button
                type="button"
                onClick={() => setAddTab('link')}
                className={`py-2 border-b-2 font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                  addTab === 'link'
                    ? 'border-[#D05634] text-[#D05634]'
                    : 'border-transparent text-gray-500 hover:text-gray-800'
                }`}
              >
                <Link2 className="w-3.5 h-3.5" /> Link
              </button>
              <button
                type="button"
                onClick={() => setAddTab('upload')}
                className={`py-2 border-b-2 font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                  addTab === 'upload'
                    ? 'border-[#D05634] text-[#D05634]'
                    : 'border-transparent text-gray-500 hover:text-gray-800'
                }`}
              >
                <Upload className="w-3.5 h-3.5" /> Enviar
              </button>
            </div>

            {addTab === 'link' ? (
              <form onSubmit={handleAddLinkVideo} className="space-y-2.5">
                <input
                  type="url"
                  required
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  placeholder="Cole link do Drive, YouTube, Vimeo ou MP4..."
                  className="w-full px-3 py-2 text-xs rounded-lg border border-gray-200 dark:border-zinc-700 bg-transparent focus:outline-none focus:border-[#D05634]"
                />
                {isLinkUrlYoutube && (
                  <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 space-y-2">
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                      <div className="text-[11px] leading-snug text-amber-900 dark:text-amber-200">
                        <p className="font-semibold">O YouTube não permite download direto.</p>
                        <p className="text-amber-800/90 dark:text-amber-300/90 mt-0.5">
                          O vídeo toca normalmente no player. Para liberar o download aos clientes,
                          informe abaixo um link do Google Drive ou de outro local (Vimeo, MP4 direto).
                        </p>
                      </div>
                    </div>
                    <input
                      type="url"
                      value={linkDownloadUrl}
                      onChange={(e) => setLinkDownloadUrl(e.target.value)}
                      placeholder="Link para download (Google Drive ou outro local)"
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-amber-300 dark:border-amber-700 bg-white dark:bg-zinc-900 text-gray-800 dark:text-zinc-100 placeholder:text-gray-400 focus:outline-none focus:border-[#D05634]"
                    />
                  </div>
                )}
                <input
                  type="text"
                  value={linkTitle}
                  onChange={(e) => setLinkTitle(e.target.value)}
                  placeholder="Título do vídeo (opcional)"
                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-gray-200 dark:border-zinc-700 bg-transparent focus:outline-none focus:border-[#D05634]"
                />
                <input
                  type="text"
                  value={linkSubtitle}
                  onChange={(e) => setLinkSubtitle(e.target.value)}
                  placeholder="Descrição curta (opcional)"
                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-gray-200 dark:border-zinc-700 bg-transparent focus:outline-none focus:border-[#D05634]"
                />
                <button
                  type="submit"
                  disabled={resolvingLink || !linkUrl.trim()}
                  className="w-full py-2 px-3 rounded-lg bg-[#D05634] hover:bg-[#b84a2b] disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  {resolvingLink ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Identificando vídeo...</span>
                    </>
                  ) : (
                    <>
                      <Plus className="w-3.5 h-3.5" />
                      <span>Adicionar à Galeria</span>
                    </>
                  )}
                </button>
              </form>
            ) : (
              <div className="space-y-2">
                <button
                  type="button"
                  disabled={uploadingVideo}
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full py-5 px-3 border-b border-dashed border-gray-300 dark:border-zinc-700 hover:border-[#D05634] transition-colors flex flex-col items-center justify-center gap-1.5 cursor-pointer bg-transparent"
                >
                  {uploadingVideo ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin text-[#D05634]" />
                      <span className="text-xs font-semibold text-gray-700 dark:text-zinc-200">
                        Enviando para o Drive... {uploadPct}%
                      </span>
                    </>
                  ) : (
                    <>
                      <Upload className="w-5 h-5 text-gray-400" />
                      <span className="text-xs font-semibold text-gray-700 dark:text-zinc-200">
                        Enviar Vídeo para o Google Drive
                      </span>
                      <span className="text-[10px] text-gray-400 text-center">
                        MP4 / MOV / WebM · Acesso público automático
                      </span>
                    </>
                  )}
                </button>
              </div>
            )}

            {addNotice && <p className="text-[11px] text-emerald-600 font-medium">{addNotice}</p>}
            {addError && <p className="text-[11px] text-red-600">{addError}</p>}

            {existingMediaVideos.length > 0 && (
              <div className="pt-2 border-t border-gray-100 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => {
                    const imported: GalleryVideoItem[] = existingMediaVideos.map((ev, i) => ({
                      id: `vid_${Date.now()}_${i}`,
                      title: ev.title,
                      url: ev.url,
                      provider: 'direct',
                      posterUrl: ev.posterUrl,
                      durationLabel: ev.durationLabel,
                      orientation: 'auto',
                    }));
                    updateVideos([...videos, ...imported]);
                  }}
                  className="text-[11px] font-semibold text-[#D05634] hover:underline cursor-pointer"
                >
                  + Importar {existingMediaVideos.length} vídeo(s) já enviado(s) em Fotos
                </button>
              </div>
            )}
          </div>
        </EditorAccordionSection>

        {/* 3. Vídeos Adicionados */}
        {videos.length > 0 && (
          <EditorAccordionSection
            title="Vídeos Adicionados"
            icon={<Film className="w-4 h-4" />}
            summary={`${videos.length} ${videos.length === 1 ? 'vídeo' : 'vídeos'}`}
            isOpen={Boolean(openSections['list'])}
            onToggle={() => toggleSection('list')}
          >
            {videoActionNotice && (
              <div className="mb-2.5 p-2 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-[11px] text-amber-800 dark:text-amber-200">
                <p>{videoActionNotice.text}</p>
              </div>
            )}
            <div className="divide-y divide-gray-100 dark:divide-zinc-800">
              {videos.map((vid, idx) => {
                const isOpen = expandedVideoId === vid.id;
                const itemPlacement: PerVideoPlacementSlot = vid.placement || 'inherit';
                return (
                  <div key={vid.id} className="py-2.5 first:pt-0 last:pb-0">
                    <div className="flex items-center gap-2.5">
                    <div
                      onClick={() => setExpandedVideoId(isOpen ? null : vid.id)}
                      className="w-12 h-9 rounded-lg bg-zinc-100 overflow-hidden shrink-0 flex items-center justify-center cursor-pointer"
                    >
                      {(() => {
                        const thumb = getVideoThumbnailCandidates(vid.url, vid.posterUrl)[0];
                        return thumb ? (
                          <img
                            src={thumb}
                            alt={vid.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Film className="w-4 h-4 text-zinc-400" />
                        );
                      })()}
                    </div>
                    <button
                      type="button"
                      onClick={() => setExpandedVideoId(isOpen ? null : vid.id)}
                      className="flex-1 min-w-0 text-left cursor-pointer"
                    >
                      <p className="text-xs font-semibold text-gray-800 dark:text-zinc-100 truncate">
                        {vid.title || `Filme ${idx + 1}`}
                      </p>
                      <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                        <span className="text-[10px] text-gray-400">
                          {vid.provider?.toUpperCase() || 'LINK'}
                          {vid.durationLabel ? ` · ${vid.durationLabel}` : ''}
                        </span>
                        {mode === 'integrated' && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded bg-gray-100 dark:bg-zinc-800 text-[9px] font-semibold text-gray-600 dark:text-zinc-300">
                            <MapPin className="w-2.5 h-2.5 text-[#D05634]" />
                            {formatPlacementLabel(vid)}
                          </span>
                        )}
                      </div>
                    </button>
                      <div className="flex items-center gap-0.5 shrink-0">
                      {(vid.provider === 'drive' || extractGoogleDriveFileId(vid.url)) && (
                        <button
                          type="button"
                          disabled={unlockingVideoId === vid.id}
                          onClick={() => handleUnlockDriveVideo(vid.id, vid.url)}
                          className={`p-1 rounded transition-colors cursor-pointer disabled:opacity-50 ${
                            vid.publicReadable === false
                              ? 'text-amber-600 hover:bg-amber-50'
                              : 'text-emerald-600/80 hover:text-emerald-700'
                          }`}
                          title={
                            vid.publicReadable === false
                              ? 'Liberar acesso público no Google Drive'
                              : 'Verificar / garantir acesso público no Drive'
                          }
                        >
                          {unlockingVideoId === vid.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : vid.publicReadable === false ? (
                            <Lock className="w-3.5 h-3.5" />
                          ) : (
                            <Unlock className="w-3.5 h-3.5" />
                          )}
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={downloadingVideoId === vid.id}
                        onClick={() => handleDownloadVideoItem(vid)}
                        className={`p-1 disabled:opacity-40 cursor-pointer ${
                          resolveVideoDownloadTarget(vid).blockedYoutube
                            ? 'text-amber-500 hover:text-amber-600'
                            : 'text-gray-400 hover:text-[#D05634]'
                        }`}
                        title={
                          resolveVideoDownloadTarget(vid).blockedYoutube
                            ? 'O YouTube não permite download. Adicione um link do Google Drive ou MP4.'
                            : 'Baixar vídeo na qualidade máxima'
                        }
                      >
                        {downloadingVideoId === vid.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Download className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveVideo(idx, -1)}
                        className="p-1 text-gray-400 hover:text-gray-700 disabled:opacity-25 cursor-pointer"
                        title="Subir"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === videos.length - 1}
                        onClick={() => moveVideo(idx, 1)}
                        className="p-1 text-gray-400 hover:text-gray-700 disabled:opacity-25 cursor-pointer"
                        title="Descer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => updateVideos(videos.filter((v) => v.id !== vid.id))}
                        className="p-1 text-gray-400 hover:text-red-600 cursor-pointer"
                        title="Remover vídeo"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {(vid.provider === 'drive' || extractGoogleDriveFileId(vid.url)) && vid.publicReadable === false && (
                    <div className="mx-2.5 mb-2 p-2 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-between gap-2">
                      <span className="text-[10px] font-medium text-amber-800 leading-tight">
                        Link restrito no Google Drive. Libere para o público assistir:
                      </span>
                      <button
                        type="button"
                        disabled={unlockingVideoId === vid.id}
                        onClick={() => handleUnlockDriveVideo(vid.id, vid.url)}
                        className="px-2 py-1 rounded-md bg-amber-600 hover:bg-amber-700 text-white text-[10px] font-bold shrink-0 cursor-pointer disabled:opacity-60 flex items-center gap-1"
                      >
                        {unlockingVideoId === vid.id ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Unlock className="w-3 h-3" />
                        )}
                        <span>Liberar no Drive</span>
                      </button>
                    </div>
                  )}

                  {isYoutubeVideoItem(vid) && !resolveVideoDownloadTarget(vid).isCustomDownloadLink && (
                    <div className="mt-2 p-2 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 space-y-1.5">
                      <div className="flex items-start gap-1.5 text-[10px] font-medium text-amber-800 dark:text-amber-200 leading-snug">
                        <AlertTriangle className="w-3 h-3 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                        <span>
                          O YouTube não permite download. Envie um link do Google Drive ou de outro
                          local para liberar o download aos clientes:
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="url"
                          value={inlineDownloadDrafts[vid.id] || ''}
                          onChange={(e) =>
                            setInlineDownloadDrafts((prev) => ({
                              ...prev,
                              [vid.id]: e.target.value,
                            }))
                          }
                          placeholder="Link do Drive, Vimeo ou MP4..."
                          className="flex-1 min-w-0 px-2 py-1 text-[11px] rounded-md border border-amber-300 dark:border-amber-700 bg-white dark:bg-zinc-900 text-gray-800 dark:text-zinc-100 focus:outline-none focus:border-[#D05634]"
                        />
                        <button
                          type="button"
                          disabled={
                            savingDownloadForId === vid.id ||
                            !(inlineDownloadDrafts[vid.id] || '').trim()
                          }
                          onClick={() => void handleSaveInlineDownloadUrl(vid.id)}
                          className="px-2.5 py-1 rounded-md bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white text-[10px] font-bold shrink-0 cursor-pointer flex items-center gap-1"
                        >
                          {savingDownloadForId === vid.id ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <span>Salvar</span>
                          )}
                        </button>
                      </div>
                    </div>
                  )}

                  {isYoutubeVideoItem(vid) && resolveVideoDownloadTarget(vid).isCustomDownloadLink && (
                    <div className="mt-1.5 flex items-center justify-between gap-2 text-[10px] text-emerald-700 dark:text-emerald-400">
                      <span className="inline-flex items-center gap-1 font-medium">
                        <CheckCircle2 className="w-3 h-3 shrink-0" />
                        <span>Download liberado via link externo</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setExpandedVideoId(isOpen ? null : vid.id)}
                        className="text-[10px] font-semibold underline hover:opacity-80 cursor-pointer"
                      >
                        Editar link
                      </button>
                    </div>
                  )}

                  {/* Quick Per-Video Position Bar right under card header when integrated */}
                  {mode === 'integrated' && (
                    <div className="pt-2 flex items-center gap-2">
                      <select
                        value={itemPlacement}
                        onChange={(e) => {
                          const nextSlot = e.target.value as PerVideoPlacementSlot;
                          updateVideos(
                            videos.map((v) =>
                              v.id === vid.id
                                ? {
                                    ...v,
                                    placement: nextSlot,
                                    placementAfterCount:
                                      nextSlot === 'after_n_photos' && !v.placementAfterCount
                                        ? Number(collection?.videoPlacementAfterCount ?? 6)
                                        : v.placementAfterCount,
                                    placementCategoryId:
                                      nextSlot === 'after_category' && !v.placementCategoryId
                                        ? categories[0]?.id
                                        : v.placementCategoryId,
                                  }
                                : v
                            )
                          );
                        }}
                        aria-label="Posição deste vídeo na galeria"
                        className="flex-1 py-1 text-[11px] font-medium border-b border-gray-200 dark:border-zinc-700 bg-transparent text-gray-700 dark:text-zinc-200 focus:outline-none focus:border-[#D05634]"
                      >
                        <option value="inherit">Posição: Usar padrão da galeria</option>
                        <option value="top">Posição: No Início (Topo)</option>
                        <option value="after_n_photos">Posição: No Meio (após X fotos)</option>
                        {categories.length > 0 && (
                          <option value="after_category">Posição: Após uma Categoria</option>
                        )}
                        <option value="bottom">Posição: No Final (Base)</option>
                      </select>

                      {itemPlacement === 'after_n_photos' && (
                        <input
                          type="number"
                          min={1}
                          max={500}
                          value={Number(
                            vid.placementAfterCount ?? collection?.videoPlacementAfterCount ?? 6
                          )}
                          onChange={(e) =>
                            updateVideos(
                              videos.map((v) =>
                                v.id === vid.id
                                  ? {
                                      ...v,
                                      placementAfterCount: Math.max(
                                        1,
                                        Number(e.target.value) || 1
                                      ),
                                    }
                                  : v
                              )
                            )
                          }
                          title="Mostrar após quantas fotos"
                          className="w-14 py-1 text-[11px] text-center font-semibold border-b border-gray-200 dark:border-zinc-700 bg-transparent focus:outline-none focus:border-[#D05634]"
                        />
                      )}

                      {itemPlacement === 'after_category' && categories.length > 0 && (
                        <select
                          value={vid.placementCategoryId || categories[0]?.id || ''}
                          onChange={(e) =>
                            updateVideos(
                              videos.map((v) =>
                                v.id === vid.id
                                  ? { ...v, placementCategoryId: e.target.value }
                                  : v
                              )
                            )
                          }
                          className="w-28 py-1 text-[11px] border-b border-gray-200 dark:border-zinc-700 bg-transparent focus:outline-none focus:border-[#D05634]"
                        >
                          {categories.map((cat: any) => (
                            <option key={cat.id} value={cat.id}>
                              {cat.name}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  )}

                  {isOpen && (
                    <div className="pt-2.5 mt-2 border-t border-gray-100 dark:border-zinc-800 space-y-2">
                      <input
                        type="text"
                        value={vid.title || ''}
                        onChange={(e) =>
                          updateVideos(
                            videos.map((v) =>
                              v.id === vid.id ? { ...v, title: e.target.value } : v
                            )
                          )
                        }
                        placeholder="Título do vídeo"
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                      />
                      <input
                        type="text"
                        value={vid.subtitle || ''}
                        onChange={(e) =>
                          updateVideos(
                            videos.map((v) =>
                              v.id === vid.id ? { ...v, subtitle: e.target.value } : v
                            )
                          )
                        }
                        placeholder="Subtítulo / Legenda"
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                      />
                      <div className="grid grid-cols-2 gap-1.5">
                        <select
                          value={vid.orientation || 'auto'}
                          onChange={(e) =>
                            updateVideos(
                              videos.map((v) =>
                                v.id === vid.id
                                  ? { ...v, orientation: e.target.value as any }
                                  : v
                              )
                            )
                          }
                          className="px-2 py-1.5 text-[11px] rounded-lg border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                        >
                          <option value="auto">Formato: Auto</option>
                          <option value="horizontal">Horizontal</option>
                          <option value="vertical">Vertical</option>
                        </select>
                        <input
                          type="text"
                          value={vid.durationLabel || ''}
                          onChange={(e) =>
                            updateVideos(
                              videos.map((v) =>
                                v.id === vid.id ? { ...v, durationLabel: e.target.value } : v
                              )
                            )
                          }
                          placeholder="Duração (02:45)"
                          className="px-2 py-1.5 text-[11px] rounded-lg border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                        />
                      </div>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="url"
                          value={vid.posterUrl || ''}
                          onChange={(e) =>
                            updateVideos(
                              videos.map((v) =>
                                v.id === vid.id ? { ...v, posterUrl: e.target.value } : v
                              )
                            )
                          }
                          placeholder="URL da capa (opcional)"
                          className="flex-1 px-2 py-1.5 text-[11px] rounded-lg border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            posterTargetIdRef.current = vid.id;
                            posterInputRef.current?.click();
                          }}
                          className="px-2 py-1.5 rounded-lg border border-gray-200 bg-white hover:bg-gray-100 text-[11px] font-medium flex items-center gap-1 cursor-pointer shrink-0"
                          title="Enviar imagem de capa"
                        >
                          {uploadingPosterForId === vid.id ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <ImagePlus className="w-3 h-3" />
                          )}
                          <span>Capa</span>
                        </button>
                      </div>
                      <div className="space-y-1">
                        <label className="block text-[10px] font-semibold text-gray-500 dark:text-zinc-400">
                          Link para download (Google Drive, Vimeo ou MP4)
                        </label>
                        <input
                          type="url"
                          value={vid.downloadUrl || ''}
                          onChange={(e) => {
                            const nextVal = e.target.value;
                            updateVideos(
                              videos.map((v) =>
                                v.id === vid.id
                                  ? { ...v, downloadUrl: nextVal.trim() ? nextVal : undefined }
                                  : v
                              )
                            );
                          }}
                          placeholder={
                            isYoutubeVideoItem(vid)
                              ? 'Obrigatório para liberar download do YouTube...'
                              : 'Opcional (sobrescreve o link padrão ao baixar)'
                          }
                          className={`w-full px-2.5 py-1.5 text-[11px] rounded-lg border bg-white dark:bg-zinc-900 focus:outline-none focus:border-[#D05634] ${
                            isYoutubeVideoItem(vid) && !vid.downloadUrl
                              ? 'border-amber-300 dark:border-amber-700'
                              : 'border-gray-200 dark:border-zinc-700'
                          }`}
                        />
                        {vid.downloadUrl && parseVideoUrl(vid.downloadUrl).provider === 'youtube' && (
                          <p className="text-[10px] text-amber-700 dark:text-amber-400 font-medium">
                            O YouTube não permite download. Use Google Drive, Vimeo ou MP4 direto.
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSetVideoAsGalleryCover(vid)}
                        className="w-full py-1.5 px-2.5 rounded-lg bg-[#FFF0EB] hover:bg-[#FFE3D9] text-[#b84a2b] text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Share2 className="w-3 h-3" />
                        <span>Usar como capa da galeria / WhatsApp</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
            </div>
          </EditorAccordionSection>
        )}

        {/* 4. Orientação e Layout */}
        <EditorAccordionSection
          title="Orientação e Layout"
          icon={orientation === 'vertical' ? <Smartphone className="w-4 h-4" /> : <Monitor className="w-4 h-4" />}
          summary={`${orientation === 'vertical' ? 'Vertical' : 'Horizontal'} · ${activeLayoutLabel}`}
          isOpen={Boolean(openSections['layout'])}
          onToggle={() => toggleSection('layout')}
        >
          <div className="space-y-4">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-zinc-400 mb-2">
                Orientação dos Cards
              </label>
              <div className="grid grid-cols-2 gap-3 border-b border-gray-100 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => onUpdateCollection(collection.id, { videoOrientation: 'horizontal' })}
                  className={`pb-2.5 pt-1 border-b-2 flex items-center gap-2 transition-colors cursor-pointer ${
                    orientation === 'horizontal'
                      ? 'border-[#D05634] text-[#D05634]'
                      : 'border-transparent text-gray-500 dark:text-zinc-400 hover:text-gray-900'
                  }`}
                >
                  <Monitor className="w-4 h-4 shrink-0" />
                  <div className="text-left">
                    <p className="text-xs font-bold leading-tight">Horizontal</p>
                    <p className="text-[10px] opacity-75">16:9 / 16:10</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onUpdateCollection(collection.id, { videoOrientation: 'vertical' })}
                  className={`pb-2.5 pt-1 border-b-2 flex items-center gap-2 transition-colors cursor-pointer ${
                    orientation === 'vertical'
                      ? 'border-[#D05634] text-[#D05634]'
                      : 'border-transparent text-gray-500 dark:text-zinc-400 hover:text-gray-900'
                  }`}
                >
                  <Smartphone className="w-4 h-4 shrink-0" />
                  <div className="text-left">
                    <p className="text-xs font-bold leading-tight">Vertical</p>
                    <p className="text-[10px] opacity-75">9:16 Reels</p>
                  </div>
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-zinc-400">
                Layout da Galeria ({VIDEO_LAYOUT_OPTIONS.length} Estilos)
              </label>
              <div className="grid grid-cols-2 gap-x-3 gap-y-3">
                {VIDEO_LAYOUT_OPTIONS.map((opt) => {
                  const active = layoutStyle === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onUpdateCollection(collection.id, { videoLayoutStyle: opt.id })}
                      className={`pb-2 border-b-2 text-left transition-colors cursor-pointer flex flex-col gap-1.5 ${
                        active
                          ? 'border-[#D05634] text-[#D05634]'
                          : 'border-transparent text-gray-600 dark:text-zinc-300 hover:text-gray-900'
                      }`}
                    >
                      <LayoutMiniSchematic id={opt.id} active={active} />
                      <span className="text-[11px] font-bold leading-tight truncate w-full">
                        {opt.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </EditorAccordionSection>

        {/* 5. Estilo do Player */}
        <EditorAccordionSection
          title="Estilo do Player"
          icon={<PlayCircle className="w-4 h-4" />}
          summary={activePlayerLabel}
          isOpen={Boolean(openSections['player_style'])}
          onToggle={() => toggleSection('player_style')}
        >
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-gray-700 dark:text-zinc-200">
                  Cor dos botões do player
                </span>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <span className="text-[10px] font-mono text-gray-500 uppercase">
                    {buttonColor}
                  </span>
                  <input
                    type="color"
                    value={buttonColor}
                    onChange={(e) =>
                      onUpdateCollection(collection.id, { videoPlayerButtonColor: e.target.value })
                    }
                    className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent p-0"
                  />
                </label>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                {BUTTON_COLOR_SWATCHES.map((sw) => {
                  const selected = buttonColor.toLowerCase() === sw.hex.toLowerCase();
                  return (
                    <button
                      key={sw.hex}
                      type="button"
                      title={sw.label}
                      onClick={() =>
                        onUpdateCollection(collection.id, { videoPlayerButtonColor: sw.hex })
                      }
                      className={`w-6 h-6 rounded-full border flex items-center justify-center cursor-pointer transition-transform hover:scale-110 ${
                        selected ? 'ring-2 ring-[#D05634] ring-offset-1 border-gray-400' : 'border-gray-300'
                      }`}
                      style={{ backgroundColor: sw.hex }}
                    >
                      {selected && (
                        <Check
                          className={`w-3 h-3 ${
                            sw.hex === '#18181B' || sw.hex === '#D05634'
                              ? 'text-white'
                              : 'text-zinc-800'
                          }`}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-x-3 gap-y-3">
              {VIDEO_PLAYER_STYLE_OPTIONS.map((opt) => {
                const active = playerStyle === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onUpdateCollection(collection.id, { videoPlayerStyle: opt.id })}
                    className={`pb-2 border-b-2 text-left transition-colors cursor-pointer flex flex-col gap-1.5 ${
                      active
                        ? 'border-[#D05634] text-[#D05634]'
                        : 'border-transparent text-gray-600 dark:text-zinc-300 hover:text-gray-900'
                    }`}
                  >
                    <div className="w-full h-11 rounded-md bg-zinc-800/90 flex items-center justify-center overflow-hidden relative">
                      <div className="scale-[0.55] pointer-events-none">
                        <VideoPlayerButtonGlyph styleId={opt.id} buttonColor={buttonColor} />
                      </div>
                    </div>
                    <span className="text-[11px] font-bold leading-tight truncate w-full">
                      {opt.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </EditorAccordionSection>

        {/* 6. Player em Reprodução */}
        <EditorAccordionSection
          title="Player em Reprodução"
          icon={<Sliders className="w-4 h-4" />}
          summary={activeHudLabel}
          isOpen={Boolean(openSections['hud'])}
          onToggle={() => toggleSection('hud')}
        >
          <div className="space-y-4">
            {/* Live HUD Preview Strip */}
            <div className="relative h-20 rounded-lg overflow-hidden bg-gradient-to-br from-zinc-700 via-zinc-800 to-zinc-900">
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <span className="text-[10px] uppercase tracking-[0.2em] text-white/35">
                  Prévia da Barra do Player
                </span>
              </div>
              {hudConfig.watermarkText.trim() && (
                <div
                  className="absolute top-2 left-2.5 px-2 py-0.5 rounded-full text-[8px] font-semibold uppercase tracking-wider border border-white/15"
                  style={{ color: hudConfig.textColor, backgroundColor: 'rgba(0,0,0,0.4)' }}
                >
                  {hudConfig.watermarkText}
                </div>
              )}
              <WhiteLabelHudBar
                hud={hudConfig}
                isPlaying={true}
                isMuted={false}
                currentTime={68}
                duration={162}
                playbackRate={1}
                isFullscreen={false}
                isVisible={true}
                previewOnly={true}
              />
            </div>

            {/* HUD Bar Style Picker */}
            <div className="divide-y divide-gray-100 dark:divide-zinc-800">
              {VIDEO_HUD_STYLE_OPTIONS.map((opt) => {
                const active = hudConfig.hudStyle === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      onUpdateCollection(collection.id, { videoHudStyle: opt.id as VideoHudStyleId })
                    }
                    className={`w-full py-2.5 flex items-center justify-between gap-2 text-left transition-colors cursor-pointer ${
                      active
                        ? 'text-[#D05634]'
                        : 'text-gray-700 dark:text-zinc-300 hover:text-gray-900'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold leading-tight">{opt.label}</p>
                      <p className="text-[10.5px] text-gray-400 truncate mt-0.5">{opt.description}</p>
                    </div>
                    {active && <Check className="w-4 h-4 shrink-0 text-[#D05634]" />}
                  </button>
                );
              })}
            </div>

            {/* HUD Colors & Opacity */}
            {hudConfig.hudStyle !== 'none' && (
              <div className="pt-2 border-t border-gray-100 dark:border-zinc-800 space-y-3">
                <div className="grid grid-cols-3 gap-2">
                  <label className="space-y-1 cursor-pointer">
                    <span className="block text-[10px] font-medium text-gray-500">Progresso</span>
                    <div className="flex items-center gap-1.5 py-0.5">
                      <input
                        type="color"
                        value={hudConfig.progressColor}
                        onChange={(e) =>
                          onUpdateCollection(collection.id, { videoProgressColor: e.target.value })
                        }
                        className="w-5 h-5 rounded border-0 p-0 cursor-pointer bg-transparent shrink-0"
                      />
                      <span className="text-[9.5px] font-mono text-gray-500 uppercase truncate">
                        {hudConfig.progressColor}
                      </span>
                    </div>
                  </label>

                  <label className="space-y-1 cursor-pointer">
                    <span className="block text-[10px] font-medium text-gray-500">Ícones</span>
                    <div className="flex items-center gap-1.5 py-0.5">
                      <input
                        type="color"
                        value={hudConfig.textColor}
                        onChange={(e) =>
                          onUpdateCollection(collection.id, { videoHudTextColor: e.target.value })
                        }
                        className="w-5 h-5 rounded border-0 p-0 cursor-pointer bg-transparent shrink-0"
                      />
                      <span className="text-[9.5px] font-mono text-gray-500 uppercase truncate">
                        {hudConfig.textColor}
                      </span>
                    </div>
                  </label>

                  <label className="space-y-1 cursor-pointer">
                    <span className="block text-[10px] font-medium text-gray-500">Fundo</span>
                    <div className="flex items-center gap-1.5 py-0.5">
                      <input
                        type="color"
                        value={hudConfig.barColor}
                        onChange={(e) =>
                          onUpdateCollection(collection.id, { videoHudBarColor: e.target.value })
                        }
                        className="w-5 h-5 rounded border-0 p-0 cursor-pointer bg-transparent shrink-0"
                      />
                      <span className="text-[9.5px] font-mono text-gray-500 uppercase truncate">
                        {hudConfig.barColor}
                      </span>
                    </div>
                  </label>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[10.5px] text-gray-500">
                    <span>Opacidade do fundo da barra</span>
                    <span className="font-mono">{hudConfig.barOpacity}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={90}
                    step={5}
                    value={hudConfig.barOpacity}
                    onChange={(e) =>
                      onUpdateCollection(collection.id, {
                        videoHudBarOpacity: Number(e.target.value),
                      })
                    }
                    className="w-full accent-[#D05634] h-1.5 bg-gray-200 dark:bg-zinc-700 rounded-lg appearance-none cursor-pointer"
                  />
                </div>

                <div className="divide-y divide-gray-100 dark:divide-zinc-800">
                  {(
                    [
                      { key: 'videoHudAutoHide', val: hudConfig.autoHide, label: 'Auto-ocultar barra' },
                      { key: 'videoShowProgressBar', val: hudConfig.showProgressBar, label: 'Barra de tempo' },
                      { key: 'videoShowTime', val: hudConfig.showTime, label: 'Minutos / Duração' },
                      { key: 'videoShowSpeed', val: hudConfig.showSpeedControl, label: 'Velocidade (1x–2x)' },
                      { key: 'videoShowVolume', val: hudConfig.showVolumeControl, label: 'Botão de áudio' },
                      { key: 'videoShowFullscreen', val: hudConfig.showFullscreenControl, label: 'Tela cheia' },
                      { key: 'videoLoop', val: hudConfig.loop, label: 'Repetir (Loop)' },
                    ] as const
                  ).map((toggle) => (
                    <div
                      key={toggle.key}
                      className="py-2 flex items-center justify-between gap-3"
                    >
                      <span className="text-xs font-medium text-gray-700 dark:text-zinc-300">
                        {toggle.label}
                      </span>
                      <button
                        type="button"
                        aria-pressed={toggle.val}
                        onClick={() => onUpdateCollection(collection.id, { [toggle.key]: !toggle.val })}
                        className={`w-10 h-5 rounded-full transition-colors p-0.5 cursor-pointer flex items-center shrink-0 ${
                          toggle.val ? 'bg-[#D05634] justify-end' : 'bg-gray-200 dark:bg-zinc-700 justify-start'
                        }`}
                      >
                        <span className="w-4 h-4 rounded-full bg-white shadow-xs block" />
                      </button>
                    </div>
                  ))}
                </div>

                <input
                  type="text"
                  value={hudConfig.watermarkText}
                  onChange={(e) =>
                    onUpdateCollection(collection.id, { videoWatermarkText: e.target.value })
                  }
                  placeholder="Texto discreto no canto do player (opcional)"
                  className="w-full px-2.5 py-1.5 text-[11px] rounded-lg border border-gray-200 dark:border-zinc-700 bg-transparent focus:outline-none focus:border-[#D05634]"
                />
              </div>
            )}
          </div>
        </EditorAccordionSection>

        {/* 7. Cabeçalho da Seção */}
        <EditorAccordionSection
          title="Cabeçalho da Seção"
          icon={<Type className="w-4 h-4" />}
          summary={collection?.videoSectionTitle?.trim() || 'Opcional'}
          isOpen={Boolean(openSections['header'])}
          onToggle={() => toggleSection('header')}
        >
          <div className="space-y-2.5">
            <input
              type="text"
              value={collection?.videoSectionTitle || ''}
              onChange={(e) =>
                onUpdateCollection(collection.id, { videoSectionTitle: e.target.value })
              }
              placeholder="Ex: Filmes do Casamento"
              className="w-full px-3 py-2 text-xs rounded-lg border border-gray-200 dark:border-zinc-700 bg-transparent focus:outline-none focus:border-[#D05634]"
            />
            <input
              type="text"
              value={collection?.videoSectionSubtitle || ''}
              onChange={(e) =>
                onUpdateCollection(collection.id, { videoSectionSubtitle: e.target.value })
              }
              placeholder="Subtítulo minimalista (opcional)"
              className="w-full px-3 py-2 text-xs rounded-lg border border-gray-200 dark:border-zinc-700 bg-transparent focus:outline-none focus:border-[#D05634]"
            />
          </div>
        </EditorAccordionSection>

        {/* 8. Download & Capa de Link (WhatsApp / Redes) */}
        <EditorAccordionSection
          title="Download e Capa (WhatsApp)"
          icon={<Download className="w-4 h-4" />}
          summary={allowVideoDownload ? 'Download ativo' : 'Bloqueado'}
          isOpen={Boolean(openSections['download_cover'])}
          onToggle={() => toggleSection('download_cover')}
        >
          <div className="space-y-3.5">
            <div className="flex items-center justify-between gap-3 py-1">
              <div>
                <p className="text-xs font-semibold text-gray-800 dark:text-zinc-100">
                  Permitir download dos vídeos
                </p>
                <p className="text-[10.5px] text-gray-500">
                  Via Google Drive, Vimeo ou MP4 direto. Para vídeos do YouTube, informe um link
                  externo para download.
                </p>
              </div>
              <button
                type="button"
                aria-pressed={allowVideoDownload}
                onClick={() =>
                  onUpdateCollection(collection.id, { videoAllowDownload: !allowVideoDownload })
                }
                className={`w-10 h-5 rounded-full transition-colors p-0.5 cursor-pointer flex items-center shrink-0 ${
                  allowVideoDownload
                    ? 'bg-[#D05634] justify-end'
                    : 'bg-gray-200 dark:bg-zinc-700 justify-start'
                }`}
              >
                <span className="w-4 h-4 rounded-full bg-white shadow-xs block" />
              </button>
            </div>

            {videoActionNotice && (
              <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-[11px] text-amber-800 dark:text-amber-200 space-y-1">
                <p>{videoActionNotice.text}</p>
                {videoActionNotice.url && (
                  <a
                    href={videoActionNotice.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold underline"
                  >
                    <ExternalLink className="w-3 h-3" />
                    Abrir link original
                  </a>
                )}
              </div>
            )}

            <div className="pt-2 border-t border-gray-100 dark:border-zinc-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-zinc-400">
                  Preview do Link / WhatsApp
                </span>
                <button
                  type="button"
                  onClick={() => {
                    posterTargetIdRef.current = '__gallery_cover__';
                    posterInputRef.current?.click();
                  }}
                  className="text-[11px] font-semibold text-[#D05634] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  {uploadingPosterForId === '__gallery_cover__' ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <ImagePlus className="w-3 h-3" />
                  )}
                  <span>Trocar capa</span>
                </button>
              </div>

              {/* WhatsApp-style preview card */}
              <div className="rounded-xl overflow-hidden border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 shadow-xs">
                <div className="aspect-[16/9] bg-zinc-100 dark:bg-zinc-800 overflow-hidden relative flex items-center justify-center">
                  {activePreviewCoverUrl ? (
                    <img
                      src={activePreviewCoverUrl}
                      alt={collection?.title || 'Capa do link'}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Film className="w-7 h-7 text-zinc-400 opacity-60" />
                  )}
                  {videos.length > 0 && (
                    <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-black/65 backdrop-blur-sm text-white text-[9.5px] font-semibold uppercase tracking-wider">
                      {mode === 'videos_only' ? 'Galeria de Vídeos' : 'Fotos + Vídeos'}
                    </div>
                  )}
                </div>
                <div className="p-2.5">
                  <p className="text-xs font-bold text-gray-900 dark:text-white truncate">
                    {collection?.title || 'Galeria de Vídeos'}
                  </p>
                  <p className="text-[10px] text-gray-500 truncate mt-0.5">
                    {mode === 'videos_only'
                      ? `Galeria de vídeos · ${videos.length} ${videos.length === 1 ? 'filme' : 'filmes'}`
                      : collection?.date || 'Miniatura gerada automaticamente para WhatsApp e redes'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </EditorAccordionSection>
      </div>
    </div>
  );
}
