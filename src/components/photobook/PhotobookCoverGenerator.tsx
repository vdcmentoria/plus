import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  Check,
  Download,
  Image as ImageIcon,
  Layers,
  Palette,
  RefreshCw,
  Sparkles,
  Type,
  X,
} from 'lucide-react';
import {
  COVER_COLOR_SWATCHES,
  COVER_FOIL_SWATCHES,
  COVER_FONT_PAIRINGS,
  COVER_MATERIALS,
  COVER_STYLE_DEFS,
  CoverFontPairingId,
  CoverMaterial,
  CoverStyleId,
  PhotobookCoverConfig,
  deriveDefaultMonogram,
  getPageAspectRatio,
} from './photobookTypes';
import {
  renderCoverFrontToCanvas,
  renderFullWrapCoverToCanvas,
  resolvePhotobookDisplayUrl,
} from './photobookCanvasRenderer';
import { PhotobookThumb } from './PhotobookThumb';
import {
  EDITORIAL_CATEGORY_LABELS,
  EditorialCategory,
  EditorialOrnamentId,
} from '../../data/editorialCoverPresets';
import { EditorialOrnamentSvg } from '../GalleryCoverArtOverlay';

const ORNAMENT_CHOICES: { id: EditorialOrnamentId; label: string }[] = [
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
];

interface PhotobookCoverGeneratorProps {
  initialConfig: PhotobookCoverConfig;
  projectImages: string[];
  albumSize: string;
  collection?: any;
  onApply: (config: PhotobookCoverConfig) => void;
  onOpen3D?: (config: PhotobookCoverConfig) => void;
  onClose: () => void;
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
      className={`group text-left rounded-lg overflow-hidden border transition-all bg-[#1a1a1c] cursor-pointer ${
        selected
          ? 'border-[#D4AF37] ring-1 ring-[#D4AF37]/60 shadow-lg'
          : 'border-white/10 hover:border-white/30'
      }`}
    >
      <div className="w-full overflow-hidden bg-[#111] flex items-center justify-center p-2">
        <canvas
          ref={canvasRef}
          className="w-full h-auto block rounded-[2px] shadow-md group-hover:scale-[1.02] transition-transform duration-300"
        />
      </div>
      <div className="px-2.5 py-2 border-t border-white/5 flex items-center justify-between gap-2">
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
}) => {
  const [config, setConfig] = useState<PhotobookCoverConfig>(initialConfig);
  const [previewMode, setPreviewMode] = useState<'front' | 'wrap'>('front');
  const [activeTab, setActiveTab] = useState<'styles' | 'photo' | 'text' | 'material'>('styles');
  const [styleCategory, setStyleCategory] = useState<'all' | EditorialCategory>('all');
  const [isRendering, setIsRendering] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const mainCanvasRef = useRef<HTMLCanvasElement | null>(null);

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
          await renderCoverFrontToCanvas(canvas, config, collection, { width: w, height: h });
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

        <div className="flex items-center gap-2">
          <div className="hidden sm:flex items-center rounded-md border border-white/10 bg-black/30 p-0.5">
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
            className="hidden md:flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider border border-white/15 hover:border-white/35 rounded-md text-neutral-200 transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Sugerir Arte
          </button>

          <button
            type="button"
            onClick={handleExportPng}
            disabled={isExporting}
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider border border-white/15 hover:border-white/35 rounded-md text-neutral-200 transition-colors disabled:opacity-50 cursor-pointer"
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
              className="flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider bg-white/10 hover:bg-white/20 border border-white/15 rounded-md text-white transition-colors cursor-pointer"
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
          <div className="relative max-w-full max-h-full flex items-center justify-center">
            <canvas
              ref={mainCanvasRef}
              className="max-w-full max-h-[68vh] w-auto h-auto block rounded-[3px] shadow-[0_38px_90px_rgba(0,0,0,0.65),0_12px_28px_rgba(0,0,0,0.5)] border border-white/10"
            />
            {isRendering && (
              <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded bg-black/75 text-[10px] uppercase tracking-widest text-neutral-300">
                Atualizando...
              </div>
            )}
          </div>

          <div className="mt-5 flex items-center gap-4 text-[10px] uppercase tracking-[0.18em] text-neutral-400">
            <span>
              {COVER_STYLE_DEFS.find((s) => s.id === config.styleId)?.name}
            </span>
            <span>·</span>
            <span>
              {COVER_MATERIALS.find((m) => m.id === config.material)?.label}
            </span>
            <span>·</span>
            <span>{albumSize} cm</span>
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
                    28 artes de capa geradas com sua foto e tipografia editorial — inspiradas em identidades Fine Art (estilo Celso Modeneze).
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
                          className={`px-2.5 py-1 rounded text-[10px] font-medium border transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#D4AF37] text-black border-[#D4AF37]'
                              : 'bg-black/30 text-neutral-300 border-white/10 hover:border-white/30'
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
                          className={`w-full px-3 py-2.5 rounded-md border text-left flex items-center justify-between transition-colors cursor-pointer ${
                            active
                              ? 'border-[#D4AF37] bg-[#D4AF37]/10 text-white'
                              : 'border-white/10 hover:border-white/25 text-neutral-300'
                          }`}
                        >
                          <span style={{ fontFamily: pair.display }} className="text-lg leading-none">
                            {config.title || 'Nossa História'}
                          </span>
                          <span className="text-[9px] uppercase tracking-wider text-neutral-400">
                            {pair.label}
                          </span>
                        </button>
                      );
                    })}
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
                          className={`p-1.5 rounded border flex flex-col items-center gap-1 transition-colors cursor-pointer ${
                            active
                              ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#F5E6CC]'
                              : 'border-white/10 bg-black/20 text-neutral-400 hover:border-white/30'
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
                          className={`py-2 px-2 rounded-md border text-[10px] font-semibold uppercase tracking-wider transition-colors cursor-pointer ${
                            active
                              ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#F5E6CC]'
                              : 'border-white/10 text-neutral-300 hover:border-white/30'
                          }`}
                        >
                          {mat.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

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
                          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-[10px] transition-colors cursor-pointer ${
                            active
                              ? 'border-[#D4AF37] bg-white/10 text-white'
                              : 'border-white/10 text-neutral-400 hover:border-white/30'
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
                  <span className="text-xs text-neutral-200">Moldura / Filete Editorial na Capa</span>
                  <input
                    type="checkbox"
                    checked={config.showBorderFrame}
                    onChange={(e) => setConfig((prev) => ({ ...prev, showBorderFrame: e.target.checked }))}
                    className="w-4 h-4 accent-[#D4AF37] cursor-pointer"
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
