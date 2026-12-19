import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  FolderPlus,
  Image as ImageIcon,
  Layers,
  Loader2,
  MoveVertical,
  Pencil,
  Plus,
  SlidersHorizontal,
  Tag,
  Trash2,
  Upload,
  X
} from 'lucide-react';
import { normalizePhotoKey } from '../lib/faceRecognition';
import { getClientPreviewCandidateUrls } from '../lib/clientPreviewPreloader';
import {
  CoverBottomFadeMode,
  buildCoverBottomFadeGradient,
  resolveCoverBottomFadeColor,
} from '../lib/coverFade';
import { CoverBottomFadeControls } from './CoverBottomFadeControls';
import { EditorMediaThumb } from './EditorThumbTile';

export type GalleryCategoryBannerHeight = 'compact' | 'medium' | 'tall';
export type GalleryCategoryBannerFontStyle = 'editorial' | 'modern';

export interface GalleryCategory {
  id: string;
  name: string;
  photoKeys: string[];
  bannerImage?: string;
  bannerPositionY?: number;
  bannerOverlayOpacity?: number;
  bannerGrayscale?: boolean;
  bannerHeight?: GalleryCategoryBannerHeight;
  bannerShowTitle?: boolean;
  bannerFontStyle?: GalleryCategoryBannerFontStyle;
  bannerGrainEnabled?: boolean;
  bannerGrainIntensity?: number;
  bannerBottomFadeMode?: CoverBottomFadeMode;
  bannerBottomFadeColor?: string;
  bannerBottomFadeHeight?: number;
}

const CATEGORY_FILM_GRAIN_URI =
  "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='1'/%3E%3C/svg%3E\")";

export type GalleryCategoryDisplayMode = 'sections' | 'filter';

export function getCategoryPhotoKey(url: string): string {
  return normalizePhotoKey(url) || String(url || '').trim();
}

export function getCategoriesForPhoto(
  url: string,
  categories: GalleryCategory[]
): GalleryCategory[] {
  const key = getCategoryPhotoKey(url);
  if (!key || !Array.isArray(categories) || categories.length === 0) return [];
  return categories.filter((c) =>
    Array.isArray(c.photoKeys) &&
    c.photoKeys.some((k) => k === url || k === key || getCategoryPhotoKey(k) === key)
  );
}

export function getMediaForCategory(
  media: string[],
  category: GalleryCategory
): string[] {
  if (!Array.isArray(media) || !category || !Array.isArray(category.photoKeys)) return [];
  const keySet = new Set<string>();
  for (const k of category.photoKeys) {
    if (!k) continue;
    keySet.add(k);
    const norm = getCategoryPhotoKey(k);
    if (norm) keySet.add(norm);
  }
  return media.filter((url) => keySet.has(url) || keySet.has(getCategoryPhotoKey(url)));
}

export function getUncategorizedMedia(
  media: string[],
  categories: GalleryCategory[]
): string[] {
  if (!Array.isArray(media)) return [];
  const assigned = new Set<string>();
  for (const cat of categories || []) {
    for (const k of cat.photoKeys || []) {
      if (!k) continue;
      assigned.add(k);
      const norm = getCategoryPhotoKey(k);
      if (norm) assigned.add(norm);
    }
  }
  return media.filter((url) => !assigned.has(url) && !assigned.has(getCategoryPhotoKey(url)));
}

function resolveCategoryBannerHeightClass(height?: GalleryCategoryBannerHeight): string {
  if (height === 'compact') return 'h-[96px] sm:h-[124px] md:h-[140px]';
  if (height === 'tall') return 'h-[168px] sm:h-[220px] md:h-[260px]';
  return 'h-[124px] sm:h-[164px] md:h-[192px]';
}

// ============================================================================
// 0. Public Gallery Category Hero Banner Strip (Editorial Pic-Time Style)
// ============================================================================

export function GalleryCategoryBanner({
  category,
  collection,
  isPriority = false,
  pageBgColor = '#FFFFFF',
  className = 'mb-6 sm:mb-8',
}: {
  category: GalleryCategory;
  collection?: any;
  isPriority?: boolean;
  pageBgColor?: string;
  className?: string;
}) {
  const candidates = useMemo(() => {
    if (!category?.bannerImage) return [] as string[];
    return getClientPreviewCandidateUrls(category.bannerImage, collection, 1600);
  }, [category?.bannerImage, collection]);

  const [fallbackIdx, setFallbackIdx] = useState(0);
  useEffect(() => {
    setFallbackIdx(0);
  }, [category?.bannerImage, collection?.mediaMetadata]);

  if (!category?.bannerImage || candidates.length === 0) return null;

  const activeSrc = candidates[Math.min(fallbackIdx, candidates.length - 1)] || category.bannerImage;

  const posY =
    typeof category.bannerPositionY === 'number'
      ? Math.min(100, Math.max(0, category.bannerPositionY))
      : 50;
  const overlayPct =
    typeof category.bannerOverlayOpacity === 'number'
      ? Math.min(85, Math.max(0, category.bannerOverlayOpacity))
      : 45;
  const showTitle = category.bannerShowTitle !== false;
  const isGrayscale = Boolean(category.bannerGrayscale);
  const grainEnabled = Boolean(category.bannerGrainEnabled);
  const grainIntensity =
    typeof category.bannerGrainIntensity === 'number'
      ? Math.min(100, Math.max(5, category.bannerGrainIntensity))
      : 32;
  const fadeHex = resolveCoverBottomFadeColor({
    mode: category.bannerBottomFadeMode,
    customColor: category.bannerBottomFadeColor,
    pageBgColor,
  });
  const fadeHeightPct =
    typeof category.bannerBottomFadeHeight === 'number'
      ? Math.min(85, Math.max(15, category.bannerBottomFadeHeight))
      : 48;
  const fontStyle: GalleryCategoryBannerFontStyle =
    category.bannerFontStyle === 'modern' ? 'modern' : 'editorial';
  const heightClass = resolveCategoryBannerHeightClass(category.bannerHeight);

  return (
    <div
      className={`relative w-full overflow-hidden select-none ${fadeHex ? 'bg-transparent' : 'bg-zinc-900'} ${heightClass} ${className}`}
    >
      <img
        src={activeSrc}
        alt={category.name}
        loading={isPriority ? 'eager' : 'lazy'}
        fetchPriority={isPriority ? 'high' : 'auto'}
        decoding="async"
        referrerPolicy="no-referrer"
        draggable={false}
        onError={() => {
          if (fallbackIdx < candidates.length - 1) {
            setFallbackIdx((prev) => prev + 1);
          }
        }}
        className="absolute inset-0 w-full h-full object-cover pointer-events-none"
        style={{
          objectPosition: `50% ${posY}%`,
          filter: isGrayscale ? 'grayscale(100%) contrast(1.06)' : undefined,
        }}
      />

      {overlayPct > 0 && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: `linear-gradient(180deg, rgba(0,0,0,${(overlayPct * 0.85 / 100).toFixed(3)}) 0%, rgba(0,0,0,${(overlayPct / 100).toFixed(3)}) 50%, rgba(0,0,0,${(Math.min(92, overlayPct * 1.1) / 100).toFixed(3)}) 100%)`,
          }}
        />
      )}

      {grainEnabled && (
        <div
          className="absolute inset-0 pointer-events-none mix-blend-overlay"
          style={{
            backgroundImage: CATEGORY_FILM_GRAIN_URI,
            opacity: Math.min(0.45, Math.max(0.04, (grainIntensity / 100) * 0.42)),
          }}
        />
      )}

      {fadeHex && (
        <div
          aria-hidden="true"
          className="absolute inset-x-0 -bottom-[1px] pointer-events-none z-[5]"
          style={{
            height: `${fadeHeightPct}%`,
            background: buildCoverBottomFadeGradient(fadeHex),
          }}
        />
      )}

      {showTitle && (
        <div className="relative z-10 w-full h-full flex items-center justify-center px-5 sm:px-10 text-center">
          <h3
            className={`text-white uppercase leading-snug drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)] ${
              fontStyle === 'editorial'
                ? 'text-sm sm:text-xl md:text-2xl font-normal tracking-[0.42em] sm:tracking-[0.58em] pl-[0.42em] sm:pl-[0.58em]'
                : 'text-xs sm:text-base md:text-lg font-semibold tracking-[0.26em] sm:tracking-[0.36em] pl-[0.26em] sm:pl-[0.36em]'
            }`}
            style={{
              fontFamily:
                fontStyle === 'editorial'
                  ? "'Cormorant Garamond', 'Playfair Display', Georgia, 'Times New Roman', serif"
                  : "'Montserrat', 'Inter', system-ui, sans-serif",
            }}
          >
            {category.name}
          </h3>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 1. Public Gallery Editorial Category Navigation Bar (Pic-Time Style)
// ============================================================================

export function GalleryCategoryBar({
  categories,
  activeCategoryId,
  displayMode,
  isDarkTheme,
  standalone = false,
  onSelectCategory
}: {
  categories: { id: string; name: string; count: number }[];
  activeCategoryId: string | null; // null = 'all' in filter mode
  displayMode: GalleryCategoryDisplayMode;
  isDarkTheme?: boolean;
  standalone?: boolean;
  onSelectCategory: (categoryId: string | null) => void;
}) {
  if (!categories || categories.length === 0) return null;

  return (
    <nav
      aria-label="Categorias da galeria"
      className={`flex items-center gap-5 sm:gap-6 overflow-x-auto no-scrollbar py-1 ${
        standalone ? 'mb-6 sm:mb-8' : ''
      }`}
    >
      {displayMode === 'filter' && (
        <button
          type="button"
          onClick={() => onSelectCategory(null)}
          className={`relative pb-1.5 text-[13px] tracking-tight whitespace-nowrap transition-colors cursor-pointer shrink-0 border-b-[1.5px] ${
            activeCategoryId === null
              ? isDarkTheme
                ? 'text-white border-white font-medium'
                : 'text-zinc-900 border-zinc-900 font-medium'
              : isDarkTheme
                ? 'text-white/55 border-transparent hover:text-white/90 font-normal'
                : 'text-zinc-500 border-transparent hover:text-zinc-900 font-normal'
          }`}
        >
          Todas
        </button>
      )}

      {categories.map((cat) => {
        const isActive = activeCategoryId === cat.id;
        return (
          <button
            key={cat.id}
            type="button"
            onClick={() => onSelectCategory(cat.id)}
            className={`relative pb-1.5 text-[13px] tracking-tight whitespace-nowrap transition-colors cursor-pointer shrink-0 border-b-[1.5px] ${
              isActive
                ? isDarkTheme
                  ? 'text-white border-white font-medium'
                  : 'text-zinc-900 border-zinc-900 font-medium'
                : isDarkTheme
                  ? 'text-white/55 border-transparent hover:text-white/90 font-normal'
                  : 'text-zinc-500 border-transparent hover:text-zinc-900 font-normal'
            }`}
          >
            {cat.name}
          </button>
        );
      })}
    </nav>
  );
}

// ============================================================================
// 2. Photographer Editor Category Ribbon (Inside "Mídia" Tab)
// ============================================================================

export function EditorCategoryRibbon({
  categories,
  displayMode,
  activeFilter,
  totalMediaCount,
  uncategorizedCount,
  categoryCounts,
  selectedCount = 0,
  onSelectFilter,
  onCreateCategory,
  onRenameCategory,
  onDeleteCategory,
  onMoveCategory,
  onChangeDisplayMode,
  onEditCategoryBanner
}: {
  categories: GalleryCategory[];
  displayMode: GalleryCategoryDisplayMode;
  activeFilter: string; // '__all__' | '__uncategorized__' | categoryId
  totalMediaCount: number;
  uncategorizedCount: number;
  categoryCounts: Record<string, number>;
  selectedCount?: number;
  onSelectFilter: (filterId: string) => void;
  onCreateCategory: (name: string) => void;
  onRenameCategory: (categoryId: string, newName: string) => void;
  onDeleteCategory: (categoryId: string) => void;
  onMoveCategory: (categoryId: string, direction: 'left' | 'right') => void;
  onChangeDisplayMode: (mode: GalleryCategoryDisplayMode) => void;
  onEditCategoryBanner?: (category: GalleryCategory) => void;
}) {
  const [isCreating, setIsCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');
  const createInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isCreating) {
      createInputRef.current?.focus();
    }
  }, [isCreating]);

  const handleCreateSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) {
      setIsCreating(false);
      return;
    }
    onCreateCategory(trimmed);
    setNewName('');
    setIsCreating(false);
  };

  const handleRenameSubmit = (catId: string) => {
    const trimmed = editDraft.trim();
    if (trimmed) {
      onRenameCategory(catId, trimmed);
    }
    setEditingId(null);
  };

  const activeCategoryObj = useMemo(
    () => categories.find((c) => c.id === activeFilter) || null,
    [categories, activeFilter]
  );

  const activeCatIndex = activeCategoryObj
    ? categories.findIndex((c) => c.id === activeCategoryObj.id)
    : -1;

  return (
    <div className="pt-2.5 border-t border-gray-100 dark:border-zinc-800/80 space-y-2 shrink-0">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        {/* Horizontal category chips + New Category button */}
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          <span
            title="Categorias da galeria — dica: segure Shift + clique para selecionar várias fotos de uma vez"
            className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-[#FFF0EB] text-[#D05634] shrink-0 mr-0.5"
          >
            <Tag className="w-3.5 h-3.5" />
          </span>

          <button
            type="button"
            onClick={() => onSelectFilter('__all__')}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 border ${
              activeFilter === '__all__'
                ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-white dark:text-zinc-900 dark:border-white'
                : 'bg-gray-50 text-gray-700 border-gray-200 hover:border-gray-300 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700'
            }`}
          >
            <span>Todas</span>
            <span className="text-[10px] opacity-70 tabular-nums">{totalMediaCount}</span>
          </button>

          {categories.length > 0 && uncategorizedCount > 0 && (
            <button
              type="button"
              onClick={() => onSelectFilter('__uncategorized__')}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5 border ${
                activeFilter === '__uncategorized__'
                  ? 'bg-amber-600 text-white border-amber-600'
                  : 'bg-amber-50/70 text-amber-800 border-amber-200/80 hover:border-amber-300'
              }`}
            >
              <span>Sem categoria</span>
              <span className="text-[10px] opacity-80 tabular-nums">{uncategorizedCount}</span>
            </button>
          )}

          {categories.map((cat) => {
            const isActive = activeFilter === cat.id;
            const count = categoryCounts[cat.id] || 0;
            const isEditing = editingId === cat.id;
            const hasBanner = Boolean(cat.bannerImage);

            if (isEditing) {
              return (
                <div
                  key={cat.id}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border border-[#D05634] bg-[#FFF8F5]"
                >
                  <input
                    type="text"
                    autoFocus
                    value={editDraft}
                    onChange={(e) => setEditDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleRenameSubmit(cat.id);
                      } else if (e.key === 'Escape') {
                        setEditingId(null);
                      }
                    }}
                    className="w-28 text-xs bg-transparent text-gray-900 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleRenameSubmit(cat.id)}
                    className="p-0.5 text-[#D05634] hover:text-[#b84a2b] cursor-pointer"
                    title="Salvar nome"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingId(null)}
                    className="p-0.5 text-gray-400 hover:text-gray-700 cursor-pointer"
                    title="Cancelar"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            }

            return (
              <div
                key={cat.id}
                className={`inline-flex items-center rounded-lg border transition-colors ${
                  isActive
                    ? 'bg-[#D05634] text-white border-[#D05634] shadow-xs'
                    : 'bg-white text-gray-700 border-gray-200 hover:border-[#D05634]/50 dark:bg-zinc-800 dark:text-zinc-200 dark:border-zinc-700'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectFilter(cat.id)}
                  className={`pl-2.5 pr-1.5 py-1 text-xs font-semibold cursor-pointer flex items-center gap-1.5 ${
                    isActive ? 'text-white' : 'hover:text-[#D05634]'
                  }`}
                >
                  {hasBanner && (
                    <span
                      className={`w-4 h-3 rounded-[3px] overflow-hidden border shrink-0 ${
                        isActive ? 'border-white/60' : 'border-gray-300'
                      }`}
                    >
                      <img
                        src={cat.bannerImage}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                        style={{
                          objectPosition: `50% ${cat.bannerPositionY ?? 50}%`,
                          filter: cat.bannerGrayscale ? 'grayscale(100%)' : undefined,
                        }}
                      />
                    </span>
                  )}
                  <span>{cat.name}</span>
                  <span
                    className={`text-[10px] tabular-nums ${
                      isActive ? 'text-white/85' : 'text-gray-400'
                    }`}
                  >
                    {count}
                  </span>
                </button>
                {onEditCategoryBanner && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onEditCategoryBanner(cat);
                    }}
                    title={
                      hasBanner
                        ? `Editar capa da categoria "${cat.name}"`
                        : `Adicionar foto de capa (faixa hero) em "${cat.name}"`
                    }
                    className={`pr-2 pl-1 py-1 cursor-pointer transition-colors border-l ${
                      isActive
                        ? 'border-white/25 text-white/85 hover:text-white'
                        : hasBanner
                          ? 'border-gray-200 text-[#D05634] hover:text-[#b84a2b]'
                          : 'border-gray-100 text-gray-400 hover:text-[#D05634]'
                    }`}
                  >
                    <ImageIcon className="w-3 h-3" />
                  </button>
                )}
              </div>
            );
          })}

          {isCreating ? (
            <form
              onSubmit={handleCreateSubmit}
              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg border border-[#D05634] bg-[#FFF8F5]"
            >
              <input
                ref={createInputRef}
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setIsCreating(false);
                    setNewName('');
                  }
                }}
                placeholder="Ex: Cerimônia"
                className="w-32 text-xs bg-transparent text-gray-900 placeholder:text-gray-400 focus:outline-none"
              />
              <button
                type="submit"
                className="px-2 py-0.5 rounded bg-[#D05634] text-white text-[11px] font-semibold hover:bg-[#b84a2b] cursor-pointer whitespace-nowrap"
              >
                {selectedCount > 0 ? `Criar (+${selectedCount})` : 'Criar'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsCreating(false);
                  setNewName('');
                }}
                className="p-0.5 text-gray-400 hover:text-gray-700 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setIsCreating(true)}
              className="px-2.5 py-1 rounded-lg text-xs font-semibold text-[#D05634] bg-[#FFF0EB] hover:bg-[#ffe3d9] border border-[#D05634]/20 transition-colors cursor-pointer flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>
                {selectedCount > 0 ? `Nova categoria (+${selectedCount})` : 'Nova categoria'}
              </span>
            </button>
          )}
        </div>

        {/* Display mode switch */}
        <div className="inline-flex items-center bg-gray-100 dark:bg-zinc-800 p-0.5 rounded-lg border border-gray-200/70 dark:border-zinc-700 shrink-0">
          <button
            type="button"
            onClick={() => onChangeDisplayMode('sections')}
            title="Exibe todas as categorias em seções na página; clicar rola suavemente até a seção"
            className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer flex items-center gap-1 ${
              displayMode === 'sections'
                ? 'bg-white dark:bg-zinc-900 text-gray-900 dark:text-white shadow-xs'
                : 'text-gray-500 hover:text-gray-800 dark:text-zinc-400'
            }`}
          >
            <Layers className="w-3 h-3" />
            <span>Rolar até seção</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeDisplayMode('filter')}
            title="Ao clicar na categoria, mostra somente as fotos daquela categoria na tela"
            className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer flex items-center gap-1 ${
              displayMode === 'filter'
                ? 'bg-white dark:bg-zinc-900 text-gray-900 dark:text-white shadow-xs'
                : 'text-gray-500 hover:text-gray-800 dark:text-zinc-400'
            }`}
          >
            <SlidersHorizontal className="w-3 h-3" />
            <span>Somente categoria</span>
          </button>
        </div>
      </div>

      {/* Active Category Management Sub-bar (banner / rename / reorder / delete) */}
      {activeCategoryObj && (
        <div className="pt-2 border-t border-gray-100 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-gray-500">
            Visualizando <strong className="text-gray-900 dark:text-white">{activeCategoryObj.name}</strong> ({categoryCounts[activeCategoryObj.id] || 0}{' '}
            {(categoryCounts[activeCategoryObj.id] || 0) === 1 ? 'foto' : 'fotos'})
          </span>

          <div className="flex flex-wrap items-center gap-1.5">
            {onEditCategoryBanner && (
              <button
                type="button"
                onClick={() => onEditCategoryBanner(activeCategoryObj)}
                className={`px-2.5 py-1 rounded-lg border flex items-center gap-1.5 cursor-pointer font-semibold transition-colors ${
                  activeCategoryObj.bannerImage
                    ? 'border-[#D05634]/40 bg-[#FFF0EB] text-[#D05634] hover:bg-[#ffe3d9]'
                    : 'border-gray-200 bg-white text-gray-700 hover:border-[#D05634]/50 hover:text-[#D05634]'
                }`}
              >
                <ImageIcon className="w-3.5 h-3.5" />
                <span>{activeCategoryObj.bannerImage ? 'Editar capa da categoria' : 'Adicionar capa (faixa hero)'}</span>
              </button>
            )}
            {categories.length > 1 && (
              <>
                <button
                  type="button"
                  disabled={activeCatIndex <= 0}
                  onClick={() => onMoveCategory(activeCategoryObj.id, 'left')}
                  className="p-1 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-35 cursor-pointer"
                  title="Mover categoria para esquerda"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={activeCatIndex >= categories.length - 1}
                  onClick={() => onMoveCategory(activeCategoryObj.id, 'right')}
                  className="p-1 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-35 cursor-pointer"
                  title="Mover categoria para direita"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => {
                setEditingId(activeCategoryObj.id);
                setEditDraft(activeCategoryObj.name);
              }}
              className="px-2 py-1 rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-50 flex items-center gap-1 cursor-pointer font-medium"
            >
              <Pencil className="w-3 h-3" />
              <span>Renomear</span>
            </button>
            <button
              type="button"
              onClick={() => onDeleteCategory(activeCategoryObj.id)}
              className="px-2 py-1 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 flex items-center gap-1 cursor-pointer font-medium"
            >
              <Trash2 className="w-3 h-3" />
              <span>Excluir categoria</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 2B. Category Hero Banner Customization Modal (Upload or Pick from Gallery)
// ============================================================================

export function CategoryBannerModal({
  category,
  allMedia,
  mediaMetadata,
  onUploadFile,
  onSave,
  onClose,
}: {
  category: GalleryCategory;
  allMedia: string[];
  mediaMetadata?: any[];
  onUploadFile: (file: File) => Promise<string>;
  onSave: (updates: Partial<GalleryCategory>) => void;
  onClose: () => void;
}) {
  const [bannerImage, setBannerImage] = useState<string>(category.bannerImage || '');
  const [bannerPositionY, setBannerPositionY] = useState<number>(
    typeof category.bannerPositionY === 'number' ? category.bannerPositionY : 50
  );
  const [bannerOverlayOpacity, setBannerOverlayOpacity] = useState<number>(
    typeof category.bannerOverlayOpacity === 'number' ? category.bannerOverlayOpacity : 45
  );
  const [bannerGrayscale, setBannerGrayscale] = useState<boolean>(Boolean(category.bannerGrayscale));
  const [bannerHeight, setBannerHeight] = useState<GalleryCategoryBannerHeight>(
    category.bannerHeight || 'medium'
  );
  const [bannerShowTitle, setBannerShowTitle] = useState<boolean>(
    category.bannerShowTitle !== false
  );
  const [bannerFontStyle, setBannerFontStyle] = useState<GalleryCategoryBannerFontStyle>(
    category.bannerFontStyle === 'modern' ? 'modern' : 'editorial'
  );
  const [bannerGrainEnabled, setBannerGrainEnabled] = useState<boolean>(
    Boolean(category.bannerGrainEnabled)
  );
  const [bannerGrainIntensity, setBannerGrainIntensity] = useState<number>(
    typeof category.bannerGrainIntensity === 'number' ? category.bannerGrainIntensity : 32
  );
  const [bannerBottomFadeMode, setBannerBottomFadeMode] = useState<CoverBottomFadeMode>(
    (category.bannerBottomFadeMode as CoverBottomFadeMode) || 'none'
  );
  const [bannerBottomFadeColor, setBannerBottomFadeColor] = useState<string>(
    category.bannerBottomFadeColor || '#FFFFFF'
  );
  const [bannerBottomFadeHeight, setBannerBottomFadeHeight] = useState<number>(
    typeof category.bannerBottomFadeHeight === 'number' ? category.bannerBottomFadeHeight : 48
  );
  const [photoSourceTab, setPhotoSourceTab] = useState<'category' | 'all'>('category');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const dragStartRef = useRef<{ y: number; startPos: number } | null>(null);

  const isVideoEntry = (url: string) => {
    const clean = String(url || '').toLowerCase();
    if (/\.(mp4|mov|webm|m4v|avi|mkv)(\?|$)/i.test(clean)) return true;
    if (Array.isArray(mediaMetadata)) {
      const m = mediaMetadata.find((item: any) => item?.url === url);
      if (m?.type === 'video' || String(m?.mimeType || '').startsWith('video/')) return true;
    }
    return false;
  };

  const categoryPhotos = useMemo(() => {
    const inCat = getMediaForCategory(allMedia, category).filter((u) => !isVideoEntry(u));
    return inCat;
  }, [allMedia, category, mediaMetadata]);

  const galleryPhotos = useMemo(
    () => (allMedia || []).filter((u) => !isVideoEntry(u)),
    [allMedia, mediaMetadata]
  );

  useEffect(() => {
    if (categoryPhotos.length === 0 && galleryPhotos.length > 0) {
      setPhotoSourceTab('all');
    }
  }, [categoryPhotos.length, galleryPhotos.length]);

  const pickerPhotos = photoSourceTab === 'category' ? categoryPhotos : galleryPhotos;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    setUploading(true);
    try {
      const uploadedUrl = await onUploadFile(file);
      if (uploadedUrl) {
        setBannerImage(uploadedUrl);
      }
    } catch (err: any) {
      setUploadError(err?.message || 'Não foi possível enviar a imagem.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handlePreviewPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!bannerImage) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartRef.current = { y: e.clientY, startPos: bannerPositionY };
  };

  const handlePreviewPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return;
    const deltaY = e.clientY - dragStartRef.current.y;
    const next = Math.min(100, Math.max(0, Math.round(dragStartRef.current.startPos - deltaY * 0.45)));
    setBannerPositionY(next);
  };

  const handlePreviewPointerUp = () => {
    dragStartRef.current = null;
  };

  const previewCategory: GalleryCategory = {
    ...category,
    bannerImage,
    bannerPositionY,
    bannerOverlayOpacity,
    bannerGrayscale,
    bannerHeight,
    bannerShowTitle,
    bannerFontStyle,
    bannerGrainEnabled,
    bannerGrainIntensity,
    bannerBottomFadeMode,
    bannerBottomFadeColor,
    bannerBottomFadeHeight,
  };

  const handleSaveClick = () => {
    onSave({
      bannerImage: bannerImage || undefined,
      bannerPositionY,
      bannerOverlayOpacity,
      bannerGrayscale,
      bannerHeight,
      bannerShowTitle,
      bannerFontStyle,
      bannerGrainEnabled,
      bannerGrainIntensity,
      bannerBottomFadeMode,
      bannerBottomFadeColor,
      bannerBottomFadeHeight,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[1050] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[92vh] bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-zinc-800 flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-100 dark:border-zinc-800 flex items-center justify-between gap-4 shrink-0">
          <div>
            <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-[#D05634]" />
              <span>Capa da Categoria — {category.name}</span>
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Crie uma faixa editorial personalizada que aparece no topo desta categoria na galeria pública.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 dark:hover:bg-zinc-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-6 space-y-6">
          {/* Live Strip Preview */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-gray-700 dark:text-zinc-200">
                Pré-visualização da faixa
              </span>
              {bannerImage && (
                <span className="text-[11px] text-gray-400 flex items-center gap-1">
                  <MoveVertical className="w-3 h-3" />
                  Arraste para cima ou baixo para ajustar o recorte
                </span>
              )}
            </div>

            {bannerImage ? (
              <div
                onPointerDown={handlePreviewPointerDown}
                onPointerMove={handlePreviewPointerMove}
                onPointerUp={handlePreviewPointerUp}
                onPointerCancel={handlePreviewPointerUp}
                className="rounded-xl overflow-hidden border border-gray-200 dark:border-zinc-700 cursor-ns-resize touch-none shadow-xs"
              >
                <GalleryCategoryBanner category={previewCategory} className="mb-0" />
              </div>
            ) : (
              <div className="h-[136px] rounded-xl border-2 border-dashed border-gray-200 dark:border-zinc-700 bg-gray-50/70 dark:bg-zinc-800/40 flex flex-col items-center justify-center text-center px-6">
                <ImageIcon className="w-6 h-6 text-gray-300 mb-2" />
                <p className="text-xs font-medium text-gray-600 dark:text-zinc-300">
                  Nenhuma foto definida para esta categoria
                </p>
                <p className="text-[11px] text-gray-400 mt-0.5">
                  Envie uma imagem customizada ou selecione uma foto da galeria abaixo.
                </p>
              </div>
            )}
          </div>

          {/* Image Source Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="px-3.5 py-2 rounded-xl bg-[#D05634] hover:bg-[#b84a2b] disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors"
              >
                {uploading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Upload className="w-3.5 h-3.5" />
                )}
                <span>{uploading ? 'Enviando foto...' : 'Enviar foto customizada'}</span>
              </button>

              {bannerImage && (
                <button
                  type="button"
                  onClick={() => setBannerImage('')}
                  className="px-3 py-2 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remover capa</span>
                </button>
              )}
            </div>

            {uploadError && (
              <span className="text-xs text-red-600 font-medium">{uploadError}</span>
            )}
          </div>

          {/* Visual Controls (shown when an image is selected) */}
          {bannerImage && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-gray-50 dark:bg-zinc-800/60 border border-gray-200/80 dark:border-zinc-700/80">
              {/* Focal Point Y */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-gray-700 dark:text-zinc-200">
                    Enquadramento vertical
                  </span>
                  <span className="text-[11px] text-gray-500 tabular-nums">{bannerPositionY}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={bannerPositionY}
                  onChange={(e) => setBannerPositionY(Number(e.target.value))}
                  className="w-full accent-[#D05634] cursor-pointer"
                />
              </div>

              {/* Overlay Opacity */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-gray-700 dark:text-zinc-200">
                    Escurecimento (contraste)
                  </span>
                  <span className="text-[11px] text-gray-500 tabular-nums">{bannerOverlayOpacity}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={80}
                  value={bannerOverlayOpacity}
                  onChange={(e) => setBannerOverlayOpacity(Number(e.target.value))}
                  className="w-full accent-[#D05634] cursor-pointer"
                />
              </div>

              {/* Strip Height */}
              <div className="space-y-1.5">
                <span className="block text-xs font-semibold text-gray-700 dark:text-zinc-200">
                  Altura da faixa
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'compact', label: 'Compacta' },
                      { id: 'medium', label: 'Padrão' },
                      { id: 'tall', label: 'Alta' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setBannerHeight(opt.id)}
                      className={`py-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                        bannerHeight === opt.id
                          ? 'bg-[#D05634] text-white border-[#D05634]'
                          : 'bg-white dark:bg-zinc-900 text-gray-600 dark:text-zinc-300 border-gray-200 dark:border-zinc-700 hover:border-gray-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Typography & Style */}
              <div className="space-y-1.5">
                <span className="block text-xs font-semibold text-gray-700 dark:text-zinc-200">
                  Estilo do título
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setBannerFontStyle('editorial')}
                    className={`py-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                      bannerFontStyle === 'editorial'
                        ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-white dark:text-zinc-900'
                        : 'bg-white dark:bg-zinc-900 text-gray-600 dark:text-zinc-300 border-gray-200 dark:border-zinc-700'
                    }`}
                  >
                    Editorial (Serifa)
                  </button>
                  <button
                    type="button"
                    onClick={() => setBannerFontStyle('modern')}
                    className={`py-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                      bannerFontStyle === 'modern'
                        ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-white dark:text-zinc-900'
                        : 'bg-white dark:bg-zinc-900 text-gray-600 dark:text-zinc-300 border-gray-200 dark:border-zinc-700'
                    }`}
                  >
                    Moderno (Limpo)
                  </button>
                </div>
              </div>

              {/* Toggles Row */}
              <div className="sm:col-span-2 flex flex-wrap items-center gap-5 pt-1 border-t border-gray-200/70 dark:border-zinc-700/70">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-gray-700 dark:text-zinc-200 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={bannerGrayscale}
                    onChange={(e) => setBannerGrayscale(e.target.checked)}
                    className="w-4 h-4 accent-[#D05634] rounded cursor-pointer"
                  />
                  <span>Filtro Preto &amp; Branco (P&amp;B)</span>
                </label>

                <label className="inline-flex items-center gap-2 text-xs font-medium text-gray-700 dark:text-zinc-200 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={bannerShowTitle}
                    onChange={(e) => setBannerShowTitle(e.target.checked)}
                    className="w-4 h-4 accent-[#D05634] rounded cursor-pointer"
                  />
                  <span>Exibir nome da categoria sobre a foto</span>
                </label>

                <label className="inline-flex items-center gap-2 text-xs font-medium text-gray-700 dark:text-zinc-200 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={bannerGrainEnabled}
                    onChange={(e) => setBannerGrainEnabled(e.target.checked)}
                    className="w-4 h-4 accent-[#D05634] rounded cursor-pointer"
                  />
                  <span>Grão de filme (35mm)</span>
                </label>
              </div>

              {bannerGrainEnabled && (
                <div className="sm:col-span-2 space-y-1.5 pt-2 border-t border-gray-200/70 dark:border-zinc-700/70">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-gray-700 dark:text-zinc-200">
                      Intensidade do grão
                    </span>
                    <span className="text-[11px] text-gray-500 tabular-nums">{bannerGrainIntensity}%</span>
                  </div>
                  <input
                    type="range"
                    min={5}
                    max={100}
                    step={5}
                    value={bannerGrainIntensity}
                    onChange={(e) => setBannerGrainIntensity(Number(e.target.value))}
                    className="w-full accent-[#D05634] cursor-pointer"
                  />
                </div>
              )}

              <div className="sm:col-span-2 pt-3 border-t border-gray-200/70 dark:border-zinc-700/70">
                <CoverBottomFadeControls
                  mode={bannerBottomFadeMode}
                  customColor={bannerBottomFadeColor}
                  heightPct={bannerBottomFadeHeight}
                  pageBgColor="#FFFFFF"
                  onChangeMode={setBannerBottomFadeMode}
                  onChangeCustomColor={setBannerBottomFadeColor}
                  onChangeHeightPct={setBannerBottomFadeHeight}
                />
              </div>
            </div>
          )}

          {/* Pick from Gallery Photos */}
          {galleryPhotos.length > 0 && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-gray-700 dark:text-zinc-200">
                  Ou escolher uma foto da galeria
                </span>
                <div className="inline-flex items-center bg-gray-100 dark:bg-zinc-800 p-0.5 rounded-lg border border-gray-200/70 dark:border-zinc-700 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setPhotoSourceTab('category')}
                    className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer transition-colors ${
                      photoSourceTab === 'category'
                        ? 'bg-white dark:bg-zinc-900 text-gray-900 dark:text-white shadow-xs'
                        : 'text-gray-500 hover:text-gray-800'
                    }`}
                  >
                    Desta categoria ({categoryPhotos.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setPhotoSourceTab('all')}
                    className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer transition-colors ${
                      photoSourceTab === 'all'
                        ? 'bg-white dark:bg-zinc-900 text-gray-900 dark:text-white shadow-xs'
                        : 'text-gray-500 hover:text-gray-800'
                    }`}
                  >
                    Todas da galeria ({galleryPhotos.length})
                  </button>
                </div>
              </div>

              {pickerPhotos.length === 0 ? (
                <p className="text-xs text-gray-400 py-4 text-center border border-dashed border-gray-200 rounded-xl">
                  Nenhuma foto nesta categoria ainda. Alterne para &quot;Todas da galeria&quot; ou envie uma imagem customizada.
                </p>
              ) : (
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 max-h-56 overflow-y-auto pr-1">
                  {pickerPhotos.map((url, idx) => {
                    const isSelected = bannerImage === url;
                    const driveId = Array.isArray(mediaMetadata)
                      ? mediaMetadata.find((m: any) => m?.url === url)?.driveFileId
                      : undefined;
                    return (
                      <button
                        key={`${url}_${idx}`}
                        type="button"
                        onClick={() => setBannerImage(url)}
                        className={`relative aspect-[4/3] rounded-lg overflow-hidden border-2 transition-all cursor-pointer bg-gray-100 ${
                          isSelected
                            ? 'border-[#D05634] ring-2 ring-[#D05634]/30'
                            : 'border-transparent hover:border-gray-300'
                        }`}
                      >
                        <EditorMediaThumb
                          originalUrl={url}
                          driveFileId={driveId}
                          className="w-full h-full object-cover pointer-events-none"
                        />
                        {isSelected && (
                          <div className="absolute top-1 right-1 w-5 h-5 rounded-full bg-[#D05634] text-white flex items-center justify-center shadow-sm">
                            <Check className="w-3 h-3" strokeWidth={3} />
                          </div>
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
        <div className="px-6 py-3.5 border-t border-gray-100 dark:border-zinc-800 bg-gray-50/70 dark:bg-zinc-900/90 flex items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-gray-200 dark:border-zinc-700 text-xs font-semibold text-gray-600 dark:text-zinc-300 hover:bg-gray-100 dark:hover:bg-zinc-800 cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleSaveClick}
            className="px-5 py-2 rounded-xl bg-[#D05634] hover:bg-[#b84a2b] text-white text-xs font-semibold cursor-pointer shadow-xs transition-colors"
          >
            Salvar capa da categoria
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 3. Bulk Category Assignment Dropdown (Top Toolbar + Floating Bar)
// ============================================================================

export function CategoryAssignMenu({
  categories,
  selectedCount,
  activeCategoryFilter,
  alignUp = false,
  onAssignToCategory,
  onCreateAndAssign,
  onRemoveFromCategory,
  onClearCategoriesFromSelection
}: {
  categories: GalleryCategory[];
  selectedCount: number;
  activeCategoryFilter: string;
  alignUp?: boolean;
  onAssignToCategory: (categoryId: string, replaceExisting: boolean) => void;
  onCreateAndAssign: (name: string) => void;
  onRemoveFromCategory?: (categoryId: string) => void;
  onClearCategoriesFromSelection: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [quickName, setQuickName] = useState('');
  const [replaceMode, setReplaceMode] = useState(true);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  const handleQuickCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickName.trim();
    if (!trimmed) return;
    onCreateAndAssign(trimmed);
    setQuickName('');
    setOpen(false);
  };

  const activeCategoryObj =
    activeCategoryFilter !== '__all__' && activeCategoryFilter !== '__uncategorized__'
      ? categories.find((c) => c.id === activeCategoryFilter) || null
      : null;

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 bg-zinc-900 hover:bg-black text-white px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
      >
        <Tag className="w-3.5 h-3.5" />
        <span>Categoria ({selectedCount})</span>
      </button>

      {open && (
        <div
          className={`absolute ${
            alignUp ? 'bottom-full mb-2.5 left-0' : 'top-full mt-2 left-0'
          } w-72 bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-zinc-700 py-2.5 z-[135] animate-in fade-in duration-150`}
        >
          <div className="px-3.5 pb-2 border-b border-gray-100 dark:border-zinc-800 flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
              Atribuir {selectedCount} {selectedCount === 1 ? 'foto' : 'fotos'}
            </span>
            <label className="inline-flex items-center gap-1.5 text-[10px] text-gray-500 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={replaceMode}
                onChange={(e) => setReplaceMode(e.target.checked)}
                className="accent-[#D05634] rounded cursor-pointer"
              />
              <span>Mover</span>
            </label>
          </div>

          <div className="max-h-52 overflow-y-auto py-1">
            {categories.length === 0 ? (
              <p className="px-3.5 py-2.5 text-xs text-gray-400">
                Nenhuma categoria criada ainda. Crie uma abaixo para atribuir agora mesmo:
              </p>
            ) : (
              categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    onAssignToCategory(cat.id, replaceMode);
                    setOpen(false);
                  }}
                  className="w-full flex items-center justify-between px-3.5 py-2 text-xs font-medium text-gray-800 dark:text-zinc-100 hover:bg-[#FFF0EB] dark:hover:bg-zinc-800 hover:text-[#D05634] transition-colors cursor-pointer text-left"
                >
                  <span className="truncate">{cat.name}</span>
                  <span className="text-[10px] text-gray-400 tabular-nums shrink-0 ml-2">
                    {cat.photoKeys?.length || 0}
                  </span>
                </button>
              ))
            )}
          </div>

          {/* Inline quick create + assign */}
          <form
            onSubmit={handleQuickCreate}
            className="px-3 pt-2 pb-1.5 border-t border-gray-100 dark:border-zinc-800 flex items-center gap-1.5"
          >
            <input
              type="text"
              value={quickName}
              onChange={(e) => setQuickName(e.target.value)}
              placeholder="+ Nova categoria..."
              className="flex-1 min-w-0 px-2.5 py-1.5 text-xs rounded-lg border border-gray-200 dark:border-zinc-700 bg-gray-50 dark:bg-zinc-800 text-gray-900 dark:text-white focus:outline-none focus:border-[#D05634]"
            />
            <button
              type="submit"
              disabled={!quickName.trim()}
              className="px-2.5 py-1.5 rounded-lg bg-[#D05634] hover:bg-[#b84a2b] disabled:opacity-40 text-white text-xs font-semibold cursor-pointer shrink-0 flex items-center gap-1"
            >
              <FolderPlus className="w-3.5 h-3.5" />
            </button>
          </form>

          {/* Remove actions */}
          <div className="px-2 pt-1.5 mt-1 border-t border-gray-100 dark:border-zinc-800 space-y-0.5">
            {activeCategoryObj && onRemoveFromCategory && (
              <button
                type="button"
                onClick={() => {
                  onRemoveFromCategory(activeCategoryObj.id);
                  setOpen(false);
                }}
                className="w-full px-2.5 py-1.5 rounded-lg text-left text-[11px] font-medium text-amber-700 hover:bg-amber-50 transition-colors cursor-pointer"
              >
                Remover de &quot;{activeCategoryObj.name}&quot;
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                onClearCategoriesFromSelection();
                setOpen(false);
              }}
              className="w-full px-2.5 py-1.5 rounded-lg text-left text-[11px] font-medium text-gray-500 hover:bg-gray-50 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              Retirar de todas as categorias
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
