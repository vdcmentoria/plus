import {
  BorderStyle,
  COVER_FONT_PAIRINGS,
  COVER_STYLE_DEFS,
  CoverBlendMode,
  CoverElementBound,
  CoverElementRole,
  CoverFontPairingId,
  CoverStyleId,
  GapStyle,
  LayoutCell,
  PhotobookCoverConfig,
  PhotobookPageCaption,
  PhotobookSlotTransform,
  deriveDefaultMonogram,
  getBorderWidthPx,
  getGapWidthPx,
  getLayoutCells,
  resolveTitleSpreadIdentity,
  toCanvasBlendMode,
} from './photobookTypes';
import {
  EditorialOrnamentId,
  drawCircularTextOnCanvas,
  drawEditorialOrnamentOnCanvas,
  formatCoverTitleForFont,
  isScriptFontFamily,
  splitEditorialTitle,
  splitVerticalEditorial,
  toScriptTitleCase,
} from '../../data/editorialCoverPresets';
import {
  getClientPreviewCandidateUrls,
  getPrimaryPreviewImageUrl,
} from '../../lib/clientPreviewPreloader';

// Cache loaded HTMLImageElements safely with CORS-clean proxy URLs so WebGL & PNG/PDF export never taint
const imageCache = new Map<string, Promise<HTMLImageElement | null>>();
const MAX_IMAGE_CACHE = 120;

export function resolvePhotobookDisplayUrl(
  rawUrl: string,
  collection?: any,
  preferredWidth = 1600
): string {
  if (!rawUrl) return '';
  if (rawUrl.startsWith('data:') || rawUrl.startsWith('blob:')) return rawUrl;
  const preview = getPrimaryPreviewImageUrl(rawUrl, collection, preferredWidth);
  return preview || rawUrl;
}

/**
 * Returns resilient ordered display URL candidates for <img> tags inside the
 * Photobook Studio (dock thumbs, spread slots, format preview). Falls back from
 * Google's edge CDN to Drive thumbnail, same-origin /api/drive-media, and proxy
 * routes so thumbnails never render as broken icons when a single CDN rate-limits.
 */
export function getPhotobookDisplayCandidates(
  rawUrl: string,
  collection?: any,
  preferredWidth = 1600
): string[] {
  const clean = String(rawUrl || '').trim();
  if (!clean) return [];
  if (
    clean.startsWith('data:') ||
    clean.startsWith('blob:') ||
    clean.startsWith('/api/media-vault/')
  ) {
    return [clean];
  }

  const out: string[] = [];
  const push = (u?: string) => {
    if (!u || out.includes(u)) return;
    out.push(u);
  };

  const baseCandidates = getClientPreviewCandidateUrls(clean, collection, preferredWidth);
  baseCandidates.forEach(push);

  const extractId = (u: string) =>
    u.match(/\/api\/drive-media\/([a-zA-Z0-9_-]{10,120})(?:\?|$)/)?.[1] ||
    u.match(/\/d\/([a-zA-Z0-9_-]{10,120})/)?.[1] ||
    u.match(/[?&]id=([a-zA-Z0-9_-]{10,120})/)?.[1];

  const driveId = baseCandidates.map(extractId).find(Boolean) || extractId(clean);
  if (driveId) {
    const enc = encodeURIComponent(driveId);
    push(`/api/drive-media/${enc}`);
    push(`https://drive.google.com/thumbnail?id=${enc}&sz=w${Math.max(320, Math.min(1600, preferredWidth))}`);
  }

  if (clean.startsWith('http://') || clean.startsWith('https://')) {
    push(`/api/download-media?url=${encodeURIComponent(clean)}`);
  }
  push(clean);
  return out;
}

function buildSafeCorsCandidates(rawUrl: string, collection?: any): string[] {
  const candidates: string[] = [];
  const push = (u?: string) => {
    if (!u || candidates.includes(u)) return;
    candidates.push(u);
  };

  const preferred = resolvePhotobookDisplayUrl(rawUrl, collection);
  if (preferred.startsWith('data:') || preferred.startsWith('blob:')) {
    push(preferred);
    return candidates;
  }

  // Same-origin /api/drive-media/:id is already CORS-clean and never taints WebGL/Canvas!
  const driveIdMatch =
    preferred.match(/\/api\/drive-media\/([a-zA-Z0-9_-]{10,120})(?:\?|$)/) ||
    rawUrl.match(/\/api\/drive-media\/([a-zA-Z0-9_-]{10,120})(?:\?|$)/) ||
    preferred.match(/\/d\/([a-zA-Z0-9_-]{10,120})/) ||
    rawUrl.match(/\/d\/([a-zA-Z0-9_-]{10,120})/) ||
    preferred.match(/[?&]id=([a-zA-Z0-9_-]{10,120})/) ||
    rawUrl.match(/[?&]id=([a-zA-Z0-9_-]{10,120})/);

  if (preferred.startsWith('/api/')) {
    push(preferred);
  }
  if (driveIdMatch?.[1]) {
    push(`/api/drive-media/${encodeURIComponent(driveIdMatch[1])}`);
  }
  if (preferred.startsWith('http://') || preferred.startsWith('https://')) {
    push(`/api/download-media?url=${encodeURIComponent(preferred)}`);
    push(preferred);
  }
  if (rawUrl && rawUrl !== preferred) {
    if (rawUrl.startsWith('http://') || rawUrl.startsWith('https://')) {
      push(`/api/download-media?url=${encodeURIComponent(rawUrl)}`);
    } else if (rawUrl.startsWith('/')) {
      push(rawUrl);
    }
  }
  return candidates;
}

function tryLoadImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    const timer = window.setTimeout(() => {
      resolve(null);
    }, 12000);
    img.onload = () => {
      window.clearTimeout(timer);
      resolve(img.naturalWidth > 0 ? img : null);
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      resolve(null);
    };
    img.src = url;
  });
}

export function loadCorsSafeImage(rawUrl: string, collection?: any): Promise<HTMLImageElement | null> {
  if (!rawUrl) return Promise.resolve(null);
  const key = `${collection?.id || 'global'}::${rawUrl}`;
  const existing = imageCache.get(key);
  if (existing) return existing;

  const promise = (async () => {
    const candidates = buildSafeCorsCandidates(rawUrl, collection);
    for (const candidate of candidates) {
      const loaded = await tryLoadImage(candidate);
      if (loaded) return loaded;
    }
    return null;
  })();

  if (imageCache.size >= MAX_IMAGE_CACHE) {
    const firstKey = imageCache.keys().next().value;
    if (firstKey) imageCache.delete(firstKey);
  }
  imageCache.set(key, promise);
  return promise;
}

function drawImageFitted(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  opts?: Partial<PhotobookSlotTransform>
) {
  const fit = opts?.fit || 'cover';
  const zoom = Math.max(1, Math.min(2.8, opts?.zoom || 1));
  const fx = Math.max(0, Math.min(100, opts?.focusX ?? 50)) / 100;
  const fy = Math.max(0, Math.min(100, opts?.focusY ?? 50)) / 100;
  const rotation = opts?.rotation || 0;

  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (!iw || !ih || dw <= 0 || dh <= 0) return;

  ctx.save();
  if (rotation !== 0) {
    const cx = dx + dw / 2;
    const cy = dy + dh / 2;
    ctx.translate(cx, cy);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.translate(-cx, -cy);
  }
  ctx.beginPath();
  ctx.rect(dx, dy, dw, dh);
  ctx.clip();

  if (fit === 'contain') {
    const scale = Math.min(dw / iw, dh / ih) * zoom;
    const rw = iw * scale;
    const rh = ih * scale;
    const rx = dx + (dw - rw) * fx;
    const ry = dy + (dh - rh) * fy;
    ctx.drawImage(img, rx, ry, rw, rh);
  } else {
    const scale = Math.max(dw / iw, dh / ih) * zoom;
    const rw = iw * scale;
    const rh = ih * scale;
    const rx = dx + (dw - rw) * fx;
    const ry = dy + (dh - rh) * fy;
    ctx.drawImage(img, rx, ry, rw, rh);
  }
  ctx.restore();
}

function getScaledSlotRect(
  x: number,
  y: number,
  w: number,
  h: number,
  frameScale = 1
): { x: number; y: number; w: number; h: number } {
  const s = Math.max(0.45, Math.min(1, frameScale));
  if (s >= 0.999) return { x, y, w, h };
  const sw = w * s;
  const sh = h * s;
  return {
    x: x + (w - sw) / 2,
    y: y + (h - sh) / 2,
    w: sw,
    h: sh,
  };
}

function drawCaptionOnCanvas(
  ctx: CanvasRenderingContext2D,
  caption: PhotobookPageCaption | undefined,
  width: number,
  height: number,
  pad: number,
  bgColor: string
) {
  if (!caption || (!caption.text?.trim() && !caption.subtitle?.trim())) return;
  const isDarkBg = ['#111111', '#141416', '#18181b', '#27272a', '#000000'].includes(
    (bgColor || '').toLowerCase()
  );
  const color = caption.color || (isDarkBg ? '#F4F4F5' : '#27272A');
  const align = caption.align || 'center';
  const position = caption.position || 'bottom';
  const fontScale = caption.size === 'lg' ? 1.35 : caption.size === 'sm' ? 0.84 : 1.0;
  const mainPx = Math.max(12, Math.round(Math.min(width, height) * 0.026 * fontScale));
  const subPx = Math.max(9, Math.round(mainPx * 0.56));
  const family =
    caption.fontFamily === 'sans'
      ? '"Plus Jakarta Sans", "Montserrat", sans-serif'
      : '"Cormorant Garamond", "Playfair Display", Georgia, serif';

  const anchorX = align === 'left' ? pad : align === 'right' ? width - pad : width / 2;
  const anchorY = position === 'top' ? pad * 0.52 : height - pad * 0.48;

  ctx.save();
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = position === 'top' ? 'top' : 'bottom';
  if (caption.text?.trim()) {
    ctx.font = `600 ${mainPx}px ${family}`;
    ctx.fillText(
      caption.text.trim(),
      anchorX,
      caption.subtitle?.trim() && position === 'bottom' ? anchorY - subPx - 4 : anchorY,
      width - pad * 2
    );
  }
  if (caption.subtitle?.trim()) {
    ctx.globalAlpha = 0.72;
    ctx.font = `500 ${subPx}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(
      caption.subtitle.trim().toUpperCase(),
      anchorX,
      position === 'top' ? anchorY + mainPx + 4 : anchorY,
      width - pad * 2
    );
  }
  ctx.restore();
}

function drawBleedCropMarks(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  bleedPx: number
) {
  if (bleedPx <= 0) return;
  const len = Math.max(8, Math.round(bleedPx * 0.7));
  ctx.save();
  ctx.strokeStyle = 'rgba(0,0,0,0.85)';
  ctx.lineWidth = Math.max(1, Math.round(width / 1800));
  const drawCorner = (x: number, y: number, sx: number, sy: number) => {
    ctx.beginPath();
    ctx.moveTo(x - sx * len, y);
    ctx.lineTo(x - sx * 2, y);
    ctx.moveTo(x, y - sy * len);
    ctx.lineTo(x, y - sy * 2);
    ctx.stroke();
  };
  drawCorner(bleedPx, bleedPx, 1, 1);
  drawCorner(width - bleedPx, bleedPx, -1, 1);
  drawCorner(bleedPx, height - bleedPx, 1, -1);
  drawCorner(width - bleedPx, height - bleedPx, -1, -1);
  ctx.restore();
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = String(hex || '#111111').replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.padEnd(6, '0');
  const num = parseInt(full.slice(0, 6), 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function rgba(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${alpha})`;
}

function shiftHex(hex: string, delta: number): string {
  const [r, g, b] = hexToRgb(hex);
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return `rgb(${clamp(r + delta)},${clamp(g + delta)},${clamp(b + delta)})`;
}

function drawMaterialTexture(
  ctx: CanvasRenderingContext2D,
  material: PhotobookCoverConfig['material'],
  w: number,
  h: number,
  baseColor: string
) {
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  if (material === 'linen' || material === 'canvas') {
    const step = material === 'linen' ? 5 : 4;
    ctx.strokeStyle = 'rgba(255,255,255,0.038)';
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.042)';
    for (let y = 0; y < h; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    // Diagonal subtle weave irregularity
    ctx.strokeStyle = 'rgba(255,255,255,0.016)';
    for (let d = -h; d < w + h; d += step * 3) {
      ctx.beginPath();
      ctx.moveTo(d, 0);
      ctx.lineTo(d + h, h);
      ctx.stroke();
    }
  } else if (material === 'leather') {
    // Organic pebble sheen
    const count = Math.min(1800, Math.floor((w * h) / 420));
    for (let i = 0; i < count; i++) {
      const px = ((i * 7919) % w);
      const py = ((i * 4211 + Math.floor(i / 5) * 31) % h);
      const r = 1.5 + (i % 4) * 0.8;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.04)';
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (material === 'velvet') {
    const grad = ctx.createRadialGradient(w * 0.35, h * 0.25, 0, w * 0.5, h * 0.5, Math.max(w, h) * 0.85);
    grad.addColorStop(0, 'rgba(255,255,255,0.11)');
    grad.addColorStop(0.55, 'rgba(255,255,255,0.02)');
    grad.addColorStop(1, 'rgba(0,0,0,0.22)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  } else {
    // Subtle paper matte gradient
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, 'rgba(255,255,255,0.04)');
    grad.addColorStop(1, 'rgba(0,0,0,0.07)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  // Soft edge vignette for physical realism
  const vig = ctx.createRadialGradient(w * 0.5, h * 0.48, Math.min(w, h) * 0.25, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.16)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

function drawSpacedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  cy: number,
  letterSpacing: number,
  align: 'center' | 'left' | 'right' = 'center'
) {
  const str = String(text || '');
  if (!str) return;
  if (letterSpacing <= 0.1) {
    ctx.textAlign = align;
    ctx.fillText(str, cx, cy);
    return;
  }
  const chars = Array.from(str);
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const totalW = widths.reduce((a, b) => a + b, 0) + letterSpacing * (chars.length - 1);
  let x = align === 'center' ? cx - totalW / 2 : align === 'right' ? cx - totalW : cx;
  ctx.textAlign = 'left';
  chars.forEach((ch, idx) => {
    ctx.fillText(ch, x, cy);
    x += widths[idx] + letterSpacing;
  });
}

function wrapTextLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines = 2): string[] {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
      if (lines.length >= maxLines - 1) break;
    } else {
      line = test;
    }
  }
  if (line) {
    const used = lines.join(' ').split(/\s+/).filter(Boolean).length;
    const rest = words.slice(used).join(' ');
    lines.push(rest || line);
  }
  return lines.slice(0, maxLines);
}

function createFoilGradient(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, foilHex: string) {
  const grad = ctx.createLinearGradient(x, y, x + w, y + h);
  grad.addColorStop(0, shiftHex(foilHex, -22));
  grad.addColorStop(0.32, shiftHex(foilHex, 28));
  grad.addColorStop(0.55, foilHex);
  grad.addColorStop(0.8, shiftHex(foilHex, 34));
  grad.addColorStop(1, shiftHex(foilHex, -24));
  return grad;
}

export async function renderCoverFrontToCanvas(
  canvas: HTMLCanvasElement,
  config: PhotobookCoverConfig,
  collection?: any,
  opts?: {
    width?: number;
    height?: number;
    onElementBounds?: (bounds: CoverElementBound[]) => void;
  }
): Promise<HTMLCanvasElement> {
  const width = opts?.width || canvas.width || 900;
  const height = opts?.height || canvas.height || 900;
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const fontPair = COVER_FONT_PAIRINGS[config.fontPairing] || COVER_FONT_PAIRINGS.cormorant_montserrat;
  const isScriptDisplay = isScriptFontFamily(fontPair.display);
  const displayWeight = isScriptDisplay ? '400' : '500';
  const displayStyle = fontPair.displayStyle || 'normal';
  const baseUnit = Math.min(width, height);
  const styleDef = COVER_STYLE_DEFS.find((s) => s.id === config.styleId);
  const resolvedOrnament = config.ornamentId ?? styleDef?.defaultOrnament ?? 'none';
  const scaleMult =
    config.nameScale === 'giant' ? 1.32 : config.nameScale === 'signature' ? 0.66 : 1;
  const posYRatio = Math.max(0.15, Math.min(0.85, (config.identityPositionY ?? 50) / 100));

  // Always format calligraphic/script titles in harmonious Title Case (keep "&" & connectors lowercase)
  const displayTitleText = isScriptDisplay
    ? toScriptTitleCase(config.title || 'Nossa História')
    : String(config.title || '');

  if (typeof document !== 'undefined' && document.fonts?.load) {
    await Promise.all([
      document.fonts.load(`400 48px ${fontPair.display}`).catch(() => {}),
      document.fonts.load(`400 20px ${fontPair.body}`).catch(() => {}),
    ]);
  }

  // Load main, secondary images & optional custom uploaded wedding logo safely
  const [mainImg, sec1, sec2, logoImg] = await Promise.all([
    loadCorsSafeImage(config.photoUrl, collection),
    config.secondaryPhotos?.[0] ? loadCorsSafeImage(config.secondaryPhotos[0], collection) : Promise.resolve(null),
    config.secondaryPhotos?.[1] ? loadCorsSafeImage(config.secondaryPhotos[1], collection) : Promise.resolve(null),
    config.logoUrl ? loadCorsSafeImage(config.logoUrl, collection) : Promise.resolve(null),
  ]);

  // Horizontal & vertical drag offsets applied strictly to text/ornament/decor layers (not photos/scrims)
  const isDecoupled = Boolean(config.decoupleElements);
  const dxTitle = ((config.titleX ?? 50) - 50) * (width / 100);
  const dyIdentityShift = ((config.identityPositionY ?? 50) - 50) * (height / 100) * 0.65;

  const measuredBounds: CoverElementBound[] = [];
  const getElOffset = (role: CoverElementRole): { dx: number; dy: number } => {
    if (!isDecoupled) return { dx: 0, dy: 0 };
    switch (role) {
      case 'title':
        return {
          dx: ((config.titleX ?? 50) - 50) * (width / 100),
          dy: ((config.titleY ?? 50) - 50) * (height / 100),
        };
      case 'subtitle':
        return {
          dx: ((config.subtitleX ?? 50) - 50) * (width / 100),
          dy: ((config.subtitleY ?? 50) - 50) * (height / 100),
        };
      case 'date':
        return {
          dx: ((config.dateX ?? 50) - 50) * (width / 100),
          dy: ((config.dateY ?? 50) - 50) * (height / 100),
        };
      case 'ornament':
        return {
          dx: ((config.ornamentX ?? 50) - 50) * (width / 100),
          dy: ((config.ornamentY ?? 50) - 50) * (height / 100),
        };
      case 'monogram':
        return {
          dx: ((config.monogramX ?? 50) - 50) * (width / 100),
          dy: ((config.monogramY ?? 50) - 50) * (height / 100),
        };
      case 'decor':
        return {
          dx: ((config.decorX ?? 50) - 50) * (width / 100),
          dy: ((config.decorY ?? 50) - 50) * (height / 100),
        };
    }
  };

  let activeGroupShiftX = 0;
  let activeGroupShiftY = 0;
  const identityCompositeOp = toCanvasBlendMode(config.identityBlendMode);
  const withTextShift = (fn: () => void, includeVertical = true) => {
    ctx.save();
    ctx.globalCompositeOperation = identityCompositeOp;
    const prevX = activeGroupShiftX;
    const prevY = activeGroupShiftY;
    if (!isDecoupled) {
      activeGroupShiftX = dxTitle;
      activeGroupShiftY = includeVertical ? dyIdentityShift : 0;
      ctx.translate(activeGroupShiftX, activeGroupShiftY);
    } else {
      activeGroupShiftX = 0;
      activeGroupShiftY = 0;
    }
    fn();
    activeGroupShiftX = prevX;
    activeGroupShiftY = prevY;
    ctx.restore();
  };

  const withEl = (
    role: CoverElementRole,
    box: { cx: number; cy: number; w: number; h: number; shape?: 'rect' | 'circle' },
    fn: () => void,
    label?: string
  ) => {
    const off = getElOffset(role);
    const defaultLabel =
      role === 'title'
        ? 'Título'
        : role === 'subtitle'
        ? 'Subtítulo'
        : role === 'date'
        ? 'Data'
        : role === 'ornament'
        ? 'Ornamento'
        : role === 'monogram'
        ? 'Monograma'
        : 'Linhas';
    const minW = role === 'decor' ? width * 0.14 : width * 0.16;
    const minH = role === 'decor' ? height * 0.042 : height * 0.048;
    const bw = Math.max(minW, Math.min(width * 0.96, box.w));
    const bh = Math.max(minH, Math.min(height * 0.92, box.h));
    const bcx = box.cx + off.dx + activeGroupShiftX;
    const bcy = box.cy + off.dy + activeGroupShiftY;
    measuredBounds.push({
      role,
      label: label || defaultLabel,
      xPct: (bcx / width) * 100,
      yPct: (bcy / height) * 100,
      wPct: (bw / width) * 100,
      hPct: (bh / height) * 100,
      shape: box.shape,
    });
    ctx.save();
    ctx.globalCompositeOperation = identityCompositeOp;
    ctx.translate(off.dx, off.dy);
    fn();
    ctx.restore();
  };

  // Backwards-compatible wrapper (no-op fallback if anything omits bounds)
  const withElShift = (role: 'title' | 'subtitle' | 'date' | 'ornament', fn: () => void, _includeVerticalWhenGrouped = false) => {
    const off = getElOffset(role);
    ctx.save();
    ctx.translate(off.dx, off.dy);
    fn();
    ctx.restore();
  };
  void withElShift;

  // Base textured material
  drawMaterialTexture(ctx, config.material, width, height, config.coverColor);

  const foilFill = createFoilGradient(ctx, 0, 0, width, height, config.foilColor);

  const drawPhotoPlaceholder = (px: number, py: number, pw: number, ph: number) => {
    const g = ctx.createLinearGradient(px, py, px + pw, py + ph);
    g.addColorStop(0, shiftHex(config.coverColor, -26));
    g.addColorStop(1, shiftHex(config.coverColor, 12));
    ctx.fillStyle = g;
    ctx.fillRect(px, py, pw, ph);
    ctx.strokeStyle = rgba(config.foilColor, 0.35);
    ctx.lineWidth = Math.max(1, baseUnit * 0.002);
    ctx.strokeRect(px + 12, py + 12, pw - 24, ph - 24);
  };

  // Optional outer hairline border helper
  const drawOuterFrame = (insetRatio = 0.055, opacity = 0.55) => {
    if (!config.showBorderFrame) return;
    const inset = baseUnit * insetRatio;
    ctx.save();
    ctx.strokeStyle = rgba(config.foilColor, opacity);
    ctx.lineWidth = Math.max(1, baseUnit * 0.0022);
    ctx.strokeRect(inset, inset, width - inset * 2, height - inset * 2);
    ctx.restore();
  };

  const style = config.styleId;

  if (style === 'celso_editorial') {
    // Celso Modeneze-inspired Fine Art Editorial cover:
    // Linen mat, crisp framed photo, double hairline border, centered luxury serif typography
    drawOuterFrame(0.05, 0.45);
    const padX = width * 0.14;
    const photoY = height * 0.12;
    const photoW = width - padX * 2;
    const photoH = height * 0.56;

    // Subtle inset paper shadow around photo
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.22)';
    ctx.shadowBlur = baseUnit * 0.032;
    ctx.shadowOffsetY = baseUnit * 0.012;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(padX - 6, photoY - 6, photoW + 12, photoH + 12);
    ctx.restore();

    if (mainImg) {
      drawImageFitted(ctx, mainImg, padX, photoY, photoW, photoH, {
        zoom: config.photoZoom,
        focusX: config.photoFocusX,
        focusY: config.photoFocusY,
      });
    } else {
      drawPhotoPlaceholder(padX, photoY, photoW, photoH);
    }

    if (config.overlayOpacity > 0) {
      ctx.fillStyle = `rgba(0,0,0,${config.overlayOpacity * 0.45})`;
      ctx.fillRect(padX, photoY, photoW, photoH);
    }

    withTextShift(() => {
      // Small foil hairline divider under photo
      const divY = height * 0.745;
      withEl('decor', { cx: width / 2, cy: divY, w: width * 0.24, h: baseUnit * 0.045 }, () => {
        ctx.strokeStyle = foilFill;
        ctx.lineWidth = Math.max(1.2, baseUnit * 0.0022);
        ctx.beginPath();
        ctx.moveTo(width * 0.42, divY);
        ctx.lineTo(width * 0.58, divY);
        ctx.stroke();
      }, 'Linha');

      // Subtitle
      if (config.subtitle) {
        withEl('subtitle', { cx: width / 2, cy: height * 0.785, w: width * 0.52, h: baseUnit * 0.05 }, () => {
          ctx.fillStyle = rgba(config.textColor, 0.72);
          ctx.font = `500 ${Math.round(baseUnit * 0.019)}px ${fontPair.body}`;
          ctx.textBaseline = 'middle';
          drawSpacedText(ctx, (config.subtitle || '').toUpperCase(), width / 2, height * 0.785, baseUnit * 0.008);
        });
      }

      // Main title
      const titleSize = Math.round(baseUnit * (isScriptDisplay ? 0.095 : 0.064));
      ctx.font = `${displayStyle} ${displayWeight} ${titleSize}px ${fontPair.display}`;
      const titleLines = wrapTextLines(ctx, displayTitleText, width * 0.78, 2);
      const startY = titleLines.length > 1 ? height * 0.84 : height * 0.855;
      const titleBlockH = titleLines.length > 1 ? titleSize * 2.2 : titleSize * 1.25;
      const titleBlockCy = startY + ((titleLines.length - 1) * titleSize * 1.05) / 2;
      withEl('title', { cx: width / 2, cy: titleBlockCy, w: width * 0.78, h: titleBlockH }, () => {
        ctx.fillStyle = config.textColor;
        ctx.font = `${displayStyle} ${displayWeight} ${titleSize}px ${fontPair.display}`;
        ctx.textBaseline = 'middle';
        titleLines.forEach((line, idx) => {
          drawSpacedText(ctx, line, width / 2, startY + idx * titleSize * 1.05, isScriptDisplay ? 0 : titleSize * (fontPair.tracking || 0.04));
        });
      });

      // Date footer
      if (config.dateText) {
        withEl('date', { cx: width / 2, cy: height * 0.925, w: width * 0.36, h: baseUnit * 0.05 }, () => {
          ctx.fillStyle = foilFill;
          ctx.font = `500 ${Math.round(baseUnit * 0.018)}px ${fontPair.body}`;
          ctx.textBaseline = 'middle';
          drawSpacedText(ctx, config.dateText || '', width / 2, height * 0.925, baseUnit * 0.007);
        });
      }
    });
  } else if (style === 'full_bleed_serif' || style === 'panoramic_wrap') {
    if (mainImg) {
      if (style === 'panoramic_wrap') {
        // Right half of the continuous 2x panoramic photo
        drawImageFitted(ctx, mainImg, -width * 0.55, 0, width * 1.55, height, {
          zoom: config.photoZoom,
          focusX: config.photoFocusX,
          focusY: config.photoFocusY,
        });
      } else {
        drawImageFitted(ctx, mainImg, 0, 0, width, height, {
          zoom: config.photoZoom,
          focusX: config.photoFocusX,
          focusY: config.photoFocusY,
        });
      }
    } else {
      drawPhotoPlaceholder(0, 0, width, height);
    }

    // Editorial bottom-up gradient scrim
    const scrim = ctx.createLinearGradient(0, height * 0.3, 0, height);
    scrim.addColorStop(0, 'rgba(0,0,0,0)');
    scrim.addColorStop(0.55, `rgba(0,0,0,${Math.max(0.1, config.overlayOpacity * 0.75)})`);
    scrim.addColorStop(1, `rgba(0,0,0,${Math.min(0.88, config.overlayOpacity + 0.34)})`);
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, width, height);

    drawOuterFrame(0.045, 0.5);

    withTextShift(() => {
      ctx.textBaseline = 'middle';
      if (config.subtitle) {
        withEl('subtitle', { cx: width / 2, cy: height * 0.74, w: width * 0.56, h: baseUnit * 0.05 }, () => {
          ctx.fillStyle = foilFill;
          ctx.font = `500 ${Math.round(baseUnit * 0.02)}px ${fontPair.body}`;
          drawSpacedText(ctx, (config.subtitle || '').toUpperCase(), width / 2, height * 0.74, baseUnit * 0.009);
        });
      }

      const titleSize = Math.round(baseUnit * (fontPair.display.includes('Great Vibes') ? 0.11 : 0.074));
      ctx.font = `${displayStyle} ${displayWeight} ${titleSize}px ${fontPair.display}`;
      const lines = wrapTextLines(ctx, config.title, width * 0.82, 2);
      const baseY = lines.length > 1 ? height * 0.805 : height * 0.825;
      const titleCy = baseY + ((lines.length - 1) * titleSize * 1.04) / 2;
      withEl('title', { cx: width / 2, cy: titleCy, w: width * 0.82, h: titleSize * (lines.length > 1 ? 2.2 : 1.28) }, () => {
        ctx.fillStyle = config.textColor;
        ctx.font = `${displayStyle} ${displayWeight} ${titleSize}px ${fontPair.display}`;
        lines.forEach((line, idx) => {
          drawSpacedText(ctx, line, width / 2, baseY + idx * titleSize * 1.04, titleSize * (fontPair.tracking || 0.03));
        });
      });

      if (config.dateText) {
        withEl('date', { cx: width / 2, cy: height * 0.915, w: width * 0.38, h: baseUnit * 0.05 }, () => {
          ctx.fillStyle = rgba(config.textColor, 0.82);
          ctx.font = `400 ${Math.round(baseUnit * 0.019)}px ${fontPair.body}`;
          drawSpacedText(ctx, config.dateText || '', width / 2, height * 0.915, baseUnit * 0.008);
        });
      }
    });
  } else if (style === 'fine_art_mat') {
    const matX = width * 0.13;
    const matY = height * 0.13;
    const matW = width - matX * 2;
    const matH = height * 0.62;

    // Beveled inner window
    ctx.fillStyle = shiftHex(config.coverColor, -24);
    ctx.fillRect(matX - 8, matY - 8, matW + 16, matH + 16);
    ctx.fillStyle = shiftHex(config.coverColor, 8);
    ctx.fillRect(matX - 3, matY - 3, matW + 6, matH + 6);

    if (mainImg) {
      drawImageFitted(ctx, mainImg, matX, matY, matW, matH, {
        zoom: config.photoZoom,
        focusX: config.photoFocusX,
        focusY: config.photoFocusY,
      });
    } else {
      drawPhotoPlaceholder(matX, matY, matW, matH);
    }

    drawOuterFrame(0.055, 0.3);

    withTextShift(() => {
      ctx.textBaseline = 'middle';
      const titleSize = Math.round(baseUnit * (fontPair.display.includes('Great Vibes') ? 0.088 : 0.052));
      withEl('title', { cx: width / 2, cy: height * 0.835, w: width * 0.78, h: titleSize * 1.35 }, () => {
        ctx.fillStyle = config.textColor;
        ctx.font = `${displayStyle} ${displayWeight} ${titleSize}px ${fontPair.display}`;
        drawSpacedText(ctx, config.title, width / 2, height * 0.835, titleSize * 0.05);
      });

      withEl('subtitle', { cx: width / 2, cy: height * 0.895, w: width * 0.58, h: baseUnit * 0.048 }, () => {
        ctx.fillStyle = foilFill;
        ctx.font = `500 ${Math.round(baseUnit * 0.017)}px ${fontPair.body}`;
        const subText = isDecoupled
          ? (config.subtitle || '').toUpperCase()
          : `${(config.subtitle || '').toUpperCase()}${config.dateText ? `   ·   ${config.dateText}` : ''}`;
        drawSpacedText(ctx, subText, width / 2, height * 0.895, baseUnit * 0.006);
      });

      if (isDecoupled && config.dateText) {
        withEl('date', { cx: width / 2, cy: height * 0.935, w: width * 0.34, h: baseUnit * 0.046 }, () => {
          ctx.fillStyle = foilFill;
          ctx.font = `500 ${Math.round(baseUnit * 0.016)}px ${fontPair.body}`;
          drawSpacedText(ctx, config.dateText, width / 2, height * 0.935, baseUnit * 0.006);
        });
      }
    });
  } else if (style === 'arch_cameo') {
    drawOuterFrame(0.052, 0.42);
    const aw = width * 0.56;
    const ah = height * 0.58;
    const ax = (width - aw) / 2;
    const ay = height * 0.14;
    const radius = aw / 2;

    // Gold hairline arch outline
    ctx.save();
    ctx.beginPath();
    ctx.arc(ax + radius, ay + radius, radius + 7, Math.PI, 0, false);
    ctx.lineTo(ax + aw + 7, ay + ah + 7);
    ctx.lineTo(ax - 7, ay + ah + 7);
    ctx.closePath();
    ctx.strokeStyle = foilFill;
    ctx.lineWidth = Math.max(1.5, baseUnit * 0.0025);
    ctx.stroke();
    ctx.restore();

    // Clipped photo inside arch
    ctx.save();
    ctx.beginPath();
    ctx.arc(ax + radius, ay + radius, radius, Math.PI, 0, false);
    ctx.lineTo(ax + aw, ay + ah);
    ctx.lineTo(ax, ay + ah);
    ctx.closePath();
    ctx.clip();
    if (mainImg) {
      drawImageFitted(ctx, mainImg, ax, ay, aw, ah, {
        zoom: config.photoZoom,
        focusX: config.photoFocusX,
        focusY: config.photoFocusY,
      });
    } else {
      drawPhotoPlaceholder(ax, ay, aw, ah);
    }
    if (config.overlayOpacity > 0) {
      ctx.fillStyle = `rgba(0,0,0,${config.overlayOpacity * 0.5})`;
      ctx.fillRect(ax, ay, aw, ah);
    }
    ctx.restore();

    withTextShift(() => {
      ctx.textBaseline = 'middle';
      if (config.monogram) {
        withEl('monogram', { cx: width / 2, cy: height * 0.785, w: width * 0.24, h: baseUnit * 0.055 }, () => {
          ctx.fillStyle = foilFill;
          ctx.font = `600 ${Math.round(baseUnit * 0.024)}px ${fontPair.display}`;
          drawSpacedText(ctx, (config.monogram || '').toUpperCase(), width / 2, height * 0.785, baseUnit * 0.012);
        });
      }

      const titleSize = Math.round(baseUnit * (fontPair.display.includes('Great Vibes') ? 0.09 : 0.058));
      withEl('title', { cx: width / 2, cy: height * 0.85, w: width * 0.76, h: titleSize * 1.32 }, () => {
        ctx.fillStyle = config.textColor;
        ctx.font = `${displayStyle} ${displayWeight} ${titleSize}px ${fontPair.display}`;
        drawSpacedText(ctx, config.title, width / 2, height * 0.85, titleSize * 0.04);
      });

      if (config.dateText || config.subtitle) {
        withEl('date', { cx: width / 2, cy: height * 0.912, w: width * 0.44, h: baseUnit * 0.048 }, () => {
          ctx.fillStyle = rgba(config.textColor, 0.72);
          ctx.font = `400 ${Math.round(baseUnit * 0.017)}px ${fontPair.body}`;
          drawSpacedText(ctx, config.dateText || config.subtitle, width / 2, height * 0.912, baseUnit * 0.008);
        });
      }
    });
  } else if (style === 'split_duo') {
    const splitX = width * 0.44;
    if (mainImg) {
      drawImageFitted(ctx, mainImg, splitX, 0, width - splitX, height, {
        zoom: config.photoZoom,
        focusX: config.photoFocusX,
        focusY: config.photoFocusY,
      });
    } else {
      drawPhotoPlaceholder(splitX, 0, width - splitX, height);
    }

    // Gold vertical divider
    ctx.fillStyle = foilFill;
    ctx.fillRect(splitX - 2, 0, 4, height);

    withTextShift(() => {
      ctx.textBaseline = 'middle';
      const leftCenter = splitX / 2;
      if (config.monogram) {
        withEl('monogram', { cx: leftCenter, cy: height * 0.24, w: splitX * 0.56, h: baseUnit * 0.08 }, () => {
          ctx.fillStyle = foilFill;
          ctx.font = `600 ${Math.round(baseUnit * 0.042)}px ${fontPair.display}`;
          drawSpacedText(ctx, (config.monogram || '').toUpperCase(), leftCenter, height * 0.24, baseUnit * 0.01);
        });
      }

      withEl('decor', { cx: leftCenter, cy: height * 0.32, w: width * 0.16, h: baseUnit * 0.045 }, () => {
        ctx.strokeStyle = rgba(config.foilColor, 0.5);
        ctx.lineWidth = Math.max(1, baseUnit * 0.0018);
        ctx.beginPath();
        ctx.moveTo(leftCenter - width * 0.06, height * 0.32);
        ctx.lineTo(leftCenter + width * 0.06, height * 0.32);
        ctx.stroke();
      }, 'Linha');

      const titleSize = Math.round(baseUnit * (fontPair.display.includes('Great Vibes') ? 0.072 : 0.048));
      ctx.font = `${displayStyle} ${displayWeight} ${titleSize}px ${fontPair.display}`;
      const lines = wrapTextLines(ctx, config.title, splitX * 0.82, 3);
      withEl('title', { cx: leftCenter, cy: height * 0.48, w: splitX * 0.86, h: Math.max(titleSize * 1.4, lines.length * titleSize * 1.24) }, () => {
        ctx.fillStyle = config.textColor;
        ctx.font = `${displayStyle} ${displayWeight} ${titleSize}px ${fontPair.display}`;
        lines.forEach((line, idx) => {
          drawSpacedText(
            ctx,
            line,
            leftCenter,
            height * 0.48 + (idx - (lines.length - 1) / 2) * titleSize * 1.18,
            titleSize * 0.04
          );
        });
      });

      if (config.subtitle) {
        withEl('subtitle', { cx: leftCenter, cy: height * 0.76, w: splitX * 0.76, h: baseUnit * 0.048 }, () => {
          ctx.fillStyle = rgba(config.textColor, 0.72);
          ctx.font = `500 ${Math.round(baseUnit * 0.016)}px ${fontPair.body}`;
          drawSpacedText(ctx, (config.subtitle || '').toUpperCase(), leftCenter, height * 0.76, baseUnit * 0.006);
        });
      }

      if (config.dateText) {
        withEl('date', { cx: leftCenter, cy: height * 0.81, w: splitX * 0.68, h: baseUnit * 0.048 }, () => {
          ctx.fillStyle = foilFill;
          ctx.font = `500 ${Math.round(baseUnit * 0.016)}px ${fontPair.body}`;
          drawSpacedText(ctx, config.dateText || '', leftCenter, height * 0.81, baseUnit * 0.006);
        });
      }
    });
  } else if (style === 'vogue_masthead') {
    if (mainImg) {
      drawImageFitted(ctx, mainImg, 0, 0, width, height, {
        zoom: config.photoZoom,
        focusX: config.photoFocusX,
        focusY: config.photoFocusY,
      });
    } else {
      drawPhotoPlaceholder(0, 0, width, height);
    }
    const topGrad = ctx.createLinearGradient(0, 0, 0, height * 0.42);
    topGrad.addColorStop(0, `rgba(0,0,0,${Math.min(0.75, config.overlayOpacity + 0.3)})`);
    topGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, 0, width, height * 0.42);

    const botGrad = ctx.createLinearGradient(0, height * 0.72, 0, height);
    botGrad.addColorStop(0, 'rgba(0,0,0,0)');
    botGrad.addColorStop(1, `rgba(0,0,0,${Math.min(0.78, config.overlayOpacity + 0.32)})`);
    ctx.fillStyle = botGrad;
    ctx.fillRect(0, height * 0.72, width, height * 0.28);

    withTextShift(() => {
      ctx.textBaseline = 'middle';
      const mastSize = Math.round(baseUnit * 0.095);
      ctx.font = `600 ${mastSize}px ${fontPair.display}`;
      const mastText = (config.title || 'EDITORIAL').toUpperCase();
      let actualMast = mastSize;
      while (actualMast > 22 && ctx.measureText(mastText).width > width * 0.86) {
        actualMast -= 2;
        ctx.font = `600 ${actualMast}px ${fontPair.display}`;
      }
      withEl('title', { cx: width / 2, cy: height * 0.145, w: width * 0.88, h: actualMast * 1.25 }, () => {
        ctx.fillStyle = config.textColor;
        ctx.font = `600 ${actualMast}px ${fontPair.display}`;
        drawSpacedText(ctx, mastText, width / 2, height * 0.145, actualMast * 0.06);
      });

      withEl('decor', { cx: width / 2, cy: height * 0.21, w: width * 0.84, h: baseUnit * 0.042 }, () => {
        ctx.strokeStyle = rgba(config.foilColor, 0.7);
        ctx.lineWidth = Math.max(1, baseUnit * 0.002);
        ctx.beginPath();
        ctx.moveTo(width * 0.08, height * 0.21);
        ctx.lineTo(width * 0.92, height * 0.21);
        ctx.stroke();
      }, 'Linha');

      withEl('subtitle', { cx: width / 2, cy: height * 0.88, w: width * 0.62, h: baseUnit * 0.048 }, () => {
        ctx.fillStyle = foilFill;
        ctx.font = `500 ${Math.round(baseUnit * 0.019)}px ${fontPair.body}`;
        drawSpacedText(ctx, (config.subtitle || 'EDIÇÃO DE COLECIONADOR').toUpperCase(), width / 2, height * 0.88, baseUnit * 0.008);
      });

      if (config.dateText) {
        withEl('date', { cx: width / 2, cy: height * 0.925, w: width * 0.36, h: baseUnit * 0.046 }, () => {
          ctx.fillStyle = rgba(config.textColor, 0.86);
          ctx.font = `400 ${Math.round(baseUnit * 0.018)}px ${fontPair.body}`;
          drawSpacedText(ctx, config.dateText || '', width / 2, height * 0.925, baseUnit * 0.008);
        });
      }
    });
  } else if (style === 'linen_monogram') {
    drawOuterFrame(0.06, 0.55);
    drawOuterFrame(0.075, 0.25);

    const cx = width / 2;
    const cy = height * 0.34;
    const r = baseUnit * 0.13;

    // Cameo photo strip (fixed on cover)
    const stripW = width * 0.32;
    const stripH = height * 0.17;
    const sx = (width - stripW) / 2;
    const sy = height * 0.53;
    ctx.save();
    ctx.strokeStyle = foilFill;
    ctx.lineWidth = Math.max(1.5, baseUnit * 0.0022);
    ctx.strokeRect(sx - 4, sy - 4, stripW + 8, stripH + 8);
    ctx.restore();
    if (mainImg) {
      drawImageFitted(ctx, mainImg, sx, sy, stripW, stripH, {
        zoom: config.photoZoom,
        focusX: config.photoFocusX,
        focusY: config.photoFocusY,
      });
    } else {
      drawPhotoPlaceholder(sx, sy, stripW, stripH);
    }

    withTextShift(() => {
      // Decoupled circular medallion ring
      withEl('decor', { cx, cy, w: r * 2.15, h: r * 2.15, shape: 'circle' }, () => {
        ctx.save();
        ctx.strokeStyle = foilFill;
        ctx.lineWidth = Math.max(2, baseUnit * 0.003);
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.lineWidth = Math.max(1, baseUnit * 0.0014);
        ctx.strokeStyle = rgba(config.foilColor, 0.55);
        ctx.beginPath();
        ctx.arc(cx, cy, r - baseUnit * 0.012, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }, 'Círculo');

      withEl('monogram', { cx, cy: cy + baseUnit * 0.006, w: r * 1.4, h: baseUnit * 0.13 }, () => {
        ctx.textBaseline = 'middle';
        ctx.fillStyle = foilFill;
        ctx.font = `500 ${Math.round(baseUnit * 0.09)}px ${fontPair.display}`;
        drawSpacedText(ctx, (config.monogram || 'FL').toUpperCase(), cx, cy + baseUnit * 0.006, baseUnit * 0.006);
      });

      const titleSize = Math.round(baseUnit * 0.052);
      withEl('title', { cx, cy: height * 0.79, w: width * 0.78, h: titleSize * 1.35 }, () => {
        ctx.fillStyle = foilFill;
        ctx.textBaseline = 'middle';
        ctx.font = `${displayStyle} ${displayWeight} ${titleSize}px ${fontPair.display}`;
        drawSpacedText(ctx, (config.title || '').toUpperCase(), cx, height * 0.79, titleSize * 0.08);
      });

      if (config.dateText || config.subtitle) {
        withEl('date', { cx, cy: height * 0.855, w: width * 0.48, h: baseUnit * 0.048 }, () => {
          ctx.fillStyle = rgba(config.textColor, 0.72);
          ctx.textBaseline = 'middle';
          ctx.font = `400 ${Math.round(baseUnit * 0.018)}px ${fontPair.body}`;
          drawSpacedText(ctx, config.dateText || config.subtitle, cx, height * 0.855, baseUnit * 0.009);
        });
      }
    }, false);
  } else if (style === 'triptych_collage') {
    drawOuterFrame(0.045, 0.42);
    const pad = width * 0.085;
    const gap = baseUnit * 0.018;
    const areaW = width - pad * 2;
    const areaH = height * 0.58;
    const topY = height * 0.12;
    const leftW = areaW * 0.58;
    const rightW = areaW - leftW - gap;
    const rightHalfH = (areaH - gap) / 2;

    if (mainImg) {
      drawImageFitted(ctx, mainImg, pad, topY, leftW, areaH, {
        zoom: config.photoZoom,
        focusX: config.photoFocusX,
        focusY: config.photoFocusY,
      });
    } else {
      drawPhotoPlaceholder(pad, topY, leftW, areaH);
    }

    if (sec1 || mainImg) {
      drawImageFitted(ctx, sec1 || mainImg!, pad + leftW + gap, topY, rightW, rightHalfH, {
        zoom: sec1 ? 1 : 1.35,
        focusX: 50,
        focusY: 40,
      });
    } else {
      drawPhotoPlaceholder(pad + leftW + gap, topY, rightW, rightHalfH);
    }

    if (sec2 || mainImg) {
      drawImageFitted(ctx, sec2 || mainImg!, pad + leftW + gap, topY + rightHalfH + gap, rightW, rightHalfH, {
        zoom: sec2 ? 1 : 1.35,
        focusX: 50,
        focusY: 60,
      });
    } else {
      drawPhotoPlaceholder(pad + leftW + gap, topY + rightHalfH + gap, rightW, rightHalfH);
    }

    withTextShift(() => {
      ctx.textBaseline = 'middle';
      const titleSize = Math.round(baseUnit * 0.062);
      withEl('title', { cx: width / 2, cy: height * 0.79, w: width * 0.78, h: titleSize * 1.35 }, () => {
        ctx.fillStyle = config.textColor;
        ctx.font = `${displayStyle} ${displayWeight} ${titleSize}px ${fontPair.display}`;
        drawSpacedText(ctx, config.title, width / 2, height * 0.79, titleSize * 0.045);
      });

      withEl('subtitle', { cx: width / 2, cy: height * 0.87, w: width * 0.58, h: baseUnit * 0.05 }, () => {
        ctx.fillStyle = foilFill;
        ctx.font = `500 ${Math.round(baseUnit * 0.018)}px ${fontPair.body}`;
        const subText = isDecoupled
          ? (config.subtitle || '').toUpperCase()
          : `${(config.subtitle || '').toUpperCase()}${config.dateText ? `  ·  ${config.dateText}` : ''}`;
        drawSpacedText(ctx, subText, width / 2, height * 0.87, baseUnit * 0.007);
      });

      if (isDecoupled && config.dateText) {
        withEl('date', { cx: width / 2, cy: height * 0.918, w: width * 0.36, h: baseUnit * 0.046 }, () => {
          ctx.fillStyle = foilFill;
          ctx.font = `500 ${Math.round(baseUnit * 0.017)}px ${fontPair.body}`;
          drawSpacedText(ctx, config.dateText, width / 2, height * 0.918, baseUnit * 0.007);
        });
      }
    });
  } else if (style === 'assinatura_script') {
    if (mainImg) {
      drawImageFitted(ctx, mainImg, 0, 0, width, height, {
        zoom: config.photoZoom,
        focusX: config.photoFocusX,
        focusY: config.photoFocusY,
      });
    } else {
      drawPhotoPlaceholder(0, 0, width, height);
    }

    const anchorY = height * posYRatio;
    const midScrim = ctx.createLinearGradient(0, Math.max(0, anchorY - height * 0.25), 0, Math.min(height, anchorY + height * 0.25));
    midScrim.addColorStop(0, 'rgba(0,0,0,0)');
    midScrim.addColorStop(0.5, `rgba(0,0,0,${Math.min(0.52, Math.max(0.08, config.overlayOpacity + 0.04))})`);
    midScrim.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = midScrim;
    ctx.fillRect(0, 0, width, height);

    withTextShift(() => {
      ctx.textBaseline = 'middle';
      const rawScriptTitle = toScriptTitleCase(config.title || 'Assinatura');
      let scriptSize = Math.round(baseUnit * (isScriptDisplay ? 0.145 : 0.095) * scaleMult);
      ctx.font = `${displayStyle} 400 ${scriptSize}px ${fontPair.display}`;
      while (scriptSize > 22 && ctx.measureText(rawScriptTitle).width > width * 0.9) {
        scriptSize -= 2;
        ctx.font = `${displayStyle} 400 ${scriptSize}px ${fontPair.display}`;
      }
      const titleW = Math.min(width * 0.9, ctx.measureText(rawScriptTitle).width + baseUnit * 0.08);

      withEl('title', { cx: width / 2, cy: anchorY, w: titleW, h: scriptSize * 1.18 }, () => {
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.34)';
        ctx.shadowBlur = baseUnit * 0.025;
        ctx.shadowOffsetY = baseUnit * 0.004;
        ctx.fillStyle = config.textColor || '#FFFFFF';
        ctx.font = `${displayStyle} 400 ${scriptSize}px ${fontPair.display}`;
        ctx.textAlign = 'center';
        ctx.fillText(rawScriptTitle, width / 2, anchorY);
        ctx.restore();
      });

      const subY = anchorY + Math.max(baseUnit * 0.075, scriptSize * 0.68);
      withEl('subtitle', { cx: width / 2, cy: subY, w: width * 0.48, h: baseUnit * 0.05 }, () => {
        const subText = (config.subtitle || 'THE WEDDING').toUpperCase();
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.45)';
        ctx.shadowBlur = baseUnit * 0.015;
        ctx.fillStyle = rgba(config.textColor || '#FFFFFF', 0.92);
        ctx.font = `400 ${Math.round(baseUnit * 0.018)}px ${fontPair.body}`;
        drawSpacedText(ctx, subText, width / 2, subY, baseUnit * 0.013);
        ctx.restore();
      });

      if (config.dateText) {
        withEl('date', { cx: width / 2, cy: height * 0.93, w: width * 0.34, h: baseUnit * 0.048 }, () => {
          ctx.save();
          ctx.shadowColor = 'rgba(0,0,0,0.45)';
          ctx.shadowBlur = baseUnit * 0.015;
          ctx.fillStyle = rgba(config.textColor || '#FFFFFF', 0.72);
          ctx.font = `400 ${Math.round(baseUnit * 0.013)}px ${fontPair.body}`;
          drawSpacedText(ctx, String(config.dateText).toUpperCase(), width / 2, height * 0.93, baseUnit * 0.009);
          ctx.restore();
        });
      }
    }, false);
  } else if (style === 'revista_empilhada') {
    if (mainImg) {
      drawImageFitted(ctx, mainImg, 0, 0, width, height, {
        zoom: config.photoZoom,
        focusX: config.photoFocusX,
        focusY: config.photoFocusY,
      });
    } else {
      drawPhotoPlaceholder(0, 0, width, height);
    }
    const topScrim = ctx.createLinearGradient(0, 0, 0, height * 0.56);
    topScrim.addColorStop(0, `rgba(0,0,0,${Math.min(0.75, Math.max(0.28, config.overlayOpacity + 0.16))})`);
    topScrim.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = topScrim;
    ctx.fillRect(0, 0, width, height * 0.56);

    const [partA, partB] = splitEditorialTitle(config.title);
    const displayA = isScriptDisplay ? toScriptTitleCase(partA) : partA.toUpperCase();
    const displayB = partB ? (isScriptDisplay ? toScriptTitleCase(partB) : partB.toUpperCase()) : '';
    const longest = displayB && displayB.length > displayA.length ? displayB : displayA;
    let mastSize = Math.round(baseUnit * (isScriptDisplay ? 0.18 : 0.21) * scaleMult);
    ctx.font = `400 ${mastSize}px ${fontPair.display}`;
    while (mastSize > 26 && ctx.measureText(longest).width > width * 0.88) {
      mastSize -= 3;
      ctx.font = `400 ${mastSize}px ${fontPair.display}`;
    }

    const baseAnchorTopY = height * Math.max(0.24, Math.min(0.62, posYRatio - 0.12));
    const minTopY = Math.max(height * 0.18, mastSize * 0.62 + baseUnit * 0.08);
    const anchorTopY = Math.max(minTopY, baseAnchorTopY);
    const subtitleY = Math.max(height * 0.075, anchorTopY - mastSize * 0.62 - baseUnit * 0.025);

    withTextShift(() => {
      ctx.textBaseline = 'middle';
      withEl('subtitle', { cx: width / 2, cy: subtitleY, w: width * 0.52, h: baseUnit * 0.05 }, () => {
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.4)';
        ctx.shadowBlur = baseUnit * 0.014;
        ctx.fillStyle = rgba(config.textColor || '#FFFFFF', 0.92);
        ctx.font = `500 ${Math.round(baseUnit * 0.019)}px ${fontPair.body}`;
        drawSpacedText(ctx, (config.subtitle || 'THE WEDDING').toUpperCase(), width / 2, subtitleY, baseUnit * 0.014);
        ctx.restore();
      });

      const titleCy = displayB ? anchorTopY + mastSize * 0.48 : anchorTopY + mastSize * 0.35;
      const titleH = displayB ? mastSize * 2.05 : mastSize * 1.15;
      withEl('title', { cx: width / 2, cy: titleCy, w: width * 0.88, h: titleH }, () => {
        ctx.save();
        ctx.font = `400 ${mastSize}px ${fontPair.display}`;
        ctx.shadowColor = 'rgba(0,0,0,0.32)';
        ctx.shadowBlur = baseUnit * 0.03;
        ctx.fillStyle = config.textColor || '#FFFFFF';
        if (displayB) {
          ctx.textAlign = 'center';
          ctx.fillText(displayA, width / 2, anchorTopY);
          ctx.fillText(displayB, width / 2, anchorTopY + mastSize * 0.96);
        } else {
          ctx.textAlign = 'center';
          ctx.fillText(displayA, width / 2, anchorTopY + mastSize * 0.35);
        }
        ctx.restore();
      });

      if (config.dateText) {
        withEl('date', { cx: width / 2, cy: height * 0.92, w: width * 0.38, h: baseUnit * 0.048 }, () => {
          ctx.fillStyle = rgba(config.textColor || '#FFFFFF', 0.9);
          ctx.font = `400 ${Math.round(baseUnit * 0.018)}px ${fontPair.body}`;
          drawSpacedText(ctx, config.dateText.toUpperCase(), width / 2, height * 0.92, baseUnit * 0.008);
        });
      }
    }, false);
  } else if (style === 'vertical_monolith') {
    if (mainImg) {
      drawImageFitted(ctx, mainImg, 0, 0, width, height, {
        zoom: config.photoZoom,
        focusX: config.photoFocusX,
        focusY: config.photoFocusY,
      });
    } else {
      drawPhotoPlaceholder(0, 0, width, height);
    }
    const midGrad = ctx.createRadialGradient(width / 2, height * 0.5, baseUnit * 0.05, width / 2, height * 0.5, baseUnit * 0.65);
    midGrad.addColorStop(0, `rgba(0,0,0,${Math.min(0.65, config.overlayOpacity + 0.14)})`);
    midGrad.addColorStop(1, 'rgba(0,0,0,0.08)');
    ctx.fillStyle = midGrad;
    ctx.fillRect(0, 0, width, height);

    const lines = splitVerticalEditorial(config.title);
    const lineH = baseUnit * 0.125 * scaleMult;
    let fontSize = Math.round(baseUnit * (lines.length > 2 ? 0.105 : 0.145) * scaleMult);
    ctx.font = `400 ${fontSize}px ${fontPair.display}`;
    const longest = lines.reduce((a, b) => (b.length > a.length ? b : a), '');
    while (fontSize > 22 && ctx.measureText(longest).width > width * 0.78) {
      fontSize -= 2;
      ctx.font = `400 ${fontSize}px ${fontPair.display}`;
    }
    const anchorY = height * posYRatio;
    const subY = Math.min(height * 0.85, anchorY + (lines.length * lineH) / 2 + baseUnit * 0.075);

    withTextShift(() => {
      ctx.textBaseline = 'middle';
      withEl('title', { cx: width / 2, cy: anchorY, w: width * 0.78, h: Math.max(fontSize * 1.25, lines.length * lineH) }, () => {
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.4)';
        ctx.shadowBlur = baseUnit * 0.025;
        ctx.fillStyle = config.textColor || '#FFFFFF';
        ctx.font = `400 ${fontSize}px ${fontPair.display}`;
        const startY = anchorY - ((lines.length - 1) * lineH) / 2;
        lines.forEach((ln, i) => {
          drawSpacedText(ctx, ln, width / 2, startY + i * lineH, fontSize * 0.08);
        });
        ctx.restore();
      });

      withEl('subtitle', { cx: width / 2, cy: subY, w: width * 0.48, h: baseUnit * 0.055 }, () => {
        ctx.fillStyle = rgba(config.textColor || '#FFFFFF', 0.92);
        ctx.font = `italic 400 ${Math.round(baseUnit * 0.026)}px ${fontPair.display}`;
        ctx.textAlign = 'center';
        ctx.fillText(config.subtitle || 'pré-wedding', width / 2, subY);
      });

      if (config.dateText) {
        withEl('date', { cx: width / 2, cy: height * 0.9, w: width * 0.36, h: baseUnit * 0.048 }, () => {
          ctx.fillStyle = rgba(config.textColor || '#FFFFFF', 0.88);
          ctx.font = `400 ${Math.round(baseUnit * 0.017)}px ${fontPair.body}`;
          drawSpacedText(ctx, config.dateText.toUpperCase(), width / 2, height * 0.9, baseUnit * 0.01);
        });
      }
    }, false);
  } else if (style === 'hollow_outline') {
    if (mainImg) {
      drawImageFitted(ctx, mainImg, 0, 0, width, height, {
        zoom: config.photoZoom,
        focusX: config.photoFocusX,
        focusY: config.photoFocusY,
      });
    } else {
      drawPhotoPlaceholder(0, 0, width, height);
    }
    ctx.fillStyle = `rgba(0,0,0,${Math.min(0.65, config.overlayOpacity)})`;
    ctx.fillRect(0, 0, width, height);

    const anchorY = height * posYRatio;
    const upperTitle = (config.title || 'DESTINO').toUpperCase();
    let outlineSize = Math.round(baseUnit * 0.19 * scaleMult);
    ctx.font = `500 ${outlineSize}px ${fontPair.display}`;
    while (outlineSize > 26 && ctx.measureText(upperTitle).width > width * 0.9) {
      outlineSize -= 3;
      ctx.font = `500 ${outlineSize}px ${fontPair.display}`;
    }
    const subY = anchorY - Math.max(baseUnit * 0.11, outlineSize * 0.72);
    const dateY = anchorY + Math.max(baseUnit * 0.11, outlineSize * 0.72);

    withTextShift(() => {
      ctx.textBaseline = 'middle';
      withEl('subtitle', { cx: width / 2, cy: subY, w: width * 0.56, h: baseUnit * 0.05 }, () => {
        ctx.fillStyle = rgba(config.textColor || '#FFFFFF', 0.9);
        ctx.font = `500 ${Math.round(baseUnit * 0.019)}px ${fontPair.body}`;
        drawSpacedText(ctx, (config.subtitle || 'DESTINATION').toUpperCase(), width / 2, subY, baseUnit * 0.016);
      });

      withEl('title', { cx: width / 2, cy: anchorY, w: width * 0.9, h: outlineSize * 1.18 }, () => {
        ctx.save();
        ctx.font = `500 ${outlineSize}px ${fontPair.display}`;
        ctx.textAlign = 'center';
        ctx.strokeStyle = config.textColor || '#FFFFFF';
        ctx.lineWidth = Math.max(1.5, baseUnit * 0.0032);
        ctx.strokeText(upperTitle, width / 2, anchorY);
        ctx.restore();
      });

      if (config.dateText) {
        withEl('date', { cx: width / 2, cy: dateY, w: width * 0.38, h: baseUnit * 0.048 }, () => {
          ctx.fillStyle = rgba(config.textColor || '#FFFFFF', 0.88);
          ctx.font = `400 ${Math.round(baseUnit * 0.017)}px ${fontPair.body}`;
          drawSpacedText(ctx, config.dateText.toUpperCase(), width / 2, dateY, baseUnit * 0.012);
        });
      }
    }, false);
  } else if (style === 'vinhedo_botanico') {
    if (mainImg) {
      drawImageFitted(ctx, mainImg, 0, height * 0.32, width, height * 0.68, {
        zoom: config.photoZoom,
        focusX: config.photoFocusX,
        focusY: config.photoFocusY,
      });
    } else {
      drawPhotoPlaceholder(0, height * 0.32, width, height * 0.68);
    }
    const topWash = ctx.createLinearGradient(0, 0, 0, height * 0.62);
    topWash.addColorStop(0, config.coverColor || '#EFECE6');
    topWash.addColorStop(0.55, config.coverColor || '#EFECE6');
    topWash.addColorStop(1, rgba(config.coverColor || '#EFECE6', 0));
    ctx.fillStyle = topWash;
    ctx.fillRect(0, 0, width, height * 0.62);

    withTextShift(() => {
      ctx.textBaseline = 'middle';
      if (config.dateText) {
        withEl('date', { cx: width / 2, cy: height * 0.1, w: width * 0.34, h: baseUnit * 0.048 }, () => {
          ctx.fillStyle = foilFill;
          ctx.font = `500 ${Math.round(baseUnit * 0.018)}px ${fontPair.body}`;
          drawSpacedText(ctx, (config.dateText || '2026').toUpperCase(), width / 2, height * 0.1, baseUnit * 0.009);
        });
      }

      withEl('ornament', { cx: width / 2, cy: height * 0.2, w: baseUnit * 0.36, h: baseUnit * 0.13 }, () => {
        drawEditorialOrnamentOnCanvas(
          ctx,
          resolvedOrnament === 'none' ? 'vineyard_sketch' : resolvedOrnament,
          width / 2,
          height * 0.2,
          baseUnit * 0.34,
          config.foilColor || '#7C6D58'
        );
      });

      let titleSize = Math.round(baseUnit * 0.056);
      ctx.font = `400 ${titleSize}px ${fontPair.display}`;
      const upper = (config.title || 'Nossa História').toUpperCase();
      while (titleSize > 18 && ctx.measureText(upper).width > width * 0.84) {
        titleSize -= 2;
        ctx.font = `400 ${titleSize}px ${fontPair.display}`;
      }
      withEl('title', { cx: width / 2, cy: height * 0.3, w: width * 0.84, h: titleSize * 1.3 }, () => {
        ctx.fillStyle = config.textColor || '#3A322A';
        ctx.font = `400 ${titleSize}px ${fontPair.display}`;
        drawSpacedText(ctx, upper, width / 2, height * 0.3, titleSize * 0.1);
      });

      withEl('subtitle', { cx: width / 2, cy: height * 0.36, w: width * 0.6, h: baseUnit * 0.05 }, () => {
        ctx.fillStyle = rgba(config.textColor || '#3A322A', 0.72);
        ctx.font = `italic 400 ${Math.round(baseUnit * 0.022)}px ${fontPair.display}`;
        ctx.textAlign = 'center';
        ctx.fillText(config.subtitle || 'spa do vinho · edição editorial', width / 2, height * 0.36);
      });
    });
  } else if (
    style === 'caligrafia_ramo' ||
    style === 'script_coracao' ||
    style === 'coroa_floral' ||
    style === 'passaro_poetico' ||
    style === 'familia_nuvem' ||
    style === 'familia_coroa'
  ) {
    const isLightMat = style === 'coroa_floral';
    if (mainImg) {
      drawImageFitted(
        ctx,
        mainImg,
        0,
        isLightMat ? height * 0.34 : 0,
        width,
        isLightMat ? height * 0.66 : height,
        {
          zoom: config.photoZoom,
          focusX: config.photoFocusX,
          focusY: config.photoFocusY,
        }
      );
    } else {
      drawPhotoPlaceholder(0, isLightMat ? height * 0.34 : 0, width, isLightMat ? height * 0.66 : height);
    }

    if (isLightMat) {
      const fade = ctx.createLinearGradient(0, 0, 0, height * 0.56);
      fade.addColorStop(0, config.coverColor || '#EFE9DF');
      fade.addColorStop(0.58, config.coverColor || '#EFE9DF');
      fade.addColorStop(1, rgba(config.coverColor || '#EFE9DF', 0));
      ctx.fillStyle = fade;
      ctx.fillRect(0, 0, width, height * 0.56);
    } else {
      const scrim = ctx.createLinearGradient(0, height * 0.22, 0, height * 0.85);
      scrim.addColorStop(0, 'rgba(0,0,0,0)');
      scrim.addColorStop(0.5, `rgba(0,0,0,${Math.min(0.62, Math.max(0.16, config.overlayOpacity + 0.1))})`);
      scrim.addColorStop(1, 'rgba(0,0,0,0.08)');
      ctx.fillStyle = scrim;
      ctx.fillRect(0, 0, width, height);
    }

    const anchorY = isLightMat ? height * Math.min(0.36, Math.max(0.2, posYRatio * 0.65)) : height * posYRatio;
    const ornY = anchorY - baseUnit * (0.095 * Math.min(1.25, Math.max(0.8, scaleMult)));
    const ornColor = isLightMat ? config.foilColor || '#B5944E' : config.textColor || '#FFFFFF';

    withTextShift(() => {
      const ornSize = baseUnit * (style === 'script_coracao' ? 0.3 : 0.25);
      withEl('ornament', { cx: width / 2, cy: ornY, w: ornSize * 1.1, h: baseUnit * 0.11 }, () => {
        drawEditorialOrnamentOnCanvas(
          ctx,
          resolvedOrnament !== 'none' ? resolvedOrnament : 'botanical_sprig',
          width / 2,
          ornY,
          ornSize,
          ornColor
        );
      });

      ctx.textBaseline = 'middle';
      const raw = formatCoverTitleForFont(config.title || 'Nossa História', fontPair.display);
      let titleSize = Math.round(baseUnit * (isScriptDisplay ? 0.135 : 0.085) * scaleMult);
      ctx.font = `400 ${titleSize}px ${fontPair.display}`;
      while (titleSize > 22 && ctx.measureText(raw).width > width * 0.88) {
        titleSize -= 2;
        ctx.font = `400 ${titleSize}px ${fontPair.display}`;
      }
      const titleW = Math.min(width * 0.9, ctx.measureText(raw).width + baseUnit * 0.06);

      withEl('title', { cx: width / 2, cy: anchorY, w: titleW, h: titleSize * 1.2 }, () => {
        ctx.save();
        if (!isLightMat) {
          ctx.shadowColor = 'rgba(0,0,0,0.34)';
          ctx.shadowBlur = baseUnit * 0.024;
        }
        ctx.fillStyle = config.textColor || (isLightMat ? '#2B2C2E' : '#FFFFFF');
        ctx.font = `400 ${titleSize}px ${fontPair.display}`;
        ctx.textAlign = 'center';
        ctx.fillText(raw, width / 2, anchorY);
        ctx.restore();
      });

      const subY = anchorY + Math.max(baseUnit * 0.075, titleSize * 0.62);
      withEl('subtitle', { cx: width / 2, cy: subY, w: width * 0.56, h: baseUnit * 0.048 }, () => {
        ctx.fillStyle = rgba(config.textColor || (isLightMat ? '#2B2C2E' : '#FFFFFF'), 0.86);
        ctx.font = `500 ${Math.round(baseUnit * 0.016)}px ${fontPair.body}`;
        drawSpacedText(
          ctx,
          `${(config.subtitle || 'THE WEDDING').toUpperCase()}${!isDecoupled && config.dateText ? `  ·  ${config.dateText}` : ''}`,
          width / 2,
          subY,
          baseUnit * 0.01
        );
      });

      if (isDecoupled && config.dateText) {
        const dateY = anchorY + Math.max(baseUnit * 0.115, titleSize * 0.92);
        withEl('date', { cx: width / 2, cy: dateY, w: width * 0.36, h: baseUnit * 0.046 }, () => {
          ctx.fillStyle = rgba(config.textColor || (isLightMat ? '#2B2C2E' : '#FFFFFF'), 0.82);
          ctx.font = `500 ${Math.round(baseUnit * 0.015)}px ${fontPair.body}`;
          drawSpacedText(ctx, config.dateText.toUpperCase(), width / 2, dateY, baseUnit * 0.01);
        });
      }
    }, false);
  } else if (style === 'etiqueta_editorial') {
    // Pure hairline editorial descriptor (zero opaque box per designer.md!) + italic serif names
    if (mainImg) {
      drawImageFitted(ctx, mainImg, 0, 0, width, height, {
        zoom: config.photoZoom,
        focusX: config.photoFocusX,
        focusY: config.photoFocusY,
      });
    } else {
      drawPhotoPlaceholder(0, 0, width, height);
    }
    const anchorY = height * (config.identityPositionY !== undefined ? posYRatio : 0.78);
    const scrim = ctx.createLinearGradient(0, Math.max(0, anchorY - height * 0.35), 0, height);
    scrim.addColorStop(0, 'rgba(0,0,0,0)');
    scrim.addColorStop(1, `rgba(0,0,0,${Math.min(0.68, config.overlayOpacity + 0.24)})`);
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, width, height);

    withTextShift(() => {
      ctx.textBaseline = 'middle';
      const ink = config.textColor || '#FFFFFF';
      const kicker = (config.subtitle || 'THE WEDDING').toUpperCase();
      const ky = Math.max(height * 0.14, anchorY - baseUnit * 0.088);
      const lineHalfW = Math.min(width * 0.22, baseUnit * 0.14);

      // Independent draggable horizontal hairline pair ("Listras")
      withEl('decor', { cx: width / 2, cy: ky, w: lineHalfW * 2 + baseUnit * 0.06, h: baseUnit * 0.092 }, () => {
        ctx.strokeStyle = rgba(ink, 0.55);
        ctx.lineWidth = Math.max(0.8, baseUnit * 0.0014);
        ctx.beginPath();
        ctx.moveTo(width / 2 - lineHalfW, ky - baseUnit * 0.022);
        ctx.lineTo(width / 2 + lineHalfW, ky - baseUnit * 0.022);
        ctx.moveTo(width / 2 - lineHalfW, ky + baseUnit * 0.022);
        ctx.lineTo(width / 2 + lineHalfW, ky + baseUnit * 0.022);
        ctx.stroke();
      }, 'Listras');

      // Subtitle sits cleanly inside the lines at higher z-index so words & lines can each be dragged independently
      withEl('subtitle', { cx: width / 2, cy: ky, w: Math.min(lineHalfW * 1.65, width * 0.36), h: baseUnit * 0.042 }, () => {
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.38)';
        ctx.shadowBlur = baseUnit * 0.016;
        ctx.fillStyle = rgba(ink, 0.94);
        ctx.font = `500 ${Math.round(baseUnit * 0.016)}px ${fontPair.body}`;
        drawSpacedText(ctx, kicker, width / 2, ky, baseUnit * 0.012);
        ctx.restore();
      });

      const rawEtiqueta = formatCoverTitleForFont(config.title || 'Nossa História', fontPair.display);
      let titleSize = Math.round(baseUnit * 0.078 * scaleMult);
      ctx.font = `italic 400 ${titleSize}px ${fontPair.display}`;
      while (titleSize > 20 && ctx.measureText(rawEtiqueta).width > width * 0.88) {
        titleSize -= 2;
        ctx.font = `italic 400 ${titleSize}px ${fontPair.display}`;
      }
      const titleW = Math.min(width * 0.88, ctx.measureText(rawEtiqueta).width + baseUnit * 0.06);

      withEl('title', { cx: width / 2, cy: anchorY, w: titleW, h: titleSize * 1.24 }, () => {
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.38)';
        ctx.shadowBlur = baseUnit * 0.016;
        ctx.fillStyle = ink;
        ctx.font = `italic 400 ${titleSize}px ${fontPair.display}`;
        ctx.textAlign = 'center';
        ctx.fillText(rawEtiqueta, width / 2, anchorY);
        ctx.restore();
      });

      if (config.dateText) {
        const dateY = Math.min(height * 0.94, anchorY + Math.max(baseUnit * 0.068, titleSize * 0.65));
        withEl('date', { cx: width / 2, cy: dateY, w: width * 0.34, h: baseUnit * 0.048 }, () => {
          ctx.fillStyle = rgba(ink, 0.78);
          ctx.font = `400 ${Math.round(baseUnit * 0.014)}px ${fontPair.body}`;
          drawSpacedText(ctx, config.dateText.toUpperCase(), width / 2, dateY, baseUnit * 0.01);
        });
      }
    }, false);
  } else if (style === 'selo_circular') {
    if (mainImg) {
      drawImageFitted(ctx, mainImg, 0, 0, width, height, {
        zoom: config.photoZoom,
        focusX: config.photoFocusX,
        focusY: config.photoFocusY,
      });
    } else {
      drawPhotoPlaceholder(0, 0, width, height);
    }
    ctx.fillStyle = `rgba(0,0,0,${Math.min(0.65, config.overlayOpacity + 0.06)})`;
    ctx.fillRect(0, 0, width, height);

    const cx = width / 2;
    const cy = height * 0.5;
    const r = baseUnit * 0.24;

    withTextShift(() => {
      // Independent circular ring
      withEl('decor', { cx, cy, w: r * 1.72, h: r * 1.72, shape: 'circle' }, () => {
        ctx.save();
        ctx.strokeStyle = rgba(config.foilColor || '#FFFFFF', 0.72);
        ctx.lineWidth = Math.max(1.2, baseUnit * 0.0022);
        ctx.beginPath();
        ctx.arc(cx, cy, r * 0.82, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }, 'Círculo');

      // Independent curved top subtitle arc
      withEl('subtitle', { cx, cy: cy - r * 0.86, w: r * 1.65, h: baseUnit * 0.09 }, () => {
        ctx.save();
        ctx.fillStyle = config.textColor || '#FFFFFF';
        ctx.font = `500 ${Math.round(baseUnit * 0.018)}px ${fontPair.body}`;
        drawCircularTextOnCanvas(
          ctx,
          (config.subtitle || 'NOSSO CASAMENTO').toUpperCase(),
          cx,
          cy,
          r * 0.98,
          -Math.PI * 0.82,
          Math.PI * 0.64,
          true
        );
        ctx.restore();
      });

      // Independent curved bottom date arc
      if (config.dateText) {
        withEl('date', { cx, cy: cy + r * 0.86, w: r * 1.55, h: baseUnit * 0.09 }, () => {
          ctx.save();
          ctx.fillStyle = config.textColor || '#FFFFFF';
          ctx.font = `500 ${Math.round(baseUnit * 0.018)}px ${fontPair.body}`;
          drawCircularTextOnCanvas(
            ctx,
            String(config.dateText).toUpperCase(),
            cx,
            cy,
            r * 0.98,
            Math.PI * 0.82,
            Math.PI * 0.64,
            false
          );
          ctx.restore();
        });
      }

      const [p1, p2] = splitEditorialTitle(config.title);
      const ts = Math.round(baseUnit * 0.066);
      withEl('title', { cx, cy, w: r * 1.38, h: p2 ? ts * 2.25 : ts * 1.25 }, () => {
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'center';
        ctx.fillStyle = config.textColor || '#FFFFFF';
        ctx.font = `400 ${ts}px ${fontPair.display}`;
        if (p2) {
          ctx.fillText(p1, cx, cy - ts * 0.56);
          ctx.font = `italic 400 ${Math.round(ts * 0.5)}px ${fontPair.display}`;
          ctx.fillText('&', cx, cy + ts * 0.02);
          ctx.font = `400 ${ts}px ${fontPair.display}`;
          ctx.fillText(p2, cx, cy + ts * 0.62);
        } else {
          ctx.fillText(p1, cx, cy);
        }
      });
    }, false);
  } else if (style === 'brasao_diamante' || style === 'aneis_monograma' || style === 'lotus_minimal') {
    const isMat = style === 'aneis_monograma' || style === 'lotus_minimal';
    if (isMat) {
      if (mainImg) {
        drawImageFitted(ctx, mainImg, 0, height * 0.44, width, height * 0.56, {
          zoom: config.photoZoom,
          focusX: config.photoFocusX,
          focusY: config.photoFocusY,
        });
      }
      const fade = ctx.createLinearGradient(0, 0, 0, height * 0.62);
      fade.addColorStop(0, config.coverColor);
      fade.addColorStop(0.68, config.coverColor);
      fade.addColorStop(1, rgba(config.coverColor, 0));
      ctx.fillStyle = fade;
      ctx.fillRect(0, 0, width, height * 0.62);
    } else {
      drawOuterFrame(0.055, 0.45);
      if (mainImg) {
        drawImageFitted(ctx, mainImg, 0, 0, width, height, {
          zoom: config.photoZoom,
          focusX: config.photoFocusX,
          focusY: config.photoFocusY,
        });
        ctx.fillStyle = `rgba(0,0,0,${Math.min(0.65, config.overlayOpacity + 0.2)})`;
        ctx.fillRect(0, 0, width, height);
      }
    }

    const cy = isMat ? height * 0.22 : height * 0.4;
    const ornId =
      style === 'brasao_diamante'
        ? 'diamond_crest'
        : style === 'aneis_monograma'
        ? 'compass_rings'
        : 'lotus_crest';
    const ornSize = baseUnit * (style === 'brasao_diamante' ? 0.36 : 0.3);

    withTextShift(() => {
      withEl('ornament', { cx: width / 2, cy, w: ornSize, h: ornSize * 0.72 }, () => {
        drawEditorialOrnamentOnCanvas(
          ctx,
          resolvedOrnament !== 'none' ? resolvedOrnament : ornId,
          width / 2,
          cy,
          ornSize,
          config.foilColor
        );
      });

      if (style !== 'lotus_minimal') {
        withEl('monogram', { cx: width / 2, cy, w: baseUnit * 0.16, h: baseUnit * 0.085 }, () => {
          ctx.textBaseline = 'middle';
          ctx.fillStyle = foilFill;
          ctx.font = `500 ${Math.round(baseUnit * 0.056)}px ${fontPair.display}`;
          drawSpacedText(ctx, (config.monogram || 'FL').toUpperCase(), width / 2, cy, baseUnit * 0.01);
        });
      }

      ctx.textBaseline = 'middle';
      let titleSize = Math.round(baseUnit * 0.048);
      ctx.font = `400 ${titleSize}px ${fontPair.display}`;
      const upper = (config.title || 'Nossa História').toUpperCase();
      while (titleSize > 18 && ctx.measureText(upper).width > width * 0.84) {
        titleSize -= 2;
        ctx.font = `400 ${titleSize}px ${fontPair.display}`;
      }
      const titleY = isMat ? height * 0.36 : height * 0.68;
      withEl('title', { cx: width / 2, cy: titleY, w: width * 0.84, h: titleSize * 1.35 }, () => {
        ctx.fillStyle = config.textColor;
        ctx.font = `400 ${titleSize}px ${fontPair.display}`;
        drawSpacedText(ctx, upper, width / 2, titleY, titleSize * 0.14);
      });

      const subY = isMat ? height * 0.42 : height * 0.75;
      withEl('subtitle', { cx: width / 2, cy: subY, w: width * 0.56, h: baseUnit * 0.048 }, () => {
        ctx.fillStyle = rgba(config.textColor, 0.78);
        ctx.font = `500 ${Math.round(baseUnit * 0.017)}px ${fontPair.body}`;
        const txt = isDecoupled
          ? (config.subtitle || '').toUpperCase()
          : [config.subtitle?.toUpperCase(), config.dateText?.toUpperCase()].filter(Boolean).join('   ·   ');
        drawSpacedText(ctx, txt, width / 2, subY, baseUnit * 0.008);
      });

      if (isDecoupled && config.dateText) {
        const dateY = subY + baseUnit * 0.046;
        withEl('date', { cx: width / 2, cy: dateY, w: width * 0.34, h: baseUnit * 0.046 }, () => {
          ctx.fillStyle = rgba(config.textColor, 0.78);
          ctx.font = `500 ${Math.round(baseUnit * 0.016)}px ${fontPair.body}`;
          drawSpacedText(ctx, config.dateText.toUpperCase(), width / 2, dateY, baseUnit * 0.008);
        });
      }
    });
  } else if (style === 'selo_litoral' || style === 'carimbo_destino') {
    if (mainImg) {
      drawImageFitted(ctx, mainImg, 0, 0, width, height, {
        zoom: config.photoZoom,
        focusX: config.photoFocusX,
        focusY: config.photoFocusY,
      });
    } else {
      drawPhotoPlaceholder(0, 0, width, height);
    }
    ctx.fillStyle = `rgba(0,0,0,${Math.min(0.62, config.overlayOpacity + 0.06)})`;
    ctx.fillRect(0, 0, width, height);

    const anchorY = height * posYRatio;
    const ornY = anchorY + (style === 'selo_litoral' ? -baseUnit * 0.14 : baseUnit * 0.09);
    withTextShift(() => {
      withEl('ornament', { cx: width / 2, cy: ornY, w: baseUnit * 0.3, h: baseUnit * 0.1 }, () => {
        drawEditorialOrnamentOnCanvas(
          ctx,
          style === 'selo_litoral' ? 'wave_rings' : 'hairline_arrow',
          width / 2,
          ornY,
          baseUnit * 0.28,
          config.foilColor || '#FFFFFF'
        );
      });

      ctx.textBaseline = 'middle';
      let ts = Math.round(baseUnit * 0.095 * scaleMult);
      ctx.font = `500 ${ts}px ${fontPair.display}`;
      const upper = (config.title || 'DESTINO').toUpperCase();
      while (ts > 22 && ctx.measureText(upper).width > width * 0.88) {
        ts -= 2;
        ctx.font = `500 ${ts}px ${fontPair.display}`;
      }
      withEl('title', { cx: width / 2, cy: anchorY, w: width * 0.88, h: ts * 1.25 }, () => {
        ctx.fillStyle = config.textColor || '#FFFFFF';
        ctx.font = `500 ${ts}px ${fontPair.display}`;
        drawSpacedText(ctx, upper, width / 2, anchorY, ts * 0.12);
      });

      const subY = anchorY + (style === 'selo_litoral' ? Math.max(baseUnit * 0.085, ts * 0.72) : -Math.max(baseUnit * 0.085, ts * 0.72));
      withEl('subtitle', { cx: width / 2, cy: subY, w: width * 0.56, h: baseUnit * 0.048 }, () => {
        ctx.fillStyle = rgba(config.textColor || '#FFFFFF', 0.88);
        ctx.font = `500 ${Math.round(baseUnit * 0.017)}px ${fontPair.body}`;
        const txt = isDecoupled
          ? (config.subtitle || '').toUpperCase()
          : [config.subtitle?.toUpperCase(), config.dateText?.toUpperCase()].filter(Boolean).join('  ·  ');
        drawSpacedText(ctx, txt, width / 2, subY, baseUnit * 0.01);
      });

      if (isDecoupled && config.dateText) {
        const dateY = subY + (style === 'selo_litoral' ? baseUnit * 0.046 : -baseUnit * 0.046);
        withEl('date', { cx: width / 2, cy: dateY, w: width * 0.34, h: baseUnit * 0.046 }, () => {
          ctx.fillStyle = rgba(config.textColor || '#FFFFFF', 0.88);
          ctx.font = `500 ${Math.round(baseUnit * 0.016)}px ${fontPair.body}`;
          drawSpacedText(ctx, config.dateText.toUpperCase(), width / 2, dateY, baseUnit * 0.01);
        });
      }
    }, false);
  } else if (style === 'aquarela_serif') {
    if (mainImg) {
      drawImageFitted(ctx, mainImg, 0, 0, width, height, {
        zoom: config.photoZoom,
        focusX: config.photoFocusX,
        focusY: config.photoFocusY,
      });
    } else {
      drawPhotoPlaceholder(0, 0, width, height);
    }
    const anchorY = height * posYRatio;
    const halo = ctx.createRadialGradient(width / 2, anchorY, baseUnit * 0.04, width / 2, anchorY, baseUnit * 0.48);
    const haloBase = config.coverColor || '#FAF8F5';
    halo.addColorStop(0, rgba(haloBase, 0.28));
    halo.addColorStop(0.55, rgba(haloBase, 0.12));
    halo.addColorStop(1, rgba(haloBase, 0));
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, width, height);

    withTextShift(() => {
      withEl('ornament', { cx: width / 2, cy: anchorY - baseUnit * 0.095, w: baseUnit * 0.26, h: baseUnit * 0.1 }, () => {
        drawEditorialOrnamentOnCanvas(
          ctx,
          resolvedOrnament !== 'none' ? resolvedOrnament : 'botanical_sprig',
          width / 2,
          anchorY - baseUnit * 0.095,
          baseUnit * 0.24,
          config.foilColor || '#B5944E'
        );
      });

      ctx.textBaseline = 'middle';
      const rawAqua = formatCoverTitleForFont(config.title || 'Nossa História', fontPair.display);
      let ts = Math.round(baseUnit * 0.072 * scaleMult);
      ctx.font = `400 ${ts}px ${fontPair.display}`;
      while (ts > 20 && ctx.measureText(rawAqua).width > width * 0.86) {
        ts -= 2;
        ctx.font = `400 ${ts}px ${fontPair.display}`;
      }
      const titleW = Math.min(width * 0.86, ctx.measureText(rawAqua).width + baseUnit * 0.08);

      withEl('title', { cx: width / 2, cy: anchorY, w: titleW, h: ts * 1.25 }, () => {
        ctx.fillStyle = config.textColor || '#2B2C2E';
        ctx.font = `400 ${ts}px ${fontPair.display}`;
        drawSpacedText(ctx, rawAqua, width / 2, anchorY, isScriptDisplay ? 0 : ts * 0.06);
      });

      const subY = anchorY + Math.max(baseUnit * 0.072, ts * 0.65);
      withEl('subtitle', { cx: width / 2, cy: subY, w: width * 0.56, h: baseUnit * 0.048 }, () => {
        ctx.fillStyle = rgba(config.textColor || '#2B2C2E', 0.78);
        ctx.font = `500 ${Math.round(baseUnit * 0.015)}px ${fontPair.body}`;
        drawSpacedText(
          ctx,
          [config.subtitle?.toUpperCase(), !isDecoupled ? config.dateText?.toUpperCase() : ''].filter(Boolean).join('  ·  '),
          width / 2,
          subY,
          baseUnit * 0.011
        );
      });

      if (isDecoupled && config.dateText) {
        const dateY = anchorY + Math.max(baseUnit * 0.11, ts * 0.96);
        withEl('date', { cx: width / 2, cy: dateY, w: width * 0.36, h: baseUnit * 0.046 }, () => {
          ctx.fillStyle = rgba(config.textColor || '#2B2C2E', 0.72);
          ctx.font = `500 ${Math.round(baseUnit * 0.014)}px ${fontPair.body}`;
          drawSpacedText(ctx, config.dateText.toUpperCase(), width / 2, dateY, baseUnit * 0.011);
        });
      }
    }, false);
  } else if (
    style === 'mariana_bouquet_cover' ||
    style === 'nicole_swash' ||
    style === 'estela_lavender' ||
    style === 'gabriela_olive' ||
    style === 'ana_daniel_split' ||
    style === 'ali_dan_mapa' ||
    style === 'bernardo_starburst' ||
    style === 'amanda_palms' ||
    style === 'teodoro_tree' ||
    style === 'mary_antonio_rose' ||
    style === 'beta_samuel_arch' ||
    style === 'sophia_wheat' ||
    style === 'joao_balloon' ||
    style === 'katiuce_lighthouse' ||
    style === 'barbara_copperplate' ||
    style === 'fd_chalk_seal' ||
    style === 'isabella_mountains' ||
    style === 'laura_yarn_heart' ||
    style === 'melina_vine' ||
    style === 'larissa_lotus'
  ) {
    // Shared full-bleed photo with subtle sky/linen fade so identities float cleanly
    const isLightBgStyle = [
      'mariana_bouquet_cover',
      'nicole_swash',
      'estela_lavender',
      'gabriela_olive',
      'ana_daniel_split',
      'amanda_palms',
      'mary_antonio_rose',
      'beta_samuel_arch',
      'sophia_wheat',
      'joao_balloon',
      'isabella_mountains',
      'laura_yarn_heart',
      'melina_vine',
    ].includes(style);

    if (mainImg) {
      drawImageFitted(ctx, mainImg, 0, 0, width, height, {
        zoom: config.photoZoom,
        focusX: config.photoFocusX,
        focusY: config.photoFocusY,
      });
    } else {
      drawPhotoPlaceholder(0, 0, width, height);
    }

    if (isLightBgStyle) {
      // Soft atmospheric top/sky wash matching the MARIANA DIOGO mockup look (never an opaque box!)
      const wash = ctx.createLinearGradient(0, 0, 0, height * 0.62);
      const base = config.coverColor || '#F4F1EA';
      const strength = style === 'mariana_bouquet_cover' ? 0.36 : Math.min(0.86, 0.56 + config.overlayOpacity * 0.6);
      wash.addColorStop(0, rgba(base, Math.min(0.95, strength + 0.14)));
      wash.addColorStop(0.55, rgba(base, strength * 0.68));
      wash.addColorStop(1, rgba(base, 0));
      ctx.fillStyle = wash;
      ctx.fillRect(0, 0, width, height * 0.65);
    } else {
      const scrim = ctx.createLinearGradient(0, 0, 0, height);
      scrim.addColorStop(0, `rgba(0,0,0,${Math.min(0.6, config.overlayOpacity + 0.08)})`);
      scrim.addColorStop(0.5, `rgba(0,0,0,${Math.min(0.7, config.overlayOpacity + 0.14)})`);
      scrim.addColorStop(1, `rgba(0,0,0,${Math.min(0.58, config.overlayOpacity + 0.06)})`);
      ctx.fillStyle = scrim;
      ctx.fillRect(0, 0, width, height);
    }

    // Helper: warm horizontal metallic/earth gradient fill for luxury typography
    const makeHorizGrad = (x0: number, x1: number, leftCol: string, midCol: string, rightCol: string) => {
      const g = ctx.createLinearGradient(x0, 0, x1, 0);
      g.addColorStop(0, leftCol);
      g.addColorStop(0.5, midCol);
      g.addColorStop(1, rightCol);
      return g;
    };

    // Helper: renders a word with subtle interlocking overlap for authentic double-O / editorial kerning
    const drawInterlockedCaps = (text: string, x: number, y: number, fontSize: number, align: 'left' | 'right' | 'center', tracking: number) => {
      const chars = Array.from(text);
      const widths = chars.map((ch) => ctx.measureText(ch).width);
      const kernStep = (i: number) => {
        if (i >= chars.length - 1) return 0;
        const pair = `${chars[i]}${chars[i + 1]}`.toUpperCase();
        // Iconic interlocking overlap on OO, OG, GO, CO, OD like MARIANA DIOGO
        if (pair === 'OO' || pair === 'OG' || pair === 'IO' || pair === 'OC') return -fontSize * 0.16;
        return tracking;
      };
      let totalW = 0;
      chars.forEach((_, i) => {
        totalW += widths[i] + kernStep(i);
      });
      let cx = align === 'center' ? x - totalW / 2 : align === 'right' ? x - totalW : x;
      ctx.textAlign = 'left';
      chars.forEach((ch, i) => {
        ctx.fillText(ch, cx, y);
        cx += widths[i] + kernStep(i);
      });
    };

    const anchorY =
      config.identityPositionY !== undefined
        ? height * Math.max(0.16, Math.min(0.84, posYRatio))
        : style === 'mariana_bouquet_cover'
        ? height * 0.24
        : height * 0.36;

    const [partA, partB] = splitEditorialTitle(config.title);
    const ink = config.textColor || (isLightBgStyle ? '#4A3628' : '#FFFFFF');
    const accent = config.foilColor || '#B5945A';

    withTextShift(() => {
      ctx.textBaseline = 'middle';

      if (style === 'mariana_bouquet_cover') {
        const leftName = (partA || 'MARIANA').toUpperCase();
        const rightName = (partB || 'DIOGO').toUpperCase();
        const ts = Math.round(baseUnit * 0.068 * scaleMult);
        ctx.font = `400 ${ts}px "Italiana", "Cormorant Garamond", serif`;
        const tracking = ts * 0.035;
        const bouquetSize = baseUnit * 0.195 * Math.min(1.22, Math.max(0.85, scaleMult));
        const halfGap = bouquetSize * 0.36;
        const cx = width / 2;

        withEl('title', { cx, cy: anchorY, w: width * 0.88, h: ts * 1.35 }, () => {
          const goldGrad = makeHorizGrad(
            cx - width * 0.38,
            cx + width * 0.38,
            shiftHex(ink, -14),
            shiftHex(accent, 34),
            shiftHex(ink, 24)
          );
          ctx.fillStyle = goldGrad;
          ctx.font = `400 ${ts}px "Italiana", "Cormorant Garamond", serif`;
          drawInterlockedCaps(leftName, cx - halfGap, anchorY, ts, 'right', tracking);
          drawInterlockedCaps(rightName, cx + halfGap, anchorY, ts, 'left', tracking);
        });

        withEl('ornament', { cx, cy: anchorY - ts * 0.06, w: bouquetSize * 0.72, h: bouquetSize * 0.9 }, () => {
          drawEditorialOrnamentOnCanvas(
            ctx,
            resolvedOrnament !== 'none' ? resolvedOrnament : 'mariana_bouquet',
            cx,
            anchorY - ts * 0.06,
            bouquetSize,
            accent
          );
        });

        withEl('subtitle', { cx, cy: anchorY + ts * 0.78, w: width * 0.42, h: baseUnit * 0.055 }, () => {
          ctx.fillStyle = makeHorizGrad(cx - width * 0.18, cx + width * 0.18, shiftHex(ink, -10), accent, shiftHex(ink, -4));
          ctx.font = `italic 500 ${Math.round(ts * 0.56)}px "Cormorant Garamond", serif`;
          ctx.textAlign = 'center';
          ctx.fillText((config.subtitle || 'the wedding').toLowerCase(), cx, anchorY + ts * 0.78);
        });
      } else if (style === 'nicole_swash') {
        const cx = width / 2;
        withEl('subtitle', { cx, cy: anchorY - baseUnit * 0.145, w: width * 0.52, h: baseUnit * 0.048 }, () => {
          ctx.fillStyle = rgba(accent, 0.92);
          ctx.font = `500 ${Math.round(baseUnit * 0.017)}px "Montserrat", sans-serif`;
          drawSpacedText(ctx, (config.subtitle || 'NOSSO CASAMENTO').toUpperCase(), cx, anchorY - baseUnit * 0.145, baseUnit * 0.01);
        });

        const ts = Math.round(baseUnit * 0.145 * scaleMult);
        const titleCy = partB ? anchorY - ts * 0.01 : anchorY - ts * 0.34;
        const titleH = partB ? ts * 1.45 : ts * 0.95;
        withEl('title', { cx, cy: titleCy, w: width * 0.72, h: titleH }, () => {
          ctx.font = `700 ${ts}px "Tangerine", cursive`;
          ctx.fillStyle = makeHorizGrad(width * 0.15, width * 0.85, accent, ink, shiftHex(ink, -24));
          ctx.textAlign = 'center';
          ctx.fillText((partA || config.title).toLowerCase(), cx, anchorY - ts * 0.34);
          if (partB) {
            ctx.fillText(`e ${partB.toLowerCase()}`, cx, anchorY + ts * 0.32);
          }
        });

        if (config.dateText) {
          withEl('date', { cx, cy: anchorY + baseUnit * 0.135, w: width * 0.34, h: baseUnit * 0.048 }, () => {
            ctx.fillStyle = rgba(ink, 0.85);
            ctx.font = `600 ${Math.round(baseUnit * 0.02)}px "Montserrat", sans-serif`;
            drawSpacedText(ctx, config.dateText, cx, anchorY + baseUnit * 0.135, baseUnit * 0.008);
          });
        }
      } else if (style === 'estela_lavender') {
        const cx = width / 2;
        withEl('ornament', { cx, cy: anchorY - baseUnit * 0.14, w: baseUnit * 0.25, h: baseUnit * 0.12 }, () => {
          drawEditorialOrnamentOnCanvas(
            ctx,
            resolvedOrnament !== 'none' ? resolvedOrnament : 'lavender_wildflower',
            cx,
            anchorY - baseUnit * 0.14,
            baseUnit * 0.25,
            accent
          );
        });
        const ts = Math.round(baseUnit * 0.125 * scaleMult);
        withEl('title', { cx, cy: anchorY + baseUnit * 0.01, w: width * 0.74, h: ts * 1.15 }, () => {
          ctx.font = `400 ${ts}px "WindSong", cursive`;
          ctx.fillStyle = makeHorizGrad(width * 0.12, width * 0.88, ink, shiftHex(accent, 12), accent);
          ctx.textAlign = 'center';
          ctx.fillText(toScriptTitleCase(config.title || 'Estela'), cx, anchorY + baseUnit * 0.01);
        });
        withEl('subtitle', { cx, cy: anchorY + baseUnit * 0.115, w: width * 0.48, h: baseUnit * 0.05 }, () => {
          ctx.fillStyle = rgba(ink, 0.82);
          ctx.font = `500 ${Math.round(baseUnit * 0.022)}px "Tenor Sans", sans-serif`;
          drawSpacedText(ctx, (config.subtitle || 'doce espera').toLowerCase(), cx, anchorY + baseUnit * 0.115, baseUnit * 0.006);
        });
      } else if (style === 'gabriela_olive') {
        const cx = width / 2;
        withEl('ornament', { cx: cx + baseUnit * 0.06, cy: anchorY - baseUnit * 0.125, w: baseUnit * 0.3, h: baseUnit * 0.12 }, () => {
          drawEditorialOrnamentOnCanvas(
            ctx,
            resolvedOrnament !== 'none' ? resolvedOrnament : 'olive_branch_sprig',
            cx + baseUnit * 0.06,
            anchorY - baseUnit * 0.125,
            baseUnit * 0.3,
            accent
          );
        });
        const ts = Math.round(baseUnit * 0.066 * scaleMult);
        const titleCy = partB ? anchorY + ts * 0.09 : anchorY;
        withEl('title', { cx, cy: titleCy, w: width * 0.76, h: partB ? ts * 2.1 : ts * 1.28 }, () => {
          ctx.font = `400 ${ts}px "Italiana", serif`;
          ctx.fillStyle = makeHorizGrad(width * 0.15, width * 0.85, ink, shiftHex(ink, 18), shiftHex(accent, 18));
          if (partB) {
            drawSpacedText(ctx, `${partA.toUpperCase()} &`, cx, anchorY - ts * 0.38, ts * 0.08);
            drawSpacedText(ctx, partB.toUpperCase(), cx, anchorY + ts * 0.56, ts * 0.08);
          } else {
            drawSpacedText(ctx, (config.title || '').toUpperCase(), cx, anchorY, ts * 0.1);
          }
        });
        withEl('subtitle', { cx, cy: anchorY + ts * 1.48, w: width * 0.56, h: baseUnit * 0.06 }, () => {
          ctx.fillStyle = rgba(ink, 0.88);
          ctx.font = `italic 400 ${Math.round(ts * 0.62)}px "Petit Formal Script", "Cormorant Garamond", serif`;
          ctx.textAlign = 'center';
          ctx.fillText(config.subtitle || 'Toscana · Itália', cx, anchorY + ts * 1.48);
        });
      } else if (style === 'ana_daniel_split') {
        const cx = width / 2;
        withEl('ornament', { cx, cy: anchorY - baseUnit * 0.015, w: baseUnit * 0.14, h: baseUnit * 0.24 }, () => {
          drawEditorialOrnamentOnCanvas(
            ctx,
            resolvedOrnament !== 'none' ? resolvedOrnament : 'citrus_center_branch',
            cx,
            anchorY - baseUnit * 0.015,
            baseUnit * 0.25,
            accent
          );
        });
        const ts = Math.round(baseUnit * 0.132 * scaleMult);
        withEl('title', { cx, cy: anchorY, w: width * 0.86, h: ts * 1.15 }, () => {
          ctx.font = `400 ${ts}px "Herr Von Muellerhoff", cursive`;
          ctx.fillStyle = ink;
          ctx.textAlign = 'right';
          ctx.fillText(toScriptTitleCase(partA || 'Ana'), cx - baseUnit * 0.065, anchorY);
          ctx.textAlign = 'left';
          ctx.fillText(toScriptTitleCase(partB || 'Daniel'), cx + baseUnit * 0.065, anchorY);
        });
        withEl('subtitle', { cx, cy: anchorY + baseUnit * 0.13, w: width * 0.52, h: baseUnit * 0.046 }, () => {
          ctx.textAlign = 'center';
          ctx.fillStyle = rgba(ink, 0.78);
          ctx.font = `400 ${Math.round(baseUnit * 0.017)}px "Tenor Sans", sans-serif`;
          drawSpacedText(ctx, (config.subtitle || 'NOSSO CASAMENTO').toUpperCase(), cx, anchorY + baseUnit * 0.13, baseUnit * 0.011);
        });
        if (config.dateText) {
          withEl('date', { cx, cy: anchorY + baseUnit * 0.165, w: width * 0.34, h: baseUnit * 0.044 }, () => {
            ctx.fillStyle = rgba(ink, 0.78);
            ctx.font = `400 ${Math.round(baseUnit * 0.014)}px "Tenor Sans", sans-serif`;
            drawSpacedText(ctx, config.dateText.toUpperCase(), cx, anchorY + baseUnit * 0.165, baseUnit * 0.01);
          });
        }
      } else if (style === 'ali_dan_mapa') {
        const cx = width / 2;
        withEl('ornament', { cx, cy: anchorY - baseUnit * 0.01, w: baseUnit * 0.62, h: baseUnit * 0.28 }, () => {
          drawEditorialOrnamentOnCanvas(
            ctx,
            resolvedOrnament !== 'none' ? resolvedOrnament : 'world_map_outline',
            cx,
            anchorY - baseUnit * 0.01,
            baseUnit * 0.62,
            rgba(accent, 0.85)
          );
        });
        const ts = Math.round(baseUnit * 0.118 * scaleMult);
        withEl('title', { cx, cy: anchorY, w: width * 0.78, h: ts * 1.15 }, () => {
          ctx.font = `400 ${ts}px "Allura", cursive`;
          ctx.fillStyle = ink;
          ctx.textAlign = 'center';
          ctx.fillText(toScriptTitleCase(config.title || 'Ali e Dan'), cx, anchorY);
        });
        withEl('decor', { cx, cy: anchorY + baseUnit * 0.11, w: width * 0.18, h: baseUnit * 0.045 }, () => {
          ctx.fillStyle = rgba(accent, 0.85);
          ctx.textAlign = 'center';
          ctx.font = `400 ${Math.round(baseUnit * 0.022)}px sans-serif`;
          ctx.fillText('♡ ♡', cx, anchorY + baseUnit * 0.11);
        }, 'Corações');
        withEl('subtitle', { cx, cy: anchorY + baseUnit * 0.15, w: width * 0.56, h: baseUnit * 0.044 }, () => {
          ctx.fillStyle = rgba(ink, 0.86);
          ctx.font = `400 ${Math.round(baseUnit * 0.016)}px "Tenor Sans", sans-serif`;
          drawSpacedText(ctx, (config.subtitle || 'DESTINATION WEDDING').toUpperCase(), cx, anchorY + baseUnit * 0.15, baseUnit * 0.01);
        });
        if (config.dateText) {
          withEl('date', { cx, cy: anchorY + baseUnit * 0.18, w: width * 0.34, h: baseUnit * 0.044 }, () => {
            ctx.fillStyle = rgba(ink, 0.86);
            ctx.font = `400 ${Math.round(baseUnit * 0.016)}px "Tenor Sans", sans-serif`;
            drawSpacedText(ctx, config.dateText.toUpperCase(), cx, anchorY + baseUnit * 0.18, baseUnit * 0.01);
          });
        }
      } else if (style === 'bernardo_starburst') {
        const cx = width / 2;
        withEl('ornament', { cx, cy: anchorY - baseUnit * 0.115, w: baseUnit * 0.34, h: baseUnit * 0.12 }, () => {
          drawEditorialOrnamentOnCanvas(
            ctx,
            resolvedOrnament !== 'none' ? resolvedOrnament : 'starburst_constellation',
            cx,
            anchorY - baseUnit * 0.115,
            baseUnit * 0.34,
            accent
          );
        });
        const ts = Math.round(baseUnit * 0.11 * scaleMult);
        withEl('title', { cx, cy: anchorY + baseUnit * 0.01, w: width * 0.78, h: ts * 1.15 }, () => {
          ctx.font = `600 ${ts}px "Fraunces", Georgia, serif`;
          ctx.fillStyle = ink;
          ctx.textAlign = 'center';
          ctx.fillText((config.title || 'bernardo').toLowerCase(), cx, anchorY + baseUnit * 0.01);
        });
        withEl('decor', { cx, cy: anchorY + baseUnit * 0.085, w: baseUnit * 0.26, h: baseUnit * 0.06 }, () => {
          drawEditorialOrnamentOnCanvas(ctx, 'copperplate_flourish', cx, anchorY + baseUnit * 0.085, baseUnit * 0.24, rgba(accent, 0.88));
        }, 'Ornamento linha');
        withEl('subtitle', { cx, cy: anchorY + baseUnit * 0.14, w: width * 0.48, h: baseUnit * 0.048 }, () => {
          ctx.fillStyle = ink;
          ctx.font = `500 ${Math.round(baseUnit * 0.02)}px "Tenor Sans", sans-serif`;
          drawSpacedText(ctx, (config.subtitle || 'DOCE ESPERA').toUpperCase(), cx, anchorY + baseUnit * 0.14, baseUnit * 0.012);
        });
      } else if (style === 'amanda_palms') {
        const cx = width / 2;
        withEl('ornament', { cx, cy: anchorY - baseUnit * 0.11, w: baseUnit * 0.38, h: baseUnit * 0.14 }, () => {
          drawEditorialOrnamentOnCanvas(
            ctx,
            resolvedOrnament !== 'none' ? resolvedOrnament : 'palm_seagulls',
            cx,
            anchorY - baseUnit * 0.11,
            baseUnit * 0.38,
            rgba(accent, 0.85)
          );
        });
        const ts = Math.round(baseUnit * 0.082 * scaleMult);
        withEl('title', { cx, cy: anchorY + baseUnit * 0.01, w: width * 0.82, h: ts * 1.2 }, () => {
          ctx.font = `500 ${ts}px "Fraunces", Georgia, serif`;
          ctx.fillStyle = makeHorizGrad(width * 0.16, width * 0.84, shiftHex(accent, 34), accent, ink);
          ctx.textAlign = 'center';
          ctx.fillText((config.title || 'amanda e felipe').toLowerCase(), cx, anchorY + baseUnit * 0.01);
        });
        withEl('subtitle', { cx, cy: anchorY + baseUnit * 0.095, w: width * 0.56, h: baseUnit * 0.044 }, () => {
          ctx.fillStyle = rgba(ink, 0.85);
          ctx.font = `500 ${Math.round(baseUnit * 0.018)}px "Tenor Sans", sans-serif`;
          drawSpacedText(ctx, (config.subtitle || 'PRAIA · DESTINATION').toUpperCase(), cx, anchorY + baseUnit * 0.095, baseUnit * 0.008);
        });
        if (config.dateText) {
          withEl('date', { cx, cy: anchorY + baseUnit * 0.125, w: width * 0.34, h: baseUnit * 0.042 }, () => {
            ctx.fillStyle = rgba(ink, 0.85);
            ctx.font = `500 ${Math.round(baseUnit * 0.018)}px "Tenor Sans", sans-serif`;
            drawSpacedText(ctx, config.dateText, cx, anchorY + baseUnit * 0.125, baseUnit * 0.008);
          });
        }
        withEl('decor', { cx, cy: anchorY + baseUnit * 0.155, w: width * 0.18, h: baseUnit * 0.042 }, () => {
          ctx.fillStyle = rgba(ink, 0.85);
          ctx.textAlign = 'center';
          ctx.font = `500 ${Math.round(baseUnit * 0.018)}px "Tenor Sans", sans-serif`;
          ctx.fillText('•  •  •', cx, anchorY + baseUnit * 0.155);
        }, 'Pontos');
      } else if (style === 'teodoro_tree') {
        const cx = width / 2;
        withEl('ornament', { cx, cy: anchorY - baseUnit * 0.13, w: baseUnit * 0.36, h: baseUnit * 0.16 }, () => {
          drawEditorialOrnamentOnCanvas(
            ctx,
            resolvedOrnament !== 'none' ? resolvedOrnament : 'tree_of_life',
            cx,
            anchorY - baseUnit * 0.13,
            baseUnit * 0.36,
            accent
          );
        });
        const ts = Math.round(baseUnit * 0.084 * scaleMult);
        withEl('title', { cx, cy: anchorY + baseUnit * 0.02, w: width * 0.82, h: ts * 1.25 }, () => {
          ctx.font = `400 ${ts}px "Cinzel Decorative", "Cinzel", serif`;
          ctx.fillStyle = ink;
          drawSpacedText(ctx, (config.title || 'TEODORO').toUpperCase(), cx, anchorY + baseUnit * 0.02, ts * 0.08);
        });
        withEl('subtitle', { cx, cy: anchorY + baseUnit * 0.105, w: width * 0.48, h: baseUnit * 0.048 }, () => {
          ctx.fillStyle = ink;
          ctx.font = `400 ${Math.round(baseUnit * 0.019)}px "Tenor Sans", sans-serif`;
          drawSpacedText(ctx, (config.subtitle || 'DOCE ESPERA').toUpperCase(), cx, anchorY + baseUnit * 0.105, baseUnit * 0.012);
        });
      } else if (style === 'mary_antonio_rose') {
        const cx = width / 2;
        withEl('ornament', { cx, cy: anchorY - baseUnit * 0.11, w: baseUnit * 0.28, h: baseUnit * 0.14 }, () => {
          drawEditorialOrnamentOnCanvas(
            ctx,
            resolvedOrnament !== 'none' ? resolvedOrnament : 'rose_cluster_fine',
            cx,
            anchorY - baseUnit * 0.11,
            baseUnit * 0.28,
            rgba(accent, 0.85)
          );
        });
        const ts = Math.round(baseUnit * 0.068 * scaleMult);
        withEl('title', { cx, cy: anchorY + baseUnit * 0.01, w: width * 0.84, h: ts * 1.28 }, () => {
          ctx.font = `400 ${ts}px "Italiana", serif`;
          ctx.fillStyle = makeHorizGrad(width * 0.14, width * 0.86, shiftHex(accent, 22), accent, ink);
          drawSpacedText(ctx, (config.title || 'MARY & ANTONIO').toUpperCase(), cx, anchorY + baseUnit * 0.01, ts * 0.08);
        });
        withEl('subtitle', { cx, cy: anchorY + baseUnit * 0.096, w: width * 0.42, h: baseUnit * 0.075 }, () => {
          ctx.fillStyle = rgba(accent, 0.88);
          ctx.font = `500 ${Math.round(baseUnit * 0.017)}px "Montserrat", sans-serif`;
          drawSpacedText(ctx, '— THE —', cx, anchorY + baseUnit * 0.08, baseUnit * 0.01);
          drawSpacedText(ctx, 'WEDDING', cx, anchorY + baseUnit * 0.112, baseUnit * 0.013);
        });
      } else if (style === 'beta_samuel_arch') {
        const cx = width / 2;
        const r = baseUnit * 0.19;
        withEl('title', { cx, cy: anchorY - r * 0.88, w: r * 1.75, h: baseUnit * 0.12 }, () => {
          ctx.fillStyle = ink;
          ctx.font = `500 ${Math.round(baseUnit * 0.044 * scaleMult)}px "Cormorant Garamond", serif`;
          drawCircularTextOnCanvas(ctx, (config.title || 'BETA E SAMUEL').toUpperCase(), cx, anchorY + baseUnit * 0.02, r, -Math.PI * 0.92, Math.PI * 0.84, true);
        });
        withEl('ornament', { cx, cy: anchorY + baseUnit * 0.01, w: baseUnit * 0.26, h: baseUnit * 0.14 }, () => {
          drawEditorialOrnamentOnCanvas(
            ctx,
            resolvedOrnament !== 'none' ? resolvedOrnament : 'botanical_vine_bloom',
            cx,
            anchorY + baseUnit * 0.01,
            baseUnit * 0.26,
            accent
          );
        });
        withEl('subtitle', { cx, cy: anchorY + baseUnit * 0.145, w: width * 0.56, h: baseUnit * 0.048 }, () => {
          ctx.fillStyle = ink;
          ctx.font = `500 ${Math.round(baseUnit * 0.016)}px "Montserrat", sans-serif`;
          drawSpacedText(ctx, `—  ${(config.subtitle || 'NOSSO CASAMENTO').toUpperCase()}  —`, cx, anchorY + baseUnit * 0.145, baseUnit * 0.009);
        });
      } else if (style === 'sophia_wheat') {
        const cx = width / 2;
        withEl('ornament', { cx: cx + baseUnit * 0.16, cy: anchorY - baseUnit * 0.02, w: baseUnit * 0.22, h: baseUnit * 0.18 }, () => {
          drawEditorialOrnamentOnCanvas(
            ctx,
            resolvedOrnament !== 'none' ? resolvedOrnament : 'wheat_sparkles',
            cx + baseUnit * 0.16,
            anchorY - baseUnit * 0.02,
            baseUnit * 0.26,
            accent
          );
        });
        const ts = Math.round(baseUnit * 0.105 * scaleMult);
        withEl('title', { cx: cx - baseUnit * 0.04, cy: anchorY, w: width * 0.68, h: ts * 1.2 }, () => {
          ctx.font = `400 ${ts}px "La Belle Aurore", cursive`;
          ctx.fillStyle = makeHorizGrad(width * 0.18, width * 0.8, shiftHex(accent, 18), ink, accent);
          ctx.textAlign = 'center';
          ctx.fillText(toScriptTitleCase(config.title || 'Sophia'), cx - baseUnit * 0.04, anchorY);
        });
        withEl('subtitle', { cx: cx + baseUnit * 0.02, cy: anchorY + baseUnit * 0.095, w: width * 0.46, h: baseUnit * 0.05 }, () => {
          ctx.fillStyle = rgba(ink, 0.88);
          ctx.font = `500 ${Math.round(baseUnit * 0.022)}px "Tenor Sans", sans-serif`;
          drawSpacedText(ctx, (config.subtitle || 'quinze • anos').toLowerCase(), cx + baseUnit * 0.02, anchorY + baseUnit * 0.095, baseUnit * 0.005);
        });
      } else if (style === 'joao_balloon') {
        const cx = width / 2;
        withEl('subtitle', { cx, cy: anchorY - baseUnit * 0.16, w: baseUnit * 0.34, h: baseUnit * 0.08 }, () => {
          ctx.fillStyle = rgba(accent, 0.88);
          ctx.font = `400 ${Math.round(baseUnit * 0.022)}px "Tenor Sans", sans-serif`;
          drawCircularTextOnCanvas(ctx, (config.subtitle || 'O LAR DO').toUpperCase(), cx, anchorY - baseUnit * 0.02, baseUnit * 0.16, -Math.PI * 0.78, Math.PI * 0.56, true);
        });
        withEl('ornament', { cx, cy: anchorY, w: baseUnit * 0.22, h: baseUnit * 0.26 }, () => {
          drawEditorialOrnamentOnCanvas(
            ctx,
            resolvedOrnament !== 'none' ? resolvedOrnament : 'hot_air_balloon',
            cx,
            anchorY,
            baseUnit * 0.28,
            accent
          );
        });
        const ts = Math.round(baseUnit * 0.064 * scaleMult);
        withEl('title', { cx, cy: anchorY + baseUnit * 0.055, w: width * 0.84, h: ts * 1.25 }, () => {
          ctx.font = `400 ${ts}px "Italiana", serif`;
          ctx.fillStyle = makeHorizGrad(width * 0.12, width * 0.88, shiftHex(ink, 30), accent, ink);
          ctx.textAlign = 'right';
          ctx.fillText((partA || 'JOÃO').toUpperCase(), cx - baseUnit * 0.095, anchorY + baseUnit * 0.055);
          ctx.textAlign = 'left';
          ctx.fillText((partB || 'PEDRO').toUpperCase(), cx + baseUnit * 0.095, anchorY + baseUnit * 0.055);
        });
      } else if (style === 'katiuce_lighthouse') {
        const cx = width / 2;
        const r = baseUnit * 0.21;
        withEl('title', { cx, cy: anchorY - r * 0.9, w: r * 1.65, h: baseUnit * 0.095 }, () => {
          ctx.fillStyle = ink;
          ctx.font = `400 ${Math.round(baseUnit * 0.03 * scaleMult)}px "Tenor Sans", sans-serif`;
          drawCircularTextOnCanvas(ctx, (config.title || 'KATIUCE & ADRIAN').toUpperCase(), cx, anchorY, r, -Math.PI * 0.82, Math.PI * 0.64, true);
        });
        withEl('ornament', { cx, cy: anchorY + baseUnit * 0.01, w: baseUnit * 0.28, h: baseUnit * 0.24 }, () => {
          drawEditorialOrnamentOnCanvas(
            ctx,
            resolvedOrnament !== 'none' ? resolvedOrnament : 'lighthouse_banner',
            cx,
            anchorY + baseUnit * 0.01,
            baseUnit * 0.34,
            accent
          );
        });
        withEl('subtitle', { cx, cy: anchorY + r * 0.9, w: r * 1.6, h: baseUnit * 0.085 }, () => {
          ctx.fillStyle = ink;
          ctx.font = `400 ${Math.round(baseUnit * 0.018)}px "Tenor Sans", sans-serif`;
          const bottomText = isDecoupled
            ? (config.subtitle || 'THE WEDDING').toUpperCase()
            : `${(config.subtitle || 'THE WEDDING').toUpperCase()}${config.dateText ? `  |  ${config.dateText}` : ''}`;
          drawCircularTextOnCanvas(ctx, bottomText, cx, anchorY, r, Math.PI * 0.82, Math.PI * 0.64, false);
        });
        if (isDecoupled && config.dateText) {
          withEl('date', { cx, cy: anchorY + r * 1.18, w: width * 0.34, h: baseUnit * 0.046 }, () => {
            ctx.fillStyle = ink;
            ctx.font = `400 ${Math.round(baseUnit * 0.016)}px "Tenor Sans", sans-serif`;
            drawSpacedText(ctx, config.dateText.toUpperCase(), cx, anchorY + r * 1.18, baseUnit * 0.008);
          });
        }
      } else if (style === 'barbara_copperplate') {
        const cx = width / 2;
        if (config.dateText) {
          withEl('date', { cx, cy: anchorY - baseUnit * 0.115, w: width * 0.36, h: baseUnit * 0.045 }, () => {
            ctx.fillStyle = rgba(ink, 0.92);
            ctx.font = `600 ${Math.round(baseUnit * 0.018)}px "Montserrat", sans-serif`;
            drawSpacedText(ctx, config.dateText.toUpperCase(), cx, anchorY - baseUnit * 0.115, baseUnit * 0.008);
          });
        }
        withEl('subtitle', { cx, cy: anchorY - baseUnit * 0.085, w: width * 0.48, h: baseUnit * 0.044 }, () => {
          ctx.fillStyle = rgba(ink, 0.78);
          ctx.font = `400 ${Math.round(baseUnit * 0.016)}px "Montserrat", sans-serif`;
          drawSpacedText(ctx, (config.subtitle || 'NOSSO CASAMENTO').toUpperCase(), cx, anchorY - baseUnit * 0.085, baseUnit * 0.009);
        });
        const ts = Math.round(baseUnit * 0.135 * scaleMult);
        withEl('title', { cx, cy: anchorY, w: width * 0.86, h: ts * 1.15 }, () => {
          ctx.font = `400 ${ts}px "Mr De Havilland", cursive`;
          ctx.fillStyle = ink;
          ctx.textAlign = 'center';
          ctx.fillText(toScriptTitleCase(config.title || 'Barbara & Henrique'), cx, anchorY);
        });
        withEl('ornament', { cx, cy: anchorY + baseUnit * 0.095, w: baseUnit * 0.34, h: baseUnit * 0.075 }, () => {
          drawEditorialOrnamentOnCanvas(
            ctx,
            resolvedOrnament !== 'none' ? resolvedOrnament : 'copperplate_flourish',
            cx,
            anchorY + baseUnit * 0.095,
            baseUnit * 0.34,
            rgba(accent, 0.92)
          );
        });
      } else if (style === 'fd_chalk_seal') {
        const cx = width / 2;
        const r = baseUnit * 0.21;
        withEl('decor', { cx, cy: anchorY, w: r * 2.08, h: r * 2.08, shape: 'circle' }, () => {
          ctx.strokeStyle = rgba(accent, 0.82);
          ctx.lineWidth = Math.max(1.2, baseUnit * 0.0022);
          ctx.beginPath();
          ctx.arc(cx, anchorY, r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.lineWidth = Math.max(0.8, baseUnit * 0.0014);
          ctx.beginPath();
          ctx.arc(cx, anchorY, r * 0.76, 0, Math.PI * 2);
          ctx.stroke();
        }, 'Círculo');
        withEl('subtitle', { cx, cy: anchorY - r * 0.86, w: r * 1.65, h: baseUnit * 0.09 }, () => {
          ctx.fillStyle = ink;
          ctx.font = `400 ${Math.round(baseUnit * 0.02)}px "Cormorant Garamond", serif`;
          drawCircularTextOnCanvas(ctx, `${(config.subtitle || 'O CASAMENTO DE').toUpperCase()} ${(config.title || '').toUpperCase()}`, cx, anchorY, r * 0.88, -Math.PI * 0.88, Math.PI * 0.76, true);
        });
        if (config.dateText) {
          withEl('date', { cx, cy: anchorY + r * 0.86, w: r * 1.45, h: baseUnit * 0.085 }, () => {
            ctx.fillStyle = ink;
            ctx.font = `400 ${Math.round(baseUnit * 0.02)}px "Cormorant Garamond", serif`;
            drawCircularTextOnCanvas(ctx, config.dateText.toUpperCase(), cx, anchorY, r * 0.88, Math.PI * 0.75, Math.PI * 0.5, false);
          });
        }
        withEl('ornament', { cx, cy: anchorY, w: baseUnit * 0.14, h: baseUnit * 0.22 }, () => {
          drawEditorialOrnamentOnCanvas(ctx, 'citrus_center_branch', cx, anchorY, baseUnit * 0.22, rgba(accent, 0.88));
        });
        const mono = (config.monogram || deriveDefaultMonogram(config.title)).padEnd(2, ' ');
        withEl('monogram', { cx, cy: anchorY + baseUnit * 0.005, w: baseUnit * 0.24, h: baseUnit * 0.12 }, () => {
          ctx.fillStyle = ink;
          ctx.font = `500 ${Math.round(baseUnit * 0.11)}px "Cormorant Garamond", serif`;
          ctx.textAlign = 'right';
          ctx.fillText(mono[0], cx - baseUnit * 0.042, anchorY + baseUnit * 0.005);
          ctx.textAlign = 'left';
          ctx.fillText(mono[1], cx + baseUnit * 0.042, anchorY + baseUnit * 0.005);
        });
      } else if (style === 'isabella_mountains') {
        const cx = width / 2;
        withEl('ornament', { cx, cy: anchorY - baseUnit * 0.16, w: baseUnit * 0.28, h: baseUnit * 0.11 }, () => {
          drawEditorialOrnamentOnCanvas(
            ctx,
            resolvedOrnament !== 'none' ? resolvedOrnament : 'mountain_trio',
            cx,
            anchorY - baseUnit * 0.16,
            baseUnit * 0.28,
            accent
          );
        });
        withEl('subtitle', { cx, cy: anchorY - baseUnit * 0.095, w: width * 0.52, h: baseUnit * 0.046 }, () => {
          ctx.fillStyle = rgba(ink, 0.85);
          ctx.font = `500 ${Math.round(baseUnit * 0.017)}px "Tenor Sans", sans-serif`;
          drawSpacedText(ctx, (config.subtitle || 'ENSAIO FOTOGRÁFICO').toUpperCase(), cx, anchorY - baseUnit * 0.095, baseUnit * 0.01);
        });
        const ts = Math.round(baseUnit * 0.112 * scaleMult);
        const titleCy = partB ? anchorY + ts * 0.3 : anchorY - ts * 0.1;
        withEl('title', { cx, cy: titleCy, w: width * 0.72, h: partB ? ts * 1.95 : ts * 1.15 }, () => {
          ctx.font = `400 ${ts}px "Satisfy", cursive`;
          ctx.fillStyle = ink;
          ctx.textAlign = 'center';
          ctx.fillText(toScriptTitleCase(partA || 'Isabella'), cx, anchorY - ts * 0.1);
          if (partB) {
            ctx.fillText(`e ${toScriptTitleCase(partB)}`, cx, anchorY + ts * 0.72);
          }
        });
      } else if (style === 'laura_yarn_heart') {
        const cx = width / 2;
        withEl('ornament', { cx, cy: anchorY - baseUnit * 0.11, w: baseUnit * 0.25, h: baseUnit * 0.14 }, () => {
          drawEditorialOrnamentOnCanvas(
            ctx,
            resolvedOrnament !== 'none' ? resolvedOrnament : 'yarn_heart',
            cx,
            anchorY - baseUnit * 0.11,
            baseUnit * 0.25,
            accent
          );
        });
        const ts = Math.round(baseUnit * 0.132 * scaleMult);
        withEl('title', { cx, cy: anchorY + baseUnit * 0.055, w: baseUnit * 0.36, h: ts * 1.15 }, () => {
          ctx.font = `700 ${ts}px "Amatic SC", sans-serif`;
          ctx.fillStyle = makeHorizGrad(width * 0.3, width * 0.7, accent, ink, shiftHex(ink, 18));
          drawSpacedText(ctx, (config.title || 'LAURA').toUpperCase(), cx, anchorY + baseUnit * 0.055, ts * 0.08);
        });
        withEl('subtitle', { cx: cx - baseUnit * 0.32, cy: anchorY + baseUnit * 0.055, w: baseUnit * 0.19, h: baseUnit * 0.048 }, () => {
          ctx.fillStyle = rgba(accent, 0.9);
          ctx.font = `400 ${Math.round(baseUnit * 0.017)}px "Tenor Sans", sans-serif`;
          drawSpacedText(ctx, (config.subtitle || 'NEWBORN').toUpperCase(), cx - baseUnit * 0.24, anchorY + baseUnit * 0.055, baseUnit * 0.008, 'right');
        });
        withEl('date', { cx: cx + baseUnit * 0.32, cy: anchorY + baseUnit * 0.055, w: baseUnit * 0.19, h: baseUnit * 0.048 }, () => {
          ctx.fillStyle = rgba(ink, 0.85);
          ctx.font = `400 ${Math.round(baseUnit * 0.017)}px "Tenor Sans", sans-serif`;
          drawSpacedText(ctx, (config.dateText || 'DEZ DIAS').toUpperCase(), cx + baseUnit * 0.24, anchorY + baseUnit * 0.055, baseUnit * 0.008, 'left');
        });
      } else if (style === 'melina_vine') {
        const cx = width / 2;
        withEl('ornament', { cx, cy: anchorY - baseUnit * 0.12, w: baseUnit * 0.32, h: baseUnit * 0.13 }, () => {
          drawEditorialOrnamentOnCanvas(
            ctx,
            resolvedOrnament !== 'none' ? resolvedOrnament : 'botanical_vine_bloom',
            cx,
            anchorY - baseUnit * 0.12,
            baseUnit * 0.32,
            accent
          );
        });
        const ts = Math.round(baseUnit * 0.138 * scaleMult);
        const rawMelina = toScriptTitleCase(config.title || 'Melina');
        ctx.font = `400 ${ts}px "Beau Rivage", cursive`;
        const titleW = Math.min(width * 0.88, ctx.measureText(rawMelina).width + baseUnit * 0.08);
        withEl('title', { cx, cy: anchorY + baseUnit * 0.015, w: titleW, h: ts * 1.15 }, () => {
          ctx.font = `400 ${ts}px "Beau Rivage", cursive`;
          ctx.fillStyle = makeHorizGrad(width * 0.14, width * 0.86, shiftHex(ink, -8), shiftHex(accent, 22), ink);
          ctx.textAlign = 'center';
          ctx.fillText(rawMelina, cx, anchorY + baseUnit * 0.015);
        });
        withEl('subtitle', { cx, cy: anchorY + baseUnit * 0.125, w: width * 0.56, h: baseUnit * 0.048 }, () => {
          ctx.fillStyle = rgba(ink, 0.85);
          ctx.font = `400 ${Math.round(baseUnit * 0.018)}px "Tenor Sans", sans-serif`;
          drawSpacedText(ctx, (config.subtitle || 'DOCE ESPERA E PRIMEIROS DIAS').toUpperCase(), cx, anchorY + baseUnit * 0.125, baseUnit * 0.008);
        });
      } else if (style === 'larissa_lotus') {
        const cx = width / 2;
        withEl('ornament', { cx, cy: anchorY - baseUnit * 0.125, w: baseUnit * 0.28, h: baseUnit * 0.13 }, () => {
          drawEditorialOrnamentOnCanvas(
            ctx,
            resolvedOrnament !== 'none' ? resolvedOrnament : 'lotus_blossom_color',
            cx,
            anchorY - baseUnit * 0.125,
            baseUnit * 0.28,
            accent
          );
        });
        withEl('subtitle', { cx, cy: anchorY - baseUnit * 0.055, w: width * 0.44, h: baseUnit * 0.05 }, () => {
          ctx.fillStyle = rgba(ink, 0.88);
          ctx.font = `italic 400 ${Math.round(baseUnit * 0.022)}px "Cormorant Garamond", serif`;
          ctx.textAlign = 'center';
          ctx.fillText((config.subtitle || 'ensaio newborn').toLowerCase(), cx, anchorY - baseUnit * 0.055);
        });
        const ts = Math.round(baseUnit * 0.088 * scaleMult);
        withEl('title', { cx, cy: anchorY + baseUnit * 0.02, w: width * 0.72, h: ts * 1.2 }, () => {
          ctx.font = `400 ${ts}px "Petit Formal Script", cursive`;
          ctx.fillStyle = ink;
          ctx.textAlign = 'center';
          ctx.fillText(toScriptTitleCase(config.title || 'Larissa'), cx, anchorY + baseUnit * 0.02);
        });
        if (config.dateText) {
          withEl('date', { cx, cy: anchorY + baseUnit * 0.11, w: width * 0.36, h: baseUnit * 0.048 }, () => {
            ctx.fillStyle = rgba(ink, 0.78);
            ctx.font = `400 ${Math.round(baseUnit * 0.016)}px "Tenor Sans", sans-serif`;
            drawSpacedText(ctx, config.dateText, cx, anchorY + baseUnit * 0.11, baseUnit * 0.008);
          });
        }
      }
    }, false);
  }

  // Optional custom uploaded wedding logo (PNG/WebP/SVG stored lightweight in Cloudflare R2)
  if (logoImg) {
    const logoW = Math.max(24, Math.min(width * 0.9, width * (config.logoScale ?? 0.34)));
    const natW = logoImg.naturalWidth || (logoImg as any).width || 300;
    const natH = logoImg.naturalHeight || (logoImg as any).height || 300;
    const logoRatio = natW / Math.max(1, natH);
    const drawW = logoW;
    const drawH = logoW / Math.max(0.15, logoRatio);
    const cx = ((config.logoX ?? 50) / 100) * width;
    const cy = ((config.logoY ?? 34) / 100) * height;
    const tint = config.logoTint || 'original';

    ctx.save();
    ctx.globalCompositeOperation = toCanvasBlendMode(config.logoBlendMode);
    if (tint === 'original') {
      ctx.drawImage(logoImg, cx - drawW / 2, cy - drawH / 2, drawW, drawH);
    } else {
      const off = document.createElement('canvas');
      off.width = Math.max(1, Math.round(drawW));
      off.height = Math.max(1, Math.round(drawH));
      const octx = off.getContext('2d');
      if (octx) {
        octx.drawImage(logoImg, 0, 0, off.width, off.height);
        octx.globalCompositeOperation = 'source-in';
        if (tint === 'light') {
          octx.fillStyle = '#FFFFFF';
        } else if (tint === 'dark') {
          octx.fillStyle = '#1F1E1C';
        } else {
          octx.fillStyle = createFoilGradient(octx, 0, 0, off.width, off.height, config.foilColor || '#B5944E');
        }
        octx.fillRect(0, 0, off.width, off.height);
        ctx.drawImage(off, cx - drawW / 2, cy - drawH / 2, drawW, drawH);
      }
    }
    ctx.restore();
  }

  opts?.onElementBounds?.(measuredBounds);
  return canvas;
}

export async function renderCoverBackToCanvas(
  canvas: HTMLCanvasElement,
  config: PhotobookCoverConfig,
  collection?: any,
  opts?: { width?: number; height?: number }
): Promise<HTMLCanvasElement> {
  const width = opts?.width || canvas.width || 900;
  const height = opts?.height || canvas.height || 900;
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const fontPair = COVER_FONT_PAIRINGS[config.fontPairing] || COVER_FONT_PAIRINGS.cormorant_montserrat;
  const baseUnit = Math.min(width, height);

  if (config.styleId === 'panoramic_wrap') {
    const mainImg = await loadCorsSafeImage(config.photoUrl, collection);
    if (mainImg) {
      drawImageFitted(ctx, mainImg, 0, 0, width * 2, height, {
        zoom: config.photoZoom,
        focusX: config.photoFocusX,
        focusY: config.photoFocusY,
      });
      ctx.fillStyle = `rgba(0,0,0,${Math.min(0.65, config.overlayOpacity + 0.16)})`;
      ctx.fillRect(0, 0, width, height);
    } else {
      drawMaterialTexture(ctx, config.material, width, height, config.coverColor);
    }
  } else {
    drawMaterialTexture(ctx, config.material, width, height, config.coverColor);
  }

  if (config.showBorderFrame) {
    const inset = baseUnit * 0.055;
    ctx.strokeStyle = rgba(config.foilColor, 0.35);
    ctx.lineWidth = Math.max(1, baseUnit * 0.002);
    ctx.strokeRect(inset, inset, width - inset * 2, height - inset * 2);
  }

  const foilFill = createFoilGradient(ctx, 0, 0, width, height, config.foilColor);
  ctx.textBaseline = 'middle';

  // Back monogram
  ctx.fillStyle = foilFill;
  ctx.font = `500 ${Math.round(baseUnit * 0.04)}px ${fontPair.display}`;
  drawSpacedText(ctx, (config.monogram || '').toUpperCase(), width / 2, height * 0.43, baseUnit * 0.01);

  if (config.backText) {
    ctx.fillStyle = rgba(config.textColor, 0.72);
    ctx.font = `italic 400 ${Math.round(baseUnit * 0.022)}px ${fontPair.display}`;
    const lines = wrapTextLines(ctx, config.backText, width * 0.62, 3);
    lines.forEach((line, idx) => {
      drawSpacedText(ctx, line, width / 2, height * 0.52 + idx * baseUnit * 0.036, 0.3);
    });
  }

  ctx.fillStyle = rgba(config.textColor, 0.48);
  ctx.font = `500 ${Math.round(baseUnit * 0.014)}px ${fontPair.body}`;
  drawSpacedText(ctx, 'FRAME+ FINE ART ALBUMS', width / 2, height * 0.9, baseUnit * 0.008);

  return canvas;
}

export async function renderCoverSpineToCanvas(
  canvas: HTMLCanvasElement,
  config: PhotobookCoverConfig,
  opts?: { width?: number; height?: number }
): Promise<HTMLCanvasElement> {
  const width = opts?.width || canvas.width || 160;
  const height = opts?.height || canvas.height || 900;
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  drawMaterialTexture(ctx, config.material, width, height, shiftHex(config.coverColor, -6));

  // Subtle spine hinge ribs
  const g = ctx.createLinearGradient(0, 0, width, 0);
  g.addColorStop(0, 'rgba(0,0,0,0.22)');
  g.addColorStop(0.18, 'rgba(255,255,255,0.06)');
  g.addColorStop(0.5, 'rgba(255,255,255,0.03)');
  g.addColorStop(0.82, 'rgba(255,255,255,0.06)');
  g.addColorStop(1, 'rgba(0,0,0,0.24)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, height);

  const fontPair = COVER_FONT_PAIRINGS[config.fontPairing] || COVER_FONT_PAIRINGS.cormorant_montserrat;
  const foilFill = createFoilGradient(ctx, 0, 0, width, height, config.foilColor);

  ctx.save();
  ctx.translate(width / 2, height / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = foilFill;
  ctx.textBaseline = 'middle';
  ctx.font = `500 ${Math.round(Math.min(width * 0.34, 34))}px ${fontPair.body}`;
  drawSpacedText(
    ctx,
    (config.spineText || config.title || '').toUpperCase(),
    0,
    0,
    Math.max(1, width * 0.025)
  );
  ctx.restore();

  return canvas;
}

export async function renderFullWrapCoverToCanvas(
  canvas: HTMLCanvasElement,
  config: PhotobookCoverConfig,
  collection?: any,
  opts?: { panelWidth?: number; panelHeight?: number; spineWidth?: number }
): Promise<HTMLCanvasElement> {
  const panelW = opts?.panelWidth || 720;
  const panelH = opts?.panelHeight || 720;
  const spineW = opts?.spineWidth || 96;
  const totalW = panelW * 2 + spineW;
  canvas.width = totalW;
  canvas.height = panelH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const backCanvas = document.createElement('canvas');
  const spineCanvas = document.createElement('canvas');
  const frontCanvas = document.createElement('canvas');

  await Promise.all([
    renderCoverBackToCanvas(backCanvas, config, collection, { width: panelW, height: panelH }),
    renderCoverSpineToCanvas(spineCanvas, config, { width: spineW, height: panelH }),
    renderCoverFrontToCanvas(frontCanvas, config, collection, { width: panelW, height: panelH }),
  ]);

  ctx.drawImage(backCanvas, 0, 0);
  ctx.drawImage(spineCanvas, panelW, 0);
  ctx.drawImage(frontCanvas, panelW + spineW, 0);

  return canvas;
}

export interface SpreadRenderParams {
  leftImages: string[];
  rightImages: string[];
  leftLayoutIdx?: number;
  rightLayoutIdx?: number;
  leftCustomCells?: LayoutCell[] | null;
  rightCustomCells?: LayoutCell[] | null;
  leftCaption?: PhotobookPageCaption;
  rightCaption?: PhotobookPageCaption;
  isPanoramic?: boolean;
  pageNumberStart: number; // 1-based for left page
  bgColor: string;
  borderType: BorderStyle;
  borderColor: string;
  gapSize: GapStyle;
  slotTransforms?: Record<string, PhotobookSlotTransform>;
  collection?: any;
  includePageNumbers?: boolean;
  includeCreaseShadow?: boolean;
  bleedRatio?: number; // e.g. 0.01 for ~3mm bleed on 30cm page
  includeCropMarks?: boolean;
  pageMarginPct?: number; // 0..22, default 11 (~22% total breathing space per designer.md)
  titleSpreadText?: {
    styleId?: CoverStyleId;
    title: string;
    subtitle?: string;
    dateText?: string;
    foilColor?: string;
    textColor?: string;
    ornamentId?: EditorialOrnamentId;
    fontPairing?: CoverFontPairingId;
    logoBlendMode?: CoverBlendMode;
    identityBlendMode?: CoverBlendMode;
    logoUrl?: string;
    logoTint?: 'original' | 'foil' | 'light' | 'dark';
    hideLogo?: boolean;
    logoScale?: number;
    logoDecoupled?: boolean;
    logoX?: number;
    logoY?: number;
  };
}

function drawTintedTitleLogo(
  ctx: CanvasRenderingContext2D,
  logoImg: HTMLImageElement,
  cx: number,
  cy: number,
  pageW: number,
  scaleFrac: number,
  rawTint: 'original' | 'foil' | 'light' | 'dark' | undefined,
  isDarkBg: boolean,
  foilColor: string,
  logoBlendMode?: CoverBlendMode
): number {
  const natW = logoImg.naturalWidth || (logoImg as any).width || 300;
  const natH = logoImg.naturalHeight || (logoImg as any).height || 300;
  const logoRatio = natW / Math.max(1, natH);
  const drawW = Math.max(24, Math.min(pageW * 0.92, pageW * scaleFrac));
  const drawH = drawW / Math.max(0.15, logoRatio);
  let effectiveTint = rawTint || 'original';
  // Ensure monochrome white/dark logos stay legible against opposite page paper
  if (effectiveTint === 'light' && !isDarkBg) effectiveTint = 'dark';
  if (effectiveTint === 'dark' && isDarkBg) effectiveTint = 'light';

  ctx.save();
  ctx.globalCompositeOperation = toCanvasBlendMode(logoBlendMode);
  if (effectiveTint === 'original') {
    ctx.drawImage(logoImg, cx - drawW / 2, cy - drawH / 2, drawW, drawH);
  } else {
    const off = document.createElement('canvas');
    off.width = Math.max(1, Math.round(drawW));
    off.height = Math.max(1, Math.round(drawH));
    const octx = off.getContext('2d');
    if (octx) {
      octx.drawImage(logoImg, 0, 0, off.width, off.height);
      octx.globalCompositeOperation = 'source-in';
      if (effectiveTint === 'light') {
        octx.fillStyle = '#FFFFFF';
      } else if (effectiveTint === 'dark') {
        octx.fillStyle = '#1F1E1C';
      } else {
        octx.fillStyle = createFoilGradient(octx, 0, 0, off.width, off.height, foilColor || '#B5944E');
      }
      octx.fillRect(0, 0, off.width, off.height);
      ctx.drawImage(off, cx - drawW / 2, cy - drawH / 2, drawW, drawH);
    }
  }
  ctx.restore();
  return drawH;
}

/**
 * Renders an exact photobook single page OR full spread onto a Canvas.
 * Used identically for Three.js 3D textures, 2D preview AND high-res 300 DPI PDF/ZIP export.
 */
export async function renderSinglePageToCanvas(
  canvas: HTMLCanvasElement,
  params: {
    images: string[];
    layoutIdx?: number;
    customCells?: LayoutCell[] | null;
    caption?: PhotobookPageCaption;
    pageIndex: number;
    pageNumber?: number;
    bgColor: string;
    borderType: BorderStyle;
    borderColor: string;
    gapSize: GapStyle;
    slotTransforms?: Record<string, PhotobookSlotTransform>;
    collection?: any;
    includePageNumbers?: boolean;
    includeCreaseShadow?: boolean;
    isLeftPage: boolean;
    pageMarginPct?: number;
    titleSpreadText?: {
      styleId?: CoverStyleId;
      title: string;
      subtitle?: string;
      dateText?: string;
      foilColor?: string;
      textColor?: string;
      ornamentId?: EditorialOrnamentId;
      fontPairing?: CoverFontPairingId;
      logoBlendMode?: CoverBlendMode;
      identityBlendMode?: CoverBlendMode;
      logoUrl?: string;
      logoTint?: 'original' | 'foil' | 'light' | 'dark';
      hideLogo?: boolean;
      logoScale?: number;
      logoDecoupled?: boolean;
      logoX?: number;
      logoY?: number;
    };
  },
  opts?: { width?: number; height?: number }
): Promise<HTMLCanvasElement> {
  const width = opts?.width || canvas.width || 1024;
  const height = opts?.height || canvas.height || 1024;
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.fillStyle = params.bgColor || '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  const scale = width / 600;
  const marginRatio = Math.max(0, Math.min(0.22, (params.pageMarginPct ?? 11) / 100));
  const pad = Math.round(Math.min(width, height) * marginRatio);
  const gap = Math.round(getGapWidthPx(params.gapSize) * scale);
  const borderW = Math.round(getBorderWidthPx(params.borderType) * scale);

  // Ritual title page (blank right page on opening spread)
  if (params.images.length === 0 && params.titleSpreadText) {
    const tCfg = params.titleSpreadText;
    const baseUnit = Math.min(width, height);
    const resolved = resolveTitleSpreadIdentity(tCfg, params.bgColor);
    const isDark = resolved.isDarkBg;
    const ink = resolved.inkColor;
    const accent = resolved.accentColor;
    const isScript = isScriptFontFamily(resolved.titleFont);
    const fontStyle = resolved.displayStyle === 'italic' ? 'italic ' : '';
    const cy = height * 0.52;

    const logoImg =
      tCfg.logoUrl && !tCfg.hideLogo
        ? await loadCorsSafeImage(tCfg.logoUrl, params.collection)
        : null;

    if (logoImg) {
      const scaleFrac = Math.max(0.12, Math.min(0.92, tCfg.logoScale ?? 0.42));
      if (tCfg.logoDecoupled) {
        const lcx = ((tCfg.logoX ?? 50) / 100) * width;
        const lcy = ((tCfg.logoY ?? 36) / 100) * height;
        drawTintedTitleLogo(ctx, logoImg, lcx, lcy, width, scaleFrac, tCfg.logoTint, isDark, accent, resolved.logoBlendMode);
      } else {
        const estH = (width * scaleFrac) / Math.max(0.25, (logoImg.naturalWidth || 300) / Math.max(1, logoImg.naturalHeight || 300));
        const logoCy = Math.max(height * 0.16, cy - estH * 0.5 - baseUnit * 0.075);
        drawTintedTitleLogo(ctx, logoImg, width / 2, logoCy, width, scaleFrac, tCfg.logoTint, isDark, accent, resolved.logoBlendMode);
      }
    }

    ctx.save();
    ctx.globalCompositeOperation = toCanvasBlendMode(resolved.identityBlendMode);
    if (!logoImg && !tCfg.hideLogo && resolved.ornamentId && resolved.ornamentId !== 'none') {
      drawEditorialOrnamentOnCanvas(ctx, resolved.ornamentId, width / 2, cy - baseUnit * 0.105, baseUnit * 0.22, accent);
    }

    ctx.textBaseline = 'middle';
    ctx.fillStyle = ink;
    let titleSize = Math.round(baseUnit * (isScript ? 0.095 : 0.064));
    ctx.font = `${fontStyle}400 ${titleSize}px ${resolved.titleFont}`;
    const rawTitle = formatCoverTitleForFont(String(tCfg.title || 'Nossa História'), resolved.titleFont);
    while (titleSize > 18 && ctx.measureText(rawTitle).width > width * 0.8) {
      titleSize -= 2;
      ctx.font = `${fontStyle}400 ${titleSize}px ${resolved.titleFont}`;
    }
    ctx.textAlign = 'center';
    ctx.fillText(rawTitle, width / 2, cy);

    if (tCfg.subtitle) {
      ctx.fillStyle = rgba(ink, 0.72);
      ctx.font = `500 ${Math.round(baseUnit * 0.015)}px ${resolved.bodyFont}`;
      drawSpacedText(
        ctx,
        tCfg.subtitle.toUpperCase(),
        width / 2,
        cy + baseUnit * (isScript ? 0.078 : 0.068),
        baseUnit * 0.01
      );
    }
    if (tCfg.dateText) {
      ctx.fillStyle = rgba(ink, 0.48);
      ctx.font = `400 ${Math.round(baseUnit * 0.013)}px ${resolved.bodyFont}`;
      drawSpacedText(
        ctx,
        tCfg.dateText.toUpperCase(),
        width / 2,
        cy + baseUnit * (isScript ? 0.116 : 0.105),
        baseUnit * 0.008
      );
    }
    ctx.restore();
    return canvas;
  }

  const contentX = pad;
  const contentY = pad;
  const contentW = width - pad * 2;
  const contentH = height - pad * 2;

  const cells = getLayoutCells(params.images.length, params.layoutIdx || 0, params.customCells);
  const loaded = await Promise.all(params.images.map((u) => loadCorsSafeImage(u, params.collection)));

  params.images.forEach((src, idx) => {
    const cell = cells[idx];
    if (!cell) return;
    const rawX = contentX + cell.x * contentW + gap / 2;
    const rawY = contentY + cell.y * contentH + gap / 2;
    const rawW = Math.max(4, cell.w * contentW - gap);
    const rawH = Math.max(4, cell.h * contentH - gap);

    const slotKey = `${params.pageIndex}:${idx}`;
    const transform = params.slotTransforms?.[slotKey] || params.slotTransforms?.[src];
    const { x, y, w, h } = getScaledSlotRect(rawX, rawY, rawW, rawH, transform?.frameScale ?? 1);
    const img = loaded[idx];

    if (img) {
      drawImageFitted(ctx, img, x, y, w, h, transform);
    } else {
      ctx.fillStyle = 'rgba(0,0,0,0.06)';
      ctx.fillRect(x, y, w, h);
    }

    if (borderW > 0) {
      ctx.strokeStyle = params.borderColor || '#000000';
      ctx.lineWidth = borderW;
      ctx.strokeRect(x + borderW / 2, y + borderW / 2, w - borderW, h - borderW);
    }
  });

  drawCaptionOnCanvas(ctx, params.caption, width, height, pad, params.bgColor);

  if (params.includePageNumbers && params.pageNumber) {
    ctx.save();
    const isDark = ['#111111', '#141416', '#18181b', '#27272a', '#000000'].includes(
      (params.bgColor || '').toLowerCase()
    );
    ctx.fillStyle = isDark ? 'rgba(255,255,255,0.42)' : 'rgba(90,90,90,0.45)';
    ctx.font = `600 ${Math.round(Math.min(width, height) * 0.017)}px "Montserrat", sans-serif`;
    ctx.textBaseline = 'bottom';
    ctx.textAlign = params.isLeftPage ? 'left' : 'right';
    ctx.fillText(
      String(params.pageNumber).padStart(2, '0'),
      params.isLeftPage ? pad : width - pad,
      height - Math.round(pad * 0.35)
    );
    ctx.restore();
  }

  if (params.includeCreaseShadow) {
    const shadowW = width * 0.08;
    const grad = params.isLeftPage
      ? ctx.createLinearGradient(width - shadowW, 0, width, 0)
      : ctx.createLinearGradient(0, 0, shadowW, 0);
    if (params.isLeftPage) {
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, 'rgba(0,0,0,0.16)');
      ctx.fillStyle = grad;
      ctx.fillRect(width - shadowW, 0, shadowW, height);
    } else {
      grad.addColorStop(0, 'rgba(0,0,0,0.16)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, shadowW, height);
    }
  }

  return canvas;
}

export async function renderSpreadToCanvas(
  canvas: HTMLCanvasElement,
  params: SpreadRenderParams,
  opts?: { width?: number; height?: number }
): Promise<HTMLCanvasElement> {
  const width = opts?.width || 2048;
  const height = opts?.height || 1024;
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.fillStyle = params.bgColor || '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  const bleedPx = params.bleedRatio ? Math.round(Math.min(width, height) * params.bleedRatio) : 0;
  const innerW = width - bleedPx * 2;
  const innerH = height - bleedPx * 2;

  ctx.save();
  ctx.translate(bleedPx, bleedPx);

  if (params.isPanoramic) {
    const allImgs = [...params.leftImages, ...params.rightImages];
    const scale = innerW / 1200;
    const marginRatio = Math.max(0, Math.min(0.22, (params.pageMarginPct ?? 11) / 100));
    const pad = Math.round(innerH * marginRatio);
    const gap = Math.round(getGapWidthPx(params.gapSize) * scale);
    const borderW = Math.round(getBorderWidthPx(params.borderType) * scale);

    const contentX = pad;
    const contentY = pad;
    const contentW = innerW - pad * 2;
    const contentH = innerH - pad * 2;
    const cells = getLayoutCells(allImgs.length, params.leftLayoutIdx || 0, params.leftCustomCells);
    const loaded = await Promise.all(allImgs.map((u) => loadCorsSafeImage(u, params.collection)));

    allImgs.forEach((src, idx) => {
      const cell = cells[idx];
      if (!cell) return;
      const rawX = contentX + cell.x * contentW + gap / 2;
      const rawY = contentY + cell.y * contentH + gap / 2;
      const rawW = Math.max(4, cell.w * contentW - gap);
      const rawH = Math.max(4, cell.h * contentH - gap);
      const srcPageIdx =
        idx < params.leftImages.length ? params.pageNumberStart - 1 : params.pageNumberStart;
      const srcImgIdx =
        idx < params.leftImages.length ? idx : idx - params.leftImages.length;
      const transform =
        params.slotTransforms?.[`${srcPageIdx}:${srcImgIdx}`] || params.slotTransforms?.[src];
      const { x, y, w, h } = getScaledSlotRect(rawX, rawY, rawW, rawH, transform?.frameScale ?? 1);
      const img = loaded[idx];
      if (img) {
        drawImageFitted(ctx, img, x, y, w, h, transform);
      } else {
        ctx.fillStyle = 'rgba(0,0,0,0.06)';
        ctx.fillRect(x, y, w, h);
      }
      if (borderW > 0) {
        ctx.strokeStyle = params.borderColor || '#000000';
        ctx.lineWidth = borderW;
        ctx.strokeRect(x + borderW / 2, y + borderW / 2, w - borderW, h - borderW);
      }
    });

    drawCaptionOnCanvas(ctx, params.leftCaption, innerW, innerH, pad, params.bgColor);
  } else {
    const halfW = innerW / 2;
    const scale = halfW / 600;
    const marginRatio = Math.max(0, Math.min(0.22, (params.pageMarginPct ?? 11) / 100));
    const pad = Math.round(Math.min(halfW, innerH) * marginRatio);
    const gap = Math.round(getGapWidthPx(params.gapSize) * scale);
    const borderW = Math.round(getBorderWidthPx(params.borderType) * scale);
    const isDark = ['#111111', '#141416', '#18181b', '#27272a', '#000000'].includes(
      (params.bgColor || '').toLowerCase()
    );

    const spreadTitleLogoImg =
      params.rightImages.length === 0 &&
      params.titleSpreadText?.logoUrl &&
      !params.titleSpreadText.hideLogo
        ? await loadCorsSafeImage(params.titleSpreadText.logoUrl, params.collection)
        : null;

    const drawPageMetaAndTitle = (
      side: 'left' | 'right',
      offsetX: number,
      images: string[],
      caption: PhotobookPageCaption | undefined,
      pageNumber: number
    ) => {
      // Opening ritual title page on blank right page
      if (side === 'right' && images.length === 0 && params.titleSpreadText) {
        const tCfg = params.titleSpreadText;
        const baseUnit = Math.min(halfW, innerH);
        const resolved = resolveTitleSpreadIdentity(tCfg, params.bgColor);
        const ink = resolved.inkColor;
        const accent = resolved.accentColor;
        const isScript = isScriptFontFamily(resolved.titleFont);
        const fontStyle = resolved.displayStyle === 'italic' ? 'italic ' : '';
        const cx = offsetX + halfW / 2;
        const cy = innerH * 0.52;

        if (spreadTitleLogoImg) {
          const scaleFrac = Math.max(0.12, Math.min(0.92, tCfg.logoScale ?? 0.42));
          if (tCfg.logoDecoupled) {
            const lcx = offsetX + ((tCfg.logoX ?? 50) / 100) * halfW;
            const lcy = ((tCfg.logoY ?? 36) / 100) * innerH;
            drawTintedTitleLogo(ctx, spreadTitleLogoImg, lcx, lcy, halfW, scaleFrac, tCfg.logoTint, resolved.isDarkBg, accent, resolved.logoBlendMode);
          } else {
            const estH =
              (halfW * scaleFrac) /
              Math.max(
                0.25,
                (spreadTitleLogoImg.naturalWidth || 300) / Math.max(1, spreadTitleLogoImg.naturalHeight || 300)
              );
            const logoCy = Math.max(innerH * 0.16, cy - estH * 0.5 - baseUnit * 0.075);
            drawTintedTitleLogo(ctx, spreadTitleLogoImg, cx, logoCy, halfW, scaleFrac, tCfg.logoTint, resolved.isDarkBg, accent, resolved.logoBlendMode);
          }
        }

        ctx.save();
        ctx.globalCompositeOperation = toCanvasBlendMode(resolved.identityBlendMode);
        if (!spreadTitleLogoImg && !tCfg.hideLogo && resolved.ornamentId && resolved.ornamentId !== 'none') {
          drawEditorialOrnamentOnCanvas(ctx, resolved.ornamentId, cx, cy - baseUnit * 0.105, baseUnit * 0.22, accent);
        }

        ctx.textBaseline = 'middle';
        ctx.fillStyle = ink;
        let titleSize = Math.round(baseUnit * (isScript ? 0.095 : 0.064));
        ctx.font = `${fontStyle}400 ${titleSize}px ${resolved.titleFont}`;
        const rawTitle = formatCoverTitleForFont(String(tCfg.title || 'Nossa História'), resolved.titleFont);
        while (titleSize > 18 && ctx.measureText(rawTitle).width > halfW * 0.8) {
          titleSize -= 2;
          ctx.font = `${fontStyle}400 ${titleSize}px ${resolved.titleFont}`;
        }
        ctx.textAlign = 'center';
        ctx.fillText(rawTitle, cx, cy);

        if (tCfg.subtitle) {
          ctx.fillStyle = rgba(ink, 0.72);
          ctx.font = `500 ${Math.round(baseUnit * 0.015)}px ${resolved.bodyFont}`;
          drawSpacedText(
            ctx,
            tCfg.subtitle.toUpperCase(),
            cx,
            cy + baseUnit * (isScript ? 0.078 : 0.068),
            baseUnit * 0.01
          );
        }
        if (tCfg.dateText) {
          ctx.fillStyle = rgba(ink, 0.48);
          ctx.font = `400 ${Math.round(baseUnit * 0.013)}px ${resolved.bodyFont}`;
          drawSpacedText(
            ctx,
            tCfg.dateText.toUpperCase(),
            cx,
            cy + baseUnit * (isScript ? 0.116 : 0.105),
            baseUnit * 0.008
          );
        }
        ctx.restore();
      }

      if (caption && (caption.text?.trim() || caption.subtitle?.trim())) {
        ctx.save();
        ctx.translate(offsetX, 0);
        drawCaptionOnCanvas(ctx, caption, halfW, innerH, pad, params.bgColor);
        ctx.restore();
      }

      if (params.includePageNumbers && pageNumber) {
        ctx.save();
        ctx.fillStyle = isDark ? 'rgba(255,255,255,0.42)' : 'rgba(90,90,90,0.45)';
        ctx.font = `600 ${Math.round(Math.min(halfW, innerH) * 0.017)}px "Montserrat", sans-serif`;
        ctx.textBaseline = 'bottom';
        ctx.textAlign = side === 'left' ? 'left' : 'right';
        ctx.fillText(
          String(pageNumber).padStart(2, '0'),
          side === 'left' ? offsetX + pad : offsetX + halfW - pad,
          innerH - Math.round(pad * 0.35)
        );
        ctx.restore();
      }
    };

    // Clip only to the outer spread bounds so images dragged across the center seam stay continuous
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, innerW, innerH);
    ctx.clip();

    const [loadedLeft, loadedRight] = await Promise.all([
      Promise.all(params.leftImages.map((u) => loadCorsSafeImage(u, params.collection))),
      Promise.all(params.rightImages.map((u) => loadCorsSafeImage(u, params.collection))),
    ]);

    const drawPageSlotsUnclipped = (
      offsetX: number,
      images: string[],
      loaded: (HTMLImageElement | null)[],
      layoutIdx: number,
      customCells: LayoutCell[] | undefined,
      pageIndex: number
    ) => {
      const contentX = offsetX + pad;
      const contentY = pad;
      const contentW = halfW - pad * 2;
      const contentH = innerH - pad * 2;
      const cells = getLayoutCells(images.length, layoutIdx || 0, customCells);

      images.forEach((src, idx) => {
        const cell = cells[idx];
        if (!cell) return;
        const rawX = contentX + cell.x * contentW + gap / 2;
        const rawY = contentY + cell.y * contentH + gap / 2;
        const rawW = Math.max(4, cell.w * contentW - gap);
        const rawH = Math.max(4, cell.h * contentH - gap);
        const slotKey = `${pageIndex}:${idx}`;
        const transform = params.slotTransforms?.[slotKey] || params.slotTransforms?.[src];
        const { x, y, w, h } = getScaledSlotRect(rawX, rawY, rawW, rawH, transform?.frameScale ?? 1);
        const img = loaded[idx];

        if (img) {
          drawImageFitted(ctx, img, x, y, w, h, transform);
        }
        if (borderW > 0) {
          ctx.strokeStyle = params.borderColor || '#000000';
          ctx.lineWidth = borderW;
          ctx.strokeRect(x + borderW / 2, y + borderW / 2, w - borderW, h - borderW);
        }
      });
    };

    drawPageSlotsUnclipped(
      0,
      params.leftImages,
      loadedLeft,
      params.leftLayoutIdx,
      params.leftCustomCells,
      params.pageNumberStart - 1
    );
    drawPageSlotsUnclipped(
      halfW,
      params.rightImages,
      loadedRight,
      params.rightLayoutIdx,
      params.rightCustomCells,
      params.pageNumberStart
    );

    ctx.restore();

    drawPageMetaAndTitle('left', 0, params.leftImages, params.leftCaption, params.pageNumberStart);
    drawPageMetaAndTitle('right', halfW, params.rightImages, params.rightCaption, params.pageNumberStart + 1);
  }

  if (params.includeCreaseShadow) {
    // Subtle hairline fold line only — no thick dark gutter shadow obscuring cross-page imagery
    const mid = innerW / 2;
    const sw = innerW * 0.012;
    const leftG = ctx.createLinearGradient(mid - sw, 0, mid, 0);
    leftG.addColorStop(0, 'rgba(0,0,0,0)');
    leftG.addColorStop(1, 'rgba(0,0,0,0.08)');
    ctx.fillStyle = leftG;
    ctx.fillRect(mid - sw, 0, sw, innerH);

    const rightG = ctx.createLinearGradient(mid, 0, mid + sw, 0);
    rightG.addColorStop(0, 'rgba(0,0,0,0.08)');
    rightG.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rightG;
    ctx.fillRect(mid, 0, sw, innerH);
  }

  ctx.restore();

  if (params.includeCropMarks && bleedPx > 0) {
    drawBleedCropMarks(ctx, width, height, bleedPx);
  }

  return canvas;
}
