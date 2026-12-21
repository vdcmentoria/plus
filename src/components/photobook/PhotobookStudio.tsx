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
  COVER_STYLE_DEFS,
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
import { PhotobookCoverGenerator } from './PhotobookCoverGenerator';
import { Photobook3DViewer } from './Photobook3DViewer';
import { Photobook2DPreview } from './Photobook2DPreview';
import { PhotobookThumb } from './PhotobookThumb';

export interface PhotobookStudioProps {
  images: string[];
  onClose: () => void;
  onFinish: () => void;
  collection: any;
  onUpdateCollection?: (id: any, updates: any) => void;
  /** True when opened by client inside public gallery */
  isClientMode?: boolean;
}

interface HistorySnapshot {
  pages: string[][];
  layouts: Record<number, number>;
  panoSpreads: number[];
  customCells: Record<number, LayoutCell[]>;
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
    <div className="relative w-full h-full bg-white/5 rounded-[2px] overflow-hidden">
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
            active ? 'bg-[#D4AF37]' : 'bg-[#0ab0c4]/65'
          }`}
        />
      ))}
    </div>
  );
}

function MiniTemplatePreview({ kind }: { kind: string }) {
  const block = 'bg-[#0ab0c4]/70 rounded-[1.5px]';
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
    bgColor: collection?.albumAppearance?.bgColor || '#FAF8F5',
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
  }));
  const [templateFilter, setTemplateFilter] = useState<'all' | 'selected' | 'editorial' | 'clean' | 'grid'>('all');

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

  // Interactive corner-resize & pan refs
  const activeResizeRef = useRef<{
    pageIndex: number;
    imgIndex: number;
    startX: number;
    startY: number;
    startScale: number;
  } | null>(null);
  const activePanRef = useRef<{
    pageIndex: number;
    imgIndex: number;
    startX: number;
    startY: number;
    startFx: number;
    startFy: number;
  } | null>(null);

  // Undo / Redo stacks
  const [undoStack, setUndoStack] = useState<HistorySnapshot[]>([]);
  const [redoStack, setRedoStack] = useState<HistorySnapshot[]>([]);

  const toastTimerRef = useRef<number | null>(null);
  const notify = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 2800);
  }, []);

  const persist = useCallback(
    (updates: Record<string, any>) => {
      if (onUpdateCollection && collection?.id !== undefined) {
        onUpdateCollection(collection.id, updates);
      }
    },
    [onUpdateCollection, collection?.id]
  );

  // Probe natural image sizes silently for DP aspect-ratio solver & DPI validation
  useEffect(() => {
    const allUrls = Array.from(new Set([...images, ...bookPages.flat()].filter(Boolean)));
    const pending = allUrls.filter((u) => !naturalSizes[u] && !probingRef.current.has(u));
    if (pending.length === 0) return;

    let cancelled = false;
    pending.slice(0, 60).forEach((url) => {
      probingRef.current.add(url);
      const probe = new Image();
      probe.crossOrigin = 'anonymous';
      probe.onload = () => {
        if (cancelled) return;
        const w = probe.naturalWidth || 2400;
        const h = probe.naturalHeight || 1600;
        setNaturalSizes((prev) => (prev[url] ? prev : { ...prev, [url]: { w, h } }));
      };
      probe.onerror = () => {
        // Fallback so we don't spin forever
        if (cancelled) return;
        setNaturalSizes((prev) => (prev[url] ? prev : { ...prev, [url]: { w: 2400, h: 1600 } }));
      };
      probe.src = resolvePhotobookDisplayUrl(url, collection);
    });
    return () => {
      cancelled = true;
    };
  }, [images, bookPages, naturalSizes, collection]);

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
        setUndoStack((prev) => [
          ...prev.slice(-24),
          {
            pages: bookPages.map((p) => [...p]),
            layouts: { ...pageLayouts },
            panoSpreads: [...panoSpreads],
            customCells: { ...customCells },
          },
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
    [bookPages, pageLayouts, panoSpreads, customCells, persist]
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

  // Global mouse move/up handlers for smooth ViaColor-style corner resize & photo pan
  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (activeResizeRef.current) {
        const r = activeResizeRef.current;
        const dx = e.clientX - r.startX;
        const dy = e.clientY - r.startY;
        const delta = (dx + dy) / 260;
        const nextScale = Math.max(0.45, Math.min(1, Number((r.startScale + delta).toFixed(3))));
        const key = `${r.pageIndex}:${r.imgIndex}`;
        setSlotTransforms((prev) => ({
          ...prev,
          [key]: {
            fit: prev[key]?.fit || 'cover',
            zoom: prev[key]?.zoom ?? 1,
            focusX: prev[key]?.focusX ?? 50,
            focusY: prev[key]?.focusY ?? 50,
            rotation: prev[key]?.rotation ?? 0,
            frameScale: nextScale,
          },
        }));
      } else if (activePanRef.current) {
        const p = activePanRef.current;
        const dx = e.clientX - p.startX;
        const dy = e.clientY - p.startY;
        const nextFx = Math.max(0, Math.min(100, p.startFx - dx * 0.25));
        const nextFy = Math.max(0, Math.min(100, p.startFy - dy * 0.25));
        const key = `${p.pageIndex}:${p.imgIndex}`;
        setSlotTransforms((prev) => ({
          ...prev,
          [key]: {
            fit: prev[key]?.fit || 'cover',
            frameScale: prev[key]?.frameScale ?? 1,
            zoom: prev[key]?.zoom ?? 1,
            rotation: prev[key]?.rotation ?? 0,
            focusX: Math.round(nextFx),
            focusY: Math.round(nextFy),
          },
        }));
      }
    };
    const onUp = () => {
      if (activeResizeRef.current || activePanRef.current) {
        activeResizeRef.current = null;
        activePanRef.current = null;
        setSlotTransforms((current) => {
          persist({ albumSlotTransforms: current });
          return current;
        });
      }
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [persist]);

  // Undo / Redo
  const handleUndo = useCallback(() => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setRedoStack((r) => [
      ...r.slice(-24),
      {
        pages: bookPages.map((p) => [...p]),
        layouts: { ...pageLayouts },
        panoSpreads: [...panoSpreads],
        customCells: { ...customCells },
      },
    ]);
    setUndoStack((u) => u.slice(0, -1));
    setBookPages(prev.pages);
    setPageLayouts(prev.layouts);
    setPanoSpreads(prev.panoSpreads);
    setCustomCells(prev.customCells || {});
    persist({
      albumPagesObj: prev.pages.map((imgs) => ({ images: imgs })),
      albumPageLayouts: prev.layouts,
      albumPanoSpreads: prev.panoSpreads,
      albumCustomCells: prev.customCells || {},
    });
    notify('Alteração desfeita');
  }, [undoStack, bookPages, pageLayouts, panoSpreads, customCells, persist, notify]);

  const handleRedo = useCallback(() => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setUndoStack((u) => [
      ...u.slice(-24),
      {
        pages: bookPages.map((p) => [...p]),
        layouts: { ...pageLayouts },
        panoSpreads: [...panoSpreads],
        customCells: { ...customCells },
      },
    ]);
    setRedoStack((r) => r.slice(0, -1));
    setBookPages(next.pages);
    setPageLayouts(next.layouts);
    setPanoSpreads(next.panoSpreads);
    setCustomCells(next.customCells || {});
    persist({
      albumPagesObj: next.pages.map((imgs) => ({ images: imgs })),
      albumPageLayouts: next.layouts,
      albumPanoSpreads: next.panoSpreads,
      albumCustomCells: next.customCells || {},
    });
    notify('Alteração refeita');
  }, [redoStack, bookPages, pageLayouts, panoSpreads, customCells, persist, notify]);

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
        getCells: getLayoutCells,
      }),
    [bookPages, panoSpreads, customCells, pageLayouts, slotTransforms, photoMetaMap, albumSize]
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
    (pageIndex: number, imgIndex: number, patch: Partial<PhotobookSlotTransform>) => {
      const key = `${pageIndex}:${imgIndex}`;
      setSlotTransforms((prev) => {
        const next: Record<string, PhotobookSlotTransform> = {
          ...prev,
          [key]: {
            fit: prev[key]?.fit || 'cover',
            frameScale: prev[key]?.frameScale ?? 1,
            zoom: prev[key]?.zoom ?? 1,
            focusX: prev[key]?.focusX ?? 50,
            focusY: prev[key]?.focusY ?? 50,
            rotation: prev[key]?.rotation ?? 0,
            ...patch,
          },
        };
        persist({ albumSlotTransforms: next });
        return next;
      });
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
      delete nextCustom[pageIndex];
      commitBookState(nextPages, pageLayouts, panoSpreads, nextCustom);
      setSelectedSlot(null);
    },
    [bookPages, commitBookState, customCells, pageLayouts, panoSpreads]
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

  // Page & slot operations
  const addImageToPage = (imageUrl: string, targetPageIdx = selectedPageIndex) => {
    if (!imageUrl) return;
    const nextPages = bookPages.length > 0 ? bookPages.map((p) => [...p]) : [[], []];
    const safeIdx = Math.max(0, Math.min(nextPages.length - 1, targetPageIdx));
    if (nextPages[safeIdx].length >= 9) {
      notify('Limite de 9 fotos por página atingido. Crie uma nova lâmina.');
      return;
    }
    nextPages[safeIdx].push(imageUrl);
    const nextCustom = { ...customCells };
    delete nextCustom[safeIdx];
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
      delete nextCustom[srcPg];
      delete nextCustom[targetPageIndex];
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
    } else {
      nextPano = [...panoSpreads, currentPage];
      const all = [...(nextPages[leftIdx] || []), ...(nextPages[rightIdx] || [])];
      nextPages[leftIdx] = all;
      nextPages[rightIdx] = [];
      nextLayouts[leftIdx] = 0;
    }
    commitBookState(nextPages, nextLayouts, nextPano, nextCustom);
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
        { startWithHero: autoBuildHeroBookends, endWithHero: autoBuildHeroBookends }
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

  const handleApplyCover = (nextCover: PhotobookCoverConfig) => {
    setCoverConfig(nextCover);
    persist({ albumCoverConfig: nextCover });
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
    isPano: boolean
  ) => {
    const slotKey = `${pageIndex}:${imgIdx}`;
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
    const slotW = cell.w * (isPano ? dims.width * 2 * 0.904 : dims.width * 0.89);
    const slotH = cell.h * (isPano ? dims.height * 0.904 : dims.height * 0.89);
    const liveDpi = meta ? estimateSlotDpi(meta.width, meta.height, slotW, slotH, transform) : 300;

    return (
      <div
        key={`${pageIndex}-${imgIdx}-${isPano ? 'p' : 'n'}`}
        draggable={!panMode}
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
          updateSlotTransform(pageIndex, imgIdx, { zoom: nextZoom });
        }}
        onMouseDown={(e) => {
          if ((panMode || e.shiftKey) && e.button === 0) {
            e.preventDefault();
            e.stopPropagation();
            setSelectedSlot({ pageIndex, imgIndex: imgIdx });
            activePanRef.current = {
              pageIndex,
              imgIndex: imgIdx,
              startX: e.clientX,
              startY: e.clientY,
              startFx: transform.focusX ?? 50,
              startFy: transform.focusY ?? 50,
            };
          }
        }}
        onDragStart={(e) => {
          if (panMode || e.shiftKey) {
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
          updateSlotTransform(pageIndex, imgIdx, {
            fit: transform.fit === 'contain' ? 'cover' : 'contain',
          });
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
        {/* Inner scalable photo frame (mouse corner handle shrinks/grows cleanly like ViaColor) */}
        <div
          style={{
            width: `${frameScale * 100}%`,
            height: `${frameScale * 100}%`,
            border: borderPx > 0 ? `${borderPx}px solid ${appearance.borderColor}` : 'none',
          }}
          className={`relative overflow-hidden transition-shadow bg-black/[0.03] ${
            panMode ? 'cursor-grab active:cursor-grabbing' : 'cursor-move'
          } ${isDropTarget ? 'ring-2 ring-[#0ab0c4]' : ''} ${
            isSelected ? 'ring-2 ring-[#0ab0c4] shadow-lg' : ''
          }`}
        >
          <PhotobookThumb
            src={src}
            collection={collection}
            preferredWidth={1600}
            alt=""
            draggable={false}
            className={`w-full h-full pointer-events-none select-none transition-transform duration-150 ${
              transform.fit === 'contain' ? 'object-contain' : 'object-cover'
            }`}
            style={{
              objectPosition: `${transform.focusX ?? 50}% ${transform.focusY ?? 50}%`,
              transform: transform.zoom && transform.zoom > 1 ? `scale(${transform.zoom})` : undefined,
            }}
          />

          {/* Compact preflight warning corner indicator */}
          {showGuides && issue && (
            <div
              className={`absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded text-[9px] font-semibold flex items-center gap-1 shadow ${
                issue.severity === 'error'
                  ? 'bg-red-600/90 text-white'
                  : 'bg-amber-500/90 text-black'
              }`}
              title={`${issue.message} — ${issue.detail}`}
            >
              <AlertTriangle className="w-2.5 h-2.5" />
              <span className="tabular-nums">{issue.code === 'LOW_DPI' ? `${liveDpi} DPI` : 'Corte'}</span>
            </div>
          )}

          {/* Per-slot floating controls on hover or selection */}
          <div
            className={`absolute top-1.5 right-1.5 flex items-center gap-1 transition-opacity z-20 ${
              isSelected ? 'opacity-100' : 'opacity-0 group-hover/slot:opacity-100'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => cyclePhotoWeight(src)}
              className="px-1.5 py-1 rounded bg-black/75 text-[#D4AF37] text-[9px] font-bold hover:bg-black cursor-pointer flex items-center gap-0.5"
              title="Alternar importância / peso (tecla S)"
            >
              <Star className={`w-2.5 h-2.5 ${weight >= 2 ? 'fill-[#D4AF37]' : ''}`} />
              {weight}
            </button>
            <button
              type="button"
              onClick={() =>
                updateSlotTransform(pageIndex, imgIdx, {
                  fit: transform.fit === 'contain' ? 'cover' : 'contain',
                })
              }
              className="px-1.5 py-1 rounded bg-black/75 text-white text-[9px] font-bold hover:bg-black cursor-pointer whitespace-nowrap"
              title="Alternar inteira / preencher (tecla F)"
            >
              {transform.fit === 'contain' ? 'Preencher' : 'Inteira'}
            </button>
            <button
              type="button"
              onClick={() =>
                updateSlotTransform(pageIndex, imgIdx, {
                  zoom: Math.min(2.6, Number(((transform.zoom || 1) + 0.15).toFixed(2))),
                })
              }
              className="p-1 rounded bg-black/75 text-white hover:bg-black cursor-pointer"
              title="Aproximar zoom (ou rode o scroll)"
            >
              <ZoomIn className="w-3 h-3" />
            </button>
            {((transform.zoom && transform.zoom > 1.02) || frameScale < 0.99) && (
              <button
                type="button"
                onClick={() =>
                  updateSlotTransform(pageIndex, imgIdx, {
                    zoom: 1,
                    frameScale: 1,
                    focusX: 50,
                    focusY: 50,
                  })
                }
                className="p-1 rounded bg-black/75 text-white hover:bg-black cursor-pointer"
                title="Resetar enquadramento e tamanho"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
            )}
            <button
              type="button"
              onClick={() => removeImageFromPage(pageIndex, imgIdx)}
              className="p-1 rounded bg-red-600/90 text-white hover:bg-red-700 cursor-pointer"
              title="Remover foto (Delete)"
            >
              <X className="w-3 h-3" />
            </button>
          </div>

          {/* Corner Mouse Resize Handle (shrinks/enlarges frameScale cleanly like ViaColor!) */}
          {isSelected && (
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                activeResizeRef.current = {
                  pageIndex,
                  imgIndex: imgIdx,
                  startX: e.clientX,
                  startY: e.clientY,
                  startScale: frameScale,
                };
              }}
              onClick={(e) => e.stopPropagation()}
              className="absolute bottom-0 right-0 w-4 h-4 bg-[#0ab0c4] border-2 border-white rounded-tl-sm cursor-nwse-resize z-30 shadow"
              title="Arraste para diminuir ou aumentar o tamanho da foto"
            />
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
    const isSelected = selectedPageIndex === pageIndex;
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
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOverTarget(`page:${pageIndex}`);
        }}
        onDragLeave={() => {
          if (dragOverTarget === `page:${pageIndex}`) setDragOverTarget(null);
        }}
        onDrop={(e) => handleDropOnEmptyPage(e, pageIndex)}
        style={{ backgroundColor: appearance.bgColor }}
        className={`flex-1 relative overflow-hidden transition-shadow ${
          isSelected ? 'ring-2 ring-inset ring-[#D05634] z-10' : 'z-0'
        } ${isDropEmpty && pageImages.length === 0 ? 'ring-2 ring-inset ring-[#0ab0c4]' : ''}`}
      >
        <div className="absolute inset-[5.5%]">
          {pageImages.length === 0 ? (
            <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-neutral-400/70">
              <ImageIcon className="w-10 h-10 opacity-30" />
              <p className="text-[9px] uppercase font-bold tracking-[0.22em]">
                Arraste ou clique em uma foto
              </p>
            </div>
          ) : (
            pageImages.map((src, idx) => {
              const cell = cells[idx] || { x: 0, y: 0, w: 1, h: 1 };
              return renderSlot(src, pageIndex, idx, cell, false);
            })
          )}
        </div>

        {renderPageCaptionOverlay(pageIndex)}

        {showGuides && (
          <div className="absolute inset-[5.5%] pointer-events-none z-30 border border-dashed border-[#0ab0c4]/55" />
        )}
        {showGuides && appearance.showBleed && (
          <div
            className="absolute inset-[1.2%] pointer-events-none z-30 border border-dashed border-rose-500/70"
            title="Linha de corte (sangria)"
          />
        )}

        {appearance.showPageNumbers !== false && (
          <div
            className={`absolute bottom-2.5 ${
              pageIndex % 2 === 0 ? 'left-4' : 'right-4'
            } text-[9px] font-bold tracking-[0.25em] uppercase pointer-events-none z-20 tabular-nums`}
            style={{
              color: isDarkBg ? 'rgba(255,255,255,0.45)' : 'rgba(0,0,0,0.35)',
            }}
          >
            {String(pageIndex + 1).padStart(2, '0')}
          </div>
        )}

        <div
          className={`absolute inset-y-0 ${
            pageIndex % 2 === 0 ? 'right-0 w-9 bg-gradient-to-l' : 'left-0 w-9 bg-gradient-to-r'
          } from-black/18 via-black/5 to-transparent pointer-events-none z-20`}
        />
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
                    className="flex-1 overflow-hidden bg-gray-200"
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
    <div className="fixed inset-0 bg-[#262628] z-[100] flex flex-col select-none text-white">
      {/* Top Toolbar */}
      <div className="min-h-[58px] px-3 sm:px-4 py-1.5 bg-[#1c1c1e] border-b border-black/60 flex items-center justify-between gap-2 flex-wrap shrink-0 z-40">
        {/* Left: Exit + Inspector Toggle + Title + Undo/Redo */}
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg bg-white/5 hover:bg-white/15 text-neutral-300 hover:text-white transition-colors cursor-pointer"
            title="Fechar editor"
          >
            <X className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setInspectorOpen((o) => !o)}
            className="hidden md:flex p-2 rounded-lg bg-white/5 hover:bg-white/15 text-neutral-300 hover:text-white transition-colors cursor-pointer"
            title={inspectorOpen ? 'Recolher painel lateral' : 'Expandir painel lateral'}
          >
            {inspectorOpen ? (
              <PanelLeftClose className="w-4 h-4" />
            ) : (
              <PanelLeftOpen className="w-4 h-4" />
            )}
          </button>
          <div className="min-w-0">
            <h2 className="text-xs sm:text-sm font-semibold text-white truncate max-w-[140px] sm:max-w-[200px]">
              {settings.nome || coverConfig.title || 'Meu Fotolivro'}
            </h2>
            <p className="text-[10px] text-neutral-400 tabular-nums whitespace-nowrap">
              {albumSize} cm · {images.length} fotos · {totalSpreads} lâminas
            </p>
          </div>
          <div className="hidden lg:flex items-center gap-0.5 ml-1 pl-2 border-l border-white/10">
            <button
              type="button"
              disabled={undoStack.length === 0}
              onClick={handleUndo}
              className="p-1.5 rounded hover:bg-white/10 disabled:opacity-25 text-neutral-300 cursor-pointer"
              title="Desfazer (Ctrl+Z)"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={redoStack.length === 0}
              onClick={handleRedo}
              className="p-1.5 rounded hover:bg-white/10 disabled:opacity-25 text-neutral-300 cursor-pointer"
              title="Refazer (Ctrl+Shift+Z)"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Center: Mode Switch (Editor / 2D / 3D) + Spread Pager */}
        <div className="flex items-center gap-2 flex-wrap justify-center">
          <div className="flex items-center gap-0.5 p-0.5 bg-black/40 rounded-lg border border-white/10">
            <button
              type="button"
              className="px-2.5 py-1 rounded-md text-[10px] font-semibold bg-white text-black whitespace-nowrap"
            >
              Editor
            </button>
            <button
              type="button"
              onClick={() => setShow2DPreview(true)}
              className="px-2.5 py-1 rounded-md text-[10px] font-medium text-neutral-300 hover:text-white flex items-center gap-1 whitespace-nowrap cursor-pointer"
            >
              <Eye className="w-3 h-3" /> 2D
            </button>
            <button
              type="button"
              onClick={() => setShow3DViewer(true)}
              className="px-2.5 py-1 rounded-md text-[10px] font-semibold text-[#D4AF37] hover:bg-white/10 flex items-center gap-1 whitespace-nowrap cursor-pointer"
            >
              <Box className="w-3 h-3" /> 3D
            </button>
          </div>

          <div className="flex items-center gap-1.5 bg-white text-neutral-900 rounded-full px-2.5 py-1 shadow">
            <button
              type="button"
              disabled={currentPage === 0}
              onClick={() => {
                const prev = Math.max(0, currentPage - 1);
                setCurrentPage(prev);
                setSelectedPageIndex(prev * 2);
                setSelectedSlot(null);
              }}
              className="p-0.5 hover:text-[#D05634] disabled:opacity-25 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-[11px] font-bold tracking-wide tabular-nums min-w-[66px] text-center">
              {leftPgIdx + 1}–{Math.min(rightPgIdx + 1, bookPages.length)}{' '}
              <span className="font-medium text-neutral-400">/ {bookPages.length}</span>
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
              className="p-0.5 hover:text-[#D05634] disabled:opacity-25 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="hidden xl:flex items-center gap-1">
            <button
              type="button"
              onClick={() => setPanMode((p) => !p)}
              className={`p-1.5 rounded-md border text-[10px] cursor-pointer ${
                panMode
                  ? 'bg-[#0ab0c4]/20 border-[#0ab0c4]/60 text-[#5ce1f0]'
                  : 'bg-white/5 border-white/10 text-neutral-300 hover:text-white'
              }`}
              title="Modo mover recorte dentro da foto (ou segure Shift)"
            >
              <Move className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={shuffleCurrentSpread}
              className="p-1.5 rounded-md bg-white/5 hover:bg-white/15 border border-white/10 text-[#fcd436] cursor-pointer"
              title="Embaralhar disposição da lâmina"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={togglePanoramicSpread}
              className={`p-1.5 rounded-md border cursor-pointer ${
                isPano
                  ? 'bg-[#0ab0c4]/20 border-[#0ab0c4]/50 text-[#5ce1f0]'
                  : 'bg-white/5 border-white/10 text-neutral-300 hover:text-white'
              }`}
              title="Alternar lâmina panorâmica"
            >
              {isPano ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={addNewSpread}
              className="p-1.5 rounded-md bg-white/5 hover:bg-white/15 border border-white/10 text-neutral-200 cursor-pointer"
              title="Adicionar nova lâmina"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={removeCurrentSpread}
              disabled={totalSpreads <= 1}
              className="p-1.5 rounded-md bg-white/5 hover:bg-red-500/20 hover:text-red-400 disabled:opacity-25 border border-white/10 text-neutral-300 cursor-pointer"
              title="Remover lâmina atual"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Right: Auto DP + Cover + Export + Settings + Finish */}
        <div className="flex items-center gap-1.5 flex-wrap justify-end">
          <button
            type="button"
            onClick={() => setShowCoverGenerator(true)}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-white/8 hover:bg-white/15 border border-white/15 text-white text-[10px] font-semibold whitespace-nowrap cursor-pointer"
          >
            <Wand2 className="w-3 h-3 text-[#D4AF37]" /> Capa
          </button>

          <button
            type="button"
            onClick={() => setShowAutoBuildModal(true)}
            className="hidden sm:flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#fcd436]/20 hover:bg-[#fcd436]/30 border border-[#fcd436]/40 text-[#fcd436] text-[10px] font-bold whitespace-nowrap cursor-pointer"
          >
            <Sparkles className="w-3 h-3" /> Auto DP
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setShowExportMenu((v) => !v)}
              disabled={isExporting}
              className="hidden md:flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-white/8 hover:bg-white/15 border border-white/15 text-neutral-200 text-[10px] font-semibold disabled:opacity-50 whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3 h-3" /> {isExporting ? 'Gerando...' : 'Exportar'}
            </button>
            {showExportMenu && (
              <div
                className="absolute right-0 top-full mt-1.5 w-60 rounded-xl bg-[#18181b] border border-white/15 shadow-2xl p-1.5 z-50"
                onMouseLeave={() => setShowExportMenu(false)}
              >
                <button
                  type="button"
                  onClick={() => handleExportPdf(true)}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-white/10 text-xs flex flex-col cursor-pointer"
                >
                  <span className="font-semibold text-white">PDF Gráfica (Alta + Sangria)</span>
                  <span className="text-[10px] text-neutral-400">
                    Com marcas de corte ({appearance.bleedMm ?? 3} mm)
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => handleExportPdf(false)}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-white/10 text-xs flex flex-col cursor-pointer"
                >
                  <span className="font-semibold text-white">PDF Rápido (Visualização)</span>
                  <span className="text-[10px] text-neutral-400">Ideal para aprovar por WhatsApp</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportZipPackage}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-white/10 text-xs flex items-center gap-2 cursor-pointer border-t border-white/10 mt-1 pt-2"
                >
                  <FileArchive className="w-4 h-4 text-[#D4AF37] shrink-0" />
                  <div className="min-w-0">
                    <div className="font-semibold text-white truncate">Pacote ZIP Lâminas + JSON</div>
                    <div className="text-[10px] text-neutral-400">Pronto para gráfica / diagramação</div>
                  </div>
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowSettingsModal(true)}
            className="p-1.5 rounded-md bg-white/5 hover:bg-white/15 border border-white/10 text-neutral-200 cursor-pointer"
            title="Ajustes do álbum"
          >
            <Settings className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handleFinishAlbum}
            className="flex items-center gap-1 px-3 py-1.5 rounded-md bg-[#D05634] hover:bg-[#b84829] text-white text-[10px] font-bold shadow whitespace-nowrap cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" /> {isClientMode ? 'Finalizar e Pagar' : 'Finalizar'}
          </button>
        </div>
      </div>

      {/* Main Workspace: Left Inspector + Central Spread Canvas */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Left Collapsible Inspector Sidebar */}
        {inspectorOpen && (
          <aside className="hidden md:flex flex-col w-[264px] shrink-0 bg-[#1c1c1e] border-r border-black/60 min-h-0">
            {/* Inspector Tabs */}
            <div className="grid grid-cols-4 border-b border-white/10 shrink-0">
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
                    className={`relative py-2.5 flex flex-col items-center gap-1 text-[10px] font-medium transition-colors cursor-pointer ${
                      active
                        ? 'text-white bg-white/8 border-b-2 border-[#D4AF37]'
                        : 'text-neutral-400 hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{t.label}</span>
                    {badgeCount > 0 && (
                      <span
                        className={`absolute top-1.5 right-2 text-[8px] font-bold px-1 rounded-full tabular-nums ${
                          preflightErrorCount > 0
                            ? 'bg-red-500 text-white'
                            : 'bg-amber-400 text-black'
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
            <div className="flex-1 overflow-y-auto p-3.5 space-y-4 custom-scrollbar text-xs">
              {inspectorTab === 'layouts' && (
                <>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-neutral-200">
                        Página {selectedPageIndex + 1} · {selectedPgImgs.length} foto(s)
                      </span>
                      <button
                        type="button"
                        onClick={togglePanoramicSpread}
                        className="text-[10px] text-[#5ce1f0] hover:underline cursor-pointer"
                      >
                        {isPano ? 'Separar páginas' : 'Tornar panorâmica'}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={optimizeCurrentPageDp}
                      disabled={selectedPgImgs.length === 0 && !isPano}
                      className="w-full py-2 px-3 rounded-lg bg-[#D4AF37] hover:bg-[#e1bf54] disabled:opacity-35 text-black font-semibold text-[11px] flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" /> Otimizar DP (sem cortes)
                    </button>
                    {selectedPgImgs.length > 1 && (
                      <button
                        type="button"
                        onClick={smartAutoFillCurrentPage}
                        className="w-full py-1.5 px-3 rounded-lg bg-white/8 hover:bg-white/15 border border-white/10 text-neutral-200 font-medium text-[11px] flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <RefreshCcw className="w-3 h-3" /> Encaixar menor corte
                      </button>
                    )}
                  </div>

                  {selectedPresets.length > 0 ? (
                    <div>
                      <div className="text-[10px] font-medium text-neutral-400 mb-2">
                        Modelos para {selectedPgImgs.length} foto(s)
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {selectedPresets.map((preset, idx) => {
                          const isActive =
                            !customCells[selectedPageIndex] &&
                            (pageLayouts[selectedPageIndex] || 0) === idx;
                          return (
                            <button
                              key={preset.id}
                              type="button"
                              onClick={() => applyPresetToSelectedPage(idx)}
                              className={`p-1.5 rounded-lg border text-left transition-all cursor-pointer ${
                                isActive
                                  ? 'border-[#D4AF37] bg-[#D4AF37]/10'
                                  : 'border-white/10 bg-black/25 hover:border-white/30'
                              }`}
                            >
                              <div className="aspect-[3/2] mb-1">
                                <MiniCellsThumb cells={preset.cells} active={isActive} />
                              </div>
                              <div className="text-[9px] text-neutral-300 truncate">{preset.label}</div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <p className="text-[11px] text-neutral-400 leading-relaxed">
                      Adicione fotos clicando na galeria inferior para escolher layouts prontos ou otimizar automaticamente.
                    </p>
                  )}

                  {/* Selected Slot Controls */}
                  {selectedSlot && activeSlotTransform && activeSlotUrl && (
                    <div className="pt-3 border-t border-white/10 space-y-2.5">
                      <div className="text-[11px] font-semibold text-[#5ce1f0]">
                        Foto Selecionada
                      </div>
                      <div>
                        <div className="flex justify-between text-[10px] text-neutral-400 mb-1">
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
                            updateSlotTransform(selectedSlot.pageIndex, selectedSlot.imgIndex, {
                              frameScale: Number(e.target.value) / 100,
                            })
                          }
                          className="w-full accent-[#0ab0c4]"
                        />
                      </div>
                      <div>
                        <div className="flex justify-between text-[10px] text-neutral-400 mb-1">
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
                            updateSlotTransform(selectedSlot.pageIndex, selectedSlot.imgIndex, {
                              zoom: Number(e.target.value) / 100,
                            })
                          }
                          className="w-full accent-[#D4AF37]"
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
                          className="flex-1 py-1.5 rounded bg-white/8 hover:bg-white/15 text-[10px] font-medium cursor-pointer"
                        >
                          {activeSlotTransform.fit === 'contain' ? 'Preencher' : 'Inteira'}
                        </button>
                        <button
                          type="button"
                          onClick={() => cyclePhotoWeight(activeSlotUrl)}
                          className="px-2.5 py-1.5 rounded bg-white/8 hover:bg-white/15 text-[10px] font-semibold text-[#D4AF37] cursor-pointer"
                        >
                          ★ {photoWeights[activeSlotUrl] || 1}
                        </button>
                      </div>
                      <p className="text-[10px] text-neutral-500 leading-snug">
                        Dica: arraste o canto azul para diminuir com o mouse, rode o scroll para zoom ou Shift+arraste para reposicionar.
                      </p>
                    </div>
                  )}

                  {/* Quick spread actions for smaller screens */}
                  <div className="pt-3 border-t border-white/10 grid grid-cols-2 gap-1.5 xl:hidden">
                    <button
                      type="button"
                      onClick={addNewSpread}
                      className="py-1.5 rounded bg-white/8 hover:bg-white/15 text-[10px] font-medium cursor-pointer"
                    >
                      + Lâmina
                    </button>
                    <button
                      type="button"
                      onClick={shuffleCurrentSpread}
                      className="py-1.5 rounded bg-white/8 hover:bg-white/15 text-[10px] font-medium cursor-pointer"
                    >
                      Embaralhar
                    </button>
                  </div>
                </>
              )}

              {inspectorTab === 'style' && (
                <div className="space-y-4">
                  <div>
                    <div className="text-[10px] font-medium text-neutral-400 mb-2">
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
                            className={`w-full flex items-center gap-2.5 p-2 rounded-lg border text-left transition-colors cursor-pointer ${
                              active
                                ? 'border-[#D4AF37] bg-[#D4AF37]/10'
                                : 'border-white/10 bg-black/20 hover:border-white/25'
                            }`}
                          >
                            <div
                              className="w-7 h-7 rounded border border-white/20 shrink-0"
                              style={{ backgroundColor: preset.bgColor }}
                            />
                            <div className="min-w-0">
                              <div className="text-[11px] font-semibold text-white truncate">
                                {preset.name}
                              </div>
                              <div className="text-[9px] text-neutral-400 truncate">
                                {preset.subtitle}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-white/10 space-y-3">
                    <div>
                      <span className="block text-[10px] text-neutral-400 mb-1.5">Fundo</span>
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
                            className={`w-6 h-6 rounded border-2 cursor-pointer ${
                              appearance.bgColor.toLowerCase() === hex.toLowerCase()
                                ? 'border-[#D4AF37]'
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
                          className="w-6 h-6 rounded border border-white/20 bg-transparent cursor-pointer"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <span className="block text-[10px] text-neutral-400 mb-1">Espaço</span>
                        <select
                          value={appearance.gapSize}
                          onChange={(e) => {
                            const next = { ...appearance, gapSize: e.target.value as GapStyle };
                            setAppearance(next);
                            persist({ albumAppearance: next });
                          }}
                          className="w-full px-2 py-1.5 rounded bg-black/35 border border-white/15 text-[11px] text-white"
                        >
                          <option value="Sem espaço">Sem espaço</option>
                          <option value="Fina">Fina</option>
                          <option value="Média">Média</option>
                          <option value="Larga">Larga</option>
                        </select>
                      </div>
                      <div>
                        <span className="block text-[10px] text-neutral-400 mb-1">Borda</span>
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
                          className="w-full px-2 py-1.5 rounded bg-black/35 border border-white/15 text-[11px] text-white"
                        >
                          <option value="Nenhuma">Nenhuma</option>
                          <option value="Fina">Fina</option>
                          <option value="Média">Média</option>
                          <option value="Grossa">Grossa</option>
                        </select>
                      </div>
                    </div>

                    <div className="space-y-2 pt-2 border-t border-white/10 text-[11px]">
                      <label className="flex items-center justify-between cursor-pointer">
                        <span className="text-neutral-300">Margem de segurança</span>
                        <input
                          type="checkbox"
                          checked={showGuides}
                          onChange={(e) => setShowGuides(e.target.checked)}
                          className="accent-[#0ab0c4]"
                        />
                      </label>
                      <label className="flex items-center justify-between cursor-pointer">
                        <span className="text-neutral-300">Sangria gráfica (3 mm)</span>
                        <input
                          type="checkbox"
                          checked={Boolean(appearance.showBleed)}
                          onChange={(e) => {
                            const next = { ...appearance, showBleed: e.target.checked };
                            setAppearance(next);
                            persist({ albumAppearance: next });
                          }}
                          className="accent-rose-500"
                        />
                      </label>
                      <label className="flex items-center justify-between cursor-pointer">
                        <span className="text-neutral-300">Numeração nas páginas</span>
                        <input
                          type="checkbox"
                          checked={appearance.showPageNumbers !== false}
                          onChange={(e) => {
                            const next = { ...appearance, showPageNumbers: e.target.checked };
                            setAppearance(next);
                            persist({ albumAppearance: next });
                          }}
                          className="accent-[#D4AF37]"
                        />
                      </label>
                    </div>
                  </div>
                </div>
              )}

              {inspectorTab === 'caption' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-neutral-200">
                      Legenda · Página {selectedPageIndex + 1}
                    </span>
                    {(currentCaption.text || currentCaption.subtitle) && (
                      <button
                        type="button"
                        onClick={() => clearPageCaption(selectedPageIndex)}
                        className="text-[10px] text-red-400 hover:underline cursor-pointer"
                      >
                        Limpar
                      </button>
                    )}
                  </div>
                  <div>
                    <span className="block text-[10px] text-neutral-400 mb-1">Título ou Frase</span>
                    <input
                      type="text"
                      value={currentCaption.text}
                      onChange={(e) =>
                        updatePageCaption(selectedPageIndex, { text: e.target.value })
                      }
                      placeholder="Ex: Nosso Grande Dia"
                      className="w-full px-2.5 py-2 rounded-lg bg-black/35 border border-white/15 text-xs text-white focus:outline-none focus:border-[#D4AF37]"
                    />
                  </div>
                  <div>
                    <span className="block text-[10px] text-neutral-400 mb-1">Subtítulo / Data</span>
                    <input
                      type="text"
                      value={currentCaption.subtitle || ''}
                      onChange={(e) =>
                        updatePageCaption(selectedPageIndex, { subtitle: e.target.value })
                      }
                      placeholder="Ex: São Paulo · 2026"
                      className="w-full px-2.5 py-2 rounded-lg bg-black/35 border border-white/15 text-xs text-white focus:outline-none focus:border-[#D4AF37]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="block text-[10px] text-neutral-400 mb-1">Posição</span>
                      <select
                        value={currentCaption.position || 'bottom'}
                        onChange={(e) =>
                          updatePageCaption(selectedPageIndex, {
                            position: e.target.value as 'top' | 'bottom',
                          })
                        }
                        className="w-full px-2 py-1.5 rounded bg-black/35 border border-white/15 text-[11px]"
                      >
                        <option value="bottom">Base</option>
                        <option value="top">Topo</option>
                      </select>
                    </div>
                    <div>
                      <span className="block text-[10px] text-neutral-400 mb-1">Fonte</span>
                      <select
                        value={currentCaption.fontFamily || 'serif'}
                        onChange={(e) =>
                          updatePageCaption(selectedPageIndex, {
                            fontFamily: e.target.value as 'serif' | 'sans',
                          })
                        }
                        className="w-full px-2 py-1.5 rounded bg-black/35 border border-white/15 text-[11px]"
                      >
                        <option value="serif">Serifada</option>
                        <option value="sans">Moderna</option>
                      </select>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1 bg-black/35 rounded p-0.5 border border-white/10">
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
                              active ? 'bg-white text-black' : 'text-neutral-400 hover:text-white'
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
                      className="px-2 py-1.5 rounded bg-black/35 border border-white/15 text-[11px]"
                    >
                      <option value="sm">Pequeno</option>
                      <option value="md">Médio</option>
                      <option value="lg">Grande</option>
                    </select>
                  </div>
                </div>
              )}

              {inspectorTab === 'preflight' && (
                <div className="space-y-2.5">
                  <div className="text-[11px] font-semibold text-neutral-200 flex items-center justify-between">
                    <span>Verificação para Impressão</span>
                    <span className="tabular-nums text-[10px] text-neutral-400">
                      {preflightIssues.length === 0 ? 'OK' : `${preflightIssues.length} alerta(s)`}
                    </span>
                  </div>
                  {preflightIssues.length === 0 ? (
                    <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 text-[11px] leading-relaxed">
                      Todas as lâminas estão com boa resolução e enquadramento adequado para gráfica.
                    </div>
                  ) : (
                    preflightIssues.map((issue) => (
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
                        className={`w-full text-left p-2.5 rounded-lg border transition-colors cursor-pointer ${
                          issue.severity === 'error'
                            ? 'bg-red-500/10 border-red-500/30 hover:bg-red-500/15'
                            : 'bg-amber-500/10 border-amber-500/25 hover:bg-amber-500/15'
                        }`}
                      >
                        <div className="font-semibold text-[11px] text-white mb-0.5">
                          {issue.message}
                        </div>
                        <div className="text-[10px] text-neutral-300 leading-snug">
                          {issue.detail}
                        </div>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          </aside>
        )}

        {/* Main Canvas Stage */}
        <div
          className="flex-1 flex flex-col items-center justify-center p-4 md:p-6 overflow-auto relative bg-[radial-gradient(circle_at_50%_40%,#3a3a3d_0%,#242426_78%)]"
          onClick={() => setSelectedSlot(null)}
        >
          <div
            className="relative w-full mx-auto shadow-[0_38px_90px_rgba(0,0,0,0.62)] transition-all duration-300"
            style={{
              aspectRatio: String(spreadAspect),
              maxWidth: albumSize.startsWith('40') || albumSize === '30x30' ? '1000px' : '860px',
              maxHeight: 'calc(100vh - 280px)',
            }}
          >
            <div
              className="absolute -inset-2.5 md:-inset-3.5 rounded-md shadow-inner pointer-events-none"
              style={{ backgroundColor: coverConfig.coverColor || '#1a1a1a' }}
            />
            <div className="absolute -inset-1 bg-[#141414] rounded-[3px] pointer-events-none" />

            <div className="relative w-full h-full flex overflow-hidden rounded-[2px] bg-white z-10">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={`${currentPage}-${isPano ? 'p' : 'n'}`}
                  initial={{ opacity: 0.25 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0.25 }}
                  transition={{ duration: 0.16 }}
                  className="flex flex-1 w-full h-full"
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
                      style={{ backgroundColor: appearance.bgColor }}
                      className="flex-1 relative overflow-hidden"
                    >
                      <div className="absolute inset-[4.8%]">
                        {(() => {
                          const leftImgs = bookPages[leftPgIdx] || [];
                          const rightImgs = bookPages[rightPgIdx] || [];
                          const allPano = [...leftImgs, ...rightImgs];
                          if (allPano.length === 0) {
                            return (
                              <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-neutral-400/70">
                                <ImageIcon className="w-12 h-12 opacity-30" />
                                <p className="text-[10px] uppercase font-bold tracking-[0.22em]">
                                  Lâmina Panorâmica · Arraste ou clique em uma foto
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
                            return renderSlot(src, srcPg, srcIdx, cell, true);
                          });
                        })()}
                      </div>
                      {renderPageCaptionOverlay(leftPgIdx)}
                      {showGuides && (
                        <div className="absolute inset-[4.8%] pointer-events-none z-30 border border-dashed border-[#0ab0c4]/55" />
                      )}
                      <div className="absolute left-1/2 top-0 bottom-0 w-px bg-black/25 pointer-events-none z-20" />
                    </div>
                  ) : (
                    <>
                      {renderPage(leftPgIdx)}
                      <div className="w-2 md:w-2.5 bg-neutral-300 relative shrink-0 z-20">
                        <div className="absolute inset-0 bg-gradient-to-r from-black/25 via-black/10 to-black/25" />
                      </div>
                      {renderPage(rightPgIdx)}
                    </>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          {/* Spread Quick Strip */}
          <div className="mt-5 flex items-center gap-1.5 max-w-full overflow-x-auto px-2 pb-1 custom-scrollbar">
            {Array.from({ length: totalSpreads }).map((_, sIdx) => {
              const active = sIdx === currentPage;
              const count =
                (bookPages[sIdx * 2]?.length || 0) + (bookPages[sIdx * 2 + 1]?.length || 0);
              const hasIssue = preflightIssues.some((i) => i.spreadIndex === sIdx);
              return (
                <button
                  key={sIdx}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setCurrentPage(sIdx);
                    setSelectedPageIndex(sIdx * 2);
                    setSelectedSlot(null);
                  }}
                  className={`px-2.5 py-1 rounded text-[10px] font-semibold tabular-nums transition-all shrink-0 cursor-pointer border ${
                    active
                      ? 'bg-white text-black border-white shadow'
                      : 'bg-white/5 text-neutral-300 border-white/10 hover:bg-white/15'
                  }`}
                >
                  L{sIdx + 1}{' '}
                  <span className={active ? 'text-neutral-500' : 'text-neutral-500'}>
                    ({count})
                  </span>
                  {hasIssue && <span className="ml-1 text-amber-400">!</span>}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Photos Dock */}
      <div className="bg-[#1c1c1e] border-t border-black/60 flex flex-col shrink-0 z-40">
        <div className="px-4 py-1.5 border-b border-white/8 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-neutral-200 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-[#D4AF37]" /> Fotos do Projeto
            </span>
            <div className="flex items-center gap-0.5 bg-black/30 rounded p-0.5 border border-white/8">
              <button
                type="button"
                onClick={() => setDockFilter('all')}
                className={`px-2 py-0.5 rounded text-[9px] font-semibold cursor-pointer ${
                  dockFilter === 'all' ? 'bg-white text-black' : 'text-neutral-400'
                }`}
              >
                Todas ({images.length})
              </button>
              <button
                type="button"
                onClick={() => setDockFilter('unused')}
                className={`px-2 py-0.5 rounded text-[9px] font-semibold cursor-pointer ${
                  dockFilter === 'unused' ? 'bg-white text-black' : 'text-neutral-400'
                }`}
              >
                Restantes ({Math.max(0, images.length - usedUniqueCount)})
              </button>
              <button
                type="button"
                onClick={() => setDockFilter('featured')}
                className={`px-2 py-0.5 rounded text-[9px] font-semibold cursor-pointer ${
                  dockFilter === 'featured' ? 'bg-white text-black' : 'text-neutral-400'
                }`}
              >
                ★ Destaques
              </button>
            </div>
            <div className="hidden sm:flex items-center gap-1.5 ml-1">
              <ZoomOut className="w-3 h-3 text-neutral-400" />
              <input
                type="range"
                min={52}
                max={136}
                value={dockImageSize}
                onChange={(e) => setDockImageSize(Number(e.target.value))}
                className="w-20 accent-[#D4AF37]"
              />
              <ZoomIn className="w-3 h-3 text-neutral-400" />
            </div>
          </div>
          <span className="text-[10px] text-neutral-400 tabular-nums">
            {usedUniqueCount} usadas · F: Inteira · R: Layout · S: ★ Peso · Delete: Remover
          </span>
        </div>

        <div className="overflow-x-auto overflow-y-hidden px-4 py-2 custom-scrollbar">
          <div className="flex gap-2 w-max">
            {uniqueDockImages.map((img, i) => {
              const count = usageCounts.get(img) || 0;
              const weight = photoWeights[img] || 1;
              const meta = photoMetaMap[img];
              const orientTag =
                meta?.orientation === 'portrait' ? 'V' : meta?.orientation === 'square' ? 'Q' : 'H';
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
                  className={`group relative rounded overflow-hidden bg-neutral-900 border-2 shrink-0 transition-all cursor-pointer ${
                    count > 0
                      ? 'border-emerald-500/70 opacity-65 hover:opacity-100'
                      : 'border-transparent hover:border-[#D4AF37]'
                  }`}
                >
                  <PhotobookThumb
                    src={img}
                    collection={collection}
                    preferredWidth={400}
                    className="w-full h-full object-cover pointer-events-none"
                    alt=""
                  />
                  {/* Subtle orientation code */}
                  <span className="absolute bottom-1 left-1 px-1 py-0.2 rounded bg-black/65 text-white/80 text-[8px] font-bold">
                    {orientTag}
                  </span>
                  {/* Clickable star weight toggle */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      cyclePhotoWeight(img);
                    }}
                    className={`absolute top-1 left-1 px-1 py-0.5 rounded text-[8px] font-bold flex items-center gap-0.5 transition-opacity cursor-pointer ${
                      weight >= 2
                        ? 'bg-black/80 text-[#D4AF37] opacity-100'
                        : 'bg-black/65 text-white/70 opacity-0 group-hover:opacity-100'
                    }`}
                    title="Peso no Auto-Layout (1 Normal, 2 Destaque, 3 Hero)"
                  >
                    <Star className={`w-2.5 h-2.5 ${weight >= 2 ? 'fill-[#D4AF37]' : ''}`} />
                    {weight}
                  </button>
                  {count > 0 && (
                    <span className="absolute top-1 right-1 px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[9px] font-bold leading-none shadow tabular-nums">
                      {count}×
                    </span>
                  )}
                </div>
              );
            })}
            {uniqueDockImages.length === 0 && (
              <div className="text-xs text-neutral-500 py-4 px-2">
                Nenhuma foto corresponde ao filtro selecionado.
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

              <div className="space-y-2.5 text-sm bg-gray-50 border border-gray-200 rounded-xl p-4">
                <label className="flex items-start gap-2 cursor-pointer">
                  <input
                    type="radio"
                    checked={autoBuildMode === 'dp'}
                    onChange={() => setAutoBuildMode('dp')}
                    className="accent-[#0ab0c4] mt-1"
                  />
                  <div>
                    <div className="font-semibold">Programação Dinâmica (Sem cortes · ★ Pesos)</div>
                    <div className="text-xs text-gray-500">
                      Preserva proporção original e dá destaque maior às fotos marcadas com estrelas.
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
