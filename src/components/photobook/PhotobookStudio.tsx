import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  AlertTriangle,
  AlignCenter,
  AlignLeft,
  AlignRight,
  BookOpen,
  Box,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Eye,
  FileArchive,
  Image as ImageIcon,
  Info,
  Layers,
  LayoutGrid,
  Maximize,
  Minimize2,
  Minus,
  Moon,
  Move,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Redo2,
  RefreshCcw,
  RefreshCw,
  RotateCcw,
  Settings,
  Sparkles,
  Star,
  Sun,
  Trash2,
  Type,
  Undo2,
  Wand2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  AlbumFormat,
  BorderStyle,
  COVER_BLEND_MODES,
  COVER_FOIL_SWATCHES,
  COVER_FONT_PAIRINGS,
  COVER_STYLE_DEFS,
  CoverBlendMode,
  CoverFontPairingId,
  CoverMaterial,
  DesignStyleId,
  GapStyle,
  LayoutCell,
  PhotoWeight,
  PhotobookAppearance,
  PhotobookCoverConfig,
  PhotobookPageCaption,
  PhotobookSlotTransform,
  SIZE_OPTIONS,
  buildSmartSpreads,
  createDefaultCoverConfig,
  getBorderWidthPx,
  getGapWidthPx,
  getLayoutCells,
  getLayoutPresetsForCount,
  getPageAspectRatio,
  getPageDimensionsCm,
  getSpreadAspectRatio,
  inferFormatFromSize,
  resolveTitleSpreadIdentity,
} from './photobookTypes';
import {
  DESIGN_STYLE_PRESETS,
  PhotoMeta,
  buildDpSmartSpreads,
  estimateSlotDpi,
  runAlbumPreflight,
  smartMatchPhotosToCells,
  solveOptimalCellsForPhotos,
} from './photobookLayoutEngine';
import {
  renderCoverFrontToCanvas,
  renderSpreadToCanvas,
  resolvePhotobookDisplayUrl,
} from './photobookCanvasRenderer';
import { ORNAMENT_CHOICES, PhotobookCoverGenerator } from './PhotobookCoverGenerator';
import { Photobook3DViewer } from './Photobook3DViewer';
import { Photobook2DPreview } from './Photobook2DPreview';
import { PhotobookThumb } from './PhotobookThumb';
import {
  EVENT_NARRATIVE_GUIDES,
  EditorialOrnamentId,
  EventNarrativeType,
  formatCoverTitleForFont,
  isScriptFontFamily,
} from '../../data/editorialCoverPresets';
import { EditorialOrnamentSvg } from '../GalleryCoverArtOverlay';
import { GalleryMusicBarPlayer, GalleryMusicBarPlayerData } from '../GalleryMusicBarPlayer';

export interface PhotobookStudioProps {
  images: string[];
  onClose: () => void;
  onFinish: () => void;
  collection: any;
  onUpdateCollection?: (id: any, updates: any) => void;
  /** True when opened by client inside public gallery */
  isClientMode?: boolean;
  /** Shared gallery music player shown in studio & cover top bars */
  musicPlayer?: GalleryMusicBarPlayerData;
}

interface HistorySnapshot {
  pages: string[][];
  layouts: Record<number, number>;
  panoSpreads: number[];
  customCells: Record<number, LayoutCell[]>;
  slotTransforms: Record<string, PhotobookSlotTransform>;
}

function cloneCustomCells(cells: Record<number, LayoutCell[]>): Record<number, LayoutCell[]> {
  const out: Record<number, LayoutCell[]> = {};
  Object.keys(cells || {}).forEach((k) => {
    const numKey = Number(k);
    if (Array.isArray(cells[numKey])) {
      out[numKey] = cells[numKey].map((c) => ({ ...c }));
    }
  });
  return out;
}

function cloneSlotTransforms(
  transforms: Record<string, PhotobookSlotTransform>
): Record<string, PhotobookSlotTransform> {
  const out: Record<string, PhotobookSlotTransform> = {};
  Object.keys(transforms || {}).forEach((k) => {
    if (transforms[k]) out[k] = { ...transforms[k] };
  });
  return out;
}

function cloneHistorySnapshot(snap: HistorySnapshot): HistorySnapshot {
  return {
    pages: snap.pages.map((p) => [...p]),
    layouts: { ...snap.layouts },
    panoSpreads: [...snap.panoSpreads],
    customCells: cloneCustomCells(snap.customCells),
    slotTransforms: cloneSlotTransforms(snap.slotTransforms),
  };
}

interface SlotFloatingToolbarProps {
  visible: boolean;
  hasReset: boolean;
  weight: number;
  fit: 'cover' | 'contain';
  onCycleWeight: () => void;
  onToggleFit: () => void;
  onSpanSpread: () => void;
  onZoomIn: () => void;
  onReset: () => void;
  onRemove: () => void;
}

/** Minimalist frosted-white floating toolbar that automatically stacks vertically only when it doesn't fit horizontally */
function SlotFloatingToolbar({
  visible,
  hasReset,
  weight,
  fit,
  onCycleWeight,
  onToggleFit,
  onSpanSpread,
  onZoomIn,
  onReset,
  onRemove,
}: SlotFloatingToolbarProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [vertical, setVertical] = useState(false);

  useEffect(() => {
    const el = ref.current;
    const parent = el?.parentElement;
    if (!parent) return;
    const minHorizontalWidth = hasReset ? 248 : 220;
    const measure = () => {
      setVertical(parent.clientWidth < minHorizontalWidth);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(parent);
    return () => ro.disconnect();
  }, [hasReset]);

  const btnBase =
    'bg-white/82 hover:bg-white/95 active:bg-white text-[#2C2A27] border border-black/12 shadow-[0_2px_8px_rgba(30,29,27,0.12)] backdrop-blur-md rounded-[4px] transition-colors cursor-pointer font-medium whitespace-nowrap';

  return (
    <div
      ref={ref}
      className={`absolute top-1.5 right-1.5 flex gap-1 transition-opacity z-20 ${
        vertical ? 'flex-col items-end' : 'flex-row items-center'
      } ${visible ? 'opacity-100' : 'opacity-0 group-hover/slot:opacity-100'}`}
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        onClick={onCycleWeight}
        className={`${btnBase} px-1.5 py-1 text-[9.5px] leading-none flex items-center gap-0.5`}
        title="Prioridade da foto (tecla S)"
      >
        <Star
          className={`w-2.5 h-2.5 ${
            weight >= 2 ? 'fill-[#9E7B32] text-[#9E7B32]' : 'text-[#4A4640]'
          }`}
        />
        <span>{weight}</span>
      </button>
      <button
        type="button"
        onClick={onToggleFit}
        className={`${btnBase} px-2 py-1 text-[9.5px] leading-none`}
        title="Alternar inteira / preencher (tecla F)"
      >
        {fit === 'contain' ? 'Preencher' : 'Inteira'}
      </button>
      <button
        type="button"
        onClick={onSpanSpread}
        className={`${btnBase} px-2 py-1 text-[9.5px] leading-none flex items-center gap-1`}
        title="Espalhar nas 2 páginas"
      >
        <Maximize className="w-2.5 h-2.5 text-[#3B3833]" />
        <span>2 pág.</span>
      </button>
      <button
        type="button"
        onClick={onZoomIn}
        className={`${btnBase} p-1`}
        title="Aproximar zoom"
      >
        <ZoomIn className="w-3 h-3 text-[#2C2A27]" />
      </button>
      {hasReset && (
        <button
          type="button"
          onClick={onReset}
          className={`${btnBase} p-1`}
          title="Resetar enquadramento"
        >
          <RotateCcw className="w-3 h-3 text-[#2C2A27]" />
        </button>
      )}
      <button
        type="button"
        onClick={onRemove}
        className="bg-white/82 hover:bg-[#8C2D2D] text-[#2C2A27] hover:text-white border border-black/12 hover:border-[#8C2D2D] shadow-[0_2px_8px_rgba(30,29,27,0.12)] backdrop-blur-md rounded-[4px] transition-colors cursor-pointer p-1"
        title="Remover foto (Delete)"
      >
        <X className="w-3 h-3" />
      </button>
    </div>
  );
}

const TEMPLATE_LIBRARY = [
  { id: '1-full', label: 'Página Cheia', category: 'clean', preview: 'full' },
  { id: '2-side', label: 'Lado a Lado', category: 'clean', preview: '2side' },
  { id: '2-big-l', label: 'Destaque Esq.', category: 'editorial', preview: '2bigl' },
  { id: '3-hero-l', label: 'Hero Esq. + 2', category: 'editorial', preview: '3herol' },
  { id: '3-hero-r', label: '2 + Hero Dir.', category: 'editorial', preview: '3heror' },
  { id: '3-cols', label: '3 Colunas', category: 'grid', preview: '3cols' },
  { id: '4-grid', label: 'Grade 2×2', category: 'grid', preview: '4grid' },
  { id: '4-hero-l', label: 'Hero Esq. + 3', category: 'editorial', preview: '4herol' },
  { id: '5-ed-t', label: 'Editorial 2+3', category: 'editorial', preview: '5edt' },
  { id: '6-3x2', label: 'Grade 3×2', category: 'grid', preview: '6grid' },
] as const;

const BG_SWATCHES = ['#FFFFFF', '#F7F4EF', '#EDE6DB', '#E5E7EB', '#27272A', '#141416'];

function ensureEvenPages(pages: string[][]): string[][] {
  if (pages.length === 0) return [[], []];
  if (pages.length % 2 !== 0) return [...pages, []];
  return pages;
}

function isDarkHex(hex: string): boolean {
  const clean = String(hex || '#ffffff').replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.padEnd(6, '0');
  const r = parseInt(full.slice(0, 2), 16) || 0;
  const g = parseInt(full.slice(2, 4), 16) || 0;
  const b = parseInt(full.slice(4, 6), 16) || 0;
  return (r * 299 + g * 587 + b * 114) / 1000 < 128;
}

function MiniCellsThumb({ cells, active }: { cells: LayoutCell[]; active: boolean }) {
  return (
    <div className="relative w-full h-full rounded-[2px] overflow-hidden">
      {cells.map((c, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            left: `calc(${c.x * 100}% + 1.5px)`,
            top: `calc(${c.y * 100}% + 1.5px)`,
            width: `calc(${c.w * 100}% - 3px)`,
            height: `calc(${c.h * 100}% - 3px)`,
          }}
          className={`rounded-[1px] transition-colors ${
            active ? 'bg-[#B5944E]' : 'bg-current opacity-35'
          }`}
        />
      ))}
    </div>
  );
}

function MiniTemplatePreview({ kind }: { kind: string }) {
  const block = 'bg-[#2B2926]/70 rounded-[1.5px]';
  switch (kind) {
    case 'full':
      return <div className={`w-full h-full ${block}`} />;
    case '2side':
      return (
        <div className="w-full h-full grid grid-cols-2 gap-1">
          <div className={block} />
          <div className={block} />
        </div>
      );
    case '2bigl':
      return (
        <div className="w-full h-full grid grid-cols-[2fr_1fr] gap-1">
          <div className={block} />
          <div className={`${block} my-2`} />
        </div>
      );
    case '3herol':
      return (
        <div className="w-full h-full grid grid-cols-[3fr_2fr] grid-rows-2 gap-1">
          <div className={`${block} row-span-2`} />
          <div className={block} />
          <div className={block} />
        </div>
      );
    case '3heror':
      return (
        <div className="w-full h-full grid grid-cols-[2fr_3fr] grid-rows-2 gap-1">
          <div className={block} />
          <div className={`${block} row-span-2`} />
          <div className={block} />
        </div>
      );
    case '3cols':
      return (
        <div className="w-full h-full grid grid-cols-3 gap-1">
          <div className={block} />
          <div className={block} />
          <div className={block} />
        </div>
      );
    case '4grid':
      return (
        <div className="w-full h-full grid grid-cols-2 grid-rows-2 gap-1">
          <div className={block} />
          <div className={block} />
          <div className={block} />
          <div className={block} />
        </div>
      );
    case '4herol':
      return (
        <div className="w-full h-full grid grid-cols-[3fr_2fr] grid-rows-3 gap-1">
          <div className={`${block} row-span-3`} />
          <div className={block} />
          <div className={block} />
          <div className={block} />
        </div>
      );
    case '5edt':
      return (
        <div className="w-full h-full flex flex-col gap-1">
          <div className="flex-1 grid grid-cols-[3fr_2fr] gap-1">
            <div className={block} />
            <div className={block} />
          </div>
          <div className="flex-1 grid grid-cols-3 gap-1">
            <div className={block} />
            <div className={block} />
            <div className={block} />
          </div>
        </div>
      );
    default:
      return (
        <div className="w-full h-full grid grid-cols-3 grid-rows-2 gap-1">
          <div className={block} />
          <div className={block} />
          <div className={block} />
          <div className={block} />
          <div className={block} />
          <div className={block} />
        </div>
      );
  }
}

export const PhotobookStudio: React.FC<PhotobookStudioProps> = ({
  images,
  onClose,
  onFinish,
  collection,
  onUpdateCollection,
  isClientMode = false,
  musicPlayer,
}) => {
  const initialSize =
    collection?.albumSize || collection?.albumSettings?.tamanho || '30x30';
  const initialFormat: AlbumFormat =
    collection?.albumFormat || inferFormatFromSize(initialSize);

  const initialPages: string[][] = (() => {
    if (Array.isArray(collection?.albumPagesObj) && collection.albumPagesObj.length > 0) {
      return ensureEvenPages(
        collection.albumPagesObj.map((p: any) => (Array.isArray(p?.images) ? p.images : []))
      );
    }
    if (Array.isArray(collection?.albumPages) && collection.albumPages.length > 0) {
      return ensureEvenPages(collection.albumPages);
    }
    return [];
  })();

  const hasSavedContent = initialPages.some((p) => p.length > 0);
  const [step, setStep] = useState<'format' | 'templates' | 'editor'>(
    hasSavedContent ? 'editor' : 'format'
  );

  const [albumFormat, setAlbumFormat] = useState<AlbumFormat>(initialFormat);
  const [albumSize, setAlbumSize] = useState<string>(initialSize);

  const [appearance, setAppearance] = useState<PhotobookAppearance>(() => ({
    bgColor: collection?.albumAppearance?.bgColor || '#FFFFFF',
    borderType: (collection?.albumAppearance?.borderType as BorderStyle) || 'Nenhuma',
    borderColor: collection?.albumAppearance?.borderColor || '#E5DFD6',
    gapSize: (collection?.albumAppearance?.gapSize as GapStyle) || 'Fina',
    paddingPx: collection?.albumAppearance?.paddingPx ?? 36,
    preferredTemplateIds:
      collection?.albumAppearance?.preferredTemplateIds ||
      TEMPLATE_LIBRARY.map((t) => t.id),
    designStyleId: (collection?.albumAppearance?.designStyleId as DesignStyleId) || 'celso_clean',
    showPageNumbers: collection?.albumAppearance?.showPageNumbers ?? false,
    showBleed: collection?.albumAppearance?.showBleed ?? false,
    bleedMm: collection?.albumAppearance?.bleedMm ?? 3,
    pageMarginPct: collection?.albumAppearance?.pageMarginPct ?? 11,
    eventType: (collection?.albumAppearance?.eventType as EventNarrativeType) || 'casamento',
    includeTitleSpread: collection?.albumAppearance?.includeTitleSpread ?? true,
    titlePageHideLogo: collection?.albumAppearance?.titlePageHideLogo ?? false,
    titlePageLogoScale: collection?.albumAppearance?.titlePageLogoScale ?? 0.42,
    titlePageLogoDecoupled: collection?.albumAppearance?.titlePageLogoDecoupled ?? false,
    titlePageLogoX: collection?.albumAppearance?.titlePageLogoX ?? 50,
    titlePageLogoY: collection?.albumAppearance?.titlePageLogoY ?? 36,
    titlePageHideIdentity: collection?.albumAppearance?.titlePageHideIdentity ?? false,
    titlePageIdentityScale: collection?.albumAppearance?.titlePageIdentityScale ?? 1,
    titlePageIdentityDecoupled: collection?.albumAppearance?.titlePageIdentityDecoupled ?? false,
    titlePageHiddenParts: collection?.albumAppearance?.titlePageHiddenParts ?? [],
    titlePagePartPos: collection?.albumAppearance?.titlePagePartPos ?? {},
  }));
  const [templateFilter, setTemplateFilter] = useState<'all' | 'selected' | 'editorial' | 'clean' | 'grid'>('all');
  const [presetCategoryFilter, setPresetCategoryFilter] = useState<'all' | 'editorial' | 'clean' | 'grid'>('all');

  const [bookPages, setBookPages] = useState<string[][]>(initialPages);
  const [pageLayouts, setPageLayouts] = useState<Record<number, number>>(
    () => collection?.albumPageLayouts || {}
  );
  const [customCells, setCustomCells] = useState<Record<number, LayoutCell[]>>(
    () => collection?.albumCustomCells || {}
  );
  const [captions, setCaptions] = useState<Record<number, PhotobookPageCaption>>(
    () => collection?.albumCaptions || {}
  );
  const [photoWeights, setPhotoWeights] = useState<Record<string, PhotoWeight>>(
    () => collection?.albumPhotoWeights || {}
  );
  const [panoSpreads, setPanoSpreads] = useState<number[]>(
    () => (Array.isArray(collection?.albumPanoSpreads) ? collection.albumPanoSpreads : [])
  );
  const [slotTransforms, setSlotTransforms] = useState<Record<string, PhotobookSlotTransform>>(
    () => collection?.albumSlotTransforms || {}
  );

  const [coverConfig, setCoverConfig] = useState<PhotobookCoverConfig>(() => {
    if (collection?.albumCoverConfig?.styleId) {
      return {
        ...createDefaultCoverConfig(collection, images),
        ...collection.albumCoverConfig,
      };
    }
    return createDefaultCoverConfig(collection, images);
  });

  const [settings, setSettings] = useState(() => ({
    tamanho: initialSize,
    nome: collection?.albumSettings?.nome || collection?.title || 'Meu Fotolivro',
    endereco: collection?.albumSettings?.endereco || '',
    status: collection?.albumSettings?.status || 'Em edição',
    orderMode: (collection?.albumSettings?.orderMode || 'client_designed') as
      | 'photographer_design'
      | 'client_designed',
    notes: collection?.albumSettings?.notes || '',
  }));

  const [currentPage, setCurrentPage] = useState(0);
  const [selectedPageIndex, setSelectedPageIndex] = useState<number>(0);
  const [selectedSlot, setSelectedSlot] = useState<{ pageIndex: number; imgIndex: number } | null>(null);
  const [panMode, setPanMode] = useState(false);

  const [showGuides, setShowGuides] = useState(true);
  const [inspectorOpen, setInspectorOpen] = useState(true);
  const [inspectorTab, setInspectorTab] = useState<'layouts' | 'style' | 'caption' | 'preflight'>('layouts');

  const [dockImageSize, setDockImageSize] = useState(84);
  const [dockFilter, setDockFilter] = useState<'all' | 'unused' | 'featured'>('all');
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showAutoBuildModal, setShowAutoBuildModal] = useState(false);
  const [showCoverGenerator, setShowCoverGenerator] = useState(false);
  const [show2DPreview, setShow2DPreview] = useState(false);
  const [show3DViewer, setShow3DViewer] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState('');
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [titleEditorOpen, setTitleEditorOpen] = useState(false);
  const [titleIdentitySelected, setTitleIdentitySelected] = useState(false);
  const [selectedTitlePart, setSelectedTitlePart] = useState<
    null | 'ornament' | 'logo' | 'title' | 'subtitle' | 'date'
  >(null);
  const [titleLogoDragging, setTitleLogoDragging] = useState(false);
  const [titleLogoSnap, setTitleLogoSnap] = useState<{ v: boolean; h: boolean }>({ v: false, h: false });
  const titleLogoDragRef = useRef<{
    startClientX: number;
    startClientY: number;
    startX: number;
    startY: number;
    pageRect: DOMRect;
  } | null>(null);
  const titlePartDragRef = useRef<{
    role: 'ornament' | 'logo' | 'title' | 'subtitle' | 'date';
    startClientX: number;
    startClientY: number;
    startX: number;
    startY: number;
    pageRect: DOMRect;
    moved: boolean;
  } | null>(null);
  const titleResizeRef = useRef<{
    role: 'group' | 'ornament' | 'logo' | 'title' | 'subtitle' | 'date';
    handle: string;
    startClientX: number;
    startClientY: number;
    startScale: number;
  } | null>(null);
  const [editorTheme, setEditorTheme] = useState<'dark' | 'light'>(() => {
    try {
      return (localStorage.getItem('frameplus_photobook_theme') as 'dark' | 'light') || 'light';
    } catch {
      return 'light';
    }
  });
  const isLight = editorTheme === 'light';
  const toggleEditorTheme = useCallback(() => {
    setEditorTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem('frameplus_photobook_theme', next);
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  // Real image natural dimension metadata cache for DP solver & DPI preflight
  const [naturalSizes, setNaturalSizes] = useState<Record<string, { w: number; h: number }>>({});
  const probingRef = useRef<Set<string>>(new Set());

  // Auto-build options
  const minSpreads = Math.max(1, Math.ceil(images.length / 8));
  const maxSpreads = Math.max(1, Math.min(80, images.length || 1));
  const [autoBuildSpreads, setAutoBuildSpreads] = useState(() =>
    Math.max(minSpreads, Math.min(maxSpreads, Math.ceil((images.length || 1) / 3)))
  );
  const [autoBuildMode, setAutoBuildMode] = useState<'dp' | 'smart' | 'average'>('dp');
  const [autoBuildReplaceAll, setAutoBuildReplaceAll] = useState(true);
  const [autoBuildHeroBookends, setAutoBuildHeroBookends] = useState(true);

  // Drag & drop state
  const [draggedSlot, setDraggedSlot] = useState<{
    pageIndex: number;
    imageIndex: number;
    src: string;
  } | null>(null);
  const [draggedDockSrc, setDraggedDockSrc] = useState<string | null>(null);
  const [dragOverTarget, setDragOverTarget] = useState<string | null>(null);

  // Interactive 8-handle free edge/corner resize (can exceed margins & bleed) & pan refs
  const activeResizeRef = useRef<{
    cellsKey: number;
    cellIdx: number;
    handle: 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w' | 'move';
    startX: number;
    startY: number;
    startCell: LayoutCell;
    containerW: number;
    containerH: number;
    count: number;
    layoutIdx: number;
    isPano: boolean;
    isRightPage: boolean;
    lockNormRatio?: number;
    startSnapshot: HistorySnapshot;
    latestCell: LayoutCell;
    didChange: boolean;
  } | null>(null);
  const [snapGuides, setSnapGuides] = useState<{
    cellsKey: number;
    vCenter: boolean;
    hCenter: boolean;
    leftPageCenter?: boolean;
    rightPageCenter?: boolean;
  } | null>(null);
  const activePanRef = useRef<{
    pageIndex: number;
    imgIndex: number;
    startX: number;
    startY: number;
    startFx: number;
    startFy: number;
    startSnapshot: HistorySnapshot;
    didChange: boolean;
    latestFx: number;
    latestFy: number;
  } | null>(null);
  // Pages awaiting natural image size probe so they snap to exact original proportions on entry
  const pendingNaturalFitRef = useRef<Set<number>>(new Set());

  // Undo / Redo stacks (up to 60 steps, tracking moves, resizes, pans, transforms, layouts & photos)
  const [undoStack, setUndoStack] = useState<HistorySnapshot[]>([]);
  const [redoStack, setRedoStack] = useState<HistorySnapshot[]>([]);
  const latestSnapshotRef = useRef<HistorySnapshot>({
    pages: [],
    layouts: {},
    panoSpreads: [],
    customCells: {},
    slotTransforms: {},
  });
  const lastTransformCoalesceRef = useRef<{ key: string; ts: number }>({ key: '', ts: 0 });

  const toastTimerRef = useRef<number | null>(null);
  const spreadStripRef = useRef<HTMLDivElement | null>(null);
  const [spreadStripOverflow, setSpreadStripOverflow] = useState({
    hasOverflow: false,
    canLeft: false,
    canRight: false,
  });
  const notify = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 2800);
  }, []);

  const updateSpreadStripOverflow = useCallback(() => {
    const el = spreadStripRef.current;
    if (!el) return;
    const hasOverflow = el.scrollWidth > el.clientWidth + 4;
    setSpreadStripOverflow({
      hasOverflow,
      canLeft: hasOverflow && el.scrollLeft > 4,
      canRight: hasOverflow && el.scrollLeft < el.scrollWidth - el.clientWidth - 4,
    });
  }, []);

  const scrollSpreadStrip = useCallback((dir: -1 | 1) => {
    const el = spreadStripRef.current;
    if (!el) return;
    const delta = Math.max(180, Math.round(el.clientWidth * 0.72));
    el.scrollBy({ left: dir * delta, behavior: 'smooth' });
  }, []);

  const persist = useCallback(
    (updates: Record<string, any>) => {
      if (onUpdateCollection && collection?.id !== undefined) {
        onUpdateCollection(collection.id, updates);
      }
    },
    [onUpdateCollection, collection?.id]
  );

  const reportNaturalSize = useCallback((url: string, w: number, h: number) => {
    if (!url || !Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) return;
    setNaturalSizes((prev) => {
      const existing = prev[url];
      if (existing && existing.w === w && existing.h === h) return prev;
      return { ...prev, [url]: { w, h } };
    });
  }, []);

  // Probe natural image sizes silently for exact-aspect SmartAlbums layout solver & DPI validation
  useEffect(() => {
    const allUrls = Array.from(new Set([...images, ...bookPages.flat()].filter(Boolean)));
    const pending = allUrls.filter((u) => !naturalSizes[u] && !probingRef.current.has(u));
    if (pending.length === 0) return;

    let cancelled = false;
    pending.slice(0, 60).forEach((url) => {
      probingRef.current.add(url);
      const resolved = resolvePhotobookDisplayUrl(url, collection);
      // Vault-protected images report exact natural dimensions via VaultSafeThumb's onNaturalSize callback
      if (!resolved || url.includes('/api/media-vault/') || resolved.includes('/api/media-vault/')) {
        return;
      }
      const probe = new Image();
      probe.onload = () => {
        if (cancelled) return;
        const w = probe.naturalWidth;
        const h = probe.naturalHeight;
        if (w > 0 && h > 0) {
          reportNaturalSize(url, w, h);
        }
      };
      // Do NOT poison naturalSizes with a fake landscape fallback on error;
      // PhotobookThumb's onLoad / VaultSafeThumb will report the real dimensions once loaded.
      probe.src = resolved;
    });
    return () => {
      cancelled = true;
    };
  }, [images, bookPages, naturalSizes, collection, reportNaturalSize]);

  // Unified photo metadata map combining probed ratios + star weights
  const photoMetaMap = useMemo<Record<string, PhotoMeta>>(() => {
    const map: Record<string, PhotoMeta> = {};
    const allUrls = Array.from(new Set([...images, ...bookPages.flat()].filter(Boolean)));
    allUrls.forEach((url) => {
      const sz = naturalSizes[url];
      const w = sz?.w || 2400;
      const h = sz?.h || 1600;
      const aspectRatio = w / Math.max(1, h);
      const orientation =
        aspectRatio > 1.12 ? 'landscape' : aspectRatio < 0.89 ? 'portrait' : 'square';
      map[url] = {
        url,
        width: w,
        height: h,
        aspectRatio,
        weight: photoWeights[url] || 1,
        orientation,
      };
    });
    return map;
  }, [images, bookPages, naturalSizes, photoWeights]);

  // Auto-clamp autoBuildSpreads when images list changes
  useEffect(() => {
    setAutoBuildSpreads((prev) => Math.max(minSpreads, Math.min(maxSpreads, prev)));
  }, [minSpreads, maxSpreads]);

  // Keep live snapshot ref in sync so drag/resize/pan/keyboard handlers never capture stale state
  latestSnapshotRef.current = {
    pages: bookPages,
    layouts: pageLayouts,
    panoSpreads,
    customCells,
    slotTransforms,
  };

  // Commit book state with undo history + persistence
  const commitBookState = useCallback(
    (
      nextPagesRaw: string[][],
      nextLayouts: Record<number, number> = pageLayouts,
      nextPano: number[] = panoSpreads,
      nextCustomCells: Record<number, LayoutCell[]> = customCells,
      recordUndo = true
    ) => {
      const nextPages = ensureEvenPages(nextPagesRaw);
      if (recordUndo) {
        lastTransformCoalesceRef.current = { key: '', ts: 0 };
        setUndoStack((prev) => [
          ...prev.slice(-59),
          cloneHistorySnapshot(latestSnapshotRef.current),
        ]);
        setRedoStack([]);
      }
      setBookPages(nextPages);
      setPageLayouts(nextLayouts);
      setPanoSpreads(nextPano);
      setCustomCells(nextCustomCells);
      persist({
        albumPagesObj: nextPages.map((imgs) => ({ images: imgs })),
        albumPageLayouts: nextLayouts,
        albumPanoSpreads: nextPano,
        albumCustomCells: nextCustomCells,
      });
    },
    [pageLayouts, panoSpreads, customCells, persist]
  );

  const totalSpreads = Math.max(1, Math.ceil(bookPages.length / 2));
  useEffect(() => {
    if (currentPage >= totalSpreads) {
      const clamped = Math.max(0, totalSpreads - 1);
      setCurrentPage(clamped);
      setSelectedPageIndex(clamped * 2);
      setSelectedSlot(null);
    }
  }, [currentPage, totalSpreads]);

  // Keep spread miniature strip overflow arrows accurate & scroll active spread into view
  useEffect(() => {
    if (step !== 'editor') return;
    const el = spreadStripRef.current;
    if (!el) return;
    const raf = requestAnimationFrame(updateSpreadStripOverflow);
    const activeBtn = el.querySelector(`[data-spread-thumb="${currentPage}"]`) as HTMLElement | null;
    if (activeBtn) {
      activeBtn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
    }
    const ro = new ResizeObserver(updateSpreadStripOverflow);
    ro.observe(el);
    window.addEventListener('resize', updateSpreadStripOverflow);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('resize', updateSpreadStripOverflow);
    };
  }, [step, totalSpreads, currentPage, inspectorOpen, albumSize, updateSpreadStripOverflow]);

  // Global pointer move/up handlers for free 8-handle resize (exceeds margins & bleed) & photo pan
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (activeResizeRef.current) {
        const r = activeResizeRef.current;
        const dx = (e.clientX - r.startX) / Math.max(40, r.containerW);
        const dy = (e.clientY - r.startY) / Math.max(40, r.containerH);
        const s = r.startCell;
        let x = s.x;
        let y = s.y;
        let w = s.w;
        let h = s.h;
        const minDim = 0.08;
        // Allow photos to bleed past outer edges AND cross seamlessly across the center fold to the opposite page
        const minCoordX = r.isPano ? -0.45 : r.isRightPage ? -1.45 : -0.45;
        const maxCoordX = r.isPano ? 1.45 : r.isRightPage ? 1.45 : 2.45;
        const minCoordY = -0.45;
        const maxCoordY = 1.45;

        const SNAP_MOVE = 0.022;
        const SNAP_EDGE = 0.016;
        let snapV = false;
        let snapH = false;
        let snapLeftCenter = false;
        let snapRightCenter = false;

        // Calculate exact left-page (25% of spread) and right-page (75% of spread) vertical center lines
        const marginRatio = Math.max(0, Math.min(0.2, (appearance.pageMarginPct ?? 11) / 100));
        const contentSpan = Math.max(0.2, 1 - 2 * marginRatio);
        const panoLeftCenterX = (0.25 - marginRatio) / contentSpan;
        const panoRightCenterX = (0.75 - marginRatio) / contentSpan;

        const snapXTargets: Array<{ target: number; side: 'left' | 'right' }> = r.isPano
          ? [
              { target: panoLeftCenterX, side: 'left' },
              { target: panoRightCenterX, side: 'right' },
            ]
          : [{ target: 0.5, side: r.isRightPage ? 'right' : 'left' }];

        const matchSnapX = (val: number, tol: number) => {
          for (const entry of snapXTargets) {
            if (Math.abs(val - entry.target) <= tol) return entry;
          }
          return null;
        };

        const markSnapX = (side: 'left' | 'right') => {
          snapV = true;
          if (side === 'left') snapLeftCenter = true;
          else snapRightCenter = true;
        };

        if (r.handle === 'move') {
          x = Math.max(minCoordX, Math.min(maxCoordX - w, s.x + dx));
          y = Math.max(minCoordY, Math.min(maxCoordY - h, s.y + dy));
          const cx = x + w / 2;
          const cy = y + h / 2;
          const hitX = matchSnapX(cx, SNAP_MOVE);
          if (hitX) {
            x = hitX.target - w / 2;
            markSnapX(hitX.side);
          }
          if (Math.abs(cy - 0.5) <= SNAP_MOVE) {
            y = 0.5 - h / 2;
            snapH = true;
          }
        } else if (r.lockNormRatio && r.lockNormRatio > 0) {
          // Preserve exact visible contour proportion for 'contain' photos on every resize handle
          const ratio = r.lockNormRatio;
          const minW = Math.max(minDim, minDim * ratio);
          const minH = minW / ratio;
          const maxSpanW = maxCoordX - minCoordX;
          const maxSpanH = maxCoordY - minCoordY;
          const maxWByBounds = Math.min(maxSpanW, maxSpanH * ratio);

          if (r.handle === 'e') {
            const cxLeft = s.x;
            const cy = s.y + s.h / 2;
            w = Math.max(minW, Math.min(maxCoordX - cxLeft, maxWByBounds, s.w + dx));
            const hitX = matchSnapX(cxLeft + w, SNAP_EDGE);
            if (hitX) {
              w = Math.max(minW, hitX.target - cxLeft);
              markSnapX(hitX.side);
            }
            h = w / ratio;
            y = Math.max(minCoordY, Math.min(maxCoordY - h, cy - h / 2));
          } else if (r.handle === 'w') {
            const right = s.x + s.w;
            const cy = s.y + s.h / 2;
            w = Math.max(minW, Math.min(right - minCoordX, maxWByBounds, s.w - dx));
            let nextX = right - w;
            const hitX = matchSnapX(nextX, SNAP_EDGE);
            if (hitX) {
              nextX = hitX.target;
              w = Math.max(minW, right - nextX);
              markSnapX(hitX.side);
            }
            x = right - w;
            h = w / ratio;
            y = Math.max(minCoordY, Math.min(maxCoordY - h, cy - h / 2));
          } else if (r.handle === 's') {
            const cx = s.x + s.w / 2;
            h = Math.max(minH, Math.min(maxCoordY - s.y, maxWByBounds / ratio, s.h + dy));
            if (Math.abs(s.y + h - 0.5) <= SNAP_EDGE) {
              h = Math.max(minH, 0.5 - s.y);
              snapH = true;
            }
            w = h * ratio;
            x = Math.max(minCoordX, Math.min(maxCoordX - w, cx - w / 2));
          } else if (r.handle === 'n') {
            const bottom = s.y + s.h;
            const cx = s.x + s.w / 2;
            h = Math.max(minH, Math.min(bottom - minCoordY, maxWByBounds / ratio, s.h - dy));
            let nextY = bottom - h;
            if (Math.abs(nextY - 0.5) <= SNAP_EDGE) {
              nextY = 0.5;
              h = Math.max(minH, bottom - nextY);
              snapH = true;
            }
            y = bottom - h;
            w = h * ratio;
            x = Math.max(minCoordX, Math.min(maxCoordX - w, cx - w / 2));
          } else {
            // Corner handles anchored at opposite corner
            const anchorRight = r.handle.includes('w');
            const anchorBottom = r.handle.includes('n');
            const dw = anchorRight ? -dx : dx;
            const dh = anchorBottom ? -dy : dy;
            const scaleByW = (s.w + dw) / Math.max(0.01, s.w);
            const scaleByH = (s.h + dh) / Math.max(0.01, s.h);
            const targetScale =
              Math.abs(scaleByW - 1) >= Math.abs(scaleByH - 1) ? scaleByW : scaleByH;
            const maxW = anchorRight ? s.x + s.w - minCoordX : maxCoordX - s.x;
            const maxH = anchorBottom ? s.y + s.h - minCoordY : maxCoordY - s.y;
            const maxWAllowed = Math.min(maxW, maxH * ratio);
            w = Math.max(minW, Math.min(maxWAllowed, s.w * targetScale));
            h = w / ratio;
            x = anchorRight ? s.x + s.w - w : s.x;
            y = anchorBottom ? s.y + s.h - h : s.y;
          }
        } else {
          if (r.handle.includes('w')) {
            let nextX = Math.max(minCoordX, Math.min(s.x + s.w - minDim, s.x + dx));
            const hitX = matchSnapX(nextX, SNAP_EDGE);
            if (hitX) {
              nextX = hitX.target;
              markSnapX(hitX.side);
            }
            w = s.x + s.w - nextX;
            x = nextX;
          }
          if (r.handle.includes('e')) {
            w = Math.max(minDim, Math.min(maxCoordX - s.x, s.w + dx));
            const hitX = matchSnapX(x + w, SNAP_EDGE);
            if (hitX) {
              w = Math.max(minDim, hitX.target - x);
              markSnapX(hitX.side);
            }
          }
          if (r.handle.includes('n')) {
            let nextY = Math.max(minCoordY, Math.min(s.y + s.h - minDim, s.y + dy));
            if (Math.abs(nextY - 0.5) <= SNAP_EDGE) {
              nextY = 0.5;
              snapH = true;
            }
            h = s.y + s.h - nextY;
            y = nextY;
          }
          if (r.handle.includes('s')) {
            h = Math.max(minDim, Math.min(maxCoordY - s.y, s.h + dy));
            if (Math.abs(y + h - 0.5) <= SNAP_EDGE) {
              h = Math.max(minDim, 0.5 - y);
              snapH = true;
            }
          }
        }

        if (snapV || snapH || snapLeftCenter || snapRightCenter) {
          setSnapGuides({
            cellsKey: r.cellsKey,
            vCenter: snapV,
            hCenter: snapH,
            leftPageCenter: snapLeftCenter,
            rightPageCenter: snapRightCenter,
          });
        } else {
          setSnapGuides((prev) => (prev ? null : prev));
        }

        const updated: LayoutCell = {
          x: Number(x.toFixed(4)),
          y: Number(y.toFixed(4)),
          w: Number(w.toFixed(4)),
          h: Number(h.toFixed(4)),
        };

        if (
          Math.abs(updated.x - s.x) > 0.0005 ||
          Math.abs(updated.y - s.y) > 0.0005 ||
          Math.abs(updated.w - s.w) > 0.0005 ||
          Math.abs(updated.h - s.h) > 0.0005
        ) {
          r.didChange = true;
        }
        r.latestCell = updated;

        setCustomCells((prev) => {
          const base =
            prev[r.cellsKey] && prev[r.cellsKey].length === r.count
              ? prev[r.cellsKey].map((c) => ({ ...c }))
              : getLayoutCells(r.count, r.layoutIdx, prev[r.cellsKey]).map((c) => ({ ...c }));
          base[r.cellIdx] = updated;
          return { ...prev, [r.cellsKey]: base };
        });
      } else if (activePanRef.current) {
        const p = activePanRef.current;
        const dx = e.clientX - p.startX;
        const dy = e.clientY - p.startY;
        const nextFx = Math.round(Math.max(0, Math.min(100, p.startFx - dx * 0.25)));
        const nextFy = Math.round(Math.max(0, Math.min(100, p.startFy - dy * 0.25)));
        if (nextFx !== p.startFx || nextFy !== p.startFy) {
          p.didChange = true;
        }
        p.latestFx = nextFx;
        p.latestFy = nextFy;
        const key = `${p.pageIndex}:${p.imgIndex}`;
        setSlotTransforms((prev) => ({
          ...prev,
          [key]: {
            fit: prev[key]?.fit || 'cover',
            frameScale: prev[key]?.frameScale ?? 1,
            zoom: prev[key]?.zoom ?? 1,
            rotation: prev[key]?.rotation ?? 0,
            focusX: nextFx,
            focusY: nextFy,
          },
        }));
      }
    };
    const onUp = () => {
      if (activeResizeRef.current) {
        const finished = activeResizeRef.current;
        activeResizeRef.current = null;
        setSnapGuides(null);
        if (finished.didChange) {
          lastTransformCoalesceRef.current = { key: '', ts: 0 };
          const nextCells = cloneCustomCells(latestSnapshotRef.current.customCells);
          const base =
            nextCells[finished.cellsKey] && nextCells[finished.cellsKey].length === finished.count
              ? nextCells[finished.cellsKey].map((c) => ({ ...c }))
              : getLayoutCells(
                  finished.count,
                  finished.layoutIdx,
                  nextCells[finished.cellsKey]
                ).map((c) => ({ ...c }));
          base[finished.cellIdx] = { ...finished.latestCell };
          nextCells[finished.cellsKey] = base;
          setUndoStack((prev) => [...prev.slice(-59), finished.startSnapshot]);
          setRedoStack([]);
          persist({ albumCustomCells: nextCells });
        }
      }
      if (activePanRef.current) {
        const finished = activePanRef.current;
        activePanRef.current = null;
        if (finished.didChange) {
          lastTransformCoalesceRef.current = { key: '', ts: 0 };
          const key = `${finished.pageIndex}:${finished.imgIndex}`;
          const nextTransforms = cloneSlotTransforms(latestSnapshotRef.current.slotTransforms);
          nextTransforms[key] = {
            fit: nextTransforms[key]?.fit || 'cover',
            frameScale: nextTransforms[key]?.frameScale ?? 1,
            zoom: nextTransforms[key]?.zoom ?? 1,
            rotation: nextTransforms[key]?.rotation ?? 0,
            focusX: finished.latestFx,
            focusY: finished.latestFy,
          };
          setUndoStack((prev) => [...prev.slice(-59), finished.startSnapshot]);
          setRedoStack([]);
          persist({ albumSlotTransforms: nextTransforms });
        }
      }
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [persist, appearance.pageMarginPct]);

  // Compute exact original-aspect cells for a page (or panoramic spread) so photos never arrive distorted/cropped
  const computeExactAspectCells = useCallback(
    (urls: string[], isPanoSpread: boolean): LayoutCell[] | null => {
      if (!urls || urls.length === 0) return null;
      const metas = urls.map((u) => {
        const m = photoMetaMap[u];
        if (m) return m;
        return {
          url: u,
          width: 2400,
          height: 1600,
          aspectRatio: 1.5,
          weight: photoWeights[u] || 1,
          orientation: 'landscape' as const,
        };
      });
      const containerAspect = isPanoSpread
        ? getSpreadAspectRatio(albumSize)
        : getPageAspectRatio(albumSize);
      return solveOptimalCellsForPhotos(metas, containerAspect, true);
    },
    [albumSize, photoMetaMap, photoWeights]
  );

  // Auto-snap newly added pages to their real original proportions once natural image sizes finish loading
  useEffect(() => {
    if (pendingNaturalFitRef.current.size === 0) return;
    let changed = false;
    const nextCustom = { ...customCells };
    (Array.from(pendingNaturalFitRef.current) as number[]).forEach((pgIdx) => {
      const spreadIdx = Math.floor(pgIdx / 2);
      const isPanoPage = panoSpreads.includes(spreadIdx) && pgIdx === spreadIdx * 2;
      const urls = isPanoPage
        ? [...(bookPages[pgIdx] || []), ...(bookPages[pgIdx + 1] || [])]
        : bookPages[pgIdx] || [];
      if (urls.length === 0) {
        pendingNaturalFitRef.current.delete(pgIdx);
        return;
      }
      if (urls.every((u) => Boolean(naturalSizes[u]))) {
        const fitted = computeExactAspectCells(urls, isPanoPage);
        if (fitted) {
          nextCustom[pgIdx] = fitted;
          changed = true;
        }
        pendingNaturalFitRef.current.delete(pgIdx);
      }
    });
    if (changed) {
      setCustomCells(nextCustom);
      persist({ albumCustomCells: nextCustom });
    }
  }, [naturalSizes, bookPages, panoSpreads, customCells, computeExactAspectCells, persist]);

  // Undo / Redo — restores pages, layouts, panoramic spreads, exact cell positions/sizes, and slot transforms
  const handleUndo = useCallback(() => {
    if (undoStack.length === 0) return;
    lastTransformCoalesceRef.current = { key: '', ts: 0 };
    const prev = undoStack[undoStack.length - 1];
    const currentSnap = cloneHistorySnapshot(latestSnapshotRef.current);
    setRedoStack((r) => [...r.slice(-59), currentSnap]);
    setUndoStack((u) => u.slice(0, -1));
    const nextCustom = cloneCustomCells(prev.customCells || {});
    const nextTransforms = cloneSlotTransforms(prev.slotTransforms || {});
    setBookPages(prev.pages.map((p) => [...p]));
    setPageLayouts({ ...prev.layouts });
    setPanoSpreads([...prev.panoSpreads]);
    setCustomCells(nextCustom);
    setSlotTransforms(nextTransforms);
    setSelectedSlot((sel) =>
      sel && prev.pages[sel.pageIndex]?.[sel.imgIndex] ? sel : null
    );
    persist({
      albumPagesObj: prev.pages.map((imgs) => ({ images: imgs })),
      albumPageLayouts: prev.layouts,
      albumPanoSpreads: prev.panoSpreads,
      albumCustomCells: nextCustom,
      albumSlotTransforms: nextTransforms,
    });
    notify('Alteração desfeita');
  }, [undoStack, persist, notify]);

  const handleRedo = useCallback(() => {
    if (redoStack.length === 0) return;
    lastTransformCoalesceRef.current = { key: '', ts: 0 };
    const next = redoStack[redoStack.length - 1];
    const currentSnap = cloneHistorySnapshot(latestSnapshotRef.current);
    setUndoStack((u) => [...u.slice(-59), currentSnap]);
    setRedoStack((r) => r.slice(0, -1));
    const nextCustom = cloneCustomCells(next.customCells || {});
    const nextTransforms = cloneSlotTransforms(next.slotTransforms || {});
    setBookPages(next.pages.map((p) => [...p]));
    setPageLayouts({ ...next.layouts });
    setPanoSpreads([...next.panoSpreads]);
    setCustomCells(nextCustom);
    setSlotTransforms(nextTransforms);
    setSelectedSlot((sel) =>
      sel && next.pages[sel.pageIndex]?.[sel.imgIndex] ? sel : null
    );
    persist({
      albumPagesObj: next.pages.map((imgs) => ({ images: imgs })),
      albumPageLayouts: next.layouts,
      albumPanoSpreads: next.panoSpreads,
      albumCustomCells: nextCustom,
      albumSlotTransforms: nextTransforms,
    });
    notify('Alteração refeita');
  }, [redoStack, persist, notify]);

  // Real-time preflight quality validator
  const preflightIssues = useMemo(
    () =>
      runAlbumPreflight({
        pages: bookPages,
        panoSpreads,
        customCells,
        pageLayouts,
        slotTransforms,
        metaMap: photoMetaMap,
        albumSize,
        pageMarginPct: appearance.pageMarginPct ?? 11,
        getCells: getLayoutCells,
      }),
    [bookPages, panoSpreads, customCells, pageLayouts, slotTransforms, photoMetaMap, albumSize, appearance.pageMarginPct]
  );

  const issueBySlot = useMemo(() => {
    const map = new Map<string, (typeof preflightIssues)[number]>();
    preflightIssues.forEach((it) => {
      const k = `${it.pageIndex}:${it.imgIndex}`;
      const existing = map.get(k);
      if (!existing || it.severity === 'error') map.set(k, it);
    });
    return map;
  }, [preflightIssues]);

  const preflightErrorCount = useMemo(
    () => preflightIssues.filter((i) => i.severity === 'error').length,
    [preflightIssues]
  );
  const preflightWarnCount = useMemo(
    () => preflightIssues.filter((i) => i.severity === 'warning').length,
    [preflightIssues]
  );

  const updateSlotTransform = useCallback(
    (
      pageIndex: number,
      imgIndex: number,
      patch: Partial<PhotobookSlotTransform>,
      options?: { coalesceKey?: string }
    ) => {
      const key = `${pageIndex}:${imgIndex}`;
      const now = Date.now();
      const shouldPushUndo = !(
        options?.coalesceKey &&
        lastTransformCoalesceRef.current.key === options.coalesceKey &&
        now - lastTransformCoalesceRef.current.ts < 450
      );
      if (shouldPushUndo) {
        setUndoStack((u) => [...u.slice(-59), cloneHistorySnapshot(latestSnapshotRef.current)]);
        setRedoStack([]);
      }
      lastTransformCoalesceRef.current = {
        key: options?.coalesceKey || '',
        ts: options?.coalesceKey ? now : 0,
      };
      const prevTransforms = latestSnapshotRef.current.slotTransforms;
      const next: Record<string, PhotobookSlotTransform> = {
        ...prevTransforms,
        [key]: {
          fit: prevTransforms[key]?.fit || 'cover',
          frameScale: prevTransforms[key]?.frameScale ?? 1,
          zoom: prevTransforms[key]?.zoom ?? 1,
          focusX: prevTransforms[key]?.focusX ?? 50,
          focusY: prevTransforms[key]?.focusY ?? 50,
          rotation: prevTransforms[key]?.rotation ?? 0,
          ...patch,
        },
      };
      setSlotTransforms(next);
      persist({ albumSlotTransforms: next });
    },
    [persist]
  );

  const cyclePhotoWeight = useCallback(
    (url: string) => {
      if (!url) return;
      const cur = photoWeights[url] || 1;
      const nextWeight: PhotoWeight = cur === 1 ? 2 : cur === 2 ? 3 : 1;
      const next = { ...photoWeights, [url]: nextWeight };
      setPhotoWeights(next);
      persist({ albumPhotoWeights: next });
      const label = nextWeight === 3 ? 'Hero (3★)' : nextWeight === 2 ? 'Destaque (2★)' : 'Normal (1★)';
      notify(`Prioridade da foto: ${label}`);
    },
    [photoWeights, persist, notify]
  );

  const updatePageCaption = useCallback(
    (pageIdx: number, patch: Partial<PhotobookPageCaption>) => {
      setCaptions((prev) => {
        const next: Record<number, PhotobookPageCaption> = {
          ...prev,
          [pageIdx]: {
            text: prev[pageIdx]?.text || '',
            subtitle: prev[pageIdx]?.subtitle || '',
            align: prev[pageIdx]?.align || 'center',
            position: prev[pageIdx]?.position || 'bottom',
            fontFamily: prev[pageIdx]?.fontFamily || 'serif',
            size: prev[pageIdx]?.size || 'md',
            color: prev[pageIdx]?.color,
            ...patch,
          },
        };
        persist({ albumCaptions: next });
        return next;
      });
    },
    [persist]
  );

  const clearPageCaption = useCallback(
    (pageIdx: number) => {
      setCaptions((prev) => {
        const next = { ...prev };
        delete next[pageIdx];
        persist({ albumCaptions: next });
        return next;
      });
    },
    [persist]
  );

  const applyDesignStyle = (styleId: DesignStyleId) => {
    const preset = DESIGN_STYLE_PRESETS.find((d) => d.id === styleId);
    if (!preset) return;
    const next: PhotobookAppearance = {
      ...appearance,
      bgColor: preset.bgColor,
      borderType: preset.borderType,
      borderColor: preset.borderColor,
      gapSize: preset.gapSize,
      showPageNumbers: preset.showPageNumbers,
      designStyleId: preset.id,
      pageMarginPct: preset.pageMarginPct,
    };
    setAppearance(next);
    persist({ albumAppearance: next });
    notify(`Estilo aplicado: ${preset.name}`);
  };

  // Initialize smart DP spreads cleanly when entering editor with empty book
  const handleStartEditor = () => {
    const syncedSettings = { ...settings, tamanho: albumSize };
    setSettings(syncedSettings);
    persist({
      albumFormat,
      albumSize,
      albumAppearance: appearance,
      albumSettings: syncedSettings,
    });

    if (bookPages.length === 0 || bookPages.every((p) => p.length === 0)) {
      if (images.length > 0) {
        const target = Math.max(1, Math.min(20, Math.ceil(images.length / 3)));
        const dp = buildDpSmartSpreads(images, photoMetaMap, target, getPageAspectRatio(albumSize), {
          startWithHero: true,
          endWithHero: true,
          eventType: appearance.eventType || 'casamento',
          includeTitleSpread: appearance.includeTitleSpread ?? true,
          enforceAlternatingDensity: true,
        });
        commitBookState(dp.pages, dp.layouts, dp.panoSpreads, dp.customCells, false);
        setCurrentPage(0);
        setSelectedPageIndex(0);
        notify(`${dp.pages.length / 2} lâminas diagramadas automaticamente!`);
      } else {
        commitBookState([[], []], {}, [], {}, false);
      }
    }
    setStep('editor');
  };

  const optimizeCurrentPageDp = useCallback(() => {
    const isPano = panoSpreads.includes(currentPage);
    const leftIdx = currentPage * 2;
    const rightIdx = leftIdx + 1;

    if (isPano) {
      const all = [...(bookPages[leftIdx] || []), ...(bookPages[rightIdx] || [])];
      if (all.length === 0) return;
      const metas = all.map((u) => photoMetaMap[u]).filter(Boolean);
      const cells = solveOptimalCellsForPhotos(metas, getSpreadAspectRatio(albumSize));
      const nextCustom = { ...customCells, [leftIdx]: cells };
      commitBookState(bookPages, pageLayouts, panoSpreads, nextCustom);
      notify('Lâmina panorâmica otimizada sem cortes!');
      return;
    }

    const pgImgs = bookPages[selectedPageIndex] || [];
    if (pgImgs.length === 0) return;
    const metas = pgImgs.map((u) => photoMetaMap[u]).filter(Boolean);
    const cells = solveOptimalCellsForPhotos(metas, getPageAspectRatio(albumSize));
    const nextCustom = { ...customCells, [selectedPageIndex]: cells };
    commitBookState(bookPages, pageLayouts, panoSpreads, nextCustom);
    notify('Página otimizada pela proporção real das fotos!');
  }, [
    albumSize,
    bookPages,
    commitBookState,
    currentPage,
    customCells,
    notify,
    pageLayouts,
    panoSpreads,
    photoMetaMap,
    selectedPageIndex,
  ]);

  const smartAutoFillCurrentPage = useCallback(() => {
    const pgImgs = bookPages[selectedPageIndex] || [];
    if (pgImgs.length <= 1) return;
    const cells = getLayoutCells(
      pgImgs.length,
      pageLayouts[selectedPageIndex] || 0,
      customCells[selectedPageIndex]
    );
    const metas = pgImgs.map((u) => photoMetaMap[u]).filter(Boolean);
    const matched = smartMatchPhotosToCells(metas, cells, getPageAspectRatio(albumSize));
    const nextPages = bookPages.map((p) => [...p]);
    nextPages[selectedPageIndex] = matched.map((m) => m.url);
    commitBookState(nextPages, pageLayouts, panoSpreads, customCells);
    notify('Fotos redistribuídas para o menor corte!');
  }, [
    albumSize,
    bookPages,
    commitBookState,
    customCells,
    notify,
    pageLayouts,
    panoSpreads,
    photoMetaMap,
    selectedPageIndex,
  ]);

  const applyPresetToSelectedPage = (presetIdx: number) => {
    const nextLayouts = { ...pageLayouts, [selectedPageIndex]: presetIdx };
    const nextCustom = { ...customCells };
    delete nextCustom[selectedPageIndex];
    commitBookState(bookPages, nextLayouts, panoSpreads, nextCustom);
  };

  const removeImageFromPage = useCallback(
    (pageIndex: number, imgIndex: number) => {
      if (!bookPages[pageIndex]) return;
      const nextPages = bookPages.map((p) => [...p]);
      nextPages[pageIndex] = nextPages[pageIndex].filter((_, i) => i !== imgIndex);
      const nextCustom = { ...customCells };
      const spreadIdx = Math.floor(pageIndex / 2);
      const isPanoPage = panoSpreads.includes(spreadIdx) && pageIndex === spreadIdx * 2;
      const remaining = nextPages[pageIndex];
      if (remaining.length > 0) {
        const fitted = computeExactAspectCells(remaining, isPanoPage);
        if (fitted) nextCustom[pageIndex] = fitted;
        else delete nextCustom[pageIndex];
      } else {
        delete nextCustom[pageIndex];
      }
      commitBookState(nextPages, pageLayouts, panoSpreads, nextCustom);
      setSelectedSlot(null);
    },
    [bookPages, commitBookState, computeExactAspectCells, customCells, pageLayouts, panoSpreads]
  );

  const cycleCurrentPageLayout = useCallback(() => {
    const pgImgs = bookPages[selectedPageIndex] || [];
    if (pgImgs.length === 0) return;
    const presets = getLayoutPresetsForCount(pgImgs.length);
    if (presets.length <= 1) return;
    const nextIdx = ((pageLayouts[selectedPageIndex] || 0) + 1) % presets.length;
    const nextLayouts = { ...pageLayouts, [selectedPageIndex]: nextIdx };
    const nextCustom = { ...customCells };
    delete nextCustom[selectedPageIndex];
    commitBookState(bookPages, nextLayouts, panoSpreads, nextCustom);
    notify(`Layout: ${presets[nextIdx].label}`);
  }, [bookPages, commitBookState, customCells, notify, pageLayouts, panoSpreads, selectedPageIndex]);

  // Keyboard shortcuts (billerbook + SmartAlbums style)
  useEffect(() => {
    if (
      step !== 'editor' ||
      showCoverGenerator ||
      show2DPreview ||
      show3DViewer ||
      showAutoBuildModal ||
      showSettingsModal
    ) {
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;

      const key = e.key.toLowerCase();
      if ((e.metaKey || e.ctrlKey) && key === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.metaKey || e.ctrlKey) && key === 'y') {
        e.preventDefault();
        handleRedo();
      } else if (e.key === 'ArrowRight') {
        const nextS = Math.min(totalSpreads - 1, currentPage + 1);
        setCurrentPage(nextS);
        setSelectedPageIndex(nextS * 2);
        setSelectedSlot(null);
      } else if (e.key === 'ArrowLeft') {
        const prevS = Math.max(0, currentPage - 1);
        setCurrentPage(prevS);
        setSelectedPageIndex(prevS * 2);
        setSelectedSlot(null);
      } else if (key === 'g') {
        setShowGuides((g) => !g);
      } else if (key === 'r') {
        cycleCurrentPageLayout();
      } else if (key === 'f' && selectedSlot) {
        const sk = `${selectedSlot.pageIndex}:${selectedSlot.imgIndex}`;
        const curFit = slotTransforms[sk]?.fit || 'cover';
        updateSlotTransform(selectedSlot.pageIndex, selectedSlot.imgIndex, {
          fit: curFit === 'contain' ? 'cover' : 'contain',
        });
        notify(curFit === 'contain' ? 'Modo Preencher' : 'Modo Inteira (sem corte)');
      } else if (key === 's' && selectedSlot) {
        const url = bookPages[selectedSlot.pageIndex]?.[selectedSlot.imgIndex];
        if (url) cyclePhotoWeight(url);
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedSlot) {
        e.preventDefault();
        removeImageFromPage(selectedSlot.pageIndex, selectedSlot.imgIndex);
      } else if (e.key === 'Escape') {
        setSelectedSlot(null);
        setPanMode(false);
        setShowExportMenu(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    step,
    showCoverGenerator,
    show2DPreview,
    show3DViewer,
    showAutoBuildModal,
    showSettingsModal,
    currentPage,
    totalSpreads,
    selectedSlot,
    slotTransforms,
    bookPages,
    handleUndo,
    handleRedo,
    cycleCurrentPageLayout,
    updateSlotTransform,
    cyclePhotoWeight,
    removeImageFromPage,
    notify,
  ]);

  // Usage counter map for bottom dock
  const usageCounts = useMemo(() => {
    const map = new Map<string, number>();
    bookPages.flat().forEach((src) => {
      if (!src) return;
      map.set(src, (map.get(src) || 0) + 1);
    });
    return map;
  }, [bookPages]);

  const uniqueDockImages = useMemo(() => {
    const all = Array.from(new Set(images.filter(Boolean)));
    if (dockFilter === 'unused') return all.filter((u) => !usageCounts.has(u));
    if (dockFilter === 'featured') return all.filter((u) => (photoWeights[u] || 1) >= 2);
    return all;
  }, [images, dockFilter, usageCounts, photoWeights]);

  const usedUniqueCount = useMemo(
    () => images.filter((u) => usageCounts.has(u)).length,
    [images, usageCounts]
  );

  // Page & slot operations — always preserve real original photo proportions on entry
  const addImageToPage = (imageUrl: string, targetPageIdx = selectedPageIndex) => {
    if (!imageUrl) return;
    const nextPages = bookPages.length > 0 ? bookPages.map((p) => [...p]) : [[], []];
    const safeIdx = Math.max(0, Math.min(nextPages.length - 1, targetPageIdx));
    if (nextPages[safeIdx].length >= 9) {
      notify('Limite de 9 fotos por página atingido. Crie uma nova lâmina.');
      return;
    }
    nextPages[safeIdx].push(imageUrl);
    const spreadIdx = Math.floor(safeIdx / 2);
    const isPanoPage = panoSpreads.includes(spreadIdx) && safeIdx === spreadIdx * 2;
    const nextCustom = { ...customCells };
    const fitted = computeExactAspectCells(nextPages[safeIdx], isPanoPage);
    if (fitted) nextCustom[safeIdx] = fitted;
    else delete nextCustom[safeIdx];
    if (nextPages[safeIdx].some((u) => !naturalSizes[u])) {
      pendingNaturalFitRef.current.add(safeIdx);
    }
    commitBookState(nextPages, pageLayouts, panoSpreads, nextCustom);
  };

  const handleDropOnSlot = (
    e: React.DragEvent,
    targetPageIndex: number,
    targetImageIndex: number
  ) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOverTarget(null);

    if (draggedDockSrc) {
      const nextPages = bookPages.map((p) => [...p]);
      if (!nextPages[targetPageIndex]) return;
      nextPages[targetPageIndex][targetImageIndex] = draggedDockSrc;
      setDraggedDockSrc(null);
      commitBookState(nextPages);
      return;
    }

    if (!draggedSlot) return;
    const { pageIndex: srcPg, imageIndex: srcIdx } = draggedSlot;
    setDraggedSlot(null);

    if (srcPg === targetPageIndex && srcIdx === targetImageIndex) return;
    if (!bookPages[srcPg] || !bookPages[targetPageIndex]) return;
    if (srcIdx >= bookPages[srcPg].length || targetImageIndex >= bookPages[targetPageIndex].length) return;

    const nextPages = bookPages.map((p) => [...p]);
    const temp = nextPages[srcPg][srcIdx];
    nextPages[srcPg][srcIdx] = nextPages[targetPageIndex][targetImageIndex];
    nextPages[targetPageIndex][targetImageIndex] = temp;
    commitBookState(nextPages);
  };

  const handleDropOnEmptyPage = (e: React.DragEvent, targetPageIndex: number) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOverTarget(null);

    if (draggedDockSrc) {
      const src = draggedDockSrc;
      setDraggedDockSrc(null);
      addImageToPage(src, targetPageIndex);
      return;
    }
    if (draggedSlot) {
      const { pageIndex: srcPg, imageIndex: srcIdx, src } = draggedSlot;
      setDraggedSlot(null);
      if (srcPg === targetPageIndex || !bookPages[srcPg]) return;
      const nextPages = bookPages.map((p) => [...p]);
      nextPages[srcPg] = nextPages[srcPg].filter((_, i) => i !== srcIdx);
      if (!nextPages[targetPageIndex]) nextPages[targetPageIndex] = [];
      nextPages[targetPageIndex].push(src);
      const nextCustom = { ...customCells };
      if (nextPages[srcPg].length > 0) {
        const fitSrc = computeExactAspectCells(nextPages[srcPg], false);
        if (fitSrc) nextCustom[srcPg] = fitSrc;
        else delete nextCustom[srcPg];
      } else {
        delete nextCustom[srcPg];
      }
      const spreadIdx = Math.floor(targetPageIndex / 2);
      const isPanoTarget = panoSpreads.includes(spreadIdx) && targetPageIndex === spreadIdx * 2;
      const fitDst = computeExactAspectCells(nextPages[targetPageIndex], isPanoTarget);
      if (fitDst) nextCustom[targetPageIndex] = fitDst;
      else delete nextCustom[targetPageIndex];
      if (nextPages[targetPageIndex].some((u) => !naturalSizes[u])) {
        pendingNaturalFitRef.current.add(targetPageIndex);
      }
      commitBookState(nextPages, pageLayouts, panoSpreads, nextCustom);
    }
  };

  const addNewSpread = () => {
    const nextPages = [...bookPages, [], []];
    commitBookState(nextPages);
    const nextSpreadIdx = Math.floor(nextPages.length / 2) - 1;
    setCurrentPage(nextSpreadIdx);
    setSelectedPageIndex(nextSpreadIdx * 2);
    setSelectedSlot(null);
    notify('Nova lâmina adicionada');
  };

  const removeCurrentSpread = () => {
    if (totalSpreads <= 1) {
      notify('O fotolivro precisa ter pelo menos 1 lâmina.');
      return;
    }
    const leftIdx = currentPage * 2;
    const nextPages = bookPages.filter((_, i) => i !== leftIdx && i !== leftIdx + 1);
    const nextPano = panoSpreads
      .filter((s) => s !== currentPage)
      .map((s) => (s > currentPage ? s - 1 : s));
    const shiftRecord = <T,>(rec: Record<number, T>): Record<number, T> => {
      const out: Record<number, T> = {};
      Object.entries(rec).forEach(([k, v]) => {
        const idx = Number(k);
        if (idx < leftIdx) out[idx] = v;
        else if (idx > leftIdx + 1) out[idx - 2] = v;
      });
      return out;
    };
    commitBookState(nextPages, shiftRecord(pageLayouts), nextPano, shiftRecord(customCells));
    const target = Math.max(0, currentPage - 1);
    setCurrentPage(target);
    setSelectedPageIndex(target * 2);
    setSelectedSlot(null);
    notify('Lâmina removida');
  };

  const shuffleCurrentSpread = () => {
    const leftIdx = currentPage * 2;
    const rightIdx = leftIdx + 1;
    const isPano = panoSpreads.includes(currentPage);
    const all = [...(bookPages[leftIdx] || []), ...(bookPages[rightIdx] || [])];
    if (all.length === 0) return;

    const nextCustom = { ...customCells };
    delete nextCustom[leftIdx];
    delete nextCustom[rightIdx];

    if (all.length === 1) {
      const presets = getLayoutPresetsForCount(1);
      const nextIdx = ((pageLayouts[leftIdx] || 0) + 1) % presets.length;
      commitBookState(bookPages, { ...pageLayouts, [leftIdx]: nextIdx }, panoSpreads, nextCustom);
      notify(`Layout: ${presets[nextIdx].label}`);
      return;
    }

    const rotated = [...all.slice(1), all[0]];
    const nextPages = bookPages.map((p) => [...p]);
    const nextLayouts = { ...pageLayouts };

    if (isPano) {
      nextPages[leftIdx] = rotated;
      nextPages[rightIdx] = [];
      const presets = getLayoutPresetsForCount(rotated.length);
      nextLayouts[leftIdx] = ((pageLayouts[leftIdx] || 0) + 1) % Math.max(1, presets.length);
    } else {
      const prevLeftLen = (bookPages[leftIdx] || []).length;
      let nextLeftLen = prevLeftLen;
      if (all.length >= 2) {
        const minL = 1;
        const maxL = all.length - 1;
        nextLeftLen = prevLeftLen >= maxL ? minL : prevLeftLen + 1;
      }
      const left = rotated.slice(0, nextLeftLen);
      const right = rotated.slice(nextLeftLen);
      nextPages[leftIdx] = left;
      nextPages[rightIdx] = right;
      nextLayouts[leftIdx] = ((pageLayouts[leftIdx] || 0) + 1) % Math.max(1, getLayoutPresetsForCount(left.length).length);
      nextLayouts[rightIdx] = ((pageLayouts[rightIdx] || 0) + 1) % Math.max(1, getLayoutPresetsForCount(right.length).length);
    }

    commitBookState(nextPages, nextLayouts, panoSpreads, nextCustom);
  };

  const togglePanoramicSpread = () => {
    const isCurrentlyPano = panoSpreads.includes(currentPage);
    const leftIdx = currentPage * 2;
    const rightIdx = leftIdx + 1;
    const nextPages = bookPages.map((p) => [...p]);
    let nextPano: number[];
    const nextLayouts = { ...pageLayouts };
    const nextCustom = { ...customCells };
    delete nextCustom[leftIdx];
    delete nextCustom[rightIdx];

    if (isCurrentlyPano) {
      nextPano = panoSpreads.filter((p) => p !== currentPage);
      const all = [...(nextPages[leftIdx] || []), ...(nextPages[rightIdx] || [])];
      const split = Math.ceil(all.length / 2);
      nextPages[leftIdx] = all.slice(0, split);
      nextPages[rightIdx] = all.slice(split);
      nextLayouts[leftIdx] = 0;
      nextLayouts[rightIdx] = 0;
      const fitL = computeExactAspectCells(nextPages[leftIdx], false);
      const fitR = computeExactAspectCells(nextPages[rightIdx], false);
      if (fitL) nextCustom[leftIdx] = fitL;
      if (fitR) nextCustom[rightIdx] = fitR;
    } else {
      nextPano = [...panoSpreads, currentPage];
      const all = [...(nextPages[leftIdx] || []), ...(nextPages[rightIdx] || [])];
      nextPages[leftIdx] = all;
      nextPages[rightIdx] = [];
      nextLayouts[leftIdx] = 0;
      const fitPano = computeExactAspectCells(all, true);
      if (fitPano) nextCustom[leftIdx] = fitPano;
    }
    commitBookState(nextPages, nextLayouts, nextPano, nextCustom);
  };

  // One-click: span a single photo full-bleed across both pages of the current spread
  const spanSinglePhotoAcrossSpread = (targetUrl?: string) => {
    const leftIdx = currentPage * 2;
    const rightIdx = leftIdx + 1;
    const chosen =
      targetUrl ||
      (selectedSlot ? bookPages[selectedSlot.pageIndex]?.[selectedSlot.imgIndex] : undefined) ||
      bookPages[leftIdx]?.[0] ||
      bookPages[rightIdx]?.[0];
    if (!chosen) {
      notify('Selecione ou adicione uma foto primeiro.');
      return;
    }
    const nextPages = bookPages.map((p) => [...p]);
    nextPages[leftIdx] = [chosen];
    nextPages[rightIdx] = [];
    const nextPano = panoSpreads.includes(currentPage)
      ? panoSpreads
      : [...panoSpreads, currentPage];
    const m = Math.max(0, Math.min(20, appearance.pageMarginPct ?? 11)) / 100;
    const spanW = 1 / Math.max(0.2, 1 - 2 * m);
    const offset = -m * spanW;
    const fullBleedCell: LayoutCell = {
      x: Number(offset.toFixed(4)),
      y: Number(offset.toFixed(4)),
      w: Number(spanW.toFixed(4)),
      h: Number(spanW.toFixed(4)),
    };
    const nextCustom = { ...customCells, [leftIdx]: [fullBleedCell] };
    delete nextCustom[rightIdx];
    const nextLayouts = { ...pageLayouts, [leftIdx]: 0, [rightIdx]: 0 };
    commitBookState(nextPages, nextLayouts, nextPano, nextCustom);
    setSelectedPageIndex(leftIdx);
    setSelectedSlot({ pageIndex: leftIdx, imgIndex: 0 });
    notify('Foto espalhada nas duas páginas (sangrada)!');
  };

  const handleApplyAutoBuild = () => {
    if (images.length === 0) {
      notify('Nenhuma foto disponível para montar o fotolivro.');
      setShowAutoBuildModal(false);
      return;
    }

    let pool = images;
    let basePages: string[][] = [];
    let baseLayouts: Record<number, number> = {};
    let basePano: number[] = [];
    let baseCustom: Record<number, LayoutCell[]> = {};

    if (!autoBuildReplaceAll) {
      const used = new Set(bookPages.flat().filter(Boolean));
      pool = images.filter((u) => !used.has(u));
      if (pool.length === 0) {
        notify('Todas as fotos do projeto já estão posicionadas.');
        setShowAutoBuildModal(false);
        return;
      }
      basePages = bookPages.filter((p, idx) => p.length > 0 || (idx % 2 === 1 && (bookPages[idx - 1]?.length || 0) > 0));
      basePages = ensureEvenPages(basePages);
      baseLayouts = { ...pageLayouts };
      basePano = [...panoSpreads];
      baseCustom = { ...customCells };
    }

    const offsetPages = basePages.length;
    const offsetSpreads = offsetPages / 2;

    if (autoBuildMode === 'dp') {
      const built = buildDpSmartSpreads(
        pool,
        photoMetaMap,
        autoBuildSpreads,
        getPageAspectRatio(albumSize),
        {
          startWithHero: autoBuildHeroBookends,
          endWithHero: autoBuildHeroBookends,
          eventType: appearance.eventType || 'casamento',
          includeTitleSpread: autoBuildReplaceAll ? (appearance.includeTitleSpread ?? true) : false,
          enforceAlternatingDensity: true,
        }
      );
      const mergedLayouts = { ...baseLayouts };
      Object.entries(built.layouts).forEach(([k, v]) => {
        mergedLayouts[offsetPages + Number(k)] = v;
      });
      const mergedCustom = { ...baseCustom };
      Object.entries(built.customCells).forEach(([k, v]) => {
        mergedCustom[offsetPages + Number(k)] = v;
      });
      const mergedPages = [...basePages, ...built.pages];
      const mergedPano = [...basePano, ...built.panoSpreads.map((s) => s + offsetSpreads)];
      commitBookState(mergedPages, mergedLayouts, mergedPano, mergedCustom);
      setCurrentPage(0);
      setSelectedPageIndex(0);
      setSelectedSlot(null);
      setShowAutoBuildModal(false);
      notify(`Diagramação DP concluída: ${mergedPages.length / 2} lâminas sem corte!`);
      return;
    }

    const built = buildSmartSpreads(pool, autoBuildSpreads, {
      mode: autoBuildMode,
      startWithHero: autoBuildHeroBookends,
      endWithHero: autoBuildHeroBookends,
    });

    const mergedPages = [...basePages, ...built.pages];
    const mergedLayouts = { ...baseLayouts };
    Object.entries(built.layouts).forEach(([k, v]) => {
      mergedLayouts[offsetPages + Number(k)] = v;
    });
    const mergedPano = [...basePano, ...built.panoSpreads.map((s) => s + offsetSpreads)];

    commitBookState(mergedPages, mergedLayouts, mergedPano, baseCustom);
    setCurrentPage(0);
    setSelectedPageIndex(0);
    setSelectedSlot(null);
    setShowAutoBuildModal(false);
    notify(`Fotolivro montado com ${mergedPages.length / 2} lâminas!`);
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const nextFmt = inferFormatFromSize(settings.tamanho);
    setAlbumSize(settings.tamanho);
    setAlbumFormat(nextFmt);
    persist({
      albumSettings: settings,
      albumSize: settings.tamanho,
      albumFormat: nextFmt,
      albumAppearance: appearance,
    });
    setShowSettingsModal(false);
    notify('Configurações salvas');
  };

  const updateCoverIdentity = useCallback(
    (patch: Partial<PhotobookCoverConfig>) => {
      setCoverConfig((prev) => {
        const next = { ...prev, ...patch };
        persist({ albumCoverConfig: next });
        return next;
      });
    },
    [persist]
  );

  const handleApplyCover = (nextCover: PhotobookCoverConfig) => {
    const logoChanged = Boolean(nextCover.logoUrl && nextCover.logoUrl !== coverConfig.logoUrl);
    setCoverConfig(nextCover);
    if (logoChanged && appearance.titlePageHideLogo) {
      const nextAppearance = { ...appearance, titlePageHideLogo: false };
      setAppearance(nextAppearance);
      persist({ albumCoverConfig: nextCover, albumAppearance: nextAppearance });
    } else {
      persist({ albumCoverConfig: nextCover });
    }
    notify('Capa aplicada ao fotolivro!');
  };

  const handleUpdateCoverMaterial = (material: CoverMaterial) => {
    setCoverConfig((prev) => {
      const next = { ...prev, material };
      persist({ albumCoverConfig: next });
      return next;
    });
  };

  const handleExportPdf = async (printReady: boolean) => {
    if (isExporting) return;
    setShowExportMenu(false);
    setIsExporting(true);
    setExportProgress(printReady ? 'Gerando PDF Gráfica 300 DPI...' : 'Preparando capa...');
    try {
      const { jsPDF } = await import('jspdf');
      const dims = getPageDimensionsCm(albumSize);
      const bleedCm = printReady ? (appearance.bleedMm ?? 3) / 10 : 0;
      const spreadW = dims.width * 2 + bleedCm * 2;
      const spreadH = dims.height + bleedCm * 2;
      // Scale canvas safely inside browser limits while giving ultra-sharp print detail
      const targetDpi = printReady ? 180 : 96; // 180-220 DPI keeps browser RAM safe even for 40x30cm spreads
      const spreadPxH = Math.min(2600, Math.round((spreadH / 2.54) * targetDpi));
      const spreadPxW = Math.round(spreadPxH * (spreadW / spreadH));
      const bleedRatio = printReady ? bleedCm / Math.min(spreadW, spreadH) : 0;

      const pdf = new jsPDF({
        orientation: dims.width > dims.height ? 'landscape' : 'portrait',
        unit: 'cm',
        format: [dims.width, dims.height],
      });

      const coverCanvas = document.createElement('canvas');
      const coverH = printReady ? 1800 : 1200;
      const coverW = Math.round(coverH * getPageAspectRatio(albumSize));
      await renderCoverFrontToCanvas(coverCanvas, coverConfig, collection, {
        width: coverW,
        height: coverH,
      });
      pdf.addImage(
        coverCanvas.toDataURL('image/jpeg', printReady ? 0.96 : 0.9),
        'JPEG',
        0,
        0,
        dims.width,
        dims.height
      );

      const spreadCanvas = document.createElement('canvas');
      for (let s = 0; s < totalSpreads; s++) {
        setExportProgress(`Renderizando lâmina ${s + 1} de ${totalSpreads}...`);
        pdf.addPage([spreadW, spreadH], 'landscape');
        const isPano = panoSpreads.includes(s);
        await renderSpreadToCanvas(
          spreadCanvas,
          {
            leftImages: bookPages[s * 2] || [],
            rightImages: bookPages[s * 2 + 1] || [],
            leftLayoutIdx: pageLayouts[s * 2] || 0,
            rightLayoutIdx: pageLayouts[s * 2 + 1] || 0,
            leftCustomCells: customCells[s * 2],
            rightCustomCells: customCells[s * 2 + 1],
            leftCaption: captions[s * 2],
            rightCaption: captions[s * 2 + 1],
            isPanoramic: isPano,
            pageNumberStart: s * 2 + 1,
            bgColor: appearance.bgColor,
            borderType: appearance.borderType,
            borderColor: appearance.borderColor,
            gapSize: appearance.gapSize,
            slotTransforms,
            collection,
            includePageNumbers: !isPano && appearance.showPageNumbers !== false,
            pageMarginPct: appearance.pageMarginPct ?? 11,
            titleSpreadText:
              (appearance.includeTitleSpread ?? true) && s === 0 && (bookPages[1] || []).length === 0
                ? {
                    styleId: coverConfig.styleId,
                    title: coverConfig.title,
                    subtitle: coverConfig.subtitle,
                    dateText: coverConfig.dateText,
                    foilColor: coverConfig.foilColor,
                    textColor: coverConfig.textColor,
                    ornamentId: coverConfig.ornamentId,
                    fontPairing: coverConfig.fontPairing,
                    logoBlendMode: coverConfig.logoBlendMode,
                    identityBlendMode: coverConfig.identityBlendMode,
                    logoUrl: coverConfig.logoUrl,
                    logoTint: coverConfig.logoTint,
                    hideLogo: appearance.titlePageHideLogo ?? false,
                    logoScale: appearance.titlePageLogoScale ?? 0.42,
                    logoDecoupled: appearance.titlePageLogoDecoupled ?? false,
                    logoX: appearance.titlePageLogoX ?? 50,
                    logoY: appearance.titlePageLogoY ?? 36,
                    hideIdentity: appearance.titlePageHideIdentity ?? false,
                    identityScale: appearance.titlePageIdentityScale ?? 1,
                    identityDecoupled: appearance.titlePageIdentityDecoupled ?? false,
                    hiddenParts: appearance.titlePageHiddenParts ?? [],
                    partPos: appearance.titlePagePartPos ?? {},
                  }
                : undefined,
            includeCreaseShadow: false,
            bleedRatio,
            includeCropMarks: printReady,
          },
          { width: spreadPxW, height: spreadPxH }
        );
        pdf.addImage(
          spreadCanvas.toDataURL('image/jpeg', printReady ? 0.96 : 0.9),
          'JPEG',
          0,
          0,
          spreadW,
          spreadH
        );
      }

      const safeTitle = (settings.nome || coverConfig.title || 'fotolivro')
        .replace(/[^a-z0-9-_]+/gi, '-')
        .toLowerCase();
      pdf.save(`${safeTitle}-${albumSize}cm${printReady ? '-grafica' : ''}.pdf`);
      notify(printReady ? 'PDF Gráfica exportado com sangria!' : 'PDF exportado com sucesso!');
    } catch {
      notify('Não foi possível exportar o PDF. Verifique as imagens.');
    } finally {
      setIsExporting(false);
      setExportProgress('');
    }
  };

  const handleExportZipPackage = async () => {
    if (isExporting) return;
    setShowExportMenu(false);
    setIsExporting(true);
    setExportProgress('Montando pacote ZIP para gráfica...');
    try {
      const { default: JSZip } = await import('jszip');
      const zip = new JSZip();
      const dims = getPageDimensionsCm(albumSize);

      const coverCanvas = document.createElement('canvas');
      const coverH = 1600;
      const coverW = Math.round(coverH * getPageAspectRatio(albumSize));
      await renderCoverFrontToCanvas(coverCanvas, coverConfig, collection, {
        width: coverW,
        height: coverH,
      });
      const coverBlob = await new Promise<Blob | null>((res) =>
        coverCanvas.toBlob(res, 'image/jpeg', 0.95)
      );
      if (coverBlob) zip.file('00-capa-frontal.jpg', coverBlob);

      const spreadCanvas = document.createElement('canvas');
      const spH = 1800;
      const spW = Math.round(spH * getSpreadAspectRatio(albumSize));

      for (let s = 0; s < totalSpreads; s++) {
        setExportProgress(`Exportando lâmina ${s + 1} de ${totalSpreads} (JPG)...`);
        const isPano = panoSpreads.includes(s);
        await renderSpreadToCanvas(
          spreadCanvas,
          {
            leftImages: bookPages[s * 2] || [],
            rightImages: bookPages[s * 2 + 1] || [],
            leftLayoutIdx: pageLayouts[s * 2] || 0,
            rightLayoutIdx: pageLayouts[s * 2 + 1] || 0,
            leftCustomCells: customCells[s * 2],
            rightCustomCells: customCells[s * 2 + 1],
            leftCaption: captions[s * 2],
            rightCaption: captions[s * 2 + 1],
            isPanoramic: isPano,
            pageNumberStart: s * 2 + 1,
            bgColor: appearance.bgColor,
            borderType: appearance.borderType,
            borderColor: appearance.borderColor,
            gapSize: appearance.gapSize,
            slotTransforms,
            collection,
            includePageNumbers: !isPano && appearance.showPageNumbers !== false,
            includeCreaseShadow: false,
            bleedRatio: (appearance.bleedMm ?? 3) / 10 / Math.min(dims.width * 2, dims.height),
            includeCropMarks: false,
          },
          { width: spW, height: spH }
        );
        const blob = await new Promise<Blob | null>((res) =>
          spreadCanvas.toBlob(res, 'image/jpeg', 0.95)
        );
        if (blob) {
          zip.file(`lamina-${String(s + 1).padStart(2, '0')}.jpg`, blob);
        }
      }

      const spec = {
        albumTitle: settings.nome || coverConfig.title,
        sizeCm: albumSize,
        spreadOpenCm: `${dims.width * 2}x${dims.height}`,
        bleedMm: appearance.bleedMm ?? 3,
        totalSpreads,
        totalPages: bookPages.length,
        appearance,
        coverConfig,
        panoSpreads,
        pageLayouts,
        customCells,
        captions,
        photoWeights,
        slotTransforms,
        pages: bookPages,
        exportedAt: new Date().toISOString(),
      };
      zip.file('especificacao-diagramacao.json', JSON.stringify(spec, null, 2));

      const outBlob = await zip.generateAsync({ type: 'blob' });
      const safeTitle = (settings.nome || coverConfig.title || 'fotolivro')
        .replace(/[^a-z0-9-_]+/gi, '-')
        .toLowerCase();
      const url = URL.createObjectURL(outBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${safeTitle}-${albumSize}cm-laminas.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      notify('Pacote ZIP com lâminas + JSON exportado!');
    } catch {
      notify('Erro ao gerar o pacote ZIP.');
    } finally {
      setIsExporting(false);
      setExportProgress('');
    }
  };

  const handleFinishAlbum = () => {
    const updatedSettings = {
      ...settings,
      tamanho: albumSize,
      orderMode: 'client_designed' as const,
      status: isClientMode ? 'Montado pelo cliente' : settings.status || 'Aprovado',
    };
    persist({
      albumPagesObj: bookPages.map((imgs) => ({ images: imgs })),
      albumPageLayouts: pageLayouts,
      albumCustomCells: customCells,
      albumCaptions: captions,
      albumPhotoWeights: photoWeights,
      albumPanoSpreads: panoSpreads,
      albumAppearance: appearance,
      albumCoverConfig: coverConfig,
      albumFormat,
      albumSize,
      albumSlotTransforms: slotTransforms,
      albumSettings: updatedSettings,
      albumOrderMode: isClientMode ? 'client_designed' : collection?.albumOrderMode || 'photographer_design',
    });
    onFinish();
  };

  const spreadAspect = getSpreadAspectRatio(albumSize);
  const gapPx = getGapWidthPx(appearance.gapSize);
  const borderPx = getBorderWidthPx(appearance.borderType);
  const dims = getPageDimensionsCm(albumSize);
  const isDarkBg = isDarkHex(appearance.bgColor);

  const renderSlot = (
    src: string,
    pageIndex: number,
    imgIdx: number,
    cell: LayoutCell,
    isPano: boolean,
    absIdxOverride?: number,
    cellsKeyOverride?: number,
    totalCountOverride?: number
  ) => {
    const slotKey = `${pageIndex}:${imgIdx}`;
    const cellsKey = cellsKeyOverride ?? pageIndex;
    const cellIdx = absIdxOverride ?? imgIdx;
    const totalCount = totalCountOverride ?? (bookPages[pageIndex]?.length || 1);
    const transform: PhotobookSlotTransform = slotTransforms[slotKey] || {
      fit: 'cover',
      frameScale: 1,
      zoom: 1,
      focusX: 50,
      focusY: 50,
    };
    const frameScale = Math.max(0.45, Math.min(1, transform.frameScale ?? 1));
    const isDragged = draggedSlot?.pageIndex === pageIndex && draggedSlot?.imageIndex === imgIdx;
    const isDropTarget = dragOverTarget === `slot:${pageIndex}:${imgIdx}`;
    const isSelected =
      selectedSlot?.pageIndex === pageIndex && selectedSlot?.imgIndex === imgIdx;
    const issue = issueBySlot.get(slotKey);
    const meta = photoMetaMap[src];
    const weight = photoWeights[src] || 1;
    const marginFrac = Math.max(0, Math.min(20, appearance.pageMarginPct ?? 11)) / 100;
    const innerFrac = Math.max(0.2, 1 - 2 * marginFrac);
    const slotW = cell.w * (isPano ? dims.width * 2 * innerFrac : dims.width * innerFrac);
    const slotH = cell.h * (dims.height * innerFrac);
    const liveDpi = meta ? estimateSlotDpi(meta.width, meta.height, slotW, slotH, transform) : 300;

    // Fit selection outline & handles strictly to the visible image contour when 'contain'
    // using ONLY real measured dimensions (never a fake landscape fallback)
    const realSize = naturalSizes[src];
    let tightW = 1;
    let tightH = 1;
    if (transform.fit === 'contain' && realSize && realSize.w > 0 && realSize.h > 0) {
      const imgAspect = realSize.w / Math.max(1, realSize.h);
      const slotAspect = slotW / Math.max(0.01, slotH);
      if (slotAspect > imgAspect * 1.005) {
        tightW = Math.max(0.08, Math.min(1, imgAspect / slotAspect));
      } else if (imgAspect > slotAspect * 1.005) {
        tightH = Math.max(0.08, Math.min(1, slotAspect / imgAspect));
      }
    }

    const startHandleResize = (
      e: React.PointerEvent,
      handle: 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w' | 'move'
    ) => {
      e.preventDefault();
      e.stopPropagation();
      const parentEl = (e.currentTarget as HTMLElement).closest('[data-page-container]') as HTMLElement | null;
      const rect = parentEl?.getBoundingClientRect();
      const visW = cell.w * tightW;
      const visH = cell.h * tightH;
      const visX = cell.x + (cell.w - visW) / 2;
      const visY = cell.y + (cell.h - visH) / 2;
      const anchoredCell: LayoutCell =
        transform.fit === 'contain' && (tightW < 0.995 || tightH < 0.995)
          ? {
              x: Number(visX.toFixed(4)),
              y: Number(visY.toFixed(4)),
              w: Number(visW.toFixed(4)),
              h: Number(visH.toFixed(4)),
            }
          : { ...cell };
      const lockNormRatio =
        transform.fit === 'contain' && handle !== 'move' && anchoredCell.h > 0
          ? anchoredCell.w / anchoredCell.h
          : undefined;
      activeResizeRef.current = {
        cellsKey,
        cellIdx,
        handle,
        startX: e.clientX,
        startY: e.clientY,
        startCell: anchoredCell,
        containerW: rect?.width || 420,
        containerH: rect?.height || 420,
        count: totalCount,
        layoutIdx: pageLayouts[cellsKey] || 0,
        isPano,
        isRightPage: pageIndex % 2 === 1,
        lockNormRatio,
        startSnapshot: cloneHistorySnapshot(latestSnapshotRef.current),
        latestCell: { ...anchoredCell },
        didChange: false,
      };
    };

    return (
      <div
        key={`${pageIndex}-${imgIdx}-${isPano ? 'p' : 'n'}`}
        draggable={!panMode && !isSelected}
        onClick={(e) => {
          e.stopPropagation();
          setSelectedPageIndex(pageIndex);
          setSelectedSlot({ pageIndex, imgIndex: imgIdx });
        }}
        onWheel={(e) => {
          if (!isSelected) return;
          e.preventDefault();
          e.stopPropagation();
          const step = e.deltaY < 0 ? 0.08 : -0.08;
          const nextZoom = Math.max(1, Math.min(2.6, Number(((transform.zoom || 1) + step).toFixed(2))));
          updateSlotTransform(
            pageIndex,
            imgIdx,
            { zoom: nextZoom },
            { coalesceKey: `wheel:${pageIndex}:${imgIdx}` }
          );
        }}
        onPointerDown={(e) => {
          if ((panMode || e.shiftKey) && e.button === 0) {
            e.preventDefault();
            e.stopPropagation();
            setSelectedSlot({ pageIndex, imgIndex: imgIdx });
            const startFx = transform.focusX ?? 50;
            const startFy = transform.focusY ?? 50;
            activePanRef.current = {
              pageIndex,
              imgIndex: imgIdx,
              startX: e.clientX,
              startY: e.clientY,
              startFx,
              startFy,
              startSnapshot: cloneHistorySnapshot(latestSnapshotRef.current),
              didChange: false,
              latestFx: startFx,
              latestFy: startFy,
            };
          } else if (isSelected && e.button === 0) {
            startHandleResize(e, 'move');
          }
        }}
        onDragStart={(e) => {
          if (panMode || e.shiftKey || isSelected) {
            e.preventDefault();
            return;
          }
          setDraggedSlot({ pageIndex, imageIndex: imgIdx, src });
          e.dataTransfer.effectAllowed = 'move';
          try {
            e.dataTransfer.setData('text/plain', slotKey);
          } catch {
            // ignore
          }
        }}
        onDragEnd={() => {
          setDraggedSlot(null);
          setDragOverTarget(null);
        }}
        onDragOver={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setDragOverTarget(`slot:${pageIndex}:${imgIdx}`);
        }}
        onDragLeave={() => {
          if (dragOverTarget === `slot:${pageIndex}:${imgIdx}`) setDragOverTarget(null);
        }}
        onDrop={(e) => handleDropOnSlot(e, pageIndex, imgIdx)}
        onDoubleClick={(e) => {
          e.stopPropagation();
          setSelectedPageIndex(pageIndex);
          setSelectedSlot({ pageIndex, imgIndex: imgIdx });
          if (panMode && isSelected) {
            setPanMode(false);
            notify('Modo mover quadro ativado');
          } else {
            setPanMode(true);
            notify('Modo realocar ativado — arraste a imagem ou pressione Esc para sair');
          }
        }}
        style={{
          position: 'absolute',
          left: `calc(${cell.x * 100}% + ${gapPx / 2}px)`,
          top: `calc(${cell.y * 100}% + ${gapPx / 2}px)`,
          width: `calc(${cell.w * 100}% - ${gapPx}px)`,
          height: `calc(${cell.h * 100}% - ${gapPx}px)`,
        }}
        className={`group/slot flex items-center justify-center ${
          isDragged ? 'opacity-40' : 'opacity-100'
        } ${isSelected ? 'z-30' : 'z-10'}`}
      >
        <div
          data-slot-drag="1"
          style={{
            width: `${tightW * frameScale * 100}%`,
            height: `${tightH * frameScale * 100}%`,
            border: borderPx > 0 ? `${borderPx}px solid ${appearance.borderColor}` : 'none',
          }}
          className={`relative transition-shadow bg-transparent ${
            panMode ? 'cursor-grab active:cursor-grabbing' : 'cursor-move'
          } ${isDropTarget ? 'ring-1 ring-[#B5944E]' : ''} ${
            isSelected
              ? panMode
                ? 'ring-2 ring-[#B5944E]/90 shadow-[0_8px_24px_rgba(30,29,27,0.16)]'
                : 'ring-1 ring-[#B5944E] shadow-[0_8px_24px_rgba(30,29,27,0.14)]'
              : ''
          }`}
        >
          <div className="w-full h-full overflow-hidden pointer-events-none">
            <PhotobookThumb
              src={src}
              collection={collection}
              preferredWidth={1600}
              alt=""
              draggable={false}
              onNaturalSize={(w, h) => reportNaturalSize(src, w, h)}
              className={`w-full h-full pointer-events-none select-none transition-transform duration-150 ${
                transform.fit === 'contain' ? 'object-contain' : 'object-cover'
              }`}
              style={{
                objectPosition:
                  transform.fit === 'contain'
                    ? '50% 50%'
                    : `${transform.focusX ?? 50}% ${transform.focusY ?? 50}%`,
                transform: transform.zoom && transform.zoom > 1 ? `scale(${transform.zoom})` : undefined,
              }}
            />
          </div>

          {showGuides && issue && (
            <div
              className={`absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-[4px] text-[9px] font-medium flex items-center gap-1 shadow-sm backdrop-blur-md border ${
                issue.severity === 'error'
                  ? 'bg-white/85 text-[#8C2D2D] border-[#8C2D2D]/25'
                  : 'bg-white/82 text-[#2C2A27] border-black/12'
              }`}
              title={`${issue.message} — ${issue.detail}`}
            >
              <AlertTriangle className="w-2.5 h-2.5" />
              <span className="tabular-nums">{issue.code === 'LOW_DPI' ? `${liveDpi} DPI` : 'Corte'}</span>
            </div>
          )}

          {isSelected && panMode && (
            <div className="absolute bottom-1.5 left-1.5 px-2 py-1 rounded-[4px] bg-white/82 text-[#2C2A27] border border-black/12 shadow-[0_2px_8px_rgba(30,29,27,0.12)] backdrop-blur-md text-[9px] font-medium flex items-center gap-1 pointer-events-none z-20">
              <Move className="w-2.5 h-2.5 text-[#8C6D2F]" />
              <span>Realocar</span>
            </div>
          )}

          <SlotFloatingToolbar
            visible={isSelected}
            hasReset={Boolean((transform.zoom && transform.zoom > 1.02) || frameScale < 0.99)}
            weight={weight}
            fit={transform.fit === 'contain' ? 'contain' : 'cover'}
            onCycleWeight={() => cyclePhotoWeight(src)}
            onToggleFit={() =>
              updateSlotTransform(pageIndex, imgIdx, {
                fit: transform.fit === 'contain' ? 'cover' : 'contain',
              })
            }
            onSpanSpread={() => spanSinglePhotoAcrossSpread(src)}
            onZoomIn={() =>
              updateSlotTransform(pageIndex, imgIdx, {
                zoom: Math.min(2.6, Number(((transform.zoom || 1) + 0.15).toFixed(2))),
              })
            }
            onReset={() =>
              updateSlotTransform(pageIndex, imgIdx, {
                zoom: 1,
                frameScale: 1,
                focusX: 50,
                focusY: 50,
              })
            }
            onRemove={() => removeImageFromPage(pageIndex, imgIdx)}
          />

          {/* 8 Minimal editorial resize handles — hug exact photo contour & drag freely across center fold */}
          {isSelected && (
            <>
              {(
                [
                  { h: 'nw', cls: '-top-1.5 -left-1.5 w-2.5 h-2.5 rounded-full cursor-nwse-resize' },
                  { h: 'ne', cls: '-top-1.5 -right-1.5 w-2.5 h-2.5 rounded-full cursor-nesw-resize' },
                  { h: 'sw', cls: '-bottom-1.5 -left-1.5 w-2.5 h-2.5 rounded-full cursor-nesw-resize' },
                  { h: 'se', cls: '-bottom-1.5 -right-1.5 w-2.5 h-2.5 rounded-full cursor-nwse-resize' },
                  { h: 'n', cls: '-top-1 left-1/2 -translate-x-1/2 w-5 h-1.5 rounded-full cursor-ns-resize' },
                  { h: 's', cls: '-bottom-1 left-1/2 -translate-x-1/2 w-5 h-1.5 rounded-full cursor-ns-resize' },
                  { h: 'w', cls: 'top-1/2 -left-1 -translate-y-1/2 w-1.5 h-5 rounded-full cursor-ew-resize' },
                  { h: 'e', cls: 'top-1/2 -right-1 -translate-y-1/2 w-1.5 h-5 rounded-full cursor-ew-resize' },
                ] as const
              ).map(({ h, cls }) => (
                <button
                  key={h}
                  type="button"
                  onPointerDown={(e) => startHandleResize(e, h)}
                  onClick={(e) => e.stopPropagation()}
                  className={`absolute ${cls} bg-[#B5944E] ring-1 ring-white z-40 shadow-sm touch-none`}
                  title="Arraste para redimensionar livremente ou cruzar entre as páginas"
                />
              ))}
            </>
          )}
        </div>
      </div>
    );
  };

  const renderPageCaptionOverlay = (pageIdx: number) => {
    const cap = captions[pageIdx];
    if (!cap || (!cap.text?.trim() && !cap.subtitle?.trim())) return null;
    const alignClass =
      cap.align === 'left' ? 'text-left' : cap.align === 'right' ? 'text-right' : 'text-center';
    const posClass = cap.position === 'top' ? 'top-2' : 'bottom-2';
    const sizeClass =
      cap.size === 'lg' ? 'text-base sm:text-lg' : cap.size === 'sm' ? 'text-[10px]' : 'text-xs sm:text-sm';
    return (
      <div
        className={`absolute ${posClass} left-[5.5%] right-[5.5%] pointer-events-none z-20 ${alignClass}`}
        style={{ color: cap.color || (isDarkBg ? '#F4F4F5' : '#27272A') }}
      >
        {cap.text?.trim() && (
          <div
            className={`font-semibold leading-tight truncate ${sizeClass}`}
            style={{
              fontFamily:
                cap.fontFamily === 'sans'
                  ? '"Plus Jakarta Sans", sans-serif'
                  : '"Cormorant Garamond", Georgia, serif',
            }}
          >
            {cap.text}
          </div>
        )}
        {cap.subtitle?.trim() && (
          <div className="text-[8px] uppercase tracking-[0.2em] opacity-70 truncate">
            {cap.subtitle}
          </div>
        )}
      </div>
    );
  };

  const renderPage = (pageIndex: number) => {
    const pageImages = bookPages[pageIndex] || [];
    const hasSelectedSlot = selectedSlot?.pageIndex === pageIndex;
    const isDropEmpty = dragOverTarget === `page:${pageIndex}`;
    const cells = getLayoutCells(
      pageImages.length,
      pageLayouts[pageIndex] || 0,
      customCells[pageIndex]
    );

    return (
      <div
        onClick={() => {
          setSelectedPageIndex(pageIndex);
          setSelectedSlot(null);
          setTitleIdentitySelected(false);
          setSelectedTitlePart(null);
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOverTarget(`page:${pageIndex}`);
        }}
        onDragLeave={() => {
          if (dragOverTarget === `page:${pageIndex}`) setDragOverTarget(null);
        }}
        onDrop={(e) => handleDropOnEmptyPage(e, pageIndex)}
        className={`flex-1 relative bg-transparent ${
          hasSelectedSlot ? 'z-20' : selectedPageIndex === pageIndex ? 'z-10' : 'z-0'
        } ${isDropEmpty && pageImages.length === 0 ? 'ring-1 ring-inset ring-[#B5944E]/60' : ''}`}
      >
        <div
          data-page-container={pageIndex}
          className="absolute"
          style={{ inset: `${Math.max(0, Math.min(20, appearance.pageMarginPct ?? 11))}%` }}
        >
          {pageImages.length === 0 ? (
            (appearance.includeTitleSpread ?? true) && pageIndex === 1 ? (
              (() => {
                const resolvedIdentity = resolveTitleSpreadIdentity(coverConfig, appearance.bgColor);
                const isScriptTitle = isScriptFontFamily(resolvedIdentity.titleFont);
                const displayTitle = formatCoverTitleForFont(
                  coverConfig.title || 'Nossa História',
                  resolvedIdentity.titleFont
                );
                const hasCoverLogo = Boolean(coverConfig.logoUrl);
                const hideLogo = Boolean(appearance.titlePageHideLogo);
                const hideIdentity = Boolean(appearance.titlePageHideIdentity);
                const isLogoDecoupled = Boolean(appearance.titlePageLogoDecoupled);
                const isIdDecoupled = Boolean(appearance.titlePageIdentityDecoupled);
                const idScale = Math.max(0.45, Math.min(2.4, appearance.titlePageIdentityScale ?? 1));
                const hiddenParts = appearance.titlePageHiddenParts || [];
                const logoScale = Math.max(0.14, Math.min(0.92, appearance.titlePageLogoScale ?? 0.42));
                const logoDisplayUrl = hasCoverLogo
                  ? resolvePhotobookDisplayUrl(coverConfig.logoUrl!, collection)
                  : '';
                const tint = coverConfig.logoTint || 'original';
                const logoFilter =
                  tint === 'light'
                    ? resolvedIdentity.isDarkBg
                      ? 'brightness(0) invert(1)'
                      : 'brightness(0)'
                    : tint === 'dark'
                    ? resolvedIdentity.isDarkBg
                      ? 'brightness(0) invert(1)'
                      : 'brightness(0)'
                    : tint === 'foil'
                    ? 'brightness(0) saturate(100%) invert(61%) sepia(26%) saturate(650%) hue-rotate(8deg) brightness(94%) contrast(88%)'
                    : undefined;

                const updateTitleLogo = (patch: Partial<PhotobookAppearance>) => {
                  const next = { ...appearance, ...patch };
                  setAppearance(next);
                  persist({ albumAppearance: next });
                };

                const startIdentityResize = (
                  e: React.PointerEvent<HTMLDivElement>,
                  handle: string
                ) => {
                  e.preventDefault();
                  e.stopPropagation();
                  const startScale = idScale;
                  const startClientX = e.clientX;
                  const startClientY = e.clientY;
                  const onMove = (mv: PointerEvent) => {
                    const dx = mv.clientX - startClientX;
                    const dy = mv.clientY - startClientY;
                    const signX = handle.includes('w') ? -1 : handle.includes('e') ? 1 : 0;
                    const signY = handle.includes('n') ? -1 : handle.includes('s') ? 1 : 0;
                    const delta =
                      signX !== 0 && signY !== 0
                        ? (dx * signX + dy * signY) * 0.5
                        : signX !== 0
                        ? dx * signX
                        : dy * signY;
                    const nextScale = Math.max(
                      0.45,
                      Math.min(2.4, Number((startScale + delta / 110).toFixed(2)))
                    );
                    setAppearance((prev) => ({ ...prev, titlePageIdentityScale: nextScale }));
                  };
                  const onUp = () => {
                    window.removeEventListener('pointermove', onMove);
                    window.removeEventListener('pointerup', onUp);
                    window.removeEventListener('pointercancel', onUp);
                    setAppearance((prev) => {
                      persist({ albumAppearance: prev });
                      return prev;
                    });
                  };
                  window.addEventListener('pointermove', onMove);
                  window.addEventListener('pointerup', onUp);
                  window.addEventListener('pointercancel', onUp);
                };

                const decoupleIdentityElements = () => {
                  const defaultParts: NonNullable<PhotobookAppearance['titlePagePartPos']> = {
                    ornament: { x: 50, y: Math.max(14, 52 - 10.5 * idScale), scale: idScale },
                    logo: {
                      x: appearance.titlePageLogoX ?? 50,
                      y: appearance.titlePageLogoY ?? 34,
                      scale: logoScale,
                    },
                    title: { x: 50, y: 52, scale: idScale },
                    subtitle: { x: 50, y: Math.min(86, 52 + (isScriptTitle ? 7.8 : 6.8) * idScale), scale: idScale },
                    date: { x: 50, y: Math.min(90, 52 + (isScriptTitle ? 11.6 : 10.5) * idScale), scale: idScale },
                  };
                  updateTitleLogo({
                    titlePageIdentityDecoupled: true,
                    titlePagePartPos: { ...defaultParts, ...(appearance.titlePagePartPos || {}) },
                  });
                  setTitleIdentitySelected(false);
                };

                if (hideIdentity) {
                  return (
                    <div className="w-full h-full flex items-center justify-center">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          updateTitleLogo({
                            titlePageHideIdentity: false,
                            titlePageHiddenParts: [],
                          });
                        }}
                        className="opacity-35 hover:opacity-100 px-3 py-1.5 rounded-md border border-dashed border-[#B5944E]/60 text-[10px] font-medium uppercase tracking-[0.16em] text-[#8C6D2F] bg-white/70 hover:bg-white transition-all cursor-pointer"
                      >
                        + Restaurar identidade
                      </button>
                    </div>
                  );
                }

                if (isIdDecoupled) {
                  // When decoupled, individual draggable/resizable/deletable blocks render over the full page container below!
                  return <div className="w-full h-full pointer-events-none" />;
                }

                const showOrnament =
                  !hasCoverLogo &&
                  !hideLogo &&
                  !hiddenParts.includes('ornament') &&
                  resolvedIdentity.ornamentId &&
                  resolvedIdentity.ornamentId !== 'none';
                const showTitle = !hiddenParts.includes('title');
                const showSubtitle = Boolean(coverConfig.subtitle && !hiddenParts.includes('subtitle'));
                const showDate = Boolean(coverConfig.dateText && !hiddenParts.includes('date'));
                const isBoxActive = titleIdentitySelected || titleEditorOpen;

                const renderToolbar = (placeBelow = false) => (
                  <div
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => e.stopPropagation()}
                    className={`absolute left-1/2 -translate-x-1/2 ${
                      placeBelow ? 'top-full mt-2' : 'bottom-full mb-2'
                    } flex items-center gap-0.5 px-1.5 py-1 rounded-md bg-white/94 border border-black/12 shadow-[0_6px_20px_rgba(0,0,0,0.16)] text-[#2B2C2E] z-40 whitespace-nowrap transition-opacity duration-150 ${
                      titleLogoDragging ? 'opacity-100' : 'opacity-0 group-hover/tlogo:opacity-100'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        updateTitleLogo({
                          titlePageLogoScale: Math.max(0.14, Number((logoScale - 0.06).toFixed(2))),
                        })
                      }
                      className="p-1 rounded hover:bg-black/8 transition-colors cursor-pointer"
                      title="Diminuir logo"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="px-1 text-[10px] font-semibold tabular-nums min-w-[34px] text-center">
                      {Math.round(logoScale * 100)}%
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateTitleLogo({
                          titlePageLogoScale: Math.min(0.92, Number((logoScale + 0.06).toFixed(2))),
                        })
                      }
                      className="p-1 rounded hover:bg-black/8 transition-colors cursor-pointer"
                      title="Aumentar logo"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                    <span className="w-px h-3.5 bg-black/12 mx-0.5" />
                    <button
                      type="button"
                      onClick={() =>
                        updateTitleLogo(
                          isLogoDecoupled
                            ? { titlePageLogoDecoupled: false, titlePageLogoX: 50, titlePageLogoY: 36 }
                            : { titlePageLogoDecoupled: true }
                        )
                      }
                      className={`px-1.5 py-0.5 rounded text-[10px] font-semibold flex items-center gap-1 transition-colors cursor-pointer ${
                        isLogoDecoupled
                          ? 'bg-[#B5944E]/20 text-[#7A5F24] ring-1 ring-[#B5944E]/50'
                          : 'hover:bg-black/8'
                      }`}
                      title={
                        isLogoDecoupled
                          ? 'Reacoplar logo acima do título'
                          : 'Desacoplar logo para mover livremente'
                      }
                    >
                      <Layers className="w-3 h-3" />
                      {isLogoDecoupled ? 'Solto' : 'Desacoplar'}
                    </button>
                    <span className="w-px h-3.5 bg-black/12 mx-0.5" />
                    <button
                      type="button"
                      onClick={() => updateTitleLogo({ titlePageHideLogo: true })}
                      className="p-1 rounded text-rose-700 hover:bg-rose-500/12 transition-colors cursor-pointer"
                      title="Remover logo desta página (mantém na capa)"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                );

                return (
                  <div
                    className="w-full h-full flex flex-col items-center justify-center text-center px-4 select-none"
                    style={{ color: resolvedIdentity.inkColor }}
                  >
                    {hasCoverLogo && !hideLogo && !isLogoDecoupled && !hiddenParts.includes('logo') && (
                      <div
                        className="group/tlogo relative mb-4 flex items-center justify-center rounded transition-all hover:ring-1 hover:ring-[#B5944E]/60 hover:bg-black/[0.02] p-1"
                        style={{ width: `${Math.min(100, logoScale * 125)}%`, maxWidth: '94%' }}
                      >
                        <img
                          src={logoDisplayUrl}
                          alt="Logo do casamento"
                          draggable={false}
                          className="w-full h-auto object-contain pointer-events-none select-none"
                          style={{
                            ...(logoFilter ? { filter: logoFilter } : {}),
                            mixBlendMode: resolvedIdentity.logoBlendMode,
                          }}
                        />
                        {renderToolbar(false)}
                      </div>
                    )}

                    <div
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedPageIndex(pageIndex);
                        setSelectedSlot(null);
                        setTitleIdentitySelected(true);
                        setSelectedTitlePart(null);
                      }}
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        setTitleIdentitySelected(true);
                        setTitleEditorOpen(true);
                      }}
                      className={`group/tidentity relative flex flex-col items-center justify-center rounded-[2px] px-4 py-3 cursor-pointer transition-all ${
                        isBoxActive
                          ? 'ring-[1.5px] ring-[#B5944E] bg-[#B5944E]/[0.03]'
                          : 'hover:ring-1 hover:ring-[#B5944E]/55 hover:bg-black/[0.015]'
                      }`}
                      style={{
                        mixBlendMode: resolvedIdentity.identityBlendMode,
                        transform: `scale(${idScale})`,
                        transformOrigin: 'center center',
                      }}
                      title="Clique para selecionar e redimensionar · Duplo clique para editar"
                    >
                      {showOrnament && (
                        <EditorialOrnamentSvg
                          ornamentId={resolvedIdentity.ornamentId}
                          color={resolvedIdentity.accentColor}
                          className="w-24 h-10 mb-3 opacity-90 pointer-events-none"
                        />
                      )}
                      {showTitle && (
                        <p
                          className={`${
                            isScriptTitle
                              ? 'text-3xl md:text-4xl leading-[1.08]'
                              : 'text-xl md:text-2xl tracking-wide leading-tight'
                          } font-normal pointer-events-none`}
                          style={{
                            fontFamily: resolvedIdentity.titleFont,
                            fontStyle: resolvedIdentity.displayStyle as React.CSSProperties['fontStyle'],
                          }}
                        >
                          {displayTitle}
                        </p>
                      )}
                      {showSubtitle && (
                        <p
                          className="mt-2 text-[9px] uppercase tracking-[0.34em] opacity-70 pointer-events-none"
                          style={{ fontFamily: resolvedIdentity.bodyFont }}
                        >
                          {coverConfig.subtitle}
                        </p>
                      )}
                      {showDate && (
                        <p
                          className="mt-1 text-[8px] uppercase tracking-[0.26em] opacity-48 pointer-events-none"
                          style={{ fontFamily: resolvedIdentity.bodyFont }}
                        >
                          {coverConfig.dateText}
                        </p>
                      )}

                      {/* Golden resize handles matching selected photos */}
                      {isBoxActive &&
                        [
                          { h: 'nw', cls: '-top-1.5 -left-1.5 w-2.5 h-2.5 rounded-full cursor-nwse-resize' },
                          { h: 'ne', cls: '-top-1.5 -right-1.5 w-2.5 h-2.5 rounded-full cursor-nesw-resize' },
                          { h: 'sw', cls: '-bottom-1.5 -left-1.5 w-2.5 h-2.5 rounded-full cursor-nesw-resize' },
                          { h: 'se', cls: '-bottom-1.5 -right-1.5 w-2.5 h-2.5 rounded-full cursor-nwse-resize' },
                          { h: 'n', cls: '-top-1 left-1/2 -translate-x-1/2 w-5 h-1.5 rounded-full cursor-ns-resize' },
                          { h: 's', cls: '-bottom-1 left-1/2 -translate-x-1/2 w-5 h-1.5 rounded-full cursor-ns-resize' },
                          { h: 'w', cls: 'top-1/2 -left-1 -translate-y-1/2 w-1.5 h-5 rounded-full cursor-ew-resize' },
                          { h: 'e', cls: 'top-1/2 -right-1 -translate-y-1/2 w-1.5 h-5 rounded-full cursor-ew-resize' },
                        ].map(({ h, cls }) => (
                          <div
                            key={h}
                            onPointerDown={(e) => startIdentityResize(e, h)}
                            className={`absolute ${cls} bg-[#B5944E] ring-1 ring-white z-40 shadow-sm touch-none`}
                            title="Arraste para aumentar ou diminuir"
                          />
                        ))}

                      {/* Floating editorial toolbar (counter-scaled so buttons stay crisp at any size) */}
                      <div
                        onClick={(e) => e.stopPropagation()}
                        onPointerDown={(e) => e.stopPropagation()}
                        style={{
                          transform: `translateX(-50%) scale(${Math.min(1.35, Math.max(0.65, 1 / idScale))})`,
                          transformOrigin: 'bottom center',
                        }}
                        className={`absolute bottom-full left-1/2 mb-2.5 flex items-center gap-0.5 px-1.5 py-1 rounded-md bg-white/94 border border-black/12 shadow-[0_6px_20px_rgba(0,0,0,0.16)] text-[#2B2C2E] z-50 whitespace-nowrap transition-opacity duration-150 ${
                          isBoxActive
                            ? 'opacity-100 pointer-events-auto'
                            : 'opacity-0 pointer-events-none group-hover/tidentity:opacity-100 group-hover/tidentity:pointer-events-auto'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            updateTitleLogo({
                              titlePageIdentityScale: Math.max(0.45, Number((idScale - 0.1).toFixed(2))),
                            })
                          }
                          className="p-1 rounded hover:bg-black/8 cursor-pointer"
                          title="Diminuir"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-1 text-[10px] font-semibold tabular-nums min-w-[34px] text-center">
                          {Math.round(idScale * 100)}%
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateTitleLogo({
                              titlePageIdentityScale: Math.min(2.4, Number((idScale + 0.1).toFixed(2))),
                            })
                          }
                          className="p-1 rounded hover:bg-black/8 cursor-pointer"
                          title="Aumentar"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                        <span className="w-px h-3.5 bg-black/12 mx-0.5" />
                        <button
                          type="button"
                          onClick={decoupleIdentityElements}
                          className="px-1.5 py-0.5 rounded text-[10px] font-semibold flex items-center gap-1 hover:bg-black/8 cursor-pointer"
                          title="Desacoplar ornamento, título, subtítulo e data para mover ou deletar separadamente"
                        >
                          <Layers className="w-3 h-3" />
                          Desacoplar
                        </button>
                        <button
                          type="button"
                          onClick={() => setTitleEditorOpen((v) => !v)}
                          className={`px-1.5 py-0.5 rounded text-[10px] font-semibold cursor-pointer transition-colors ${
                            titleEditorOpen ? 'bg-[#B5944E]/20 text-[#7A5F24]' : 'hover:bg-black/8'
                          }`}
                          title="Editar texto, tipografia, ornamento e mesclagem"
                        >
                          Editar
                        </button>
                        <span className="w-px h-3.5 bg-black/12 mx-0.5" />
                        <button
                          type="button"
                          onClick={() => {
                            setTitleIdentitySelected(false);
                            setTitleEditorOpen(false);
                            updateTitleLogo({ titlePageHideIdentity: true });
                          }}
                          className="p-1 rounded text-rose-700 hover:bg-rose-500/12 cursor-pointer"
                          title="Deletar identidade desta página (mantém na capa)"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })()
            ) : (
              <div
                className="w-full h-full flex flex-col items-center justify-center gap-2 select-none"
                style={{ color: isDarkBg ? 'rgba(255,255,255,0.28)' : 'rgba(30,29,27,0.24)' }}
              >
                <ImageIcon className="w-7 h-7 stroke-[1.25]" />
                <p className="text-[10px] tracking-[0.2em] uppercase font-medium">
                  Arraste uma foto
                </p>
              </div>
            )
          ) : (
            pageImages.map((src, idx) => {
              const cell = cells[idx] || { x: 0, y: 0, w: 1, h: 1 };
              return renderSlot(src, pageIndex, idx, cell, false);
            })
          )}
        </div>

        {/* Decoupled opening identity elements rendered over full page coords (independent move, resize & delete!) */}
        {pageImages.length === 0 &&
          (appearance.includeTitleSpread ?? true) &&
          pageIndex === 1 &&
          !appearance.titlePageHideIdentity &&
          appearance.titlePageIdentityDecoupled &&
          (() => {
            const resolvedIdentity = resolveTitleSpreadIdentity(coverConfig, appearance.bgColor);
            const isScriptTitle = isScriptFontFamily(resolvedIdentity.titleFont);
            const displayTitle = formatCoverTitleForFont(
              coverConfig.title || 'Nossa História',
              resolvedIdentity.titleFont
            );
            const hasCoverLogo = Boolean(coverConfig.logoUrl);
            const hideLogo = Boolean(appearance.titlePageHideLogo);
            const hiddenSet = new Set(appearance.titlePageHiddenParts || []);
            const partsPos = appearance.titlePagePartPos || {};
            const baseIdScale = Math.max(0.45, Math.min(2.4, appearance.titlePageIdentityScale ?? 1));
            const baseLogoScale = Math.max(0.14, Math.min(0.92, appearance.titlePageLogoScale ?? 0.42));

            const updateTitleApp = (patch: Partial<PhotobookAppearance>) => {
              const next = { ...appearance, ...patch };
              setAppearance(next);
              persist({ albumAppearance: next });
            };

            const hideSinglePart = (role: 'ornament' | 'logo' | 'title' | 'subtitle' | 'date') => {
              const nextHidden = Array.from(new Set([...(appearance.titlePageHiddenParts || []), role]));
              updateTitleApp({ titlePageHiddenParts: nextHidden });
              if (selectedTitlePart === role) setSelectedTitlePart(null);
            };

            const makePartDragHandlers = (role: 'ornament' | 'logo' | 'title' | 'subtitle' | 'date', x: number, y: number) => ({
              onPointerDown: (e: React.PointerEvent<HTMLDivElement>) => {
                e.preventDefault();
                e.stopPropagation();
                const pageEl = e.currentTarget.parentElement;
                if (!pageEl) return;
                setSelectedTitlePart(role);
                e.currentTarget.setPointerCapture(e.pointerId);
                titlePartDragRef.current = {
                  role,
                  startClientX: e.clientX,
                  startClientY: e.clientY,
                  startX: x,
                  startY: y,
                  pageRect: pageEl.getBoundingClientRect(),
                  moved: false,
                };
                setTitleLogoDragging(true);
              },
              onPointerMove: (e: React.PointerEvent<HTMLDivElement>) => {
                const drag = titlePartDragRef.current;
                if (!drag || drag.role !== role || drag.pageRect.width <= 0 || drag.pageRect.height <= 0) return;
                const dxPx = e.clientX - drag.startClientX;
                const dyPx = e.clientY - drag.startClientY;
                if (Math.hypot(dxPx, dyPx) > 2) drag.moved = true;
                let nextX = Math.max(6, Math.min(94, Number((drag.startX + (dxPx / drag.pageRect.width) * 100).toFixed(1))));
                let nextY = Math.max(6, Math.min(94, Number((drag.startY + (dyPx / drag.pageRect.height) * 100).toFixed(1))));
                const snappedV = Math.abs(nextX - 50) <= 2.4;
                const snappedH = Math.abs(nextY - 50) <= 2.4;
                if (snappedV) nextX = 50;
                if (snappedH) nextY = 50;
                setTitleLogoSnap({ v: snappedV, h: snappedH });
                setAppearance((prev) => ({
                  ...prev,
                  titlePagePartPos: {
                    ...(prev.titlePagePartPos || {}),
                    [role]: {
                      ...(prev.titlePagePartPos?.[role] || {}),
                      x: nextX,
                      y: nextY,
                    },
                  },
                }));
              },
              onPointerUp: (e: React.PointerEvent<HTMLDivElement>) => {
                const drag = titlePartDragRef.current;
                if (!drag || drag.role !== role) return;
                titlePartDragRef.current = null;
                setTitleLogoDragging(false);
                setTitleLogoSnap({ v: false, h: false });
                try {
                  e.currentTarget.releasePointerCapture(e.pointerId);
                } catch {
                  // ignore
                }
                setAppearance((prev) => {
                  persist({ albumAppearance: prev });
                  return prev;
                });
              },
            });

            const startPartResize = (
              e: React.PointerEvent<HTMLDivElement>,
              role: 'ornament' | 'logo' | 'title' | 'subtitle' | 'date',
              curScale: number,
              x: number,
              y: number
            ) => {
              e.preventDefault();
              e.stopPropagation();
              const isLogoRole = role === 'logo';
              const minS = isLogoRole ? 0.14 : 0.45;
              const maxS = isLogoRole ? 0.92 : 2.4;
              const div = isLogoRole ? 220 : 100;
              const startX = e.clientX;
              const startY = e.clientY;
              const onMove = (mv: PointerEvent) => {
                const delta = (mv.clientX - startX + (mv.clientY - startY)) * 0.5;
                const nextS = Math.max(minS, Math.min(maxS, Number((curScale + delta / div).toFixed(2))));
                setAppearance((prev) => ({
                  ...prev,
                  titlePagePartPos: {
                    ...(prev.titlePagePartPos || {}),
                    [role]: {
                      x: prev.titlePagePartPos?.[role]?.x ?? x,
                      y: prev.titlePagePartPos?.[role]?.y ?? y,
                      scale: nextS,
                    },
                  },
                }));
              };
              const onUp = () => {
                window.removeEventListener('pointermove', onMove);
                window.removeEventListener('pointerup', onUp);
                window.removeEventListener('pointercancel', onUp);
                setAppearance((prev) => {
                  persist({ albumAppearance: prev });
                  return prev;
                });
              };
              window.addEventListener('pointermove', onMove);
              window.addEventListener('pointerup', onUp);
              window.addEventListener('pointercancel', onUp);
            };

            const parts: {
              role: 'ornament' | 'logo' | 'title' | 'subtitle' | 'date';
              label: string;
              x: number;
              y: number;
              scale: number;
              node: React.ReactNode;
            }[] = [];

            if (hasCoverLogo && !hideLogo && !hiddenSet.has('logo')) {
              const p = partsPos.logo || { x: appearance.titlePageLogoX ?? 50, y: appearance.titlePageLogoY ?? 34, scale: baseLogoScale };
              const tint = coverConfig.logoTint || 'original';
              const logoFilter =
                tint === 'light'
                  ? resolvedIdentity.isDarkBg ? 'brightness(0) invert(1)' : 'brightness(0)'
                  : tint === 'dark'
                  ? resolvedIdentity.isDarkBg ? 'brightness(0) invert(1)' : 'brightness(0)'
                  : tint === 'foil'
                  ? 'brightness(0) saturate(100%) invert(61%) sepia(26%) saturate(650%) hue-rotate(8deg) brightness(94%) contrast(88%)'
                  : undefined;
              parts.push({
                role: 'logo',
                label: 'Logo',
                x: p.x,
                y: p.y,
                scale: p.scale ?? baseLogoScale,
                node: (
                  <img
                    src={resolvePhotobookDisplayUrl(coverConfig.logoUrl!, collection)}
                    alt="Logo"
                    draggable={false}
                    className="w-full h-auto object-contain pointer-events-none select-none"
                    style={{
                      ...(logoFilter ? { filter: logoFilter } : {}),
                      mixBlendMode: resolvedIdentity.logoBlendMode,
                    }}
                  />
                ),
              });
            }

            if (!hasCoverLogo && !hideLogo && !hiddenSet.has('ornament') && resolvedIdentity.ornamentId !== 'none') {
              const p = partsPos.ornament || { x: 50, y: 40, scale: baseIdScale };
              parts.push({
                role: 'ornament',
                label: 'Ornamento',
                x: p.x,
                y: p.y,
                scale: p.scale ?? baseIdScale,
                node: (
                  <EditorialOrnamentSvg
                    ornamentId={resolvedIdentity.ornamentId}
                    color={resolvedIdentity.accentColor}
                    className="w-24 h-10 opacity-90 pointer-events-none"
                  />
                ),
              });
            }

            if (!hiddenSet.has('title')) {
              const p = partsPos.title || { x: 50, y: 52, scale: baseIdScale };
              parts.push({
                role: 'title',
                label: 'Título',
                x: p.x,
                y: p.y,
                scale: p.scale ?? baseIdScale,
                node: (
                  <p
                    className={`${
                      isScriptTitle
                        ? 'text-3xl md:text-4xl leading-[1.08]'
                        : 'text-xl md:text-2xl tracking-wide leading-tight'
                    } font-normal whitespace-nowrap pointer-events-none`}
                    style={{
                      fontFamily: resolvedIdentity.titleFont,
                      fontStyle: resolvedIdentity.displayStyle as React.CSSProperties['fontStyle'],
                      color: resolvedIdentity.inkColor,
                    }}
                  >
                    {displayTitle}
                  </p>
                ),
              });
            }

            if (coverConfig.subtitle && !hiddenSet.has('subtitle')) {
              const p = partsPos.subtitle || { x: 50, y: 60, scale: baseIdScale };
              parts.push({
                role: 'subtitle',
                label: 'Subtítulo',
                x: p.x,
                y: p.y,
                scale: p.scale ?? baseIdScale,
                node: (
                  <p
                    className="text-[9px] uppercase tracking-[0.34em] opacity-70 whitespace-nowrap pointer-events-none"
                    style={{
                      fontFamily: resolvedIdentity.bodyFont,
                      color: resolvedIdentity.inkColor,
                    }}
                  >
                    {coverConfig.subtitle}
                  </p>
                ),
              });
            }

            if (coverConfig.dateText && !hiddenSet.has('date')) {
              const p = partsPos.date || { x: 50, y: 65, scale: baseIdScale };
              parts.push({
                role: 'date',
                label: 'Data',
                x: p.x,
                y: p.y,
                scale: p.scale ?? baseIdScale,
                node: (
                  <p
                    className="text-[8px] uppercase tracking-[0.26em] opacity-48 whitespace-nowrap pointer-events-none"
                    style={{
                      fontFamily: resolvedIdentity.bodyFont,
                      color: resolvedIdentity.inkColor,
                    }}
                  >
                    {coverConfig.dateText}
                  </p>
                ),
              });
            }

            return (
              <>
                {titleLogoDragging && titleLogoSnap.v && (
                  <div className="pointer-events-none absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-px bg-[#B5944E] shadow-[0_0_6px_rgba(181,148,78,0.8)] z-30" />
                )}
                {titleLogoDragging && titleLogoSnap.h && (
                  <div className="pointer-events-none absolute left-0 right-0 top-1/2 -translate-y-1/2 h-px bg-[#B5944E] shadow-[0_0_6px_rgba(181,148,78,0.8)] z-30" />
                )}
                {parts.map((item) => {
                  const isActive = selectedTitlePart === item.role;
                  const isLogoRole = item.role === 'logo';
                  const dragHandlers = makePartDragHandlers(item.role, item.x, item.y);
                  const placeBelow = item.y < 18;
                  return (
                    <div
                      key={item.role}
                      {...dragHandlers}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedPageIndex(pageIndex);
                        setSelectedSlot(null);
                        setSelectedTitlePart(item.role);
                      }}
                      style={{
                        left: `${item.x}%`,
                        top: `${item.y}%`,
                        width: isLogoRole ? `${item.scale * 100}%` : undefined,
                        transform: isLogoRole
                          ? 'translate(-50%, -50%)'
                          : `translate(-50%, -50%) scale(${item.scale})`,
                        mixBlendMode: isLogoRole ? undefined : resolvedIdentity.identityBlendMode,
                      }}
                      className={`group/tpart absolute z-30 px-2 py-1 rounded-[2px] select-none cursor-grab active:cursor-grabbing transition-shadow ${
                        isActive
                          ? 'ring-[1.5px] ring-[#B5944E] bg-[#B5944E]/[0.05]'
                          : 'hover:ring-1 hover:ring-[#B5944E]/60 hover:bg-black/[0.02]'
                      }`}
                      title={`Arraste para mover ${item.label.toLowerCase()}`}
                    >
                      {item.node}
                      {isActive &&
                        ['nw', 'ne', 'sw', 'se'].map((h) => {
                          const cls =
                            h === 'nw'
                              ? '-top-1.5 -left-1.5 cursor-nwse-resize'
                              : h === 'ne'
                              ? '-top-1.5 -right-1.5 cursor-nesw-resize'
                              : h === 'sw'
                              ? '-bottom-1.5 -left-1.5 cursor-nesw-resize'
                              : '-bottom-1.5 -right-1.5 cursor-nwse-resize';
                          return (
                            <div
                              key={h}
                              onPointerDown={(e) => startPartResize(e, item.role, item.scale, item.x, item.y)}
                              className={`absolute ${cls} w-2.5 h-2.5 rounded-full bg-[#B5944E] ring-1 ring-white z-40 shadow-sm touch-none`}
                              title="Arraste para redimensionar"
                            />
                          );
                        })}
                      <div
                        onClick={(e) => e.stopPropagation()}
                        onPointerDown={(e) => e.stopPropagation()}
                        style={{
                          transform: isLogoRole
                            ? 'translateX(-50%)'
                            : `translateX(-50%) scale(${Math.min(1.35, Math.max(0.65, 1 / item.scale))})`,
                          transformOrigin: placeBelow ? 'top center' : 'bottom center',
                        }}
                        className={`absolute left-1/2 ${
                          placeBelow ? 'top-full mt-2' : 'bottom-full mb-2'
                        } flex items-center gap-0.5 px-1.5 py-1 rounded-md bg-white/94 border border-black/12 shadow-[0_6px_20px_rgba(0,0,0,0.16)] text-[#2B2C2E] z-50 whitespace-nowrap transition-opacity ${
                          isActive
                            ? 'opacity-100 pointer-events-auto'
                            : 'opacity-0 pointer-events-none group-hover/tpart:opacity-100 group-hover/tpart:pointer-events-auto'
                        }`}
                      >
                        <span className="px-1 text-[9px] font-semibold uppercase tracking-wider opacity-65">
                          {item.label}
                        </span>
                        <span className="w-px h-3 bg-black/12 mx-0.5" />
                        <button
                          type="button"
                          onClick={() => updateTitleApp({ titlePageIdentityDecoupled: false })}
                          className="px-1.5 py-0.5 rounded text-[9px] font-semibold hover:bg-black/8 cursor-pointer"
                          title="Reacoplar todos os elementos"
                        >
                          Acoplar
                        </button>
                        <button
                          type="button"
                          onClick={() => setTitleEditorOpen(true)}
                          className="px-1.5 py-0.5 rounded text-[9px] font-semibold hover:bg-black/8 cursor-pointer"
                          title="Editar propriedades"
                        >
                          Editar
                        </button>
                        <span className="w-px h-3 bg-black/12 mx-0.5" />
                        <button
                          type="button"
                          onClick={() => hideSinglePart(item.role)}
                          className="p-1 rounded text-rose-700 hover:bg-rose-500/12 cursor-pointer"
                          title={`Deletar apenas ${item.label.toLowerCase()} desta página`}
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </>
            );
          })()}

        {/* Decoupled replicated cover logo rendered over full page coords (1:1 with PDF/2D/3D) */}
        {pageImages.length === 0 &&
          (appearance.includeTitleSpread ?? true) &&
          pageIndex === 1 &&
          coverConfig.logoUrl &&
          !appearance.titlePageHideLogo &&
          !appearance.titlePageHideIdentity &&
          !appearance.titlePageIdentityDecoupled &&
          appearance.titlePageLogoDecoupled &&
          (() => {
            const logoScale = Math.max(0.14, Math.min(0.92, appearance.titlePageLogoScale ?? 0.42));
            const logoX = appearance.titlePageLogoX ?? 50;
            const logoY = appearance.titlePageLogoY ?? 36;
            const logoDisplayUrl = resolvePhotobookDisplayUrl(coverConfig.logoUrl!, collection);
            const tint = coverConfig.logoTint || 'original';
            const logoFilter =
              tint === 'light'
                ? isDarkBg
                  ? 'brightness(0) invert(1)'
                  : 'brightness(0)'
                : tint === 'dark'
                ? isDarkBg
                  ? 'brightness(0) invert(1)'
                  : 'brightness(0)'
                : tint === 'foil'
                ? 'brightness(0) saturate(100%) invert(61%) sepia(26%) saturate(650%) hue-rotate(8deg) brightness(94%) contrast(88%)'
                : undefined;

            const updateTitleLogo = (patch: Partial<PhotobookAppearance>) => {
              const next = { ...appearance, ...patch };
              setAppearance(next);
              persist({ albumAppearance: next });
            };

            const onLogoPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
              e.preventDefault();
              e.stopPropagation();
              const pageEl = e.currentTarget.parentElement;
              if (!pageEl) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              titleLogoDragRef.current = {
                startClientX: e.clientX,
                startClientY: e.clientY,
                startX: logoX,
                startY: logoY,
                pageRect: pageEl.getBoundingClientRect(),
              };
              setTitleLogoDragging(true);
            };

            const onLogoPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
              const drag = titleLogoDragRef.current;
              if (!drag || drag.pageRect.width <= 0 || drag.pageRect.height <= 0) return;
              const dxPct = ((e.clientX - drag.startClientX) / drag.pageRect.width) * 100;
              const dyPct = ((e.clientY - drag.startClientY) / drag.pageRect.height) * 100;
              let nextX = Math.max(8, Math.min(92, Number((drag.startX + dxPct).toFixed(1))));
              let nextY = Math.max(8, Math.min(92, Number((drag.startY + dyPct).toFixed(1))));
              const snappedV = Math.abs(nextX - 50) <= 2.4;
              const snappedH = Math.abs(nextY - 50) <= 2.4;
              if (snappedV) nextX = 50;
              if (snappedH) nextY = 50;
              setTitleLogoSnap({ v: snappedV, h: snappedH });
              setAppearance((prev) => ({
                ...prev,
                titlePageLogoX: nextX,
                titlePageLogoY: nextY,
              }));
            };

            const onLogoPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
              const drag = titleLogoDragRef.current;
              if (!drag) return;
              titleLogoDragRef.current = null;
              setTitleLogoDragging(false);
              setTitleLogoSnap({ v: false, h: false });
              try {
                e.currentTarget.releasePointerCapture(e.pointerId);
              } catch {
                // ignore
              }
              setAppearance((prev) => {
                persist({ albumAppearance: prev });
                return prev;
              });
            };

            const placeBelow = logoY < 18;

            return (
              <>
                {titleLogoDragging && titleLogoSnap.v && (
                  <div className="pointer-events-none absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-px bg-[#B5944E] shadow-[0_0_6px_rgba(181,148,78,0.8)] z-30" />
                )}
                {titleLogoDragging && titleLogoSnap.h && (
                  <div className="pointer-events-none absolute left-0 right-0 top-1/2 -translate-y-1/2 h-px bg-[#B5944E] shadow-[0_0_6px_rgba(181,148,78,0.8)] z-30" />
                )}
                <div
                  onPointerDown={onLogoPointerDown}
                  onPointerMove={onLogoPointerMove}
                  onPointerUp={onLogoPointerUp}
                  onPointerCancel={onLogoPointerUp}
                  style={{
                    left: `${logoX}%`,
                    top: `${logoY}%`,
                    width: `${logoScale * 100}%`,
                    transform: 'translate(-50%, -50%)',
                  }}
                  className={`group/tlogo absolute z-30 p-1 rounded select-none cursor-grab active:cursor-grabbing transition-shadow ${
                    titleLogoDragging
                      ? 'ring-1 ring-[#B5944E] bg-[#B5944E]/10'
                      : 'hover:ring-1 hover:ring-[#B5944E]/70 hover:bg-black/[0.02]'
                  }`}
                  title="Arraste para mover o logo livremente"
                >
                  <img
                    src={logoDisplayUrl}
                    alt="Logo do casamento"
                    draggable={false}
                    className="w-full h-auto object-contain pointer-events-none select-none"
                    style={{
                      ...(logoFilter ? { filter: logoFilter } : {}),
                      mixBlendMode: coverConfig.logoBlendMode || 'normal',
                    }}
                  />
                  <div
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => e.stopPropagation()}
                    className={`absolute left-1/2 -translate-x-1/2 ${
                      placeBelow ? 'top-full mt-2' : 'bottom-full mb-2'
                    } flex items-center gap-0.5 px-1.5 py-1 rounded-md bg-white/92 border border-black/12 shadow-[0_6px_20px_rgba(0,0,0,0.16)] text-[#2B2C2E] z-40 whitespace-nowrap transition-opacity duration-150 ${
                      titleLogoDragging ? 'opacity-100' : 'opacity-0 group-hover/tlogo:opacity-100'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        updateTitleLogo({
                          titlePageLogoScale: Math.max(0.14, Number((logoScale - 0.06).toFixed(2))),
                        })
                      }
                      className="p-1 rounded hover:bg-black/8 transition-colors cursor-pointer"
                      title="Diminuir logo"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="px-1 text-[10px] font-semibold tabular-nums min-w-[34px] text-center">
                      {Math.round(logoScale * 100)}%
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateTitleLogo({
                          titlePageLogoScale: Math.min(0.92, Number((logoScale + 0.06).toFixed(2))),
                        })
                      }
                      className="p-1 rounded hover:bg-black/8 transition-colors cursor-pointer"
                      title="Aumentar logo"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                    <span className="w-px h-3.5 bg-black/12 mx-0.5" />
                    <button
                      type="button"
                      onClick={() =>
                        updateTitleLogo({
                          titlePageLogoDecoupled: false,
                          titlePageLogoX: 50,
                          titlePageLogoY: 36,
                        })
                      }
                      className="px-1.5 py-0.5 rounded text-[10px] font-semibold flex items-center gap-1 bg-[#B5944E]/20 text-[#7A5F24] ring-1 ring-[#B5944E]/50 cursor-pointer"
                      title="Reacoplar logo acima do título"
                    >
                      <Layers className="w-3 h-3" /> Solto
                    </button>
                    <span className="w-px h-3.5 bg-black/12 mx-0.5" />
                    <button
                      type="button"
                      onClick={() => updateTitleLogo({ titlePageHideLogo: true })}
                      className="p-1 rounded text-rose-700 hover:bg-rose-500/12 transition-colors cursor-pointer"
                      title="Remover logo desta página (mantém na capa)"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </>
            );
          })()}

        {renderPageCaptionOverlay(pageIndex)}

        {/* Invisible magnetic horizontal center guide — vertical page centers sit permanently on the spread overlay */}
        {snapGuides && snapGuides.cellsKey === pageIndex && snapGuides.hCenter && (
          <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-px bg-[#B5944E] pointer-events-none z-40" />
        )}

        {appearance.showPageNumbers !== false && (
          <div
            className={`absolute bottom-3 ${
              pageIndex % 2 === 0 ? 'left-5' : 'right-5'
            } text-[9px] font-medium tracking-[0.24em] pointer-events-none z-20 tabular-nums`}
            style={{
              color: isDarkBg ? 'rgba(255,255,255,0.38)' : 'rgba(30,29,27,0.32)',
            }}
          >
            {String(pageIndex + 1).padStart(2, '0')}
          </div>
        )}
      </div>
    );
  };

  // STEP 1: FORMAT
  if (step === 'format') {
    return (
      <div className="fixed inset-0 bg-[#F4F4F5] z-[100] flex flex-col items-center justify-center p-6 select-none animate-in fade-in duration-200">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-6 right-6 p-3 bg-white text-gray-500 hover:text-red-500 rounded-full shadow-sm transition-all cursor-pointer"
          title="Fechar"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="bg-white rounded-3xl p-5 sm:p-8 md:p-10 max-w-3xl w-full shadow-xl flex flex-col items-center">
          <div className="flex items-center gap-2 text-[#D05634] text-[10px] font-bold uppercase tracking-[0.22em] mb-2">
            <BookOpen className="w-3.5 h-3.5" /> Estúdio de Fotolivro
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-8 text-center">
            Formato e Tamanho do Álbum (cm)
          </h2>

          <div className="flex gap-6 sm:gap-10 mb-8 justify-center flex-wrap">
            {([
              { id: 'square' as const, label: 'Quadrado', box: 'w-28 h-28', inner: 'w-14 h-14' },
              { id: 'landscape' as const, label: 'Panorâmico', box: 'w-36 h-28', inner: 'w-[74px] h-12' },
              { id: 'portrait' as const, label: 'Vertical', box: 'w-24 h-28', inner: 'w-10 h-14' },
            ]).map((opt) => {
              const active = albumFormat === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setAlbumFormat(opt.id);
                    const nextSize = SIZE_OPTIONS[opt.id][0];
                    setAlbumSize(nextSize);
                    setSettings((prev) => ({ ...prev, tamanho: nextSize }));
                  }}
                  className="flex flex-col items-center gap-3 cursor-pointer group"
                >
                  <div
                    className={`${opt.box} rounded-xl border-2 flex items-center justify-center transition-all ${
                      active
                        ? 'border-[#0ab0c4] bg-cyan-50/50 shadow-md'
                        : 'border-gray-200 bg-gray-50 group-hover:border-gray-400'
                    }`}
                  >
                    <div
                      className={`${opt.inner} border-[3px] rounded-sm ${
                        active ? 'border-[#0ab0c4]' : 'border-gray-400'
                      }`}
                    />
                  </div>
                  <span
                    className={`text-xs font-bold uppercase tracking-wider ${
                      active ? 'text-[#0ab0c4]' : 'text-gray-500'
                    }`}
                  >
                    {opt.label}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 mb-10 flex-wrap justify-center">
            {SIZE_OPTIONS[albumFormat].map((size) => {
              const active = albumSize === size;
              return (
                <button
                  key={size}
                  type="button"
                  onClick={() => {
                    setAlbumSize(size);
                    setSettings((prev) => ({ ...prev, tamanho: size }));
                  }}
                  className={`px-5 py-2.5 rounded-xl text-sm font-bold border transition-all cursor-pointer tabular-nums ${
                    active
                      ? 'bg-[#18181b] text-white border-[#18181b]'
                      : 'bg-white text-gray-700 border-gray-200 hover:border-gray-400'
                  }`}
                >
                  {size} cm
                </button>
              );
            })}
          </div>

          <div className="w-full flex items-center justify-between pt-4 border-t border-gray-100">
            <span className="text-xs text-gray-400 tabular-nums">
              {images.length} fotos selecionadas · Lâmina aberta{' '}
              {getPageDimensionsCm(albumSize).width * 2}×{getPageDimensionsCm(albumSize).height} cm
            </span>
            <button
              type="button"
              onClick={() => setStep('templates')}
              className="px-9 py-3 bg-[#fcd436] hover:bg-[#ebd24b] text-gray-900 font-bold rounded-lg shadow-sm text-xs uppercase tracking-wider transition-all cursor-pointer"
            >
              Próximo
            </button>
          </div>
        </div>
      </div>
    );
  }

  // STEP 2: TEMPLATES & APPEARANCE
  if (step === 'templates') {
    const visibleTemplates = TEMPLATE_LIBRARY.filter((tpl) => {
      if (templateFilter === 'all') return true;
      if (templateFilter === 'selected') return appearance.preferredTemplateIds.includes(tpl.id);
      return tpl.category === templateFilter;
    });

    const toggleTemplate = (id: string) => {
      setAppearance((prev) => {
        const exists = prev.preferredTemplateIds.includes(id);
        const next = exists
          ? prev.preferredTemplateIds.filter((t) => t !== id)
          : [...prev.preferredTemplateIds, id];
        return { ...prev, preferredTemplateIds: next.length > 0 ? next : [id] };
      });
    };

    return (
      <div className="fixed inset-0 bg-white z-[100] flex flex-col select-none overflow-y-auto animate-in fade-in duration-200">
        <div className="w-full bg-[#f5f5f5] border-b border-gray-200 py-5 px-6 flex items-center justify-between sticky top-0 z-20">
          <div>
            <h2 className="font-bold text-lg text-gray-900">Templates e Estilo do Álbum</h2>
            <p className="text-xs text-gray-500">
              Formato {albumSize} cm · Escolha o estilo visual e deixe o motor automático diagramar sem cortar fotos
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2.5 bg-white hover:bg-red-50 text-gray-500 hover:text-red-500 rounded-full border border-gray-200 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 max-w-5xl w-full mx-auto p-6 md:p-10 space-y-10 pb-28">
          {/* Instant Design Styles */}
          <div>
            <h3 className="font-bold text-gray-900 mb-3">Estilos Prontos</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {DESIGN_STYLE_PRESETS.map((preset) => {
                const active = appearance.designStyleId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyDesignStyle(preset.id)}
                    className={`p-3 rounded-xl border-2 text-left transition-all cursor-pointer ${
                      active
                        ? 'border-[#0ab0c4] bg-cyan-50/40 shadow-sm'
                        : 'border-gray-200 bg-white hover:border-gray-400'
                    }`}
                  >
                    <div
                      className="h-10 rounded mb-2 border border-black/10"
                      style={{ backgroundColor: preset.bgColor }}
                    />
                    <div className="text-xs font-bold text-gray-900 truncate">{preset.name}</div>
                    <div className="text-[10px] text-gray-500 truncate">{preset.subtitle}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between flex-wrap gap-4 mb-5">
              <div className="flex items-center gap-3">
                <span className="font-bold text-gray-900">Biblioteca de Templates</span>
                <span className="text-xs text-gray-400">
                  {appearance.preferredTemplateIds.length} selecionados
                </span>
              </div>
              <select
                value={templateFilter}
                onChange={(e) => setTemplateFilter(e.target.value as any)}
                className="px-3 py-1.5 border border-gray-300 rounded-lg text-xs font-medium bg-white focus:outline-none focus:border-[#0ab0c4]"
              >
                <option value="all">Todos os Templates</option>
                <option value="selected">Apenas Selecionados</option>
                <option value="editorial">Estilo Editorial</option>
                <option value="clean">Minimalista / Limpo</option>
                <option value="grid">Grades</option>
              </select>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
              {visibleTemplates.map((tpl) => {
                const selected = appearance.preferredTemplateIds.includes(tpl.id);
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => toggleTemplate(tpl.id)}
                    className={`aspect-[3/2] rounded-lg border-2 p-2 transition-all cursor-pointer flex flex-col gap-1.5 text-left relative ${
                      selected
                        ? 'border-[#0ab0c4] bg-cyan-50/40 shadow-sm'
                        : 'border-gray-200 bg-white hover:border-gray-400 opacity-70'
                    }`}
                  >
                    <div className="flex-1 w-full bg-gray-50 p-1 rounded-sm overflow-hidden">
                      <MiniTemplatePreview kind={tpl.preview} />
                    </div>
                    <span className="text-[10px] font-bold text-gray-700 truncate w-full">
                      {tpl.label}
                    </span>
                    {selected && (
                      <div className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-[#0ab0c4] text-white flex items-center justify-center shadow">
                        <Check className="w-3 h-3" strokeWidth={3} />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-8 items-start border-t border-gray-100 pt-8">
            <div className="space-y-5">
              <h3 className="text-base font-bold text-gray-900">Aparência das Páginas</h3>

              <div className="flex items-center gap-4 flex-wrap">
                <span className="w-36 text-xs font-semibold text-gray-700">Cor do Fundo:</span>
                <div className="flex items-center gap-2">
                  {BG_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setAppearance((prev) => ({ ...prev, bgColor: hex }))}
                      className={`w-7 h-7 rounded border-2 cursor-pointer ${
                        appearance.bgColor.toLowerCase() === hex.toLowerCase()
                          ? 'border-[#0ab0c4] scale-110'
                          : 'border-gray-300'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                  <input
                    type="color"
                    value={appearance.bgColor}
                    onChange={(e) => setAppearance((prev) => ({ ...prev, bgColor: e.target.value }))}
                    className="w-8 h-8 rounded border border-gray-300 cursor-pointer"
                  />
                </div>
              </div>

              <div className="flex items-center gap-4 flex-wrap">
                <span className="w-36 text-xs font-semibold text-gray-700">Borda das Imagens:</span>
                <select
                  value={appearance.borderType}
                  onChange={(e) =>
                    setAppearance((prev) => ({ ...prev, borderType: e.target.value as BorderStyle }))
                  }
                  className="px-2.5 py-1.5 border border-gray-300 rounded text-xs bg-white focus:outline-none focus:border-[#0ab0c4]"
                >
                  <option value="Nenhuma">Nenhuma</option>
                  <option value="Fina">Fina</option>
                  <option value="Média">Média</option>
                  <option value="Grossa">Grossa</option>
                </select>
                <span className="text-xs font-bold text-gray-500 w-10 tabular-nums">
                  {borderPx} pt
                </span>
                <input
                  type="color"
                  value={appearance.borderColor}
                  onChange={(e) => setAppearance((prev) => ({ ...prev, borderColor: e.target.value }))}
                  className="w-8 h-8 rounded border border-gray-300 cursor-pointer"
                  title="Cor da borda"
                />
              </div>

              <div className="flex items-center gap-4 flex-wrap">
                <span className="w-36 text-xs font-semibold text-gray-700">Espaço entre Fotos:</span>
                <select
                  value={appearance.gapSize}
                  onChange={(e) =>
                    setAppearance((prev) => ({ ...prev, gapSize: e.target.value as GapStyle }))
                  }
                  className="px-2.5 py-1.5 border border-gray-300 rounded text-xs bg-white focus:outline-none focus:border-[#0ab0c4]"
                >
                  <option value="Sem espaço">Sem espaço</option>
                  <option value="Fina">Fina</option>
                  <option value="Média">Média</option>
                  <option value="Larga">Larga</option>
                </select>
                <span className="text-xs font-bold text-gray-500 w-10 tabular-nums">
                  {gapPx} pt
                </span>
              </div>
            </div>

            <div>
              <span className="block text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-2">
                Prévia Instantânea
              </span>
              <div
                className="w-full rounded-lg border border-gray-200 shadow-lg overflow-hidden p-4 flex"
                style={{
                  backgroundColor: appearance.bgColor,
                  aspectRatio: String(spreadAspect),
                  gap: `${Math.max(2, gapPx)}px`,
                }}
              >
                {[0, 1].map((idx) => (
                  <div
                    key={idx}
                    className={`flex-1 overflow-hidden ${images[idx] ? 'bg-transparent' : 'bg-[#EAE5DC]'}`}
                    style={{
                      border:
                        borderPx > 0 ? `${borderPx}px solid ${appearance.borderColor}` : 'none',
                    }}
                  >
                    {images[idx] ? (
                      <PhotobookThumb
                        src={images[idx]}
                        collection={collection}
                        preferredWidth={900}
                        alt=""
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-gray-300/60" />
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="fixed bottom-0 left-0 right-0 py-3 sm:py-4 px-4 sm:px-8 bg-white border-t border-gray-200 flex justify-between items-center gap-3 z-20">
          <button
            type="button"
            onClick={() => setStep('format')}
            className="text-xs font-bold uppercase tracking-wider text-gray-500 hover:text-gray-900 cursor-pointer shrink-0"
          >
            Voltar
          </button>
          <button
            type="button"
            onClick={handleStartEditor}
            className="px-4 sm:px-9 py-2.5 sm:py-3 bg-[#fcd436] hover:bg-[#ebd24b] text-gray-900 font-bold rounded-lg shadow-sm text-[11px] sm:text-xs uppercase tracking-wider transition-all cursor-pointer truncate"
          >
            Diagramar Álbum Automaticamente
          </button>
        </div>
      </div>
    );
  }

  // STEP 3: FULL STUDIO EDITOR
  const leftPgIdx = currentPage * 2;
  const rightPgIdx = leftPgIdx + 1;
  const isPano = panoSpreads.includes(currentPage);
  const selectedPgImgs = bookPages[selectedPageIndex] || [];
  const selectedPresets = getLayoutPresetsForCount(selectedPgImgs.length);
  const currentCaption = captions[selectedPageIndex] || {
    text: '',
    subtitle: '',
    align: 'center' as const,
    position: 'bottom' as const,
    fontFamily: 'serif' as const,
    size: 'md' as const,
  };
  const activeSlotKey = selectedSlot ? `${selectedSlot.pageIndex}:${selectedSlot.imgIndex}` : null;
  const activeSlotTransform = activeSlotKey ? slotTransforms[activeSlotKey] : null;
  const activeSlotUrl = selectedSlot
    ? bookPages[selectedSlot.pageIndex]?.[selectedSlot.imgIndex]
    : null;

  return (
    <div
      className={`fixed inset-0 z-[100] flex flex-col select-none transition-colors duration-200 ${
        isLight ? 'bg-[#F4F1EB] text-[#1E1D1B]' : 'bg-[#171614] text-[#F4F1EB]'
      }`}
    >
      {/* Top Toolbar — Minimalist Editorial */}
      <header
        className={`h-[56px] px-4 sm:px-5 flex items-center justify-between gap-3 shrink-0 z-40 border-b transition-colors ${
          isLight
            ? 'bg-[#FAF8F4] border-[#1E1D1B]/[0.07]'
            : 'bg-[#1C1B19] border-white/[0.07]'
        }`}
      >
        {/* Left: Exit + Sidebar Toggle + Serif Title + Quiet Metadata */}
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onClose}
            className={`p-1.5 rounded-md transition-colors cursor-pointer ${
              isLight
                ? 'hover:bg-black/[0.05] text-[#6E6A63] hover:text-[#1E1D1B]'
                : 'hover:bg-white/[0.07] text-neutral-400 hover:text-white'
            }`}
            title="Fechar editor"
          >
            <X className="w-4 h-4 stroke-[1.5]" />
          </button>
          <button
            type="button"
            onClick={() => setInspectorOpen((o) => !o)}
            className={`hidden md:flex p-1.5 rounded-md transition-colors cursor-pointer ${
              isLight
                ? 'hover:bg-black/[0.05] text-[#6E6A63] hover:text-[#1E1D1B]'
                : 'hover:bg-white/[0.07] text-neutral-400 hover:text-white'
            }`}
            title={inspectorOpen ? 'Recolher painel' : 'Expandir painel'}
          >
            {inspectorOpen ? (
              <PanelLeftClose className="w-4 h-4 stroke-[1.5]" />
            ) : (
              <PanelLeftOpen className="w-4 h-4 stroke-[1.5]" />
            )}
          </button>
          <div className={`h-4 w-px hidden sm:block ${isLight ? 'bg-black/10' : 'bg-white/10'}`} />
          <div className="min-w-0 flex items-baseline gap-2.5">
            <h2
              className={`text-base sm:text-lg font-normal truncate max-w-[160px] sm:max-w-[230px] leading-none tracking-[-0.01em] ${
                isLight ? 'text-[#1E1D1B]' : 'text-[#F4F1EB]'
              }`}
              style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
            >
              {settings.nome || coverConfig.title || 'Meu Fotolivro'}
            </h2>
            <span
              className={`hidden md:inline text-[11px] tabular-nums whitespace-nowrap ${
                isLight ? 'text-[#878177]' : 'text-neutral-500'
              }`}
            >
              {albumSize} cm · {images.length} fotos · {totalSpreads} lâminas
            </span>
          </div>
          <div className="hidden lg:flex items-center gap-0.5 ml-1">
            <button
              type="button"
              disabled={undoStack.length === 0}
              onClick={handleUndo}
              className={`p-1.5 rounded-md disabled:opacity-20 cursor-pointer transition-colors ${
                isLight ? 'hover:bg-black/[0.05] text-[#5B564F]' : 'hover:bg-white/[0.08] text-neutral-400'
              }`}
              title="Desfazer (Ctrl+Z)"
            >
              <Undo2 className="w-3.5 h-3.5 stroke-[1.6]" />
            </button>
            <button
              type="button"
              disabled={redoStack.length === 0}
              onClick={handleRedo}
              className={`p-1.5 rounded-md disabled:opacity-20 cursor-pointer transition-colors ${
                isLight ? 'hover:bg-black/[0.05] text-[#5B564F]' : 'hover:bg-white/[0.08] text-neutral-400'
              }`}
              title="Refazer (Ctrl+Shift+Z)"
            >
              <Redo2 className="w-3.5 h-3.5 stroke-[1.6]" />
            </button>
          </div>
        </div>

        {/* Center: Quiet Mode Switch + Minimal Pager + Spread Tools */}
        <div className="flex items-center gap-3 shrink-0">
          <div className={`flex items-center gap-0.5 p-0.5 rounded-md ${isLight ? 'bg-black/[0.04]' : 'bg-white/[0.05]'}`}>
            <button
              type="button"
              className={`px-2.5 py-1 rounded text-[11px] font-medium whitespace-nowrap ${
                isLight ? 'bg-white text-[#1E1D1B] shadow-[0_1px_2px_rgba(0,0,0,0.06)]' : 'bg-white/12 text-white'
              }`}
            >
              Editor
            </button>
            <button
              type="button"
              onClick={() => setShow2DPreview(true)}
              className={`px-2.5 py-1 rounded text-[11px] font-medium flex items-center gap-1 whitespace-nowrap cursor-pointer transition-colors ${
                isLight ? 'text-[#6E6A63] hover:text-[#1E1D1B]' : 'text-neutral-400 hover:text-white'
              }`}
            >
              <Eye className="w-3 h-3 stroke-[1.5]" /> 2D
            </button>
            <button
              type="button"
              onClick={() => setShow3DViewer(true)}
              className={`px-2.5 py-1 rounded text-[11px] font-medium flex items-center gap-1 whitespace-nowrap cursor-pointer transition-colors ${
                isLight ? 'text-[#8C6D2F] hover:text-[#6E531E]' : 'text-[#D4AF37] hover:text-[#E5C96B]'
              }`}
            >
              <Box className="w-3 h-3 stroke-[1.5]" /> 3D
            </button>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={currentPage === 0}
              onClick={() => {
                const prev = Math.max(0, currentPage - 1);
                setCurrentPage(prev);
                setSelectedPageIndex(prev * 2);
                setSelectedSlot(null);
              }}
              className={`p-1 rounded disabled:opacity-20 cursor-pointer transition-colors ${
                isLight ? 'text-[#5B564F] hover:text-[#1E1D1B]' : 'text-neutral-400 hover:text-white'
              }`}
              title="Lâmina anterior"
            >
              <ChevronLeft className="w-4 h-4 stroke-[1.5]" />
            </button>
            <span className={`text-[11px] font-medium tabular-nums min-w-[54px] text-center ${isLight ? 'text-[#1E1D1B]' : 'text-[#F4F1EB]'}`}>
              {leftPgIdx + 1}–{Math.min(rightPgIdx + 1, bookPages.length)}
              <span className={`ml-1 ${isLight ? 'text-[#9A9389]' : 'text-neutral-500'}`}>/ {bookPages.length}</span>
            </span>
            <button
              type="button"
              disabled={currentPage >= totalSpreads - 1}
              onClick={() => {
                const next = Math.min(totalSpreads - 1, currentPage + 1);
                setCurrentPage(next);
                setSelectedPageIndex(next * 2);
                setSelectedSlot(null);
              }}
              className={`p-1 rounded disabled:opacity-20 cursor-pointer transition-colors ${
                isLight ? 'text-[#5B564F] hover:text-[#1E1D1B]' : 'text-neutral-400 hover:text-white'
              }`}
              title="Próxima lâmina"
            >
              <ChevronRight className="w-4 h-4 stroke-[1.5]" />
            </button>
          </div>

          <div className="hidden xl:flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => setPanMode((p) => !p)}
              className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                panMode
                  ? 'bg-[#B5944E]/20 text-[#8C6D2F]'
                  : isLight
                  ? 'hover:bg-black/[0.05] text-[#6E6A63] hover:text-[#1E1D1B]'
                  : 'hover:bg-white/[0.08] text-neutral-400 hover:text-white'
              }`}
              title="Mover recorte dentro da foto"
            >
              <Move className="w-3.5 h-3.5 stroke-[1.5]" />
            </button>
            <button
              type="button"
              onClick={shuffleCurrentSpread}
              className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                isLight
                  ? 'hover:bg-black/[0.05] text-[#6E6A63] hover:text-[#1E1D1B]'
                  : 'hover:bg-white/[0.08] text-neutral-400 hover:text-white'
              }`}
              title="Alternar disposição"
            >
              <RefreshCw className="w-3.5 h-3.5 stroke-[1.5]" />
            </button>
            <button
              type="button"
              onClick={togglePanoramicSpread}
              className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                isPano
                  ? 'bg-[#B5944E]/20 text-[#8C6D2F]'
                  : isLight
                  ? 'hover:bg-black/[0.05] text-[#6E6A63] hover:text-[#1E1D1B]'
                  : 'hover:bg-white/[0.08] text-neutral-400 hover:text-white'
              }`}
              title="Alternar lâmina panorâmica"
            >
              {isPano ? <Minimize2 className="w-3.5 h-3.5 stroke-[1.5]" /> : <Maximize className="w-3.5 h-3.5 stroke-[1.5]" />}
            </button>
            <button
              type="button"
              onClick={addNewSpread}
              className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                isLight
                  ? 'hover:bg-black/[0.05] text-[#6E6A63] hover:text-[#1E1D1B]'
                  : 'hover:bg-white/[0.08] text-neutral-400 hover:text-white'
              }`}
              title="Nova lâmina"
            >
              <Plus className="w-3.5 h-3.5 stroke-[1.5]" />
            </button>
            <button
              type="button"
              onClick={removeCurrentSpread}
              disabled={totalSpreads <= 1}
              className={`p-1.5 rounded-md transition-colors disabled:opacity-20 cursor-pointer ${
                isLight
                  ? 'hover:bg-black/[0.05] text-[#6E6A63] hover:text-[#7A2E2E]'
                  : 'hover:bg-white/[0.08] text-neutral-400 hover:text-red-400'
              }`}
              title="Remover lâmina atual"
            >
              <Trash2 className="w-3.5 h-3.5 stroke-[1.5]" />
            </button>
          </div>
        </div>

        {/* Right: Quiet Actions + Single Primary CTA */}
        <div className="flex items-center gap-1.5 shrink-0">
          {musicPlayer?.enabled && (
            <>
              <GalleryMusicBarPlayer player={musicPlayer} isDark={!isLight} compact />
              <span
                className={`hidden sm:block w-px h-4 mx-0.5 ${
                  isLight ? 'bg-black/[0.08]' : 'bg-white/[0.1]'
                }`}
              />
            </>
          )}
          <button
            type="button"
            onClick={toggleEditorTheme}
            className={`p-1.5 rounded-md transition-colors cursor-pointer ${
              isLight
                ? 'hover:bg-black/[0.05] text-[#6E6A63] hover:text-[#1E1D1B]'
                : 'hover:bg-white/[0.08] text-neutral-400 hover:text-white'
            }`}
            title={isLight ? 'Modo escuro' : 'Modo claro'}
          >
            {isLight ? <Moon className="w-3.5 h-3.5 stroke-[1.5]" /> : <Sun className="w-3.5 h-3.5 stroke-[1.5]" />}
          </button>

          <button
            type="button"
            onClick={() => setShowCoverGenerator(true)}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
              isLight
                ? 'hover:bg-black/[0.05] text-[#1E1D1B]'
                : 'hover:bg-white/[0.08] text-[#F4F1EB]'
            }`}
          >
            <Wand2 className="w-3.5 h-3.5 text-[#B5944E] stroke-[1.5]" /> Capa
          </button>

          <button
            type="button"
            onClick={() => setShowAutoBuildModal(true)}
            className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
              isLight
                ? 'hover:bg-black/[0.05] text-[#1E1D1B]'
                : 'hover:bg-white/[0.08] text-[#F4F1EB]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-[#B5944E] stroke-[1.5]" /> Auto
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setShowExportMenu((v) => !v)}
              disabled={isExporting}
              className={`hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[11px] font-medium disabled:opacity-40 whitespace-nowrap transition-colors cursor-pointer ${
                isLight
                  ? 'hover:bg-black/[0.05] text-[#1E1D1B]'
                  : 'hover:bg-white/[0.08] text-[#F4F1EB]'
              }`}
            >
              <Download className="w-3.5 h-3.5 stroke-[1.5]" /> {isExporting ? 'Gerando...' : 'Exportar'}
            </button>
            {showExportMenu && (
              <div
                className={`absolute right-0 top-full mt-2 w-60 rounded-lg border shadow-xl p-1.5 z-50 ${
                  isLight ? 'bg-[#FAF8F4] border-[#1E1D1B]/10 text-[#1E1D1B]' : 'bg-[#1C1B19] border-white/10 text-[#F4F1EB]'
                }`}
                onMouseLeave={() => setShowExportMenu(false)}
              >
                <button
                  type="button"
                  onClick={() => handleExportPdf(true)}
                  className={`w-full text-left px-3 py-2 rounded-md text-xs flex flex-col cursor-pointer ${
                    isLight ? 'hover:bg-black/[0.04]' : 'hover:bg-white/[0.06]'
                  }`}
                >
                  <span className="font-medium">PDF Gráfica (Alta + Sangria)</span>
                  <span className={`text-[10px] ${isLight ? 'text-[#878177]' : 'text-neutral-400'}`}>
                    Com marcas de corte ({appearance.bleedMm ?? 3} mm)
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => handleExportPdf(false)}
                  className={`w-full text-left px-3 py-2 rounded-md text-xs flex flex-col cursor-pointer ${
                    isLight ? 'hover:bg-black/[0.04]' : 'hover:bg-white/[0.06]'
                  }`}
                >
                  <span className="font-medium">PDF Visualização</span>
                  <span className={`text-[10px] ${isLight ? 'text-[#878177]' : 'text-neutral-400'}`}>
                    Leve para aprovar com o cliente
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleExportZipPackage}
                  className={`w-full text-left px-3 py-2 rounded-md text-xs flex items-center gap-2 cursor-pointer mt-1 pt-2 border-t ${
                    isLight ? 'hover:bg-black/[0.04] border-black/[0.06]' : 'hover:bg-white/[0.06] border-white/[0.06]'
                  }`}
                >
                  <FileArchive className="w-3.5 h-3.5 text-[#B5944E] shrink-0" />
                  <div className="min-w-0">
                    <div className="font-medium truncate">Pacote ZIP Lâminas + JSON</div>
                    <div className={`text-[10px] ${isLight ? 'text-[#878177]' : 'text-neutral-400'}`}>
                      Arquivos para gráfica
                    </div>
                  </div>
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowSettingsModal(true)}
            className={`p-1.5 rounded-md transition-colors cursor-pointer ${
              isLight
                ? 'hover:bg-black/[0.05] text-[#6E6A63] hover:text-[#1E1D1B]'
                : 'hover:bg-white/[0.08] text-neutral-400 hover:text-white'
            }`}
            title="Ajustes"
          >
            <Settings className="w-3.5 h-3.5 stroke-[1.5]" />
          </button>

          <button
            type="button"
            onClick={handleFinishAlbum}
            className={`ml-1 flex items-center gap-1.5 px-4 py-1.5 rounded-md text-[11px] font-medium tracking-wide whitespace-nowrap transition-colors cursor-pointer ${
              isLight
                ? 'bg-[#1E1D1B] hover:bg-[#32302C] text-[#FAF8F4]'
                : 'bg-[#F4F1EB] hover:bg-white text-[#1E1D1B]'
            }`}
          >
            <Check className="w-3.5 h-3.5 stroke-[1.8]" /> {isClientMode ? 'Finalizar e Pagar' : 'Finalizar'}
          </button>
        </div>
      </header>

      {/* Main Workspace: Left Inspector + Central Spread Canvas */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Left Collapsible Minimalist Editorial Inspector */}
        {inspectorOpen && (
          <aside
            className={`hidden md:flex flex-col w-[248px] shrink-0 min-h-0 border-r transition-colors ${
              isLight
                ? 'bg-[#FAF8F4] border-[#1E1D1B]/[0.07]'
                : 'bg-[#1C1B19] border-white/[0.07]'
            }`}
          >
            {/* Quiet Editorial Tabs */}
            <div className={`grid grid-cols-4 shrink-0 border-b ${isLight ? 'border-[#1E1D1B]/[0.06]' : 'border-white/[0.06]'}`}>
              {([
                { id: 'layouts' as const, label: 'Layout', icon: LayoutGrid },
                { id: 'style' as const, label: 'Estilo', icon: Palette },
                { id: 'caption' as const, label: 'Texto', icon: Type },
                { id: 'preflight' as const, label: 'Qualid.', icon: AlertTriangle },
              ]).map((t) => {
                const Icon = t.icon;
                const active = inspectorTab === t.id;
                const badgeCount =
                  t.id === 'preflight' ? preflightErrorCount + preflightWarnCount : 0;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setInspectorTab(t.id)}
                    className={`relative py-3 flex flex-col items-center gap-1 text-[10px] tracking-[0.04em] transition-colors cursor-pointer ${
                      active
                        ? isLight
                          ? 'text-[#1E1D1B] font-medium border-b border-[#B5944E]'
                          : 'text-[#F4F1EB] font-medium border-b border-[#B5944E]'
                        : isLight
                        ? 'text-[#878177] hover:text-[#1E1D1B]'
                        : 'text-neutral-500 hover:text-neutral-200'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 stroke-[1.4]" />
                    <span>{t.label}</span>
                    {badgeCount > 0 && (
                      <span
                        className={`absolute top-1.5 right-2 text-[9px] tabular-nums font-medium ${
                          preflightErrorCount > 0 ? 'text-[#7A2E2E]' : 'text-[#8C6D2F]'
                        }`}
                      >
                        {badgeCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Inspector Scroll Body */}
            <div className="flex-1 overflow-y-auto p-4 space-y-5 custom-scrollbar text-xs">
              {inspectorTab === 'layouts' && (
                <>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className={`text-[11px] font-medium ${isLight ? 'text-[#1E1D1B]' : 'text-[#F4F1EB]'}`}>
                        Página {selectedPageIndex + 1} · {selectedPgImgs.length} foto(s)
                      </span>
                      <button
                        type="button"
                        onClick={togglePanoramicSpread}
                        className={`text-[10px] underline-offset-2 hover:underline cursor-pointer ${
                          isLight ? 'text-[#8C6D2F]' : 'text-[#D4AF37]'
                        }`}
                      >
                        {isPano ? 'Separar' : 'Panorâmica'}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={optimizeCurrentPageDp}
                      disabled={selectedPgImgs.length === 0 && !isPano}
                      className={`w-full py-2 px-3 rounded-md font-medium text-[11px] flex items-center justify-center gap-1.5 transition-colors disabled:opacity-30 cursor-pointer ${
                        isLight
                          ? 'bg-[#1E1D1B] hover:bg-[#32302C] text-[#FAF8F4]'
                          : 'bg-[#F4F1EB] hover:bg-white text-[#1E1D1B]'
                      }`}
                    >
                      <Sparkles className="w-3 h-3 text-[#B5944E]" /> Otimizar sem cortes
                    </button>
                    <button
                      type="button"
                      onClick={() => spanSinglePhotoAcrossSpread()}
                      disabled={selectedPgImgs.length === 0 && !isPano}
                      className={`w-full py-1.5 px-3 rounded-md border text-[11px] font-medium flex items-center justify-center gap-1.5 transition-colors disabled:opacity-30 cursor-pointer ${
                        isLight
                          ? 'border-[#1E1D1B]/12 hover:bg-black/[0.03] text-[#3A3732]'
                          : 'border-white/12 hover:bg-white/[0.05] text-neutral-300'
                      }`}
                    >
                      <Maximize className="w-3 h-3 stroke-[1.5]" /> Espalhar nas 2 páginas
                    </button>
                    {selectedPgImgs.length > 1 && (
                      <button
                        type="button"
                        onClick={smartAutoFillCurrentPage}
                        className={`w-full py-1.5 px-3 rounded-md border text-[11px] font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                          isLight
                            ? 'border-[#1E1D1B]/12 hover:bg-black/[0.03] text-[#3A3732]'
                            : 'border-white/12 hover:bg-white/[0.05] text-neutral-300'
                        }`}
                      >
                        <RefreshCcw className="w-3 h-3 stroke-[1.5]" /> Menor corte
                      </button>
                    )}
                  </div>

                  {selectedPresets.length > 0 ? (
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <div className={`text-[10px] tracking-[0.08em] uppercase ${isLight ? 'text-[#878177]' : 'text-neutral-500'}`}>
                          Modelos · {selectedPgImgs.length} foto(s)
                        </div>
                        <span className={`text-[9px] tabular-nums ${isLight ? 'text-[#9A9389]' : 'text-neutral-500'}`}>
                          {selectedPresets.length}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 mb-2.5">
                        {([
                          { id: 'all', label: 'Todos' },
                          { id: 'editorial', label: 'Editorial' },
                          { id: 'clean', label: 'Clean' },
                          { id: 'grid', label: 'Grade' },
                        ] as const).map((tab) => {
                          const active = presetCategoryFilter === tab.id;
                          return (
                            <button
                              key={tab.id}
                              type="button"
                              onClick={() => setPresetCategoryFilter(tab.id)}
                              className={`flex-1 py-1 rounded text-[9px] font-medium transition-colors cursor-pointer ${
                                active
                                  ? 'bg-[#B5944E]/15 text-[#8C6D2F] border border-[#B5944E]/40'
                                  : isLight
                                  ? 'text-[#6E6A63] hover:bg-black/[0.04] border border-transparent'
                                  : 'text-neutral-400 hover:bg-white/[0.06] border border-transparent'
                              }`}
                            >
                              {tab.label}
                            </button>
                          );
                        })}
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {selectedPresets
                          .map((preset, idx) => ({ preset, idx }))
                          .filter(({ preset }) => presetCategoryFilter === 'all' || preset.category === presetCategoryFilter)
                          .map(({ preset, idx }) => {
                            const isActive =
                              !customCells[selectedPageIndex] &&
                              (pageLayouts[selectedPageIndex] || 0) === idx;
                            return (
                              <button
                                key={preset.id}
                                type="button"
                                onClick={() => applyPresetToSelectedPage(idx)}
                                className={`p-1.5 rounded-md border text-left transition-all cursor-pointer ${
                                  isActive
                                    ? 'border-[#B5944E] bg-[#B5944E]/[0.08]'
                                    : isLight
                                    ? 'border-[#1E1D1B]/[0.08] hover:border-[#1E1D1B]/25 text-[#1E1D1B]'
                                    : 'border-white/[0.08] hover:border-white/25 text-[#F4F1EB]'
                                }`}
                              >
                                <div className="aspect-[3/2] mb-1">
                                  <MiniCellsThumb cells={preset.cells} active={isActive} />
                                </div>
                                <div className={`text-[9px] truncate ${isLight ? 'text-[#5B564F]' : 'text-neutral-400'}`}>
                                  {preset.label}
                                </div>
                              </button>
                            );
                          })}
                      </div>
                    </div>
                  ) : (
                    <p className={`text-[11px] leading-relaxed ${isLight ? 'text-[#878177]' : 'text-neutral-500'}`}>
                      Clique ou arraste uma foto da barra inferior para compor esta página.
                    </p>
                  )}

                  {/* Selected Slot Controls */}
                  {selectedSlot && activeSlotTransform && activeSlotUrl && (
                    <div className={`pt-4 border-t space-y-3 ${isLight ? 'border-[#1E1D1B]/[0.07]' : 'border-white/[0.08]'}`}>
                      <div className={`text-[10px] uppercase tracking-[0.12em] font-medium ${isLight ? 'text-[#8C6D2F]' : 'text-[#D4AF37]'}`}>
                        Foto Selecionada
                      </div>
                      <div>
                        <div className={`flex justify-between text-[10px] mb-1 ${isLight ? 'text-[#6E6A63]' : 'text-neutral-400'}`}>
                          <span>Tamanho na moldura</span>
                          <span className="tabular-nums">
                            {Math.round((activeSlotTransform.frameScale ?? 1) * 100)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={45}
                          max={100}
                          value={Math.round((activeSlotTransform.frameScale ?? 1) * 100)}
                          onChange={(e) =>
                            updateSlotTransform(
                              selectedSlot.pageIndex,
                              selectedSlot.imgIndex,
                              { frameScale: Number(e.target.value) / 100 },
                              { coalesceKey: `scale:${selectedSlot.pageIndex}:${selectedSlot.imgIndex}` }
                            )
                          }
                          className="w-full accent-[#B5944E] cursor-pointer"
                        />
                      </div>
                      <div>
                        <div className={`flex justify-between text-[10px] mb-1 ${isLight ? 'text-[#6E6A63]' : 'text-neutral-400'}`}>
                          <span>Zoom interno</span>
                          <span className="tabular-nums">
                            {(activeSlotTransform.zoom ?? 1).toFixed(2)}×
                          </span>
                        </div>
                        <input
                          type="range"
                          min={100}
                          max={260}
                          value={Math.round((activeSlotTransform.zoom ?? 1) * 100)}
                          onChange={(e) =>
                            updateSlotTransform(
                              selectedSlot.pageIndex,
                              selectedSlot.imgIndex,
                              { zoom: Number(e.target.value) / 100 },
                              { coalesceKey: `zoom:${selectedSlot.pageIndex}:${selectedSlot.imgIndex}` }
                            )
                          }
                          className="w-full accent-[#B5944E] cursor-pointer"
                        />
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            updateSlotTransform(selectedSlot.pageIndex, selectedSlot.imgIndex, {
                              fit: activeSlotTransform.fit === 'contain' ? 'cover' : 'contain',
                            })
                          }
                          className={`flex-1 py-1.5 rounded-md border text-[10px] font-medium cursor-pointer transition-colors ${
                            isLight
                              ? 'border-[#1E1D1B]/12 hover:bg-black/[0.04]'
                              : 'border-white/12 hover:bg-white/[0.06]'
                          }`}
                        >
                          {activeSlotTransform.fit === 'contain' ? 'Preencher' : 'Inteira'}
                        </button>
                        <button
                          type="button"
                          onClick={() => spanSinglePhotoAcrossSpread(activeSlotUrl)}
                          className={`flex-1 py-1.5 rounded-md border text-[10px] font-medium cursor-pointer transition-colors ${
                            isLight
                              ? 'border-[#1E1D1B]/12 hover:bg-black/[0.04]'
                              : 'border-white/12 hover:bg-white/[0.06]'
                          }`}
                        >
                          2 páginas
                        </button>
                        <button
                          type="button"
                          onClick={() => cyclePhotoWeight(activeSlotUrl)}
                          className={`px-2.5 py-1.5 rounded-md border text-[10px] font-medium text-[#B5944E] cursor-pointer transition-colors ${
                            isLight
                              ? 'border-[#1E1D1B]/12 hover:bg-black/[0.04]'
                              : 'border-white/12 hover:bg-white/[0.06]'
                          }`}
                        >
                          ★ {photoWeights[activeSlotUrl] || 1}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Quick spread actions for smaller screens */}
                  <div className={`pt-3 border-t grid grid-cols-2 gap-1.5 xl:hidden ${isLight ? 'border-[#1E1D1B]/[0.07]' : 'border-white/[0.08]'}`}>
                    <button
                      type="button"
                      onClick={addNewSpread}
                      className={`py-1.5 rounded-md border text-[10px] font-medium cursor-pointer ${
                        isLight ? 'border-[#1E1D1B]/12 hover:bg-black/[0.04]' : 'border-white/12 hover:bg-white/[0.06]'
                      }`}
                    >
                      + Lâmina
                    </button>
                    <button
                      type="button"
                      onClick={shuffleCurrentSpread}
                      className={`py-1.5 rounded-md border text-[10px] font-medium cursor-pointer ${
                        isLight ? 'border-[#1E1D1B]/12 hover:bg-black/[0.04]' : 'border-white/12 hover:bg-white/[0.06]'
                      }`}
                    >
                      Alternar
                    </button>
                  </div>
                </>
              )}

              {inspectorTab === 'style' && (
                <div className="space-y-5">
                  <div>
                    <div className={`text-[10px] tracking-[0.08em] uppercase mb-2.5 ${isLight ? 'text-[#878177]' : 'text-neutral-500'}`}>
                      Estilos de Design
                    </div>
                    <div className="space-y-1.5">
                      {DESIGN_STYLE_PRESETS.map((preset) => {
                        const active = appearance.designStyleId === preset.id;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => applyDesignStyle(preset.id)}
                            className={`w-full flex items-center gap-2.5 p-2 rounded-md border text-left transition-colors cursor-pointer ${
                              active
                                ? 'border-[#B5944E] bg-[#B5944E]/[0.08]'
                                : isLight
                                ? 'border-[#1E1D1B]/[0.07] hover:border-[#1E1D1B]/20'
                                : 'border-white/[0.07] hover:border-white/20'
                            }`}
                          >
                            <div
                              className={`w-6 h-6 rounded-sm border shrink-0 ${isLight ? 'border-black/10' : 'border-white/15'}`}
                              style={{ backgroundColor: preset.bgColor }}
                            />
                            <div className="min-w-0">
                              <div className={`text-[11px] font-medium truncate ${isLight ? 'text-[#1E1D1B]' : 'text-[#F4F1EB]'}`}>
                                {preset.name}
                              </div>
                              <div className={`text-[9px] truncate ${isLight ? 'text-[#878177]' : 'text-neutral-500'}`}>
                                {preset.subtitle}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className={`pt-4 border-t space-y-4 ${isLight ? 'border-[#1E1D1B]/[0.07]' : 'border-white/[0.08]'}`}>
                    <div>
                      <span className={`block text-[10px] tracking-[0.06em] uppercase mb-2 ${isLight ? 'text-[#878177]' : 'text-neutral-500'}`}>Fundo</span>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {BG_SWATCHES.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            onClick={() => {
                              const next = { ...appearance, bgColor: hex };
                              setAppearance(next);
                              persist({ albumAppearance: next });
                            }}
                            className={`w-6 h-6 rounded-sm border cursor-pointer transition-transform ${
                              appearance.bgColor.toLowerCase() === hex.toLowerCase()
                                ? 'border-[#B5944E] ring-1 ring-[#B5944E]'
                                : isLight
                                ? 'border-black/15'
                                : 'border-white/20'
                            }`}
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                        <input
                          type="color"
                          value={appearance.bgColor}
                          onChange={(e) => {
                            const next = { ...appearance, bgColor: e.target.value };
                            setAppearance(next);
                            persist({ albumAppearance: next });
                          }}
                          className="w-6 h-6 rounded-sm bg-transparent cursor-pointer"
                        />
                      </div>
                    </div>

                    <div>
                      <div className={`flex items-center justify-between text-[10px] mb-1.5 ${isLight ? 'text-[#6E6A63]' : 'text-neutral-400'}`}>
                        <span>Margem de Respiro</span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              const next = { ...appearance, pageMarginPct: 12 };
                              setAppearance(next);
                              persist({ albumAppearance: next });
                            }}
                            className={`text-[9px] uppercase tracking-wider cursor-pointer transition-colors ${
                              (appearance.pageMarginPct ?? 12) === 12
                                ? 'text-[#B5944E] font-medium'
                                : isLight
                                ? 'text-[#878177] hover:text-[#1E1D1B]'
                                : 'text-neutral-500 hover:text-white'
                            }`}
                            title="Aplicar margem editorial padrão (24% de branco total)"
                          >
                            Padrão 24%
                          </button>
                          <span className={`tabular-nums ${isLight ? 'text-[#1E1D1B]' : 'text-neutral-200'}`}>
                            {appearance.pageMarginPct ?? 11}% ({(appearance.pageMarginPct ?? 11) * 2}%)
                          </span>
                        </div>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={20}
                        step={1}
                        value={appearance.pageMarginPct ?? 11}
                        onChange={(e) => {
                          const next = { ...appearance, pageMarginPct: Number(e.target.value) };
                          setAppearance(next);
                          persist({ albumAppearance: next });
                        }}
                        className="w-full accent-[#B5944E] cursor-pointer"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <span className={`block text-[10px] mb-1 ${isLight ? 'text-[#6E6A63]' : 'text-neutral-400'}`}>Espaço</span>
                        <select
                          value={appearance.gapSize}
                          onChange={(e) => {
                            const next = { ...appearance, gapSize: e.target.value as GapStyle };
                            setAppearance(next);
                            persist({ albumAppearance: next });
                          }}
                          className={`w-full px-2 py-1.5 rounded-md border text-[11px] outline-none ${
                            isLight
                              ? 'bg-transparent border-[#1E1D1B]/12 text-[#1E1D1B]'
                              : 'bg-transparent border-white/12 text-[#F4F1EB]'
                          }`}
                        >
                          <option value="Sem espaço">Sem espaço</option>
                          <option value="Fina">Fina</option>
                          <option value="Média">Média</option>
                          <option value="Larga">Larga</option>
                        </select>
                      </div>
                      <div>
                        <span className={`block text-[10px] mb-1 ${isLight ? 'text-[#6E6A63]' : 'text-neutral-400'}`}>Borda</span>
                        <select
                          value={appearance.borderType}
                          onChange={(e) => {
                            const next = {
                              ...appearance,
                              borderType: e.target.value as BorderStyle,
                            };
                            setAppearance(next);
                            persist({ albumAppearance: next });
                          }}
                          className={`w-full px-2 py-1.5 rounded-md border text-[11px] outline-none ${
                            isLight
                              ? 'bg-transparent border-[#1E1D1B]/12 text-[#1E1D1B]'
                              : 'bg-transparent border-white/12 text-[#F4F1EB]'
                          }`}
                        >
                          <option value="Nenhuma">Nenhuma</option>
                          <option value="Fina">Fina</option>
                          <option value="Média">Média</option>
                          <option value="Grossa">Grossa</option>
                        </select>
                      </div>
                    </div>

                    <div className="space-y-2.5 pt-2 text-[11px]">
                      <label className="flex items-center justify-between cursor-pointer">
                        <span className={isLight ? 'text-[#3A3732]' : 'text-neutral-300'}>Margem de segurança</span>
                        <input
                          type="checkbox"
                          checked={showGuides}
                          onChange={(e) => setShowGuides(e.target.checked)}
                          className="accent-[#B5944E]"
                        />
                      </label>
                      <label className="flex items-center justify-between cursor-pointer">
                        <span className={isLight ? 'text-[#3A3732]' : 'text-neutral-300'}>Sangria gráfica (3 mm)</span>
                        <input
                          type="checkbox"
                          checked={Boolean(appearance.showBleed)}
                          onChange={(e) => {
                            const next = { ...appearance, showBleed: e.target.checked };
                            setAppearance(next);
                            persist({ albumAppearance: next });
                          }}
                          className="accent-[#B5944E]"
                        />
                      </label>
                      <label className="flex items-center justify-between cursor-pointer">
                        <span className={isLight ? 'text-[#3A3732]' : 'text-neutral-300'}>Numeração nas páginas</span>
                        <input
                          type="checkbox"
                          checked={appearance.showPageNumbers !== false}
                          onChange={(e) => {
                            const next = { ...appearance, showPageNumbers: e.target.checked };
                            setAppearance(next);
                            persist({ albumAppearance: next });
                          }}
                          className="accent-[#B5944E]"
                        />
                      </label>
                    </div>
                  </div>
                </div>
              )}

              {inspectorTab === 'caption' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className={`text-[11px] font-semibold ${isLight ? 'text-[#1E1D1B]' : 'text-neutral-200'}`}>
                      Legenda · Página {selectedPageIndex + 1}
                    </span>
                    {(currentCaption.text || currentCaption.subtitle) && (
                      <button
                        type="button"
                        onClick={() => clearPageCaption(selectedPageIndex)}
                        className="text-[10px] text-red-500 hover:underline cursor-pointer"
                      >
                        Limpar
                      </button>
                    )}
                  </div>
                  <div>
                    <span className={`block text-[10px] mb-1 ${isLight ? 'text-[#6E6A63]' : 'text-neutral-400'}`}>Título ou Frase</span>
                    <input
                      type="text"
                      value={currentCaption.text}
                      onChange={(e) =>
                        updatePageCaption(selectedPageIndex, { text: e.target.value })
                      }
                      placeholder="Ex: Nosso Grande Dia"
                      className={`w-full px-2.5 py-2 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-[#B5944E] ${
                        isLight ? 'bg-black/[0.05] text-[#1E1D1B]' : 'bg-white/[0.07] text-white'
                      }`}
                    />
                  </div>
                  <div>
                    <span className={`block text-[10px] mb-1 ${isLight ? 'text-[#6E6A63]' : 'text-neutral-400'}`}>Subtítulo / Data</span>
                    <input
                      type="text"
                      value={currentCaption.subtitle || ''}
                      onChange={(e) =>
                        updatePageCaption(selectedPageIndex, { subtitle: e.target.value })
                      }
                      placeholder="Ex: São Paulo · 2026"
                      className={`w-full px-2.5 py-2 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-[#B5944E] ${
                        isLight ? 'bg-black/[0.05] text-[#1E1D1B]' : 'bg-white/[0.07] text-white'
                      }`}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className={`block text-[10px] mb-1 ${isLight ? 'text-[#6E6A63]' : 'text-neutral-400'}`}>Posição</span>
                      <select
                        value={currentCaption.position || 'bottom'}
                        onChange={(e) =>
                          updatePageCaption(selectedPageIndex, {
                            position: e.target.value as 'top' | 'bottom',
                          })
                        }
                        className={`w-full px-2 py-1.5 rounded text-[11px] outline-none ${
                          isLight ? 'bg-black/[0.06] text-[#1E1D1B]' : 'bg-white/[0.07] text-white'
                        }`}
                      >
                        <option value="bottom">Base</option>
                        <option value="top">Topo</option>
                      </select>
                    </div>
                    <div>
                      <span className={`block text-[10px] mb-1 ${isLight ? 'text-[#6E6A63]' : 'text-neutral-400'}`}>Fonte</span>
                      <select
                        value={currentCaption.fontFamily || 'serif'}
                        onChange={(e) =>
                          updatePageCaption(selectedPageIndex, {
                            fontFamily: e.target.value as 'serif' | 'sans',
                          })
                        }
                        className={`w-full px-2 py-1.5 rounded text-[11px] outline-none ${
                          isLight ? 'bg-black/[0.06] text-[#1E1D1B]' : 'bg-white/[0.07] text-white'
                        }`}
                      >
                        <option value="serif">Serifada</option>
                        <option value="sans">Moderna</option>
                      </select>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <div className={`flex items-center gap-1 rounded p-0.5 ${isLight ? 'bg-black/[0.06]' : 'bg-white/[0.07]'}`}>
                      {([
                        { id: 'left' as const, icon: AlignLeft },
                        { id: 'center' as const, icon: AlignCenter },
                        { id: 'right' as const, icon: AlignRight },
                      ]).map((al) => {
                        const Icon = al.icon;
                        const active = (currentCaption.align || 'center') === al.id;
                        return (
                          <button
                            key={al.id}
                            type="button"
                            onClick={() => updatePageCaption(selectedPageIndex, { align: al.id })}
                            className={`p-1.5 rounded cursor-pointer ${
                              active
                                ? 'bg-white text-black shadow-sm'
                                : isLight
                                ? 'text-[#6E6A63] hover:text-[#1E1D1B]'
                                : 'text-neutral-400 hover:text-white'
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5" />
                          </button>
                        );
                      })}
                    </div>
                    <select
                      value={currentCaption.size || 'md'}
                      onChange={(e) =>
                        updatePageCaption(selectedPageIndex, {
                          size: e.target.value as 'sm' | 'md' | 'lg',
                        })
                      }
                      className={`px-2 py-1.5 rounded text-[11px] outline-none ${
                        isLight ? 'bg-black/[0.06] text-[#1E1D1B]' : 'bg-white/[0.07] text-white'
                      }`}
                    >
                      <option value="sm">Pequeno</option>
                      <option value="md">Médio</option>
                      <option value="lg">Grande</option>
                    </select>
                  </div>
                </div>
              )}

              {inspectorTab === 'preflight' && (
                <div className="space-y-3">
                  <div className={`text-[11px] font-semibold flex items-center justify-between ${isLight ? 'text-[#1E1D1B]' : 'text-neutral-200'}`}>
                    <span>Revisão em 3 Passadas</span>
                    <span className={`tabular-nums text-[10px] ${isLight ? 'text-[#6E6A63]' : 'text-neutral-400'}`}>
                      {preflightIssues.length === 0 ? 'OK' : `${preflightIssues.length} alerta(s)`}
                    </span>
                  </div>

                  {/* Compact 3-pass summary bar */}
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'narrativa', label: 'Narrativa' },
                        { id: 'ritmo', label: 'Ritmo' },
                        { id: 'producao', label: 'Produção' },
                      ] as const
                    ).map((p) => {
                      const count = preflightIssues.filter(
                        (it) => (it.pass || 'producao') === p.id
                      ).length;
                      return (
                        <div
                          key={p.id}
                          className={`rounded-md px-2 py-1.5 text-center ${
                            count === 0
                              ? isLight
                                ? 'bg-emerald-500/10 text-emerald-800'
                                : 'bg-emerald-500/10 text-emerald-300'
                              : isLight
                              ? 'bg-amber-500/12 text-amber-800'
                              : 'bg-amber-500/12 text-amber-300'
                          }`}
                        >
                          <div className="text-[9px] uppercase tracking-wider opacity-80">{p.label}</div>
                          <div className="text-[11px] font-semibold tabular-nums">
                            {count === 0 ? 'OK' : count}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {preflightIssues.length === 0 ? (
                    <div className={`p-3 rounded-lg text-[11px] leading-relaxed ${
                      isLight ? 'bg-emerald-500/12 text-emerald-800' : 'bg-emerald-500/12 text-emerald-300'
                    }`}>
                      Abertura, ritmo alternado, margens de respiro e resolução estão no padrão editorial para gráfica.
                    </div>
                  ) : (
                    (['narrativa', 'ritmo', 'producao'] as const).map((passId) => {
                      const passIssues = preflightIssues.filter(
                        (it) => (it.pass || 'producao') === passId
                      );
                      if (passIssues.length === 0) return null;
                      const passTitle =
                        passId === 'narrativa'
                          ? '1 · Narrativa'
                          : passId === 'ritmo'
                          ? '2 · Ritmo & Densidade'
                          : '3 · Produção & Gráfica';
                      return (
                        <div key={passId} className="space-y-1.5">
                          <div className={`text-[9px] font-semibold uppercase tracking-[0.16em] pt-1 ${isLight ? 'text-[#6E6A63]' : 'text-neutral-400'}`}>
                            {passTitle}
                          </div>
                          {passIssues.map((issue) => (
                            <button
                              key={issue.id}
                              type="button"
                              onClick={() => {
                                setCurrentPage(issue.spreadIndex);
                                setSelectedPageIndex(issue.pageIndex);
                                setSelectedSlot({
                                  pageIndex: issue.pageIndex,
                                  imgIndex: issue.imgIndex,
                                });
                              }}
                              className={`w-full text-left p-2.5 rounded-lg transition-colors cursor-pointer ${
                                issue.severity === 'error'
                                  ? 'bg-red-500/12 hover:bg-red-500/18'
                                  : 'bg-amber-500/12 hover:bg-amber-500/18'
                              }`}
                            >
                              <div className={`font-semibold text-[11px] mb-0.5 ${isLight ? 'text-[#1E1D1B]' : 'text-white'}`}>
                                {issue.message}
                              </div>
                              <div className={`text-[10px] leading-snug ${isLight ? 'text-[#4F4C46]' : 'text-neutral-300'}`}>
                                {issue.detail}
                              </div>
                            </button>
                          ))}
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          </aside>
        )}

        {/* Main Canvas Stage — Seamless Flush Fine-Art Spread */}
        <div
          className={`flex-1 flex flex-col items-center justify-center p-6 md:p-10 overflow-auto relative transition-colors ${
            isLight
              ? 'bg-[#F2EFE9]'
              : 'bg-[#171614]'
          }`}
          onClick={() => {
            setSelectedSlot(null);
            setPanMode(false);
          }}
        >
          <div
            className={`relative w-full mx-auto transition-all duration-300 ${
              isLight
                ? 'shadow-[0_24px_64px_rgba(30,29,27,0.12),0_2px_8px_rgba(30,29,27,0.05)]'
                : 'shadow-[0_30px_80px_rgba(0,0,0,0.6)]'
            }`}
            style={{
              aspectRatio: String(spreadAspect),
              maxWidth: albumSize.startsWith('40') || albumSize === '30x30' ? '1040px' : '900px',
              maxHeight: 'calc(100vh - 320px)',
            }}
          >
            <div
              className="relative w-full h-full flex overflow-hidden rounded-[2px] z-10"
              style={{ backgroundColor: appearance.bgColor }}
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={`${currentPage}-${isPano ? 'p' : 'n'}`}
                  initial={{ opacity: 0.35 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0.35 }}
                  transition={{ duration: 0.16 }}
                  className="flex flex-1 w-full h-full gap-0 relative"
                >
                  {isPano ? (
                    <div
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedPageIndex(leftPgIdx);
                        setSelectedSlot(null);
                      }}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragOverTarget(`page:${leftPgIdx}`);
                      }}
                      onDrop={(e) => handleDropOnEmptyPage(e, leftPgIdx)}
                      className="flex-1 relative overflow-hidden bg-transparent"
                    >
                      <div
                        data-page-container={leftPgIdx}
                        className="absolute"
                        style={{ inset: `${Math.max(0, Math.min(20, appearance.pageMarginPct ?? 11))}%` }}
                      >
                        {(() => {
                          const leftImgs = bookPages[leftPgIdx] || [];
                          const rightImgs = bookPages[rightPgIdx] || [];
                          const allPano = [...leftImgs, ...rightImgs];
                          if (allPano.length === 0) {
                            return (
                              <div
                                className="w-full h-full flex flex-col items-center justify-center gap-2 select-none"
                                style={{ color: isDarkBg ? 'rgba(255,255,255,0.28)' : 'rgba(30,29,27,0.24)' }}
                              >
                                <ImageIcon className="w-8 h-8 stroke-[1.25]" />
                                <p className="text-[10px] tracking-[0.2em] uppercase font-medium">
                                  Lâmina Panorâmica · Arraste uma foto
                                </p>
                              </div>
                            );
                          }
                          const cells = getLayoutCells(
                            allPano.length,
                            pageLayouts[leftPgIdx] || 0,
                            customCells[leftPgIdx]
                          );
                          return allPano.map((src, absIdx) => {
                            const srcPg = absIdx < leftImgs.length ? leftPgIdx : rightPgIdx;
                            const srcIdx = absIdx < leftImgs.length ? absIdx : absIdx - leftImgs.length;
                            const cell = cells[absIdx] || { x: 0, y: 0, w: 1, h: 1 };
                            return renderSlot(src, srcPg, srcIdx, cell, true, absIdx, leftPgIdx, allPano.length);
                          });
                        })()}
                      </div>
                      {renderPageCaptionOverlay(leftPgIdx)}
                      {/* Invisible magnetic horizontal center snap guide for panoramic spreads */}
                      {snapGuides && snapGuides.cellsKey === leftPgIdx && snapGuides.hCenter && (
                        <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-px bg-[#B5944E] pointer-events-none z-40" />
                      )}
                    </div>
                  ) : (
                    <>
                      {renderPage(leftPgIdx)}
                      {renderPage(rightPgIdx)}
                    </>
                  )}
                </motion.div>
              </AnimatePresence>

              {/* ONE unified outer spread safety guide — ZERO lines down the middle crease */}
              {showGuides && (
                <div
                  className={`absolute pointer-events-none z-30 border border-dashed ${
                    isDarkBg ? 'border-white/20' : 'border-[#1E1D1B]/18'
                  }`}
                  style={{
                    top: `${Math.max(0, Math.min(20, appearance.pageMarginPct ?? 11))}%`,
                    bottom: `${Math.max(0, Math.min(20, appearance.pageMarginPct ?? 11))}%`,
                    left: `${Math.max(0, Math.min(20, appearance.pageMarginPct ?? 11)) / 2}%`,
                    right: `${Math.max(0, Math.min(20, appearance.pageMarginPct ?? 11)) / 2}%`,
                  }}
                />
              )}

              {/* Outer print bleed guide when enabled */}
              {showGuides && appearance.showBleed && (
                <div
                  className="absolute inset-[1.2%] pointer-events-none z-30 border border-dashed border-rose-500/55"
                  title="Linha de corte (sangria)"
                />
              )}

              {/* Invisible magnetic vertical center guide lines — appear ONLY when dragging/resizing snaps to the center of the left or right page */}
              {snapGuides?.leftPageCenter && (
                <div className="absolute left-[25%] -translate-x-1/2 top-0 bottom-0 w-px bg-[#B5944E] pointer-events-none z-40" />
              )}
              {snapGuides?.rightPageCenter && (
                <div className="absolute left-[75%] -translate-x-1/2 top-0 bottom-0 w-px bg-[#B5944E] pointer-events-none z-40" />
              )}
            </div>
          </div>

          {/* Live Spread Miniature Thumbnails Strip with Overflow Arrows */}
          <div className="mt-5 w-full max-w-full flex items-center justify-center gap-2 px-2">
            {spreadStripOverflow.hasOverflow && (
              <button
                type="button"
                disabled={!spreadStripOverflow.canLeft}
                onClick={(e) => {
                  e.stopPropagation();
                  scrollSpreadStrip(-1);
                }}
                aria-label="Ver lâminas anteriores"
                className={`w-8 h-8 rounded-full border flex items-center justify-center shrink-0 transition-all cursor-pointer disabled:opacity-25 disabled:cursor-default ${
                  isLight
                    ? 'bg-[#FAF8F4] border-[#1E1D1B]/12 text-[#1E1D1B] hover:border-[#B5944E] hover:text-[#8C6D2F] shadow-sm'
                    : 'bg-[#1C1B19] border-white/12 text-[#F4F1EB] hover:border-[#B5944E] hover:text-[#E5D1A2] shadow-sm'
                }`}
              >
                <ChevronLeft className="w-4 h-4 stroke-[1.6]" />
              </button>
            )}

            <div
              ref={spreadStripRef}
              onScroll={updateSpreadStripOverflow}
              className="flex items-start gap-3 max-w-full overflow-x-auto px-1 py-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {Array.from({ length: totalSpreads }).map((_, sIdx) => {
                const active = sIdx === currentPage;
                const lIdx = sIdx * 2;
                const rIdx = lIdx + 1;
                const lImgs = bookPages[lIdx] || [];
                const rImgs = bookPages[rIdx] || [];
                const isThumbPano = panoSpreads.includes(sIdx);
                const hasIssue = preflightIssues.some((i) => i.spreadIndex === sIdx);
                const marginPct = Math.max(0, Math.min(20, appearance.pageMarginPct ?? 11));
                const miniGap = Math.max(0, Math.round(gapPx * 0.14));

                const renderThumbSlot = (
                  src: string,
                  pgIdx: number,
                  imgIdx: number,
                  cell: LayoutCell,
                  keySuffix: string
                ) => {
                  const tf = slotTransforms[`${pgIdx}:${imgIdx}`];
                  const fScale = Math.max(0.45, Math.min(1, tf?.frameScale ?? 1));
                  return (
                    <div
                      key={keySuffix}
                      style={{
                        position: 'absolute',
                        left: `calc(${cell.x * 100}% + ${miniGap / 2}px)`,
                        top: `calc(${cell.y * 100}% + ${miniGap / 2}px)`,
                        width: `calc(${cell.w * 100}% - ${miniGap}px)`,
                        height: `calc(${cell.h * 100}% - ${miniGap}px)`,
                      }}
                      className="flex items-center justify-center pointer-events-none"
                    >
                      <div
                        style={{
                          width: `${fScale * 100}%`,
                          height: `${fScale * 100}%`,
                          border:
                            borderPx > 0
                              ? `1px solid ${appearance.borderColor}`
                              : 'none',
                        }}
                        className="relative overflow-hidden bg-transparent"
                      >
                        <PhotobookThumb
                          src={src}
                          collection={collection}
                          preferredWidth={240}
                          alt=""
                          className={`w-full h-full select-none ${
                            tf?.fit === 'contain' ? 'object-contain' : 'object-cover'
                          }`}
                          style={{
                            objectPosition: `${tf?.focusX ?? 50}% ${tf?.focusY ?? 50}%`,
                            transform: tf?.zoom && tf.zoom > 1 ? `scale(${tf.zoom})` : undefined,
                          }}
                        />
                      </div>
                    </div>
                  );
                };

                const lCells = getLayoutCells(lImgs.length, pageLayouts[lIdx] || 0, customCells[lIdx]);
                const rCells = getLayoutCells(rImgs.length, pageLayouts[rIdx] || 0, customCells[rIdx]);
                const allPano = isThumbPano ? [...lImgs, ...rImgs] : [];
                const pCells = isThumbPano
                  ? getLayoutCells(allPano.length, pageLayouts[lIdx] || 0, customCells[lIdx])
                  : [];

                return (
                  <button
                    key={sIdx}
                    data-spread-thumb={sIdx}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setCurrentPage(sIdx);
                      setSelectedPageIndex(lIdx);
                      setSelectedSlot(null);
                    }}
                    className="group flex flex-col items-center gap-1.5 shrink-0 cursor-pointer focus:outline-none"
                    title={`Lâmina ${sIdx + 1} · Páginas ${lIdx + 1}–${rIdx + 1}`}
                  >
                    <div
                      className={`relative h-[62px] rounded-[2px] overflow-hidden flex transition-all ${
                        active
                          ? 'ring-2 ring-[#B5944E] shadow-[0_8px_20px_rgba(30,29,27,0.18)] scale-[1.03]'
                          : isLight
                          ? 'ring-1 ring-[#1E1D1B]/12 hover:ring-[#B5944E]/65 shadow-[0_3px_10px_rgba(30,29,27,0.08)] opacity-85 hover:opacity-100'
                          : 'ring-1 ring-white/14 hover:ring-[#B5944E]/65 shadow-[0_4px_12px_rgba(0,0,0,0.45)] opacity-80 hover:opacity-100'
                      }`}
                      style={{
                        aspectRatio: String(spreadAspect),
                        backgroundColor: appearance.bgColor,
                      }}
                    >
                      {isThumbPano ? (
                        <div className="relative flex-1 bg-transparent overflow-hidden">
                          <div
                            className="absolute"
                            style={{ inset: `${marginPct}%` }}
                          >
                            {allPano.map((src, absIdx) => {
                              const srcPg = absIdx < lImgs.length ? lIdx : rIdx;
                              const srcIdx = absIdx < lImgs.length ? absIdx : absIdx - lImgs.length;
                              return renderThumbSlot(
                                src,
                                srcPg,
                                srcIdx,
                                pCells[absIdx] || { x: 0, y: 0, w: 1, h: 1 },
                                `p-${absIdx}`
                              );
                            })}
                          </div>
                        </div>
                      ) : (
                        <>
                          {/* Left Page */}
                          <div className="relative flex-1 bg-transparent">
                            <div
                              className="absolute"
                              style={{ inset: `${marginPct}%` }}
                            >
                              {lImgs.map((src, idx) =>
                                renderThumbSlot(
                                  src,
                                  lIdx,
                                  idx,
                                  lCells[idx] || { x: 0, y: 0, w: 1, h: 1 },
                                  `l-${idx}`
                                )
                              )}
                            </div>
                          </div>
                          {/* Right Page */}
                          <div className="relative flex-1 bg-transparent">
                            <div
                              className="absolute"
                              style={{ inset: `${marginPct}%` }}
                            >
                              {rImgs.length === 0 && (appearance.includeTitleSpread ?? true) && rIdx === 1 && !appearance.titlePageHideIdentity ? (
                                (() => {
                                  const thumbId = resolveTitleSpreadIdentity(coverConfig, appearance.bgColor);
                                  return (
                                    <div className="w-full h-full flex flex-col items-center justify-center gap-0.5 opacity-75">
                                      {coverConfig.logoUrl && !appearance.titlePageHideLogo ? (
                                        <img
                                          src={resolvePhotobookDisplayUrl(coverConfig.logoUrl, collection)}
                                          alt=""
                                          draggable={false}
                                          className="max-w-[60%] max-h-[42%] object-contain"
                                          style={{
                                            ...(coverConfig.logoTint === 'light' && !thumbId.isDarkBg
                                              ? { filter: 'brightness(0)' }
                                              : coverConfig.logoTint === 'dark' && thumbId.isDarkBg
                                              ? { filter: 'brightness(0) invert(1)' }
                                              : {}),
                                            mixBlendMode: thumbId.logoBlendMode,
                                          }}
                                        />
                                      ) : !appearance.titlePageHideLogo && thumbId.ornamentId !== 'none' ? (
                                        <EditorialOrnamentSvg
                                          ornamentId={thumbId.ornamentId}
                                          color={thumbId.accentColor}
                                          className="w-5 h-2.5"
                                        />
                                      ) : null}
                                      <span
                                        className="w-8 h-[2px] rounded-full"
                                        style={{ backgroundColor: thumbId.inkColor }}
                                      />
                                      <span
                                        className="w-5 h-px opacity-60"
                                        style={{ backgroundColor: thumbId.inkColor }}
                                      />
                                    </div>
                                  );
                                })()
                              ) : (
                                rImgs.map((src, idx) =>
                                  renderThumbSlot(
                                    src,
                                    rIdx,
                                    idx,
                                    rCells[idx] || { x: 0, y: 0, w: 1, h: 1 },
                                    `r-${idx}`
                                  )
                                )
                              )}
                            </div>
                          </div>
                        </>
                      )}

                      {/* Single razor-thin hairline center crease inside thumbnail */}
                      <div
                        className="absolute left-1/2 -translate-x-1/2 top-0 bottom-0 w-px pointer-events-none z-10"
                        style={{
                          backgroundColor: isDarkBg
                            ? 'rgba(255,255,255,0.14)'
                            : 'rgba(30,29,27,0.12)',
                        }}
                      />
                    </div>

                    <div
                      className={`flex items-center gap-1 text-[10px] leading-none tabular-nums transition-colors ${
                        active
                          ? isLight
                            ? 'text-[#1E1D1B] font-medium'
                            : 'text-[#F4F1EB] font-medium'
                          : isLight
                          ? 'text-[#878177] group-hover:text-[#1E1D1B]'
                          : 'text-neutral-500 group-hover:text-neutral-200'
                      }`}
                    >
                      <span>
                        {lIdx + 1}–{Math.min(rIdx + 1, bookPages.length)}
                      </span>
                      {hasIssue && (
                        <span
                          className="w-1.5 h-1.5 rounded-full bg-[#B5944E] shrink-0"
                          title="Alerta de qualidade nesta lâmina"
                        />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {spreadStripOverflow.hasOverflow && (
              <button
                type="button"
                disabled={!spreadStripOverflow.canRight}
                onClick={(e) => {
                  e.stopPropagation();
                  scrollSpreadStrip(1);
                }}
                aria-label="Ver próximas lâminas"
                className={`w-8 h-8 rounded-full border flex items-center justify-center shrink-0 transition-all cursor-pointer disabled:opacity-25 disabled:cursor-default ${
                  isLight
                    ? 'bg-[#FAF8F4] border-[#1E1D1B]/12 text-[#1E1D1B] hover:border-[#B5944E] hover:text-[#8C6D2F] shadow-sm'
                    : 'bg-[#1C1B19] border-white/12 text-[#F4F1EB] hover:border-[#B5944E] hover:text-[#E5D1A2] shadow-sm'
                }`}
              >
                <ChevronRight className="w-4 h-4 stroke-[1.6]" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Photos Dock — Clean Editorial Strip */}
      <div
        className={`flex flex-col shrink-0 z-40 border-t transition-colors ${
          isLight
            ? 'bg-[#FAF8F4] border-[#1E1D1B]/[0.07]'
            : 'bg-[#1C1B19] border-white/[0.07]'
        }`}
      >
        <div className="px-5 py-2 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-4">
            <span className={`text-[10px] font-medium uppercase tracking-[0.18em] ${isLight ? 'text-[#5B564F]' : 'text-neutral-400'}`}>
              Fotos
            </span>
            <div className="flex items-center gap-3">
              {([
                { id: 'all' as const, label: `Todas (${images.length})` },
                { id: 'unused' as const, label: `Restantes (${Math.max(0, images.length - usedUniqueCount)})` },
                { id: 'featured' as const, label: 'Destaques' },
              ]).map((tab) => {
                const active = dockFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setDockFilter(tab.id)}
                    className={`text-[11px] pb-0.5 border-b transition-colors cursor-pointer tabular-nums ${
                      active
                        ? isLight
                          ? 'text-[#1E1D1B] border-[#B5944E] font-medium'
                          : 'text-[#F4F1EB] border-[#B5944E] font-medium'
                        : isLight
                        ? 'text-[#878177] border-transparent hover:text-[#1E1D1B]'
                        : 'text-neutral-500 border-transparent hover:text-neutral-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="hidden sm:flex items-center gap-2">
            <ZoomOut className={`w-3 h-3 stroke-[1.5] ${isLight ? 'text-[#878177]' : 'text-neutral-500'}`} />
            <input
              type="range"
              min={52}
              max={132}
              value={dockImageSize}
              onChange={(e) => setDockImageSize(Number(e.target.value))}
              className="w-20 accent-[#B5944E] cursor-pointer"
            />
            <ZoomIn className={`w-3 h-3 stroke-[1.5] ${isLight ? 'text-[#878177]' : 'text-neutral-500'}`} />
          </div>
        </div>

        <div className="overflow-x-auto overflow-y-hidden px-5 pb-3 pt-1 custom-scrollbar">
          <div className="flex gap-2.5 w-max">
            {uniqueDockImages.map((img, i) => {
              const count = usageCounts.get(img) || 0;
              const weight = photoWeights[img] || 1;
              return (
                <div
                  key={`${i}-${img.slice(-24)}`}
                  draggable
                  onDragStart={(e) => {
                    setDraggedDockSrc(img);
                    e.dataTransfer.effectAllowed = 'copy';
                    try {
                      e.dataTransfer.setData('text/plain', img);
                    } catch {
                      // ignore
                    }
                  }}
                  onDragEnd={() => {
                    setDraggedDockSrc(null);
                    setDragOverTarget(null);
                  }}
                  onClick={() => addImageToPage(img)}
                  style={{ width: `${dockImageSize}px`, height: `${Math.round(dockImageSize * 0.68)}px` }}
                  className={`group relative rounded-[2px] overflow-hidden shrink-0 transition-all cursor-pointer ${
                    count > 0
                      ? 'opacity-50 hover:opacity-100'
                      : 'opacity-100 hover:ring-1 hover:ring-[#B5944E]'
                  }`}
                >
                  <PhotobookThumb
                    src={img}
                    collection={collection}
                    preferredWidth={400}
                    onNaturalSize={(w, h) => reportNaturalSize(img, w, h)}
                    className="w-full h-full object-cover pointer-events-none"
                    alt=""
                  />
                  {/* Quiet star weight toggle on hover or when featured */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      cyclePhotoWeight(img);
                    }}
                    className={`absolute top-1 left-1 px-1 py-0.5 rounded-sm text-[8px] font-medium flex items-center gap-0.5 transition-opacity cursor-pointer backdrop-blur-sm ${
                      weight >= 2
                        ? 'bg-[#1E1D1B]/75 text-[#E5D1A2] opacity-100'
                        : 'bg-[#1E1D1B]/60 text-white/80 opacity-0 group-hover:opacity-100'
                    }`}
                    title="Peso no layout automático"
                  >
                    <Star className={`w-2.5 h-2.5 ${weight >= 2 ? 'fill-[#E5D1A2]' : ''}`} />
                    {weight}
                  </button>
                  {count > 0 && (
                    <span className="absolute top-1 right-1 px-1 py-0.5 rounded-sm bg-[#1E1D1B]/75 text-[#FAF8F4] text-[8px] font-medium leading-none tabular-nums backdrop-blur-sm">
                      {count}×
                    </span>
                  )}
                </div>
              );
            })}
            {uniqueDockImages.length === 0 && (
              <div className={`text-xs py-4 px-2 ${isLight ? 'text-[#878177]' : 'text-neutral-500'}`}>
                Nenhuma foto neste filtro.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Inline Toast */}
      <AnimatePresence>
        {(toastMsg || exportProgress) && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            className="fixed bottom-32 left-1/2 -translate-x-1/2 z-[220] px-4 py-2 rounded-lg bg-black/90 border border-white/15 text-white text-xs font-medium shadow-2xl"
          >
            {exportProgress || toastMsg}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Settings Modal */}
      <AnimatePresence>
        {showSettingsModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/65 z-[200] flex items-center justify-center p-4"
            onClick={() => setShowSettingsModal(false)}
          >
            <motion.div
              initial={{ scale: 0.96, y: 12 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.96, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white text-gray-900 w-full max-w-md rounded-2xl p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between mb-5">
                <h3 className="text-lg font-bold">Ajustes do Fotolivro</h3>
                <button
                  type="button"
                  onClick={() => setShowSettingsModal(false)}
                  className="p-1.5 rounded-full hover:bg-gray-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={handleSaveSettings} className="space-y-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-1">
                    Nome do Álbum
                  </label>
                  <input
                    type="text"
                    value={settings.nome}
                    onChange={(e) => setSettings({ ...settings, nome: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm focus:outline-none focus:border-[#D05634]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-1">
                      Formato (cm)
                    </label>
                    <select
                      value={settings.tamanho}
                      onChange={(e) => setSettings({ ...settings, tamanho: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm bg-white focus:outline-none focus:border-[#D05634]"
                    >
                      <optgroup label="Quadrado">
                        <option value="20x20">20x20 cm</option>
                        <option value="25x25">25x25 cm</option>
                        <option value="30x30">30x30 cm</option>
                      </optgroup>
                      <optgroup label="Panorâmico">
                        <option value="30x20">30x20 cm</option>
                        <option value="40x30">40x30 cm</option>
                      </optgroup>
                      <optgroup label="Vertical">
                        <option value="20x30">20x30 cm</option>
                        <option value="30x40">30x40 cm</option>
                      </optgroup>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-1">
                      Status
                    </label>
                    <div className="px-3 py-2.5 rounded-lg bg-[#FFF0EB] text-[#D05634] text-xs font-bold flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" /> {settings.status}
                    </div>
                  </div>
                </div>
                <div className="p-3 bg-blue-50 rounded-xl flex gap-2.5 text-xs text-blue-700">
                  <Info className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>Prazo de produção estimado: 20 dias úteis após aprovação.</span>
                </div>
                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowSettingsModal(false);
                      setStep('templates');
                    }}
                    className="px-4 py-2.5 rounded-lg border border-gray-200 text-xs font-semibold text-gray-600 hover:bg-gray-50 cursor-pointer"
                  >
                    Templates
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 rounded-lg bg-[#D05634] hover:bg-[#b84829] text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
                  >
                    Salvar Alterações
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Auto Build Modal (DP / Smart / Uniform) */}
      <AnimatePresence>
        {showAutoBuildModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/65 z-[200] flex items-center justify-center p-4"
            onClick={() => setShowAutoBuildModal(false)}
          >
            <motion.div
              initial={{ scale: 0.96, y: 12 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.96, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white text-gray-900 w-full max-w-lg rounded-2xl p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-gray-100 pb-3 mb-5">
                <h2 className="text-lg font-bold">Auto Construir · {images.length} fotos</h2>
                <button
                  type="button"
                  onClick={() => setShowAutoBuildModal(false)}
                  className="p-1.5 rounded-full hover:bg-gray-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 mb-5">
                <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 text-center">
                  <div className="text-3xl font-black text-gray-900 leading-none mb-1 tabular-nums">
                    {autoBuildSpreads}
                  </div>
                  <div className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">
                    Lâminas ({autoBuildSpreads * 2} Pág.)
                  </div>
                </div>
                <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 text-center">
                  <div className="text-3xl font-black text-gray-900 leading-none mb-1 tabular-nums">
                    ~{Math.max(1, Math.round(images.length / Math.max(1, autoBuildSpreads)))}
                  </div>
                  <div className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">
                    Fotos por Lâmina
                  </div>
                </div>
              </div>

              <div className="mb-5">
                <input
                  type="range"
                  min={minSpreads}
                  max={maxSpreads}
                  value={autoBuildSpreads}
                  onChange={(e) => setAutoBuildSpreads(Number(e.target.value))}
                  className="w-full accent-[#0ab0c4] cursor-pointer"
                />
              </div>

              <div className="mb-4">
                <label className="block text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-2">
                  Tipo de Evento (Ritmo &amp; Narrativa Editorial)
                </label>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {EVENT_NARRATIVE_GUIDES.map((guide) => {
                    const active = (appearance.eventType || 'casamento') === guide.id;
                    return (
                      <button
                        key={guide.id}
                        type="button"
                        onClick={() => {
                          const next = { ...appearance, eventType: guide.id };
                          setAppearance(next);
                          persist({ albumAppearance: next });
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#2B2C2E] text-[#FAF8F5] border-[#2B2C2E]'
                            : 'bg-white text-gray-700 border-gray-200 hover:border-gray-400'
                        }`}
                      >
                        {guide.label}
                      </button>
                    );
                  })}
                </div>
                {(() => {
                  const guide =
                    EVENT_NARRATIVE_GUIDES.find((g) => g.id === (appearance.eventType || 'casamento')) ||
                    EVENT_NARRATIVE_GUIDES[0];
                  return (
                    <div className="bg-[#FAF8F5] border border-[#E5DFD6] rounded-lg px-3 py-2 text-[11px] text-[#4A433B]">
                      <div className="font-semibold text-[#2B2C2E] mb-0.5">
                        {guide.recommendedSpreadsRange} · ~{guide.idealAvgPerSpread.toFixed(1)} fotos/lâmina
                      </div>
                      <div className="text-[10px] leading-relaxed opacity-90">
                        Capítulos: {guide.chapters.join(' → ')}
                      </div>
                      <div className="text-[10px] leading-relaxed opacity-70 mt-0.5 italic">
                        {guide.note}
                      </div>
                    </div>
                  );
                })()}
              </div>

              <div className="space-y-2.5 text-sm bg-gray-50 border border-gray-200 rounded-xl p-4">
                <label className="flex items-start gap-2 cursor-pointer">
                  <input
                    type="radio"
                    checked={autoBuildMode === 'dp'}
                    onChange={() => setAutoBuildMode('dp')}
                    className="accent-[#0ab0c4] mt-1"
                  />
                  <div>
                    <div className="font-semibold">Programação Dinâmica (Sem cortes · Ritmo Alternado)</div>
                    <div className="text-xs text-gray-500">
                      Preserva proporção original e evita 3 lâminas densas seguidas (respiro de revista).
                    </div>
                  </div>
                </label>
                <label className="flex items-start gap-2 cursor-pointer">
                  <input
                    type="radio"
                    checked={autoBuildMode === 'smart'}
                    onChange={() => setAutoBuildMode('smart')}
                    className="accent-[#0ab0c4] mt-1"
                  />
                  <span className="font-semibold">Editorial Equilibrado (Templates prontos)</span>
                </label>
                <label className="flex items-start gap-2 cursor-pointer">
                  <input
                    type="radio"
                    checked={autoBuildMode === 'average'}
                    onChange={() => setAutoBuildMode('average')}
                    className="accent-[#0ab0c4] mt-1"
                  />
                  <span className="font-semibold">Distribuição Uniforme</span>
                </label>
                <div className="pt-2 border-t border-gray-200 space-y-2 text-xs">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={appearance.includeTitleSpread ?? true}
                      onChange={(e) => {
                        const next = { ...appearance, includeTitleSpread: e.target.checked };
                        setAppearance(next);
                        persist({ albumAppearance: next });
                      }}
                      className="accent-[#B5944E]"
                    />
                    <span>Abertura Ritual (foto à esquerda + página de título limpa à direita)</span>
                  </label>
                  {coverConfig.logoUrl && appearance.titlePageHideLogo && (
                    <button
                      type="button"
                      onClick={() => {
                        const next = { ...appearance, titlePageHideLogo: false };
                        setAppearance(next);
                        persist({ albumAppearance: next });
                      }}
                      className="ml-6 text-[11px] font-medium text-[#9A7A32] hover:underline cursor-pointer"
                    >
                      Restaurar logo da capa na folha de abertura
                    </button>
                  )}
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={autoBuildHeroBookends}
                      onChange={(e) => setAutoBuildHeroBookends(e.target.checked)}
                      className="accent-[#0ab0c4]"
                    />
                    <span>Abrir e encerrar com foto destaque panorâmica</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={autoBuildReplaceAll}
                      onChange={(e) => setAutoBuildReplaceAll(e.target.checked)}
                      className="accent-[#0ab0c4]"
                    />
                    <span>Reorganizar álbum inteiro (substituir lâminas atuais)</span>
                  </label>
                </div>
              </div>

              <div className="mt-6 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAutoBuildModal(false)}
                  className="px-5 py-2.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-xs font-bold text-gray-700 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleApplyAutoBuild}
                  className="px-6 py-2.5 rounded-lg bg-[#fcd436] hover:bg-[#ebd24b] text-xs font-bold uppercase tracking-wider text-gray-900 cursor-pointer"
                >
                  Auto Construir
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Inline Editor for Opening Title Page Identity */}
      <AnimatePresence>
        {titleEditorOpen && currentPage === 0 && (appearance.includeTitleSpread ?? true) && (bookPages[1] || []).length === 0 && (
          <motion.div
            initial={{ opacity: 0, x: 20, scale: 0.98 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 20, scale: 0.98 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
            className={`fixed right-5 top-[72px] z-[120] w-[308px] max-h-[calc(100vh-140px)] overflow-y-auto rounded-xl border shadow-2xl p-4 space-y-3.5 ${
              isLight
                ? 'bg-[#FAF8F4]/96 border-[#1E1D1B]/12 text-[#1E1D1B] backdrop-blur-md'
                : 'bg-[#1C1B19]/96 border-white/12 text-[#F4F1EB] backdrop-blur-md'
            }`}
          >
            <div className="flex items-center justify-between pb-2 border-b border-current/10">
              <div>
                <h4 className="text-[11px] font-semibold uppercase tracking-[0.16em]">
                  Identidade da Abertura
                </h4>
                <p className="text-[10px] opacity-55 mt-0.5">
                  Sincronizada com a capa do álbum
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTitleEditorOpen(false)}
                className="p-1 rounded-md opacity-60 hover:opacity-100 hover:bg-black/5 cursor-pointer"
                title="Fechar editor"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-2.5">
              <div>
                <label className="block text-[9px] font-semibold uppercase tracking-[0.14em] opacity-60 mb-1">
                  Título
                </label>
                <input
                  type="text"
                  value={coverConfig.title || ''}
                  onChange={(e) => updateCoverIdentity({ title: e.target.value })}
                  placeholder="Bruna & Gabriel"
                  className={`w-full px-2.5 py-1.5 rounded-md border text-xs outline-none transition-colors ${
                    isLight
                      ? 'bg-white border-black/12 focus:border-[#B5944E] text-[#1E1D1B]'
                      : 'bg-black/40 border-white/14 focus:border-[#D4AF37] text-white'
                  }`}
                />
              </div>

              <div>
                <label className="block text-[9px] font-semibold uppercase tracking-[0.14em] opacity-60 mb-1">
                  Subtítulo
                </label>
                <input
                  type="text"
                  value={coverConfig.subtitle || ''}
                  onChange={(e) => updateCoverIdentity({ subtitle: e.target.value })}
                  placeholder="EDIÇÃO FINE ART"
                  className={`w-full px-2.5 py-1.5 rounded-md border text-xs outline-none transition-colors ${
                    isLight
                      ? 'bg-white border-black/12 focus:border-[#B5944E] text-[#1E1D1B]'
                      : 'bg-black/40 border-white/14 focus:border-[#D4AF37] text-white'
                  }`}
                />
              </div>

              <div>
                <label className="block text-[9px] font-semibold uppercase tracking-[0.14em] opacity-60 mb-1">
                  Data
                </label>
                <input
                  type="text"
                  value={coverConfig.dateText || ''}
                  onChange={(e) => updateCoverIdentity({ dateText: e.target.value })}
                  placeholder="17/12/2026"
                  className={`w-full px-2.5 py-1.5 rounded-md border text-xs outline-none transition-colors ${
                    isLight
                      ? 'bg-white border-black/12 focus:border-[#B5944E] text-[#1E1D1B]'
                      : 'bg-black/40 border-white/14 focus:border-[#D4AF37] text-white'
                  }`}
                />
              </div>

              <div>
                <label className="block text-[9px] font-semibold uppercase tracking-[0.14em] opacity-60 mb-1">
                  Tipografia
                </label>
                <select
                  value={coverConfig.fontPairing || 'cormorant_montserrat'}
                  onChange={(e) =>
                    updateCoverIdentity({ fontPairing: e.target.value as CoverFontPairingId })
                  }
                  className={`w-full px-2.5 py-1.5 rounded-md border text-xs outline-none cursor-pointer ${
                    isLight
                      ? 'bg-white border-black/12 focus:border-[#B5944E] text-[#1E1D1B]'
                      : 'bg-[#171614] border-white/14 focus:border-[#D4AF37] text-white'
                  }`}
                >
                  {(Object.keys(COVER_FONT_PAIRINGS) as CoverFontPairingId[]).map((fid) => (
                    <option key={fid} value={fid}>
                      {COVER_FONT_PAIRINGS[fid].label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[9px] font-semibold uppercase tracking-[0.14em] opacity-60 mb-1">
                  Ornamento
                </label>
                <select
                  value={
                    coverConfig.ornamentId !== undefined
                      ? coverConfig.ornamentId
                      : COVER_STYLE_DEFS.find((s) => s.id === coverConfig.styleId)?.defaultOrnament ??
                        'botanical_sprig'
                  }
                  onChange={(e) =>
                    updateCoverIdentity({ ornamentId: e.target.value as EditorialOrnamentId })
                  }
                  className={`w-full px-2.5 py-1.5 rounded-md border text-xs outline-none cursor-pointer ${
                    isLight
                      ? 'bg-white border-black/12 focus:border-[#B5944E] text-[#1E1D1B]'
                      : 'bg-[#171614] border-white/14 focus:border-[#D4AF37] text-white'
                  }`}
                >
                  {ORNAMENT_CHOICES.map((orn) => (
                    <option key={orn.id} value={orn.id}>
                      {orn.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[9px] font-semibold uppercase tracking-[0.14em] opacity-60 mb-1.5">
                  Cor do Destaque / Ornamento
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {COVER_FOIL_SWATCHES.map((sw) => {
                    const active = (coverConfig.foilColor || '#B5944E').toLowerCase() === sw.hex.toLowerCase();
                    return (
                      <button
                        key={sw.hex}
                        type="button"
                        onClick={() => updateCoverIdentity({ foilColor: sw.hex })}
                        title={sw.name}
                        className={`w-6 h-6 rounded-full border transition-transform cursor-pointer ${
                          active
                            ? 'ring-2 ring-[#B5944E] scale-110 border-white'
                            : 'border-black/20 hover:scale-105'
                        }`}
                        style={{ backgroundColor: sw.hex }}
                      />
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-[9px] font-semibold uppercase tracking-[0.14em] opacity-60 mb-1">
                  Modo de Mesclagem (Identidade)
                </label>
                <select
                  value={coverConfig.identityBlendMode || 'normal'}
                  onChange={(e) =>
                    updateCoverIdentity({ identityBlendMode: e.target.value as CoverBlendMode })
                  }
                  className={`w-full px-2.5 py-1.5 rounded-md border text-xs outline-none cursor-pointer ${
                    isLight
                      ? 'bg-white border-black/12 focus:border-[#B5944E] text-[#1E1D1B]'
                      : 'bg-[#171614] border-white/14 focus:border-[#D4AF37] text-white'
                  }`}
                >
                  {COVER_BLEND_MODES.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>

              {coverConfig.logoUrl && (
                <div className="pt-2 border-t border-current/10 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] font-semibold uppercase tracking-[0.14em] opacity-60">
                      Logo na Página
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const next = {
                          ...appearance,
                          titlePageHideLogo: !appearance.titlePageHideLogo,
                        };
                        setAppearance(next);
                        persist({ albumAppearance: next });
                      }}
                      className={`px-2 py-0.5 rounded text-[10px] font-medium cursor-pointer transition-colors ${
                        appearance.titlePageHideLogo
                          ? 'bg-[#B5944E]/20 text-[#8C6D2F]'
                          : isLight
                          ? 'bg-black/6 hover:bg-black/10'
                          : 'bg-white/10 hover:bg-white/15'
                      }`}
                    >
                      {appearance.titlePageHideLogo ? 'Mostrar Logo' : 'Ocultar Logo'}
                    </button>
                  </div>
                  <div>
                    <label className="block text-[9px] font-semibold uppercase tracking-[0.14em] opacity-60 mb-1">
                      Modo de Mesclagem (Logo)
                    </label>
                    <select
                      value={coverConfig.logoBlendMode || 'normal'}
                      onChange={(e) =>
                        updateCoverIdentity({ logoBlendMode: e.target.value as CoverBlendMode })
                      }
                      className={`w-full px-2.5 py-1.5 rounded-md border text-xs outline-none cursor-pointer ${
                        isLight
                          ? 'bg-white border-black/12 focus:border-[#B5944E] text-[#1E1D1B]'
                          : 'bg-[#171614] border-white/14 focus:border-[#D4AF37] text-white'
                      }`}
                    >
                      {COVER_BLEND_MODES.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
            </div>

            <div className="pt-2 border-t border-current/10 space-y-2.5">
              <div>
                <div className="flex items-center justify-between text-[9px] font-semibold uppercase tracking-[0.14em] opacity-60 mb-1">
                  <span>Tamanho</span>
                  <span className="tabular-nums">{Math.round((appearance.titlePageIdentityScale ?? 1) * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={45}
                  max={240}
                  step={5}
                  value={Math.round((appearance.titlePageIdentityScale ?? 1) * 100)}
                  onChange={(e) => {
                    const next = {
                      ...appearance,
                      titlePageIdentityScale: Number((Number(e.target.value) / 100).toFixed(2)),
                    };
                    setAppearance(next);
                    persist({ albumAppearance: next });
                  }}
                  className="w-full accent-[#B5944E] cursor-pointer"
                />
              </div>

              {(appearance.titlePageHiddenParts || []).length > 0 && (
                <div className="flex flex-wrap items-center gap-1">
                  <span className="text-[9px] opacity-60 mr-1">Restaurar:</span>
                  {(appearance.titlePageHiddenParts || []).map((part) => (
                    <button
                      key={part}
                      type="button"
                      onClick={() => {
                        const next = {
                          ...appearance,
                          titlePageHiddenParts: (appearance.titlePageHiddenParts || []).filter(
                            (p) => p !== part
                          ),
                        };
                        setAppearance(next);
                        persist({ albumAppearance: next });
                      }}
                      className="px-1.5 py-0.5 rounded bg-[#B5944E]/18 text-[#8C6D2F] text-[9px] font-semibold cursor-pointer hover:bg-[#B5944E]/28"
                    >
                      + {part === 'ornament' ? 'Ornamento' : part === 'logo' ? 'Logo' : part === 'title' ? 'Título' : part === 'subtitle' ? 'Subtítulo' : 'Data'}
                    </button>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    if (appearance.titlePageIdentityDecoupled) {
                      const next = {
                        ...appearance,
                        titlePageIdentityDecoupled: false,
                        titlePageHiddenParts: [],
                      };
                      setAppearance(next);
                      persist({ albumAppearance: next });
                    } else {
                      const s = Math.max(0.45, Math.min(2.4, appearance.titlePageIdentityScale ?? 1));
                      const next = {
                        ...appearance,
                        titlePageIdentityDecoupled: true,
                        titlePagePartPos: {
                          ornament: { x: 50, y: Math.max(14, 52 - 10.5 * s), scale: s },
                          logo: {
                            x: appearance.titlePageLogoX ?? 50,
                            y: appearance.titlePageLogoY ?? 34,
                            scale: appearance.titlePageLogoScale ?? 0.42,
                          },
                          title: { x: 50, y: 52, scale: s },
                          subtitle: { x: 50, y: Math.min(86, 52 + 7.2 * s), scale: s },
                          date: { x: 50, y: Math.min(90, 52 + 11 * s), scale: s },
                          ...(appearance.titlePagePartPos || {}),
                        },
                      };
                      setAppearance(next);
                      persist({ albumAppearance: next });
                    }
                  }}
                  className={`flex items-center justify-center gap-1 px-2 py-1.5 rounded-md border text-[10px] font-semibold transition-colors cursor-pointer ${
                    appearance.titlePageIdentityDecoupled
                      ? 'border-[#B5944E] bg-[#B5944E]/18 text-[#8C6D2F]'
                      : isLight
                      ? 'border-black/12 bg-white hover:bg-black/5'
                      : 'border-white/14 bg-white/5 hover:bg-white/10'
                  }`}
                >
                  <Layers className="w-3 h-3" />
                  {appearance.titlePageIdentityDecoupled ? 'Acoplar Tudo' : 'Desacoplar'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = { ...appearance, titlePageHideIdentity: true };
                    setAppearance(next);
                    persist({ albumAppearance: next });
                    setTitleEditorOpen(false);
                    setTitleIdentitySelected(false);
                  }}
                  className="flex items-center justify-center gap-1 px-2 py-1.5 rounded-md border border-rose-500/25 bg-rose-500/10 hover:bg-rose-500/18 text-rose-700 dark:text-rose-300 text-[10px] font-semibold transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  Deletar da pág.
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setTitleEditorOpen(false);
                  setShowCoverGenerator(true);
                }}
                className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-[11px] font-semibold bg-[#B5944E] hover:bg-[#c5a35c] text-black transition-colors cursor-pointer"
              >
                <Wand2 className="w-3.5 h-3.5" /> Abrir Estúdio de Capa
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Editorial Cover Generator Modal */}
      {showCoverGenerator && (
        <PhotobookCoverGenerator
          initialConfig={coverConfig}
          projectImages={images}
          albumSize={albumSize}
          collection={collection}
          onApply={handleApplyCover}
          onOpen3D={(cfg) => {
            setCoverConfig(cfg);
            setShowCoverGenerator(false);
            setShow3DViewer(true);
          }}
          onClose={() => setShowCoverGenerator(false)}
          musicPlayer={musicPlayer}
        />
      )}

      {/* Flat-lay 2D Interactive Preview */}
      {show2DPreview && (
        <Photobook2DPreview
          coverConfig={coverConfig}
          pages={bookPages}
          pageLayouts={pageLayouts}
          customCells={customCells}
          captions={captions}
          panoSpreads={panoSpreads}
          albumSize={albumSize}
          bgColor={appearance.bgColor}
          borderType={appearance.borderType}
          borderColor={appearance.borderColor}
          gapSize={appearance.gapSize}
          showPageNumbers={appearance.showPageNumbers !== false}
          pageMarginPct={appearance.pageMarginPct ?? 11}
          includeTitleSpread={appearance.includeTitleSpread ?? true}
          titlePageHideLogo={appearance.titlePageHideLogo ?? false}
          titlePageLogoScale={appearance.titlePageLogoScale ?? 0.42}
          titlePageLogoDecoupled={appearance.titlePageLogoDecoupled ?? false}
          titlePageLogoX={appearance.titlePageLogoX ?? 50}
          titlePageLogoY={appearance.titlePageLogoY ?? 36}
          titlePageHideIdentity={appearance.titlePageHideIdentity ?? false}
          titlePageIdentityScale={appearance.titlePageIdentityScale ?? 1}
          titlePageIdentityDecoupled={appearance.titlePageIdentityDecoupled ?? false}
          titlePageHiddenParts={appearance.titlePageHiddenParts ?? []}
          titlePagePartPos={appearance.titlePagePartPos ?? {}}
          slotTransforms={slotTransforms}
          collection={collection}
          preflightErrorCount={preflightErrorCount}
          preflightWarnCount={preflightWarnCount}
          onSwitchTo3D={() => {
            setShow2DPreview(false);
            setShow3DViewer(true);
          }}
          onExportPdf={() => handleExportPdf(false)}
          onApprove={() => {
            setShow2DPreview(false);
            handleFinishAlbum();
          }}
          onClose={() => setShow2DPreview(false)}
        />
      )}

      {/* Real-time Interactive 3D Photobook Viewer */}
      {show3DViewer && (
        <Photobook3DViewer
          coverConfig={coverConfig}
          pages={bookPages}
          pageLayouts={pageLayouts}
          customCells={customCells}
          captions={captions}
          panoSpreads={panoSpreads}
          albumSize={albumSize}
          bgColor={appearance.bgColor}
          borderType={appearance.borderType}
          borderColor={appearance.borderColor}
          gapSize={appearance.gapSize}
          showPageNumbers={appearance.showPageNumbers !== false}
          pageMarginPct={appearance.pageMarginPct ?? 11}
          includeTitleSpread={appearance.includeTitleSpread ?? true}
          titlePageHideLogo={appearance.titlePageHideLogo ?? false}
          titlePageLogoScale={appearance.titlePageLogoScale ?? 0.42}
          titlePageLogoDecoupled={appearance.titlePageLogoDecoupled ?? false}
          titlePageLogoX={appearance.titlePageLogoX ?? 50}
          titlePageLogoY={appearance.titlePageLogoY ?? 36}
          titlePageHideIdentity={appearance.titlePageHideIdentity ?? false}
          titlePageIdentityScale={appearance.titlePageIdentityScale ?? 1}
          titlePageIdentityDecoupled={appearance.titlePageIdentityDecoupled ?? false}
          titlePageHiddenParts={appearance.titlePageHiddenParts ?? []}
          titlePagePartPos={appearance.titlePagePartPos ?? {}}
          slotTransforms={slotTransforms}
          collection={collection}
          initialSpread={currentPage}
          onUpdateCoverMaterial={handleUpdateCoverMaterial}
          onClose={() => setShow3DViewer(false)}
        />
      )}
    </div>
  );
};

export { COVER_STYLE_DEFS };
