export interface ResolvedGalleryTheme {
  id: string;
  bg: string;
  text: string;
  primary: string;
  primaryText: string;
  primaryOnLight: string;
  primaryOnDark: string;
  primarySoftBg: string;
  isDark: boolean;
}

function parseHexToRgb(hex: string): [number, number, number] | null {
  if (!hex || typeof hex !== 'string') return null;
  let clean = hex.trim().replace(/^#/, '');
  if (clean.length === 3) {
    clean = clean
      .split('')
      .map((c) => c + c)
      .join('');
  }
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

export function getRelativeLuminance(hex: string): number {
  const rgb = parseHexToRgb(hex);
  if (!rgb) return 1;
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(rgb[0]) + 0.7152 * toLinear(rgb[1]) + 0.0722 * toLinear(rgb[2]);
}

export function getContrastRatio(hexA: string, hexB: string): number {
  const lumA = getRelativeLuminance(hexA);
  const lumB = getRelativeLuminance(hexB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Returns a guaranteed high-contrast foreground color (#111827 or #FFFFFF)
 * for text/icons placed on top of the given hex background color.
 */
export function getReadableTextOn(bgHex: string): string {
  const whiteContrast = getContrastRatio(bgHex, '#FFFFFF');
  const darkContrast = getContrastRatio(bgHex, '#111827');
  return darkContrast >= whiteContrast ? '#111827' : '#FFFFFF';
}

export function getGalleryThemeVars(themeId?: string): ResolvedGalleryTheme {
  const theme = String(themeId || 'light');
  let base: { bg: string; text: string; primary: string; isDark: boolean };
  switch (theme) {
    case 'gold':
      base = { bg: '#FCF8F2', text: '#242424', primary: '#C5A059', isDark: false };
      break;
    case 'rose':
      base = { bg: '#FFF5F5', text: '#4A3131', primary: '#B06D6D', isDark: false };
      break;
    case 'terracotta':
      base = { bg: '#FFF2EE', text: '#3E2723', primary: '#D05634', isDark: false };
      break;
    case 'sand':
      base = { bg: '#F8F5F0', text: '#4A4A4A', primary: '#C2B280', isDark: false };
      break;
    case 'olive':
      base = { bg: '#F2F4F0', text: '#2F3E2F', primary: '#708238', isDark: false };
      break;
    case 'agave':
      base = { bg: '#F0F4F4', text: '#2C3E50', primary: '#82A3A1', isDark: false };
      break;
    case 'sea':
      base = { bg: '#F0F4F8', text: '#1E3A5F', primary: '#4682B4', isDark: false };
      break;
    case 'dark':
      base = { bg: '#121212', text: '#FFFFFF', primary: '#FFFFFF', isDark: true };
      break;
    case 'light':
    default:
      base = { bg: '#FFFFFF', text: '#111827', primary: '#111827', isDark: false };
      break;
  }

  // Ensure text on primary button always has crisp contrast (never white-on-white or dark-on-dark)
  const primaryText = getReadableTextOn(base.primary);

  // If a button/badge using `primary` sits on a white card, darken very light colors (e.g. #FFFFFF in dark theme)
  const contrastOnWhite = getContrastRatio(base.primary, '#FFFFFF');
  const primaryOnLight = contrastOnWhite >= 2.8 ? base.primary : '#111827';

  // If a button/badge using `primary` sits on a dark card, lighten very dark colors (e.g. #111827 in light theme)
  const contrastOnDark = getContrastRatio(base.primary, '#18181B');
  const primaryOnDark = contrastOnDark >= 3.0 ? base.primary : '#FFFFFF';

  const primarySoftBg = base.isDark ? 'rgba(255,255,255,0.14)' : `${primaryOnLight}1A`;

  return {
    id: theme,
    ...base,
    primaryText,
    primaryOnLight,
    primaryOnDark,
    primarySoftBg,
  };
}
