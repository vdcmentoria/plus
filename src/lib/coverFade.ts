// Silky multi-stop bottom fade gradient engine for Gallery, Folder & Category Covers

export type CoverBottomFadeMode = 'none' | 'bg' | 'white' | 'black' | 'custom';

export const DEFAULT_COVER_BOTTOM_FADE_HEIGHT = 48; // % of cover height from bottom upward
export const DEFAULT_COVER_BOTTOM_FADE_CUSTOM_COLOR = '#FFFFFF';

export const COVER_BOTTOM_FADE_OPTIONS: {
  id: CoverBottomFadeMode;
  label: string;
  hint: string;
}[] = [
  { id: 'none', label: 'Desligado', hint: 'Sem degradê inferior' },
  { id: 'bg', label: 'Invisível (Fundo)', hint: 'Vai para a cor da galeria' },
  { id: 'white', label: 'Branco', hint: 'Transição branca suave' },
  { id: 'black', label: 'Preto', hint: 'Transição escura suave' },
  { id: 'custom', label: 'Personalizado', hint: 'Qualquer cor escolhida' },
];

export function hexToRgbTuple(hex: string): [number, number, number] {
  const clean = String(hex || '#FFFFFF').replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  if (full.length !== 6) return [255, 255, 255];
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  if ([r, g, b].some((n) => Number.isNaN(n))) return [255, 255, 255];
  return [r, g, b];
}

export function resolveCoverBottomFadeColor({
  mode,
  customColor,
  pageBgColor,
}: {
  mode?: CoverBottomFadeMode | string;
  customColor?: string;
  pageBgColor?: string;
}): string | null {
  switch (mode) {
    case 'bg':
      return pageBgColor && pageBgColor.trim() ? pageBgColor.trim() : '#FFFFFF';
    case 'white':
      return '#FFFFFF';
    case 'black':
      return '#09090B';
    case 'custom':
      return customColor && customColor.trim() ? customColor.trim() : '#FFFFFF';
    case 'none':
    default:
      return null;
  }
}

/**
 * Multi-stop eased vertical fade gradient (transparent top -> silky smooth mist -> 100% solid at seam)
 * matching high-end editorial wedding galleries without visible gradient banding.
 */
export function buildCoverBottomFadeGradient(hexColor: string): string {
  const [r, g, b] = hexToRgbTuple(hexColor);
  return `linear-gradient(to bottom, rgba(${r},${g},${b},0) 0%, rgba(${r},${g},${b},0.06) 18%, rgba(${r},${g},${b},0.22) 38%, rgba(${r},${g},${b},0.52) 58%, rgba(${r},${g},${b},0.82) 78%, rgba(${r},${g},${b},0.96) 92%, rgba(${r},${g},${b},1) 100%)`;
}

export function isLightHexColor(hex?: string | null): boolean {
  if (!hex) return false;
  const [r, g, b] = hexToRgbTuple(hex);
  const luma = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luma > 0.65;
}
