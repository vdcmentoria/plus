import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  Check,
  Download,
  Image as ImageIcon,
  Layers,
  Move,
  Palette,
  RefreshCw,
  Sparkles,
  Trash2,
  Type,
  Upload,
  X,
} from 'lucide-react';
import {
  COVER_BLEND_MODES,
  COVER_COLOR_SWATCHES,
  COVER_FOIL_SWATCHES,
  COVER_FONT_PAIRINGS,
  COVER_MATERIALS,
  COVER_STYLE_DEFS,
  CoverBlendMode,
  CoverElementBound,
  CoverElementRole,
  CoverFontPairingId,
  CoverMaterial,
  CoverStyleId,
  PhotobookCoverConfig,
  deriveDefaultMonogram,
  getPageAspectRatio,
} from './photobookTypes';
import {
  loadCorsSafeImage,
  renderCoverFrontToCanvas,
  renderFullWrapCoverToCanvas,
  resolvePhotobookDisplayUrl,
} from './photobookCanvasRenderer';
import { PhotobookThumb } from './PhotobookThumb';
import {
  EDITORIAL_CATEGORY_LABELS,
  EditorialCategory,
  EditorialOrnamentId,
  extractEditorialPaletteFromImage,
  formatCoverTitleForFont,
} from '../../data/editorialCoverPresets';
import { EditorialOrnamentSvg } from '../GalleryCoverArtOverlay';
import { GalleryMusicBarPlayer, GalleryMusicBarPlayerData } from '../GalleryMusicBarPlayer';

export const ORNAMENT_CHOICES: { id: EditorialOrnamentId; label: string }[] = [
  { id: 'none', label: 'Sem adorno' },
  { id: 'vineyard_sketch', label: 'Vinhedo' },
  { id: 'botanical_sprig', label: 'Ramo' },
  { id: 'floral_crown', label: 'Coroa Floral' },
  { id: 'wreath_arcs', label: 'Louros' },
  { id: 'heart_swash', label: 'Coração' },
  { id: 'diamond_crest', label: 'Diamante' },
  { id: 'lotus_crest', label: 'Lótus' },
  { id: 'compass_rings', label: 'Anéis' },
  { id: 'wave_rings', label: 'Ondas' },
  { id: 'perched_bird', label: 'Pássaro' },
  { id: 'tiny_crown', label: 'Coroa' },
  { id: 'cloud_arc', label: 'Nuvem' },
  { id: 'sun_flower', label: 'Girassol' },
  { id: 'hairline_arrow', label: 'Seta' },
  { id: 'crescent_star', label: 'Lua' },
  { id: 'mariana_bouquet', label: 'Buquê Floral' },
  { id: 'olive_branch_sprig', label: 'Oliveira' },
  { id: 'lavender_wildflower', label: 'Lavanda' },
  { id: 'citrus_center_branch', label: 'Ramo Central' },
  { id: 'world_map_outline', label: 'Mapa Mundi' },
  { id: 'peony_line_art', label: 'Peônia' },
  { id: 'starburst_constellation', label: 'Estrelas' },
  { id: 'palm_seagulls', label: 'Palmeiras' },
  { id: 'tree_of_life', label: 'Árvore' },
  { id: 'rose_cluster_fine', label: 'Rosas Ink' },
  { id: 'butterflies_drift', label: 'Borboletas' },
  { id: 'wheat_sparkles', label: 'Trigo' },
  { id: 'travel_trio_icons', label: 'Trio Viagem' },
  { id: 'hot_air_balloon', label: 'Balão' },
  { id: 'monstera_waves', label: 'Costela' },
  { id: 'vintage_key', label: 'Chave' },
  { id: 'twin_leaves_crest', label: 'Folhas Duplas' },
  { id: 'cactus_lightbulb', label: 'Lâmpada' },
  { id: 'lighthouse_banner', label: 'Farol' },
  { id: 'mountain_trio', label: 'Montanhas' },
  { id: 'yarn_heart', label: 'Coração Lã' },
  { id: 'copperplate_flourish', label: 'Arabesco' },
  { id: 'lotus_blossom_color', label: 'Lótus Rosa' },
  { id: 'birds_horizon', label: 'Andorinhas' },
  { id: 'botanical_vine_bloom', label: 'Vinha' },
  { id: 'pastel_bow', label: 'Laço' },
];

interface PhotobookCoverGeneratorProps {
  initialConfig: PhotobookCoverConfig;
  projectImages: string[];
  albumSize: string;
  collection?: any;
  onApply: (config: PhotobookCoverConfig) => void;
  onOpen3D?: (config: PhotobookCoverConfig) => void;
  onClose: () => void;
  musicPlayer?: GalleryMusicBarPlayerData;
}

interface CoverStyleThumbProps {
  styleId: CoverStyleId;
  baseConfig: PhotobookCoverConfig;
  aspectRatio: number;
  collection?: any;
  selected: boolean;
  onClick: () => void;
}

const CoverStyleThumb: React.FC<CoverStyleThumbProps> = ({
  styleId,
  baseConfig,
  aspectRatio,
  collection,
  selected,
  onClick,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const def = COVER_STYLE_DEFS.find((s) => s.id === styleId)!;

  useEffect(() => {
    let active = true;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const w = 280;
    const h = Math.max(180, Math.round(w / Math.max(0.5, Math.min(2, aspectRatio))));
    const previewConfig: PhotobookCoverConfig = {
      ...baseConfig,
      styleId,
      material: def.defaultMaterial,
      coverColor: def.defaultCoverColor,
      foilColor: def.defaultFoilColor,
      textColor: def.defaultTextColor,
      fontPairing: def.defaultFont,
      overlayOpacity: def.defaultOverlay,
      ornamentId: def.defaultOrnament ?? 'none',
    };
    renderCoverFrontToCanvas(canvas, previewConfig, collection, { width: w, height: h }).catch(() => {
      if (!active) return;
    });
    return () => {
      active = false;
    };
  }, [
    styleId,
    baseConfig.photoUrl,
    baseConfig.title,
    baseConfig.dateText,
    baseConfig.monogram,
    baseConfig.subtitle,
    aspectRatio,
    collection,
  ]);

  return (
    <button
      type="button"
      onClick={onClick}
      className={`group text-left rounded-lg overflow-hidden transition-all cursor-pointer ${
        selected
          ? 'bg-[#D4AF37]/15 ring-1 ring-[#D4AF37]/60 shadow-lg'
          : 'bg-white/[0.04] hover:bg-white/[0.08]'
      }`}
    >
      <div className="w-full overflow-hidden bg-[#111] flex items-center justify-center p-2">
        <canvas
          ref={canvasRef}
          className="w-full h-auto block rounded-[2px] shadow-md group-hover:scale-[1.02] transition-transform duration-300"
        />
      </div>
      <div className="px-2.5 py-2 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[11px] font-semibold text-white truncate">{def.name}</div>
          <div className="text-[9px] text-neutral-400 uppercase tracking-[0.14em] truncate">
            {def.inspiration}
          </div>
        </div>
        {selected && <Check className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />}
      </div>
    </button>
  );
};

export const PhotobookCoverGenerator: React.FC<PhotobookCoverGeneratorProps> = ({
  initialConfig,
  projectImages,
  albumSize,
  collection,
  onApply,
  onOpen3D,
  onClose,
  musicPlayer,
}) => {
  const [config, setConfig] = useState<PhotobookCoverConfig>(initialConfig);
  const [previewMode, setPreviewMode] = useState<'front' | 'wrap'>('front');
  const [activeTab, setActiveTab] = useState<'styles' | 'photo' | 'text' | 'material'>('styles');
  const [styleCategory, setStyleCategory] = useState<'all' | EditorialCategory>('all');
  const [isRendering, setIsRendering] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isExtractingColor, setIsExtractingColor] = useState(false);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [logoInfo, setLogoInfo] = useState<string | null>(null);
  const [dragTarget, setDragTarget] = useState<'logo' | 'text' | CoverElementRole | null>(null);
  const [dragModeEnabled, setDragModeEnabled] = useState(true);
  const [snapGuides, setSnapGuides] = useState<{ v: boolean; h: boolean }>({ v: false, h: false });
  const [elementBounds, setElementBounds] = useState<CoverElementBound[]>([]);
  const mainCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageContainerRef = useRef<HTMLDivElement | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const dragOriginRef = useRef<{
    target: 'logo' | 'text' | CoverElementRole;
    startClientX: number;
    startClientY: number;
    startX: number;
    startY: number;
  } | null>(null);

  const handleUploadLogo = async (file: File | undefined | null) => {
    if (!file) return;
    setLogoError(null);
    setLogoInfo(null);
    const nameLower = (file.name || '').toLowerCase();
    const isAllowed =
      file.type === 'image/png' ||
      file.type === 'image/svg+xml' ||
      nameLower.endsWith('.png') ||
      nameLower.endsWith('.svg');
    if (!isAllowed) {
      setLogoError('Envie apenas arquivo PNG (fundo transparente) ou SVG.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setLogoError('O arquivo ultrapassa o limite máximo de 5 MB.');
      return;
    }
    setIsUploadingLogo(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      if (collection?.id) fd.append('collectionId', String(collection.id));
      if (config.logoUrl) fd.append('previousLogoUrl', config.logoUrl);

      const resp = await fetch('/api/photobook/upload-logo', {
        method: 'POST',
        body: fd,
      });
      const data = await resp.json();
      if (!resp.ok || !data?.url) {
        throw new Error(data?.error || 'Falha ao enviar o logo.');
      }
      const savedKb = Math.max(1, Math.round((data.size || 0) / 1024));
      const origKb = Math.max(1, Math.round((data.originalSize || file.size) / 1024));
      setConfig((prev) => ({
        ...prev,
        logoUrl: data.url,
        logoScale: prev.logoScale ?? 0.34,
        logoX: prev.logoX ?? 50,
        logoY: prev.logoY ?? 34,
        logoTint: prev.logoTint ?? 'original',
        ornamentId: 'none',
      }));
      setLogoInfo(`Salvo otimizado: ${savedKb} KB (original ${origKb} KB)`);
    } catch (err: any) {
      setLogoError(err?.message || 'Erro ao salvar logo.');
    } finally {
      setIsUploadingLogo(false);
      if (logoInputRef.current) logoInputRef.current.value = '';
    }
  };

  // Drag logo, grouped text, or decoupled individual elements freely on the cover preview canvas
  // with invisible magnetic center snap guides (x = 50%, y = 50%).
  const handleStagePointerDown = (
    e: React.PointerEvent,
    target: 'logo' | 'text' | CoverElementRole
  ) => {
    if (previewMode !== 'front' || !dragModeEnabled) return;
    e.preventDefault();
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setDragTarget(target);
    let startX = 50;
    let startY = 50;
    if (target === 'logo') {
      startX = config.logoX ?? 50;
      startY = config.logoY ?? 34;
    } else if (target === 'text') {
      startX = config.titleX ?? 50;
      startY = config.identityPositionY ?? 50;
    } else if (target === 'title') {
      startX = config.titleX ?? 50;
      startY = config.titleY ?? 50;
    } else if (target === 'subtitle') {
      startX = config.subtitleX ?? 50;
      startY = config.subtitleY ?? 50;
    } else if (target === 'date') {
      startX = config.dateX ?? 50;
      startY = config.dateY ?? 50;
    } else if (target === 'ornament') {
      startX = config.ornamentX ?? 50;
      startY = config.ornamentY ?? 50;
    } else if (target === 'monogram') {
      startX = config.monogramX ?? 50;
      startY = config.monogramY ?? 50;
    } else if (target === 'decor') {
      startX = config.decorX ?? 50;
      startY = config.decorY ?? 50;
    }
    dragOriginRef.current = {
      target,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startX,
      startY,
    };
  };

  const handleStagePointerMove = (e: React.PointerEvent) => {
    const origin = dragOriginRef.current;
    const canvasEl = mainCanvasRef.current;
    if (!origin || !canvasEl) return;
    const rect = canvasEl.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const dxPct = ((e.clientX - origin.startClientX) / rect.width) * 100;
    const dyPct = ((e.clientY - origin.startClientY) / rect.height) * 100;
    let nextX = Math.max(6, Math.min(94, Number((origin.startX + dxPct).toFixed(1))));
    let nextY = Math.max(6, Math.min(94, Number((origin.startY + dyPct).toFixed(1))));

    // Magnetic center snap (Canva/Photoshop feel — invisible until snapped)
    const SNAP_THRESHOLD = 2.4;
    const snappedV = Math.abs(nextX - 50) <= SNAP_THRESHOLD;
    const snappedH = Math.abs(nextY - 50) <= SNAP_THRESHOLD;
    if (snappedV) nextX = 50;
    if (snappedH) nextY = 50;
    setSnapGuides({ v: snappedV, h: snappedH });

    if (origin.target === 'logo') {
      setConfig((prev) => ({ ...prev, logoX: nextX, logoY: nextY }));
    } else if (origin.target === 'text') {
      setConfig((prev) => ({ ...prev, titleX: nextX, identityPositionY: nextY, titleY: nextY }));
    } else if (origin.target === 'title') {
      setConfig((prev) => ({ ...prev, decoupleElements: true, titleX: nextX, titleY: nextY }));
    } else if (origin.target === 'subtitle') {
      setConfig((prev) => ({ ...prev, decoupleElements: true, subtitleX: nextX, subtitleY: nextY }));
    } else if (origin.target === 'date') {
      setConfig((prev) => ({ ...prev, decoupleElements: true, dateX: nextX, dateY: nextY }));
    } else if (origin.target === 'ornament') {
      setConfig((prev) => ({ ...prev, decoupleElements: true, ornamentX: nextX, ornamentY: nextY }));
    } else if (origin.target === 'monogram') {
      setConfig((prev) => ({ ...prev, decoupleElements: true, monogramX: nextX, monogramY: nextY }));
    } else if (origin.target === 'decor') {
      setConfig((prev) => ({ ...prev, decoupleElements: true, decorX: nextX, decorY: nextY }));
    }
  };

  const handleStagePointerUp = () => {
    dragOriginRef.current = null;
    setDragTarget(null);
    setSnapGuides({ v: false, h: false });
  };

  const handleResetPositions = () => {
    setConfig((prev) => ({
      ...prev,
      titleX: 50,
      titleY: 50,
      subtitleX: 50,
      subtitleY: 50,
      dateX: 50,
      dateY: 50,
      ornamentX: 50,
      ornamentY: 50,
      monogramX: 50,
      monogramY: 50,
      decorX: 50,
      decorY: 50,
      logoX: 50,
      logoY: 34,
      identityPositionY: 50,
    }));
  };

  const hasCustomPositions =
    (config.titleX ?? 50) !== 50 ||
    (config.titleY ?? 50) !== 50 ||
    (config.subtitleX ?? 50) !== 50 ||
    (config.subtitleY ?? 50) !== 50 ||
    (config.dateX ?? 50) !== 50 ||
    (config.dateY ?? 50) !== 50 ||
    (config.ornamentX ?? 50) !== 50 ||
    (config.ornamentY ?? 50) !== 50 ||
    (config.monogramX ?? 50) !== 50 ||
    (config.monogramY ?? 50) !== 50 ||
    (config.decorX ?? 50) !== 50 ||
    (config.decorY ?? 50) !== 50 ||
    (config.identityPositionY ?? 50) !== 50;

  const handleHarvestPhotoColors = async () => {
    if (!config.photoUrl || isExtractingColor) return;
    setIsExtractingColor(true);
    try {
      const img = await loadCorsSafeImage(config.photoUrl, collection);
      if (!img) return;
      const palette = extractEditorialPaletteFromImage(img);
      setConfig((prev) => ({
        ...prev,
        foilColor: palette.accentHex,
        textColor: palette.textHex,
        coverColor:
          prev.styleId === 'vinhedo_botanico' ||
          prev.styleId === 'coroa_floral' ||
          prev.styleId === 'aneis_monograma' ||
          prev.styleId === 'lotus_minimal'
            ? palette.bgTintHex
            : prev.coverColor,
      }));
    } finally {
      setIsExtractingColor(false);
    }
  };

  const pageAspect = useMemo(() => getPageAspectRatio(albumSize), [albumSize]);
  const uniquePhotos = useMemo(
    () => Array.from(new Set(projectImages.filter(Boolean))),
    [projectImages]
  );

  // Live render main cover preview
  useEffect(() => {
    let cancelled = false;
    const canvas = mainCanvasRef.current;
    if (!canvas) return;
    setIsRendering(true);

    const run = async () => {
      try {
        if (document.fonts && document.fonts.ready) {
          await document.fonts.ready;
        }
        if (cancelled) return;
        if (previewMode === 'wrap') {
          setElementBounds([]);
          const panelH = 720;
          const panelW = Math.round(panelH * pageAspect);
          await renderFullWrapCoverToCanvas(canvas, config, collection, {
            panelWidth: panelW,
            panelHeight: panelH,
            spineWidth: Math.round(panelW * 0.14),
          });
        } else {
          const h = 880;
          const w = Math.round(h * pageAspect);
          await renderCoverFrontToCanvas(canvas, config, collection, {
            width: w,
            height: h,
            onElementBounds: (bounds) => {
              if (!cancelled) setElementBounds(bounds);
            },
          });
        }
      } finally {
        if (!cancelled) setIsRendering(false);
      }
    };
    run();
    return () => {
      cancelled = true;
    };
  }, [config, previewMode, pageAspect, collection]);

  const groupedBounds = useMemo(() => {
    if (elementBounds.length === 0) {
      return {
        xPct: config.titleX ?? 50,
        yPct: config.identityPositionY ?? 50,
        wPct: 68,
        hPct: 20,
      };
    }
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const b of elementBounds) {
      minX = Math.min(minX, b.xPct - b.wPct / 2);
      minY = Math.min(minY, b.yPct - b.hPct / 2);
      maxX = Math.max(maxX, b.xPct + b.wPct / 2);
      maxY = Math.max(maxY, b.yPct + b.hPct / 2);
    }
    const pad = 2;
    const x1 = Math.max(2, minX - pad);
    const y1 = Math.max(2, minY - pad);
    const x2 = Math.min(98, maxX + pad);
    const y2 = Math.min(98, maxY + pad);
    return {
      xPct: (x1 + x2) / 2,
      yPct: (y1 + y2) / 2,
      wPct: Math.max(16, x2 - x1),
      hPct: Math.max(10, y2 - y1),
    };
  }, [elementBounds, config.titleX, config.identityPositionY]);

  const handleSelectStyle = (styleId: CoverStyleId) => {
    const def = COVER_STYLE_DEFS.find((s) => s.id === styleId);
    if (!def) return;
    setConfig((prev) => ({
      ...prev,
      styleId,
      material: def.defaultMaterial,
      coverColor: def.defaultCoverColor,
      foilColor: def.defaultFoilColor,
      textColor: def.defaultTextColor,
      fontPairing: def.defaultFont,
      overlayOpacity: def.defaultOverlay,
      ornamentId: def.defaultOrnament ?? 'none',
      secondaryPhotos:
        prev.secondaryPhotos && prev.secondaryPhotos.length >= 2
          ? prev.secondaryPhotos
          : uniquePhotos.filter((u) => u !== prev.photoUrl).slice(0, 2),
    }));
  };

  const handleRandomize = () => {
    const styles = COVER_STYLE_DEFS;
    const nextStyle = styles[Math.floor(Math.random() * styles.length)];
    const nextColor = COVER_COLOR_SWATCHES[Math.floor(Math.random() * COVER_COLOR_SWATCHES.length)];
    const nextFoil = COVER_FOIL_SWATCHES[Math.floor(Math.random() * COVER_FOIL_SWATCHES.length)];
    const nextPhoto =
      uniquePhotos.length > 0
        ? uniquePhotos[Math.floor(Math.random() * uniquePhotos.length)]
        : config.photoUrl;
    setConfig((prev) => ({
      ...prev,
      styleId: nextStyle.id,
      photoUrl: nextPhoto,
      material: nextStyle.defaultMaterial,
      coverColor: nextColor.hex,
      textColor: nextStyle.id === 'full_bleed_serif' || nextStyle.id === 'vogue_masthead' || nextStyle.id === 'panoramic_wrap'
        ? '#FFFFFF'
        : nextColor.suggestedText,
      foilColor: nextFoil.hex,
      fontPairing: nextStyle.defaultFont,
      overlayOpacity: nextStyle.defaultOverlay,
    }));
  };

  const handleExportPng = async () => {
    setIsExporting(true);
    try {
      const exportCanvas = document.createElement('canvas');
      if (previewMode === 'wrap') {
        const panelH = 1600;
        const panelW = Math.round(panelH * pageAspect);
        await renderFullWrapCoverToCanvas(exportCanvas, config, collection, {
          panelWidth: panelW,
          panelHeight: panelH,
          spineWidth: Math.round(panelW * 0.14),
        });
      } else {
        const h = 1800;
        const w = Math.round(h * pageAspect);
        await renderCoverFrontToCanvas(exportCanvas, config, collection, { width: w, height: h });
      }
      const dataUrl = exportCanvas.toDataURL('image/png');
      const link = document.createElement('a');
      const safeName = (config.title || 'capa-fotolivro').replace(/[^a-z0-9-_]+/gi, '-').toLowerCase();
      link.download = `${safeName}-${previewMode === 'wrap' ? 'capa-aberta' : 'capa-frontal'}.png`;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch {
      // ignore export errors silently
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[160] bg-[#141416] text-white flex flex-col select-none animate-in fade-in duration-200">
      {/* Header */}
      <div className="h-14 px-5 border-b border-white/10 bg-[#1a1a1d] flex items-center justify-between shrink-0 gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-neutral-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            title="Fechar gerador de capa"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold tracking-tight text-white truncate">
              Estúdio de Capa Personalizada
            </h2>
            <p className="text-[10px] text-neutral-400 tracking-[0.16em] uppercase">
              Formato {albumSize} cm · Arte Editorial & Fine Art
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {musicPlayer?.enabled && (
            <>
              <GalleryMusicBarPlayer player={musicPlayer} isDark={true} compact />
              <span className="hidden sm:block w-px h-5 bg-white/10" />
            </>
          )}
          <div className="hidden sm:flex items-center rounded-md bg-white/[0.06] p-0.5">
            <button
              type="button"
              onClick={() => setPreviewMode('front')}
              className={`px-3 py-1 text-[10px] font-semibold uppercase tracking-wider rounded transition-colors cursor-pointer ${
                previewMode === 'front' ? 'bg-white text-black' : 'text-neutral-300 hover:text-white'
              }`}
            >
              Capa Frontal
            </button>
            <button
              type="button"
              onClick={() => setPreviewMode('wrap')}
              className={`px-3 py-1 text-[10px] font-semibold uppercase tracking-wider rounded transition-colors cursor-pointer ${
                previewMode === 'wrap' ? 'bg-white text-black' : 'text-neutral-300 hover:text-white'
              }`}
            >
              Aberta 360°
            </button>
          </div>

          <button
            type="button"
            onClick={handleRandomize}
            className="hidden md:flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider bg-white/[0.06] hover:bg-white/[0.12] rounded-md text-neutral-200 transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Sugerir Arte
          </button>

          <button
            type="button"
            onClick={handleExportPng}
            disabled={isExporting}
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider bg-white/[0.06] hover:bg-white/[0.12] rounded-md text-neutral-200 transition-colors disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> {isExporting ? 'Exportando...' : 'PNG'}
          </button>

          {onOpen3D && (
            <button
              type="button"
              onClick={() => {
                onApply(config);
                onOpen3D(config);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider bg-white/[0.08] hover:bg-white/[0.15] rounded-md text-white transition-colors cursor-pointer"
            >
              <Box className="w-3.5 h-3.5" /> Ver em 3D
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              onApply(config);
              onClose();
            }}
            className="flex items-center gap-1.5 px-4 py-1.5 text-[10px] font-bold uppercase tracking-wider bg-[#D4AF37] hover:bg-[#e0bf53] text-black rounded-md transition-colors cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" /> Aplicar Capa
          </button>
        </div>
      </div>

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        {/* Left Canvas Stage */}
        <div className="flex-1 bg-[radial-gradient(circle_at_50%_40%,#2a2826_0%,#141416_72%)] flex flex-col items-center justify-center p-6 md:p-10 overflow-auto relative">
          <div
            ref={stageContainerRef}
            onPointerMove={handleStagePointerMove}
            onPointerUp={handleStagePointerUp}
            onPointerCancel={handleStagePointerUp}
            className="relative max-w-full max-h-full flex items-center justify-center select-none"
          >
            <canvas
              ref={mainCanvasRef}
              className="max-w-full max-h-[68vh] w-auto h-auto block rounded-[3px] shadow-[0_38px_90px_rgba(0,0,0,0.65),0_12px_28px_rgba(0,0,0,0.5)]"
            />
            {previewMode === 'front' && dragModeEnabled && (
              <div className="absolute inset-0 pointer-events-none">
                {/* Invisible magnetic center snap guides — appear ONLY while snapped during drag */}
                {snapGuides.v && (
                  <div className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-px bg-[#0ab0c4] shadow-[0_0_8px_rgba(10,176,196,0.9)] z-40 pointer-events-none" />
                )}
                {snapGuides.h && (
                  <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-px bg-[#0ab0c4] shadow-[0_0_8px_rgba(10,176,196,0.9)] z-40 pointer-events-none" />
                )}

                {config.logoUrl && (
                  <div
                    onPointerDown={(e) => handleStagePointerDown(e, 'logo')}
                    style={{
                      left: `${config.logoX ?? 50}%`,
                      top: `${config.logoY ?? 34}%`,
                      width: `${Math.max(16, (config.logoScale ?? 0.34) * 100)}%`,
                      height: '18%',
                      transform: 'translate(-50%, -50%)',
                    }}
                    className={`group z-[35] pointer-events-auto absolute rounded cursor-grab active:cursor-grabbing flex items-start justify-center transition-colors ${
                      dragTarget === 'logo'
                        ? 'bg-[#B5944E]/20 ring-1 ring-[#B5944E]'
                        : 'hover:bg-white/10 hover:ring-1 hover:ring-[#B5944E]/75'
                    }`}
                    title="Arraste para mover o logo na capa"
                  >
                    <span
                      className={`mt-1 px-1.5 py-0.5 rounded bg-black/75 text-[8px] font-semibold uppercase tracking-wider text-white/95 flex items-center gap-1 whitespace-nowrap pointer-events-none transition-opacity ${
                        dragTarget === 'logo' ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                      }`}
                    >
                      <Move className="w-2.5 h-2.5" /> Logo
                    </span>
                  </div>
                )}

                {config.decoupleElements ? (
                  <>
                    {elementBounds.map((b, idx) => {
                      const zCls =
                        b.role === 'decor'
                          ? 'z-10'
                          : b.role === 'ornament'
                          ? 'z-20'
                          : b.role === 'title'
                          ? 'z-30'
                          : 'z-[25]';
                      const activeCls =
                        b.role === 'title'
                          ? 'bg-[#0ab0c4]/20 ring-1 ring-[#0ab0c4]'
                          : b.role === 'subtitle'
                          ? 'bg-emerald-400/20 ring-1 ring-emerald-400'
                          : b.role === 'date'
                          ? 'bg-amber-400/20 ring-1 ring-amber-400'
                          : b.role === 'ornament'
                          ? 'bg-[#D4AF37]/22 ring-1 ring-[#D4AF37]'
                          : b.role === 'monogram'
                          ? 'bg-violet-400/20 ring-1 ring-violet-300'
                          : 'bg-rose-400/18 ring-1 ring-rose-300';
                      const hoverCls =
                        b.role === 'title'
                          ? 'hover:bg-white/10 hover:ring-1 hover:ring-[#0ab0c4]/80'
                          : b.role === 'subtitle'
                          ? 'hover:bg-white/10 hover:ring-1 hover:ring-emerald-300/80'
                          : b.role === 'date'
                          ? 'hover:bg-white/10 hover:ring-1 hover:ring-amber-300/80'
                          : b.role === 'ornament'
                          ? 'hover:bg-white/10 hover:ring-1 hover:ring-[#D4AF37]/80'
                          : b.role === 'monogram'
                          ? 'hover:bg-white/10 hover:ring-1 hover:ring-violet-200/80'
                          : 'hover:bg-white/10 hover:ring-1 hover:ring-rose-200/80';
                      const isActive = dragTarget === b.role;
                      const labelInside = b.yPct - b.hPct / 2 < 6;
                      return (
                        <div
                          key={`${b.role}-${idx}`}
                          onPointerDown={(e) => handleStagePointerDown(e, b.role)}
                          style={{
                            left: `${b.xPct}%`,
                            top: `${b.yPct}%`,
                            width: `${b.wPct}%`,
                            height: `${b.hPct}%`,
                            transform: 'translate(-50%, -50%)',
                          }}
                          className={`group ${zCls} pointer-events-auto absolute ${
                            b.shape === 'circle' ? 'rounded-full' : 'rounded'
                          } cursor-grab active:cursor-grabbing transition-colors ${
                            isActive ? activeCls : hoverCls
                          }`}
                          title={`Arraste para mover ${b.label}`}
                        >
                          <span
                            className={`absolute left-1/2 -translate-x-1/2 ${
                              labelInside ? 'top-1' : '-top-5'
                            } px-1.5 py-0.5 rounded bg-black/80 text-[8px] font-semibold uppercase tracking-wider text-white/95 whitespace-nowrap pointer-events-none transition-opacity ${
                              isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                            }`}
                          >
                            {b.label}
                          </span>
                        </div>
                      );
                    })}
                  </>
                ) : (
                  <div
                    onPointerDown={(e) => handleStagePointerDown(e, 'text')}
                    style={{
                      left: `${groupedBounds.xPct}%`,
                      top: `${groupedBounds.yPct}%`,
                      width: `${groupedBounds.wPct}%`,
                      height: `${groupedBounds.hPct}%`,
                      transform: 'translate(-50%, -50%)',
                    }}
                    className={`group z-20 pointer-events-auto absolute rounded cursor-grab active:cursor-grabbing flex items-end justify-center transition-colors ${
                      dragTarget === 'text'
                        ? 'bg-[#0ab0c4]/15 ring-1 ring-[#0ab0c4]'
                        : 'hover:bg-white/5 hover:ring-1 hover:ring-white/30'
                    }`}
                    title="Arraste para mover o texto na capa"
                  >
                    <span
                      className={`mb-1 px-1.5 py-0.5 rounded bg-black/75 text-[8px] font-semibold uppercase tracking-wider text-white/95 flex items-center gap-1 whitespace-nowrap pointer-events-none transition-opacity ${
                        dragTarget === 'text' ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                      }`}
                    >
                      <Move className="w-2.5 h-2.5" /> Texto
                    </span>
                  </div>
                )}
              </div>
            )}
            {isRendering && (
              <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded bg-black/75 text-[10px] uppercase tracking-widest text-neutral-300">
                Atualizando...
              </div>
            )}
          </div>

          <div className="mt-4 flex items-center gap-2.5 flex-wrap justify-center">
            {previewMode === 'front' && (
              <>
                <button
                  type="button"
                  onClick={() => setDragModeEnabled((v) => !v)}
                  className={`px-3 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer ${
                    dragModeEnabled
                      ? 'bg-[#B5944E]/25 text-[#FAF8F5]'
                      : 'bg-white/8 text-neutral-400 hover:text-white'
                  }`}
                >
                  <Move className="w-3 h-3" />
                  {dragModeEnabled ? 'Arrastar ativo' : 'Ativar arrastar'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setConfig((prev) => ({ ...prev, decoupleElements: !prev.decoupleElements }))
                  }
                  className={`px-3 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer ${
                    config.decoupleElements
                      ? 'bg-[#0ab0c4]/25 text-[#A5F3FC] ring-1 ring-[#0ab0c4]/50'
                      : 'bg-white/8 text-neutral-300 hover:text-white'
                  }`}
                  title="Mover Título, Subtítulo, Data, Ornamento, Monograma e Linhas separadamente"
                >
                  <Layers className="w-3 h-3" />
                  {config.decoupleElements ? 'Elementos desacoplados' : 'Desacoplar elementos'}
                </button>
                {hasCustomPositions && (
                  <button
                    type="button"
                    onClick={handleResetPositions}
                    className="px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-white/8 hover:bg-white/15 text-neutral-300 transition-colors cursor-pointer"
                  >
                    Centralizar tudo
                  </button>
                )}
              </>
            )}
            <div className="flex items-center gap-3 text-[10px] uppercase tracking-[0.18em] text-neutral-400">
              <span>{COVER_STYLE_DEFS.find((s) => s.id === config.styleId)?.name}</span>
              <span>·</span>
              <span>{COVER_MATERIALS.find((m) => m.id === config.material)?.label}</span>
              <span>·</span>
              <span>{albumSize} cm</span>
            </div>
          </div>
        </div>

        {/* Right Editorial Inspector */}
        <div className="w-full lg:w-[400px] xl:w-[430px] bg-[#1a1a1d] border-t lg:border-t-0 lg:border-l border-white/10 flex flex-col shrink-0 max-h-[45vh] lg:max-h-full">
          {/* Tabs */}
          <div className="grid grid-cols-4 border-b border-white/10 shrink-0">
            {[
              { id: 'styles' as const, label: 'Estilos', icon: Sparkles },
              { id: 'photo' as const, label: 'Foto', icon: ImageIcon },
              { id: 'text' as const, label: 'Texto', icon: Type },
              { id: 'material' as const, label: 'Acabamento', icon: Palette },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`py-3 flex flex-col items-center gap-1 text-[9px] font-semibold uppercase tracking-wider border-b-2 transition-colors cursor-pointer ${
                    active
                      ? 'border-[#D4AF37] text-white bg-white/[0.03]'
                      : 'border-transparent text-neutral-400 hover:text-neutral-200'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-5 custom-scrollbar">
            {activeTab === 'styles' && (
              <>
                <div className="space-y-3">
                  <p className="text-[11px] text-neutral-400 leading-relaxed">
                    {COVER_STYLE_DEFS.length} artes de capa geradas com sua foto e tipografia editorial — inspiradas em identidades Fine Art (estilo Celso Modeneze).
                  </p>
                  <div className="flex flex-wrap gap-1.5 pb-1">
                    {(['all', 'editorial', 'romantico', 'monograma', 'familia', 'viagem'] as const).map((cat) => {
                      const active = styleCategory === cat;
                      const label =
                        cat === 'all'
                          ? `Todos (${COVER_STYLE_DEFS.length})`
                          : EDITORIAL_CATEGORY_LABELS[cat].split(' ')[0];
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setStyleCategory(cat)}
                          className={`px-2.5 py-1 rounded text-[10px] font-medium transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#D4AF37] text-black'
                              : 'bg-white/[0.06] text-neutral-300 hover:bg-white/[0.12]'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    {COVER_STYLE_DEFS.filter(
                      (def) => styleCategory === 'all' || (def.category || 'editorial') === styleCategory
                    ).map((def) => (
                      <CoverStyleThumb
                        key={def.id}
                        styleId={def.id}
                        baseConfig={config}
                        aspectRatio={pageAspect}
                        collection={collection}
                        selected={config.styleId === def.id}
                        onClick={() => handleSelectStyle(def.id)}
                      />
                    ))}
                  </div>
                </div>
              </>
            )}

            {activeTab === 'photo' && (
              <div className="space-y-5">
                <div>
                  <div className="flex items-center justify-between mb-2.5">
                    <label className="text-[10px] font-semibold uppercase tracking-[0.16em] text-neutral-300">
                      Foto Principal da Capa
                    </label>
                    <span className="text-[10px] text-neutral-500">{uniquePhotos.length} fotos</span>
                  </div>
                  <div className="grid grid-cols-4 gap-2 max-h-64 overflow-y-auto pr-1 custom-scrollbar">
                    {uniquePhotos.map((url, idx) => {
                      const active = config.photoUrl === url;
                      return (
                        <button
                          key={`${url}-${idx}`}
                          type="button"
                          onClick={() => setConfig((prev) => ({ ...prev, photoUrl: url }))}
                          className={`aspect-square rounded overflow-hidden border-2 transition-all cursor-pointer ${
                            active
                              ? 'border-[#D4AF37] ring-1 ring-[#D4AF37]/60'
                              : 'border-transparent hover:border-white/40'
                          }`}
                        >
                          <PhotobookThumb
                            src={url}
                            collection={collection}
                            preferredWidth={320}
                            className="w-full h-full object-cover"
                            alt=""
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>

                {config.styleId === 'triptych_collage' && (
                  <div className="space-y-2 border-t border-white/10 pt-4">
                    <label className="text-[10px] font-semibold uppercase tracking-[0.16em] text-neutral-300 flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-[#D4AF37]" /> Fotos Secundárias (Tríptico)
                    </label>
                    {[0, 1].map((slotIdx) => (
                      <div key={slotIdx}>
                        <div className="text-[9px] text-neutral-500 uppercase mb-1.5">
                          Miniatura {slotIdx + 1}
                        </div>
                        <div className="flex gap-1.5 overflow-x-auto pb-1">
                          {uniquePhotos.slice(0, 18).map((url, idx) => {
                            const active = config.secondaryPhotos?.[slotIdx] === url;
                            return (
                              <button
                                key={`${slotIdx}-${idx}`}
                                type="button"
                                onClick={() =>
                                  setConfig((prev) => {
                                    const next = [...(prev.secondaryPhotos || [])];
                                    next[slotIdx] = url;
                                    return { ...prev, secondaryPhotos: next };
                                  })
                                }
                                className={`w-11 h-11 rounded overflow-hidden border-2 shrink-0 cursor-pointer ${
                                  active ? 'border-[#D4AF37]' : 'border-transparent opacity-70 hover:opacity-100'
                                }`}
                              >
                                <PhotobookThumb
                                  src={url}
                                  collection={collection}
                                  preferredWidth={320}
                                  className="w-full h-full object-cover"
                                  alt=""
                                />
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="space-y-4 border-t border-white/10 pt-4">
                  <div>
                    <div className="flex justify-between text-[10px] uppercase tracking-wider text-neutral-300 mb-1.5">
                      <span>Zoom da Foto</span>
                      <span className="tabular-nums text-neutral-400">{config.photoZoom.toFixed(2)}×</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={2.2}
                      step={0.02}
                      value={config.photoZoom}
                      onChange={(e) => setConfig((prev) => ({ ...prev, photoZoom: Number(e.target.value) }))}
                      className="w-full accent-[#D4AF37]"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[10px] uppercase tracking-wider text-neutral-300 mb-1.5">
                      <span>Enquadramento Horizontal</span>
                      <span className="tabular-nums text-neutral-400">{config.photoFocusX}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={config.photoFocusX}
                      onChange={(e) => setConfig((prev) => ({ ...prev, photoFocusX: Number(e.target.value) }))}
                      className="w-full accent-[#D4AF37]"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[10px] uppercase tracking-wider text-neutral-300 mb-1.5">
                      <span>Enquadramento Vertical</span>
                      <span className="tabular-nums text-neutral-400">{config.photoFocusY}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={config.photoFocusY}
                      onChange={(e) => setConfig((prev) => ({ ...prev, photoFocusY: Number(e.target.value) }))}
                      className="w-full accent-[#D4AF37]"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[10px] uppercase tracking-wider text-neutral-300 mb-1.5">
                      <span>Sombra / Contraste sobre Foto</span>
                      <span className="tabular-nums text-neutral-400">{Math.round(config.overlayOpacity * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={0.85}
                      step={0.02}
                      value={config.overlayOpacity}
                      onChange={(e) => setConfig((prev) => ({ ...prev, overlayOpacity: Number(e.target.value) }))}
                      className="w-full accent-[#D4AF37]"
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'text' && (
              <div className="space-y-4">
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-neutral-400 mb-1.5">
                    Título / Nomes
                  </label>
                  <input
                    type="text"
                    value={config.title}
                    onChange={(e) => {
                      const title = e.target.value;
                      setConfig((prev) => ({
                        ...prev,
                        title,
                        monogram:
                          !prev.monogram || prev.monogram === deriveDefaultMonogram(prev.title)
                            ? deriveDefaultMonogram(title)
                            : prev.monogram,
                      }));
                    }}
                    className="w-full px-3 py-2 rounded-md bg-black/40 border border-white/15 focus:border-[#D4AF37] outline-none text-sm text-white"
                    placeholder="Ex: Ana & Pedro"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-neutral-400 mb-1.5">
                      Subtítulo
                    </label>
                    <input
                      type="text"
                      value={config.subtitle}
                      onChange={(e) => setConfig((prev) => ({ ...prev, subtitle: e.target.value }))}
                      className="w-full px-3 py-2 rounded-md bg-black/40 border border-white/15 focus:border-[#D4AF37] outline-none text-xs text-white"
                      placeholder="EDIÇÃO FINE ART"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-neutral-400 mb-1.5">
                      Data / Local
                    </label>
                    <input
                      type="text"
                      value={config.dateText}
                      onChange={(e) => setConfig((prev) => ({ ...prev, dateText: e.target.value }))}
                      className="w-full px-3 py-2 rounded-md bg-black/40 border border-white/15 focus:border-[#D4AF37] outline-none text-xs text-white"
                      placeholder="18 . 12 . 2026"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-neutral-400 mb-1.5">
                      Monograma
                    </label>
                    <input
                      type="text"
                      maxLength={4}
                      value={config.monogram}
                      onChange={(e) => setConfig((prev) => ({ ...prev, monogram: e.target.value.toUpperCase() }))}
                      className="w-full px-3 py-2 rounded-md bg-black/40 border border-white/15 focus:border-[#D4AF37] outline-none text-xs text-white uppercase tracking-widest text-center"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-neutral-400 mb-1.5">
                      Texto da Lombada
                    </label>
                    <input
                      type="text"
                      value={config.spineText}
                      onChange={(e) => setConfig((prev) => ({ ...prev, spineText: e.target.value }))}
                      className="w-full px-3 py-2 rounded-md bg-black/40 border border-white/15 focus:border-[#D4AF37] outline-none text-xs text-white"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-neutral-400 mb-1.5">
                    Frase da Contracapa
                  </label>
                  <textarea
                    rows={2}
                    value={config.backText}
                    onChange={(e) => setConfig((prev) => ({ ...prev, backText: e.target.value }))}
                    className="w-full px-3 py-2 rounded-md bg-black/40 border border-white/15 focus:border-[#D4AF37] outline-none text-xs text-white resize-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-neutral-400 mb-2">
                    Tipografia Editorial
                  </label>
                  <div className="space-y-1.5">
                    {(Object.keys(COVER_FONT_PAIRINGS) as CoverFontPairingId[]).map((fid) => {
                      const pair = COVER_FONT_PAIRINGS[fid];
                      const active = config.fontPairing === fid;
                      return (
                        <button
                          key={fid}
                          type="button"
                          onClick={() => setConfig((prev) => ({ ...prev, fontPairing: fid }))}
                          className={`w-full px-3 py-2.5 rounded-md text-left flex items-center justify-between transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#D4AF37]/18 text-white'
                              : 'bg-white/[0.04] hover:bg-white/[0.08] text-neutral-300'
                          }`}
                        >
                          <span style={{ fontFamily: pair.display }} className="text-lg leading-none">
                            {formatCoverTitleForFont(config.title || 'Nossa História', pair.display)}
                          </span>
                          <span className="text-[9px] uppercase tracking-wider text-neutral-400">
                            {pair.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="pt-3 border-t border-white/10 space-y-4">
                  <div>
                    <label className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-neutral-400 mb-2">
                      Modo de Mesclagem (Identidade)
                    </label>
                    <select
                      value={config.identityBlendMode || 'normal'}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          identityBlendMode: e.target.value as CoverBlendMode,
                        }))
                      }
                      className="w-full px-3 py-2 rounded-md bg-black/40 border border-white/15 focus:border-[#D4AF37] outline-none text-xs text-white cursor-pointer"
                    >
                      {COVER_BLEND_MODES.map((m) => (
                        <option key={m.id} value={m.id} className="bg-[#1a1a1d] text-white">
                          {m.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-neutral-400 mb-2">
                      Escala do Nome (Manual Editorial)
                    </label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          { id: 'signature', label: 'Assinatura' },
                          { id: 'balanced', label: 'Equilibrado' },
                          { id: 'giant', label: 'Gigante' },
                        ] as const
                      ).map((opt) => {
                        const active = (config.nameScale || 'balanced') === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setConfig((prev) => ({ ...prev, nameScale: opt.id }))}
                            className={`py-2 px-2 rounded-md text-[10px] font-semibold uppercase tracking-wider transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#B5944E]/28 text-[#FAF8F5]'
                                : 'bg-white/[0.05] text-neutral-300 hover:bg-white/[0.1]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-[10px] uppercase tracking-wider text-neutral-300 mb-1.5">
                      <span>Posição Vertical (Área de Respiro)</span>
                      <span className="tabular-nums text-neutral-400">
                        {config.identityPositionY ?? 50}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={15}
                      max={85}
                      step={1}
                      value={config.identityPositionY ?? 50}
                      onChange={(e) =>
                        setConfig((prev) => ({ ...prev, identityPositionY: Number(e.target.value) }))
                      }
                      className="w-full accent-[#B5944E]"
                    />
                    <div className="flex justify-between text-[9px] text-neutral-500 mt-0.5">
                      <span>Topo (Céu)</span>
                      <span>Centro</span>
                      <span>Base</span>
                    </div>
                  </div>
                </div>
                <div className="pt-3 border-t border-white/10 space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-neutral-400">
                      Logo do Casamento (PNG / SVG · máx 5 MB)
                    </label>
                    {config.logoUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          setConfig((prev) => ({ ...prev, logoUrl: undefined }));
                          setLogoInfo(null);
                        }}
                        className="text-[10px] text-red-400 hover:text-red-300 flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" /> Remover
                      </button>
                    )}
                  </div>

                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/png,image/svg+xml,.png,.svg"
                    className="hidden"
                    onChange={(e) => handleUploadLogo(e.target.files?.[0])}
                  />

                  <button
                    type="button"
                    disabled={isUploadingLogo}
                    onClick={() => logoInputRef.current?.click()}
                    className="w-full py-2.5 px-3 rounded-lg bg-white/8 hover:bg-white/14 text-neutral-100 text-[11px] font-medium flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5 text-[#B5944E]" />
                    {isUploadingLogo
                      ? 'Compactando e enviando...'
                      : config.logoUrl
                      ? 'Trocar Logo (PNG ou SVG vazado)'
                      : 'Enviar Logo (PNG ou SVG vazado)'}
                  </button>

                  {logoError && (
                    <p className="text-[10px] text-red-400 leading-snug">{logoError}</p>
                  )}
                  {logoInfo && (
                    <p className="text-[10px] text-emerald-400 leading-snug">{logoInfo}</p>
                  )}

                  {config.logoUrl && (
                    <div className="space-y-3 bg-black/25 rounded-lg p-3">
                      <div className="flex items-center justify-between text-[10px] text-neutral-300">
                        <span>Tamanho do Logo</span>
                        <span className="tabular-nums text-neutral-400">
                          {Math.round((config.logoScale ?? 0.34) * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={12}
                        max={85}
                        value={Math.round((config.logoScale ?? 0.34) * 100)}
                        onChange={(e) =>
                          setConfig((prev) => ({ ...prev, logoScale: Number(e.target.value) / 100 }))
                        }
                        className="w-full accent-[#B5944E]"
                      />

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <div className="flex justify-between text-[9px] text-neutral-400 mb-1">
                            <span>Logo Horizontal</span>
                            <span className="tabular-nums">{Math.round(config.logoX ?? 50)}%</span>
                          </div>
                          <input
                            type="range"
                            min={10}
                            max={90}
                            value={Math.round(config.logoX ?? 50)}
                            onChange={(e) =>
                              setConfig((prev) => ({ ...prev, logoX: Number(e.target.value) }))
                            }
                            className="w-full accent-[#B5944E]"
                          />
                        </div>
                        <div>
                          <div className="flex justify-between text-[9px] text-neutral-400 mb-1">
                            <span>Logo Vertical</span>
                            <span className="tabular-nums">{Math.round(config.logoY ?? 34)}%</span>
                          </div>
                          <input
                            type="range"
                            min={10}
                            max={90}
                            value={Math.round(config.logoY ?? 34)}
                            onChange={(e) =>
                              setConfig((prev) => ({ ...prev, logoY: Number(e.target.value) }))
                            }
                            className="w-full accent-[#B5944E]"
                          />
                        </div>
                      </div>

                      <div>
                        <span className="block text-[9px] uppercase tracking-wider text-neutral-400 mb-1.5">
                          Cor do Logo
                        </span>
                        <div className="grid grid-cols-4 gap-1">
                          {(
                            [
                              { id: 'original', label: 'Original' },
                              { id: 'light', label: 'Branco' },
                              { id: 'dark', label: 'Escuro' },
                              { id: 'foil', label: 'Foil' },
                            ] as const
                          ).map((t) => {
                            const active = (config.logoTint || 'original') === t.id;
                            return (
                              <button
                                key={t.id}
                                type="button"
                                onClick={() => setConfig((prev) => ({ ...prev, logoTint: t.id }))}
                                className={`py-1 rounded text-[10px] font-medium transition-colors cursor-pointer ${
                                  active
                                    ? 'bg-[#B5944E] text-black'
                                    : 'bg-white/6 text-neutral-300 hover:bg-white/12'
                                }`}
                              >
                                {t.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <span className="block text-[9px] uppercase tracking-wider text-neutral-400 mb-1.5">
                          Modo de Mesclagem (Logo)
                        </span>
                        <select
                          value={config.logoBlendMode || 'normal'}
                          onChange={(e) =>
                            setConfig((prev) => ({
                              ...prev,
                              logoBlendMode: e.target.value as CoverBlendMode,
                            }))
                          }
                          className="w-full px-2.5 py-1.5 rounded-md bg-black/40 border border-white/15 focus:border-[#D4AF37] outline-none text-[11px] text-white cursor-pointer"
                        >
                          {COVER_BLEND_MODES.map((m) => (
                            <option key={m.id} value={m.id} className="bg-[#1a1a1d] text-white">
                              {m.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <div>
                      <div className="flex justify-between text-[9px] text-neutral-400 mb-1">
                        <span>Texto Horizontal</span>
                        <span className="tabular-nums">{Math.round(config.titleX ?? 50)}%</span>
                      </div>
                      <input
                        type="range"
                        min={15}
                        max={85}
                        value={Math.round(config.titleX ?? 50)}
                        onChange={(e) =>
                          setConfig((prev) => ({ ...prev, titleX: Number(e.target.value) }))
                        }
                        className="w-full accent-[#B5944E]"
                      />
                    </div>
                    <div className="flex items-end">
                      <button
                        type="button"
                        onClick={() =>
                          setConfig((prev) => ({
                            ...prev,
                            titleX: 50,
                            titleY: 50,
                            identityPositionY: 50,
                            logoX: 50,
                            logoY: 34,
                          }))
                        }
                        className="w-full py-1.5 rounded bg-white/8 hover:bg-white/14 text-[10px] text-neutral-300 cursor-pointer"
                      >
                        Centralizar tudo
                      </button>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-white/10">
                  <label className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-neutral-400 mb-2">
                    Ilustração / Ornamento em Traço Fino
                  </label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {ORNAMENT_CHOICES.map((orn) => {
                      const currentOrn =
                        config.ornamentId ??
                        COVER_STYLE_DEFS.find((s) => s.id === config.styleId)?.defaultOrnament ??
                        'none';
                      const active = currentOrn === orn.id;
                      return (
                        <button
                          key={orn.id}
                          type="button"
                          onClick={() => setConfig((prev) => ({ ...prev, ornamentId: orn.id }))}
                          className={`p-1.5 rounded flex flex-col items-center gap-1 transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#D4AF37]/20 text-[#F5E6CC]'
                              : 'bg-white/[0.04] text-neutral-400 hover:bg-white/[0.09] hover:text-neutral-200'
                          }`}
                        >
                          {orn.id === 'none' ? (
                            <span className="h-6 flex items-center text-[10px] opacity-60">—</span>
                          ) : (
                            <EditorialOrnamentSvg ornamentId={orn.id} className="w-10 h-6" />
                          )}
                          <span className="text-[9px] truncate w-full text-center">{orn.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'material' && (
              <div className="space-y-5">
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-neutral-400 mb-2">
                    Material da Capa
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {COVER_MATERIALS.map((mat) => {
                      const active = config.material === mat.id;
                      return (
                        <button
                          key={mat.id}
                          type="button"
                          onClick={() => setConfig((prev) => ({ ...prev, material: mat.id as CoverMaterial }))}
                          className={`py-2 px-2 rounded-md text-[10px] font-semibold uppercase tracking-wider transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#D4AF37]/22 text-[#F5E6CC]'
                              : 'bg-white/[0.05] text-neutral-300 hover:bg-white/[0.1]'
                          }`}
                        >
                          {mat.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleHarvestPhotoColors}
                  disabled={!config.photoUrl || isExtractingColor}
                  className="w-full py-2.5 px-3 rounded-md bg-[#B5944E]/18 hover:bg-[#B5944E]/28 text-[#FAF8F5] text-[10px] font-semibold uppercase tracking-[0.16em] flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#B5944E]" />
                  {isExtractingColor ? 'Analisando Foto...' : 'Colher Cor da Foto (Paleta Suave)'}
                </button>

                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-neutral-400 mb-2">
                    Cor da Capa
                  </label>
                  <div className="grid grid-cols-5 gap-2">
                    {COVER_COLOR_SWATCHES.map((sw) => {
                      const active = config.coverColor.toLowerCase() === sw.hex.toLowerCase();
                      return (
                        <button
                          key={sw.hex}
                          type="button"
                          title={sw.name}
                          onClick={() =>
                            setConfig((prev) => ({
                              ...prev,
                              coverColor: sw.hex,
                              textColor:
                                prev.styleId === 'full_bleed_serif' ||
                                prev.styleId === 'vogue_masthead' ||
                                prev.styleId === 'panoramic_wrap'
                                  ? '#FFFFFF'
                                  : sw.suggestedText,
                            }))
                          }
                          className={`h-9 rounded-md border-2 transition-transform hover:scale-105 cursor-pointer ${
                            active ? 'border-[#D4AF37] scale-105' : 'border-white/15'
                          }`}
                          style={{ backgroundColor: sw.hex }}
                        />
                      );
                    })}
                  </div>
                  <div className="mt-2.5 flex items-center gap-2">
                    <input
                      type="color"
                      value={config.coverColor}
                      onChange={(e) => setConfig((prev) => ({ ...prev, coverColor: e.target.value }))}
                      className="w-8 h-8 rounded bg-transparent border border-white/20 cursor-pointer"
                    />
                    <span className="text-[11px] font-mono text-neutral-400 uppercase">{config.coverColor}</span>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-neutral-400 mb-2">
                    Hot Stamping / Filete
                  </label>
                  <div className="flex items-center gap-2 flex-wrap">
                    {COVER_FOIL_SWATCHES.map((sw) => {
                      const active = config.foilColor.toLowerCase() === sw.hex.toLowerCase();
                      return (
                        <button
                          key={sw.hex}
                          type="button"
                          title={sw.name}
                          onClick={() => setConfig((prev) => ({ ...prev, foilColor: sw.hex }))}
                          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[10px] transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#D4AF37]/22 text-white'
                              : 'bg-white/[0.05] text-neutral-400 hover:bg-white/[0.1] hover:text-neutral-200'
                          }`}
                        >
                          <span
                            className="w-3 h-3 rounded-full border border-white/20"
                            style={{ backgroundColor: sw.hex }}
                          />
                          {sw.name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-neutral-400 mb-2">
                    Cor da Tipografia
                  </label>
                  <div className="flex items-center gap-2">
                    {['#FFFFFF', '#F5E6CC', '#2B241E', '#141414', '#D4AF37'].map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setConfig((prev) => ({ ...prev, textColor: c }))}
                        className={`w-8 h-8 rounded-md border-2 cursor-pointer ${
                          config.textColor.toLowerCase() === c.toLowerCase()
                            ? 'border-[#D4AF37]'
                            : 'border-white/20'
                        }`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                    <input
                      type="color"
                      value={config.textColor}
                      onChange={(e) => setConfig((prev) => ({ ...prev, textColor: e.target.value }))}
                      className="w-8 h-8 rounded bg-transparent border border-white/20 cursor-pointer"
                    />
                  </div>
                </div>

                <label className="flex items-center justify-between pt-3 border-t border-white/10 cursor-pointer">
                  <div>
                    <span className="block text-xs text-neutral-200">Moldura / Filete na Capa</span>
                    <span className="block text-[10px] text-neutral-500">
                      Desligado por padrão (manual editorial)
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={config.showBorderFrame}
                    onChange={(e) => setConfig((prev) => ({ ...prev, showBorderFrame: e.target.checked }))}
                    className="w-4 h-4 accent-[#B5944E] cursor-pointer"
                  />
                </label>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
