import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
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
  slotTransforms: Record<string, PhotobookSlotTransform>;
  collection?: any;
  preflightErrorCount: number;
  preflightWarnCount: number;
  onSwitchTo3D: () => void;
  onExportPdf?: () => void;
  onApprove?: () => void;
  onClose: () => void;
}

/**
 * High-fidelity 2D flat-lay book preview (cover → spreads → back cover).
 * Renders via the exact same Canvas pipeline as 3D and 300 DPI PDF export
 * so clients see pixel-accurate framing before approving and paying.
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

  const dims = getPageDimensionsCm(albumSize);
  const totalPhotos = pages.flat().filter(Boolean).length;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') setSlide((s) => Math.min(maxSlide, s + 1));
      else if (e.key === 'ArrowLeft') setSlide((s) => Math.max(0, s - 1));
      else if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [maxSlide, onClose]);

  useEffect(() => {
    let cancelled = false;
    const renderCurrent = async () => {
      if (cache[slide]) return;
      setIsRendering(true);
      try {
        const canvas = document.createElement('canvas');
        let url = '';
        if (slide === 0) {
          const h = 980;
          const w = Math.round(h * getPageAspectRatio(albumSize));
          await renderCoverFrontToCanvas(canvas, coverConfig, collection, { width: w, height: h });
          url = canvas.toDataURL('image/jpeg', 0.9);
        } else if (slide === maxSlide) {
          const h = 980;
          const w = Math.round(h * getPageAspectRatio(albumSize));
          await renderCoverBackToCanvas(canvas, coverConfig, collection, { width: w, height: h });
          url = canvas.toDataURL('image/jpeg', 0.9);
        } else {
          const sIdx = slide - 1;
          const h = 900;
          const w = Math.round(h * getSpreadAspectRatio(albumSize));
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
            },
            { width: w, height: h }
          );
          url = canvas.toDataURL('image/jpeg', 0.9);
        }
        if (!cancelled && url) {
          setCache((prev) => ({ ...prev, [slide]: url }));
        }
      } finally {
        if (!cancelled) setIsRendering(false);
      }
    };
    renderCurrent();
    return () => {
      cancelled = true;
    };
  }, [
    slide,
    maxSlide,
    cache,
    albumSize,
    coverConfig,
    collection,
    pages,
    pageLayouts,
    customCells,
    captions,
    panoSpreads,
    bgColor,
    borderType,
    borderColor,
    gapSize,
    showPageNumbers,
    slotTransforms,
  ]);

  const slideLabel =
    slide === 0
      ? 'Capa Frontal'
      : slide === maxSlide
      ? 'Contracapa'
      : `Lâmina ${slide} · Páginas ${slide * 2 - 1}–${slide * 2}`;

  const isSingle = slide === 0 || slide === maxSlide;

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
      <div className="flex-1 relative flex items-center justify-center p-6 md:p-10 bg-[radial-gradient(circle_at_50%_40%,#2c2c30_0%,#141416_80%)] overflow-hidden">
        <button
          type="button"
          onClick={() => setSlide((s) => Math.max(0, s - 1))}
          disabled={slide === 0}
          className="absolute left-4 md:left-8 p-3 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-20 transition-all z-20 cursor-pointer"
          aria-label="Página anterior"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>

        <AnimatePresence mode="wait">
          <motion.div
            key={slide}
            initial={{ opacity: 0, scale: 0.985, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.985, y: -6 }}
            transition={{ duration: 0.18 }}
            className="flex items-center justify-center w-full h-full max-w-[1160px]"
          >
            {cache[slide] ? (
              <div
                className="relative shadow-[0_38px_90px_rgba(0,0,0,0.68)] rounded-[3px] overflow-hidden bg-white"
                style={{
                  aspectRatio: String(
                    isSingle ? getPageAspectRatio(albumSize) : getSpreadAspectRatio(albumSize)
                  ),
                  maxHeight: 'calc(100vh - 205px)',
                  maxWidth: '100%',
                }}
              >
                <img
                  src={cache[slide]}
                  alt={slideLabel}
                  className="w-full h-full object-contain block"
                />
              </div>
            ) : (
              <div className="text-xs text-neutral-400 tracking-wide">
                {isRendering ? 'Renderizando visualização 2D...' : 'Carregando lâmina...'}
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        <button
          type="button"
          onClick={() => setSlide((s) => Math.min(maxSlide, s + 1))}
          disabled={slide === maxSlide}
          className="absolute right-4 md:right-8 p-3 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-20 transition-all z-20 cursor-pointer"
          aria-label="Próxima página"
        >
          <ChevronRight className="w-6 h-6" />
        </button>
      </div>

      {/* Bottom Scrubber */}
      <div className="px-5 py-3 bg-[#111113] border-t border-white/10 flex flex-col items-center gap-2 shrink-0">
        <div className="text-[11px] text-neutral-300 font-medium tabular-nums">
          {slideLabel} <span className="text-neutral-500">· {slide + 1} / {maxSlide + 1}</span>
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto max-w-full pb-0.5 custom-scrollbar">
          {Array.from({ length: maxSlide + 1 }).map((_, idx) => {
            const active = idx === slide;
            const label =
              idx === 0 ? 'Capa' : idx === maxSlide ? 'Contra' : `L${idx}`;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => setSlide(idx)}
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
