import type { EditorialCategory, EditorialOrnamentId, EventNarrativeType } from '../../data/editorialCoverPresets';

export type AlbumFormat = 'square' | 'landscape' | 'portrait';

export type BorderStyle = 'Nenhuma' | 'Fina' | 'Média' | 'Grossa';
export type GapStyle = 'Sem espaço' | 'Fina' | 'Média' | 'Larga';

export type PhotoWeight = 1 | 2 | 3; // 1 = Normal, 2 = Destaque, 3 = Hero

export type CoverStyleId =
  | 'celso_editorial'
  | 'fine_art_mat'
  | 'arch_cameo'
  | 'split_duo'
  | 'vogue_masthead'
  | 'full_bleed_serif'
  | 'linen_monogram'
  | 'panoramic_wrap'
  | 'triptych_collage'
  | 'assinatura_script'
  // Celso Modeneze Identidades Collection
  | 'revista_empilhada'
  | 'vertical_monolith'
  | 'hollow_outline'
  | 'vinhedo_botanico'
  | 'caligrafia_ramo'
  | 'script_coracao'
  | 'etiqueta_editorial'
  | 'selo_circular'
  | 'brasao_diamante'
  | 'aneis_monograma'
  | 'lotus_minimal'
  | 'coroa_floral'
  | 'passaro_poetico'
  | 'selo_litoral'
  | 'familia_nuvem'
  | 'familia_coroa'
  | 'carimbo_destino'
  | 'aquarela_serif'
  // === Bespoke Reference Collection ===
  | 'mariana_bouquet_cover'
  | 'nicole_swash'
  | 'estela_lavender'
  | 'gabriela_olive'
  | 'ana_daniel_split'
  | 'ali_dan_mapa'
  | 'bernardo_starburst'
  | 'amanda_palms'
  | 'teodoro_tree'
  | 'mary_antonio_rose'
  | 'beta_samuel_arch'
  | 'sophia_wheat'
  | 'joao_balloon'
  | 'katiuce_lighthouse'
  | 'barbara_copperplate'
  | 'fd_chalk_seal'
  | 'isabella_mountains'
  | 'laura_yarn_heart'
  | 'melina_vine'
  | 'larissa_lotus';

export type CoverMaterial = 'linen' | 'leather' | 'velvet' | 'canvas' | 'matte';

export type CoverFoilColor = '#D4AF37' | '#E5E7EB' | '#B87333' | '#FFFFFF' | '#18181B' | '#F5E6CC';

export type CoverFontPairingId =
  | 'cormorant_montserrat'
  | 'playfair_plusjakarta'
  | 'cinzel_montserrat'
  | 'greatvibes_lora'
  | 'alexbrush_montserrat'
  | 'lora_dmsans'
  | 'bodoni_montserrat'
  | 'allura_montserrat'
  | 'pinyon_cormorant'
  | 'parisienne_montserrat'
  | 'oswald_montserrat'
  | 'dancing_lora'
  | 'sacramento_montserrat'
  | 'italiana_cormorant'
  | 'italiana_tenor'
  | 'cinzeldec_tenor'
  | 'herrvon_tenor'
  | 'mrdehavilland_montserrat'
  | 'windsong_tenor'
  | 'fraunces_tenor'
  | 'labelle_tenor'
  | 'satisfy_tenor'
  | 'beaurivage_tenor'
  | 'tangerine_montserrat'
  | 'amatic_tenor'
  | 'petitformal_cormorant';

export type DesignStyleId = 'celso_clean' | 'minimal' | 'editorial' | 'gallery' | 'magazine' | 'noir';

export interface PhotobookCoverConfig {
  styleId: CoverStyleId;
  photoUrl: string;
  secondaryPhotos?: string[];
  title: string;
  subtitle: string;
  dateText: string;
  monogram: string;
  spineText: string;
  backText: string;
  material: CoverMaterial;
  coverColor: string;
  foilColor: string;
  textColor: string;
  fontPairing: CoverFontPairingId;
  overlayOpacity: number; // 0 to 0.85
  photoZoom: number; // 1 to 2.2
  photoFocusX: number; // 0 to 100
  photoFocusY: number; // 0 to 100
  showBorderFrame: boolean;
  ornamentId?: EditorialOrnamentId;
  /** Vertical position (15..85) to place identity inside photo's sky/wall/veil breathing zone */
  identityPositionY?: number;
  /** Extreme editorial scale preference from designer.md */
  nameScale?: 'signature' | 'balanced' | 'giant';
  /** Custom uploaded transparent wedding logo (compressed PNG/WebP/SVG in Cloudflare R2) */
  logoUrl?: string;
  /** Logo scale factor relative to cover width (0.12..0.85, default 0.34) */
  logoScale?: number;
  /** Custom X/Y coordinates (0..100%) for drag-and-drop placement on the cover */
  logoX?: number;
  logoY?: number;
  /** Logo color treatment on cover */
  logoTint?: 'original' | 'light' | 'dark' | 'foil';
  /** Optional free horizontal/vertical offset (%) for title block drag-and-drop */
  titleX?: number;
  titleY?: number;
  /** Optional free horizontal/vertical offset (%) for subtitle drag-and-drop */
  subtitleX?: number;
  subtitleY?: number;
  /** When true, Subtitle, Title, Date, and Ornament move independently */
  decoupleElements?: boolean;
  /** Optional free horizontal/vertical offset (%) for date drag-and-drop */
  dateX?: number;
  dateY?: number;
  /** Optional free horizontal/vertical offset (%) for ornament drag-and-drop */
  ornamentX?: number;
  ornamentY?: number;
  /** Optional free horizontal/vertical offset (%) for monogram drag-and-drop */
  monogramX?: number;
  monogramY?: number;
  /** Optional free horizontal/vertical offset (%) for decorative lines/rings/dividers drag-and-drop */
  decorX?: number;
  decorY?: number;
  /** Photoshop-style blend mode applied to the custom cover logo */
  logoBlendMode?: CoverBlendMode;
  /** Photoshop-style blend mode applied to the visual identity (typography & ornament) */
  identityBlendMode?: CoverBlendMode;
}

export type CoverBlendMode =
  | 'normal'
  | 'multiply'
  | 'screen'
  | 'overlay'
  | 'darken'
  | 'lighten'
  | 'color-dodge'
  | 'color-burn'
  | 'hard-light'
  | 'soft-light'
  | 'difference'
  | 'exclusion'
  | 'hue'
  | 'saturation'
  | 'color'
  | 'luminosity';

export const COVER_BLEND_MODES: { id: CoverBlendMode; label: string }[] = [
  { id: 'normal', label: 'Normal' },
  { id: 'multiply', label: 'Multiplicar' },
  { id: 'screen', label: 'Divisão (Screen)' },
  { id: 'overlay', label: 'Sobrepor' },
  { id: 'darken', label: 'Escurecer' },
  { id: 'lighten', label: 'Clarear' },
  { id: 'color-dodge', label: 'Subexposição' },
  { id: 'color-burn', label: 'Superexposição' },
  { id: 'hard-light', label: 'Luz Direta' },
  { id: 'soft-light', label: 'Luz Indireta' },
  { id: 'difference', label: 'Diferença' },
  { id: 'exclusion', label: 'Exclusão' },
  { id: 'hue', label: 'Matiz' },
  { id: 'saturation', label: 'Saturação' },
  { id: 'color', label: 'Cor' },
  { id: 'luminosity', label: 'Luminosidade' },
];

export function toCanvasBlendMode(mode?: CoverBlendMode): GlobalCompositeOperation {
  if (!mode || mode === 'normal') return 'source-over';
  return mode;
}

export type CoverElementRole = 'title' | 'subtitle' | 'date' | 'ornament' | 'monogram' | 'decor';

export interface CoverElementBound {
  role: CoverElementRole;
  label: string;
  /** Center X in % of cover width (0..100) */
  xPct: number;
  /** Center Y in % of cover height (0..100) */
  yPct: number;
  /** Box width in % of cover width (0..100) */
  wPct: number;
  /** Box height in % of cover height (0..100) */
  hPct: number;
  shape?: 'rect' | 'circle';
}

export interface PhotobookSlotTransform {
  fit: 'cover' | 'contain';
  /** Inner frame scale (0.45..1.0) allowing mouse shrinking of the photo inside its slot */
  frameScale?: number;
  /** Crop zoom inside the frame (1.0..2.8) */
  zoom?: number;
  focusX?: number; // 0..100
  focusY?: number; // 0..100
  rotation?: number; // degrees (-15..15)
}

export interface PhotobookPageCaption {
  text: string;
  subtitle?: string;
  align?: 'left' | 'center' | 'right';
  position?: 'top' | 'bottom';
  fontFamily?: 'serif' | 'sans';
  size?: 'sm' | 'md' | 'lg';
  color?: string;
}

export interface PhotobookSettings {
  tamanho: string;
  nome: string;
  endereco: string;
  status: string;
  orderMode?: 'photographer_design' | 'client_designed';
  notes?: string;
}

export interface PhotobookAppearance {
  bgColor: string;
  borderType: BorderStyle;
  borderColor: string;
  gapSize: GapStyle;
  paddingPx: number;
  preferredTemplateIds: string[];
  designStyleId?: DesignStyleId;
  showPageNumbers?: boolean;
  showBleed?: boolean;
  bleedMm?: number;
  /** Outer white margin ratio percent per side (default 11–13% editorial breathing room) */
  pageMarginPct?: number;
  /** Event narrative preset controlling chapter pacing & alternating density */
  eventType?: EventNarrativeType;
  /** Optional ritual opening title spread (photo bleed left + identity solid right) */
  includeTitleSpread?: boolean;
  /** Replicated cover logo controls on the opening title page (spread 0, right side) */
  titlePageHideLogo?: boolean;
  titlePageLogoScale?: number;
  titlePageLogoDecoupled?: boolean;
  titlePageLogoX?: number;
  titlePageLogoY?: number;
  /** Opening title page visual identity block controls (spread 0, right side) */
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
}

export interface PhotobookPreflightIssue {
  id: string;
  spreadIndex: number;
  pageIndex: number;
  imgIndex: number;
  severity: 'warning' | 'error';
  pass?: 'narrativa' | 'ritmo' | 'producao';
  code:
    | 'LOW_DPI'
    | 'HIGH_CROP'
    | 'CENTER_CREASE'
    | 'OPENING_GRID'
    | 'CLOSING_GRID'
    | 'DENSE_STREAK'
    | 'OVERDENSE_SPREAD'
    | 'TIGHT_MARGIN';
  message: string;
  detail: string;
}

export const SIZE_OPTIONS: Record<AlbumFormat, string[]> = {
  square: ['20x20', '25x25', '30x30'],
  landscape: ['30x20', '40x30'],
  portrait: ['20x30', '30x40'],
};

export function inferFormatFromSize(size: string): AlbumFormat {
  const parts = String(size || '30x30')
    .toLowerCase()
    .split('x')
    .map((n) => Number(n.trim()));
  const w = parts[0] || 30;
  const h = parts[1] || 30;
  if (w > h) return 'landscape';
  if (h > w) return 'portrait';
  return 'square';
}

export function getPageDimensionsCm(size: string): { width: number; height: number } {
  const parts = String(size || '30x30')
    .toLowerCase()
    .split('x')
    .map((n) => Number(n.trim()));
  const width = parts[0] > 0 ? parts[0] : 30;
  const height = parts[1] > 0 ? parts[1] : 30;
  return { width, height };
}

export function getSpreadAspectRatio(size: string): number {
  const { width, height } = getPageDimensionsCm(size);
  return (width * 2) / height;
}

export function getPageAspectRatio(size: string): number {
  const { width, height } = getPageDimensionsCm(size);
  return width / height;
}

export function getBorderWidthPx(borderType: BorderStyle): number {
  switch (borderType) {
    case 'Fina':
      return 2;
    case 'Média':
      return 5;
    case 'Grossa':
      return 10;
    default:
      return 0;
  }
}

export function getGapWidthPx(gapSize: GapStyle): number {
  switch (gapSize) {
    case 'Sem espaço':
      return 0;
    case 'Fina':
      return 8;
    case 'Média':
      return 16;
    case 'Larga':
      return 28;
    default:
      return 8;
  }
}

export const COVER_MATERIALS: { id: CoverMaterial; label: string; roughness: number; bumpScale: number }[] = [
  { id: 'linen', label: 'Linho', roughness: 0.9, bumpScale: 0.018 },
  { id: 'canvas', label: 'Canvas', roughness: 0.86, bumpScale: 0.024 },
  { id: 'leather', label: 'Couro', roughness: 0.48, bumpScale: 0.014 },
  { id: 'velvet', label: 'Veludo', roughness: 0.95, bumpScale: 0.01 },
  { id: 'matte', label: 'Fosco', roughness: 0.72, bumpScale: 0.004 },
];

export const COVER_COLOR_SWATCHES: { name: string; hex: string; suggestedText: string }[] = [
  { name: 'Branco Puro', hex: '#FFFFFF', suggestedText: '#2B241E' },
  { name: 'Off-White', hex: '#FAF8F5', suggestedText: '#2B241E' },
  { name: 'Creme Algodão', hex: '#F3EFE8', suggestedText: '#292524' },
  { name: 'Areia', hex: '#DDD3C4', suggestedText: '#2C2520' },
  { name: 'Bege Quente', hex: '#CBBBA6', suggestedText: '#2B241E' },
  { name: 'Taupe / Greige', hex: '#A99988', suggestedText: '#FFFFFF' },
  { name: 'Dourado Envelhecido', hex: '#B5944E', suggestedText: '#FAF8F5' },
  { name: 'Terracota', hex: '#9E4B35', suggestedText: '#F8F2E8' },
  { name: 'Rosé Empoeirado', hex: '#B8928C', suggestedText: '#FFFFFF' },
  { name: 'Oliva / Sálvia', hex: '#6B745F', suggestedText: '#F4F1EA' },
  { name: 'Verde-Petróleo', hex: '#2C4C4F', suggestedText: '#F4EFE4' },
  { name: 'Grafite', hex: '#2B2C2E', suggestedText: '#F5F0E6' },
  { name: 'Preto Fosco', hex: '#141414', suggestedText: '#EDE6D6' },
];

export const COVER_FOIL_SWATCHES: { name: string; hex: string }[] = [
  { name: 'Dourado Envelhecido', hex: '#B5944E' },
  { name: 'Ouro Suave', hex: '#D4AF37' },
  { name: 'Champagne', hex: '#E6CFA0' },
  { name: 'Terracota', hex: '#9E4B35' },
  { name: 'Off-White', hex: '#FAF8F5' },
  { name: 'Branco', hex: '#FFFFFF' },
  { name: 'Grafite', hex: '#2B241E' },
];

function getHexLuminance(hex?: string): number {
  const clean = String(hex || '').replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return 1;
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export interface ResolvedTitleSpreadIdentity {
  ornamentId: EditorialOrnamentId;
  fontPairing: CoverFontPairingId;
  titleFont: string;
  bodyFont: string;
  displayStyle: string;
  tracking: number;
  accentColor: string;
  inkColor: string;
  isDarkBg: boolean;
  identityBlendMode: CoverBlendMode;
  logoBlendMode: CoverBlendMode;
}

export function resolveTitleSpreadIdentity(
  coverConfig: {
    styleId?: CoverStyleId;
    ornamentId?: EditorialOrnamentId;
    fontPairing?: CoverFontPairingId;
    foilColor?: string;
    textColor?: string;
    identityBlendMode?: CoverBlendMode;
    logoBlendMode?: CoverBlendMode;
  },
  bgColor?: string
): ResolvedTitleSpreadIdentity {
  const bgLum = getHexLuminance(bgColor || '#FFFFFF');
  const isDarkBg = bgLum < 0.35;
  const styleDef = COVER_STYLE_DEFS.find((s) => s.id === coverConfig.styleId);
  const ornamentId: EditorialOrnamentId =
    coverConfig.ornamentId !== undefined
      ? coverConfig.ornamentId
      : styleDef?.defaultOrnament ?? 'botanical_sprig';
  const fontPairing: CoverFontPairingId =
    coverConfig.fontPairing || styleDef?.defaultFont || 'cormorant_montserrat';
  const pair = COVER_FONT_PAIRINGS[fontPairing] || COVER_FONT_PAIRINGS.cormorant_montserrat;

  const rawFoil = coverConfig.foilColor || '#B5944E';
  const rawInk = coverConfig.textColor || '';
  const foilLum = getHexLuminance(rawFoil);
  const inkLum = rawInk ? getHexLuminance(rawInk) : isDarkBg ? 0.9 : 0.15;

  let accentColor = rawFoil;
  let inkColor = rawInk || (isDarkBg ? '#F5EFE6' : '#2B2C2E');

  if (!isDarkBg) {
    if (foilLum > 0.78) accentColor = '#B5944E';
    if (!rawInk || inkLum > 0.78) inkColor = '#2B2C2E';
  } else {
    if (foilLum < 0.16) accentColor = '#E6CFA0';
    if (!rawInk || inkLum < 0.16) inkColor = '#F5EFE6';
  }

  return {
    ornamentId,
    fontPairing,
    titleFont: pair.display,
    bodyFont: pair.body,
    displayStyle: pair.displayStyle || 'normal',
    tracking: pair.tracking ?? 0.04,
    accentColor,
    inkColor,
    isDarkBg,
    identityBlendMode: coverConfig.identityBlendMode || 'normal',
    logoBlendMode: coverConfig.logoBlendMode || 'normal',
  };
}

export const COVER_FONT_PAIRINGS: Record<
  CoverFontPairingId,
  { label: string; display: string; body: string; displayStyle?: string; tracking?: number }
> = {
  cormorant_montserrat: {
    label: 'Editorial Clássico',
    display: '"Cormorant Garamond", Georgia, serif',
    body: '"Montserrat", sans-serif',
    displayStyle: 'normal',
    tracking: 0.06,
  },
  playfair_plusjakarta: {
    label: 'Noiva Contemporânea',
    display: '"Playfair Display", Georgia, serif',
    body: '"Plus Jakarta Sans", sans-serif',
    displayStyle: 'italic',
    tracking: 0.02,
  },
  cinzel_montserrat: {
    label: 'Luxo Monograma',
    display: '"Cinzel", Georgia, serif',
    body: '"Montserrat", sans-serif',
    displayStyle: 'normal',
    tracking: 0.14,
  },
  greatvibes_lora: {
    label: 'Caligrafia Fine Art',
    display: '"Great Vibes", cursive',
    body: '"Lora", Georgia, serif',
    displayStyle: 'normal',
    tracking: 0.01,
  },
  alexbrush_montserrat: {
    label: 'Assinatura Autoral Script',
    display: '"Alex Brush", cursive',
    body: '"Montserrat", sans-serif',
    displayStyle: 'normal',
    tracking: 0.01,
  },
  lora_dmsans: {
    label: 'Moderno Minimal',
    display: '"Lora", Georgia, serif',
    body: '"DM Sans", sans-serif',
    displayStyle: 'normal',
    tracking: 0.04,
  },
  bodoni_montserrat: {
    label: 'Alta Revista (Bodoni)',
    display: '"Bodoni Moda", "Playfair Display", Georgia, serif',
    body: '"Montserrat", sans-serif',
    displayStyle: 'normal',
    tracking: 0.04,
  },
  allura_montserrat: {
    label: 'Caligrafia Romântica (Allura)',
    display: '"Allura", cursive',
    body: '"Montserrat", sans-serif',
    displayStyle: 'normal',
    tracking: 0.01,
  },
  pinyon_cormorant: {
    label: 'Realeza Script (Pinyon)',
    display: '"Pinyon Script", cursive',
    body: '"Cormorant Garamond", Georgia, serif',
    displayStyle: 'normal',
    tracking: 0.01,
  },
  parisienne_montserrat: {
    label: 'Poético Leve (Parisienne)',
    display: '"Parisienne", cursive',
    body: '"Montserrat", sans-serif',
    displayStyle: 'normal',
    tracking: 0.01,
  },
  oswald_montserrat: {
    label: 'Impacto Condensado (Oswald)',
    display: '"Oswald", sans-serif',
    body: '"Montserrat", sans-serif',
    displayStyle: 'normal',
    tracking: 0.08,
  },
  dancing_lora: {
    label: 'Autógrafo Afetuoso',
    display: '"Dancing Script", cursive',
    body: '"Lora", Georgia, serif',
    displayStyle: 'normal',
    tracking: 0.01,
  },
  sacramento_montserrat: {
    label: 'Traço Fino (Sacramento)',
    display: '"Sacramento", cursive',
    body: '"Montserrat", sans-serif',
    displayStyle: 'normal',
    tracking: 0.01,
  },
  italiana_cormorant: {
    label: 'Romanas Ultra-Finas (Italiana)',
    display: '"Italiana", "Cormorant Garamond", Georgia, serif',
    body: '"Cormorant Garamond", Georgia, serif',
    displayStyle: 'normal',
    tracking: 0.08,
  },
  italiana_tenor: {
    label: 'Galeria Minimal (Italiana + Tenor)',
    display: '"Italiana", Georgia, serif',
    body: '"Tenor Sans", sans-serif',
    displayStyle: 'normal',
    tracking: 0.1,
  },
  cinzeldec_tenor: {
    label: 'Romano Ornamentado (Cinzel Dec.)',
    display: '"Cinzel Decorative", "Cinzel", Georgia, serif',
    body: '"Tenor Sans", sans-serif',
    displayStyle: 'normal',
    tracking: 0.08,
  },
  herrvon_tenor: {
    label: 'Assinatura Hairline (Herr Von)',
    display: '"Herr Von Muellerhoff", cursive',
    body: '"Tenor Sans", sans-serif',
    displayStyle: 'normal',
    tracking: 0.01,
  },
  mrdehavilland_montserrat: {
    label: 'Copperplate Formal (Spencerian)',
    display: '"Mr De Havilland", cursive',
    body: '"Montserrat", sans-serif',
    displayStyle: 'normal',
    tracking: 0.01,
  },
  windsong_tenor: {
    label: 'Laços & Curvas (WindSong)',
    display: '"WindSong", cursive',
    body: '"Tenor Sans", sans-serif',
    displayStyle: 'normal',
    tracking: 0.01,
  },
  fraunces_tenor: {
    label: 'Retrô Editorial (Fraunces)',
    display: '"Fraunces", Georgia, serif',
    body: '"Tenor Sans", sans-serif',
    displayStyle: 'normal',
    tracking: -0.01,
  },
  labelle_tenor: {
    label: 'Solta Autoral (La Belle Aurore)',
    display: '"La Belle Aurore", cursive',
    body: '"Tenor Sans", sans-serif',
    displayStyle: 'normal',
    tracking: 0.01,
  },
  satisfy_tenor: {
    label: 'Brush Aventura (Satisfy)',
    display: '"Satisfy", cursive',
    body: '"Tenor Sans", sans-serif',
    displayStyle: 'normal',
    tracking: 0.01,
  },
  beaurivage_tenor: {
    label: 'Caligrafia Dourada (Beau Rivage)',
    display: '"Beau Rivage", cursive',
    body: '"Tenor Sans", sans-serif',
    displayStyle: 'normal',
    tracking: 0.01,
  },
  tangerine_montserrat: {
    label: 'Swash Alto (Tangerine)',
    display: '"Tangerine", cursive',
    body: '"Montserrat", sans-serif',
    displayStyle: 'normal',
    tracking: 0.02,
  },
  amatic_tenor: {
    label: 'Newborn Minimal (Amatic)',
    display: '"Amatic SC", sans-serif',
    body: '"Tenor Sans", sans-serif',
    displayStyle: 'normal',
    tracking: 0.08,
  },
  petitformal_cormorant: {
    label: 'Poema Formal (Petit Script)',
    display: '"Petit Formal Script", cursive',
    body: '"Cormorant Garamond", Georgia, serif',
    displayStyle: 'normal',
    tracking: 0.01,
  },
};

export interface CoverStyleDefinition {
  id: CoverStyleId;
  name: string;
  inspiration: string;
  description: string;
  category?: EditorialCategory;
  defaultMaterial: CoverMaterial;
  defaultCoverColor: string;
  defaultFoilColor: string;
  defaultTextColor: string;
  defaultFont: CoverFontPairingId;
  defaultOverlay: number;
  defaultOrnament?: EditorialOrnamentId;
  usesSecondaryPhotos?: boolean;
}

export const COVER_STYLE_DEFS: CoverStyleDefinition[] = [
  {
    id: 'celso_editorial',
    name: 'Fine Art Editorial',
    inspiration: 'Estilo Celso Modeneze',
    description: 'Foto centralizada em moldura editorial com filete dourado e tipografia autoral.',
    defaultMaterial: 'linen',
    defaultCoverColor: '#DDD3C4',
    defaultFoilColor: '#9E7B2C',
    defaultTextColor: '#2B241E',
    defaultFont: 'cormorant_montserrat',
    defaultOverlay: 0.1,
  },
  {
    id: 'full_bleed_serif',
    name: 'Cinema Full Bleed',
    inspiration: 'Canvas Editorial',
    description: 'Foto sangrada em toda a capa com degradê suave e título serifado elegante.',
    defaultMaterial: 'canvas',
    defaultCoverColor: '#1B1A19',
    defaultFoilColor: '#E6CFA0',
    defaultTextColor: '#FFFFFF',
    defaultFont: 'playfair_plusjakarta',
    defaultOverlay: 0.36,
  },
  {
    id: 'fine_art_mat',
    name: 'Passe-Partout',
    inspiration: 'Galeria Fine Art',
    description: 'Janela profunda em papel algodão com assinatura minimalista abaixo da foto.',
    defaultMaterial: 'linen',
    defaultCoverColor: '#F3EFE8',
    defaultFoilColor: '#8B7355',
    defaultTextColor: '#272320',
    defaultFont: 'lora_dmsans',
    defaultOverlay: 0,
  },
  {
    id: 'arch_cameo',
    name: 'Arco Botânico',
    inspiration: 'Atelier Contemporâneo',
    description: 'Recorte em arco clássico sobre capa em linho ou veludo com monograma.',
    defaultMaterial: 'velvet',
    defaultCoverColor: '#525A48',
    defaultFoilColor: '#E6CFA0',
    defaultTextColor: '#F5EFE4',
    defaultFont: 'cormorant_montserrat',
    defaultOverlay: 0.08,
  },
  {
    id: 'split_duo',
    name: 'Coluna Split 50/50',
    inspiration: 'Design de Revista',
    description: 'Divisão assimétrica entre tecido fosco com tipografia e fotografia hero.',
    defaultMaterial: 'matte',
    defaultCoverColor: '#1F2C3D',
    defaultFoilColor: '#D4AF37',
    defaultTextColor: '#F3EFE6',
    defaultFont: 'cinzel_montserrat',
    defaultOverlay: 0.12,
  },
  {
    id: 'vogue_masthead',
    name: 'Capa Revista',
    inspiration: 'Alta Editorial',
    description: 'Título de impacto no topo como capa de revista com subtítulo e edição.',
    defaultMaterial: 'canvas',
    defaultCoverColor: '#141414',
    defaultFoilColor: '#FFFFFF',
    defaultTextColor: '#FFFFFF',
    defaultFont: 'cormorant_montserrat',
    defaultOverlay: 0.3,
  },
  {
    id: 'linen_monogram',
    name: 'Monograma em Baixo-Relevo',
    inspiration: 'Clássico Casamento',
    description: 'Capa limpa em tecido nobre com selo em monograma dourado e miniatura.',
    defaultMaterial: 'linen',
    defaultCoverColor: '#2B2C2E',
    defaultFoilColor: '#D4AF37',
    defaultTextColor: '#F5F0E6',
    defaultFont: 'cinzel_montserrat',
    defaultOverlay: 0.18,
  },
  {
    id: 'panoramic_wrap',
    name: 'Panorâmica Envolvente',
    inspiration: 'Capa Fotográfica 360°',
    description: 'Fotografia contínua atravessando contracapa, lombada e capa frontal.',
    defaultMaterial: 'canvas',
    defaultCoverColor: '#1C1917',
    defaultFoilColor: '#E6CFA0',
    defaultTextColor: '#FFFFFF',
    defaultFont: 'greatvibes_lora',
    defaultOverlay: 0.38,
  },
  {
    id: 'triptych_collage',
    name: 'Tríptico Narrativo',
    inspiration: 'Estilo Canva Studio',
    description: 'Três fotografias selecionadas em composição editorial equilibrada.',
    defaultMaterial: 'linen',
    defaultCoverColor: '#A99988',
    defaultFoilColor: '#F5E6CC',
    defaultTextColor: '#FFFFFF',
    defaultFont: 'cormorant_montserrat',
    defaultOverlay: 0.15,
    usesSecondaryPhotos: true,
  },
  {
    id: 'assinatura_script',
    name: 'Assinatura Autoral',
    inspiration: 'Caligrafia Script',
    description: 'Foto sangrada com assinatura manuscrita centralizada e subtítulo limpo em caixa alta.',
    category: 'romantico',
    defaultMaterial: 'canvas',
    defaultCoverColor: '#1A1918',
    defaultFoilColor: '#FFFFFF',
    defaultTextColor: '#FFFFFF',
    defaultFont: 'alexbrush_montserrat',
    defaultOverlay: 0.18,
  },
  // === Celso Modeneze Identidades Collection ===
  {
    id: 'revista_empilhada',
    name: 'Revista Empilhada',
    inspiration: 'Frida / David',
    description: 'Dois nomes em serifa de alto contraste preenchendo a largura da foto com kicker rastreado.',
    category: 'editorial',
    defaultMaterial: 'canvas',
    defaultCoverColor: '#181818',
    defaultFoilColor: '#FFFFFF',
    defaultTextColor: '#FFFFFF',
    defaultFont: 'bodoni_montserrat',
    defaultOverlay: 0.24,
  },
  {
    id: 'vertical_monolith',
    name: 'Coluna Vertical',
    inspiration: 'Gabi / Teo · Domenico',
    description: 'Tipografia vertical empilhada centralizada sobre retrato com assinatura itálica abaixo.',
    category: 'editorial',
    defaultMaterial: 'canvas',
    defaultCoverColor: '#161616',
    defaultFoilColor: '#FFFFFF',
    defaultTextColor: '#FFFFFF',
    defaultFont: 'bodoni_montserrat',
    defaultOverlay: 0.28,
  },
  {
    id: 'hollow_outline',
    name: 'Contorno Vazado',
    inspiration: 'Chile · Editorial',
    description: 'Display vazado com traço fino sobre fotografia sangrada de alto impacto visual.',
    category: 'viagem',
    defaultMaterial: 'canvas',
    defaultCoverColor: '#1C1B1A',
    defaultFoilColor: '#FFFFFF',
    defaultTextColor: '#FFFFFF',
    defaultFont: 'bodoni_montserrat',
    defaultOverlay: 0.26,
  },
  {
    id: 'vinhedo_botanico',
    name: 'Vinhedo & Vale',
    inspiration: 'Gabriela & Cesar',
    description: 'Ilustração minimalista de colinas e vinhedo acima de tipografia serifada clássica.',
    category: 'romantico',
    defaultMaterial: 'matte',
    defaultCoverColor: '#EFECE6',
    defaultFoilColor: '#7C6D58',
    defaultTextColor: '#3A322A',
    defaultFont: 'cormorant_montserrat',
    defaultOverlay: 0.14,
    defaultOrnament: 'vineyard_sketch',
  },
  {
    id: 'caligrafia_ramo',
    name: 'Caligrafia & Ramo',
    inspiration: 'Romântico Botânico',
    description: 'Assinatura caligráfica fluida acompanhada de delicado ramo de oliveira em linha fina.',
    category: 'romantico',
    defaultMaterial: 'canvas',
    defaultCoverColor: '#232220',
    defaultFoilColor: '#F5EFE4',
    defaultTextColor: '#FFFFFF',
    defaultFont: 'greatvibes_lora',
    defaultOverlay: 0.22,
    defaultOrnament: 'botanical_sprig',
  },
  {
    id: 'script_coracao',
    name: 'Script & Coração',
    inspiration: 'Suzan & Walter',
    description: 'Escrita expressiva envolvida por arabesco horizontal com coração em traço contínuo.',
    category: 'romantico',
    defaultMaterial: 'canvas',
    defaultCoverColor: '#26211E',
    defaultFoilColor: '#F3E3C3',
    defaultTextColor: '#FFFFFF',
    defaultFont: 'allura_montserrat',
    defaultOverlay: 0.24,
    defaultOrnament: 'heart_swash',
  },
  {
    id: 'etiqueta_editorial',
    name: 'Etiqueta The Wedding',
    inspiration: 'Giorgia & Marcello',
    description: 'Tarja escura minimalista para o evento acompanhada de nomes em serifa itálica elegante.',
    category: 'editorial',
    defaultMaterial: 'canvas',
    defaultCoverColor: '#1E1E1E',
    defaultFoilColor: '#FFFFFF',
    defaultTextColor: '#FFFFFF',
    defaultFont: 'playfair_plusjakarta',
    defaultOverlay: 0.22,
  },
  {
    id: 'selo_circular',
    name: 'Selo Circular',
    inspiration: 'Grazielli & Gabriel',
    description: 'Texto curvado em arco formando um selo delicado ao redor dos nomes do casal.',
    category: 'monograma',
    defaultMaterial: 'canvas',
    defaultCoverColor: '#21201F',
    defaultFoilColor: '#F5EFE4',
    defaultTextColor: '#FFFFFF',
    defaultFont: 'cormorant_montserrat',
    defaultOverlay: 0.3,
    defaultOrnament: 'wreath_arcs',
  },
  {
    id: 'brasao_diamante',
    name: 'Brasão Diamante',
    inspiration: 'Julia · Fine Art',
    description: 'Losango duplo em linha fina emoldurando as iniciais acima do nome completo.',
    category: 'monograma',
    defaultMaterial: 'linen',
    defaultCoverColor: '#222428',
    defaultFoilColor: '#E6CFA0',
    defaultTextColor: '#F8F5EE',
    defaultFont: 'cinzel_montserrat',
    defaultOverlay: 0.22,
    defaultOrnament: 'diamond_crest',
  },
  {
    id: 'aneis_monograma',
    name: 'Anéis Entrelaçados',
    inspiration: 'Amanda & Fernando',
    description: 'Círculos entrelaçados simbolizando união com iniciais em ouro e data minimalista.',
    category: 'monograma',
    defaultMaterial: 'linen',
    defaultCoverColor: '#DDD3C4',
    defaultFoilColor: '#8B7344',
    defaultTextColor: '#2B241E',
    defaultFont: 'cinzel_montserrat',
    defaultOverlay: 0.16,
    defaultOrnament: 'compass_rings',
  },
  {
    id: 'lotus_minimal',
    name: 'Lótus Editorial',
    inspiration: 'Cecília · Autoral',
    description: 'Emblema floral de lótus geométrico sobre capa limpa em linho ou foto suave.',
    category: 'monograma',
    defaultMaterial: 'matte',
    defaultCoverColor: '#F3EFE8',
    defaultFoilColor: '#7D6B5D',
    defaultTextColor: '#2C2621',
    defaultFont: 'cormorant_montserrat',
    defaultOverlay: 0.12,
    defaultOrnament: 'lotus_crest',
  },
  {
    id: 'coroa_floral',
    name: 'Coroa Floral',
    inspiration: 'Catarina · Infantil',
    description: 'Guirlanda delicada de flores em traço fino acima de caligrafia doce e acolhedora.',
    category: 'familia',
    defaultMaterial: 'matte',
    defaultCoverColor: '#EFE9DF',
    defaultFoilColor: '#8E6E4E',
    defaultTextColor: '#4A3628',
    defaultFont: 'pinyon_cormorant',
    defaultOverlay: 0.12,
    defaultOrnament: 'floral_crown',
  },
  {
    id: 'passaro_poetico',
    name: 'Pássaro Poético',
    inspiration: 'Isabela · Aurora',
    description: 'Delicado passarinho em linha contínua pousado sobre a composição tipográfica.',
    category: 'familia',
    defaultMaterial: 'canvas',
    defaultCoverColor: '#EDE3E0',
    defaultFoilColor: '#6D524A',
    defaultTextColor: '#FFFFFF',
    defaultFont: 'parisienne_montserrat',
    defaultOverlay: 0.2,
    defaultOrnament: 'perched_bird',
  },
  {
    id: 'familia_nuvem',
    name: 'Nuvem & Estrela',
    inspiration: 'Heitor · Newborn',
    description: 'Traço afetivo de nuvem e estrela acompanhando nomes infantis e gestante.',
    category: 'familia',
    defaultMaterial: 'matte',
    defaultCoverColor: '#F4F1EA',
    defaultFoilColor: '#7B8A96',
    defaultTextColor: '#FFFFFF',
    defaultFont: 'dancing_lora',
    defaultOverlay: 0.2,
    defaultOrnament: 'cloud_arc',
  },
  {
    id: 'familia_coroa',
    name: 'Pequena Coroa',
    inspiration: 'Enzo · Baby',
    description: 'Coroa minimalista desenhada à mão sobre tipografia fluida e elegante.',
    category: 'familia',
    defaultMaterial: 'canvas',
    defaultCoverColor: '#252422',
    defaultFoilColor: '#E6CFA0',
    defaultTextColor: '#FFFFFF',
    defaultFont: 'sacramento_montserrat',
    defaultOverlay: 0.22,
    defaultOrnament: 'tiny_crown',
  },
  {
    id: 'selo_litoral',
    name: 'Selo Litoral',
    inspiration: 'Mel & Bruno · Praia',
    description: 'Círculo náutico com sol e ondas suaves para pré-wedding na praia ou viagem.',
    category: 'viagem',
    defaultMaterial: 'canvas',
    defaultCoverColor: '#243038',
    defaultFoilColor: '#F2EDE4',
    defaultTextColor: '#FFFFFF',
    defaultFont: 'oswald_montserrat',
    defaultOverlay: 0.26,
    defaultOrnament: 'wave_rings',
  },
  {
    id: 'carimbo_destino',
    name: 'Carimbo Destino',
    inspiration: 'Itália & Grécia',
    description: 'Tipografia condensada marcante em caixa alta com data e localização espaçadas.',
    category: 'viagem',
    defaultMaterial: 'canvas',
    defaultCoverColor: '#191919',
    defaultFoilColor: '#FFFFFF',
    defaultTextColor: '#FFFFFF',
    defaultFont: 'oswald_montserrat',
    defaultOverlay: 0.28,
    defaultOrnament: 'hairline_arrow',
  },
  {
    id: 'aquarela_serif',
    name: 'Lavagem Aquarela',
    inspiration: 'Fernanda & Pedro',
    description: 'Faixa translúcida pastel suave destacando nomes em serifa sobre a fotografia.',
    category: 'romantico',
    defaultMaterial: 'matte',
    defaultCoverColor: '#F7F3EE',
    defaultFoilColor: '#6D655E',
    defaultTextColor: '#2B2520',
    defaultFont: 'cormorant_montserrat',
    defaultOverlay: 0.08,
    defaultOrnament: 'botanical_sprig',
  },
  // === Bespoke Reference Collection ===
  {
    id: 'mariana_bouquet_cover',
    name: 'Mariana · Buquê Editorial',
    inspiration: 'MARIANA [floral] DIOGO',
    description: 'Serifa ultra-fina dourada com buquê floral central, letras entrelaçadas e subtítulo itálico.',
    category: 'romantico',
    defaultMaterial: 'linen',
    defaultCoverColor: '#EFECE5',
    defaultFoilColor: '#B5945A',
    defaultTextColor: '#A98852',
    defaultFont: 'italiana_cormorant',
    defaultOverlay: 0.04,
    defaultOrnament: 'mariana_bouquet',
  },
  {
    id: 'nicole_swash',
    name: 'Swash Condensado',
    inspiration: 'Nicole & Rafael',
    description: 'Tipografia alta em degradê quente com data empilhada e cidade rastreada no topo.',
    category: 'romantico',
    defaultMaterial: 'matte',
    defaultCoverColor: '#F7F4EF',
    defaultFoilColor: '#8B7968',
    defaultTextColor: '#4A433D',
    defaultFont: 'tangerine_montserrat',
    defaultOverlay: 0.08,
    defaultOrnament: 'none',
  },
  {
    id: 'estela_lavender',
    name: 'Caligrafia & Lavanda',
    inspiration: 'Estela · Doce Espera',
    description: 'Assinatura de laços longos com raminhos finos de lavanda e degradê chocolate quente.',
    category: 'familia',
    defaultMaterial: 'matte',
    defaultCoverColor: '#F6F3EE',
    defaultFoilColor: '#8C705B',
    defaultTextColor: '#4B3629',
    defaultFont: 'windsong_tenor',
    defaultOverlay: 0.06,
    defaultOrnament: 'lavender_wildflower',
  },
  {
    id: 'gabriela_olive',
    name: 'Toscana & Oliveira',
    inspiration: 'Gabriela & Henrique',
    description: 'Romanas finas com ramo inclinado de oliveira e subtítulo caligráfico de destino.',
    category: 'romantico',
    defaultMaterial: 'linen',
    defaultCoverColor: '#F7F6F2',
    defaultFoilColor: '#808266',
    defaultTextColor: '#8D7B4A',
    defaultFont: 'italiana_cormorant',
    defaultOverlay: 0.06,
    defaultOrnament: 'olive_branch_sprig',
  },
  {
    id: 'ana_daniel_split',
    name: 'Ramo Central Split',
    inspiration: 'Ana e Daniel · Portugal',
    description: 'Nomes ultrafinos divididos por delicado ramo botânico em traço vertical.',
    category: 'romantico',
    defaultMaterial: 'matte',
    defaultCoverColor: '#EEF0F2',
    defaultFoilColor: '#5B6059',
    defaultTextColor: '#3A3E39',
    defaultFont: 'herrvon_tenor',
    defaultOverlay: 0.08,
    defaultOrnament: 'citrus_center_branch',
  },
  {
    id: 'ali_dan_mapa',
    name: 'Mapa Mundi Linear',
    inspiration: 'Ali e Dan · Búzios',
    description: 'Contorno minimalista do mapa-múndi atrás da caligrafia do casal e dois pequenos corações.',
    category: 'viagem',
    defaultMaterial: 'canvas',
    defaultCoverColor: '#DCE2E8',
    defaultFoilColor: '#32485C',
    defaultTextColor: '#233240',
    defaultFont: 'allura_montserrat',
    defaultOverlay: 0.14,
    defaultOrnament: 'world_map_outline',
  },
  {
    id: 'bernardo_starburst',
    name: 'Estrela & Retro Serif',
    inspiration: 'Bernardo · Doce Espera',
    description: 'Serifa retrô encorpada em creme com constelação de estrelas e brilhos ao redor.',
    category: 'familia',
    defaultMaterial: 'canvas',
    defaultCoverColor: '#5A4A42',
    defaultFoilColor: '#F5EBD6',
    defaultTextColor: '#FAF3E3',
    defaultFont: 'fraunces_tenor',
    defaultOverlay: 0.24,
    defaultOrnament: 'starburst_constellation',
  },
  {
    id: 'amanda_palms',
    name: 'Palmeiras & Gaivotas',
    inspiration: 'Amanda e Felipe · Punta Cana',
    description: 'Serifa moderna em degradê areia→espresso com palmeiras e gaivotas ao vento.',
    category: 'viagem',
    defaultMaterial: 'matte',
    defaultCoverColor: '#F2EFEA',
    defaultFoilColor: '#8B624C',
    defaultTextColor: '#5C3A28',
    defaultFont: 'fraunces_tenor',
    defaultOverlay: 0.08,
    defaultOrnament: 'palm_seagulls',
  },
  {
    id: 'teodoro_tree',
    name: 'Árvore da Vida',
    inspiration: 'Teodoro · Doce Espera',
    description: 'Romanas ornamentadas abaixo de copa delicada com folhas ao vento.',
    category: 'familia',
    defaultMaterial: 'canvas',
    defaultCoverColor: '#8C6B43',
    defaultFoilColor: '#F7EED9',
    defaultTextColor: '#FAF4E6',
    defaultFont: 'cinzeldec_tenor',
    defaultOverlay: 0.24,
    defaultOrnament: 'tree_of_life',
  },
  {
    id: 'mary_antonio_rose',
    name: 'Buquê de Rosas Ink',
    inspiration: 'Mary & Antonio',
    description: 'Serifa fina em degradê sépia→café sob delicado arranjo de rosas desenhadas à mão.',
    category: 'romantico',
    defaultMaterial: 'canvas',
    defaultCoverColor: '#EFE4D6',
    defaultFoilColor: '#7A5B3E',
    defaultTextColor: '#4A3626',
    defaultFont: 'italiana_tenor',
    defaultOverlay: 0.08,
    defaultOrnament: 'rose_cluster_fine',
  },
  {
    id: 'beta_samuel_arch',
    name: 'Arco Botânico Curvo',
    inspiration: 'Beta e Samuel',
    description: 'Nomes curvados em arco envolvendo ilustração floral delicada e subtítulo entre filetes.',
    category: 'romantico',
    defaultMaterial: 'matte',
    defaultCoverColor: '#EAE6E3',
    defaultFoilColor: '#6D4A42',
    defaultTextColor: '#543530',
    defaultFont: 'cormorant_montserrat',
    defaultOverlay: 0.08,
    defaultOrnament: 'botanical_vine_bloom',
  },
  {
    id: 'sophia_wheat',
    name: 'Trigo & Brilho 15 Anos',
    inspiration: 'Sophia · Quinze Anos',
    description: 'Assinatura solta em caramelo dourado com ramos de trigo e pequenos diamantes.',
    category: 'familia',
    defaultMaterial: 'matte',
    defaultCoverColor: '#FBF4EC',
    defaultFoilColor: '#B87B46',
    defaultTextColor: '#9E6837',
    defaultFont: 'labelle_tenor',
    defaultOverlay: 0.06,
    defaultOrnament: 'wheat_sparkles',
  },
  {
    id: 'joao_balloon',
    name: 'Balão Vintage',
    inspiration: 'O Lar do João Pedro',
    description: 'Cabeçalho curvado sobre balão de ar quente ilustrado dividindo o nome em degradê azul.',
    category: 'familia',
    defaultMaterial: 'matte',
    defaultCoverColor: '#ECEEF0',
    defaultFoilColor: '#4A8E99',
    defaultTextColor: '#2E6C78',
    defaultFont: 'italiana_tenor',
    defaultOverlay: 0.06,
    defaultOrnament: 'hot_air_balloon',
  },
  {
    id: 'katiuce_lighthouse',
    name: 'Selo Farol Costeiro',
    inspiration: 'Katiuce & Adrian · Sydney',
    description: 'Selo circular náutico com farol em linha fina, faixa curva e nomes em arco.',
    category: 'viagem',
    defaultMaterial: 'canvas',
    defaultCoverColor: '#23688C',
    defaultFoilColor: '#FFFFFF',
    defaultTextColor: '#FFFFFF',
    defaultFont: 'italiana_tenor',
    defaultOverlay: 0.24,
    defaultOrnament: 'lighthouse_banner',
  },
  {
    id: 'barbara_copperplate',
    name: 'Copperplate Clássico',
    inspiration: 'Barbara & Henrique',
    description: 'Caligrafia inglesa formal Spencerian com arabesco simétrico e data em negrito.',
    category: 'romantico',
    defaultMaterial: 'canvas',
    defaultCoverColor: '#231D18',
    defaultFoilColor: '#F3EDE2',
    defaultTextColor: '#FFFFFF',
    defaultFont: 'mrdehavilland_montserrat',
    defaultOverlay: 0.34,
    defaultOrnament: 'copperplate_flourish',
  },
  {
    id: 'fd_chalk_seal',
    name: 'Selo Monograma Giz',
    inspiration: 'F | D · Elisa e Diego',
    description: 'Carimbo circular duplo em efeito giz artesanal com iniciais separadas por ramo.',
    category: 'monograma',
    defaultMaterial: 'canvas',
    defaultCoverColor: '#9DAEB4',
    defaultFoilColor: '#F5F5F2',
    defaultTextColor: '#FFFFFF',
    defaultFont: 'cormorant_montserrat',
    defaultOverlay: 0.16,
    defaultOrnament: 'citrus_center_branch',
  },
  {
    id: 'isabella_mountains',
    name: 'Montanhas & Brush',
    inspiration: 'Isabella e Hugo · Chile',
    description: 'Escrita brush expressiva empilhada abaixo de trio geométrico de montanhas.',
    category: 'viagem',
    defaultMaterial: 'canvas',
    defaultCoverColor: '#E5E7E9',
    defaultFoilColor: '#484544',
    defaultTextColor: '#3A3735',
    defaultFont: 'satisfy_tenor',
    defaultOverlay: 0.12,
    defaultOrnament: 'mountain_trio',
  },
  {
    id: 'laura_yarn_heart',
    name: 'Coração de Lã Newborn',
    inspiration: 'Laura · Dez Dias',
    description: 'Coração em fio de lã terracota com linha solta e legendas laterais horizontais.',
    category: 'familia',
    defaultMaterial: 'matte',
    defaultCoverColor: '#F7F5F2',
    defaultFoilColor: '#B54238',
    defaultTextColor: '#8C6258',
    defaultFont: 'amatic_tenor',
    defaultOverlay: 0.06,
    defaultOrnament: 'yarn_heart',
  },
  {
    id: 'melina_vine',
    name: 'Vinha Botânica Ouro',
    inspiration: 'Melina · Doce Espera',
    description: 'Caligrafia fluida em dourado areia sob vinha floral com espirais delicadas.',
    category: 'familia',
    defaultMaterial: 'linen',
    defaultCoverColor: '#EFECE6',
    defaultFoilColor: '#A88C61',
    defaultTextColor: '#9C8056',
    defaultFont: 'beaurivage_tenor',
    defaultOverlay: 0.06,
    defaultOrnament: 'botanical_vine_bloom',
  },
  {
    id: 'larissa_lotus',
    name: 'Lótus Aquarela Rosa',
    inspiration: 'Larissa · Newborn',
    description: 'Flor de lótus em aquarela rosa suave sobre caligrafia fina branca.',
    category: 'familia',
    defaultMaterial: 'canvas',
    defaultCoverColor: '#2E2B2A',
    defaultFoilColor: '#F5C4D2',
    defaultTextColor: '#FFFFFF',
    defaultFont: 'petitformal_cormorant',
    defaultOverlay: 0.24,
    defaultOrnament: 'lotus_blossom_color',
  },
];

export function deriveDefaultMonogram(title: string): string {
  const clean = String(title || '').trim();
  if (!clean) return 'FL';
  const parts = clean
    .split(/\s*(?:&|e|\+|\/|-|·)\s*/i)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase();
  }
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0] || ''}${words[1][0] || ''}`.toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
}

export function createDefaultCoverConfig(
  collection: any,
  projectImages: string[],
  overrideStyle?: CoverStyleId
): PhotobookCoverConfig {
  const styleDef =
    COVER_STYLE_DEFS.find((s) => s.id === (overrideStyle || 'caligrafia_ramo')) ||
    COVER_STYLE_DEFS[0];
  const rawTitle =
    collection?.albumSettings?.nome ||
    collection?.title ||
    collection?.name ||
    'Nossa História';
  const rawDate = collection?.date || collection?.eventDate || '2026';
  const formattedDate = (() => {
    const str = String(rawDate || '').trim();
    if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
      const [y, m, d] = str.slice(0, 10).split('-');
      return `${d} . ${m} . ${y}`;
    }
    return str || '2026';
  })();

  const primaryPhoto =
    collection?.albumCoverConfig?.photoUrl ||
    collection?.cover ||
    projectImages[0] ||
    '';

  const secondaryPhotos = projectImages.filter((u) => u !== primaryPhoto).slice(0, 2);

  return {
    styleId: styleDef.id,
    photoUrl: primaryPhoto,
    secondaryPhotos,
    title: rawTitle,
    subtitle: 'THE WEDDING',
    dateText: formattedDate,
    monogram: deriveDefaultMonogram(rawTitle),
    spineText: `${rawTitle}  ·  ${formattedDate}`,
    backText: 'Uma história contada através de luz, silêncios e memórias inesquecíveis.',
    material: styleDef.defaultMaterial,
    coverColor: styleDef.defaultCoverColor,
    foilColor: styleDef.defaultFoilColor,
    textColor: styleDef.defaultTextColor,
    fontPairing: styleDef.defaultFont,
    overlayOpacity: styleDef.defaultOverlay,
    photoZoom: 1,
    photoFocusX: 50,
    photoFocusY: 50,
    showBorderFrame: false,
    ornamentId: styleDef.defaultOrnament ?? 'botanical_sprig',
    identityPositionY: 46,
    nameScale: 'balanced',
  };
}

/**
 * Geometric cell rect normalized to 0..1 of a page/spread area.
 * Using exact rects keeps BOTH the HTML editor AND Canvas/3D/PDF renderer 100% identical!
 */
export interface LayoutCell {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface PageLayoutPreset {
  id: string;
  label: string;
  category: 'clean' | 'editorial' | 'grid';
  cells: LayoutCell[];
}

export function getLayoutPresetsForCount(count: number): PageLayoutPreset[] {
  if (count <= 0) return [];
  if (count === 1) {
    return [
      { id: '1-full', label: 'Full Bleed Hero', category: 'clean', cells: [{ x: 0, y: 0, w: 1, h: 1 }] },
      { id: '1-matte-close', label: 'Respiro Fechamento', category: 'editorial', cells: [{ x: 0.18, y: 0.14, w: 0.64, h: 0.72 }] },
      { id: '1-center', label: 'Bloco Central Limpo', category: 'editorial', cells: [{ x: 0.1, y: 0.1, w: 0.8, h: 0.8 }] },
      { id: '1-fine-art', label: 'Moldura Fine Art', category: 'editorial', cells: [{ x: 0.22, y: 0.12, w: 0.56, h: 0.76 }] },
      { id: '1-wide', label: 'Faixa Panorâmica', category: 'editorial', cells: [{ x: 0, y: 0.2, w: 1, h: 0.6 }] },
      { id: '1-tall', label: 'Coluna Vertical', category: 'editorial', cells: [{ x: 0.18, y: 0.04, w: 0.64, h: 0.92 }] },
      { id: '1-left', label: 'Retrato à Esquerda', category: 'editorial', cells: [{ x: 0, y: 0.06, w: 0.62, h: 0.88 }] },
      { id: '1-right', label: 'Retrato à Direita', category: 'editorial', cells: [{ x: 0.38, y: 0.06, w: 0.62, h: 0.88 }] },
    ];
  }
  if (count === 2) {
    return [
      { id: '2-dialogue', label: 'Duas em Diálogo', category: 'editorial', cells: [{ x: 0.02, y: 0.1, w: 0.47, h: 0.8 }, { x: 0.51, y: 0.1, w: 0.47, h: 0.8 }] },
      { id: '2-side', label: 'Lado a Lado 50/50', category: 'clean', cells: [{ x: 0, y: 0, w: 0.5, h: 1 }, { x: 0.5, y: 0, w: 0.5, h: 1 }] },
      { id: '2-70-30', label: 'Alinhado 70/30', category: 'editorial', cells: [{ x: 0, y: 0, w: 0.66, h: 1 }, { x: 0.66, y: 0, w: 0.34, h: 1 }] },
      { id: '2-30-70', label: 'Alinhado 30/70', category: 'editorial', cells: [{ x: 0, y: 0, w: 0.34, h: 1 }, { x: 0.34, y: 0, w: 0.66, h: 1 }] },
      { id: '2-hero-mini', label: 'Herói + Detalhe Dir.', category: 'editorial', cells: [{ x: 0, y: 0, w: 0.64, h: 1 }, { x: 0.68, y: 0.22, w: 0.32, h: 0.56 }] },
      { id: '2-mini-hero', label: 'Detalhe Esq. + Herói', category: 'editorial', cells: [{ x: 0, y: 0.22, w: 0.32, h: 0.56 }, { x: 0.36, y: 0, w: 0.64, h: 1 }] },
      { id: '2-stack', label: 'Empilhadas 50/50', category: 'clean', cells: [{ x: 0, y: 0, w: 1, h: 0.5 }, { x: 0, y: 0.5, w: 1, h: 0.5 }] },
      { id: '2-top-hero', label: 'Topo Largo + Base', category: 'editorial', cells: [{ x: 0, y: 0, w: 1, h: 0.64 }, { x: 0, y: 0.64, w: 1, h: 0.36 }] },
      { id: '2-bot-hero', label: 'Topo + Base Larga', category: 'editorial', cells: [{ x: 0, y: 0, w: 1, h: 0.36 }, { x: 0, y: 0.36, w: 1, h: 0.64 }] },
      { id: '2-asym-offset', label: 'Diálogo Assimétrico', category: 'editorial', cells: [{ x: 0, y: 0.04, w: 0.52, h: 0.72 }, { x: 0.54, y: 0.24, w: 0.46, h: 0.72 }] },
    ];
  }
  if (count === 3) {
    return [
      { id: '3-hero-l', label: 'Herói Esq. + 2', category: 'editorial', cells: [{ x: 0, y: 0, w: 0.58, h: 1 }, { x: 0.58, y: 0, w: 0.42, h: 0.5 }, { x: 0.58, y: 0.5, w: 0.42, h: 0.5 }] },
      { id: '3-hero-r', label: '2 + Herói Dir.', category: 'editorial', cells: [{ x: 0, y: 0, w: 0.42, h: 0.5 }, { x: 0, y: 0.5, w: 0.42, h: 0.5 }, { x: 0.42, y: 0, w: 0.58, h: 1 }] },
      { id: '3-cols', label: 'Tríptico Alinhado', category: 'clean', cells: [{ x: 0, y: 0, w: 1 / 3, h: 1 }, { x: 1 / 3, y: 0, w: 1 / 3, h: 1 }, { x: 2 / 3, y: 0, w: 1 / 3, h: 1 }] },
      { id: '3-strip', label: 'Faixa Horizontal', category: 'editorial', cells: [{ x: 0, y: 0.2, w: 1 / 3, h: 0.6 }, { x: 1 / 3, y: 0.2, w: 1 / 3, h: 0.6 }, { x: 2 / 3, y: 0.2, w: 1 / 3, h: 0.6 }] },
      { id: '3-hero-t', label: 'Herói Topo + 2', category: 'editorial', cells: [{ x: 0, y: 0, w: 1, h: 0.58 }, { x: 0, y: 0.58, w: 0.5, h: 0.42 }, { x: 0.5, y: 0.58, w: 0.5, h: 0.42 }] },
      { id: '3-hero-b', label: '2 + Herói Base', category: 'editorial', cells: [{ x: 0, y: 0, w: 0.5, h: 0.42 }, { x: 0.5, y: 0, w: 0.5, h: 0.42 }, { x: 0, y: 0.42, w: 1, h: 0.58 }] },
      { id: '3-asym', label: 'Bloco Assimétrico', category: 'editorial', cells: [{ x: 0, y: 0.06, w: 0.56, h: 0.88 }, { x: 0.58, y: 0.06, w: 0.42, h: 0.43 }, { x: 0.58, y: 0.51, w: 0.42, h: 0.43 }] },
      { id: '3-rows', label: '3 Faixas Horizontais', category: 'clean', cells: [{ x: 0, y: 0, w: 1, h: 1 / 3 }, { x: 0, y: 1 / 3, w: 1, h: 1 / 3 }, { x: 0, y: 2 / 3, w: 1, h: 1 / 3 }] },
      { id: '3-l-left', label: 'Coluna Hero + Duo Base', category: 'editorial', cells: [{ x: 0, y: 0, w: 0.46, h: 1 }, { x: 0.46, y: 0, w: 0.54, h: 0.58 }, { x: 0.46, y: 0.58, w: 0.54, h: 0.42 }] },
      { id: '3-l-right', label: 'Duo + Coluna Hero Dir.', category: 'editorial', cells: [{ x: 0, y: 0, w: 0.54, h: 0.42 }, { x: 0, y: 0.42, w: 0.54, h: 0.58 }, { x: 0.54, y: 0, w: 0.46, h: 1 }] },
    ];
  }
  if (count === 4) {
    return [
      { id: '4-grid', label: 'Grade 2×2 Simétrica', category: 'grid', cells: [{ x: 0, y: 0, w: 0.5, h: 0.5 }, { x: 0.5, y: 0, w: 0.5, h: 0.5 }, { x: 0, y: 0.5, w: 0.5, h: 0.5 }, { x: 0.5, y: 0.5, w: 0.5, h: 0.5 }] },
      { id: '4-hero-l', label: 'Herói Esq. + 3', category: 'editorial', cells: [{ x: 0, y: 0, w: 0.6, h: 1 }, { x: 0.6, y: 0, w: 0.4, h: 1 / 3 }, { x: 0.6, y: 1 / 3, w: 0.4, h: 1 / 3 }, { x: 0.6, y: 2 / 3, w: 0.4, h: 1 / 3 }] },
      { id: '4-hero-r', label: '3 + Herói Dir.', category: 'editorial', cells: [{ x: 0, y: 0, w: 0.4, h: 1 / 3 }, { x: 0, y: 1 / 3, w: 0.4, h: 1 / 3 }, { x: 0, y: 2 / 3, w: 0.4, h: 1 / 3 }, { x: 0.4, y: 0, w: 0.6, h: 1 }] },
      { id: '4-hero-t', label: 'Herói Topo + 3', category: 'editorial', cells: [{ x: 0, y: 0, w: 1, h: 0.58 }, { x: 0, y: 0.58, w: 1 / 3, h: 0.42 }, { x: 1 / 3, y: 0.58, w: 1 / 3, h: 0.42 }, { x: 2 / 3, y: 0.58, w: 1 / 3, h: 0.42 }] },
      { id: '4-hero-b', label: '3 + Herói Base', category: 'editorial', cells: [{ x: 0, y: 0, w: 1 / 3, h: 0.42 }, { x: 1 / 3, y: 0, w: 1 / 3, h: 0.42 }, { x: 2 / 3, y: 0, w: 1 / 3, h: 0.42 }, { x: 0, y: 0.42, w: 1, h: 0.58 }] },
      { id: '4-mirror', label: 'Espelhada (Making Of)', category: 'editorial', cells: [{ x: 0, y: 0, w: 0.3, h: 1 }, { x: 0.3, y: 0, w: 0.4, h: 0.5 }, { x: 0.3, y: 0.5, w: 0.4, h: 0.5 }, { x: 0.7, y: 0, w: 0.3, h: 1 }] },
      { id: '4-compact', label: 'Detalhes 2×2 Compacto', category: 'editorial', cells: [{ x: 0.12, y: 0.12, w: 0.37, h: 0.37 }, { x: 0.51, y: 0.12, w: 0.37, h: 0.37 }, { x: 0.12, y: 0.51, w: 0.37, h: 0.37 }, { x: 0.51, y: 0.51, w: 0.37, h: 0.37 }] },
      { id: '4-strip', label: 'Faixa 4 Fotos', category: 'editorial', cells: [{ x: 0, y: 0.24, w: 0.25, h: 0.52 }, { x: 0.25, y: 0.24, w: 0.25, h: 0.52 }, { x: 0.5, y: 0.24, w: 0.25, h: 0.52 }, { x: 0.75, y: 0.24, w: 0.25, h: 0.52 }] },
      { id: '4-mag-l', label: 'Revista Esq. + 2+1', category: 'editorial', cells: [{ x: 0, y: 0, w: 0.48, h: 1 }, { x: 0.48, y: 0, w: 0.52, h: 0.54 }, { x: 0.48, y: 0.54, w: 0.26, h: 0.46 }, { x: 0.74, y: 0.54, w: 0.26, h: 0.46 }] },
      { id: '4-cols', label: '4 Colunas Verticais', category: 'grid', cells: [{ x: 0, y: 0, w: 0.25, h: 1 }, { x: 0.25, y: 0, w: 0.25, h: 1 }, { x: 0.5, y: 0, w: 0.25, h: 1 }, { x: 0.75, y: 0, w: 0.25, h: 1 }] },
    ];
  }
  if (count === 5) {
    return [
      { id: '5-hero-l4', label: 'Hero Esq. + Grade 4', category: 'editorial', cells: [{ x: 0, y: 0, w: 0.5, h: 1 }, { x: 0.5, y: 0, w: 0.25, h: 0.5 }, { x: 0.75, y: 0, w: 0.25, h: 0.5 }, { x: 0.5, y: 0.5, w: 0.25, h: 0.5 }, { x: 0.75, y: 0.5, w: 0.25, h: 0.5 }] },
      { id: '5-4-hero-r', label: 'Grade 4 + Hero Dir.', category: 'editorial', cells: [{ x: 0, y: 0, w: 0.25, h: 0.5 }, { x: 0.25, y: 0, w: 0.25, h: 0.5 }, { x: 0, y: 0.5, w: 0.25, h: 0.5 }, { x: 0.25, y: 0.5, w: 0.25, h: 0.5 }, { x: 0.5, y: 0, w: 0.5, h: 1 }] },
      { id: '5-hero-c', label: 'Simetria Espelhada', category: 'editorial', cells: [{ x: 0, y: 0, w: 0.28, h: 0.5 }, { x: 0, y: 0.5, w: 0.28, h: 0.5 }, { x: 0.28, y: 0, w: 0.44, h: 1 }, { x: 0.72, y: 0, w: 0.28, h: 0.5 }, { x: 0.72, y: 0.5, w: 0.28, h: 0.5 }] },
      { id: '5-ed-t', label: 'Editorial 2+3', category: 'editorial', cells: [{ x: 0, y: 0, w: 0.58, h: 0.54 }, { x: 0.58, y: 0, w: 0.42, h: 0.54 }, { x: 0, y: 0.54, w: 1 / 3, h: 0.46 }, { x: 1 / 3, y: 0.54, w: 1 / 3, h: 0.46 }, { x: 2 / 3, y: 0.54, w: 1 / 3, h: 0.46 }] },
      { id: '5-ed-b', label: 'Editorial 3+2', category: 'editorial', cells: [{ x: 0, y: 0, w: 1 / 3, h: 0.46 }, { x: 1 / 3, y: 0, w: 1 / 3, h: 0.46 }, { x: 2 / 3, y: 0, w: 1 / 3, h: 0.46 }, { x: 0, y: 0.46, w: 0.42, h: 0.54 }, { x: 0.42, y: 0.46, w: 0.58, h: 0.54 }] },
      { id: '5-cols-32', label: 'Colunas 3 + 2', category: 'grid', cells: [{ x: 0, y: 0, w: 0.46, h: 1 / 3 }, { x: 0, y: 1 / 3, w: 0.46, h: 1 / 3 }, { x: 0, y: 2 / 3, w: 0.46, h: 1 / 3 }, { x: 0.46, y: 0, w: 0.54, h: 0.5 }, { x: 0.46, y: 0.5, w: 0.54, h: 0.5 }] },
      { id: '5-cols-23', label: 'Colunas 2 + 3', category: 'grid', cells: [{ x: 0, y: 0, w: 0.54, h: 0.5 }, { x: 0, y: 0.5, w: 0.54, h: 0.5 }, { x: 0.54, y: 0, w: 0.46, h: 1 / 3 }, { x: 0.54, y: 1 / 3, w: 0.46, h: 1 / 3 }, { x: 0.54, y: 2 / 3, w: 0.46, h: 1 / 3 }] },
      { id: '5-strip', label: 'Faixa 5 Fotos', category: 'editorial', cells: [{ x: 0, y: 0.26, w: 0.2, h: 0.48 }, { x: 0.2, y: 0.26, w: 0.2, h: 0.48 }, { x: 0.4, y: 0.26, w: 0.2, h: 0.48 }, { x: 0.6, y: 0.26, w: 0.2, h: 0.48 }, { x: 0.8, y: 0.26, w: 0.2, h: 0.48 }] },
      { id: '5-hero-t4', label: 'Hero Topo + Faixa 4', category: 'editorial', cells: [{ x: 0, y: 0, w: 1, h: 0.56 }, { x: 0, y: 0.56, w: 0.25, h: 0.44 }, { x: 0.25, y: 0.56, w: 0.25, h: 0.44 }, { x: 0.5, y: 0.56, w: 0.25, h: 0.44 }, { x: 0.75, y: 0.56, w: 0.25, h: 0.44 }] },
    ];
  }
  if (count === 6) {
    return [
      { id: '6-3x2', label: 'Detalhes Miúdos (3×2)', category: 'grid', cells: [{ x: 0, y: 0, w: 1 / 3, h: 0.5 }, { x: 1 / 3, y: 0, w: 1 / 3, h: 0.5 }, { x: 2 / 3, y: 0, w: 1 / 3, h: 0.5 }, { x: 0, y: 0.5, w: 1 / 3, h: 0.5 }, { x: 1 / 3, y: 0.5, w: 1 / 3, h: 0.5 }, { x: 2 / 3, y: 0.5, w: 1 / 3, h: 0.5 }] },
      { id: '6-2x3', label: 'Grade 2×3', category: 'grid', cells: [{ x: 0, y: 0, w: 0.5, h: 1 / 3 }, { x: 0.5, y: 0, w: 0.5, h: 1 / 3 }, { x: 0, y: 1 / 3, w: 0.5, h: 1 / 3 }, { x: 0.5, y: 1 / 3, w: 0.5, h: 1 / 3 }, { x: 0, y: 2 / 3, w: 0.5, h: 1 / 3 }, { x: 0.5, y: 2 / 3, w: 0.5, h: 1 / 3 }] },
      { id: '6-diptych-quad', label: 'Díptico + Quad', category: 'editorial', cells: [{ x: 0, y: 0, w: 0.28, h: 1 }, { x: 0.28, y: 0, w: 0.22, h: 0.5 }, { x: 0.5, y: 0, w: 0.22, h: 0.5 }, { x: 0.28, y: 0.5, w: 0.22, h: 0.5 }, { x: 0.5, y: 0.5, w: 0.22, h: 0.5 }, { x: 0.72, y: 0, w: 0.28, h: 1 }] },
      { id: '6-hero-t', label: 'Hero + 4 Apoios', category: 'editorial', cells: [{ x: 0, y: 0, w: 0.64, h: 0.56 }, { x: 0.64, y: 0, w: 0.36, h: 0.56 }, { x: 0, y: 0.56, w: 0.25, h: 0.44 }, { x: 0.25, y: 0.56, w: 0.25, h: 0.44 }, { x: 0.5, y: 0.56, w: 0.25, h: 0.44 }, { x: 0.75, y: 0.56, w: 0.25, h: 0.44 }] },
      { id: '6-ed-24', label: 'Editorial 2+4', category: 'editorial', cells: [{ x: 0, y: 0, w: 0.5, h: 0.56 }, { x: 0.5, y: 0, w: 0.5, h: 0.56 }, { x: 0, y: 0.56, w: 0.25, h: 0.44 }, { x: 0.25, y: 0.56, w: 0.25, h: 0.44 }, { x: 0.5, y: 0.56, w: 0.25, h: 0.44 }, { x: 0.75, y: 0.56, w: 0.25, h: 0.44 }] },
      { id: '6-ed-42', label: 'Editorial 4+2', category: 'editorial', cells: [{ x: 0, y: 0, w: 0.25, h: 0.44 }, { x: 0.25, y: 0, w: 0.25, h: 0.44 }, { x: 0.5, y: 0, w: 0.25, h: 0.44 }, { x: 0.75, y: 0, w: 0.25, h: 0.44 }, { x: 0, y: 0.44, w: 0.5, h: 0.56 }, { x: 0.5, y: 0.44, w: 0.5, h: 0.56 }] },
      { id: '6-quad-duo', label: 'Quad Esq. + Duo Dir.', category: 'editorial', cells: [{ x: 0, y: 0, w: 0.26, h: 0.5 }, { x: 0.26, y: 0, w: 0.26, h: 0.5 }, { x: 0, y: 0.5, w: 0.26, h: 0.5 }, { x: 0.26, y: 0.5, w: 0.26, h: 0.5 }, { x: 0.52, y: 0, w: 0.48, h: 0.5 }, { x: 0.52, y: 0.5, w: 0.48, h: 0.5 }] },
      { id: '6-strip', label: 'Faixa Horizontal 6', category: 'editorial', cells: Array.from({ length: 6 }, (_, i) => ({ x: i / 6, y: 0.28, w: 1 / 6, h: 0.44 })) },
    ];
  }
  if (count === 7) {
    return [
      { id: '7-mag-l', label: 'Magazine Hero + 6', category: 'editorial', cells: [{ x: 0, y: 0, w: 0.46, h: 1 }, { x: 0.46, y: 0, w: 0.18, h: 0.5 }, { x: 0.64, y: 0, w: 0.18, h: 0.5 }, { x: 0.82, y: 0, w: 0.18, h: 0.5 }, { x: 0.46, y: 0.5, w: 0.18, h: 0.5 }, { x: 0.64, y: 0.5, w: 0.18, h: 0.5 }, { x: 0.82, y: 0.5, w: 0.18, h: 0.5 }] },
      { id: '7-mag-r', label: '6 Mosaico + Hero Dir.', category: 'editorial', cells: [{ x: 0, y: 0, w: 0.18, h: 0.5 }, { x: 0.18, y: 0, w: 0.18, h: 0.5 }, { x: 0.36, y: 0, w: 0.18, h: 0.5 }, { x: 0, y: 0.5, w: 0.18, h: 0.5 }, { x: 0.18, y: 0.5, w: 0.18, h: 0.5 }, { x: 0.36, y: 0.5, w: 0.18, h: 0.5 }, { x: 0.54, y: 0, w: 0.46, h: 1 }] },
      { id: '7-asym-43', label: 'Assimetria 4 + 3', category: 'grid', cells: [{ x: 0, y: 0, w: 0.27, h: 0.5 }, { x: 0.27, y: 0, w: 0.27, h: 0.5 }, { x: 0, y: 0.5, w: 0.27, h: 0.5 }, { x: 0.27, y: 0.5, w: 0.27, h: 0.5 }, { x: 0.54, y: 0, w: 0.46, h: 1 / 3 }, { x: 0.54, y: 1 / 3, w: 0.46, h: 1 / 3 }, { x: 0.54, y: 2 / 3, w: 0.46, h: 1 / 3 }] },
      { id: '7-row-34', label: 'Faixas 3 + 4', category: 'editorial', cells: [{ x: 0, y: 0, w: 1 / 3, h: 0.52 }, { x: 1 / 3, y: 0, w: 1 / 3, h: 0.52 }, { x: 2 / 3, y: 0, w: 1 / 3, h: 0.52 }, { x: 0, y: 0.52, w: 0.25, h: 0.48 }, { x: 0.25, y: 0.52, w: 0.25, h: 0.48 }, { x: 0.5, y: 0.52, w: 0.25, h: 0.48 }, { x: 0.75, y: 0.52, w: 0.25, h: 0.48 }] },
      { id: '7-row-43', label: 'Faixas 4 + 3', category: 'editorial', cells: [{ x: 0, y: 0, w: 0.25, h: 0.48 }, { x: 0.25, y: 0, w: 0.25, h: 0.48 }, { x: 0.5, y: 0, w: 0.25, h: 0.48 }, { x: 0.75, y: 0, w: 0.25, h: 0.48 }, { x: 0, y: 0.48, w: 1 / 3, h: 0.52 }, { x: 1 / 3, y: 0.48, w: 1 / 3, h: 0.52 }, { x: 2 / 3, y: 0.48, w: 1 / 3, h: 0.52 }] },
      { id: '7-center', label: 'Hero Central + 6', category: 'editorial', cells: [{ x: 0, y: 0, w: 0.28, h: 1 / 3 }, { x: 0, y: 1 / 3, w: 0.28, h: 1 / 3 }, { x: 0, y: 2 / 3, w: 0.28, h: 1 / 3 }, { x: 0.28, y: 0, w: 0.44, h: 1 }, { x: 0.72, y: 0, w: 0.28, h: 1 / 3 }, { x: 0.72, y: 1 / 3, w: 0.28, h: 1 / 3 }, { x: 0.72, y: 2 / 3, w: 0.28, h: 1 / 3 }] },
    ];
  }
  if (count === 8) {
    return [
      { id: '8-4x2', label: 'Galeria 4×2 Uniforme', category: 'grid', cells: [...Array.from({ length: 4 }, (_, i) => ({ x: i * 0.25, y: 0, w: 0.25, h: 0.5 })), ...Array.from({ length: 4 }, (_, i) => ({ x: i * 0.25, y: 0.5, w: 0.25, h: 0.5 }))] },
      { id: '8-2x4', label: 'Galeria 2×4', category: 'grid', cells: [...Array.from({ length: 4 }, (_, i) => ({ x: 0, y: i * 0.25, w: 0.5, h: 0.25 })), ...Array.from({ length: 4 }, (_, i) => ({ x: 0.5, y: i * 0.25, w: 0.5, h: 0.25 }))] },
      { id: '8-dual-quad', label: 'Dual 4-Block (2×2 | 2×2)', category: 'editorial', cells: [{ x: 0, y: 0.08, w: 0.23, h: 0.42 }, { x: 0.23, y: 0.08, w: 0.23, h: 0.42 }, { x: 0, y: 0.5, w: 0.23, h: 0.42 }, { x: 0.23, y: 0.5, w: 0.23, h: 0.42 }, { x: 0.54, y: 0.08, w: 0.23, h: 0.42 }, { x: 0.77, y: 0.08, w: 0.23, h: 0.42 }, { x: 0.54, y: 0.5, w: 0.23, h: 0.42 }, { x: 0.77, y: 0.5, w: 0.23, h: 0.42 }] },
      { id: '8-rows-323', label: 'Faixas 3 + 2 + 3', category: 'editorial', cells: [{ x: 0, y: 0, w: 1 / 3, h: 0.3 }, { x: 1 / 3, y: 0, w: 1 / 3, h: 0.3 }, { x: 2 / 3, y: 0, w: 1 / 3, h: 0.3 }, { x: 0, y: 0.3, w: 0.5, h: 0.4 }, { x: 0.5, y: 0.3, w: 0.5, h: 0.4 }, { x: 0, y: 0.7, w: 1 / 3, h: 0.3 }, { x: 1 / 3, y: 0.7, w: 1 / 3, h: 0.3 }, { x: 2 / 3, y: 0.7, w: 1 / 3, h: 0.3 }] },
      { id: '8-hero-7', label: 'Mural Hero + 7', category: 'editorial', cells: [{ x: 0, y: 0, w: 0.46, h: 0.64 }, { x: 0.46, y: 0, w: 0.27, h: 0.32 }, { x: 0.73, y: 0, w: 0.27, h: 0.32 }, { x: 0.46, y: 0.32, w: 0.27, h: 0.32 }, { x: 0.73, y: 0.32, w: 0.27, h: 0.32 }, { x: 0, y: 0.64, w: 1 / 3, h: 0.36 }, { x: 1 / 3, y: 0.64, w: 1 / 3, h: 0.36 }, { x: 2 / 3, y: 0.64, w: 1 / 3, h: 0.36 }] },
    ];
  }

  // Dynamic balanced grid for 9+ photos so zero cells ever overflow
  const cols = Math.ceil(Math.sqrt(count));
  const rows = Math.ceil(count / cols);
  const cells: LayoutCell[] = [];
  for (let i = 0; i < count; i++) {
    const r = Math.floor(i / cols);
    const c = i % cols;
    const isLastRow = r === rows - 1;
    const itemsInRow = isLastRow ? count - r * cols : cols;
    const w = 1 / itemsInRow;
    cells.push({
      x: c * w,
      y: r / rows,
      w,
      h: 1 / rows,
    });
  }
  return [{ id: `${count}-auto`, label: `Grade ${count}`, category: 'grid', cells }];
}

export function getLayoutCells(
  count: number,
  layoutIdx = 0,
  customCells?: LayoutCell[] | null
): LayoutCell[] {
  if (Array.isArray(customCells) && customCells.length === count && count > 0) {
    return customCells;
  }
  const presets = getLayoutPresetsForCount(count);
  if (presets.length === 0) return [];
  const safeIdx = ((Number(layoutIdx) || 0) % presets.length + presets.length) % presets.length;
  return presets[safeIdx].cells;
}

/**
 * Smart distribution inspired by SmartAlbums / Fundy:
 * Distributes images across target spreads smoothly (never leaving accidental empty pages unless 0 photos),
 * mixing hero 1-photo spreads with balanced 2–4 photo spreads for editorial pacing.
 */
export function buildSmartSpreads(
  images: string[],
  targetSpreads: number,
  options?: {
    mode?: 'smart' | 'average';
    startWithHero?: boolean;
    endWithHero?: boolean;
  }
): { pages: string[][]; layouts: Record<number, number>; panoSpreads: number[] } {
  const total = images.length;
  if (total === 0) return { pages: [[], []], layouts: {}, panoSpreads: [] };

  const safeSpreads = Math.max(1, Math.min(total, Math.round(targetSpreads || Math.ceil(total / 4))));
  const pages: string[][] = [];
  const layouts: Record<number, number> = {};
  const panoSpreads: number[] = [];

  const mode = options?.mode || 'smart';
  let cursor = 0;

  if (mode === 'average' || safeSpreads === 1) {
    const base = Math.floor(total / safeSpreads);
    const rem = total % safeSpreads;
    for (let s = 0; s < safeSpreads; s++) {
      const count = base + (s < rem ? 1 : 0);
      const chunk = images.slice(cursor, cursor + count);
      cursor += count;
      if (chunk.length === 1) {
        pages.push(chunk, []);
        layouts[s * 2] = 0;
        panoSpreads.push(s);
      } else {
        const leftCount = Math.ceil(chunk.length / 2);
        pages.push(chunk.slice(0, leftCount), chunk.slice(leftCount));
        layouts[s * 2] = s % Math.max(1, getLayoutPresetsForCount(leftCount).length);
        layouts[s * 2 + 1] = (s + 1) % Math.max(1, getLayoutPresetsForCount(chunk.length - leftCount).length);
      }
    }
    return { pages, layouts, panoSpreads };
  }

  // Editorial smart pacing: optional opening & closing hero spreads
  const spreadCounts = new Array<number>(safeSpreads).fill(0);
  let remaining = total;
  let startIdx = 0;
  let endIdx = safeSpreads - 1;

  if (options?.startWithHero !== false && safeSpreads >= 2 && remaining >= safeSpreads) {
    spreadCounts[0] = 1;
    remaining -= 1;
    startIdx = 1;
  }
  if (options?.endWithHero !== false && safeSpreads >= 3 && remaining >= safeSpreads - 1) {
    spreadCounts[safeSpreads - 1] = 1;
    remaining -= 1;
    endIdx = safeSpreads - 2;
  }

  const middleSlots = Math.max(1, endIdx - startIdx + 1);
  const avg = Math.floor(remaining / middleSlots);
  let extra = remaining % middleSlots;
  for (let s = startIdx; s <= endIdx; s++) {
    const add = avg + (extra > 0 ? 1 : 0);
    if (extra > 0) extra--;
    spreadCounts[s] = add;
  }

  for (let s = 0; s < safeSpreads; s++) {
    const count = Math.max(0, spreadCounts[s]);
    const chunk = images.slice(cursor, cursor + count);
    cursor += count;
    if (chunk.length === 0) {
      pages.push([], []);
    } else if (chunk.length === 1) {
      pages.push(chunk, []);
      layouts[s * 2] = 0;
      panoSpreads.push(s);
    } else if (chunk.length === 2) {
      pages.push([chunk[0]], [chunk[1]]);
      layouts[s * 2] = 0;
      layouts[s * 2 + 1] = 0;
    } else if (chunk.length === 3) {
      const flip = s % 2 === 1;
      const left = flip ? chunk.slice(0, 2) : chunk.slice(0, 1);
      const right = flip ? chunk.slice(2) : chunk.slice(1);
      pages.push(left, right);
      layouts[s * 2] = s % Math.max(1, getLayoutPresetsForCount(left.length).length);
      layouts[s * 2 + 1] = (s + 1) % Math.max(1, getLayoutPresetsForCount(right.length).length);
    } else {
      const leftCount = Math.ceil(chunk.length / 2);
      const left = chunk.slice(0, leftCount);
      const right = chunk.slice(leftCount);
      pages.push(left, right);
      layouts[s * 2] = s % Math.max(1, getLayoutPresetsForCount(left.length).length);
      layouts[s * 2 + 1] = (s + 2) % Math.max(1, getLayoutPresetsForCount(right.length).length);
    }
  }

  return { pages, layouts, panoSpreads };
}
