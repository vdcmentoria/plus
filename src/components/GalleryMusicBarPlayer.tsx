import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Loader2,
  Music2,
  Pause,
  Play,
  Search,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  fetchSuggestedWeddingTracks,
  formatTrackDuration,
  searchMusicCatalog,
  SlideshowTrack,
} from '../lib/slideshowAudioEngine';

export interface GalleryMusicBarPlayerData {
  enabled: boolean;
  isPlaying: boolean;
  isLoading: boolean;
  isMuted: boolean;
  trackTitle: string;
  currentTrackId?: string;
  playlist: SlideshowTrack[];
  hasMultipleTracks: boolean;
  onTogglePlay: () => void;
  onNextTrack: () => void;
  onToggleMute: () => void;
  onSelectTrack: (track: SlideshowTrack, fromSearch?: boolean) => void;
}

interface GalleryMusicBarPlayerProps {
  player: GalleryMusicBarPlayerData;
  isDark: boolean;
  compact?: boolean;
}

export function GalleryMusicBarPlayer({
  player,
  isDark,
  compact = false,
}: GalleryMusicBarPlayerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SlideshowTrack[]>([]);
  const [suggestedTracks, setSuggestedTracks] = useState<SlideshowTrack[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [mobileTop, setMobileTop] = useState<number | null>(null);

  // Measure trigger button bottom so mobile fixed popover sits right below the player without clipping off-screen
  useEffect(() => {
    if (!searchOpen) {
      setMobileTop(null);
      return;
    }
    const updatePosition = () => {
      if (window.innerWidth < 640 && containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        setMobileTop(Math.min(Math.max(rect.bottom + 8, 12), window.innerHeight - 240));
      } else {
        setMobileTop(null);
      }
    };
    updatePosition();
    window.addEventListener('resize', updatePosition, { passive: true });
    window.addEventListener('scroll', updatePosition, { passive: true });
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition);
    };
  }, [searchOpen]);

  // Close popover on outside click or Escape
  useEffect(() => {
    if (!searchOpen) return;
    const onDocDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [searchOpen]);

  // Load suggested tracks the first time the search popover opens
  useEffect(() => {
    if (!searchOpen || suggestedTracks.length > 0) return;
    let alive = true;
    fetchSuggestedWeddingTracks()
      .then((list) => {
        if (alive && Array.isArray(list)) {
          setSuggestedTracks(list);
        }
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [searchOpen, suggestedTracks.length]);

  // Focus input nicely on desktop when opened
  useEffect(() => {
    if (!searchOpen) return;
    const t = window.setTimeout(() => {
      if (window.innerWidth >= 640) {
        inputRef.current?.focus();
      }
    }, 50);
    return () => window.clearTimeout(t);
  }, [searchOpen]);

  // Debounced live catalog search
  useEffect(() => {
    if (!searchOpen) return;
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
    }, 320);
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [searchQuery, searchOpen]);

  if (!player.enabled) return null;

  const isQueryActive = searchQuery.trim().length >= 2;
  const displayedSuggestions = suggestedTracks.filter(
    (s) => !player.playlist.some((p) => p.id === s.id)
  );

  const handlePickTrack = (track: SlideshowTrack, fromSearch: boolean) => {
    player.onSelectTrack(track, fromSearch);
    setSearchOpen(false);
  };

  const renderTrackRow = (track: SlideshowTrack, fromSearch: boolean) => {
    const isActive = player.currentTrackId === track.id;
    const dur = track.durationLabel || formatTrackDuration(track.durationSec);
    return (
      <button
        key={`${fromSearch ? 's' : 'p'}-${track.id}`}
        type="button"
        onClick={() => handlePickTrack(track, fromSearch)}
        className={`w-full flex items-center gap-2.5 px-3 py-2 text-left transition-colors cursor-pointer ${
          isDark
            ? isActive
              ? 'bg-white/10 text-white'
              : 'hover:bg-white/5 text-white/90'
            : isActive
              ? 'bg-zinc-100 text-zinc-900'
              : 'hover:bg-zinc-50 text-zinc-800'
        }`}
      >
        <div
          className={`w-8 h-8 rounded overflow-hidden shrink-0 flex items-center justify-center ${
            isDark ? 'bg-white/10' : 'bg-zinc-100'
          }`}
        >
          {track.coverUrl ? (
            <img src={track.coverUrl} alt="" className="w-full h-full object-cover" loading="lazy" />
          ) : (
            <Music2 className="w-3.5 h-3.5 opacity-50" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className={`text-[12px] truncate ${isActive ? 'font-semibold' : 'font-medium'}`}>
            {track.title}
          </div>
          <div className="text-[11px] opacity-55 flex items-center gap-1 min-w-0">
            <span className="truncate flex-1 min-w-0">{track.artist}</span>
            {dur && <span className="shrink-0 tabular-nums">· {dur}</span>}
          </div>
        </div>
        <div className="shrink-0 opacity-75">
          {isActive && player.isPlaying ? (
            <Pause className="w-3.5 h-3.5 fill-current" />
          ) : isActive ? (
            <Check className="w-3.5 h-3.5" />
          ) : (
            <Play className="w-3.5 h-3.5 stroke-[1.7]" />
          )}
        </div>
      </button>
    );
  };

  return (
    <div
      ref={containerRef}
      className="relative inline-flex items-center gap-1 shrink-0"
      role="region"
      aria-label="Música da galeria"
    >
      <button
        type="button"
        onClick={player.onTogglePlay}
        title={player.isPlaying ? `Pausar: ${player.trackTitle}` : `Ouvir: ${player.trackTitle}`}
        aria-label={player.isPlaying ? 'Pausar música da galeria' : 'Tocar música da galeria'}
        className="inline-flex items-center gap-1.5 p-1.5 opacity-80 hover:opacity-100 transition-opacity cursor-pointer"
      >
        {player.isLoading ? (
          <Loader2 className="w-[14px] h-[14px] animate-spin shrink-0" />
        ) : player.isPlaying ? (
          <Pause className="w-[14px] h-[14px] stroke-[1.6] fill-current shrink-0" />
        ) : (
          <Music2 className="w-[15px] h-[15px] stroke-[1.6] shrink-0" />
        )}
        {!compact && (
          <span className="hidden lg:inline text-[12px] font-normal tracking-tight max-w-[110px] truncate">
            {player.trackTitle || 'Música'}
          </span>
        )}
      </button>

      {/* Lupa de busca de música dentro do player */}
      <button
        type="button"
        onClick={() => setSearchOpen((v) => !v)}
        title="Buscar música"
        aria-label="Buscar música"
        aria-expanded={searchOpen}
        className={`inline-flex p-1 transition-opacity cursor-pointer ${
          searchOpen ? 'opacity-100' : 'opacity-65 hover:opacity-100'
        }`}
      >
        <Search className="w-[13.5px] h-[13.5px] stroke-[1.7]" />
      </button>

      {player.isPlaying && player.hasMultipleTracks && (
        <button
          type="button"
          onClick={player.onNextTrack}
          title="Próxima música"
          aria-label="Próxima música"
          className="hidden sm:inline-flex p-1 opacity-65 hover:opacity-100 transition-opacity cursor-pointer"
        >
          <SkipForward className="w-[13px] h-[13px] stroke-[1.6]" />
        </button>
      )}

      {player.isPlaying && (
        <button
          type="button"
          onClick={player.onToggleMute}
          title={player.isMuted ? 'Ativar som' : 'Silenciar'}
          aria-label={player.isMuted ? 'Ativar som' : 'Silenciar'}
          className="hidden sm:inline-flex p-1 opacity-65 hover:opacity-100 transition-opacity cursor-pointer"
        >
          {player.isMuted ? (
            <VolumeX className="w-[14px] h-[14px] stroke-[1.5]" />
          ) : (
            <Volume2 className="w-[14px] h-[14px] stroke-[1.5]" />
          )}
        </button>
      )}

      {searchOpen && (
        <div
          style={mobileTop !== null ? { top: `${mobileTop}px` } : undefined}
          className={`fixed left-3 right-3 sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:w-[300px] rounded-xl border shadow-xl z-50 overflow-hidden text-left ${
            isDark
              ? 'bg-zinc-900 border-white/15 text-white'
              : 'bg-white border-zinc-200 text-zinc-900'
          }`}
        >
          <div
            className={`flex items-center gap-2 px-3 py-2.5 border-b ${
              isDark ? 'border-white/10' : 'border-zinc-100'
            }`}
          >
            {isSearching ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin opacity-60 shrink-0" />
            ) : (
              <Search className="w-3.5 h-3.5 opacity-50 shrink-0" />
            )}
            <input
              ref={inputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar música ou artista..."
              aria-label="Campo de busca de música"
              className="w-full text-[12px] bg-transparent focus:outline-none placeholder:opacity-45"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSearchResults([]);
                  setHasSearched(false);
                }}
                aria-label="Limpar busca de música"
                className="opacity-50 hover:opacity-100 cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Fechar busca de música"
                className="opacity-45 hover:opacity-100 cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div
            className={`max-h-[280px] overflow-y-auto divide-y ${
              isDark ? 'divide-white/5' : 'divide-zinc-100'
            }`}
          >
            {isQueryActive ? (
              isSearching && searchResults.length === 0 ? (
                <div className="px-3 py-5 text-center text-[12px] opacity-55 flex items-center justify-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Buscando músicas...</span>
                </div>
              ) : searchResults.length > 0 ? (
                searchResults.map((track) => renderTrackRow(track, true))
              ) : hasSearched ? (
                <div className="px-3 py-5 text-center text-[12px] opacity-55">
                  Nenhuma música encontrada para “{searchQuery.trim()}”.
                </div>
              ) : null
            ) : (
              <>
                {player.playlist.length > 0 && (
                  <div>
                    <div className="px-3 pt-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider opacity-45">
                      Na galeria
                    </div>
                    {player.playlist.map((track) => renderTrackRow(track, false))}
                  </div>
                )}
                {displayedSuggestions.length > 0 && (
                  <div>
                    <div className="px-3 pt-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider opacity-45">
                      Sugeridas
                    </div>
                    {displayedSuggestions.slice(0, 8).map((track) => renderTrackRow(track, true))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
