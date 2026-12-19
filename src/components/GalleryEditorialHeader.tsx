import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Download,
  Heart,
  LogOut,
  Menu,
  Music2,
  Play,
  Search,
  Share2,
  ShoppingBag,
  X,
} from 'lucide-react';
import { GalleryFaceIndex } from '../lib/faceRecognition';
import { GalleryCategoryBar, GalleryCategoryDisplayMode } from './GalleryCategories';
import {
  GalleryMusicBarPlayer,
  GalleryMusicBarPlayerData,
} from './GalleryMusicBarPlayer';

export interface GalleryEditorialHeaderProps {
  hasCoverMedia: boolean;
  hasParentFolderBar?: boolean;
  isFullWidthGrid: boolean;
  gridFullWidthMargin: number;
  themeVars: {
    bg: string;
    text: string;
    isDark: boolean;
    primary: string;
  };
  activeGalleryTab: 'all' | 'favorites' | 'album' | 'purchased';
  onChangeGalleryTab: (tab: 'all' | 'favorites' | 'album' | 'purchased') => void;
  onFotolivroClick: () => void;
  onOpenCart: () => void;
  storeEnabled: boolean;
  albumEnabled: boolean;
  allowDownload: boolean;
  purchasedCount: number;
  selectionCount: number;
  favoriteCount?: number;
  showFavoriteIcon?: boolean;
  quickSelectHint: boolean;
  onToggleQuickSelect: () => void;
  onDownloadAll: () => void;
  onShare: () => void;
  copied: boolean;
  slideshowEnabled?: boolean;
  onOpenSlideshow?: () => void;
  clientEmail?: string;
  onClientLogout?: () => void;
  ownerProfile?: any;
  hasVisibleFaces: boolean;
  faceIndex: GalleryFaceIndex | null;
  selectedFaceIds: string[];
  onOpenFaceDrawer: () => void;
  onQuickClearFaces: () => void;
  categories: { id: string; name: string; count: number }[];
  activeCategoryId: string | null;
  categoryDisplayMode: GalleryCategoryDisplayMode;
  onSelectCategory: (categoryId: string | null) => void;
  onScrollToCover?: () => void;
  anchorRef?: React.RefObject<HTMLDivElement | null>;
  galleryMusicPlayer?: GalleryMusicBarPlayerData;
}

export function GalleryEditorialHeader({
  hasCoverMedia,
  hasParentFolderBar = false,
  isFullWidthGrid,
  gridFullWidthMargin,
  themeVars,
  activeGalleryTab,
  onChangeGalleryTab,
  onFotolivroClick,
  onOpenCart,
  storeEnabled,
  albumEnabled,
  allowDownload,
  purchasedCount,
  selectionCount,
  favoriteCount = 0,
  showFavoriteIcon = true,
  quickSelectHint,
  onToggleQuickSelect,
  onDownloadAll,
  onShare,
  copied,
  slideshowEnabled = false,
  onOpenSlideshow,
  clientEmail,
  onClientLogout,
  hasVisibleFaces,
  faceIndex,
  selectedFaceIds,
  onOpenFaceDrawer,
  onQuickClearFaces,
  categories,
  activeCategoryId,
  categoryDisplayMode,
  onSelectCategory,
  onScrollToCover,
  anchorRef,
  galleryMusicPlayer,
}: GalleryEditorialHeaderProps) {
  const internalWrapperRef = useRef<HTMLDivElement | null>(null);
  const topRowRef = useRef<HTMLDivElement | null>(null);
  const mobileDropdownRef = useRef<HTMLDivElement | null>(null);
  const hamburgerMenuRef = useRef<HTMLDivElement | null>(null);

  const [isFloating, setIsFloating] = useState(false);
  const [mobileCatOpen, setMobileCatOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const isFloatingRef = useRef(false);
  isFloatingRef.current = isFloating;

  const hasCategories = categories.length > 0;
  const hasBottomRow = hasVisibleFaces || hasCategories;
  const stickyTopOffset = hasParentFolderBar ? 45 : 0;

  const topFaces = React.useMemo(() => {
    if (!faceIndex || !hasVisibleFaces) return [];
    const visible = (faceIndex.clusters || []).filter((c) => !c.hidden && c.avatarDataUrl);
    if (selectedFaceIds.length > 0) {
      const selected = visible.filter((c) => selectedFaceIds.includes(c.id));
      if (selected.length > 0) return selected.slice(0, 3);
    }
    return visible.slice(0, 3);
  }, [faceIndex, hasVisibleFaces, selectedFaceIds]);

  const activeCategoryName = React.useMemo(() => {
    if (!hasCategories) return '';
    if (activeCategoryId === null && categoryDisplayMode === 'filter') return 'Todas';
    const found = categories.find((c) => c.id === activeCategoryId);
    return found?.name || categories[0]?.name || 'Galeria';
  }, [categories, activeCategoryId, categoryDisplayMode, hasCategories]);

  // Close popovers on outside click
  useEffect(() => {
    if (!mobileCatOpen && !menuOpen) return;
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (mobileCatOpen && mobileDropdownRef.current && !mobileDropdownRef.current.contains(target)) {
        setMobileCatOpen(false);
      }
      if (menuOpen && hamburgerMenuRef.current && !hamburgerMenuRef.current.contains(target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [mobileCatOpen, menuOpen]);

  // Scroll physics: never floats over the hero cover; merges into a single compact floating bar
  // once scrolled past Row 1, and ONLY returns to the full 2-row header when scrolled back to its original position.
  useEffect(() => {
    let rafId: number | null = null;

    const evaluate = () => {
      rafId = null;
      const wrapper = internalWrapperRef.current;
      if (!wrapper) return;

      const rect = wrapper.getBoundingClientRect();
      const topRowH = topRowRef.current?.offsetHeight || 64;
      const threshold = hasBottomRow ? stickyTopOffset - topRowH : stickyTopOffset;

      const shouldFloat = !(hasCoverMedia && rect.top > stickyTopOffset) && rect.top <= threshold;
      if (shouldFloat !== isFloatingRef.current) {
        setIsFloating(shouldFloat);
        setMenuOpen(false);
        setMobileCatOpen(false);
      }
    };

    const onScroll = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(evaluate);
      }
    };

    evaluate();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [hasCoverMedia, hasBottomRow, stickyTopOffset]);

  const handleCategoryClick = (categoryId: string | null) => {
    setMobileCatOpen(false);
    onSelectCategory(categoryId);
  };

  const containerClass = isFullWidthGrid
    ? 'w-full max-w-none px-3 sm:px-[var(--full-margin)]'
    : 'max-w-7xl mx-auto px-3 sm:px-8';

  const containerStyle = isFullWidthGrid
    ? ({
        '--full-margin': `${Math.max(0, Number(gridFullWidthMargin ?? 12))}px`,
      } as React.CSSProperties)
    : undefined;


  const renderPrimaryTabs = () => (
    <nav className="flex items-center gap-5 sm:gap-7 overflow-x-auto no-scrollbar" aria-label="Navegação principal">
      <button
        type="button"
        onClick={() => onChangeGalleryTab('all')}
        className={`relative py-1 text-base sm:text-[21px] font-light tracking-tight whitespace-nowrap cursor-pointer border-b-[1.5px] transition-all ${
          activeGalleryTab === 'all'
            ? 'border-current opacity-100'
            : 'border-transparent opacity-55 hover:opacity-95'
        }`}
      >
        Galeria
      </button>

      {!storeEnabled && albumEnabled && (
        <button
          type="button"
          onClick={onFotolivroClick}
          className={`relative py-1 text-base sm:text-[21px] font-light tracking-tight whitespace-nowrap cursor-pointer border-b-[1.5px] transition-all ${
            activeGalleryTab === 'album'
              ? 'border-current opacity-100'
              : 'border-transparent opacity-55 hover:opacity-95'
          }`}
        >
          Álbum
        </button>
      )}

      {storeEnabled && (
        <button
          type="button"
          onClick={() => {
            if (purchasedCount > 0 && activeGalleryTab !== 'purchased') {
              onChangeGalleryTab('purchased');
            } else {
              onOpenCart();
            }
          }}
          className={`relative py-1 text-base sm:text-[21px] font-light tracking-tight whitespace-nowrap cursor-pointer border-b-[1.5px] transition-all ${
            activeGalleryTab === 'purchased'
              ? 'border-current opacity-100'
              : 'border-transparent opacity-55 hover:opacity-95'
          }`}
        >
          {purchasedCount > 0 ? `Minhas Fotos (${purchasedCount})` : 'Loja'}
        </button>
      )}
    </nav>
  );

  const renderRightActions = (opts: {
    showBrand: boolean;
    hideSelectOnMobile?: boolean;
    compact?: boolean;
    mobileFullWidth?: boolean;
    bindMenuRef?: boolean;
  }) => (
    <div
      className={`flex items-center ${
        opts.mobileFullWidth
          ? 'w-full justify-between gap-1 sm:w-auto sm:justify-start sm:gap-4'
          : 'gap-1 sm:gap-4 shrink-0'
      }`}
    >
      {showFavoriteIcon && (
        <button
          type="button"
          onClick={() => onChangeGalleryTab(activeGalleryTab === 'favorites' ? 'all' : 'favorites')}
          title="Ver fotos favoritas"
          aria-label="Fotos favoritas"
          className={`relative inline-flex items-center gap-1.5 p-1.5 sm:px-2 sm:py-1 text-xs sm:text-[13px] font-normal tracking-tight cursor-pointer transition-opacity whitespace-nowrap ${
            activeGalleryTab === 'favorites'
              ? 'opacity-100 font-medium sm:underline sm:underline-offset-4'
              : 'opacity-80 hover:opacity-100'
          }`}
        >
          <Heart className={`w-[16px] h-[16px] sm:w-[15px] sm:h-[15px] stroke-[1.6] ${activeGalleryTab === 'favorites' ? 'fill-current' : ''}`} />
          <span className="hidden sm:inline">Favoritos</span>
          {favoriteCount > 0 && (
            <span
              className="w-2 h-2 rounded-full bg-emerald-500 shrink-0 absolute top-1 right-0.5 sm:static"
              aria-label={`${favoriteCount} favoritas`}
            />
          )}
        </button>
      )}

      {(storeEnabled || albumEnabled) && (
        <button
          type="button"
          onClick={onToggleQuickSelect}
          className={`${opts.hideSelectOnMobile ? 'hidden sm:inline-flex' : 'inline-flex'} items-center text-xs sm:text-[13px] font-normal tracking-tight cursor-pointer transition-opacity whitespace-nowrap ${
            quickSelectHint ? 'underline underline-offset-4 font-medium opacity-100' : 'opacity-75 hover:opacity-100'
          }`}
        >
          {quickSelectHint ? 'Selecionando' : 'Selecionar'}
        </button>
      )}

      {galleryMusicPlayer?.enabled && (
        <GalleryMusicBarPlayer
          player={galleryMusicPlayer}
          isDark={themeVars.isDark}
          compact={opts.compact}
        />
      )}

      {slideshowEnabled && onOpenSlideshow && (
        <button
          type="button"
          onClick={onOpenSlideshow}
          title="Iniciar slideshow com música"
          aria-label="Iniciar slideshow"
          className="inline-flex items-center gap-1.5 p-1.5 sm:px-2.5 sm:py-1 text-xs sm:text-[13px] font-normal tracking-tight opacity-75 hover:opacity-100 transition-opacity cursor-pointer whitespace-nowrap"
        >
          <Play className="w-[15px] h-[15px] stroke-[1.6]" />
          <span className="hidden md:inline">Slideshow</span>
        </button>
      )}

      {allowDownload && !storeEnabled && (
        <button
          type="button"
          onClick={onDownloadAll}
          title="Baixar todas as fotos"
          aria-label="Baixar todas as fotos"
          className="p-1.5 opacity-75 hover:opacity-100 transition-opacity cursor-pointer"
        >
          <Download className="w-[17px] h-[17px] stroke-[1.5]" />
        </button>
      )}

      <button
        type="button"
        onClick={onShare}
        title={copied ? 'Link copiado!' : 'Compartilhar galeria'}
        aria-label="Compartilhar galeria"
        className="p-1.5 opacity-75 hover:opacity-100 transition-opacity cursor-pointer"
      >
        {copied ? (
          <Check className="w-[17px] h-[17px] text-emerald-600" />
        ) : (
          <Share2 className="w-[17px] h-[17px] stroke-[1.5]" />
        )}
      </button>

      {(storeEnabled || albumEnabled) && (
        <button
          type="button"
          onClick={onOpenCart}
          title={storeEnabled ? 'Abrir carrinho de fotos' : 'Revisar seleção do álbum'}
          aria-label="Carrinho / Seleção"
          className="relative p-1.5 opacity-80 hover:opacity-100 transition-opacity cursor-pointer flex items-center"
        >
          <ShoppingBag className="w-[17px] h-[17px] stroke-[1.5]" />
          <span
            className="absolute -top-0.5 -right-1 min-w-[16px] h-[16px] px-1 rounded-full text-[9px] font-semibold tabular-nums flex items-center justify-center leading-none"
            style={{ backgroundColor: themeVars.isDark ? '#FFFFFF' : '#7A725A', color: themeVars.isDark ? '#111111' : '#FFFFFF' }}
          >
            {selectionCount}
          </span>
        </button>
      )}

      {/* Hamburger quick menu button (matches Pic-Time GalleryMenuHamburger) */}
      <div className="relative" ref={opts.bindMenuRef ? hamburgerMenuRef : undefined}>
        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          title="Menu da galeria"
          aria-label="Menu da galeria"
          className="p-1.5 opacity-75 hover:opacity-100 transition-opacity cursor-pointer"
        >
          <Menu className="w-[18px] h-[18px] stroke-[1.5]" />
        </button>

        {menuOpen && (
          <div
            className={`absolute right-0 mt-2 w-52 rounded-xl border shadow-xl py-1.5 z-50 ${
              themeVars.isDark
                ? 'bg-zinc-900 border-white/10 text-white'
                : 'bg-white border-zinc-200 text-zinc-800'
            }`}
          >
            {hasCoverMedia && onScrollToCover && (
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onScrollToCover();
                }}
                className={`w-full text-left px-4 py-2 text-[13px] transition-colors cursor-pointer ${
                  themeVars.isDark ? 'hover:bg-white/10' : 'hover:bg-zinc-50'
                }`}
              >
                Voltar à Capa
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onChangeGalleryTab('all');
              }}
              className={`w-full text-left px-4 py-2 text-[13px] transition-colors cursor-pointer ${
                themeVars.isDark ? 'hover:bg-white/10' : 'hover:bg-zinc-50'
              }`}
            >
              Galeria
            </button>
            {showFavoriteIcon && (
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onChangeGalleryTab(activeGalleryTab === 'favorites' ? 'all' : 'favorites');
                }}
                className={`w-full text-left px-4 py-2 text-[13px] flex items-center justify-between transition-colors cursor-pointer ${
                  themeVars.isDark ? 'hover:bg-white/10' : 'hover:bg-zinc-50'
                }`}
              >
                <span>Favoritos</span>
                {favoriteCount > 0 && (
                  <span className="inline-flex items-center gap-1.5 text-[11px] opacity-70 tabular-nums">
                    {favoriteCount}
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  </span>
                )}
              </button>
            )}
            {!storeEnabled && albumEnabled && (
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onFotolivroClick();
                }}
                className={`w-full text-left px-4 py-2 text-[13px] transition-colors cursor-pointer ${
                  themeVars.isDark ? 'hover:bg-white/10' : 'hover:bg-zinc-50'
                }`}
              >
                Álbum ({selectionCount})
              </button>
            )}
            {storeEnabled && (
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenCart();
                }}
                className={`w-full text-left px-4 py-2 text-[13px] transition-colors cursor-pointer ${
                  themeVars.isDark ? 'hover:bg-white/10' : 'hover:bg-zinc-50'
                }`}
              >
                Carrinho ({selectionCount})
              </button>
            )}
            {allowDownload && !storeEnabled && (
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onDownloadAll();
                }}
                className={`w-full text-left px-4 py-2 text-[13px] transition-colors cursor-pointer ${
                  themeVars.isDark ? 'hover:bg-white/10' : 'hover:bg-zinc-50'
                }`}
              >
                Baixar todas as fotos
              </button>
            )}
            {galleryMusicPlayer?.enabled && (
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  galleryMusicPlayer.onTogglePlay();
                }}
                className={`w-full text-left px-4 py-2 text-[13px] flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                  themeVars.isDark ? 'hover:bg-white/10' : 'hover:bg-zinc-50'
                }`}
              >
                <span className="truncate">
                  {galleryMusicPlayer.isPlaying ? 'Pausar música' : 'Ouvir música'}
                </span>
                <Music2 className="w-3.5 h-3.5 opacity-65 shrink-0" />
              </button>
            )}
            {slideshowEnabled && onOpenSlideshow && (
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenSlideshow();
                }}
                className={`w-full text-left px-4 py-2 text-[13px] transition-colors cursor-pointer ${
                  themeVars.isDark ? 'hover:bg-white/10' : 'hover:bg-zinc-50'
                }`}
              >
                Iniciar Slideshow
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onShare();
              }}
              className={`w-full text-left px-4 py-2 text-[13px] transition-colors cursor-pointer ${
                themeVars.isDark ? 'hover:bg-white/10' : 'hover:bg-zinc-50'
              }`}
            >
              {copied ? 'Link copiado!' : 'Compartilhar galeria'}
            </button>
            {clientEmail && onClientLogout && (
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onClientLogout();
                }}
                className={`w-full text-left px-4 py-2 text-[13px] border-t mt-1 pt-2 transition-colors cursor-pointer ${
                  themeVars.isDark
                    ? 'border-white/10 text-white/75 hover:bg-white/10 hover:text-white'
                    : 'border-zinc-100 text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900'
                }`}
              >
                Sair / alterar conta
              </button>
            )}
          </div>
        )}
      </div>

      {clientEmail && onClientLogout && (
        <button
          type="button"
          onClick={onClientLogout}
          title={`Sair / alterar conta (${clientEmail})`}
          aria-label="Sair ou alterar conta"
          className="p-1.5 opacity-55 hover:opacity-100 transition-opacity cursor-pointer"
        >
          <LogOut className="w-[15px] h-[15px] stroke-[1.5]" />
        </button>
      )}
    </div>
  );

  const renderSearchPill = (compactMobile = false) => {
    if (!hasVisibleFaces || topFaces.length === 0) return null;
    const isSelected = selectedFaceIds.length > 0;

    return (
      <div className={`inline-flex items-center gap-1.5 shrink-0 ${compactMobile ? '' : 'w-full sm:w-auto'}`}>
        <button
          type="button"
          onClick={onOpenFaceDrawer}
          className={`group inline-flex items-center justify-between gap-3 rounded-full transition-all duration-200 cursor-pointer border shrink-0 ${
            compactMobile ? 'pl-3 pr-1.5 py-1' : 'w-full sm:w-auto pl-3.5 pr-1.5 py-1.5'
          } ${
            isSelected
              ? themeVars.isDark
                ? 'bg-white text-zinc-900 border-white shadow-xs'
                : 'bg-[#222222] text-white border-[#222222] shadow-xs'
              : themeVars.isDark
                ? 'bg-white/10 hover:bg-white/15 border-white/15 text-white/90'
                : 'bg-[#F5F5F5] hover:bg-[#ECECEC] border-black/[0.06] text-zinc-700'
          }`}
          aria-label="Buscar fotos por rosto na galeria"
        >
          <span className="inline-flex items-center gap-2 text-[13px] font-normal tracking-tight whitespace-nowrap">
            <Search className="w-3.5 h-3.5 opacity-65 group-hover:opacity-100 transition-opacity shrink-0" />
            <span className={compactMobile ? 'max-w-[110px] truncate' : ''}>
              {isSelected
                ? `${selectedFaceIds.length} ${selectedFaceIds.length === 1 ? 'rosto' : 'rostos'}`
                : 'Buscar na galeria'}
            </span>
          </span>

          <span className="flex items-center -space-x-1.5 pl-1">
            {topFaces.map((face) => (
              <img
                key={face.id}
                src={face.avatarDataUrl}
                alt={face.name || 'Pessoa detectada'}
                className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full object-cover ring-2 transition-transform duration-200 group-hover:scale-105 ${
                  isSelected
                    ? themeVars.isDark
                      ? 'ring-white'
                      : 'ring-[#222222]'
                    : themeVars.isDark
                      ? 'ring-zinc-900'
                      : 'ring-white'
                }`}
              />
            ))}
          </span>
        </button>

        {isSelected && (
          <button
            type="button"
            onClick={onQuickClearFaces}
            title="Limpar filtro de rostos"
            aria-label="Limpar filtro de rostos"
            className={`p-1.5 rounded-full border transition-colors cursor-pointer shrink-0 ${
              themeVars.isDark
                ? 'border-white/15 text-white/70 hover:text-white hover:bg-white/10'
                : 'border-zinc-200 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100'
            }`}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    );
  };

  const renderMobileCategoryDropdown = (bindRef: boolean) => {
    if (!hasCategories) return null;
    return (
      <div className="relative min-w-0" ref={bindRef ? mobileDropdownRef : undefined}>
        <button
          type="button"
          onClick={() => setMobileCatOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 text-[13px] font-normal tracking-tight py-1 cursor-pointer opacity-85 hover:opacity-100 min-w-0 max-w-full whitespace-nowrap"
        >
          <span className="opacity-55 whitespace-nowrap shrink-0">Ir para</span>
          <span className="font-medium truncate max-w-[165px]">{activeCategoryName}</span>
          <ChevronDown
            className={`w-3.5 h-3.5 opacity-60 shrink-0 transition-transform ${mobileCatOpen ? 'rotate-180' : ''}`}
          />
        </button>

        {mobileCatOpen && (
          <div
            className={`absolute left-0 mt-1.5 w-56 max-h-72 overflow-y-auto rounded-xl border shadow-xl py-1.5 z-50 ${
              themeVars.isDark
                ? 'bg-zinc-900 border-white/10 text-white'
                : 'bg-white border-zinc-200 text-zinc-800'
            }`}
          >
            {categoryDisplayMode === 'filter' && (
              <button
                type="button"
                onClick={() => handleCategoryClick(null)}
                className={`w-full flex items-center justify-between px-3.5 py-2 text-[13px] cursor-pointer transition-colors ${
                  activeCategoryId === null
                    ? themeVars.isDark
                      ? 'bg-white/10 font-medium'
                      : 'bg-zinc-100 font-medium'
                    : themeVars.isDark
                      ? 'hover:bg-white/5'
                      : 'hover:bg-zinc-50'
                }`}
              >
                <span>Todas</span>
                {activeCategoryId === null && <Check className="w-3.5 h-3.5 opacity-70" />}
              </button>
            )}
            {categories.map((cat) => {
              const active = activeCategoryId === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleCategoryClick(cat.id)}
                  className={`w-full flex items-center justify-between gap-2 px-3.5 py-2 text-[13px] cursor-pointer transition-colors ${
                    active
                      ? themeVars.isDark
                        ? 'bg-white/10 font-medium'
                        : 'bg-zinc-100 font-medium'
                      : themeVars.isDark
                        ? 'hover:bg-white/5'
                        : 'hover:bg-zinc-50'
                  }`}
                >
                  <span className="truncate">{cat.name}</span>
                  <span className="text-[11px] opacity-45 tabular-nums shrink-0">{cat.count}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  const renderDesktopSearchAndCategories = () => (
    <div className="flex items-center gap-4 sm:gap-5 min-w-0 flex-1">
      {renderSearchPill(false)}
      {hasVisibleFaces && hasCategories && (
        <span
          className={`hidden sm:block h-5 w-px shrink-0 ${
            themeVars.isDark ? 'bg-white/15' : 'bg-zinc-200'
          }`}
          aria-hidden="true"
        />
      )}
      {hasCategories && (
        <div className="min-w-0 flex-1">
          <GalleryCategoryBar
            categories={categories}
            activeCategoryId={activeCategoryId}
            displayMode={categoryDisplayMode}
            isDarkTheme={themeVars.isDark}
            standalone={false}
            onSelectCategory={handleCategoryClick}
          />
        </div>
      )}
    </div>
  );

  // Unified Header Inner Content (shared by both in-flow anchor and floating overlay so pixel geometry matches)
  const renderUnifiedHeaderInner = (mode: 'in-flow' | 'floating') => {
    const isActiveInstance = mode === 'floating' ? isFloating : !isFloating;
    const isMergedCompact = mode === 'floating' && hasBottomRow;

    return (
      <div className={containerClass} style={containerStyle}>
        {/* ROW 1: Primary Tabs (Galeria | Loja/Álbum) + Right Actions + Photographer Brand */}
        {/* Collapses smoothly when merged into single floating row while scrolling down */}
        <div
          ref={mode === 'in-flow' ? topRowRef : undefined}
          className={`transition-all duration-250 ease-out ${
            isMergedCompact
              ? 'max-h-0 opacity-0 overflow-hidden pointer-events-none'
              : 'max-h-24 opacity-100 overflow-visible'
          }`}
        >
          <div className="h-14 sm:h-[68px] flex items-center justify-between gap-4">
            {renderPrimaryTabs()}
            {renderRightActions({
              showBrand: true,
              hideSelectOnMobile: hasBottomRow,
              compact: false,
              bindMenuRef: isActiveInstance && !isMergedCompact,
            })}
          </div>
        </div>

        {/* ROW 2: Search Gallery + Categories — and when merged/compact, joins right-side actions on the SAME row! */}
        {hasBottomRow && (
          <div
            className={`transition-all duration-250 ease-out ${
              isMergedCompact ? 'py-2.5 sm:py-3' : 'pb-3.5 sm:pb-4 pt-0.5'
            }`}
          >
            {/* Desktop / Tablet Row */}
            <div className="hidden sm:flex items-center justify-between gap-4 min-w-0">
              {renderDesktopSearchAndCategories()}
              {isMergedCompact && (
                <div className="shrink-0 pl-2">
                  {renderRightActions({
                    showBrand: true,
                    compact: true,
                    bindMenuRef: isActiveInstance && isMergedCompact,
                  })}
                </div>
              )}
            </div>

            {/* Mobile Row (stacks into 2 clean non-overlapping bars when floating) */}
            <div className={`flex sm:hidden flex-col ${isMergedCompact ? 'gap-0' : 'gap-2.5'}`}>
              {isMergedCompact ? (
                <>
                  {/* Mobile Floating Bar 1: Category selector + Face search */}
                  <div className="flex items-center justify-between gap-2 pb-1.5 min-w-0">
                    <div className="min-w-0 flex-1">
                      {hasCategories
                        ? renderMobileCategoryDropdown(isActiveInstance)
                        : hasVisibleFaces && renderSearchPill(true)}
                    </div>
                    {hasCategories && hasVisibleFaces && (
                      <div className="inline-flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={onOpenFaceDrawer}
                          aria-label="Buscar fotos por rosto"
                          className={`inline-flex items-center gap-1.5 rounded-full pl-2.5 pr-1 py-0.5 border shrink-0 cursor-pointer transition-colors ${
                            selectedFaceIds.length > 0
                              ? themeVars.isDark
                                ? 'bg-white text-zinc-900 border-white'
                                : 'bg-[#222222] text-white border-[#222222]'
                              : themeVars.isDark
                                ? 'bg-white/10 border-white/15 text-white/90'
                                : 'bg-[#F5F5F5] border-black/[0.08] text-zinc-700'
                          }`}
                        >
                          <Search className="w-3.5 h-3.5 shrink-0" />
                          {selectedFaceIds.length > 0 && (
                            <span className="text-[11px] font-medium tabular-nums">{selectedFaceIds.length}</span>
                          )}
                          <span className="flex items-center -space-x-1.5">
                            {topFaces.slice(0, 2).map((face) => (
                              <img
                                key={face.id}
                                src={face.avatarDataUrl}
                                alt={face.name || ''}
                                className="w-5 h-5 rounded-full object-cover ring-1 ring-white/80"
                              />
                            ))}
                          </span>
                        </button>
                        {selectedFaceIds.length > 0 && (
                          <button
                            type="button"
                            onClick={onQuickClearFaces}
                            title="Limpar filtro de rostos"
                            aria-label="Limpar filtro de rostos"
                            className={`p-1 rounded-full border transition-colors cursor-pointer shrink-0 ${
                              themeVars.isDark
                                ? 'border-white/15 text-white/70 hover:text-white hover:bg-white/10'
                                : 'border-zinc-200 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100'
                            }`}
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Mobile Floating Bar 2: Action icons evenly spaced */}
                  <div
                    className={`pt-1.5 border-t ${
                      themeVars.isDark ? 'border-white/10' : 'border-black/[0.06]'
                    }`}
                  >
                    {renderRightActions({
                      showBrand: false,
                      hideSelectOnMobile: true,
                      compact: true,
                      mobileFullWidth: true,
                      bindMenuRef: isActiveInstance && isMergedCompact,
                    })}
                  </div>
                </>
              ) : (
                <>
                  {(hasCategories || storeEnabled || albumEnabled) && (
                    <div className="flex items-center justify-between gap-3">
                      <div>{renderMobileCategoryDropdown(isActiveInstance)}</div>
                      {(storeEnabled || albumEnabled) && (
                        <button
                          type="button"
                          onClick={onToggleQuickSelect}
                          className={`text-[13px] tracking-tight cursor-pointer transition-opacity ${
                            quickSelectHint
                              ? 'underline underline-offset-4 font-semibold opacity-100'
                              : 'opacity-75 hover:opacity-100'
                          }`}
                        >
                          {quickSelectHint ? 'Selecionando' : 'Selecionar'}
                        </button>
                      )}
                    </div>
                  )}
                  {hasVisibleFaces && renderSearchPill(false)}
                </>
              )}
            </div>
          </div>
        )}
      </div>
    );
  };

  const surfaceBg = themeVars.isDark ? 'rgba(18,18,18,0.96)' : `${themeVars.bg}F7`;

  return (
    <>
      {/* In-flow editorial header sitting naturally BELOW the hero cover (reserves exact height -> zero layout jump) */}
      <div
        ref={(node) => {
          internalWrapperRef.current = node;
          if (anchorRef && 'current' in anchorRef) {
            (anchorRef as React.MutableRefObject<HTMLDivElement | null>).current = node;
          }
        }}
        className={`relative z-30 w-full mb-5 sm:mb-7 transition-opacity duration-150 ${
          isFloating ? 'opacity-0 pointer-events-none' : 'opacity-100'
        }`}
        style={{
          backgroundColor: themeVars.bg,
          color: themeVars.text,
        }}
      >
        {renderUnifiedHeaderInner('in-flow')}
      </div>

      {/* Floating header pinned at top ONLY after scrolling past the initial hero cover */}
      {isFloating && (
        <header
          className={`fixed left-0 right-0 z-40 w-full backdrop-blur-md border-b transition-[box-shadow,background-color] duration-200 ${
            themeVars.isDark
              ? 'border-white/10 shadow-[0_6px_24px_-10px_rgba(0,0,0,0.55)]'
              : 'border-zinc-200/75 shadow-[0_6px_22px_-10px_rgba(0,0,0,0.09)]'
          }`}
          style={{
            top: `${stickyTopOffset}px`,
            backgroundColor: surfaceBg,
            color: themeVars.text,
          }}
        >
          {renderUnifiedHeaderInner('floating')}
        </header>
      )}
    </>
  );
}
