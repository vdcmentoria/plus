import type { EditorialCategory, EditorialOrnamentId } from '../../data/editorialCoverPresets';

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
  | 'aquarela_serif';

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
  | 'sacramento_montserrat';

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
}

export interface PhotobookPreflightIssue {
  id: string;
  spreadIndex: number;
  pageIndex: number;
  imgIndex: number;
  severity: 'warning' | 'error';
  code: 'LOW_DPI' | 'HIGH_CROP' | 'CENTER_CREASE';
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
  { name: 'Areia Linho', hex: '#DDD3C4', suggestedText: '#2C2520' },
  { name: 'Algodão Cru', hex: '#F3EFE8', suggestedText: '#292524' },
  { name: 'Taupe Editorial', hex: '#A99988', suggestedText: '#FFFFFF' },
  { name: 'Terracota', hex: '#9E4B35', suggestedText: '#F8F2E8' },
  { name: 'Oliva Seco', hex: '#525A48', suggestedText: '#F4F1EA' },
  { name: 'Azul Marinho', hex: '#1F2C3D', suggestedText: '#F3E7CC' },
  { name: 'Veludo Vinho', hex: '#4A1E25', suggestedText: '#F3E3C3' },
  { name: 'Caramelo', hex: '#7A4E2D', suggestedText: '#FAF3E7' },
  { name: 'Grafite', hex: '#2B2C2E', suggestedText: '#F5F0E6' },
  { name: 'Preto Fosco', hex: '#141414', suggestedText: '#EDE6D6' },
];

export const COVER_FOIL_SWATCHES: { name: string; hex: string }[] = [
  { name: 'Ouro', hex: '#D4AF37' },
  { name: 'Champagne', hex: '#E6CFA0' },
  { name: 'Cobre', hex: '#C07A48' },
  { name: 'Prata', hex: '#E2E4E8' },
  { name: 'Branco', hex: '#FFFFFF' },
  { name: 'Grafite', hex: '#1D1D1F' },
];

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
    COVER_STYLE_DEFS.find((s) => s.id === (overrideStyle || 'celso_editorial')) ||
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
    subtitle: 'EDIÇÃO FINE ART',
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
    showBorderFrame: true,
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
      { id: '1-matte-close', label: 'Respiro Fechamento', category: 'editorial', cells: [{ x: 0.2, y: 0.16, w: 0.6, h: 0.68 }] },
      { id: '1-center', label: 'Moldura Clássica', category: 'editorial', cells: [{ x: 0.1, y: 0.1, w: 0.8, h: 0.8 }] },
      { id: '1-wide', label: 'Panorâmica Central', category: 'editorial', cells: [{ x: 0, y: 0.18, w: 1, h: 0.64 }] },
      { id: '1-tall', label: 'Retrato Vertical', category: 'editorial', cells: [{ x: 0.18, y: 0, w: 0.64, h: 1 }] },
      { id: '1-passe', label: 'Passe-Partout', category: 'editorial', cells: [{ x: 0.14, y: 0.14, w: 0.72, h: 0.72 }] },
    ];
  }
  if (count === 2) {
    return [
      { id: '2-side', label: 'Lado a Lado', category: 'clean', cells: [{ x: 0, y: 0, w: 0.5, h: 1 }, { x: 0.5, y: 0, w: 0.5, h: 1 }] },
      { id: '2-70-30', label: 'Editorial 70/30', category: 'editorial', cells: [{ x: 0, y: 0.04, w: 0.68, h: 0.92 }, { x: 0.68, y: 0.18, w: 0.32, h: 0.64 }] },
      { id: '2-30-70', label: 'Editorial 30/70', category: 'editorial', cells: [{ x: 0, y: 0.18, w: 0.32, h: 0.64 }, { x: 0.32, y: 0.04, w: 0.68, h: 0.92 }] },
      { id: '2-stack', label: 'Empilhadas', category: 'clean', cells: [{ x: 0, y: 0, w: 1, h: 0.5 }, { x: 0, y: 0.5, w: 1, h: 0.5 }] },
      { id: '2-big-l', label: 'Destaque Esq. 60/40', category: 'editorial', cells: [{ x: 0, y: 0, w: 0.62, h: 1 }, { x: 0.62, y: 0.12, w: 0.38, h: 0.76 }] },
      { id: '2-big-r', label: 'Destaque Dir. 40/60', category: 'editorial', cells: [{ x: 0, y: 0.12, w: 0.38, h: 0.76 }, { x: 0.38, y: 0, w: 0.62, h: 1 }] },
      { id: '2-big-t', label: 'Destaque Topo', category: 'editorial', cells: [{ x: 0, y: 0, w: 1, h: 0.66 }, { x: 0, y: 0.66, w: 1, h: 0.34 }] },
      { id: '2-big-b', label: 'Destaque Base', category: 'editorial', cells: [{ x: 0, y: 0, w: 1, h: 0.34 }, { x: 0, y: 0.34, w: 1, h: 0.66 }] },
      { id: '2-asym', label: 'Assimetria Suave', category: 'editorial', cells: [{ x: 0, y: 0.06, w: 0.56, h: 0.88 }, { x: 0.56, y: 0.2, w: 0.44, h: 0.6 }] },
    ];
  }
  if (count === 3) {
    return [
      { id: '3-hero-l', label: 'Âncora Esq. + 2', category: 'editorial', cells: [{ x: 0, y: 0, w: 0.58, h: 1 }, { x: 0.58, y: 0, w: 0.42, h: 0.5 }, { x: 0.58, y: 0.5, w: 0.42, h: 0.5 }] },
      { id: '3-hero-r', label: '2 + Âncora Dir.', category: 'editorial', cells: [{ x: 0, y: 0, w: 0.42, h: 0.5 }, { x: 0, y: 0.5, w: 0.42, h: 0.5 }, { x: 0.42, y: 0, w: 0.58, h: 1 }] },
      { id: '3-triptych-mat', label: 'Tríptico Editorial', category: 'editorial', cells: [{ x: 0.02, y: 0.14, w: 0.30, h: 0.72 }, { x: 0.35, y: 0.08, w: 0.30, h: 0.84 }, { x: 0.68, y: 0.14, w: 0.30, h: 0.72 }] },
      { id: '3-hero-t', label: 'Hero Topo + 2', category: 'editorial', cells: [{ x: 0, y: 0, w: 1, h: 0.58 }, { x: 0, y: 0.58, w: 0.5, h: 0.42 }, { x: 0.5, y: 0.58, w: 0.5, h: 0.42 }] },
      { id: '3-hero-b', label: '2 + Hero Base', category: 'editorial', cells: [{ x: 0, y: 0, w: 0.5, h: 0.42 }, { x: 0.5, y: 0, w: 0.5, h: 0.42 }, { x: 0, y: 0.42, w: 1, h: 0.58 }] },
      { id: '3-cols', label: 'Tríptico Vertical', category: 'grid', cells: [{ x: 0, y: 0, w: 1 / 3, h: 1 }, { x: 1 / 3, y: 0, w: 1 / 3, h: 1 }, { x: 2 / 3, y: 0, w: 1 / 3, h: 1 }] },
      { id: '3-rows', label: 'Tríptico Horizontal', category: 'grid', cells: [{ x: 0, y: 0, w: 1, h: 1 / 3 }, { x: 0, y: 1 / 3, w: 1, h: 1 / 3 }, { x: 0, y: 2 / 3, w: 1, h: 1 / 3 }] },
    ];
  }
  if (count === 4) {
    return [
      { id: '4-hero-l', label: 'Âncora Esq. + 3', category: 'editorial', cells: [{ x: 0, y: 0, w: 0.62, h: 1 }, { x: 0.62, y: 0, w: 0.38, h: 1 / 3 }, { x: 0.62, y: 1 / 3, w: 0.38, h: 1 / 3 }, { x: 0.62, y: 2 / 3, w: 0.38, h: 1 / 3 }] },
      { id: '4-hero-r', label: '3 + Âncora Dir.', category: 'editorial', cells: [{ x: 0, y: 0, w: 0.38, h: 1 / 3 }, { x: 0, y: 1 / 3, w: 0.38, h: 1 / 3 }, { x: 0, y: 2 / 3, w: 0.38, h: 1 / 3 }, { x: 0.38, y: 0, w: 0.62, h: 1 }] },
      { id: '4-hero-t', label: 'Hero Topo + 3', category: 'editorial', cells: [{ x: 0, y: 0, w: 1, h: 0.62 }, { x: 0, y: 0.62, w: 1 / 3, h: 0.38 }, { x: 1 / 3, y: 0.62, w: 1 / 3, h: 0.38 }, { x: 2 / 3, y: 0.62, w: 1 / 3, h: 0.38 }] },
      { id: '4-grid', label: 'Grade 2×2 Limpa', category: 'grid', cells: [{ x: 0, y: 0, w: 0.5, h: 0.5 }, { x: 0.5, y: 0, w: 0.5, h: 0.5 }, { x: 0, y: 0.5, w: 0.5, h: 0.5 }, { x: 0.5, y: 0.5, w: 0.5, h: 0.5 }] },
      { id: '4-asym', label: 'Assimétrico Fine Art', category: 'editorial', cells: [{ x: 0, y: 0, w: 0.5, h: 0.62 }, { x: 0.5, y: 0, w: 0.5, h: 0.38 }, { x: 0, y: 0.62, w: 0.5, h: 0.38 }, { x: 0.5, y: 0.38, w: 0.5, h: 0.62 }] },
    ];
  }
  if (count === 5) {
    return [
      { id: '5-ed-t', label: 'Editorial 2+3', category: 'editorial', cells: [{ x: 0, y: 0, w: 0.62, h: 0.54 }, { x: 0.62, y: 0, w: 0.38, h: 0.54 }, { x: 0, y: 0.54, w: 1 / 3, h: 0.46 }, { x: 1 / 3, y: 0.54, w: 1 / 3, h: 0.46 }, { x: 2 / 3, y: 0.54, w: 1 / 3, h: 0.46 }] },
      { id: '5-ed-b', label: 'Editorial 3+2', category: 'editorial', cells: [{ x: 0, y: 0, w: 1 / 3, h: 0.46 }, { x: 1 / 3, y: 0, w: 1 / 3, h: 0.46 }, { x: 2 / 3, y: 0, w: 1 / 3, h: 0.46 }, { x: 0, y: 0.46, w: 0.38, h: 0.54 }, { x: 0.38, y: 0.46, w: 0.62, h: 0.54 }] },
      { id: '5-hero-c', label: 'Coluna Central', category: 'editorial', cells: [{ x: 0, y: 0, w: 0.28, h: 0.5 }, { x: 0, y: 0.5, w: 0.28, h: 0.5 }, { x: 0.28, y: 0, w: 0.44, h: 1 }, { x: 0.72, y: 0, w: 0.28, h: 0.5 }, { x: 0.72, y: 0.5, w: 0.28, h: 0.5 }] },
    ];
  }
  if (count === 6) {
    return [
      { id: '6-3x2', label: 'Grade 3×2', category: 'grid', cells: [{ x: 0, y: 0, w: 1 / 3, h: 0.5 }, { x: 1 / 3, y: 0, w: 1 / 3, h: 0.5 }, { x: 2 / 3, y: 0, w: 1 / 3, h: 0.5 }, { x: 0, y: 0.5, w: 1 / 3, h: 0.5 }, { x: 1 / 3, y: 0.5, w: 1 / 3, h: 0.5 }, { x: 2 / 3, y: 0.5, w: 1 / 3, h: 0.5 }] },
      { id: '6-2x3', label: 'Grade 2×3', category: 'grid', cells: [{ x: 0, y: 0, w: 0.5, h: 1 / 3 }, { x: 0.5, y: 0, w: 0.5, h: 1 / 3 }, { x: 0, y: 1 / 3, w: 0.5, h: 1 / 3 }, { x: 0.5, y: 1 / 3, w: 0.5, h: 1 / 3 }, { x: 0, y: 2 / 3, w: 0.5, h: 1 / 3 }, { x: 0.5, y: 2 / 3, w: 0.5, h: 1 / 3 }] },
      { id: '6-hero-t', label: 'Hero + 4', category: 'editorial', cells: [{ x: 0, y: 0, w: 0.66, h: 0.58 }, { x: 0.66, y: 0, w: 0.34, h: 0.58 }, { x: 0, y: 0.58, w: 0.25, h: 0.42 }, { x: 0.25, y: 0.58, w: 0.25, h: 0.42 }, { x: 0.5, y: 0.58, w: 0.25, h: 0.42 }, { x: 0.75, y: 0.58, w: 0.25, h: 0.42 }] },
    ];
  }

  // Dynamic balanced grid for 7+ photos so zero cells ever overflow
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
