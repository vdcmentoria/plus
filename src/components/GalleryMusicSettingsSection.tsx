import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Loader2,
  Music2,
  Pause,
  Play,
  Plus,
  Search,
  Star,
  Trash2,
  Upload,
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
import { uploadFileWithProgress } from '../utils/videoUtils';

export interface GalleryMusicSettingsSectionProps {
  collection: any;
  onUpdateCollection: (id: any, updates: Record<string, any>) => void;
}

export function GalleryMusicSettingsSection({
  collection,
  onUpdateCollection,
}: GalleryMusicSettingsSectionProps) {
  const musicEnabled = Boolean(collection?.galleryMusicEnabled);
  const musicAutoplay = Boolean(collection?.galleryMusicAutoplay);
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

  const allAvailableTracks = [...customTracks, ...suggestedTracks.filter((s) => !customTracks.some((c) => c.id === s.id))];
  const activeTrackId =
    collection?.galleryMusicTrackId ||
    collection?.slideshowDefaultTrackId ||
    customTracks[0]?.id ||
    suggestedTracks[0]?.id ||
    'seed:dog-days';

  const activeTrack =
    allAvailableTracks.find((t) => t.id === activeTrackId) || allAvailableTracks[0] || null;

  const previewEngineRef = useRef<SlideshowAudioEngine | null>(null);
  const audioUploadRef = useRef<HTMLInputElement | null>(null);
  const [previewingId, setPreviewingId] = useState<string | null>(null);
  const [previewLoadingId, setPreviewLoadingId] = useState<string | null>(null);
  const [audioError, setAudioError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SlideshowTrack[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [showCatalog, setShowCatalog] = useState(false);
  const [uploadingAudio, setUploadingAudio] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  useEffect(() => {
    return () => {
      previewEngineRef.current?.destroy();
      previewEngineRef.current = null;
    };
  }, []);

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

  const handleSelectTrack = (track: SlideshowTrack) => {
    const exists = customTracks.some((t) => t.id === track.id);
    const nextTracks = exists ? customTracks : [track, ...customTracks];
    onUpdateCollection(collection.id, {
      galleryMusicTrackId: track.id,
      slideshowTracks: nextTracks,
      ...(!collection?.slideshowDefaultTrackId ? { slideshowDefaultTrackId: track.id } : {}),
      __partialUpdate: true,
    });
  };

  const handleRemoveTrack = (trackId: string) => {
    if (previewingId === trackId) {
      previewEngineRef.current?.pause();
      setPreviewingId(null);
    }
    const nextTracks = customTracks.filter((t) => t.id !== trackId);
    const updates: Record<string, any> = {
      slideshowTracks: nextTracks,
      __partialUpdate: true,
    };
    if (activeTrackId === trackId) {
      updates.galleryMusicTrackId = nextTracks[0]?.id || suggestedTracks[0]?.id || 'seed:dog-days';
    }
    onUpdateCollection(collection.id, updates);
  };

  const handleUploadMp3 = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAudioError(null);
    setUploadingAudio(true);
    setUploadProgress(5);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await uploadFileWithProgress('/api/upload', formData, (pct) => {
        setUploadProgress(pct);
      });
      const url = res?.url;
      if (!url) throw new Error('Falha ao enviar áudio.');
      const cleanName = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim() || 'Música da Galeria';
      const newTrack: SlideshowTrack = {
        id: `upload_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        title: cleanName,
        artist: 'Arquivo enviado',
        source: 'upload',
        url,
      };
      const nextTracks = [newTrack, ...customTracks];
      onUpdateCollection(collection.id, {
        galleryMusicEnabled: true,
        galleryMusicTrackId: newTrack.id,
        slideshowTracks: nextTracks,
        ...(!collection?.slideshowDefaultTrackId ? { slideshowDefaultTrackId: newTrack.id } : {}),
        __partialUpdate: true,
      });
    } catch (err: any) {
      setAudioError(err?.message || 'Erro ao enviar arquivo de áudio.');
    } finally {
      setUploadingAudio(false);
      setUploadProgress(0);
      e.target.value = '';
    }
  };

  const renderFlatTrackRow = (track: SlideshowTrack, opts: { removable?: boolean; showAdd?: boolean }) => {
    const isSelected = track.id === activeTrackId;
    const isPreviewing = previewingId === track.id;
    const isLoading = previewLoadingId === track.id;
    const alreadyAdded = customTracks.some((t) => t.id === track.id);
    const dur = track.durationLabel || formatTrackDuration(track.durationSec);

    return (
      <div
        key={track.id}
        className="flex items-center gap-2.5 py-2.5 border-b border-gray-100 dark:border-zinc-800 last:border-b-0"
      >
        <button
          type="button"
          onClick={() => void handleTogglePreview(track)}
          className="w-7 h-7 flex items-center justify-center text-gray-500 hover:text-[#D05634] shrink-0 cursor-pointer transition-colors"
          title={isPreviewing ? 'Pausar prévia' : 'Ouvir prévia'}
        >
          {isLoading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#D05634]" />
          ) : isPreviewing ? (
            <Pause className="w-3.5 h-3.5 text-[#D05634]" />
          ) : (
            <Play className="w-3.5 h-3.5 ml-0.5" />
          )}
        </button>

        <button
          type="button"
          onClick={() => handleSelectTrack(track)}
          className="flex-1 min-w-0 text-left cursor-pointer"
        >
          <div
            className={`text-xs truncate ${
              isSelected ? 'font-semibold text-[#D05634]' : 'font-medium text-gray-800 dark:text-zinc-200'
            }`}
          >
            {track.title}
          </div>
          <div className="text-[11px] text-gray-400 truncate">
            {track.artist}
            {dur ? ` · ${dur}` : ''}
          </div>
        </button>

        <div className="flex items-center gap-1 shrink-0">
          {isSelected ? (
            <span className="text-[11px] font-medium text-[#D05634] inline-flex items-center gap-1">
              <Check className="w-3.5 h-3.5" />
              Ativa
            </span>
          ) : opts.showAdd && !alreadyAdded ? (
            <button
              type="button"
              onClick={() => handleSelectTrack(track)}
              className="px-2 py-1 text-[11px] font-medium text-gray-600 hover:text-[#D05634] transition-colors cursor-pointer inline-flex items-center gap-1"
            >
              <Plus className="w-3 h-3" />
              Usar
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleSelectTrack(track)}
              className="p-1 text-gray-300 hover:text-[#D05634] transition-colors cursor-pointer"
              title="Selecionar para o player da barra"
            >
              <Star className="w-3.5 h-3.5" />
            </button>
          )}
          {opts.removable && (
            <button
              type="button"
              onClick={() => handleRemoveTrack(track.id)}
              className="p-1 text-gray-300 hover:text-red-500 transition-colors cursor-pointer"
              title="Remover faixa"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="divide-y divide-gray-100 dark:divide-zinc-800">
      <input
        ref={audioUploadRef}
        type="file"
        accept="audio/*,.mp3,.m4a,.wav,.ogg"
        className="hidden"
        onChange={handleUploadMp3}
      />

      {/* Opcional: Player de música na barra */}
      <div className="py-2.5 flex items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="text-xs font-semibold text-gray-900 dark:text-white flex items-center gap-1.5">
            <Music2 className="w-3.5 h-3.5 text-gray-500 shrink-0" />
            <span>Player de música na barra</span>
          </div>
          <p className="text-[11px] text-gray-500 mt-0.5 leading-snug">
            Opcional: exibe um mini player minimalista na barra para o visitante ouvir música enquanto vê as fotos.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={musicEnabled}
          aria-label="Ativar player de música na barra"
          onClick={() =>
            onUpdateCollection(collection.id, {
              galleryMusicEnabled: !musicEnabled,
              ...( !musicEnabled && !collection?.galleryMusicTrackId && activeTrack
                ? { galleryMusicTrackId: activeTrack.id }
                : {}),
              __partialUpdate: true,
            })
          }
          className={`w-10 h-5 rounded-full transition-colors p-0.5 cursor-pointer flex items-center shrink-0 ${
            musicEnabled ? 'bg-[#D05634] justify-end' : 'bg-gray-200 dark:bg-zinc-700 justify-start'
          }`}
        >
          <span className="w-4 h-4 rounded-full bg-white shadow-xs block" />
        </button>
      </div>

      {/* Autoplay ao entrar na galeria */}
      {musicEnabled && (
        <div className="py-2.5 flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-gray-900 dark:text-white">
              Iniciar automaticamente
            </div>
            <p className="text-[11px] text-gray-500 mt-0.5 leading-snug">
              {musicAutoplay
                ? 'A música começa ao entrar na galeria (ou no primeiro toque, se o navegador bloquear).'
                : 'O cliente precisa clicar no ícone da música para iniciar.'}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={musicAutoplay}
            aria-label="Ativar início automático da música na galeria"
            onClick={() =>
              onUpdateCollection(collection.id, {
                galleryMusicAutoplay: !musicAutoplay,
                __partialUpdate: true,
              })
            }
            className={`w-10 h-5 rounded-full transition-colors p-0.5 cursor-pointer flex items-center shrink-0 ${
              musicAutoplay ? 'bg-[#D05634] justify-end' : 'bg-gray-200 dark:bg-zinc-700 justify-start'
            }`}
          >
            <span className="w-4 h-4 rounded-full bg-white shadow-xs block" />
          </button>
        </div>
      )}

      {/* Trilha selecionada + ações */}
      <div className="py-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
          <span className="text-[11px] font-semibold text-gray-600 dark:text-zinc-300 whitespace-nowrap">
            Trilha selecionada
          </span>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => audioUploadRef.current?.click()}
              disabled={uploadingAudio}
              className="text-[11px] font-medium text-gray-600 hover:text-[#D05634] inline-flex items-center gap-1 whitespace-nowrap cursor-pointer transition-colors disabled:opacity-50"
            >
              {uploadingAudio ? (
                <>
                  <Loader2 className="w-3 h-3 animate-spin" />
                  <span>{uploadProgress}%</span>
                </>
              ) : (
                <>
                  <Upload className="w-3 h-3 shrink-0" />
                  <span>Enviar MP3</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => setShowCatalog((v) => !v)}
              className="text-[11px] font-medium text-[#D05634] hover:underline whitespace-nowrap cursor-pointer"
            >
              {showCatalog ? 'Fechar catálogo' : 'Trocar música'}
            </button>
          </div>
        </div>

        {activeTrack && (
          <div className="flex items-center justify-between gap-2 py-1.5 border-l-2 border-[#D05634] pl-2.5">
            <div className="min-w-0">
              <div className="text-xs font-medium text-gray-900 dark:text-white truncate">
                {activeTrack.title}
              </div>
              <div className="text-[11px] text-gray-400 truncate">{activeTrack.artist}</div>
            </div>
            <button
              type="button"
              onClick={() => void handleTogglePreview(activeTrack)}
              className="text-[11px] font-medium text-gray-600 hover:text-[#D05634] inline-flex items-center gap-1 shrink-0 cursor-pointer"
            >
              {previewingId === activeTrack.id ? (
                <>
                  <Pause className="w-3 h-3" /> Pausar
                </>
              ) : (
                <>
                  <Play className="w-3 h-3" /> Ouvir
                </>
              )}
            </button>
          </div>
        )}

        {audioError && <p className="text-[11px] text-red-600">{audioError}</p>}

        {/* Custom tracks list */}
        {customTracks.length > 0 && (
          <div className="pt-1">
            {customTracks.map((t) => renderFlatTrackRow(t, { removable: true }))}
          </div>
        )}

        {/* Catalog search & suggested tracks */}
        {showCatalog && (
          <div className="pt-2 space-y-2">
            <div className="flex items-center gap-2 border-b border-gray-200 dark:border-zinc-700 pb-1.5">
              {isSearching ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#D05634] shrink-0" />
              ) : (
                <Search className="w-3.5 h-3.5 text-gray-400 shrink-0" />
              )}
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar música ou artista..."
                className="w-full text-xs text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-none bg-transparent"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSearchResults([]);
                    setHasSearched(false);
                  }}
                  className="text-gray-400 hover:text-gray-700 cursor-pointer"
                  aria-label="Limpar busca"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="max-h-56 overflow-y-auto">
              {searchQuery.trim().length >= 2 ? (
                isSearching && searchResults.length === 0 ? (
                  <p className="py-3 text-xs text-gray-400">Buscando...</p>
                ) : searchResults.length > 0 ? (
                  searchResults.map((track) => renderFlatTrackRow(track, { showAdd: true }))
                ) : hasSearched ? (
                  <p className="py-3 text-xs text-gray-400">Nenhuma faixa encontrada.</p>
                ) : null
              ) : (
                suggestedTracks.slice(0, 10).map((track) => renderFlatTrackRow(track, { showAdd: true }))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
