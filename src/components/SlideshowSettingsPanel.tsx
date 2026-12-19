import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Film,
  Loader2,
  Music2,
  Pause,
  Play,
  Plus,
  Search,
  SlidersHorizontal,
  Star,
  Trash2,
  Waves,
  X,
} from 'lucide-react';
import {
  SUGGESTED_WEDDING_TRACKS,
  SlideshowAudioEngine,
  SlideshowTrack,
  fetchSuggestedWeddingTracks,
  formatTrackDuration,
  searchMusicCatalog,
} from '../lib/slideshowAudioEngine';
import { EditorAccordionSection } from './EditorAccordionSection';

export interface SlideshowSettingsPanelProps {
  collection: any;
  onUpdateCollection: (id: any, updates: any) => void;
  userProfile?: any;
  onPreviewSlideshow?: () => void;
}

const SPEED_OPTIONS = [4, 6, 9, 12];

export function SlideshowSettingsPanel({
  collection,
  onUpdateCollection,
  onPreviewSlideshow,
}: SlideshowSettingsPanelProps) {
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({});
  const toggleSection = (key: string) =>
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));

  const slideshowEnabled = collection?.slideshowEnabled !== false;
  const intervalSec = Number(collection?.slideshowIntervalSec) || 6;
  const [customIntervalInput, setCustomIntervalInput] = useState<string>(String(intervalSec));
  useEffect(() => {
    setCustomIntervalInput(String(intervalSec));
  }, [intervalSec]);
  const showWaves = collection?.slideshowShowWaves !== false;
  const autoplayMusic = collection?.slideshowAutoplayMusic !== false;
  const allowVisitorSwitch = collection?.slideshowAllowVisitorTrackSwitch !== false;

  const customTracks: SlideshowTrack[] = Array.isArray(collection?.slideshowTracks)
    ? collection.slideshowTracks.filter((t: any) => t && t.id && t.title && t.source !== 'builtin')
    : [];

  const [suggestedTracks, setSuggestedTracks] = useState<SlideshowTrack[]>(SUGGESTED_WEDDING_TRACKS);

  useEffect(() => {
    let alive = true;
    fetchSuggestedWeddingTracks()
      .then((list) => {
        if (alive && Array.isArray(list) && list.length > 0) {
          setSuggestedTracks(list);
        }
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const defaultTrackId =
    collection?.slideshowDefaultTrackId &&
    (customTracks.some((t) => t.id === collection.slideshowDefaultTrackId) ||
      suggestedTracks.some((t) => t.id === collection.slideshowDefaultTrackId))
      ? collection.slideshowDefaultTrackId
      : customTracks[0]?.id || 'seed:dog-days';

  // Audio preview inside editor
  const previewEngineRef = useRef<SlideshowAudioEngine | null>(null);
  const [previewingId, setPreviewingId] = useState<string | null>(null);
  const [previewLoadingId, setPreviewLoadingId] = useState<string | null>(null);

  // Catalog search state
  const searchContainerRef = useRef<HTMLDivElement | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SlideshowTrack[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setIsSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, []);

  useEffect(() => {
    return () => {
      previewEngineRef.current?.destroy();
      previewEngineRef.current = null;
    };
  }, []);

  // Debounced live search via /api/music/search
  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setSearchResults([]);
      setIsSearching(false);
      setHasSearched(false);
      return;
    }
    let alive = true;
    setIsSearching(true);
    const timer = window.setTimeout(async () => {
      const results = await searchMusicCatalog(q);
      if (!alive) return;
      setSearchResults(results);
      setIsSearching(false);
      setHasSearched(true);
    }, 360);
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [searchQuery]);

  const handleTogglePreview = async (track: SlideshowTrack) => {
    if (previewingId === track.id) {
      previewEngineRef.current?.pause();
      setPreviewingId(null);
      setPreviewLoadingId(null);
      return;
    }
    if (!previewEngineRef.current) {
      previewEngineRef.current = new SlideshowAudioEngine({
        onEnded: () => {
          setPreviewingId(null);
          setPreviewLoadingId(null);
        },
        onError: (msg) => {
          setAudioError(msg);
          setPreviewingId(null);
          setPreviewLoadingId(null);
        },
      });
      previewEngineRef.current.setVolume(0.55);
    }
    setAudioError(null);
    setPreviewLoadingId(track.id);
    const ok = await previewEngineRef.current.playTrack(track);
    setPreviewLoadingId(null);
    setPreviewingId(ok ? track.id : null);
  };

  const handleAddCatalogTrack = (track: SlideshowTrack, makeDefault = false) => {
    const exists = customTracks.some((t) => t.id === track.id);
    const nextTracks = exists ? customTracks : [track, ...customTracks];
    const updates: any = {
      slideshowTracks: nextTracks,
      __partialUpdate: true,
    };
    if (makeDefault || customTracks.length === 0) {
      updates.slideshowDefaultTrackId = track.id;
    }
    onUpdateCollection(collection.id, updates);
  };

  const handleDeleteCustomTrack = (trackId: string) => {
    if (previewingId === trackId) {
      previewEngineRef.current?.pause();
      setPreviewingId(null);
    }
    const nextTracks = customTracks.filter((t) => t.id !== trackId);
    const updates: any = {
      slideshowTracks: nextTracks,
      __partialUpdate: true,
    };
    if (defaultTrackId === trackId) {
      updates.slideshowDefaultTrackId = nextTracks[0]?.id || 'seed:dog-days';
    }
    onUpdateCollection(collection.id, updates);
  };

  const handleSetDefault = (trackId: string) => {
    onUpdateCollection(collection.id, {
      slideshowDefaultTrackId: trackId,
      __partialUpdate: true,
    });
  };

  const renderTrackCard = (
    track: SlideshowTrack,
    options: { isGalleryTrack?: boolean; showAddButton?: boolean }
  ) => {
    const isDefault = track.id === defaultTrackId;
    const isPreviewing = previewingId === track.id;
    const isLoading = previewLoadingId === track.id;
    const alreadyAdded = customTracks.some((t) => t.id === track.id);
    const dur = track.durationLabel || formatTrackDuration(track.durationSec);

    return (
      <div
        key={track.id}
        className={`flex items-center gap-2.5 py-2 px-1 border-b border-gray-100 last:border-b-0 transition-colors ${
          isDefault && (options.isGalleryTrack || !alreadyAdded)
            ? 'border-l-2 border-l-[#D05634] pl-2'
            : ''
        }`}
      >
        {/* Album art + Play preview overlay */}
        <button
          type="button"
          onClick={() => void handleTogglePreview(track)}
          className="relative w-10 h-10 rounded-lg overflow-hidden shrink-0 bg-gray-100 flex items-center justify-center group cursor-pointer"
          title={isPreviewing ? 'Pausar prévia' : 'Ouvir prévia'}
        >
          {track.coverUrl ? (
            <img src={track.coverUrl} alt="" className="w-full h-full object-cover" loading="lazy" />
          ) : (
            <Music2 className="w-4 h-4 text-gray-400" />
          )}
          <span
            className={`absolute inset-0 flex items-center justify-center transition-opacity ${
              isPreviewing || isLoading
                ? 'bg-black/55 opacity-100 text-white'
                : 'bg-black/45 opacity-0 group-hover:opacity-100 text-white'
            }`}
          >
            {isLoading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : isPreviewing ? (
              <Pause className="w-3.5 h-3.5 fill-current" />
            ) : (
              <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
            )}
          </span>
        </button>

        {/* Track info */}
        <button
          type="button"
          onClick={() => {
            if (options.isGalleryTrack || alreadyAdded) {
              handleSetDefault(track.id);
            } else {
              handleAddCatalogTrack(track, true);
            }
          }}
          className="flex-1 min-w-0 text-left cursor-pointer"
          title={isDefault ? 'Trilha padrão da galeria' : 'Definir como trilha padrão'}
        >
          <div className="text-xs font-semibold text-gray-900 truncate">{track.title}</div>
          <div className="text-[10.5px] text-gray-500 flex items-center gap-1 min-w-0">
            <span className="truncate flex-1 min-w-0">{track.artist}</span>
            {dur && <span className="shrink-0 text-gray-400 tabular-nums">· {dur}</span>}
          </div>
        </button>

        {/* Right actions */}
        <div className="flex items-center gap-1 shrink-0">
          {options.isGalleryTrack ? (
            <>
              <button
                type="button"
                onClick={() => handleSetDefault(track.id)}
                className={`p-1 transition-colors cursor-pointer ${
                  isDefault
                    ? 'text-[#D05634]'
                    : 'text-gray-300 hover:text-gray-600'
                }`}
                title={isDefault ? 'Trilha padrão' : 'Definir como padrão'}
              >
                <Star className={`w-3.5 h-3.5 ${isDefault ? 'fill-current' : ''}`} />
              </button>
              <button
                type="button"
                onClick={() => handleDeleteCustomTrack(track.id)}
                className="p-1 text-gray-400 hover:text-red-600 transition-colors cursor-pointer"
                title="Remover da galeria"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </>
          ) : options.showAddButton ? (
            alreadyAdded ? (
              <span
                className="inline-flex items-center gap-0.5 text-emerald-700 text-[10px] font-semibold"
                title="Já adicionada à galeria"
              >
                <Check className="w-3 h-3" />
                Adicionada
              </span>
            ) : (
              <button
                type="button"
                onClick={() => handleAddCatalogTrack(track, false)}
                className="inline-flex items-center gap-1 text-[#D05634] hover:underline text-[10.5px] font-semibold transition-colors cursor-pointer"
                title="Adicionar à trilha da galeria"
              >
                <Plus className="w-3 h-3" />
                Adicionar
              </button>
            )
          ) : null}
        </div>
      </div>
    );
  };

  const behaviorSummary = (() => {
    const active: string[] = [];
    if (autoplayMusic) active.push('Autoplay');
    if (showWaves) active.push('Ondas');
    if (allowVisitorSwitch) active.push('Troca');
    return active.length > 0 ? active.join(' · ') : 'Manual';
  })();

  return (
    <div className="space-y-3">
      {/* Clean Header matching Configurações da Galeria */}
      <div className="pb-2 border-b border-gray-100 dark:border-zinc-800">
        <h3 className="text-base font-bold text-gray-900 dark:text-zinc-100 flex items-center gap-2">
          <Film className="w-4 h-4 text-[#D05634]" />
          Slideshow &amp; Música
        </h3>
        <p className="text-xs text-gray-500 dark:text-zinc-400 mt-1 leading-relaxed">
          Apresentação automática com trilha sonora e ondas sutis.
        </p>
      </div>

      <div>
        <EditorAccordionSection
          title="Apresentação"
          icon={<Film className="w-4 h-4" />}
          summary={`${slideshowEnabled ? 'Ativado' : 'Desativado'} · ${intervalSec}s/foto`}
          isOpen={Boolean(openSections.presentation)}
          onToggle={() => toggleSection('presentation')}
        >
          <div className="pb-3 border-b border-gray-100 flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-gray-900">Ativar Slideshow</div>
              <p className="text-[11px] text-gray-500 mt-0.5">
                Exibe o botão de apresentação na galeria pública.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                onUpdateCollection(collection.id, {
                  slideshowEnabled: !slideshowEnabled,
                  __partialUpdate: true,
                })
              }
              className={`w-10 h-5 rounded-full flex items-center px-0.5 shrink-0 cursor-pointer transition-colors ${
                slideshowEnabled ? 'bg-[#D05634]' : 'bg-gray-200'
              }`}
            >
              <div
                className={`w-4 h-4 bg-white rounded-full shadow-xs transition-transform ${
                  slideshowEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-gray-700">Tempo por foto</span>
              <span className="text-[11px] text-gray-400 tabular-nums">
                {intervalSec} {intervalSec === 1 ? 'segundo' : 'segundos'}
              </span>
            </div>
            <div className="grid grid-cols-4 border-b border-gray-200">
              {SPEED_OPTIONS.map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => {
                    setCustomIntervalInput(String(sec));
                    onUpdateCollection(collection.id, {
                      slideshowIntervalSec: sec,
                      __partialUpdate: true,
                    });
                  }}
                  className={`pb-2 border-b-2 -mb-px text-xs font-semibold transition-colors cursor-pointer tabular-nums ${
                    intervalSec === sec
                      ? 'border-[#D05634] text-[#D05634]'
                      : 'border-transparent text-gray-500 hover:text-gray-800'
                  }`}
                >
                  {sec}s
                </button>
              ))}
            </div>
            <div className="flex items-center justify-between gap-2 pt-0.5">
              <label
                htmlFor="slideshow-custom-interval"
                className="text-[11px] font-medium text-gray-500"
              >
                Personalizado (1 a 60s)
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  id="slideshow-custom-interval"
                  type="number"
                  min={1}
                  max={60}
                  step={0.5}
                  value={customIntervalInput}
                  onChange={(e) => {
                    const raw = e.target.value;
                    setCustomIntervalInput(raw);
                    const parsed = parseFloat(raw);
                    if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 60) {
                      onUpdateCollection(collection.id, {
                        slideshowIntervalSec: Math.round(parsed * 10) / 10,
                        __partialUpdate: true,
                      });
                    }
                  }}
                  onBlur={() => {
                    const parsed = parseFloat(customIntervalInput);
                    const clamped = Number.isFinite(parsed)
                      ? Math.min(60, Math.max(1, Math.round(parsed * 10) / 10))
                      : 6;
                    setCustomIntervalInput(String(clamped));
                    if (clamped !== intervalSec) {
                      onUpdateCollection(collection.id, {
                        slideshowIntervalSec: clamped,
                        __partialUpdate: true,
                      });
                    }
                  }}
                  className="w-16 px-2 py-1 text-xs font-semibold text-right text-gray-900 bg-white border border-gray-200 rounded-lg focus:outline-none focus:border-[#D05634] tabular-nums"
                />
                <span className="text-[11px] text-gray-400">seg</span>
              </div>
            </div>
          </div>
        </EditorAccordionSection>

        <EditorAccordionSection
          title="Comportamento e Áudio"
          icon={<SlidersHorizontal className="w-4 h-4" />}
          summary={behaviorSummary}
          isOpen={Boolean(openSections.behavior)}
          onToggle={() => toggleSection('behavior')}
        >
          <div className="divide-y divide-gray-100">
            <div className="py-2.5 first:pt-0 flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-gray-700 flex items-center gap-1.5">
                <Waves className="w-3.5 h-3.5 text-[#D05634]" />
                Ondas sonoras sutis
              </span>
              <button
                type="button"
                onClick={() =>
                  onUpdateCollection(collection.id, {
                    slideshowShowWaves: !showWaves,
                    __partialUpdate: true,
                  })
                }
                className={`w-9 h-5 rounded-full flex items-center px-0.5 shrink-0 cursor-pointer transition-colors ${
                  showWaves ? 'bg-[#D05634]' : 'bg-gray-200'
                }`}
              >
                <div
                  className={`w-4 h-4 bg-white rounded-full shadow-xs transition-transform ${
                    showWaves ? 'translate-x-4' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="py-2.5 flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-gray-700">Iniciar música ao abrir</span>
              <button
                type="button"
                onClick={() =>
                  onUpdateCollection(collection.id, {
                    slideshowAutoplayMusic: !autoplayMusic,
                    __partialUpdate: true,
                  })
                }
                className={`w-9 h-5 rounded-full flex items-center px-0.5 shrink-0 cursor-pointer transition-colors ${
                  autoplayMusic ? 'bg-[#D05634]' : 'bg-gray-200'
                }`}
              >
                <div
                  className={`w-4 h-4 bg-white rounded-full shadow-xs transition-transform ${
                    autoplayMusic ? 'translate-x-4' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="py-2.5 flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-gray-700">Visitante pode trocar música</span>
              <button
                type="button"
                onClick={() =>
                  onUpdateCollection(collection.id, {
                    slideshowAllowVisitorTrackSwitch: !allowVisitorSwitch,
                    __partialUpdate: true,
                  })
                }
                className={`w-9 h-5 rounded-full flex items-center px-0.5 shrink-0 cursor-pointer transition-colors ${
                  allowVisitorSwitch ? 'bg-[#D05634]' : 'bg-gray-200'
                }`}
              >
                <div
                  className={`w-4 h-4 bg-white rounded-full shadow-xs transition-transform ${
                    allowVisitorSwitch ? 'translate-x-4' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>

          {onPreviewSlideshow && (
            <button
              type="button"
              onClick={onPreviewSlideshow}
              className="w-full py-2 px-3 rounded-lg bg-gray-900 hover:bg-black text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Testar Slideshow</span>
            </button>
          )}
        </EditorAccordionSection>

        <EditorAccordionSection
          title="Trilha Sonora"
          icon={<Music2 className="w-4 h-4" />}
          summary={`${customTracks.length} ${customTracks.length === 1 ? 'faixa' : 'faixas'}`}
          isOpen={Boolean(openSections.music)}
          onToggle={() => toggleSection('music')}
        >
          <div ref={searchContainerRef} className="space-y-2.5">
            <div className="flex items-center gap-2 py-2 border-b border-gray-200 focus-within:border-[#D05634] transition-colors">
              {isSearching ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#D05634] shrink-0" />
              ) : (
                <Search className="w-3.5 h-3.5 text-gray-400 shrink-0" />
              )}
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setIsSearchOpen(true)}
                onClick={() => setIsSearchOpen(true)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setIsSearchOpen(false);
                  }
                }}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setIsSearchOpen(true);
                }}
                placeholder="Buscar música ou artista..."
                className="w-full text-xs text-gray-900 placeholder:text-gray-400 focus:outline-none bg-transparent"
              />
              {(searchQuery || isSearchOpen) && (
                <button
                  type="button"
                  onClick={() => {
                    if (searchQuery) {
                      setSearchQuery('');
                      setSearchResults([]);
                      setHasSearched(false);
                    } else {
                      setIsSearchOpen(false);
                    }
                  }}
                  className="text-gray-400 hover:text-gray-700 cursor-pointer"
                  aria-label={searchQuery ? 'Limpar busca' : 'Fechar sugestões'}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {(isSearchOpen || searchQuery.trim().length >= 2) && (
              <div className="pt-2 space-y-1.5">
                {searchQuery.trim().length >= 2 ? (
                  <>
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                      Resultados da Busca
                    </div>
                    {isSearching && searchResults.length === 0 ? (
                      <div className="py-4 text-center text-xs text-gray-400 flex items-center justify-center gap-2">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Buscando músicas...</span>
                      </div>
                    ) : searchResults.length > 0 ? (
                      <div className="max-h-64 overflow-y-auto pr-0.5">
                        {searchResults.map((track) => renderTrackCard(track, { showAddButton: true }))}
                      </div>
                    ) : hasSearched ? (
                      <div className="py-3 text-center text-xs text-gray-400">
                        Nenhuma faixa encontrada para “{searchQuery.trim()}”.
                      </div>
                    ) : null}
                  </>
                ) : (
                  <>
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                      Sugeridas · Casamentos 2026/2027
                    </div>
                    <div className="max-h-64 overflow-y-auto pr-0.5">
                      {suggestedTracks.map((track) => renderTrackCard(track, { showAddButton: true }))}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          {audioError && (
            <p className="text-red-600 text-[11px]">{audioError}</p>
          )}

          {customTracks.length > 0 && (
            <div className="pt-2 border-t border-gray-100 space-y-1">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                Trilha da Galeria ({customTracks.length})
              </div>
              {customTracks.map((track) => renderTrackCard(track, { isGalleryTrack: true }))}
            </div>
          )}
        </EditorAccordionSection>
      </div>
    </div>
  );
}
