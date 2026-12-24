import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Globe, Loader2, MapPin, Search, X } from 'lucide-react';
import {
  DETECTED_GEO_CACHE_KEY,
  DetectedGeoLanguage,
  LANGUAGE_MAP,
  MANUAL_LANG_STORAGE_KEY,
  SOURCE_LANG,
  SUPPORTED_LANGUAGES,
  SupportedLanguage,
  detectLanguageByIp,
  translationController,
} from '../lib/i18nEngine';

interface LanguageContextValue {
  language: string;
  currentLanguage: SupportedLanguage;
  detectedGeo: DetectedGeoLanguage | null;
  isManualSelection: boolean;
  isTranslating: boolean;
  setLanguage: (code: string) => void;
  setForcedLanguage: (code: string | null) => void;
  resetToAutoDetect: () => Promise<void>;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function isInitialGalleryRoute(): boolean {
  try {
    const sp = new URLSearchParams(window.location.search);
    return Boolean(sp.get('gallery'));
  } catch {
    return false;
  }
}

function getInitialManualLanguage(): string | null {
  try {
    const sp = new URLSearchParams(window.location.search);
    const urlLang = sp.get('lang');
    if (urlLang && LANGUAGE_MAP.has(urlLang)) {
      return urlLang;
    }
  } catch {}
  try {
    const saved = localStorage.getItem(MANUAL_LANG_STORAGE_KEY);
    if (saved && LANGUAGE_MAP.has(saved)) {
      return saved;
    }
  } catch {}
  return null;
}

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [manualLang, setManualLang] = useState<string | null>(() => getInitialManualLanguage());
  const [language, setLanguageState] = useState<string>(() => getInitialManualLanguage() || SOURCE_LANG);
  const [forcedLanguage, setForcedLanguageState] = useState<string | null>(() =>
    isInitialGalleryRoute() ? SOURCE_LANG : null
  );
  const [detectedGeo, setDetectedGeo] = useState<DetectedGeoLanguage | null>(null);
  const [isTranslating, setIsTranslating] = useState(false);

  useEffect(() => {
    translationController.setBusyListener(setIsTranslating);
    return () => translationController.setBusyListener(null);
  }, []);

  const manualLangRef = useRef<string | null>(manualLang);
  manualLangRef.current = manualLang;
  const forcedLangRef = useRef<string | null>(forcedLanguage);
  forcedLangRef.current = forcedLanguage;

  // Detect visitor country/language via IP once on mount (skipped while locked to a gallery language)
  useEffect(() => {
    if (forcedLanguage !== null) return;
    let cancelled = false;
    detectLanguageByIp().then((geo) => {
      if (cancelled) return;
      setDetectedGeo(geo);
      if (!forcedLangRef.current && !manualLangRef.current && geo.language && LANGUAGE_MAP.has(geo.language)) {
        setLanguageState(geo.language);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [forcedLanguage]);

  const effectiveLanguage = forcedLanguage ?? language;

  // Apply active language across the entire DOM whenever it changes
  useEffect(() => {
    translationController.applyLanguage(effectiveLanguage);
  }, [effectiveLanguage]);

  const setLanguage = useCallback((code: string) => {
    if (!LANGUAGE_MAP.has(code)) return;
    try {
      localStorage.setItem(MANUAL_LANG_STORAGE_KEY, code);
    } catch {}
    setManualLang(code);
    setLanguageState(code);
  }, []);

  const setForcedLanguage = useCallback((code: string | null) => {
    if (code === null) {
      setForcedLanguageState(null);
      return;
    }
    const validCode = LANGUAGE_MAP.has(code) ? code : SOURCE_LANG;
    setForcedLanguageState(validCode);
  }, []);

  const resetToAutoDetect = useCallback(async () => {
    try {
      localStorage.removeItem(MANUAL_LANG_STORAGE_KEY);
      sessionStorage.removeItem(DETECTED_GEO_CACHE_KEY);
    } catch {}
    setManualLang(null);
    const geo = await detectLanguageByIp();
    setDetectedGeo(geo);
    setLanguageState(geo.language || SOURCE_LANG);
  }, []);

  const currentLanguage = useMemo(
    () => LANGUAGE_MAP.get(effectiveLanguage) || SUPPORTED_LANGUAGES[0],
    [effectiveLanguage]
  );

  const value = useMemo<LanguageContextValue>(
    () => ({
      language: effectiveLanguage,
      currentLanguage,
      detectedGeo,
      isManualSelection: Boolean(manualLang),
      isTranslating,
      setLanguage,
      setForcedLanguage,
      resetToAutoDetect,
    }),
    [effectiveLanguage, currentLanguage, detectedGeo, manualLang, isTranslating, setLanguage, setForcedLanguage, resetToAutoDetect]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    return {
      language: SOURCE_LANG,
      currentLanguage: SUPPORTED_LANGUAGES[0],
      detectedGeo: null,
      isManualSelection: false,
      isTranslating: false,
      setLanguage: () => {},
      setForcedLanguage: () => {},
      resetToAutoDetect: async () => {},
    };
  }
  return ctx;
}

interface LanguageSelectorProps {
  variant?: 'header' | 'floating';
  className?: string;
}

export const LanguageSelector: React.FC<LanguageSelectorProps> = ({
  variant = 'header',
  className = '',
}) => {
  const {
    language,
    currentLanguage,
    detectedGeo,
    isManualSelection,
    isTranslating,
    setLanguage,
    resetToAutoDetect,
  } = useLanguage();

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onKey);
    const t = window.setTimeout(() => inputRef.current?.focus(), 40);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onKey);
      window.clearTimeout(t);
    };
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return SUPPORTED_LANGUAGES;
    return SUPPORTED_LANGUAGES.filter(
      (l) =>
        l.nativeLabel.toLowerCase().includes(q) ||
        l.label.toLowerCase().includes(q) ||
        l.code.toLowerCase().includes(q) ||
        l.shortCode.toLowerCase().includes(q)
    );
  }, [query]);

  const detectedLangObj = detectedGeo?.language ? LANGUAGE_MAP.get(detectedGeo.language) : null;

  const isFloating = variant === 'floating';

  return (
    <div
      ref={wrapperRef}
      className={
        isFloating
          ? `fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-[max(1rem,env(safe-area-inset-left))] z-[180] ${className}`
          : `relative ${className}`
      }
    >
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          setQuery('');
        }}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Selecionar idioma"
        className={
          isFloating
            ? 'inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-white/85 dark:bg-zinc-900/85 hover:bg-white dark:hover:bg-zinc-900 text-gray-800 dark:text-zinc-100 border border-black/10 dark:border-white/15 shadow-lg backdrop-blur-md text-xs font-semibold transition-all active:scale-95 cursor-pointer'
            : 'inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl text-gray-600 hover:text-gray-900 hover:bg-gray-100 dark:text-zinc-300 dark:hover:text-white dark:hover:bg-zinc-800 transition-colors text-xs font-semibold cursor-pointer'
        }
      >
        {isTranslating ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin text-[#D05634] shrink-0" />
        ) : (
          <Globe className={isFloating ? 'w-3.5 h-3.5 text-[#D05634] shrink-0' : 'w-4 h-4 shrink-0'} />
        )}
        <span className="leading-none text-sm" aria-hidden="true">
          {currentLanguage.flag}
        </span>
        <span data-no-translate="true" className="tracking-wide uppercase">{currentLanguage.shortCode}</span>
        <ChevronDown
          className={`w-3 h-3 opacity-60 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className={
            isFloating
              ? 'absolute bottom-full left-0 mb-2 w-64 max-w-[calc(100vw-2rem)] rounded-2xl bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 shadow-2xl overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-150'
              : 'absolute right-0 top-full mt-2 w-64 max-w-[calc(100vw-1.5rem)] rounded-2xl bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 shadow-2xl overflow-hidden z-[10001] animate-in fade-in slide-in-from-top-2 duration-150'
          }
        >
          {/* Search Input */}
          <div className="p-2.5 border-b border-gray-100 dark:border-zinc-800">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar idioma..."
                className="w-full pl-8 pr-7 py-1.5 rounded-lg bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-xs text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-none focus:border-[#D05634]"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            {/* Auto-detect by IP status */}
            <button
              type="button"
              onClick={async () => {
                await resetToAutoDetect();
                setOpen(false);
              }}
              className="mt-2 w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-[11px] font-medium bg-[#FFF0EB]/70 dark:bg-[#D05634]/15 hover:bg-[#FFF0EB] dark:hover:bg-[#D05634]/25 text-[#b84a2b] dark:text-[#f2957a] transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-1.5 truncate">
                <MapPin className="w-3 h-3 shrink-0" />
                <span className="truncate">
                  {detectedLangObj
                    ? detectedGeo?.countryName
                      ? `Auto (IP: ${detectedGeo.countryName})`
                      : `Auto (${detectedLangObj.nativeLabel})`
                    : 'Detectar pelo meu IP'}
                </span>
              </span>
              {!isManualSelection && <Check className="w-3 h-3 shrink-0" />}
            </button>
          </div>

          {/* Language List */}
          <div className="max-h-64 overflow-y-auto p-1.5 space-y-0.5">
            {filtered.length === 0 ? (
              <div className="py-6 text-center text-xs text-gray-400">
                Nenhum idioma encontrado
              </div>
            ) : (
              filtered.map((item) => {
                const isActive = item.code === language;
                return (
                  <button
                    key={item.code}
                    type="button"
                    role="option"
                    aria-selected={isActive}
                    onClick={() => {
                      setLanguage(item.code);
                      setOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#D05634]/10 text-[#D05634] font-semibold'
                        : 'text-gray-700 dark:text-zinc-200 hover:bg-gray-100 dark:hover:bg-zinc-800'
                    }`}
                  >
                    <span data-no-translate="true" className="flex items-center gap-2.5 min-w-0">
                      <span className="text-base leading-none shrink-0" aria-hidden="true">
                        {item.flag}
                      </span>
                      <span className="truncate">{item.nativeLabel}</span>
                    </span>
                    <span data-no-translate="true" className="flex items-center gap-1.5 shrink-0">
                      <span className="text-[10px] font-medium opacity-50 uppercase">
                        {item.shortCode}
                      </span>
                      {isActive && <Check className="w-3.5 h-3.5 text-[#D05634]" />}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};
