import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Box,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  X,
} from 'lucide-react';
import {
  BorderStyle,
  GapStyle,
  LayoutCell,
  PhotobookCoverConfig,
  PhotobookPageCaption,
  PhotobookSlotTransform,
  getPageAspectRatio,
  getPageDimensionsCm,
  getSpreadAspectRatio,
} from './photobookTypes';
import {
  renderCoverBackToCanvas,
  renderCoverFrontToCanvas,
  renderSpreadToCanvas,
} from './photobookCanvasRenderer';

interface Photobook2DPreviewProps {
  coverConfig: PhotobookCoverConfig;
  pages: string[][];
  pageLayouts: Record<number, number>;
  customCells: Record<number, LayoutCell[]>;
  captions: Record<number, PhotobookPageCaption>;
  panoSpreads: number[];
  albumSize: string;
  bgColor: string;
  borderType: BorderStyle;
  borderColor: string;
  gapSize: GapStyle;
  showPageNumbers: boolean;
  pageMarginPct?: number;
  includeTitleSpread?: boolean;
  titlePageHideLogo?: boolean;
  titlePageLogoScale?: number;
  titlePageLogoDecoupled?: boolean;
  titlePageLogoX?: number;
  titlePageLogoY?: number;
  titlePageHideIdentity?: boolean;
  titlePageIdentityScale?: number;
  titlePageIdentityDecoupled?: boolean;
  titlePageHiddenParts?: ('ornament' | 'logo' | 'title' | 'subtitle' | 'date')[];
  titlePagePartPos?: Partial<
    Record<
      'ornament' | 'logo' | 'title' | 'subtitle' | 'date',
      { x: number; y: number; scale?: number }
    >
  >;
  slotTransforms: Record<string, PhotobookSlotTransform>;
  collection?: any;
  preflightErrorCount: number;
  preflightWarnCount: number;
  onSwitchTo3D: () => void;
  onExportPdf?: () => void;
  onApprove?: () => void;
  onClose: () => void;
}

interface FlipState {
  from: number;
  to: number;
  dir: 1 | -1;
  active: boolean; // flips from false -> true on next rAF to trigger CSS transition
}

const FLIP_DURATION_MS = 620;
const FLIP_EASING = 'cubic-bezier(0.32, 0.06, 0.18, 1)';

/**
 * High-fidelity 2D book preview with realistic spine-hinged 3D CSS page-turn
 * animation (front cover -> spreads -> back cover). Uses the exact same Canvas
 * pipeline as 3D and 300 DPI PDF export.
 */
export const Photobook2DPreview: React.FC<Photobook2DPreviewProps> = ({
  coverConfig,
  pages,
  pageLayouts,
  customCells,
  captions,
  panoSpreads,
  albumSize,
  bgColor,
  borderType,
  borderColor,
  gapSize,
  showPageNumbers,
  pageMarginPct = 11,
  includeTitleSpread = false,
  titlePageHideLogo = false,
  titlePageLogoScale = 0.42,
  titlePageLogoDecoupled = false,
  titlePageLogoX = 50,
  titlePageLogoY = 36,
  titlePageHideIdentity = false,
  titlePageIdentityScale = 1,
  titlePageIdentityDecoupled = false,
  titlePageHiddenParts,
  titlePagePartPos,
  slotTransforms,
  collection,
  preflightErrorCount,
  preflightWarnCount,
  onSwitchTo3D,
  onExportPdf,
  onApprove,
  onClose,
}) => {
  const totalSpreads = Math.max(1, Math.ceil(pages.length / 2));
  // Slide indices: 0 = Front Cover, 1..totalSpreads = Spreads, totalSpreads+1 = Back Cover
  const maxSlide = totalSpreads + 1;

  const [slide, setSlide] = useState(0);
  const [cache, setCache] = useState<Record<number, string>>({});
  const [isRendering, setIsRendering] = useState(false);
  const [flip, setFlip] = useState<FlipState | null>(null);

  const cacheRef = useRef<Record<number, string>>({});
  const inFlightRef = useRef<Map<number, Promise<string>>>(new Map());
  const flipTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const mountedRef = useRef(true);

  const dims = getPageDimensionsCm(albumSize);
  const totalPhotos = pages.flat().filter(Boolean).length;
  const pageAspect = getPageAspectRatio(albumSize);
  const spreadAspect = getSpreadAspectRatio(albumSize);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (flipTimerRef.current !== null) window.clearTimeout(flipTimerRef.current);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  // Render a single slide to dataURL with deduplication & caching
  const ensureSlideRendered = useCallback(
    (target: number): Promise<string> => {
      const safe = Math.max(0, Math.min(maxSlide, target));
      if (cacheRef.current[safe]) return Promise.resolve(cacheRef.current[safe]);
      const existing = inFlightRef.current.get(safe);
      if (existing) return existing;

      const task = (async () => {
        try {
          const canvas = document.createElement('canvas');
          let url = '';
          if (safe === 0) {
            const h = 980;
            const w = Math.round(h * pageAspect);
            await renderCoverFrontToCanvas(canvas, coverConfig, collection, { width: w, height: h });
            url = canvas.toDataURL('image/jpeg', 0.9);
          } else if (safe === maxSlide) {
            const h = 980;
            const w = Math.round(h * pageAspect);
            await renderCoverBackToCanvas(canvas, coverConfig, collection, { width: w, height: h });
            url = canvas.toDataURL('image/jpeg', 0.9);
          } else {
            const sIdx = safe - 1;
            const h = 900;
            const w = Math.round(h * spreadAspect);
            const isPano = panoSpreads.includes(sIdx);
            await renderSpreadToCanvas(
              canvas,
              {
                leftImages: pages[sIdx * 2] || [],
                rightImages: pages[sIdx * 2 + 1] || [],
                leftLayoutIdx: pageLayouts[sIdx * 2] || 0,
                rightLayoutIdx: pageLayouts[sIdx * 2 + 1] || 0,
                leftCustomCells: customCells[sIdx * 2],
                rightCustomCells: customCells[sIdx * 2 + 1],
                leftCaption: captions[sIdx * 2],
                rightCaption: captions[sIdx * 2 + 1],
                isPanoramic: isPano,
                pageNumberStart: sIdx * 2 + 1,
                bgColor,
                borderType,
                borderColor,
                gapSize,
                slotTransforms,
                collection,
                includePageNumbers: !isPano && showPageNumbers,
                includeCreaseShadow: true,
                pageMarginPct,
                titleSpreadText:
                  includeTitleSpread && sIdx === 0 && (pages[1] || []).length === 0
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
                        hideLogo: titlePageHideLogo,
                        logoScale: titlePageLogoScale,
                        logoDecoupled: titlePageLogoDecoupled,
                        logoX: titlePageLogoX,
                        logoY: titlePageLogoY,
                        identityScale: titlePageIdentityScale,
                        hideIdentity: titlePageHideIdentity,
                        identityDecoupled: titlePageIdentityDecoupled,
                        hiddenParts: titlePageHiddenParts,
                        partPos: titlePagePartPos,
                      }
                    : undefined,
              },
              { width: w, height: h }
            );
            url = canvas.toDataURL('image/jpeg', 0.9);
          }
          if (url) {
            cacheRef.current = { ...cacheRef.current, [safe]: url };
            if (mountedRef.current) {
              setCache((prev) => (prev[safe] === url ? prev : { ...prev, [safe]: url }));
            }
          }
          return url;
        } finally {
          inFlightRef.current.delete(safe);
        }
      })();

      inFlightRef.current.set(safe, task);
      return task;
    },
    [
      maxSlide,
      pageAspect,
      spreadAspect,
      coverConfig,
      collection,
      panoSpreads,
      pages,
      pageLayouts,
      customCells,
      captions,
      bgColor,
      borderType,
      borderColor,
      gapSize,
      slotTransforms,
      showPageNumbers,
      pageMarginPct,
      includeTitleSpread,
      titlePageHideLogo,
      titlePageLogoScale,
      titlePageLogoDecoupled,
      titlePageLogoX,
      titlePageLogoY,
    ]
  );

  // Render active slide immediately and silently pre-render neighbors so flips never stall
  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      if (!cacheRef.current[slide]) {
        setIsRendering(true);
        await ensureSlideRendered(slide);
        if (!cancelled) setIsRendering(false);
      }
      // Pre-warm neighbors quietly
      if (!cancelled && slide + 1 <= maxSlide) ensureSlideRendered(slide + 1);
      if (!cancelled && slide - 1 >= 0) ensureSlideRendered(slide - 1);
    };
    run();
    return () => {
      cancelled = true;
    };
  }, [slide, maxSlide, ensureSlideRendered]);

  const navigateTo = useCallback(
    async (rawTarget: number) => {
      const target = Math.max(0, Math.min(maxSlide, rawTarget));
      if (target === slide && !flip) return;
      if (flip && target === flip.to) return;

      // Cancel any running flip timer cleanly before starting the next
      if (flipTimerRef.current !== null) {
        window.clearTimeout(flipTimerRef.current);
        flipTimerRef.current = null;
      }
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }

      const fromSlide = flip ? flip.to : slide;
      if (target === fromSlide) {
        setSlide(target);
        setFlip(null);
        return;
      }

      if (!cacheRef.current[target]) {
        setIsRendering(true);
        await ensureSlideRendered(target);
        if (!mountedRef.current) return;
        setIsRendering(false);
      }
      if (!cacheRef.current[fromSlide]) {
        await ensureSlideRendered(fromSlide);
        if (!mountedRef.current) return;
      }

      const dir: 1 | -1 = target > fromSlide ? 1 : -1;
      setSlide(fromSlide);
      setFlip({ from: fromSlide, to: target, dir, active: false });

      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = requestAnimationFrame(() => {
          if (!mountedRef.current) return;
          setFlip((prev) => (prev && prev.to === target ? { ...prev, active: true } : prev));
        });
      });

      flipTimerRef.current = window.setTimeout(() => {
        flipTimerRef.current = null;
        if (!mountedRef.current) return;
        setSlide(target);
        setFlip(null);
      }, FLIP_DURATION_MS + 30);
    },
    [maxSlide, slide, flip, ensureSlideRendered]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') navigateTo((flip ? flip.to : slide) + 1);
      else if (e.key === 'ArrowLeft') navigateTo((flip ? flip.to : slide) - 1);
      else if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [slide, flip, navigateTo, onClose]);

  const activeDisplaySlide = flip ? flip.to : slide;
  const slideLabel =
    activeDisplaySlide === 0
      ? 'Capa Frontal'
      : activeDisplaySlide === maxSlide
      ? 'Contracapa'
      : `Lâmina ${activeDisplaySlide} · Páginas ${activeDisplaySlide * 2 - 1}–${activeDisplaySlide * 2}`;

  const isSingle = (s: number) => s === 0 || s === maxSlide;
  const isFrontCoverStage = !flip && slide === 0;

  // CSS background styling for left/right halves of a spread or a full single cover
  const halfBgStyle = (url: string | undefined, side: 'left' | 'right', singleCover: boolean): React.CSSProperties => {
    if (!url) return { backgroundColor: bgColor || '#ffffff' };
    if (singleCover) {
      return {
        backgroundColor: bgColor || '#ffffff',
        backgroundImage: `url("${url}")`,
        backgroundSize: '100% 100%',
        backgroundPosition: 'center center',
        backgroundRepeat: 'no-repeat',
      };
    }
    return {
      backgroundColor: bgColor || '#ffffff',
      backgroundImage: `url("${url}")`,
      backgroundSize: '200% 100%',
      backgroundPosition: side === 'left' ? 'left center' : 'right center',
      backgroundRepeat: 'no-repeat',
    };
  };

  // Determine spread layout proportions so the stage always frames the book cleanly
  const spreadStageStyle: React.CSSProperties = {
    aspectRatio: String(spreadAspect),
    width: `min(100%, 1160px, calc((100vh - 205px) * ${spreadAspect}))`,
    perspective: '2200px',
  };

  const singleStageStyle: React.CSSProperties = {
    aspectRatio: String(pageAspect),
    height: 'calc(100vh - 205px)',
    maxWidth: '92%',
    maxHeight: '760px',
    perspective: '2200px',
  };

  const renderSpreadFlipStage = () => {
    if (!flip) {
      const url = cache[slide];
      if (isSingle(slide)) {
        const isFront = slide === 0;
        return (
          <div className="relative flex flex-col items-center justify-center">
            {isFront && (
              <div className="mb-4 md:mb-5 text-[11px] font-normal uppercase tracking-[0.44em] text-[#8E8A82] select-none">
                CAPA
              </div>
            )}
            <div
              className="relative flex items-center justify-center"
              style={
                isFront
                  ? {
                      ...singleStageStyle,
                      height: 'min(calc(100vh - 245px), 740px)',
                    }
                  : singleStageStyle
              }
            >
              {url ? (
                <div
                  className={`relative w-full h-full overflow-hidden bg-white ${
                    isFront
                      ? 'rounded-[2px] shadow-[20px_28px_54px_rgba(0,0,0,0.22),6px_8px_16px_rgba(0,0,0,0.10)] ring-1 ring-black/[0.06]'
                      : 'rounded-[3px] shadow-[0_38px_90px_rgba(0,0,0,0.68)]'
                  }`}
                >
                  <img src={url} alt={slideLabel} className="w-full h-full object-cover block" />
                  {/* Realistic hardcover spine hinge crease & edge bevels */}
                  {isFront && (
                    <>
                      <div
                        className="pointer-events-none absolute inset-y-0 left-0"
                        style={{
                          width: '3.6%',
                          background:
                            'linear-gradient(to right, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.06) 55%, rgba(0,0,0,0.08) 100%)',
                        }}
                      />
                      <div
                        className="pointer-events-none absolute inset-y-0"
                        style={{
                          left: '3.6%',
                          width: '3px',
                          background:
                            'linear-gradient(to right, rgba(0,0,0,0.22) 0%, rgba(255,255,255,0.45) 45%, rgba(0,0,0,0.04) 100%)',
                        }}
                      />
                      <div
                        className="pointer-events-none absolute inset-y-0"
                        style={{
                          left: 'calc(3.6% + 3px)',
                          width: '2.2%',
                          background:
                            'linear-gradient(to right, rgba(0,0,0,0.06) 0%, transparent 100%)',
                        }}
                      />
                      <div
                        className="pointer-events-none absolute inset-0"
                        style={{
                          boxShadow:
                            'inset 1px 0 0 rgba(255,255,255,0.35), inset -1px 0 0 rgba(0,0,0,0.12), inset 0 1px 0 rgba(255,255,255,0.28), inset 0 -1px 0 rgba(0,0,0,0.14)',
                        }}
                      />
                    </>
                  )}
                </div>
              ) : (
                <div
                  className={`text-xs tracking-wide ${
                    isFront ? 'text-[#8E8A82]' : 'text-neutral-400'
                  }`}
                >
                  {isRendering ? 'Renderizando visualização 2D...' : 'Carregando lâmina...'}
                </div>
              )}
            </div>
          </div>
        );
      }

      return (
        <div className="relative" style={spreadStageStyle}>
          {url ? (
            <div className="relative w-full h-full rounded-[3px] overflow-hidden shadow-[0_38px_90px_rgba(0,0,0,0.68)] bg-white">
              <img src={url} alt={slideLabel} className="w-full h-full object-cover block" />
            </div>
          ) : (
            <div className="w-full h-full flex items-center justify-center text-xs text-neutral-400 tracking-wide">
              {isRendering ? 'Renderizando visualização 2D...' : 'Carregando lâmina...'}
            </div>
          )}
        </div>
      );
    }

    const fromUrl = cache[flip.from];
    const toUrl = cache[flip.to];
    const fromSingle = isSingle(flip.from);
    const toSingle = isSingle(flip.to);
    const transition = `transform ${FLIP_DURATION_MS}ms ${FLIP_EASING}`;
    const fadeTransition = `opacity ${FLIP_DURATION_MS}ms ${FLIP_EASING}`;

    // Static faces during flip:
    // Forward (from -> to):
    //   left static = from.left (empty paper if opening from Front Cover)
    //   right static = to.right (empty paper if closing to Back Cover)
    //   flipping leaf hinged at spine (left edge of right half):
    //     front = from.right (or Front Cover image when from===0)
    //     back = to.left (or Back Cover when to===maxSlide)
    // Backward (from -> to):
    //   left static = to.left (empty paper if closing back to Front Cover)
    //   right static = from.right (empty paper if opening back from Back Cover)
    //   flipping leaf hinged at spine (right edge of left half):
    //     front = from.left (or Back Cover when from===maxSlide)
    //     back = to.right (or Front Cover when to===0)

    const isForward = flip.dir === 1;
    const hideLeftBase =
      (isForward && flip.from === 0) || (!isForward && flip.to === 0);
    const hideRightBase =
      (isForward && flip.to === maxSlide) || (!isForward && flip.from === maxSlide);

    const leftBaseStyle: React.CSSProperties = hideLeftBase
      ? { backgroundColor: 'transparent' }
      : halfBgStyle(isForward ? fromUrl : toUrl, 'left', false);

    const rightBaseStyle: React.CSSProperties = hideRightBase
      ? { backgroundColor: 'transparent' }
      : halfBgStyle(isForward ? toUrl : fromUrl, 'right', false);

    const leafFrontStyle: React.CSSProperties = isForward
      ? halfBgStyle(fromUrl, 'right', fromSingle && flip.from === 0)
      : halfBgStyle(fromUrl, 'left', fromSingle && flip.from === maxSlide);

    const leafBackStyle: React.CSSProperties = isForward
      ? halfBgStyle(toUrl, 'left', toSingle && flip.to === maxSlide)
      : halfBgStyle(toUrl, 'right', toSingle && flip.to === 0);

    return (
      <div className="relative" style={spreadStageStyle}>
        <div
          className="relative w-full h-full flex"
          style={{ transformStyle: 'preserve-3d' }}
        >
          {/* Left base half */}
          <div
            className={`relative w-1/2 h-full overflow-hidden rounded-l-[3px] ${
              hideLeftBase ? '' : 'shadow-[0_34px_80px_rgba(0,0,0,0.62)]'
            }`}
            style={leftBaseStyle}
          >
            {!hideLeftBase && (
              <>
                <div
                  className="pointer-events-none absolute inset-y-0 right-0 w-10"
                  style={{
                    background:
                      'linear-gradient(to left, rgba(0,0,0,0.16), rgba(0,0,0,0.03) 55%, transparent)',
                  }}
                />
                {/* Cast shadow when flipping backward reveals left base */}
                {!isForward && (
                  <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(to left, rgba(0,0,0,0.28), rgba(0,0,0,0.05) 55%, transparent)',
                      opacity: flip.active ? 0 : 1,
                      transition: fadeTransition,
                    }}
                  />
                )}
              </>
            )}
          </div>

          {/* Right base half */}
          <div
            className={`relative w-1/2 h-full overflow-hidden rounded-r-[3px] ${
              hideRightBase ? '' : 'shadow-[0_34px_80px_rgba(0,0,0,0.62)]'
            }`}
            style={rightBaseStyle}
          >
            {!hideRightBase && (
              <>
                <div
                  className="pointer-events-none absolute inset-y-0 left-0 w-10"
                  style={{
                    background:
                      'linear-gradient(to right, rgba(0,0,0,0.16), rgba(0,0,0,0.03) 55%, transparent)',
                  }}
                />
                {/* Cast shadow when flipping forward reveals right base */}
                {isForward && (
                  <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(to right, rgba(0,0,0,0.28), rgba(0,0,0,0.05) 55%, transparent)',
                      opacity: flip.active ? 0 : 1,
                      transition: fadeTransition,
                    }}
                  />
                )}
              </>
            )}
          </div>

          {/* Center spine-hinged flipping leaf */}
          <div
            className={`absolute top-0 h-full w-1/2 z-20 ${
              isForward ? 'left-1/2' : 'left-0'
            }`}
            style={{
              transformStyle: 'preserve-3d',
              transformOrigin: isForward ? 'left center' : 'right center',
              transform: isForward
                ? flip.active
                  ? 'rotateY(-180deg)'
                  : 'rotateY(0deg)'
                : flip.active
                ? 'rotateY(180deg)'
                : 'rotateY(0deg)',
              transition,
            }}
          >
            {/* Front side of turning sheet */}
            <div
              className={`absolute inset-0 overflow-hidden shadow-[0_24px_54px_rgba(0,0,0,0.42)] ${
                isForward ? 'rounded-r-[3px]' : 'rounded-l-[3px]'
              }`}
              style={{
                ...leafFrontStyle,
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden',
              }}
            >
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background: isForward
                    ? 'linear-gradient(to left, rgba(0,0,0,0.34), rgba(0,0,0,0.06) 40%, rgba(255,255,255,0.08) 80%, transparent)'
                    : 'linear-gradient(to right, rgba(0,0,0,0.34), rgba(0,0,0,0.06) 40%, rgba(255,255,255,0.08) 80%, transparent)',
                  opacity: flip.active ? 1 : 0,
                  transition: fadeTransition,
                }}
              />
            </div>

            {/* Back side of turning sheet (revealed on landing side) */}
            <div
              className={`absolute inset-0 overflow-hidden shadow-[0_24px_54px_rgba(0,0,0,0.42)] ${
                isForward ? 'rounded-l-[3px]' : 'rounded-r-[3px]'
              }`}
              style={{
                ...leafBackStyle,
                transform: 'rotateY(180deg)',
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden',
              }}
            >
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background: isForward
                    ? 'linear-gradient(to right, rgba(0,0,0,0.22), rgba(0,0,0,0.03) 45%, transparent)'
                    : 'linear-gradient(to left, rgba(0,0,0,0.22), rgba(0,0,0,0.03) 45%, transparent)',
                  opacity: flip.active ? 0 : 1,
                  transition: fadeTransition,
                }}
              />
            </div>
          </div>

          {/* Center binding crease line */}
          <div
            className="pointer-events-none absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-[3px] z-30"
            style={{
              background:
                'linear-gradient(to right, rgba(0,0,0,0.26), rgba(255,255,255,0.16), rgba(0,0,0,0.26))',
              opacity: hideLeftBase || hideRightBase ? 0 : 0.7,
            }}
          />
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-[150] bg-[#161618] text-white flex flex-col select-none">
      {/* Header */}
      <div className="h-[60px] px-5 bg-[#111113] border-b border-white/10 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg bg-white/5 hover:bg-white/15 text-neutral-300 hover:text-white cursor-pointer"
            title="Voltar ao Editor"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold truncate">{coverConfig.title || 'Preview 2D'}</h2>
            <p className="text-[10px] text-neutral-400 tabular-nums">
              {albumSize} cm · {totalSpreads} lâminas ({dims.width * 2}×{dims.height} cm aberto) · {totalPhotos} fotos
            </p>
          </div>
        </div>

        {/* Mode toggle */}
        <div className="flex items-center gap-1 p-1 bg-white/5 rounded-lg border border-white/10">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1 rounded-md text-[11px] font-medium text-neutral-400 hover:text-white whitespace-nowrap cursor-pointer"
          >
            Editor
          </button>
          <button
            type="button"
            className="px-3 py-1 rounded-md text-[11px] font-semibold bg-white text-black whitespace-nowrap"
          >
            Preview 2D
          </button>
          <button
            type="button"
            onClick={onSwitchTo3D}
            className="px-3 py-1 rounded-md text-[11px] font-medium text-[#D4AF37] hover:bg-white/10 flex items-center gap-1 whitespace-nowrap cursor-pointer"
          >
            <Box className="w-3.5 h-3.5" /> Preview 3D
          </button>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {(preflightErrorCount > 0 || preflightWarnCount > 0) && (
            <div className="hidden md:flex items-center gap-1.5 text-[11px] text-amber-300 px-2.5 py-1 rounded-md bg-amber-500/10 border border-amber-500/25">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span className="tabular-nums">
                {preflightErrorCount + preflightWarnCount} alertas
              </span>
            </div>
          )}
          {onExportPdf && (
            <button
              type="button"
              onClick={onExportPdf}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-medium whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> PDF
            </button>
          )}
          {onApprove && (
            <button
              type="button"
              onClick={onApprove}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#D05634] hover:bg-[#b84829] text-white text-[11px] font-semibold whitespace-nowrap cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" /> Aprovar Álbum
            </button>
          )}
        </div>
      </div>

      {/* Stage */}
      <div
        className={`flex-1 relative flex items-center justify-center p-6 md:p-10 overflow-hidden transition-colors duration-300 ${
          isFrontCoverStage
            ? ''
            : 'bg-[radial-gradient(circle_at_50%_40%,#2c2c30_0%,#141416_80%)]'
        }`}
        style={
          isFrontCoverStage
            ? {
                backgroundColor: '#ECE9E4',
                backgroundImage: [
                  'radial-gradient(circle at 50% 42%, rgba(255,255,255,0.52) 0%, rgba(232,229,222,0.18) 55%, rgba(210,206,198,0.45) 100%)',
                  'repeating-linear-gradient(0deg, rgba(160,152,140,0.035) 0px, rgba(160,152,140,0.035) 1px, transparent 1px, transparent 4px)',
                  'repeating-linear-gradient(1deg, rgba(255,255,255,0.18) 0px, rgba(255,255,255,0.18) 2px, transparent 2px, transparent 9px)',
                ].join(','),
              }
            : undefined
        }
      >
        <button
          type="button"
          onClick={() => navigateTo(activeDisplaySlide - 1)}
          disabled={activeDisplaySlide === 0}
          className={`absolute left-4 md:left-8 p-3 rounded-full disabled:opacity-20 transition-all z-40 cursor-pointer ${
            isFrontCoverStage
              ? 'bg-black/[0.06] hover:bg-black/[0.12] text-neutral-700'
              : 'bg-white/10 hover:bg-white/20 text-white'
          }`}
          aria-label="Página anterior"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>

        {renderSpreadFlipStage()}

        <button
          type="button"
          onClick={() => navigateTo(activeDisplaySlide + 1)}
          disabled={activeDisplaySlide === maxSlide}
          className={`absolute right-4 md:right-8 p-3 rounded-full disabled:opacity-20 transition-all z-40 cursor-pointer ${
            isFrontCoverStage
              ? 'bg-black/[0.06] hover:bg-black/[0.12] text-neutral-700'
              : 'bg-white/10 hover:bg-white/20 text-white'
          }`}
          aria-label="Próxima página"
        >
          <ChevronRight className="w-6 h-6" />
        </button>
      </div>

      {/* Bottom Scrubber */}
      <div className="px-5 py-3 bg-[#111113] border-t border-white/10 flex flex-col items-center gap-2 shrink-0">
        <div className="text-[11px] text-neutral-300 font-medium tabular-nums">
          {slideLabel} <span className="text-neutral-500">· {activeDisplaySlide + 1} / {maxSlide + 1}</span>
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto max-w-full pb-0.5 custom-scrollbar">
          {Array.from({ length: maxSlide + 1 }).map((_, idx) => {
            const active = idx === activeDisplaySlide;
            const label =
              idx === 0 ? 'Capa' : idx === maxSlide ? 'Contra' : `L${idx}`;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => navigateTo(idx)}
                className={`px-2.5 py-1 rounded text-[10px] font-semibold tabular-nums whitespace-nowrap transition-all cursor-pointer border ${
                  active
                    ? 'bg-white text-black border-white'
                    : 'bg-white/5 text-neutral-400 border-white/10 hover:bg-white/15 hover:text-white'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
