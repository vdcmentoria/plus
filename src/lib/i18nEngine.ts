export interface SupportedLanguage {
  code: string;
  label: string;
  nativeLabel: string;
  flag: string;
  shortCode: string;
  rtl?: boolean;
}

export const SUPPORTED_LANGUAGES: SupportedLanguage[] = [
  { code: 'pt', label: 'Português', nativeLabel: 'Português', flag: '🇧🇷', shortCode: 'PT' },
  { code: 'en', label: 'Inglês', nativeLabel: 'English', flag: '🇺🇸', shortCode: 'EN' },
  { code: 'es', label: 'Espanhol', nativeLabel: 'Español', flag: '🇪🇸', shortCode: 'ES' },
  { code: 'fr', label: 'Francês', nativeLabel: 'Français', flag: '🇫🇷', shortCode: 'FR' },
  { code: 'it', label: 'Italiano', nativeLabel: 'Italiano', flag: '🇮🇹', shortCode: 'IT' },
  { code: 'de', label: 'Alemão', nativeLabel: 'Deutsch', flag: '🇩🇪', shortCode: 'DE' },
  { code: 'nl', label: 'Holandês', nativeLabel: 'Nederlands', flag: '🇳🇱', shortCode: 'NL' },
  { code: 'ja', label: 'Japonês', nativeLabel: '日本語', flag: '🇯🇵', shortCode: 'JA' },
  { code: 'ko', label: 'Coreano', nativeLabel: '한국어', flag: '🇰🇷', shortCode: 'KO' },
  { code: 'zh-CN', label: 'Chinês (Simpl.)', nativeLabel: '简体中文', flag: '🇨🇳', shortCode: 'ZH' },
  { code: 'zh-TW', label: 'Chinês (Trad.)', nativeLabel: '繁體中文', flag: '🇹🇼', shortCode: 'TW' },
  { code: 'ru', label: 'Russo', nativeLabel: 'Русский', flag: '🇷🇺', shortCode: 'RU' },
  { code: 'pl', label: 'Polonês', nativeLabel: 'Polski', flag: '🇵🇱', shortCode: 'PL' },
  { code: 'tr', label: 'Turco', nativeLabel: 'Türkçe', flag: '🇹🇷', shortCode: 'TR' },
  { code: 'ar', label: 'Árabe', nativeLabel: 'العربية', flag: '🇸🇦', shortCode: 'AR', rtl: true },
  { code: 'he', label: 'Hebraico', nativeLabel: 'עברית', flag: '🇮🇱', shortCode: 'HE', rtl: true },
  { code: 'sv', label: 'Sueco', nativeLabel: 'Svenska', flag: '🇸🇪', shortCode: 'SV' },
  { code: 'no', label: 'Norueguês', nativeLabel: 'Norsk', flag: '🇳🇴', shortCode: 'NO' },
  { code: 'da', label: 'Dinamarquês', nativeLabel: 'Dansk', flag: '🇩🇰', shortCode: 'DA' },
  { code: 'fi', label: 'Finlandês', nativeLabel: 'Suomi', flag: '🇫🇮', shortCode: 'FI' },
  { code: 'el', label: 'Grego', nativeLabel: 'Ελληνικά', flag: '🇬🇷', shortCode: 'EL' },
  { code: 'ro', label: 'Romeno', nativeLabel: 'Română', flag: '🇷🇴', shortCode: 'RO' },
  { code: 'cs', label: 'Tcheco', nativeLabel: 'Čeština', flag: '🇨🇿', shortCode: 'CS' },
  { code: 'hu', label: 'Húngaro', nativeLabel: 'Magyar', flag: '🇭🇺', shortCode: 'HU' },
  { code: 'uk', label: 'Ucraniano', nativeLabel: 'Українська', flag: '🇺🇦', shortCode: 'UK' },
  { code: 'id', label: 'Indonésio', nativeLabel: 'Bahasa Indonesia', flag: '🇮🇩', shortCode: 'ID' },
  { code: 'th', label: 'Tailandês', nativeLabel: 'ไทย', flag: '🇹🇭', shortCode: 'TH' },
  { code: 'vi', label: 'Vietnamita', nativeLabel: 'Tiếng Việt', flag: '🇻🇳', shortCode: 'VI' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी', flag: '🇮🇳', shortCode: 'HI' },
];

export const LANGUAGE_MAP = new Map<string, SupportedLanguage>(
  SUPPORTED_LANGUAGES.map((l) => [l.code, l])
);

export const SOURCE_LANG = 'pt';
export const MANUAL_LANG_STORAGE_KEY = 'frameplus_lang_manual';
export const DETECTED_GEO_CACHE_KEY = 'frameplus_geo_lang_v1';
const TRANSLATION_STORAGE_PREFIX = 'frameplus_tr_cache_v3_';
const LEGACY_TRANSLATION_PREFIXES = ['frameplus_tr_cache_v1_', 'frameplus_tr_cache_v2_'];

// Instant 0ms dictionary for high-frequency navigation and gallery strings
const INSTANT_DICTIONARY: Record<string, Record<string, string>> = {
  en: {
    'Início': 'Home',
    'INÍCIO': 'HOME',
    'Planos': 'Plans',
    'PLANOS': 'PLANS',
    'Coleções': 'Collections',
    'COLEÇÕES': 'COLLECTIONS',
    'Site': 'Website',
    'SITE': 'WEBSITE',
    'Link na Bio': 'Link in Bio',
    'LINK NA BIO': 'LINK IN BIO',
    'Fotos': 'Photos',
    'Vídeos': 'Videos',
    'Favoritos': 'Favorites',
    'Todas': 'All',
    'Baixar': 'Download',
    'Baixar Tudo': 'Download All',
    'Compartilhar': 'Share',
    'Entrar': 'Sign in',
    'Sair': 'Sign out',
    'Cancelar': 'Cancel',
    'Salvar': 'Save',
    'Fechar': 'Close',
    'Voltar': 'Back',
    'Continuar': 'Continue',
    'Buscar': 'Search',
    'Configurações': 'Settings',
    'Loja': 'Store',
    'Álbum': 'Album',
    'Fotolivro': 'Photobook',
    'Privacidade': 'Privacy',
    'Design da Capa': 'Cover Design',
    'Layout': 'Layout',
    'Seleção do Cliente': 'Client Selection',
    'Ver Galeria': 'View Gallery',
    'Adquiridas': 'Purchased',
    'Selecionar': 'Select',
    'Selecionada': 'Selected',
    'Exportar': 'Export',
    'Atualizar': 'Refresh',
    'Menu': 'Menu',
    'Rascunho': 'Draft',
    'Público': 'Public',
    'Privado': 'Private',
    'Suas Coleções': 'Your Collections',
    'Links': 'Links',
    'Cards': 'Cards',
    'Desktop': 'Desktop',
    'Celular': 'Mobile',
    'Download': 'Download',
    'Slideshow': 'Slideshow',
    'Admin (Vitalício)': 'Admin (Lifetime)',
  },
  es: {
    'Início': 'Inicio',
    'INÍCIO': 'INICIO',
    'Planos': 'Planes',
    'PLANOS': 'PLANES',
    'Coleções': 'Colecciones',
    'COLEÇÕES': 'COLECCIONES',
    'Site': 'Sitio web',
    'SITE': 'SITIO WEB',
    'Link na Bio': 'Enlace en Bio',
    'LINK NA BIO': 'ENLACE EN BIO',
    'Fotos': 'Fotos',
    'Vídeos': 'Videos',
    'Favoritos': 'Favoritos',
    'Todas': 'Todas',
    'Baixar': 'Descargar',
    'Baixar Tudo': 'Descargar todo',
    'Compartilhar': 'Compartir',
    'Entrar': 'Iniciar sesión',
    'Sair': 'Salir',
    'Cancelar': 'Cancelar',
    'Salvar': 'Guardar',
    'Fechar': 'Cerrar',
    'Voltar': 'Volver',
    'Continuar': 'Continuar',
    'Buscar': 'Buscar',
    'Configurações': 'Configuración',
    'Loja': 'Tienda',
    'Álbum': 'Álbum',
    'Fotolivro': 'Fotolibro',
    'Privacidade': 'Privacidad',
    'Design da Capa': 'Diseño de portada',
    'Layout': 'Diseño',
    'Seleção do Cliente': 'Selección del cliente',
    'Ver Galeria': 'Ver galería',
    'Adquiridas': 'Compradas',
    'Selecionar': 'Seleccionar',
    'Selecionada': 'Seleccionada',
    'Exportar': 'Exportar',
    'Atualizar': 'Actualizar',
    'Menu': 'Menú',
    'Rascunho': 'Borrador',
    'Público': 'Público',
    'Privado': 'Privado',
    'Suas Coleções': 'Tus colecciones',
    'Links': 'Enlaces',
    'Cards': 'Tarjetas',
    'Desktop': 'Escritorio',
    'Celular': 'Móvil',
    'Download': 'Descargar',
    'Slideshow': 'Presentación',
    'Admin (Vitalício)': 'Admin (De por vida)',
  },
  fr: {
    'Início': 'Accueil',
    'INÍCIO': 'ACCUEIL',
    'Planos': 'Forfaits',
    'PLANOS': 'FORFAITS',
    'Coleções': 'Collections',
    'COLEÇÕES': 'COLLECTIONS',
    'Site': 'Site web',
    'SITE': 'SITE WEB',
    'Link na Bio': 'Lien en Bio',
    'LINK NA BIO': 'LIEN EN BIO',
    'Fotos': 'Photos',
    'Vídeos': 'Vidéos',
    'Favoritos': 'Favoris',
    'Todas': 'Toutes',
    'Baixar': 'Télécharger',
    'Baixar Tudo': 'Tout télécharger',
    'Compartilhar': 'Partager',
    'Entrar': 'Se connecter',
    'Sair': 'Déconnexion',
    'Cancelar': 'Annuler',
    'Salvar': 'Enregistrer',
    'Fechar': 'Fermer',
    'Voltar': 'Retour',
    'Continuar': 'Continuer',
    'Buscar': 'Rechercher',
    'Configurações': 'Paramètres',
    'Loja': 'Boutique',
    'Álbum': 'Album',
    'Fotolivro': 'Livre photo',
    'Privacidade': 'Confidentialité',
    'Design da Capa': 'Design de couverture',
    'Layout': 'Mise en page',
    'Seleção do Cliente': 'Sélection du client',
    'Ver Galeria': 'Voir la galerie',
    'Adquiridas': 'Achetées',
    'Selecionar': 'Sélectionner',
    'Selecionada': 'Sélectionnée',
    'Exportar': 'Exporter',
    'Atualizar': 'Actualiser',
    'Menu': 'Menu',
    'Rascunho': 'Brouillon',
    'Público': 'Public',
    'Privado': 'Privé',
    'Suas Coleções': 'Vos collections',
    'Links': 'Liens',
    'Cards': 'Cartes',
    'Desktop': 'Ordinateur',
    'Celular': 'Mobile',
    'Download': 'Télécharger',
    'Slideshow': 'Diaporama',
    'Admin (Vitalício)': 'Admin (À vie)',
  },
  it: {
    'Início': 'Home',
    'INÍCIO': 'HOME',
    'Planos': 'Piani',
    'PLANOS': 'PIANI',
    'Coleções': 'Collezioni',
    'COLEÇÕES': 'COLLEZIONI',
    'Site': 'Sito web',
    'SITE': 'SITO WEB',
    'Link na Bio': 'Link in Bio',
    'LINK NA BIO': 'LINK IN BIO',
    'Fotos': 'Foto',
    'Vídeos': 'Video',
    'Favoritos': 'Preferiti',
    'Todas': 'Tutte',
    'Baixar': 'Scarica',
    'Baixar Tudo': 'Scarica tutto',
    'Compartilhar': 'Condividi',
    'Entrar': 'Accedi',
    'Sair': 'Esci',
    'Cancelar': 'Annulla',
    'Salvar': 'Salva',
    'Fechar': 'Chiudi',
    'Voltar': 'Indietro',
    'Continuar': 'Continua',
    'Buscar': 'Cerca',
    'Configurações': 'Impostazioni',
    'Loja': 'Negozio',
    'Álbum': 'Album',
    'Fotolivro': 'Fotolibro',
    'Privacidade': 'Privacy',
    'Design da Capa': 'Design copertina',
    'Layout': 'Layout',
    'Seleção do Cliente': 'Selezione cliente',
    'Ver Galeria': 'Vedi galleria',
    'Adquiridas': 'Acquistate',
    'Selecionar': 'Seleziona',
    'Selecionada': 'Selezionata',
    'Exportar': 'Esporta',
    'Atualizar': 'Aggiorna',
    'Menu': 'Menu',
    'Rascunho': 'Bozza',
    'Público': 'Pubblico',
    'Privado': 'Privato',
    'Suas Coleções': 'Le tue collezioni',
    'Links': 'Link',
    'Cards': 'Schede',
    'Desktop': 'Desktop',
    'Celular': 'Cellulare',
    'Download': 'Scarica',
    'Slideshow': 'Presentazione',
    'Admin (Vitalício)': 'Admin (A vita)',
  },
  de: {
    'Início': 'Start',
    'INÍCIO': 'START',
    'Planos': 'Pläne',
    'PLANOS': 'PLÄNE',
    'Coleções': 'Sammlungen',
    'COLEÇÕES': 'SAMMLUNGEN',
    'Site': 'Website',
    'SITE': 'WEBSITE',
    'Link na Bio': 'Link in Bio',
    'LINK NA BIO': 'LINK IN BIO',
    'Fotos': 'Fotos',
    'Vídeos': 'Videos',
    'Favoritos': 'Favoriten',
    'Todas': 'Alle',
    'Baixar': 'Herunterladen',
    'Baixar Tudo': 'Alle herunterladen',
    'Compartilhar': 'Teilen',
    'Entrar': 'Anmelden',
    'Sair': 'Abmelden',
    'Cancelar': 'Abbrechen',
    'Salvar': 'Speichern',
    'Fechar': 'Schließen',
    'Voltar': 'Zurück',
    'Continuar': 'Weiter',
    'Buscar': 'Suchen',
    'Configurações': 'Einstellungen',
    'Loja': 'Shop',
    'Álbum': 'Album',
    'Fotolivro': 'Fotobuch',
    'Privacidade': 'Datenschutz',
    'Design da Capa': 'Cover-Design',
    'Layout': 'Layout',
    'Seleção do Cliente': 'Kundenauswahl',
    'Ver Galeria': 'Galerie ansehen',
    'Adquiridas': 'Gekauft',
    'Selecionar': 'Auswählen',
    'Selecionada': 'Ausgewählt',
    'Exportar': 'Exportieren',
    'Atualizar': 'Aktualisieren',
    'Menu': 'Menü',
    'Rascunho': 'Entwurf',
    'Público': 'Öffentlich',
    'Privado': 'Privat',
    'Suas Coleções': 'Deine Sammlungen',
    'Links': 'Links',
    'Cards': 'Karten',
    'Desktop': 'Desktop',
    'Celular': 'Mobil',
    'Download': 'Herunterladen',
    'Slideshow': 'Diashow',
    'Admin (Vitalício)': 'Admin (Lebenslang)',
  },
};

const SKIP_TAGS = new Set([
  'SCRIPT',
  'STYLE',
  'NOSCRIPT',
  'TEXTAREA',
  'CODE',
  'PRE',
  'SVG',
  'PATH',
  'CIRCLE',
  'RECT',
  'LINE',
  'POLYLINE',
  'POLYGON',
  'CANVAS',
  'VIDEO',
  'AUDIO',
  'IFRAME',
]);

const TRANSLATABLE_ATTRS = ['placeholder', 'title', 'aria-label'] as const;

interface TrackedText {
  original: string;
  lastApplied: string;
}

const textNodeStore = new WeakMap<Text, TrackedText>();
const attrNodeStore = new WeakMap<Element, Record<string, TrackedText>>();
const memoryCacheByLang = new Map<string, Map<string, string>>();
const pendingPersistTimers = new Map<string, number>();

function getLangCache(lang: string): Map<string, string> {
  let cache = memoryCacheByLang.get(lang);
  if (cache) return cache;
  cache = new Map<string, string>();
  // Clean out legacy v1/v2 cache keys that may contain untranslated entries
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && LEGACY_TRANSLATION_PREFIXES.some((p) => k.startsWith(p))) keysToRemove.push(k);
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k));
  } catch {}
  try {
    const raw = localStorage.getItem(TRANSLATION_STORAGE_PREFIX + lang);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        for (const [k, v] of Object.entries(parsed)) {
          if (typeof v === 'string' && v.trim()) cache.set(k, v);
        }
      }
    }
  } catch {}
  const dict = INSTANT_DICTIONARY[lang];
  if (dict) {
    for (const [k, v] of Object.entries(dict)) {
      cache.set(k, v);
    }
  }
  memoryCacheByLang.set(lang, cache);
  return cache;
}

function schedulePersistLangCache(lang: string) {
  if (pendingPersistTimers.has(lang)) return;
  const timer = window.setTimeout(() => {
    pendingPersistTimers.delete(lang);
    const cache = memoryCacheByLang.get(lang);
    if (!cache) return;
    try {
      const entries = Array.from(cache.entries()).slice(-1800);
      localStorage.setItem(TRANSLATION_STORAGE_PREFIX + lang, JSON.stringify(Object.fromEntries(entries)));
    } catch {}
  }, 800);
  pendingPersistTimers.set(lang, timer);
}

function shouldSkipElement(el: Element | null): boolean {
  let cur: Element | null = el;
  while (cur) {
    if (SKIP_TAGS.has(cur.tagName)) return true;
    if (cur.getAttribute('translate') === 'no') return true;
    if (cur.getAttribute('data-no-translate') === 'true') return true;
    if (cur.classList?.contains('notranslate')) return true;
    if (cur.getAttribute('contenteditable') === 'true') return true;
    cur = cur.parentElement;
  }
  return false;
}

const PRESERVED_SHORT_CODES = new Set([
  'PT', 'EN', 'ES', 'FR', 'IT', 'DE', 'NL', 'JA', 'KO', 'ZH', 'TW', 'RU', 'PL', 'TR', 'AR', 'HE',
  'SV', 'NO', 'DA', 'FI', 'EL', 'RO', 'CS', 'HU', 'UK', 'ID', 'TH', 'VI', 'HI',
  'HD', '4K', '8K', 'DPI', 'PIX', 'CPF', 'JPG', 'PNG', 'GIF', 'SVG', 'RAW', 'CR2', 'CR3', 'NEF', 'ARW', 'DNG',
  'MP4', 'MOV', 'PDF', 'ZIP', 'XMP', 'TXT', 'CSV', 'URL', 'API', 'SEO', 'GEO', 'PRO', 'VIP', 'OK',
  'KB', 'MB', 'GB', 'TB', 'PX', 'MM', 'CM', 'MS', 'BR', 'US',
]);

function shouldSkipTextContent(trimmed: string): boolean {
  if (!trimmed || trimmed.length < 2) return true;
  if (trimmed.length > 1200) return true;
  // Pure numbers, prices, timestamps, dimensions, ratios
  if (/^[\d\s.,:/+%$€£¥R$#°×x•·\-–—()\[\]|!]+$/i.test(trimmed)) return true;
  // Emails or URLs
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return true;
  if (/^(https?:\/\/|www\.|\/api\/|\/\?gallery=)/i.test(trimmed)) return true;
  // File names (e.g., IMG_0012.JPG, DSC_1234.CR2, foto.webp)
  if (/^[^\s]+\.(jpg|jpeg|png|webp|gif|svg|heic|raw|cr2|cr3|nef|arw|dng|mp4|mov|avi|pdf|zip|xmp|txt|csv)$/i.test(trimmed)) return true;
  // Known language/unit/file codes only (do NOT skip real short words like SIM, VER, COR, DIA, ANO)
  if (PRESERVED_SHORT_CODES.has(trimmed.toUpperCase()) && trimmed === trimmed.toUpperCase()) return true;
  // Pure brand tokens
  if (/^(Frame\+|FramePro|Google Drive|YouTube|Vimeo|Instagram|WhatsApp|Lightroom|Adobe Lightroom)$/i.test(trimmed)) return true;
  // Must contain at least one letter
  if (!/\p{L}/u.test(trimmed)) return true;
  return false;
}

function splitWhitespace(raw: string): { lead: string; core: string; trail: string } {
  const match = raw.match(/^(\s*)([\s\S]*?)(\s*)$/);
  if (!match) return { lead: '', core: raw, trail: '' };
  return { lead: match[1], core: match[2], trail: match[3] };
}

class FullPageTranslationController {
  private activeLang: string = SOURCE_LANG;
  private observer: MutationObserver | null = null;
  private flushTimer: number | null = null;
  private sweepTimers: number[] = [];
  private isApplying = false;
  private inFlightTexts = new Set<string>();
  private queuedTexts = new Set<string>();
  private batchQueue: Array<{ lang: string; texts: string[] }> = [];
  private activeRequests = new Set<AbortController>();
  private retryAfterMap = new Map<string, number>();
  private retryCountMap = new Map<string, number>();
  private originalDocTitle: string | null = null;
  private lastAppliedDocTitle: string | null = null;
  private onBusyChange: ((busy: boolean) => void) | null = null;
  private readonly MAX_CLIENT_CONCURRENCY = 2;
  private readonly MAX_RETRIES = 3;

  setBusyListener(fn: ((busy: boolean) => void) | null) {
    this.onBusyChange = fn;
  }

  private notifyBusy() {
    this.onBusyChange?.(this.activeRequests.size > 0 || this.batchQueue.length > 0);
  }

  private abortAllActiveRequests() {
    this.activeRequests.forEach((ctrl) => {
      try {
        ctrl.abort();
      } catch {}
    });
    this.activeRequests.clear();
    this.batchQueue = [];
    this.queuedTexts.clear();
    this.inFlightTexts.clear();
    this.notifyBusy();
  }

  getActiveLang(): string {
    return this.activeLang;
  }

  private clearSweepTimers() {
    this.sweepTimers.forEach((id) => window.clearTimeout(id));
    this.sweepTimers = [];
  }

  applyLanguage(targetLang: string) {
    const clean = LANGUAGE_MAP.has(targetLang) ? targetLang : SOURCE_LANG;
    const langMeta = LANGUAGE_MAP.get(clean);
    this.clearSweepTimers();
    if (clean !== this.activeLang) {
      this.abortAllActiveRequests();
      this.retryAfterMap.clear();
      this.retryCountMap.clear();
    }
    this.activeLang = clean;

    if (typeof document !== 'undefined') {
      document.documentElement.lang = clean;
      document.documentElement.dir = langMeta?.rtl ? 'rtl' : 'ltr';
    }

    if (clean === SOURCE_LANG) {
      this.stopObserver();
      this.abortAllActiveRequests();
      this.restoreAllOriginalTexts();
      return;
    }

    this.translateSubtree(document.body);
    this.startObserver();

    // Follow-up sweeps catch asynchronously hydrated/animated sections (tabs, builders, galleries)
    this.sweepTimers.push(
      window.setTimeout(() => {
        if (this.activeLang === clean) this.translateSubtree(document.body);
      }, 350),
      window.setTimeout(() => {
        if (this.activeLang === clean) this.translateSubtree(document.body);
      }, 1200)
    );
  }

  private startObserver() {
    if (typeof MutationObserver === 'undefined' || this.observer) return;
    this.observer = new MutationObserver((mutations) => {
      if (this.isApplying || this.activeLang === SOURCE_LANG) return;
      let needsFlush = false;
      for (const m of mutations) {
        if (m.type === 'childList' && m.addedNodes.length > 0) {
          needsFlush = true;
          break;
        }
        if (m.type === 'characterData' && m.target.nodeType === Node.TEXT_NODE) {
          const textNode = m.target as Text;
          const tracked = textNodeStore.get(textNode);
          if (!tracked || textNode.nodeValue !== tracked.lastApplied) {
            needsFlush = true;
            break;
          }
        }
        if (m.type === 'attributes' && m.target instanceof Element) {
          needsFlush = true;
          break;
        }
      }
      if (needsFlush) {
        this.scheduleFlush();
      }
    });
    this.observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['placeholder', 'title', 'aria-label'],
    });
  }

  private stopObserver() {
    this.clearSweepTimers();
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
    if (this.flushTimer !== null) {
      window.clearTimeout(this.flushTimer);
      this.flushTimer = null;
    }
  }

  private scheduleFlush() {
    if (this.flushTimer !== null) return;
    this.flushTimer = window.setTimeout(() => {
      this.flushTimer = null;
      if (this.activeLang !== SOURCE_LANG) {
        this.translateSubtree(document.body);
      }
    }, 90);
  }

  private restoreAllOriginalTexts() {
    if (!document.body) return;
    this.isApplying = true;
    try {
      if (this.originalDocTitle && document.title === this.lastAppliedDocTitle) {
        document.title = this.originalDocTitle;
        this.lastAppliedDocTitle = this.originalDocTitle;
      }
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let node: Node | null;
      while ((node = walker.nextNode())) {
        const textNode = node as Text;
        const tracked = textNodeStore.get(textNode);
        if (tracked && textNode.nodeValue === tracked.lastApplied) {
          textNode.nodeValue = tracked.original;
          tracked.lastApplied = tracked.original;
        }
      }
      const elements = document.body.querySelectorAll('[placeholder],[title],[aria-label]');
      elements.forEach((el) => {
        const map = attrNodeStore.get(el);
        if (!map) return;
        for (const attr of TRANSLATABLE_ATTRS) {
          const tracked = map[attr];
          if (tracked && el.getAttribute(attr) === tracked.lastApplied) {
            el.setAttribute(attr, tracked.original);
            tracked.lastApplied = tracked.original;
          }
        }
      });
    } finally {
      this.isApplying = false;
    }
  }

  private translateSubtree(root: Node | null) {
    if (!root || this.activeLang === SOURCE_LANG) return;
    const lang = this.activeLang;
    const cache = getLangCache(lang);
    const missingPriority = new Map<string, number>();
    const markMissing = (text: string, el: Element | null) => {
      let score = 1;
      if (el) {
        try {
          const rect = el.getBoundingClientRect();
          if (rect.width > 0 && rect.height > 0 && rect.bottom >= 0 && rect.top <= (window.innerHeight || 900) + 120) {
            score = 0; // Visible in or near viewport -> translate first!
          }
        } catch {}
      }
      const prev = missingPriority.get(text);
      if (prev === undefined || score < prev) {
        missingPriority.set(text, score);
      }
    };

    this.isApplying = true;
    try {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      let node: Node | null;
      while ((node = walker.nextNode())) {
        const textNode = node as Text;
        const parent = textNode.parentElement;
        if (!parent || shouldSkipElement(parent)) continue;

        const currentVal = textNode.nodeValue ?? '';
        const tracked = textNodeStore.get(textNode);

        let originalVal: string;
        if (!tracked) {
          originalVal = currentVal;
          textNodeStore.set(textNode, { original: originalVal, lastApplied: currentVal });
        } else if (currentVal !== tracked.lastApplied) {
          // React updated this node's text to a fresh value
          originalVal = currentVal;
          tracked.original = originalVal;
          tracked.lastApplied = currentVal;
        } else {
          originalVal = tracked.original;
        }

        const { lead, core, trail } = splitWhitespace(originalVal);
        if (shouldSkipTextContent(core)) continue;

        const cached = cache.get(core);
        if (cached !== undefined) {
          const applied = `${lead}${cached}${trail}`;
          if (textNode.nodeValue !== applied) {
            textNode.nodeValue = applied;
          }
          const t = textNodeStore.get(textNode);
          if (t) t.lastApplied = applied;
        } else {
          markMissing(core, parent);
        }
      }

      if (root instanceof Element || root === document.body) {
        const scope = root as Element;
        const attrEls = scope.querySelectorAll('[placeholder],[title],[aria-label]');
        attrEls.forEach((el) => {
          if (shouldSkipElement(el)) return;
          let map = attrNodeStore.get(el);
          for (const attr of TRANSLATABLE_ATTRS) {
            const val = el.getAttribute(attr);
            if (!val) continue;
            if (!map) {
              map = {};
              attrNodeStore.set(el, map);
            }
            const tracked = map[attr];
            let originalVal: string;
            if (!tracked) {
              originalVal = val;
              map[attr] = { original: originalVal, lastApplied: val };
            } else if (val !== tracked.lastApplied) {
              originalVal = val;
              tracked.original = originalVal;
              tracked.lastApplied = val;
            } else {
              originalVal = tracked.original;
            }

            const { lead, core, trail } = splitWhitespace(originalVal);
            if (shouldSkipTextContent(core)) continue;

            const cached = cache.get(core);
            if (cached !== undefined) {
              const applied = `${lead}${cached}${trail}`;
              if (el.getAttribute(attr) !== applied) {
                el.setAttribute(attr, applied);
              }
              map[attr].lastApplied = applied;
            } else {
              markMissing(core, el);
            }
          }
        });
      }
      // Translate document.title too (apply immediately if cached, or enqueue for fetch)
      const currentTitle = document.title;
      if (currentTitle) {
        if (this.originalDocTitle === null || currentTitle !== this.lastAppliedDocTitle) {
          this.originalDocTitle = currentTitle;
        }
        const titleTrim = this.originalDocTitle.trim();
        if (!shouldSkipTextContent(titleTrim)) {
          const cachedTitle = cache.get(titleTrim);
          if (cachedTitle !== undefined) {
            if (document.title !== cachedTitle) {
              document.title = cachedTitle;
            }
            this.lastAppliedDocTitle = cachedTitle;
          } else {
            markMissing(titleTrim, null);
          }
        }
      }
    } finally {
      this.isApplying = false;
    }

    if (missingPriority.size === 0) return;
    const now = Date.now();
    const toFetch = Array.from(missingPriority.entries())
      .filter(([t]) => {
        const key = `${lang}|${t}`;
        if (this.inFlightTexts.has(key) || this.queuedTexts.has(key)) return false;
        const retries = this.retryCountMap.get(key) || 0;
        if (retries >= this.MAX_RETRIES) return false;
        const retryAt = this.retryAfterMap.get(key) || 0;
        return now >= retryAt;
      })
      .sort((a, b) => a[1] - b[1])
      .map(([t]) => t);
    if (toFetch.length === 0) return;

    const BATCH_SIZE = 60;
    for (let i = 0; i < toFetch.length; i += BATCH_SIZE) {
      const slice = toFetch.slice(i, i + BATCH_SIZE);
      slice.forEach((t) => this.queuedTexts.add(`${lang}|${t}`));
      this.batchQueue.push({ lang, texts: slice });
    }
    this.notifyBusy();
    this.pumpQueue();
  }

  private scheduleRetry(lang: string, items: string[]) {
    let minDelay = Infinity;
    const now = Date.now();
    for (const orig of items) {
      const key = `${lang}|${orig}`;
      const nextCount = (this.retryCountMap.get(key) || 0) + 1;
      this.retryCountMap.set(key, nextCount);
      if (nextCount < this.MAX_RETRIES) {
        const delay = nextCount === 1 ? 2500 : nextCount === 2 ? 6000 : 15000;
        this.retryAfterMap.set(key, now + delay);
        if (delay < minDelay) minDelay = delay;
      }
    }
    if (Number.isFinite(minDelay)) {
      this.sweepTimers.push(
        window.setTimeout(() => {
          if (this.activeLang === lang) this.translateSubtree(document.body);
        }, minDelay + 150)
      );
    }
  }

  private applyCacheToLiveDom(lang: string, cache: Map<string, string>) {
    if (this.activeLang !== lang || !document.body) return;
    this.isApplying = true;
    try {
      if (this.originalDocTitle) {
        const cachedTitle = cache.get(this.originalDocTitle.trim());
        if (cachedTitle !== undefined && document.title !== cachedTitle) {
          document.title = cachedTitle;
          this.lastAppliedDocTitle = cachedTitle;
        }
      }
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let node: Node | null;
      while ((node = walker.nextNode())) {
        const textNode = node as Text;
        const parent = textNode.parentElement;
        if (!parent || shouldSkipElement(parent)) continue;
        const tracked = textNodeStore.get(textNode);
        const originalVal =
          tracked && textNode.nodeValue === tracked.lastApplied
            ? tracked.original
            : (textNode.nodeValue ?? '');
        const { lead, core, trail } = splitWhitespace(originalVal);
        if (shouldSkipTextContent(core)) continue;
        const trans = cache.get(core);
        if (trans === undefined) continue;
        const applied = `${lead}${trans}${trail}`;
        if (textNode.nodeValue !== applied) {
          textNode.nodeValue = applied;
        }
        if (tracked) {
          tracked.original = originalVal;
          tracked.lastApplied = applied;
        } else {
          textNodeStore.set(textNode, { original: originalVal, lastApplied: applied });
        }
      }
      const attrEls = document.body.querySelectorAll('[placeholder],[title],[aria-label]');
      attrEls.forEach((el) => {
        if (shouldSkipElement(el)) return;
        let map = attrNodeStore.get(el);
        for (const attr of TRANSLATABLE_ATTRS) {
          const currentAttr = el.getAttribute(attr);
          if (!currentAttr) continue;
          if (!map) {
            map = {};
            attrNodeStore.set(el, map);
          }
          const tracked = map[attr];
          const originalVal =
            tracked && currentAttr === tracked.lastApplied
              ? tracked.original
              : currentAttr;
          const { lead, core, trail } = splitWhitespace(originalVal);
          if (shouldSkipTextContent(core)) continue;
          const trans = cache.get(core);
          if (trans === undefined) continue;
          const applied = `${lead}${trans}${trail}`;
          if (currentAttr !== applied) {
            el.setAttribute(attr, applied);
          }
          if (tracked) {
            tracked.original = originalVal;
            tracked.lastApplied = applied;
          } else {
            map[attr] = { original: originalVal, lastApplied: applied };
          }
        }
      });
    } finally {
      this.isApplying = false;
    }
  }

  private pumpQueue() {
    while (this.activeRequests.size < this.MAX_CLIENT_CONCURRENCY && this.batchQueue.length > 0) {
      const job = this.batchQueue.shift()!;
      const { lang, texts: batch } = job;
      batch.forEach((t) => {
        const key = `${lang}|${t}`;
        this.queuedTexts.delete(key);
        this.inFlightTexts.add(key);
      });
      if (this.activeLang !== lang) {
        batch.forEach((t) => this.inFlightTexts.delete(`${lang}|${t}`));
        continue;
      }

      const controller = new AbortController();
      this.activeRequests.add(controller);
      this.notifyBusy();

      fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceLang: SOURCE_LANG,
          targetLang: lang,
          texts: batch,
        }),
        signal: controller.signal,
      })
        .then(async (r) => {
          if (!r.ok) return null;
          return r.json();
        })
        .then((data) => {
          if (controller.signal.aborted || this.activeLang !== lang) return;
          if (!data || !Array.isArray(data.translations)) {
            this.scheduleRetry(lang, batch);
            return;
          }
          const cache = getLangCache(lang);
          const failedFlags: boolean[] = Array.isArray(data.failed) ? data.failed : [];
          const failedItems: string[] = [];
          let cachedAny = false;
          for (let i = 0; i < batch.length; i++) {
            const orig = batch[i];
            if (failedFlags[i] === true) {
              failedItems.push(orig);
              continue;
            }
            const trans = typeof data.translations[i] === 'string' && data.translations[i].trim()
              ? data.translations[i]
              : '';
            if (trans) {
              cache.set(orig, trans);
              this.retryAfterMap.delete(`${lang}|${orig}`);
              this.retryCountMap.delete(`${lang}|${orig}`);
              cachedAny = true;
            }
          }
          if (cachedAny) {
            schedulePersistLangCache(lang);
            this.applyCacheToLiveDom(lang, cache);
          }
          if (failedItems.length > 0) {
            this.scheduleRetry(lang, failedItems);
          }
        })
        .catch(() => {
          if (controller.signal.aborted || this.activeLang !== lang) return;
          this.scheduleRetry(lang, batch);
        })
        .finally(() => {
          batch.forEach((t) => this.inFlightTexts.delete(`${lang}|${t}`));
          this.activeRequests.delete(controller);
          this.notifyBusy();
          this.pumpQueue();
        });
    }
  }
}

export const translationController = new FullPageTranslationController();

export interface DetectedGeoLanguage {
  countryCode: string;
  countryName: string;
  language: string;
  source: 'ip' | 'accept-language' | 'default';
}

export async function detectLanguageByIp(): Promise<DetectedGeoLanguage> {
  try {
    const cachedRaw = sessionStorage.getItem(DETECTED_GEO_CACHE_KEY);
    if (cachedRaw) {
      const parsed = JSON.parse(cachedRaw);
      if (parsed && typeof parsed.language === 'string' && LANGUAGE_MAP.has(parsed.language)) {
        return parsed as DetectedGeoLanguage;
      }
    }
  } catch {}

  try {
    const resp = await fetch('/api/geo/detect-language');
    if (resp.ok) {
      const data = await resp.json();
      const lang = LANGUAGE_MAP.has(data?.language) ? String(data.language) : SOURCE_LANG;
      const result: DetectedGeoLanguage = {
        countryCode: String(data?.countryCode || ''),
        countryName: String(data?.countryName || ''),
        language: lang,
        source: data?.source === 'ip' || data?.source === 'accept-language' ? data.source : 'default',
      };
      try {
        sessionStorage.setItem(DETECTED_GEO_CACHE_KEY, JSON.stringify(result));
      } catch {}
      return result;
    }
  } catch {}

  // Browser fallback
  const navLang = typeof navigator !== 'undefined' ? (navigator.language || '').toLowerCase() : '';
  const base = navLang.startsWith('zh-tw') || navLang.startsWith('zh-hk')
    ? 'zh-TW'
    : navLang.startsWith('zh')
      ? 'zh-CN'
      : navLang.split('-')[0];
  return {
    countryCode: '',
    countryName: '',
    language: LANGUAGE_MAP.has(base) ? base : SOURCE_LANG,
    source: 'default',
  };
}
