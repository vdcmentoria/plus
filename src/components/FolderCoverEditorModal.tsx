import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Image as ImageIcon,
  Layout,
  Loader2,
  Monitor,
  Move,
  Plus,
  RotateCcw,
  Smartphone,
  Sparkles,
  Trash2,
  Type,
  Upload,
  X,
} from 'lucide-react';
import {
  CoverBottomFadeMode,
  buildCoverBottomFadeGradient,
  resolveCoverBottomFadeColor,
} from '../lib/coverFade';
import { CoverBottomFadeControls } from './CoverBottomFadeControls';

const FILM_GRAIN_OVERLAY_URI =
  "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 220 220' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.85'/%3E%3C/svg%3E\")";

export type FolderCoverLayoutId =
  | 'centered'
  | 'left-aligned'
  | 'editorial'
  | 'dividida'
  | 'moldura_fina'
  | 'atelier_central'
  | 'passepartout_duplo'
  | 'assinatura_script'
  | 'novela'
  | 'vintage'
  | 'moldura'
  | 'faixa'
  | 'divisor'
  | 'diario'
  | 'selo'
  | 'contorno';

export type FolderCoverHeroEffectId =
  | 'none'
  | 'parallax'
  | 'ken_burns'
  | 'scroll_zoom'
  | 'bw_to_color'
  | 'curtain_reveal'
  | 'film_grain'
  | 'blur_focus';

export interface FolderCoverExtraText {
  id: string;
  text: string;
  fontFamily?: string;
  sizeDesktop: number;
  sizeMobile: number;
  weight?: 'light' | 'normal' | 'semibold' | 'bold';
  uppercase?: boolean;
  italic?: boolean;
}

export interface FolderCoverPatch {
  image: string | null;
  title: string;
  coverTitle: string;
  date: string;
  coverDateText: string;
  showTitleOnCover: boolean;
  showDateOnCover: boolean;
  coverLayout: FolderCoverLayoutId;
  coverPhotoSide: 'left' | 'right';
  coverEyebrow: string;
  coverFontFamily: string;
  coverTitleFont: string;
  coverDateFont: string;
  coverTitleSizeDesktop: number;
  coverTitleSizeMobile: number;
  coverDateSizeDesktop: number;
  coverDateSizeMobile: number;
  coverTitleLetterSpacing: string;
  coverExtraTexts: FolderCoverExtraText[];
  coverPositionX: number;
  coverPositionY: number;
  coverZoom: number;
  coverFullScreen: boolean;
  coverFullScreenMargin: number;
  coverFullScreenFrameColor: string;
  coverEffect: FolderCoverHeroEffectId;
  coverEffectIntensity: 'suave' | 'medio' | 'intenso';
  coverGrainEnabled: boolean;
  coverGrainIntensity: number;
  coverBgColor: string;
  coverTextColor: string;
  coverOverlayOpacity: number;
  coverBottomFadeMode: CoverBottomFadeMode;
  coverBottomFadeColor: string;
  coverBottomFadeHeight: number;
  coverHeroTextColor: string;
}

export interface FolderCoverEditorModalProps {
  folder: any;
  allCollections: any[];
  user?: any;
  userProfile?: any;
  onClose: () => void;
  onSave: (folderId: string, patch: FolderCoverPatch) => Promise<void> | void;
}

const COVER_FONT_OPTIONS: Array<{ value: string; label: string; stack: string }> = [
  { value: 'Poppins', label: 'Poppins (Moderna)', stack: "'Poppins', sans-serif" },
  { value: 'Plus Jakarta Sans', label: 'Plus Jakarta Sans (Limpa)', stack: "'Plus Jakarta Sans', sans-serif" },
  { value: 'Raleway', label: 'Raleway (Elegante)', stack: "'Raleway', sans-serif" },
  { value: 'Montserrat', label: 'Montserrat (Geométrica)', stack: "'Montserrat', sans-serif" },
  { value: 'DM Sans', label: 'DM Sans (Minimalista)', stack: "'DM Sans', sans-serif" },
  { value: 'Playfair Display', label: 'Playfair Display (Editorial)', stack: "'Playfair Display', serif" },
  { value: 'Cormorant Garamond', label: 'Cormorant Garamond (Poética)', stack: "'Cormorant Garamond', serif" },
  { value: 'Cinzel', label: 'Cinzel (Clássica Luxo)', stack: "'Cinzel', serif" },
  { value: 'Lora', label: 'Lora (Serifada)', stack: "'Lora', serif" },
  { value: 'Great Vibes', label: 'Great Vibes (Caligráfica)', stack: "'Great Vibes', cursive" },
  { value: 'Alex Brush', label: 'Alex Brush (Assinatura Script)', stack: "'Alex Brush', cursive" },
  { value: 'Mrs Saint Delafield', label: 'Mrs Saint Delafield (Autógrafo)', stack: "'Mrs Saint Delafield', cursive" },
];

const EDITORIAL_PALETTES = [
  { name: 'Branco Puro', bg: '#FFFFFF', text: '#4A4A4A' },
  { name: 'Marfim', bg: '#FAF7F2', text: '#2E2B26' },
  { name: 'Areia', bg: '#EFECE6', text: '#35312B' },
  { name: 'Preto', bg: '#111111', text: '#F5F5F5' },
  { name: 'Oliva', bg: '#2F3B32', text: '#F3EFE6' },
];

const SPLIT_PALETTES = [
  { name: 'Oliva & Champanhe', bg: '#DFCF95', text: '#3B4728' },
  { name: 'Creme Editorial', bg: '#FAF7F2', text: '#242424' },
  { name: 'Floresta & Marfim', bg: '#2F3E2F', text: '#F5F2EB' },
  { name: 'Preto & Branco', bg: '#161616', text: '#FFFFFF' },
  { name: 'Terracota & Areia', bg: '#5E3023', text: '#FFF6F0' },
];

const LAYOUT_OPTIONS: Array<{ id: FolderCoverLayoutId; label: string }> = [
  { id: 'centered', label: 'Centralizado' },
  { id: 'left-aligned', label: 'Esquerda' },
  { id: 'editorial', label: 'Editorial' },
  { id: 'dividida', label: 'Dividida (50/50)' },
  { id: 'moldura_fina', label: 'Moldura Fina' },
  { id: 'atelier_central', label: 'Atelier Central' },
  { id: 'passepartout_duplo', label: 'Passe-Partout' },
  { id: 'assinatura_script', label: 'Assinatura Script' },
  { id: 'novela', label: 'Novela' },
  { id: 'vintage', label: 'Vintage' },
  { id: 'moldura', label: 'Moldura' },
  { id: 'faixa', label: 'Faixa' },
  { id: 'divisor', label: 'Divisor' },
  { id: 'diario', label: 'Diário' },
  { id: 'selo', label: 'Selo' },
  { id: 'contorno', label: 'Contorno' },
];

const HERO_EFFECT_OPTIONS: Array<{ id: FolderCoverHeroEffectId; label: string; desc: string }> = [
  { id: 'none', label: 'Padrão', desc: 'Imagem fixa limpa sem animação' },
  { id: 'parallax', label: 'Parallax no Scroll', desc: 'Profundidade suave ao rolar para as galerias' },
  { id: 'ken_burns', label: 'Ken Burns Cinema', desc: 'Zoom lento e contínuo de cinema' },
  { id: 'scroll_zoom', label: 'Zoom-Out no Scroll', desc: 'Foto aproxima e recua suavemente no scroll' },
  { id: 'bw_to_color', label: 'P&B → Colorido', desc: 'Abre em preto e branco e revela cor no scroll' },
  { id: 'curtain_reveal', label: 'Abertura Cortina', desc: 'Moldura editorial que expande até a borda' },
  { id: 'film_grain', label: 'Filme 35mm', desc: 'Grão analógico sutil com vinheta cinematográfica' },
  { id: 'blur_focus', label: 'Desfoque no Scroll', desc: 'Foco nítido que suaviza ao descer para as galerias' },
];

function resolveFontStack(fontName?: string): string {
  return COVER_FONT_OPTIONS.find((f) => f.value === fontName)?.stack || "'Poppins', sans-serif";
}

function normalizeInitialLayout(raw: any): FolderCoverLayoutId {
  if (raw === 'banner' || !raw) return 'centered';
  const valid = LAYOUT_OPTIONS.some((o) => o.id === raw);
  return valid ? (raw as FolderCoverLayoutId) : 'centered';
}

function getDefaultSizes(layout: FolderCoverLayoutId) {
  switch (layout) {
    case 'editorial':
      return { titleDesktop: 52, titleMobile: 32, dateDesktop: 12, dateMobile: 10 };
    case 'dividida':
      return { titleDesktop: 64, titleMobile: 32, dateDesktop: 14, dateMobile: 11 };
    case 'contorno':
      return { titleDesktop: 68, titleMobile: 30, dateDesktop: 16, dateMobile: 12 };
    case 'novela':
      return { titleDesktop: 60, titleMobile: 28, dateDesktop: 18, dateMobile: 13 };
    case 'diario':
      return { titleDesktop: 40, titleMobile: 22, dateDesktop: 13, dateMobile: 11 };
    default:
      return { titleDesktop: 52, titleMobile: 26, dateDesktop: 16, dateMobile: 12 };
  }
}

function collectNestedFolderImages(folderId: string, allCollections: any[]): string[] {
  const visited = new Set<string>();
  const images: string[] = [];
  const seenUrls = new Set<string>();

  const walk = (parentId: string) => {
    if (visited.has(parentId)) return;
    visited.add(parentId);
    for (const item of allCollections || []) {
      if (String(item?.parentId ?? '') !== parentId) continue;
      if (item?.type === 'folder') {
        walk(String(item.id));
      } else {
        const candidates: string[] = [];
        if (item?.image) candidates.push(String(item.image));
        if (Array.isArray(item?.media)) {
          for (const url of item.media) {
            if (typeof url === 'string' && url) candidates.push(url);
          }
        }
        for (const u of candidates) {
          const lower = u.toLowerCase().split('?')[0];
          if (/\.(mp4|mov|webm|m4v|mkv|avi)$/.test(lower)) continue;
          if (!seenUrls.has(u)) {
            seenUrls.add(u);
            images.push(u);
          }
        }
      }
    }
  };

  walk(String(folderId));
  return images;
}

export function FolderCoverEditorModal({
  folder,
  allCollections,
  user,
  userProfile,
  onClose,
  onSave,
}: FolderCoverEditorModalProps) {
  const initLayout = normalizeInitialLayout(folder?.coverLayout);
  const initDefaults = getDefaultSizes(initLayout);

  const [image, setImage] = useState<string | null>(folder?.image || null);
  const [title, setTitle] = useState<string>(folder?.title || '');
  const [coverTitle, setCoverTitle] = useState<string>(folder?.coverTitle || '');
  const [date, setDate] = useState<string>(folder?.date || '');
  const [coverDateText, setCoverDateText] = useState<string>(folder?.coverDateText || '');
  const [showTitleOnCover, setShowTitleOnCover] = useState<boolean>(folder?.showTitleOnCover !== false);
  const [showDateOnCover, setShowDateOnCover] = useState<boolean>(folder?.showDateOnCover !== false);

  const [coverLayout, setCoverLayout] = useState<FolderCoverLayoutId>(initLayout);
  const [coverPhotoSide, setCoverPhotoSide] = useState<'left' | 'right'>(
    folder?.coverPhotoSide === 'right' ? 'right' : 'left'
  );
  const [coverEyebrow, setCoverEyebrow] = useState<string>(folder?.coverEyebrow || '');

  const [coverFontFamily, setCoverFontFamily] = useState<string>(folder?.coverFontFamily || 'Poppins');
  const [coverTitleFont, setCoverTitleFont] = useState<string>(folder?.coverTitleFont || '');
  const [coverDateFont, setCoverDateFont] = useState<string>(folder?.coverDateFont || '');
  const [titleSizeDesktop, setTitleSizeDesktop] = useState<number>(
    typeof folder?.coverTitleSizeDesktop === 'number' ? folder.coverTitleSizeDesktop : initDefaults.titleDesktop
  );
  const [titleSizeMobile, setTitleSizeMobile] = useState<number>(
    typeof folder?.coverTitleSizeMobile === 'number' ? folder.coverTitleSizeMobile : initDefaults.titleMobile
  );
  const [dateSizeDesktop, setDateSizeDesktop] = useState<number>(
    typeof folder?.coverDateSizeDesktop === 'number' ? folder.coverDateSizeDesktop : initDefaults.dateDesktop
  );
  const [dateSizeMobile, setDateSizeMobile] = useState<number>(
    typeof folder?.coverDateSizeMobile === 'number' ? folder.coverDateSizeMobile : initDefaults.dateMobile
  );
  const [titleLetterSpacing, setTitleLetterSpacing] = useState<string>(
    folder?.coverTitleLetterSpacing ?? '0em'
  );
  const [extraTexts, setExtraTexts] = useState<FolderCoverExtraText[]>(
    Array.isArray(folder?.coverExtraTexts) ? folder.coverExtraTexts : []
  );

  const [posX, setPosX] = useState<number>(
    typeof folder?.coverPositionX === 'number' ? folder.coverPositionX : 50
  );
  const [posY, setPosY] = useState<number>(
    typeof folder?.coverPositionY === 'number' ? folder.coverPositionY : 50
  );
  const [zoom, setZoom] = useState<number>(
    typeof folder?.coverZoom === 'number' ? Math.max(100, Math.min(200, folder.coverZoom)) : 100
  );
  const [fullScreen, setFullScreen] = useState<boolean>(Boolean(folder?.coverFullScreen));
  const [fullScreenMargin, setFullScreenMargin] = useState<number>(
    typeof folder?.coverFullScreenMargin === 'number' ? folder.coverFullScreenMargin : 0
  );
  const [fullScreenFrameColor, setFullScreenFrameColor] = useState<string>(
    folder?.coverFullScreenFrameColor || '#FAFAFA'
  );

  const [coverEffect, setCoverEffect] = useState<FolderCoverHeroEffectId>(
    (folder?.coverEffect as FolderCoverHeroEffectId) || 'none'
  );
  const [coverEffectIntensity, setCoverEffectIntensity] = useState<'suave' | 'medio' | 'intenso'>(
    folder?.coverEffectIntensity === 'suave' || folder?.coverEffectIntensity === 'intenso'
      ? folder.coverEffectIntensity
      : 'medio'
  );
  const [grainEnabled, setGrainEnabled] = useState<boolean>(Boolean(folder?.coverGrainEnabled));
  const [grainIntensity, setGrainIntensity] = useState<number>(
    typeof folder?.coverGrainIntensity === 'number' ? folder.coverGrainIntensity : 32
  );
  const [bgColor, setBgColor] = useState<string>(folder?.coverBgColor || '#FFFFFF');
  const [textColor, setTextColor] = useState<string>(folder?.coverTextColor || '#4A4A4A');
  const [overlayOpacity, setOverlayOpacity] = useState<number>(
    typeof folder?.coverOverlayOpacity === 'number' ? folder.coverOverlayOpacity : 30
  );
  const [bottomFadeMode, setBottomFadeMode] = useState<CoverBottomFadeMode>(
    (folder?.coverBottomFadeMode as CoverBottomFadeMode) || 'none'
  );
  const [bottomFadeColor, setBottomFadeColor] = useState<string>(
    folder?.coverBottomFadeColor || '#FFFFFF'
  );
  const [bottomFadeHeight, setBottomFadeHeight] = useState<number>(
    typeof folder?.coverBottomFadeHeight === 'number' ? folder.coverBottomFadeHeight : 48
  );
  const [heroTextColor, setHeroTextColor] = useState<string>(
    folder?.coverHeroTextColor || ''
  );

  const [activeTab, setActiveTab] = useState<'position' | 'texts' | 'layout' | 'effects' | 'photos'>('position');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Drag-to-reposition state
  const dragStateRef = useRef<{
    startX: number;
    startY: number;
    origPosX: number;
    origPosY: number;
    rectW: number;
    rectH: number;
  } | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const availableImages = useMemo(
    () => collectNestedFolderImages(String(folder?.id || ''), allCollections),
    [folder?.id, allCollections]
  );

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!image) return;
    e.preventDefault();
    const rect = e.currentTarget.getBoundingClientRect();
    dragStateRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origPosX: posX,
      origPosY: posY,
      rectW: Math.max(1, rect.width),
      rectH: Math.max(1, rect.height),
    };
    setIsDragging(true);
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragStateRef.current;
    if (!d) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    const sens = zoom > 105 ? 105 : 135;
    const nextX = Math.max(0, Math.min(100, d.origPosX - (dx / d.rectW) * sens));
    const nextY = Math.max(0, Math.min(100, d.origPosY - (dy / d.rectH) * sens));
    setPosX(Math.round(nextX * 10) / 10);
    setPosY(Math.round(nextY * 10) / 10);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStateRef.current) {
      dragStateRef.current = null;
      setIsDragging(false);
      e.currentTarget.releasePointerCapture?.(e.pointerId);
    }
  };

  const handleUploadCustomImage = async (file: File) => {
    if (!file) return;
    setUploading(true);
    setErrorMsg(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const headers: Record<string, string> = {};
      if (userProfile?.uid || user?.uid) headers['x-user-id'] = String(userProfile?.uid || user?.uid);
      if (userProfile?.email || user?.email) headers['x-user-email'] = String(userProfile?.email || user?.email);

      const res = await fetch('/api/upload', {
        method: 'POST',
        headers,
        body: formData,
      });
      const data = await res.json();
      if (!res.ok || !data?.url) {
        throw new Error(data?.error || 'Falha ao enviar imagem.');
      }
      setImage(String(data.url));
      setPosX(50);
      setPosY(50);
      setZoom(100);
      setActiveTab('position');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Não foi possível enviar a imagem.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleAddExtraText = () => {
    setExtraTexts((prev) => [
      ...prev,
      {
        id: `ftxt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        text: '',
        fontFamily: '',
        sizeDesktop: 16,
        sizeMobile: 13,
        weight: 'normal',
        uppercase: false,
        italic: false,
      },
    ]);
  };

  const handleUpdateExtraText = (id: string, patch: Partial<FolderCoverExtraText>) => {
    setExtraTexts((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  };

  const handleDeleteExtraText = (id: string) => {
    setExtraTexts((prev) => prev.filter((t) => t.id !== id));
  };

  const handleSelectLayout = (layoutId: FolderCoverLayoutId) => {
    setCoverLayout(layoutId);
    if (layoutId === 'editorial') {
      if (!bgColor || bgColor === '#DFCF95') setBgColor('#FFFFFF');
      if (!textColor || textColor === '#3B4728') setTextColor('#4A4A4A');
      setOverlayOpacity(0);
    } else if (layoutId === 'dividida') {
      if (!bgColor || bgColor === '#FFFFFF') setBgColor('#DFCF95');
      if (!textColor || textColor === '#4A4A4A') setTextColor('#3B4728');
      setOverlayOpacity(0);
    } else if (layoutId === 'passepartout_duplo') {
      setBgColor('#FAF8F4');
      setTextColor('#24221F');
      setOverlayOpacity(0);
      if (!coverTitleFont || coverTitleFont === 'Poppins') {
        setCoverTitleFont('Cormorant Garamond');
      }
    } else if (layoutId === 'assinatura_script') {
      setCoverTitleFont('Alex Brush');
      if (!coverEyebrow.trim()) setCoverEyebrow('FOTOGRAFIA ARTÍSTICA');
      setTitleSizeDesktop(82);
      setTitleSizeMobile(46);
      setOverlayOpacity(20);
    } else if (layoutId === 'moldura_fina') {
      setCoverTitleFont('Cormorant Garamond');
      if (!coverEyebrow.trim()) setCoverEyebrow('FOTOGRAFIA EDITORIAL');
      setOverlayOpacity(25);
    } else if (layoutId === 'atelier_central') {
      setCoverTitleFont('Montserrat');
      setOverlayOpacity(22);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setErrorMsg(null);
    try {
      await onSave(String(folder.id), {
        image,
        title: title.trim() || folder?.title || 'Pasta',
        coverTitle: coverTitle.trim(),
        date: date.trim(),
        coverDateText: coverDateText.trim(),
        showTitleOnCover,
        showDateOnCover,
        coverLayout,
        coverPhotoSide,
        coverEyebrow: coverEyebrow.trim(),
        coverFontFamily,
        coverTitleFont,
        coverDateFont,
        coverTitleSizeDesktop: titleSizeDesktop,
        coverTitleSizeMobile: titleSizeMobile,
        coverDateSizeDesktop: dateSizeDesktop,
        coverDateSizeMobile: dateSizeMobile,
        coverTitleLetterSpacing: titleLetterSpacing,
        coverExtraTexts: extraTexts,
        coverPositionX: Math.round(posX),
        coverPositionY: Math.round(posY),
        coverZoom: Math.round(zoom),
        coverFullScreen: fullScreen,
        coverFullScreenMargin: fullScreen ? fullScreenMargin : 0,
        coverFullScreenFrameColor: fullScreenFrameColor,
        coverEffect,
        coverEffectIntensity,
        coverGrainEnabled: grainEnabled,
        coverGrainIntensity: grainIntensity,
        coverBgColor: bgColor,
        coverTextColor: textColor,
        coverOverlayOpacity: overlayOpacity,
        coverBottomFadeMode: bottomFadeMode,
        coverBottomFadeColor: bottomFadeColor,
        coverBottomFadeHeight: bottomFadeHeight,
        coverHeroTextColor: heroTextColor,
      });
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Erro ao salvar capa da pasta.');
    } finally {
      setSaving(false);
    }
  };

  const grainAlpha = Math.min(0.45, Math.max(0.05, (grainIntensity / 100) * 0.42));
  const displayTitle = coverTitle.trim() || title.trim() || folder?.title || 'Pasta';
  const displayDate = coverDateText.trim() || date.trim();
  const titleFontStack = resolveFontStack(coverTitleFont || coverFontFamily);
  const dateFontStack = resolveFontStack(coverDateFont || coverFontFamily);
  const previewTitlePx = Math.max(16, Math.min(44, Math.round(titleSizeDesktop * 0.56)));
  const previewDatePx = Math.max(9, Math.min(18, Math.round(dateSizeDesktop * 0.72)));

  const renderPreviewImage = () => (
    <>
      {image ? (
        <>
          <img
            src={image}
            alt=""
            draggable={false}
            className="w-full h-full object-cover pointer-events-none"
            style={{
              objectPosition: `${posX}% ${posY}%`,
              transform: zoom > 100 ? `scale(${(zoom / 100).toFixed(2)})` : undefined,
              transformOrigin: `${posX}% ${posY}%`,
              filter:
                coverEffect === 'bw_to_color'
                  ? 'grayscale(100%) contrast(1.06)'
                  : coverEffect === 'film_grain'
                  ? 'contrast(1.05) sepia(0.08)'
                  : undefined,
            }}
            referrerPolicy="no-referrer"
          />
          {(grainEnabled || coverEffect === 'film_grain') && (
            <div
              className="absolute inset-0 pointer-events-none mix-blend-overlay"
              style={{
                backgroundImage: FILM_GRAIN_OVERLAY_URI,
                opacity: grainEnabled ? grainAlpha : 0.16,
              }}
            />
          )}
          {(() => {
            const fadeHex = resolveCoverBottomFadeColor({
              mode: bottomFadeMode,
              customColor: bottomFadeColor,
              pageBgColor: '#FAFAFA',
            });
            if (!fadeHex) return null;
            return (
              <div
                aria-hidden="true"
                className="absolute inset-x-0 -bottom-[1px] pointer-events-none z-10"
                style={{
                  height: `${Math.min(85, Math.max(15, bottomFadeHeight))}%`,
                  background: buildCoverBottomFadeGradient(fadeHex),
                }}
              />
            );
          })()}
        </>
      ) : (
        <div className="w-full h-full flex items-center justify-center bg-zinc-800 text-zinc-400 text-xs px-4 text-center">
          Escolha uma foto abaixo para a capa da pasta
        </div>
      )}
    </>
  );

  return (
    <div
      className="fixed inset-0 bg-black/65 z-[2100] flex items-center justify-center p-3 sm:p-5 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl border border-gray-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 sm:px-6 py-3.5 border-b border-gray-100 shrink-0">
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-bold text-gray-900 truncate">
              Capa da Pasta: {folder?.title}
            </h2>
            <p className="text-[11px] sm:text-xs text-gray-500">
              Mesmas personalizações da capa da galeria: arraste para reposicionar, fontes, 12 layouts, efeitos e grão.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-700 rounded-full p-1.5 hover:bg-gray-100 transition-colors cursor-pointer shrink-0"
            aria-label="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Live Interactive Preview */}
        <div className="px-5 sm:px-6 pt-3.5 pb-3 bg-gray-50 border-b border-gray-100 shrink-0">
          <div
            className="w-full rounded-xl overflow-hidden shadow-md border border-gray-200 select-none"
            style={
              fullScreen && fullScreenMargin > 0
                ? {
                    padding: `${Math.min(18, Math.round(fullScreenMargin * 0.45))}px`,
                    backgroundColor: fullScreenFrameColor,
                  }
                : undefined
            }
          >
            <div className="relative w-full aspect-[16/7] max-h-[250px] overflow-hidden bg-zinc-200 rounded-lg">
              {coverLayout === 'editorial' ? (
                <div className="w-full h-full grid grid-cols-2">
                  <div
                    className={`relative overflow-hidden h-full ${coverPhotoSide === 'right' ? 'order-2' : 'order-1'} ${
                      image ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : ''
                    }`}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={handlePointerUp}
                  >
                    {renderPreviewImage()}
                  </div>
                  <div
                    className={`flex flex-col justify-center px-6 sm:px-10 ${coverPhotoSide === 'right' ? 'order-1' : 'order-2'}`}
                    style={{ backgroundColor: bgColor, color: textColor }}
                  >
                    {coverEyebrow.trim() && (
                      <span
                        className="text-[9px] sm:text-[10px] tracking-[0.22em] uppercase opacity-70 mb-1.5"
                        style={{ fontFamily: dateFontStack }}
                      >
                        {coverEyebrow}
                      </span>
                    )}
                    {showTitleOnCover && (
                      <div
                        className="font-light leading-tight truncate"
                        style={{
                          fontFamily: titleFontStack,
                          fontSize: `${previewTitlePx}px`,
                          letterSpacing: titleLetterSpacing,
                        }}
                      >
                        {displayTitle}
                      </div>
                    )}
                    {showDateOnCover && displayDate && (
                      <span
                        className="tracking-[0.2em] uppercase opacity-65 mt-2"
                        style={{ fontFamily: dateFontStack, fontSize: `${Math.max(8, previewDatePx - 1)}px` }}
                      >
                        {displayDate}
                      </span>
                    )}
                    {extraTexts.map((ex) =>
                      ex.text?.trim() ? (
                        <span
                          key={ex.id}
                          className={`mt-1 opacity-80 truncate ${ex.uppercase ? 'uppercase tracking-wider' : ''} ${
                            ex.italic ? 'italic' : ''
                          } ${ex.weight === 'bold' ? 'font-bold' : ''}`}
                          style={{
                            fontFamily: resolveFontStack(ex.fontFamily || coverFontFamily),
                            fontSize: `${Math.max(9, Math.round(ex.sizeDesktop * 0.6))}px`,
                          }}
                        >
                          {ex.text}
                        </span>
                      ) : null
                    )}
                  </div>
                </div>
              ) : coverLayout === 'dividida' ? (
                <div className="w-full h-full grid grid-cols-2">
                  <div
                    className="flex flex-col justify-between p-5 sm:p-7"
                    style={{ backgroundColor: bgColor || '#DFCF95', color: textColor || '#3B4728' }}
                  >
                    <div className="flex justify-end">
                      {showDateOnCover && displayDate && (
                        <span
                          className="tracking-[0.14em] uppercase opacity-90"
                          style={{ fontFamily: dateFontStack, fontSize: `${Math.max(8, previewDatePx - 1)}px` }}
                        >
                          {displayDate}
                        </span>
                      )}
                    </div>
                    <div>
                      {showTitleOnCover && (
                        <div
                          className="uppercase leading-[0.98] truncate"
                          style={{
                            fontFamily: titleFontStack,
                            fontSize: `${previewTitlePx}px`,
                            letterSpacing: titleLetterSpacing,
                          }}
                        >
                          {displayTitle}
                        </div>
                      )}
                    </div>
                  </div>
                  <div
                    className={`relative overflow-hidden h-full ${image ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : ''}`}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={handlePointerUp}
                  >
                    {renderPreviewImage()}
                  </div>
                </div>
              ) : coverLayout === 'passepartout_duplo' ? (
                <div
                  className="w-full h-full grid grid-cols-2 p-3 gap-3"
                  style={{ backgroundColor: bgColor || '#FAF8F4', color: textColor || '#24221F' }}
                >
                  <div className="border border-black/10 flex flex-col items-center justify-center text-center px-3 py-2">
                    {(userProfile?.photoURL || userProfile?.avatar_url || image) && (
                      <img
                        src={userProfile?.photoURL || userProfile?.avatar_url || image || ''}
                        alt=""
                        className="w-6 h-6 rounded-xs object-cover mb-1.5 border border-black/10"
                        referrerPolicy="no-referrer"
                      />
                    )}
                    {(coverEyebrow.trim() || userProfile?.studioName) && (
                      <span
                        className="text-[7px] uppercase tracking-[0.2em] opacity-65 mb-1 truncate max-w-full"
                        style={{ fontFamily: dateFontStack }}
                      >
                        {coverEyebrow.trim() || userProfile?.studioName}
                      </span>
                    )}
                    {showTitleOnCover && (
                      <div
                        className="leading-tight truncate max-w-full"
                        style={{
                          fontFamily: titleFontStack,
                          fontSize: `${Math.max(15, Math.min(28, previewTitlePx * 0.72))}px`,
                          letterSpacing: titleLetterSpacing,
                        }}
                      >
                        {displayTitle}
                      </div>
                    )}
                    {showDateOnCover && displayDate && (
                      <span
                        className="text-[8px] uppercase tracking-[0.2em] opacity-60 mt-1"
                        style={{ fontFamily: dateFontStack }}
                      >
                        {displayDate}
                      </span>
                    )}
                    <span className="mt-2.5 px-3 py-1 bg-[#8E7B52] text-white text-[7px] uppercase tracking-[0.2em]">
                      VER GALERIA
                    </span>
                  </div>
                  <div
                    className={`relative overflow-hidden h-full ${image ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : ''}`}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={handlePointerUp}
                  >
                    {renderPreviewImage()}
                  </div>
                </div>
              ) : (
                <div
                  className={`relative w-full h-full overflow-hidden ${image ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : ''}`}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                >
                  {renderPreviewImage()}
                  {image && (
                    <div
                      className="absolute inset-0 pointer-events-none"
                      style={{
                        background: `linear-gradient(to bottom, rgba(0,0,0,${((overlayOpacity * 0.6) / 100).toFixed(2)}) 0%, rgba(0,0,0,${((overlayOpacity * 1.0) / 100).toFixed(2)}) 50%, rgba(0,0,0,${Math.min(0.86, (overlayOpacity * 1.45) / 100).toFixed(2)}) 100%)`,
                      }}
                    />
                  )}
                  {!['moldura_fina', 'atelier_central', 'assinatura_script'].includes(coverLayout) && (
                    <div
                      className={`absolute inset-0 z-20 flex flex-col pointer-events-none p-5 sm:p-8 ${
                        coverLayout === 'left-aligned'
                          ? 'items-start justify-center text-left'
                          : coverLayout === 'novela'
                          ? 'items-center justify-end text-center pb-6'
                          : coverLayout === 'diario'
                          ? 'items-start justify-end text-left'
                          : coverLayout === 'selo'
                          ? 'items-end justify-start text-right'
                          : 'items-center justify-center text-center'
                      }`}
                    >
                      <div
                        style={heroTextColor ? { color: heroTextColor } : undefined}
                        className={`flex flex-col max-w-full ${
                          coverLayout === 'left-aligned' || coverLayout === 'diario'
                            ? 'items-start text-left'
                            : coverLayout === 'selo'
                            ? 'items-end text-right bg-white/10 backdrop-blur-md p-3 border border-white/25'
                            : coverLayout === 'moldura'
                            ? 'items-center text-center border-2 border-white/40 px-5 py-4 backdrop-blur-xs'
                            : coverLayout === 'faixa'
                            ? 'items-center text-center w-full bg-black/35 py-3 px-4 backdrop-blur-xs'
                            : 'items-center text-center'
                        }`}
                      >
                        {coverLayout === 'divisor' && <div className="w-8 h-0.5 bg-current opacity-70 mb-2" />}
                        {coverEyebrow.trim() && (
                          <span
                            className={`text-[9px] tracking-[0.22em] uppercase mb-1 ${heroTextColor ? 'opacity-80' : 'text-white/80'}`}
                            style={{ fontFamily: dateFontStack }}
                          >
                            {coverEyebrow}
                          </span>
                        )}
                        {showTitleOnCover && (
                          <div
                            className={`leading-[1.1] ${
                              coverLayout === 'novela' ? 'uppercase' : ''
                            } ${
                              coverLayout === 'diario'
                                ? `font-light ${heroTextColor ? '' : 'text-white'}`
                                : coverLayout === 'contorno'
                                ? 'font-bold text-transparent [-webkit-text-stroke:1px_currentColor]'
                                : `font-bold ${heroTextColor ? '' : 'text-white'}`
                            }`}
                            style={{
                              fontFamily: titleFontStack,
                              fontSize: `${previewTitlePx}px`,
                              letterSpacing: titleLetterSpacing,
                              ...(heroTextColor ? { color: heroTextColor } : {}),
                            }}
                          >
                            {displayTitle}
                          </div>
                        )}
                        {showDateOnCover && displayDate && (
                          <div
                            className={`text-white/90 mt-1 ${
                              coverLayout === 'novela'
                                ? 'tracking-[0.2em] uppercase'
                                : coverLayout === 'vintage'
                                ? 'border-y border-white/35 py-0.5 px-3 italic'
                                : coverLayout === 'diario'
                                ? 'font-mono opacity-80'
                                : ''
                            }`}
                            style={{ fontFamily: dateFontStack, fontSize: `${previewDatePx}px` }}
                          >
                            {displayDate}
                          </div>
                        )}
                        {extraTexts.map((ex) =>
                          ex.text?.trim() ? (
                            <div
                              key={ex.id}
                              className={`text-white/90 mt-1 ${ex.uppercase ? 'uppercase tracking-wider' : ''} ${
                                ex.italic ? 'italic' : ''
                              } ${ex.weight === 'bold' ? 'font-bold' : ''}`}
                              style={{
                                fontFamily: resolveFontStack(ex.fontFamily || coverFontFamily),
                                fontSize: `${Math.max(9, Math.round(ex.sizeDesktop * 0.62))}px`,
                              }}
                            >
                              {ex.text}
                            </div>
                          ) : null
                        )}
                        {coverLayout === 'divisor' && <div className="w-8 h-0.5 bg-white/70 mt-2" />}
                      </div>
                    </div>
                  )}
                  {coverLayout === 'moldura_fina' && (
                    <div className="absolute inset-0 z-20 p-3 pointer-events-none flex flex-col justify-between items-center text-white">
                      <div className="absolute inset-2.5 border border-white/60 pointer-events-none" />
                      <span
                        className="text-[7px] tracking-[0.26em] uppercase opacity-85 pt-2"
                        style={{ fontFamily: dateFontStack }}
                      >
                        {coverEyebrow.trim() || userProfile?.studioName || 'FOTOGRAFIA'}
                      </span>
                      <div className="text-center pb-2 space-y-1">
                        {showTitleOnCover && (
                          <div
                            className="font-normal leading-tight"
                            style={{ fontFamily: titleFontStack, fontSize: `${previewTitlePx}px` }}
                          >
                            {displayTitle}
                          </div>
                        )}
                        {showDateOnCover && displayDate && (
                          <div
                            className="text-[8px] tracking-[0.22em] uppercase opacity-85"
                            style={{ fontFamily: dateFontStack }}
                          >
                            {displayDate}
                          </div>
                        )}
                        <div className="pt-1.5 flex flex-col items-center gap-1">
                          <span className="text-[7px] tracking-[0.24em] uppercase opacity-90">VER GALERIA</span>
                          <span className="w-8 h-px bg-white/75" />
                        </div>
                      </div>
                    </div>
                  )}
                  {coverLayout === 'atelier_central' && (
                    <div className="absolute inset-0 z-20 p-4 pointer-events-none flex flex-col items-center justify-between text-white">
                      <div />
                      <div className="flex flex-col items-center text-center gap-2">
                        {showTitleOnCover && (
                          <div
                            className="font-bold uppercase tracking-[0.14em] leading-none"
                            style={{ fontFamily: titleFontStack, fontSize: `${Math.max(15, previewTitlePx * 0.78)}px` }}
                          >
                            {displayTitle}
                          </div>
                        )}
                        <span className="px-3 py-1 border border-white/70 text-[7px] uppercase tracking-[0.22em]">
                          VER GALERIA
                        </span>
                      </div>
                      <span
                        className="text-[8px] font-light tracking-[0.26em] uppercase opacity-85 pb-1"
                        style={{ fontFamily: dateFontStack }}
                      >
                        {coverEyebrow.trim() || userProfile?.studioName || ''}
                      </span>
                    </div>
                  )}
                  {coverLayout === 'assinatura_script' && (
                    <div className="absolute inset-0 z-20 p-4 pointer-events-none flex flex-col items-center justify-center text-center text-white">
                      {showTitleOnCover && (
                        <div
                          className="font-normal leading-[0.98] drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]"
                          style={{
                            fontFamily: coverTitleFont ? titleFontStack : "'Alex Brush', cursive",
                            fontSize: `${Math.min(54, Math.max(28, previewTitlePx * 1.18))}px`,
                          }}
                        >
                          {displayTitle}
                        </div>
                      )}
                      <span
                        className="mt-1 text-[8px] tracking-[0.32em] uppercase text-white/95 drop-shadow-[0_1px_6px_rgba(0,0,0,0.55)]"
                        style={{ fontFamily: dateFontStack }}
                      >
                        {coverEyebrow.trim() || 'FOTOGRAFIA ARTÍSTICA'}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {image && (
                <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded-full bg-black/60 text-white text-[10px] font-medium backdrop-blur-xs flex items-center gap-1 pointer-events-none">
                  <Move className="w-3 h-3" />
                  <span>
                    {Math.round(posX)}% · {Math.round(posY)}%
                    {zoom > 100 ? ` · ${Math.round(zoom)}%` : ''}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1 px-5 sm:px-6 pt-2.5 border-b border-gray-100 shrink-0 overflow-x-auto">
          {[
            { id: 'position', label: 'Posição & Tela', icon: <Move className="w-3.5 h-3.5" /> },
            { id: 'texts', label: 'Textos & Fontes', icon: <Type className="w-3.5 h-3.5" /> },
            { id: 'layout', label: 'Layout (12)', icon: <Layout className="w-3.5 h-3.5" /> },
            { id: 'effects', label: 'Efeitos & Grão', icon: <Sparkles className="w-3.5 h-3.5" /> },
            { id: 'photos', label: `Fotos (${availableImages.length})`, icon: <ImageIcon className="w-3.5 h-3.5" /> },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-3 py-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                activeTab === tab.id
                  ? 'border-[#D05634] text-[#D05634]'
                  : 'border-transparent text-gray-500 hover:text-gray-800'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Scrollable Tab Body */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-4 space-y-4">
          {errorMsg && (
            <div className="px-3.5 py-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
              {errorMsg}
            </div>
          )}

          {activeTab === 'position' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleUploadCustomImage(f);
                  }}
                />
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#D05634] hover:bg-[#b84a2b] text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
                >
                  {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                  <span>{uploading ? 'Enviando...' : 'Enviar foto do computador'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPosX(50);
                    setPosY(50);
                    setZoom(100);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 text-xs font-medium transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Centralizar</span>
                </button>
                {image && (
                  <button
                    type="button"
                    onClick={() => setImage(null)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-medium transition-colors cursor-pointer ml-auto"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remover foto</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-xl border border-gray-200 bg-white">
                <label className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-gray-700">Horizontal (X)</span>
                    <span className="text-gray-400 tabular-nums">{Math.round(posX)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={posX}
                    onChange={(e) => setPosX(Number(e.target.value))}
                    className="w-full accent-[#D05634] cursor-pointer"
                  />
                </label>

                <label className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-gray-700">Vertical (Y)</span>
                    <span className="text-gray-400 tabular-nums">{Math.round(posY)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={posY}
                    onChange={(e) => setPosY(Number(e.target.value))}
                    className="w-full accent-[#D05634] cursor-pointer"
                  />
                </label>

                <label className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-gray-700">Zoom</span>
                    <span className="text-gray-400 tabular-nums">{Math.round(zoom)}%</span>
                  </div>
                  <input
                    type="range"
                    min={100}
                    max={200}
                    value={zoom}
                    onChange={(e) => setZoom(Number(e.target.value))}
                    className="w-full accent-[#D05634] cursor-pointer"
                  />
                </label>
              </div>

              {/* Tela Inteira & Moldura Externa */}
              <div className="p-4 rounded-xl border border-gray-200 bg-white space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold text-gray-900">Capa em Tela Inteira (Full-screen)</div>
                    <p className="text-[11px] text-gray-500 mt-0.5">
                      Faz a capa ocupar toda a altura inicial da tela ao abrir o link da pasta.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFullScreen((v) => !v)}
                    className={`w-10 h-6 rounded-full flex items-center px-1 shrink-0 cursor-pointer transition-colors ${
                      fullScreen ? 'bg-[#D05634]' : 'bg-gray-200'
                    }`}
                  >
                    <div
                      className={`w-4 h-4 bg-white rounded-full shadow-xs transition-transform ${
                        fullScreen ? 'translate-x-4' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {fullScreen && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-gray-100">
                    <label className="space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="font-medium text-gray-600">Margem Externa (Moldura)</span>
                        <span className="text-gray-400 tabular-nums">{fullScreenMargin}px</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={48}
                        step={4}
                        value={fullScreenMargin}
                        onChange={(e) => setFullScreenMargin(Number(e.target.value))}
                        className="w-full accent-[#D05634] cursor-pointer"
                      />
                    </label>
                    <label className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-gray-200 text-xs">
                      <span className="text-gray-600 font-medium">Cor da moldura</span>
                      <input
                        type="color"
                        value={fullScreenFrameColor}
                        onChange={(e) => setFullScreenFrameColor(e.target.value)}
                        className="w-6 h-6 rounded border-0 p-0 bg-transparent cursor-pointer"
                      />
                    </label>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'texts' && (
            <div className="space-y-4">
              {/* Fonte Padrão + Subtítulo Superior */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
                    Fonte Padrão da Capa
                  </span>
                  <select
                    value={coverFontFamily}
                    onChange={(e) => setCoverFontFamily(e.target.value)}
                    style={{ fontFamily: resolveFontStack(coverFontFamily) }}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-gray-200 bg-white focus:outline-none focus:border-[#D05634]"
                  >
                    {COVER_FONT_OPTIONS.map((f) => (
                      <option key={f.value} value={f.value} style={{ fontFamily: f.stack }}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
                    Subtítulo Superior (Eyebrow)
                  </span>
                  <input
                    type="text"
                    value={coverEyebrow}
                    onChange={(e) => setCoverEyebrow(e.target.value)}
                    placeholder="Ex.: ÚLTIMA PROVA"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-gray-200 focus:outline-none focus:border-[#D05634]"
                  />
                </label>
              </div>

              {/* Título Principal */}
              {showTitleOnCover ? (
                <div className="p-4 rounded-xl border border-gray-200 bg-gray-50/70 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-gray-800">Título Principal</span>
                    <button
                      type="button"
                      onClick={() => setShowTitleOnCover(false)}
                      className="text-gray-400 hover:text-red-500 p-1 cursor-pointer"
                      title="Ocultar título na capa"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Nome da pasta"
                      className="px-3 py-1.5 text-xs rounded-lg border border-gray-200 bg-white focus:outline-none focus:border-[#D05634]"
                    />
                    <input
                      type="text"
                      value={coverTitle}
                      onChange={(e) => setCoverTitle(e.target.value)}
                      placeholder="Título alternativo na capa (opcional)"
                      className="px-3 py-1.5 text-xs rounded-lg border border-gray-200 bg-white focus:outline-none focus:border-[#D05634]"
                    />
                  </div>
                  <select
                    value={coverTitleFont}
                    onChange={(e) => setCoverTitleFont(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-gray-200 bg-white focus:outline-none focus:border-[#D05634]"
                  >
                    <option value="">Usar fonte padrão ({coverFontFamily})</option>
                    {COVER_FONT_OPTIONS.map((f) => (
                      <option key={f.value} value={f.value}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="flex items-center gap-1 text-gray-600 font-medium">
                          <Monitor className="w-3 h-3" /> Desktop
                        </span>
                        <span className="font-bold text-gray-800 tabular-nums">{titleSizeDesktop}px</span>
                      </div>
                      <input
                        type="range"
                        min={20}
                        max={110}
                        value={titleSizeDesktop}
                        onChange={(e) => setTitleSizeDesktop(Number(e.target.value))}
                        className="w-full accent-[#D05634] cursor-pointer"
                      />
                    </label>
                    <label className="space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="flex items-center gap-1 text-gray-600 font-medium">
                          <Smartphone className="w-3 h-3" /> Mobile
                        </span>
                        <span className="font-bold text-[#D05634] tabular-nums">{titleSizeMobile}px</span>
                      </div>
                      <input
                        type="range"
                        min={14}
                        max={56}
                        value={titleSizeMobile}
                        onChange={(e) => setTitleSizeMobile(Number(e.target.value))}
                        className="w-full accent-[#D05634] cursor-pointer"
                      />
                    </label>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[
                      { label: 'Compacto', val: '-0.02em' },
                      { label: 'Normal', val: '0em' },
                      { label: 'Elegante', val: '0.12em' },
                      { label: 'Amplo', val: '0.32em' },
                    ].map((sp) => (
                      <button
                        key={sp.val}
                        type="button"
                        onClick={() => setTitleLetterSpacing(sp.val)}
                        className={`py-1 rounded-md text-[10px] font-semibold border cursor-pointer ${
                          titleLetterSpacing === sp.val
                            ? 'border-[#D05634] bg-[#FFF0EB] text-[#D05634]'
                            : 'border-gray-200 bg-white text-gray-600'
                        }`}
                      >
                        {sp.label}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowTitleOnCover(true)}
                  className="w-full py-2 rounded-lg border border-dashed border-gray-300 text-xs font-medium text-gray-500 hover:border-[#D05634] hover:text-[#D05634] flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Restaurar Título Principal
                </button>
              )}

              {/* Data / Subtítulo */}
              {showDateOnCover ? (
                <div className="p-4 rounded-xl border border-gray-200 bg-gray-50/70 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-gray-800">Data / Subtítulo</span>
                    <button
                      type="button"
                      onClick={() => setShowDateOnCover(false)}
                      className="text-gray-400 hover:text-red-500 p-1 cursor-pointer"
                      title="Ocultar data na capa"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      placeholder="Ex.: 24 de Agosto de 2026"
                      className="px-3 py-1.5 text-xs rounded-lg border border-gray-200 bg-white focus:outline-none focus:border-[#D05634]"
                    />
                    <input
                      type="text"
                      value={coverDateText}
                      onChange={(e) => setCoverDateText(e.target.value)}
                      placeholder="Texto alternativo na capa (opcional)"
                      className="px-3 py-1.5 text-xs rounded-lg border border-gray-200 bg-white focus:outline-none focus:border-[#D05634]"
                    />
                  </div>
                  <select
                    value={coverDateFont}
                    onChange={(e) => setCoverDateFont(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-gray-200 bg-white focus:outline-none focus:border-[#D05634]"
                  >
                    <option value="">Usar fonte padrão ({coverFontFamily})</option>
                    {COVER_FONT_OPTIONS.map((f) => (
                      <option key={f.value} value={f.value}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="flex items-center gap-1 text-gray-600 font-medium">
                          <Monitor className="w-3 h-3" /> Desktop
                        </span>
                        <span className="font-bold text-gray-800 tabular-nums">{dateSizeDesktop}px</span>
                      </div>
                      <input
                        type="range"
                        min={10}
                        max={48}
                        value={dateSizeDesktop}
                        onChange={(e) => setDateSizeDesktop(Number(e.target.value))}
                        className="w-full accent-[#D05634] cursor-pointer"
                      />
                    </label>
                    <label className="space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="flex items-center gap-1 text-gray-600 font-medium">
                          <Smartphone className="w-3 h-3" /> Mobile
                        </span>
                        <span className="font-bold text-[#D05634] tabular-nums">{dateSizeMobile}px</span>
                      </div>
                      <input
                        type="range"
                        min={10}
                        max={32}
                        value={dateSizeMobile}
                        onChange={(e) => setDateSizeMobile(Number(e.target.value))}
                        className="w-full accent-[#D05634] cursor-pointer"
                      />
                    </label>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowDateOnCover(true)}
                  className="w-full py-2 rounded-lg border border-dashed border-gray-300 text-xs font-medium text-gray-500 hover:border-[#D05634] hover:text-[#D05634] flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Restaurar Data / Subtítulo
                </button>
              )}

              {/* Caixas Extras de Texto */}
              {extraTexts.map((ex, idx) => (
                <div key={ex.id} className="p-3.5 rounded-xl border border-gray-200 bg-gray-50/70 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-gray-800">Texto Extra {idx + 1}</span>
                    <button
                      type="button"
                      onClick={() => handleDeleteExtraText(ex.id)}
                      className="text-gray-400 hover:text-red-500 p-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <input
                    type="text"
                    value={ex.text}
                    onChange={(e) => handleUpdateExtraText(ex.id, { text: e.target.value })}
                    placeholder="Digite o texto..."
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-gray-200 bg-white focus:outline-none focus:border-[#D05634]"
                  />
                  <div className="flex items-center gap-1.5">
                    <select
                      value={ex.fontFamily || ''}
                      onChange={(e) => handleUpdateExtraText(ex.id, { fontFamily: e.target.value })}
                      className="flex-1 px-2 py-1.5 text-xs rounded-lg border border-gray-200 bg-white"
                    >
                      <option value="">Padrão ({coverFontFamily})</option>
                      {COVER_FONT_OPTIONS.map((f) => (
                        <option key={f.value} value={f.value}>
                          {f.value}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateExtraText(ex.id, { weight: ex.weight === 'bold' ? 'normal' : 'bold' })
                      }
                      className={`px-2 py-1 rounded-lg text-xs font-bold border cursor-pointer ${
                        ex.weight === 'bold' ? 'border-[#D05634] bg-[#FFF0EB] text-[#D05634]' : 'border-gray-200 bg-white text-gray-600'
                      }`}
                    >
                      B
                    </button>
                    <button
                      type="button"
                      onClick={() => handleUpdateExtraText(ex.id, { italic: !ex.italic })}
                      className={`px-2 py-1 rounded-lg text-xs italic font-semibold border cursor-pointer ${
                        ex.italic ? 'border-[#D05634] bg-[#FFF0EB] text-[#D05634]' : 'border-gray-200 bg-white text-gray-600'
                      }`}
                    >
                      I
                    </button>
                    <button
                      type="button"
                      onClick={() => handleUpdateExtraText(ex.id, { uppercase: !ex.uppercase })}
                      className={`px-2 py-1 rounded-lg text-[10px] font-bold border cursor-pointer ${
                        ex.uppercase ? 'border-[#D05634] bg-[#FFF0EB] text-[#D05634]' : 'border-gray-200 bg-white text-gray-600'
                      }`}
                    >
                      AA
                    </button>
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={handleAddExtraText}
                className="w-full py-2 px-3 rounded-lg bg-[#FFF0EB] hover:bg-[#ffe3d9] text-[#D05634] border border-[#D05634]/25 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Adicionar Caixa de Texto
              </button>
            </div>
          )}

          {activeTab === 'layout' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {LAYOUT_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectLayout(opt.id)}
                    className={`p-3 rounded-xl border text-center transition-colors cursor-pointer ${
                      coverLayout === opt.id
                        ? 'border-[#D05634] bg-[#FFF0EB] text-[#D05634]'
                        : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    <span className="text-xs font-semibold">{opt.label}</span>
                  </button>
                ))}
              </div>

              {(coverLayout === 'editorial' || coverLayout === 'dividida' || coverLayout === 'passepartout_duplo') && (
                <div className="p-4 rounded-xl border border-gray-200 bg-white space-y-3">
                  {coverLayout === 'editorial' && (
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-xs font-semibold text-gray-700">Lado da Foto</span>
                      <div className="inline-flex rounded-lg border border-gray-200 p-0.5 bg-gray-50">
                        <button
                          type="button"
                          onClick={() => setCoverPhotoSide('left')}
                          className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                            coverPhotoSide === 'left' ? 'bg-[#D05634] text-white' : 'text-gray-500'
                          }`}
                        >
                          Esquerda
                        </button>
                        <button
                          type="button"
                          onClick={() => setCoverPhotoSide('right')}
                          className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                            coverPhotoSide === 'right' ? 'bg-[#D05634] text-white' : 'text-gray-500'
                          }`}
                        >
                          Direita
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2">
                    {(coverLayout === 'dividida' ? SPLIT_PALETTES : EDITORIAL_PALETTES).map((pal) => (
                      <button
                        key={pal.name}
                        type="button"
                        onClick={() => {
                          setBgColor(pal.bg);
                          setTextColor(pal.text);
                        }}
                        className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                          bgColor === pal.bg ? 'ring-2 ring-[#D05634] border-[#D05634]' : 'border-gray-200'
                        }`}
                        style={{ backgroundColor: pal.bg, color: pal.text }}
                      >
                        {pal.name}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <label className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-gray-200 text-xs">
                      <span className="text-gray-600 font-medium">Cor de fundo</span>
                      <input
                        type="color"
                        value={bgColor}
                        onChange={(e) => setBgColor(e.target.value)}
                        className="w-6 h-6 rounded border-0 p-0 bg-transparent cursor-pointer"
                      />
                    </label>
                    <label className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-gray-200 text-xs">
                      <span className="text-gray-600 font-medium">Cor do texto</span>
                      <input
                        type="color"
                        value={textColor}
                        onChange={(e) => setTextColor(e.target.value)}
                        className="w-6 h-6 rounded border-0 p-0 bg-transparent cursor-pointer"
                      />
                    </label>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'effects' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {HERO_EFFECT_OPTIONS.map((opt) => {
                  const isSel = coverEffect === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setCoverEffect(opt.id)}
                      className={`text-left px-3 py-2.5 rounded-xl border transition-all cursor-pointer flex items-start justify-between gap-2 ${
                        isSel
                          ? 'border-[#D05634] bg-[#FFF0EB] text-[#D05634]'
                          : 'border-gray-200 bg-white hover:bg-gray-50 text-gray-800'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold">{opt.label}</div>
                        <div className="text-[10.5px] text-gray-500 mt-0.5 leading-snug">{opt.desc}</div>
                      </div>
                      {isSel && <Check className="w-4 h-4 shrink-0 mt-0.5 text-[#D05634]" />}
                    </button>
                  );
                })}
              </div>

              {coverEffect !== 'none' && (
                <div className="p-3.5 rounded-xl border border-gray-200 bg-white space-y-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
                    Intensidade do Efeito
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['suave', 'medio', 'intenso'] as const).map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setCoverEffectIntensity(lvl)}
                        className={`py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                          coverEffectIntensity === lvl
                            ? 'border-[#D05634] bg-[#FFF0EB] text-[#D05634]'
                            : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                        }`}
                      >
                        {lvl === 'suave' ? 'Suave' : lvl === 'medio' ? 'Médio' : 'Intenso'}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <label className="block p-4 rounded-xl border border-gray-200 bg-white space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="font-semibold text-gray-700">Escurecimento da Capa</span>
                  <span className="text-gray-400 tabular-nums">{overlayOpacity}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={80}
                  step={5}
                  value={overlayOpacity}
                  onChange={(e) => setOverlayOpacity(Number(e.target.value))}
                  className="w-full accent-[#D05634] cursor-pointer"
                />
              </label>

              <div className="p-4 rounded-xl border border-gray-200 bg-white space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold text-gray-900 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#D05634]" />
                      Grão Analógico na Capa (Filme 35mm)
                    </div>
                    <p className="text-[11px] text-gray-500 mt-0.5">
                      Textura sutil em qualquer layout de capa da pasta.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setGrainEnabled((v) => !v)}
                    className={`w-10 h-6 rounded-full flex items-center px-1 shrink-0 cursor-pointer transition-colors ${
                      grainEnabled ? 'bg-[#D05634]' : 'bg-gray-200'
                    }`}
                  >
                    <div
                      className={`w-4 h-4 bg-white rounded-full shadow-xs transition-transform ${
                        grainEnabled ? 'translate-x-4' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
                {grainEnabled && (
                  <label className="block space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="font-medium text-gray-600">Intensidade do grão</span>
                      <span className="text-gray-400 tabular-nums">{grainIntensity}%</span>
                    </div>
                    <input
                      type="range"
                      min={5}
                      max={100}
                      step={5}
                      value={grainIntensity}
                      onChange={(e) => setGrainIntensity(Number(e.target.value))}
                      className="w-full accent-[#D05634] cursor-pointer"
                    />
                  </label>
                )}
              </div>

              <div className="p-4 rounded-xl border border-gray-200 bg-white">
                <CoverBottomFadeControls
                  mode={bottomFadeMode}
                  customColor={bottomFadeColor}
                  heightPct={bottomFadeHeight}
                  pageBgColor="#FAFAFA"
                  heroTextColor={heroTextColor}
                  showHeroTextColorPicker={coverLayout !== 'editorial' && coverLayout !== 'dividida'}
                  onChangeMode={setBottomFadeMode}
                  onChangeCustomColor={setBottomFadeColor}
                  onChangeHeightPct={setBottomFadeHeight}
                  onChangeHeroTextColor={setHeroTextColor}
                />
              </div>
            </div>
          )}

          {activeTab === 'photos' && (
            <div>
              {availableImages.length === 0 ? (
                <div className="py-10 text-center text-gray-400 text-xs flex flex-col items-center gap-2">
                  <ImageIcon className="w-8 h-8 opacity-40" />
                  <p>Não há fotos nas galerias desta pasta ainda. Use a aba &ldquo;Posição & Tela&rdquo; para enviar uma foto.</p>
                </div>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
                  {availableImages.map((url, idx) => {
                    const selected = image === url;
                    return (
                      <button
                        key={`${url}-${idx}`}
                        type="button"
                        onClick={() => {
                          setImage(url);
                          setPosX(50);
                          setPosY(50);
                          setZoom(100);
                          setActiveTab('position');
                        }}
                        className={`relative aspect-square rounded-xl overflow-hidden cursor-pointer border-2 transition-all ${
                          selected
                            ? 'border-[#D05634] ring-2 ring-[#D05634]/30'
                            : 'border-transparent hover:border-gray-300'
                        }`}
                      >
                        <img
                          src={url}
                          alt=""
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                          loading="lazy"
                        />
                        {selected && (
                          <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-[#D05634] text-white flex items-center justify-center shadow">
                            <Check className="w-3 h-3" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-6 py-3.5 border-t border-gray-100 bg-gray-50 flex items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-gray-200 bg-white hover:bg-gray-100 text-xs font-semibold text-gray-700 cursor-pointer transition-colors"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className="px-5 py-2 rounded-xl bg-[#D05634] hover:bg-[#b84a2b] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
            <span>{saving ? 'Salvando...' : 'Salvar capa'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
