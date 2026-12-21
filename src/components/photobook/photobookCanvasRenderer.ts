import {
  BorderStyle,
  COVER_FONT_PAIRINGS,
  COVER_STYLE_DEFS,
  GapStyle,
  LayoutCell,
  PhotobookCoverConfig,
  PhotobookPageCaption,
  PhotobookSlotTransform,
  getBorderWidthPx,
  getGapWidthPx,
  getLayoutCells,
} from './photobookTypes';
import {
  drawCircularTextOnCanvas,
  drawEditorialOrnamentOnCanvas,
  splitEditorialTitle,
  splitVerticalEditorial,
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
  opts?: { width?: number; height?: number }
): Promise<HTMLCanvasElement> {
  const width = opts?.width || canvas.width || 900;
  const height = opts?.height || canvas.height || 900;
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const fontPair = COVER_FONT_PAIRINGS[config.fontPairing] || COVER_FONT_PAIRINGS.cormorant_montserrat;
  const isScriptDisplay = /Great Vibes|Alex Brush|Allura|Pinyon Script|Parisienne|Dancing Script|Sacramento/i.test(
    fontPair.display
  );
  const displayWeight = isScriptDisplay ? '400' : '500';
  const displayStyle = fontPair.displayStyle || 'normal';
  const baseUnit = Math.min(width, height);
  const styleDef = COVER_STYLE_DEFS.find((s) => s.id === config.styleId);
  const resolvedOrnament = config.ornamentId ?? styleDef?.defaultOrnament ?? 'none';

  if (typeof document !== 'undefined' && document.fonts?.load) {
    await Promise.all([
      document.fonts.load(`400 48px ${fontPair.display}`).catch(() => {}),
      document.fonts.load(`400 20px ${fontPair.body}`).catch(() => {}),
    ]);
  }

  // Load main & secondary images safely
  const [mainImg, sec1, sec2] = await Promise.all([
    loadCorsSafeImage(config.photoUrl, collection),
    config.secondaryPhotos?.[0] ? loadCorsSafeImage(config.secondaryPhotos[0], collection) : Promise.resolve(null),
    config.secondaryPhotos?.[1] ? loadCorsSafeImage(config.secondaryPhotos[1], collection) : Promise.resolve(null),
  ]);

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

    // Small foil hairline divider under photo
    const divY = height * 0.745;
    ctx.strokeStyle = foilFill;
    ctx.lineWidth = Math.max(1.2, baseUnit * 0.0022);
    ctx.beginPath();
    ctx.moveTo(width * 0.42, divY);
    ctx.lineTo(width * 0.58, divY);
    ctx.stroke();

    // Subtitle
    ctx.fillStyle = rgba(config.textColor, 0.72);
    ctx.font = `500 ${Math.round(baseUnit * 0.019)}px ${fontPair.body}`;
    ctx.textBaseline = 'middle';
    drawSpacedText(ctx, (config.subtitle || '').toUpperCase(), width / 2, height * 0.785, baseUnit * 0.008);

    // Main title
    ctx.fillStyle = config.textColor;
    const titleSize = Math.round(baseUnit * (fontPair.display.includes('Great Vibes') ? 0.095 : 0.064));
    ctx.font = `${displayStyle} ${displayWeight} ${titleSize}px ${fontPair.display}`;
    const titleLines = wrapTextLines(ctx, config.title, width * 0.78, 2);
    const startY = titleLines.length > 1 ? height * 0.84 : height * 0.855;
    titleLines.forEach((line, idx) => {
      drawSpacedText(ctx, line, width / 2, startY + idx * titleSize * 1.05, titleSize * (fontPair.tracking || 0.04));
    });

    // Date footer
    ctx.fillStyle = foilFill;
    ctx.font = `500 ${Math.round(baseUnit * 0.018)}px ${fontPair.body}`;
    drawSpacedText(ctx, config.dateText || '', width / 2, height * 0.925, baseUnit * 0.007);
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

    ctx.textBaseline = 'middle';
    ctx.fillStyle = foilFill;
    ctx.font = `500 ${Math.round(baseUnit * 0.02)}px ${fontPair.body}`;
    drawSpacedText(ctx, (config.subtitle || '').toUpperCase(), width / 2, height * 0.74, baseUnit * 0.009);

    ctx.fillStyle = config.textColor;
    const titleSize = Math.round(baseUnit * (fontPair.display.includes('Great Vibes') ? 0.11 : 0.074));
    ctx.font = `${displayStyle} ${displayWeight} ${titleSize}px ${fontPair.display}`;
    const lines = wrapTextLines(ctx, config.title, width * 0.82, 2);
    const baseY = lines.length > 1 ? height * 0.805 : height * 0.825;
    lines.forEach((line, idx) => {
      drawSpacedText(ctx, line, width / 2, baseY + idx * titleSize * 1.04, titleSize * (fontPair.tracking || 0.03));
    });

    ctx.fillStyle = rgba(config.textColor, 0.82);
    ctx.font = `400 ${Math.round(baseUnit * 0.019)}px ${fontPair.body}`;
    drawSpacedText(ctx, config.dateText || '', width / 2, height * 0.915, baseUnit * 0.008);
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

    ctx.textBaseline = 'middle';
    ctx.fillStyle = config.textColor;
    const titleSize = Math.round(baseUnit * (fontPair.display.includes('Great Vibes') ? 0.088 : 0.052));
    ctx.font = `${displayStyle} ${displayWeight} ${titleSize}px ${fontPair.display}`;
    drawSpacedText(ctx, config.title, width / 2, height * 0.835, titleSize * 0.05);

    ctx.fillStyle = foilFill;
    ctx.font = `500 ${Math.round(baseUnit * 0.017)}px ${fontPair.body}`;
    drawSpacedText(
      ctx,
      `${(config.subtitle || '').toUpperCase()}${config.dateText ? `   ·   ${config.dateText}` : ''}`,
      width / 2,
      height * 0.895,
      baseUnit * 0.006
    );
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

    ctx.textBaseline = 'middle';
    ctx.fillStyle = foilFill;
    ctx.font = `600 ${Math.round(baseUnit * 0.024)}px ${fontPair.display}`;
    drawSpacedText(ctx, (config.monogram || '').toUpperCase(), width / 2, height * 0.785, baseUnit * 0.012);

    ctx.fillStyle = config.textColor;
    const titleSize = Math.round(baseUnit * (fontPair.display.includes('Great Vibes') ? 0.09 : 0.058));
    ctx.font = `${displayStyle} ${displayWeight} ${titleSize}px ${fontPair.display}`;
    drawSpacedText(ctx, config.title, width / 2, height * 0.85, titleSize * 0.04);

    ctx.fillStyle = rgba(config.textColor, 0.72);
    ctx.font = `400 ${Math.round(baseUnit * 0.017)}px ${fontPair.body}`;
    drawSpacedText(ctx, config.dateText || config.subtitle, width / 2, height * 0.912, baseUnit * 0.008);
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

    ctx.textBaseline = 'middle';
    const leftCenter = splitX / 2;
    ctx.fillStyle = foilFill;
    ctx.font = `600 ${Math.round(baseUnit * 0.042)}px ${fontPair.display}`;
    drawSpacedText(ctx, (config.monogram || '').toUpperCase(), leftCenter, height * 0.24, baseUnit * 0.01);

    ctx.strokeStyle = rgba(config.foilColor, 0.5);
    ctx.lineWidth = Math.max(1, baseUnit * 0.0018);
    ctx.beginPath();
    ctx.moveTo(leftCenter - width * 0.06, height * 0.32);
    ctx.lineTo(leftCenter + width * 0.06, height * 0.32);
    ctx.stroke();

    ctx.fillStyle = config.textColor;
    const titleSize = Math.round(baseUnit * (fontPair.display.includes('Great Vibes') ? 0.072 : 0.048));
    ctx.font = `${displayStyle} ${displayWeight} ${titleSize}px ${fontPair.display}`;
    const lines = wrapTextLines(ctx, config.title, splitX * 0.82, 3);
    lines.forEach((line, idx) => {
      drawSpacedText(
        ctx,
        line,
        leftCenter,
        height * 0.48 + (idx - (lines.length - 1) / 2) * titleSize * 1.18,
        titleSize * 0.04
      );
    });

    ctx.fillStyle = rgba(config.textColor, 0.72);
    ctx.font = `500 ${Math.round(baseUnit * 0.016)}px ${fontPair.body}`;
    drawSpacedText(ctx, (config.subtitle || '').toUpperCase(), leftCenter, height * 0.76, baseUnit * 0.006);

    ctx.fillStyle = foilFill;
    ctx.font = `500 ${Math.round(baseUnit * 0.016)}px ${fontPair.body}`;
    drawSpacedText(ctx, config.dateText || '', leftCenter, height * 0.81, baseUnit * 0.006);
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

    ctx.textBaseline = 'middle';
    ctx.fillStyle = config.textColor;
    const mastSize = Math.round(baseUnit * 0.095);
    ctx.font = `600 ${mastSize}px ${fontPair.display}`;
    const mastText = (config.title || 'EDITORIAL').toUpperCase();
    // Auto-scale so masthead never clips edges
    let actualMast = mastSize;
    while (actualMast > 22 && ctx.measureText(mastText).width > width * 0.86) {
      actualMast -= 2;
      ctx.font = `600 ${actualMast}px ${fontPair.display}`;
    }
    drawSpacedText(ctx, mastText, width / 2, height * 0.145, actualMast * 0.06);

    ctx.strokeStyle = rgba(config.foilColor, 0.7);
    ctx.lineWidth = Math.max(1, baseUnit * 0.002);
    ctx.beginPath();
    ctx.moveTo(width * 0.08, height * 0.21);
    ctx.lineTo(width * 0.92, height * 0.21);
    ctx.stroke();

    ctx.fillStyle = foilFill;
    ctx.font = `500 ${Math.round(baseUnit * 0.019)}px ${fontPair.body}`;
    drawSpacedText(ctx, (config.subtitle || 'EDIÇÃO DE COLECIONADOR').toUpperCase(), width / 2, height * 0.88, baseUnit * 0.008);

    ctx.fillStyle = rgba(config.textColor, 0.86);
    ctx.font = `400 ${Math.round(baseUnit * 0.018)}px ${fontPair.body}`;
    drawSpacedText(ctx, config.dateText || '', width / 2, height * 0.925, baseUnit * 0.008);
  } else if (style === 'linen_monogram') {
    drawOuterFrame(0.06, 0.55);
    drawOuterFrame(0.075, 0.25);

    // Centered circular monogram medallion
    const cx = width / 2;
    const cy = height * 0.34;
    const r = baseUnit * 0.13;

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

    ctx.textBaseline = 'middle';
    ctx.fillStyle = foilFill;
    ctx.font = `500 ${Math.round(baseUnit * 0.09)}px ${fontPair.display}`;
    drawSpacedText(ctx, (config.monogram || 'FL').toUpperCase(), cx, cy + baseUnit * 0.006, baseUnit * 0.006);

    // Small embossed cameo photo strip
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

    ctx.fillStyle = foilFill;
    const titleSize = Math.round(baseUnit * 0.052);
    ctx.font = `${displayStyle} ${displayWeight} ${titleSize}px ${fontPair.display}`;
    drawSpacedText(ctx, (config.title || '').toUpperCase(), cx, height * 0.79, titleSize * 0.08);

    ctx.fillStyle = rgba(config.textColor, 0.72);
    ctx.font = `400 ${Math.round(baseUnit * 0.018)}px ${fontPair.body}`;
    drawSpacedText(ctx, config.dateText || config.subtitle, cx, height * 0.855, baseUnit * 0.009);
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

    ctx.textBaseline = 'middle';
    ctx.fillStyle = config.textColor;
    const titleSize = Math.round(baseUnit * 0.062);
    ctx.font = `${displayStyle} ${displayWeight} ${titleSize}px ${fontPair.display}`;
    drawSpacedText(ctx, config.title, width / 2, height * 0.79, titleSize * 0.045);

    ctx.fillStyle = foilFill;
    ctx.font = `500 ${Math.round(baseUnit * 0.018)}px ${fontPair.body}`;
    drawSpacedText(
      ctx,
      `${(config.subtitle || '').toUpperCase()}${config.dateText ? `  ·  ${config.dateText}` : ''}`,
      width / 2,
      height * 0.87,
      baseUnit * 0.007
    );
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

    // Subtle soft radial mid-band scrim so handwritten calligraphy pops cleanly
    const midScrim = ctx.createLinearGradient(0, height * 0.25, 0, height * 0.78);
    midScrim.addColorStop(0, 'rgba(0,0,0,0)');
    midScrim.addColorStop(0.5, `rgba(0,0,0,${Math.min(0.6, Math.max(0.14, config.overlayOpacity + 0.08))})`);
    midScrim.addColorStop(1, 'rgba(0,0,0,0.06)');
    ctx.fillStyle = midScrim;
    ctx.fillRect(0, 0, width, height);

    ctx.textBaseline = 'middle';
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.34)';
    ctx.shadowBlur = baseUnit * 0.025;
    ctx.shadowOffsetY = baseUnit * 0.004;
    ctx.fillStyle = config.textColor || '#FFFFFF';
    const rawScriptTitle = String(config.title || 'Assinatura');
    let scriptSize = Math.round(baseUnit * (isScriptDisplay ? 0.145 : 0.095));
    ctx.font = `${displayStyle} 400 ${scriptSize}px ${fontPair.display}`;
    while (scriptSize > 26 && ctx.measureText(rawScriptTitle).width > width * 0.88) {
      scriptSize -= 2;
      ctx.font = `${displayStyle} 400 ${scriptSize}px ${fontPair.display}`;
    }
    ctx.textAlign = 'center';
    ctx.fillText(rawScriptTitle, width / 2, height * 0.49);
    ctx.restore();

    const subText = (config.subtitle || 'FOTOGRAFIA ARTÍSTICA').toUpperCase();
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = baseUnit * 0.015;
    ctx.fillStyle = rgba(config.textColor || '#FFFFFF', 0.92);
    ctx.font = `400 ${Math.round(baseUnit * 0.02)}px ${fontPair.body}`;
    drawSpacedText(ctx, subText, width / 2, height * 0.59, baseUnit * 0.012);

    if (config.dateText) {
      ctx.fillStyle = rgba(config.textColor || '#FFFFFF', 0.72);
      ctx.font = `400 ${Math.round(baseUnit * 0.014)}px ${fontPair.body}`;
      drawSpacedText(ctx, String(config.dateText).toUpperCase(), width / 2, height * 0.93, baseUnit * 0.008);
    }
    ctx.restore();
  } else if (style === 'revista_empilhada') {
    // High-contrast stacked magazine masthead (FRIDA / DAVID)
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
    ctx.textBaseline = 'middle';
    ctx.fillStyle = rgba(config.textColor || '#FFFFFF', 0.92);
    ctx.font = `500 ${Math.round(baseUnit * 0.02)}px ${fontPair.body}`;
    drawSpacedText(ctx, (config.subtitle || 'THE WEDDING').toUpperCase(), width / 2, height * 0.075, baseUnit * 0.014);

    const longest = (partB && partB.length > partA.length ? partB : partA).toUpperCase();
    let mastSize = Math.round(baseUnit * 0.22);
    ctx.font = `400 ${mastSize}px ${fontPair.display}`;
    while (mastSize > 28 && ctx.measureText(longest).width > width * 0.88) {
      mastSize -= 3;
      ctx.font = `400 ${mastSize}px ${fontPair.display}`;
    }

    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.32)';
    ctx.shadowBlur = baseUnit * 0.03;
    ctx.fillStyle = config.textColor || '#FFFFFF';
    if (partB) {
      ctx.textAlign = 'center';
      ctx.fillText(partA.toUpperCase(), width / 2, height * 0.195);
      ctx.fillText(partB.toUpperCase(), width / 2, height * 0.195 + mastSize * 0.92);
    } else {
      ctx.textAlign = 'center';
      ctx.fillText(partA.toUpperCase(), width / 2, height * 0.24);
    }
    ctx.restore();

    if (config.dateText) {
      ctx.fillStyle = rgba(config.textColor || '#FFFFFF', 0.9);
      ctx.font = `400 ${Math.round(baseUnit * 0.018)}px ${fontPair.body}`;
      drawSpacedText(ctx, config.dateText.toUpperCase(), width / 2, height * 0.92, baseUnit * 0.008);
    }
  } else if (style === 'vertical_monolith') {
    // Stacked centered vertical display (GABI / TEO, DOMENICO)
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
    const lineH = baseUnit * 0.13;
    let fontSize = Math.round(baseUnit * (lines.length > 2 ? 0.105 : 0.145));
    ctx.font = `400 ${fontSize}px ${fontPair.display}`;
    const longest = lines.reduce((a, b) => (b.length > a.length ? b : a), '');
    while (fontSize > 26 && ctx.measureText(longest).width > width * 0.72) {
      fontSize -= 2;
      ctx.font = `400 ${fontSize}px ${fontPair.display}`;
    }
    ctx.textBaseline = 'middle';
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.4)';
    ctx.shadowBlur = baseUnit * 0.025;
    ctx.fillStyle = config.textColor || '#FFFFFF';
    const startY = height * 0.48 - ((lines.length - 1) * lineH) / 2;
    lines.forEach((ln, i) => {
      drawSpacedText(ctx, ln, width / 2, startY + i * lineH, fontSize * 0.08);
    });
    ctx.restore();

    ctx.fillStyle = rgba(config.textColor || '#FFFFFF', 0.92);
    ctx.font = `italic 400 ${Math.round(baseUnit * 0.028)}px ${fontPair.display}`;
    ctx.textAlign = 'center';
    ctx.fillText(config.subtitle || 'pré-wedding', width / 2, height * 0.73);

    if (config.dateText) {
      ctx.font = `400 ${Math.round(baseUnit * 0.017)}px ${fontPair.body}`;
      drawSpacedText(ctx, config.dateText.toUpperCase(), width / 2, height * 0.9, baseUnit * 0.01);
    }
  } else if (style === 'hollow_outline') {
    // Hollow stroke editorial display (CHILE)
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

    const upperTitle = (config.title || 'DESTINO').toUpperCase();
    let outlineSize = Math.round(baseUnit * 0.19);
    ctx.font = `500 ${outlineSize}px ${fontPair.display}`;
    while (outlineSize > 30 && ctx.measureText(upperTitle).width > width * 0.88) {
      outlineSize -= 3;
      ctx.font = `500 ${outlineSize}px ${fontPair.display}`;
    }

    ctx.textBaseline = 'middle';
    ctx.fillStyle = rgba(config.textColor || '#FFFFFF', 0.9);
    ctx.font = `500 ${Math.round(baseUnit * 0.02)}px ${fontPair.body}`;
    drawSpacedText(ctx, (config.subtitle || 'DESTINATION').toUpperCase(), width / 2, height * 0.36, baseUnit * 0.016);

    ctx.save();
    ctx.font = `500 ${outlineSize}px ${fontPair.display}`;
    ctx.textAlign = 'center';
    ctx.strokeStyle = config.textColor || '#FFFFFF';
    ctx.lineWidth = Math.max(1.5, baseUnit * 0.0032);
    ctx.strokeText(upperTitle, width / 2, height * 0.5);
    ctx.restore();

    if (config.dateText) {
      ctx.fillStyle = rgba(config.textColor || '#FFFFFF', 0.88);
      ctx.font = `400 ${Math.round(baseUnit * 0.018)}px ${fontPair.body}`;
      drawSpacedText(ctx, config.dateText.toUpperCase(), width / 2, height * 0.65, baseUnit * 0.012);
    }
  } else if (style === 'vinhedo_botanico') {
    // Warm cream top wash with vineyard/mountain sketch & classic serif (Gabriela & Cesar)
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

    ctx.textBaseline = 'middle';
    ctx.fillStyle = foilFill;
    ctx.font = `500 ${Math.round(baseUnit * 0.018)}px ${fontPair.body}`;
    drawSpacedText(ctx, (config.dateText || '2026').toUpperCase(), width / 2, height * 0.1, baseUnit * 0.009);

    drawEditorialOrnamentOnCanvas(
      ctx,
      resolvedOrnament === 'none' ? 'vineyard_sketch' : resolvedOrnament,
      width / 2,
      height * 0.2,
      baseUnit * 0.34,
      config.foilColor || '#7C6D58'
    );

    ctx.fillStyle = config.textColor || '#3A322A';
    let titleSize = Math.round(baseUnit * 0.056);
    ctx.font = `400 ${titleSize}px ${fontPair.display}`;
    const upper = (config.title || 'Nossa História').toUpperCase();
    while (titleSize > 18 && ctx.measureText(upper).width > width * 0.84) {
      titleSize -= 2;
      ctx.font = `400 ${titleSize}px ${fontPair.display}`;
    }
    drawSpacedText(ctx, upper, width / 2, height * 0.3, titleSize * 0.1);

    ctx.fillStyle = rgba(config.textColor || '#3A322A', 0.72);
    ctx.font = `italic 400 ${Math.round(baseUnit * 0.022)}px ${fontPair.display}`;
    ctx.textAlign = 'center';
    ctx.fillText(config.subtitle || 'spa do vinho · edição editorial', width / 2, height * 0.36);
  } else if (
    style === 'caligrafia_ramo' ||
    style === 'script_coracao' ||
    style === 'coroa_floral' ||
    style === 'passaro_poetico' ||
    style === 'familia_nuvem' ||
    style === 'familia_coroa'
  ) {
    // Expressive calligraphy + delicate monoline vector ornament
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

    const anchorY = isLightMat ? height * 0.26 : height * 0.5;
    const ornY = anchorY - baseUnit * 0.11;
    const ornColor = isLightMat ? config.foilColor || '#8E6E4E' : config.textColor || '#FFFFFF';

    drawEditorialOrnamentOnCanvas(
      ctx,
      resolvedOrnament !== 'none' ? resolvedOrnament : 'botanical_sprig',
      width / 2,
      ornY,
      baseUnit * (style === 'script_coracao' ? 0.32 : 0.26),
      ornColor
    );

    ctx.textBaseline = 'middle';
    ctx.save();
    if (!isLightMat) {
      ctx.shadowColor = 'rgba(0,0,0,0.38)';
      ctx.shadowBlur = baseUnit * 0.024;
    }
    ctx.fillStyle = config.textColor || (isLightMat ? '#4A3628' : '#FFFFFF');
    let titleSize = Math.round(baseUnit * (isScriptDisplay ? 0.135 : 0.085));
    ctx.font = `400 ${titleSize}px ${fontPair.display}`;
    const raw = String(config.title || 'Nossa História');
    while (titleSize > 26 && ctx.measureText(raw).width > width * 0.86) {
      titleSize -= 2;
      ctx.font = `400 ${titleSize}px ${fontPair.display}`;
    }
    ctx.textAlign = 'center';
    ctx.fillText(raw, width / 2, anchorY);
    ctx.restore();

    ctx.fillStyle = rgba(config.textColor || (isLightMat ? '#4A3628' : '#FFFFFF'), 0.86);
    ctx.font = `500 ${Math.round(baseUnit * 0.017)}px ${fontPair.body}`;
    drawSpacedText(
      ctx,
      `${(config.subtitle || 'EDIÇÃO ESPECIAL').toUpperCase()}${config.dateText ? `  ·  ${config.dateText}` : ''}`,
      width / 2,
      anchorY + baseUnit * 0.085,
      baseUnit * 0.008
    );
  } else if (style === 'etiqueta_editorial') {
    // Minimal dark label strip "THE WEDDING" + italic serif names (Giorgia & Marcello)
    if (mainImg) {
      drawImageFitted(ctx, mainImg, 0, 0, width, height, {
        zoom: config.photoZoom,
        focusX: config.photoFocusX,
        focusY: config.photoFocusY,
      });
    } else {
      drawPhotoPlaceholder(0, 0, width, height);
    }
    const scrim = ctx.createLinearGradient(0, height * 0.45, 0, height);
    scrim.addColorStop(0, 'rgba(0,0,0,0)');
    scrim.addColorStop(1, `rgba(0,0,0,${Math.min(0.75, config.overlayOpacity + 0.34)})`);
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, width, height);

    ctx.textBaseline = 'middle';
    const kicker = (config.subtitle || 'THE WEDDING').toUpperCase();
    ctx.font = `500 ${Math.round(baseUnit * 0.018)}px ${fontPair.body}`;
    const kw = ctx.measureText(kicker).width + kicker.length * baseUnit * 0.008 + baseUnit * 0.07;
    const kh = baseUnit * 0.046;
    const ky = height * 0.72;
    ctx.fillStyle = 'rgba(18,18,18,0.82)';
    ctx.fillRect(width / 2 - kw / 2, ky - kh / 2, kw, kh);
    ctx.fillStyle = '#FFFFFF';
    drawSpacedText(ctx, kicker, width / 2, ky, baseUnit * 0.008);

    ctx.fillStyle = config.textColor || '#FFFFFF';
    let titleSize = Math.round(baseUnit * 0.072);
    ctx.font = `italic 400 ${titleSize}px ${fontPair.display}`;
    const raw = String(config.title || 'Nossa História');
    while (titleSize > 22 && ctx.measureText(raw).width > width * 0.86) {
      titleSize -= 2;
      ctx.font = `italic 400 ${titleSize}px ${fontPair.display}`;
    }
    ctx.textAlign = 'center';
    ctx.fillText(raw, width / 2, height * 0.82);

    if (config.dateText) {
      ctx.fillStyle = rgba(config.textColor || '#FFFFFF', 0.8);
      ctx.font = `400 ${Math.round(baseUnit * 0.016)}px ${fontPair.body}`;
      drawSpacedText(ctx, config.dateText.toUpperCase(), width / 2, height * 0.9, baseUnit * 0.009);
    }
  } else if (style === 'selo_circular') {
    // Circular text-on-path seal around couple names (Grazielli & Gabriel / Laís & Daniel)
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

    ctx.save();
    ctx.strokeStyle = rgba(config.foilColor || '#FFFFFF', 0.72);
    ctx.lineWidth = Math.max(1.2, baseUnit * 0.0022);
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.82, 0, Math.PI * 2);
    ctx.stroke();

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
    if (config.dateText) {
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
    }
    ctx.restore();

    const [p1, p2] = splitEditorialTitle(config.title);
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillStyle = config.textColor || '#FFFFFF';
    const ts = Math.round(baseUnit * 0.066);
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
  } else if (style === 'brasao_diamante' || style === 'aneis_monograma' || style === 'lotus_minimal') {
    // Refined monogram crest & geometric emblem covers (Julia, Amanda & Fernando, Cecília)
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

    drawEditorialOrnamentOnCanvas(
      ctx,
      resolvedOrnament !== 'none' ? resolvedOrnament : ornId,
      width / 2,
      cy,
      baseUnit * (style === 'brasao_diamante' ? 0.36 : 0.3),
      config.foilColor
    );

    if (style !== 'lotus_minimal') {
      ctx.textBaseline = 'middle';
      ctx.fillStyle = foilFill;
      ctx.font = `500 ${Math.round(baseUnit * 0.056)}px ${fontPair.display}`;
      drawSpacedText(ctx, (config.monogram || 'FL').toUpperCase(), width / 2, cy, baseUnit * 0.01);
    }

    ctx.textBaseline = 'middle';
    ctx.fillStyle = config.textColor;
    let titleSize = Math.round(baseUnit * 0.048);
    ctx.font = `400 ${titleSize}px ${fontPair.display}`;
    const upper = (config.title || 'Nossa História').toUpperCase();
    while (titleSize > 18 && ctx.measureText(upper).width > width * 0.84) {
      titleSize -= 2;
      ctx.font = `400 ${titleSize}px ${fontPair.display}`;
    }
    drawSpacedText(ctx, upper, width / 2, isMat ? height * 0.36 : height * 0.68, titleSize * 0.14);

    ctx.fillStyle = rgba(config.textColor, 0.78);
    ctx.font = `500 ${Math.round(baseUnit * 0.017)}px ${fontPair.body}`;
    drawSpacedText(
      ctx,
      [config.subtitle?.toUpperCase(), config.dateText?.toUpperCase()].filter(Boolean).join('   ·   '),
      width / 2,
      isMat ? height * 0.42 : height * 0.75,
      baseUnit * 0.008
    );
  } else if (style === 'selo_litoral' || style === 'carimbo_destino') {
    // Destination / Coastal / Travel bold condensed stamps (Mel & Bruno, Itália & Grécia)
    if (mainImg) {
      drawImageFitted(ctx, mainImg, 0, 0, width, height, {
        zoom: config.photoZoom,
        focusX: config.photoFocusX,
        focusY: config.photoFocusY,
      });
    } else {
      drawPhotoPlaceholder(0, 0, width, height);
    }
    ctx.fillStyle = `rgba(0,0,0,${Math.min(0.65, config.overlayOpacity + 0.08)})`;
    ctx.fillRect(0, 0, width, height);

    drawEditorialOrnamentOnCanvas(
      ctx,
      style === 'selo_litoral' ? 'wave_rings' : 'hairline_arrow',
      width / 2,
      height * (style === 'selo_litoral' ? 0.36 : 0.61),
      baseUnit * 0.28,
      config.foilColor || '#FFFFFF'
    );

    ctx.textBaseline = 'middle';
    ctx.fillStyle = config.textColor || '#FFFFFF';
    let ts = Math.round(baseUnit * 0.095);
    ctx.font = `500 ${ts}px ${fontPair.display}`;
    const upper = (config.title || 'DESTINO').toUpperCase();
    while (ts > 24 && ctx.measureText(upper).width > width * 0.86) {
      ts -= 2;
      ctx.font = `500 ${ts}px ${fontPair.display}`;
    }
    drawSpacedText(ctx, upper, width / 2, height * 0.52, ts * 0.12);

    ctx.fillStyle = rgba(config.textColor || '#FFFFFF', 0.88);
    ctx.font = `500 ${Math.round(baseUnit * 0.018)}px ${fontPair.body}`;
    drawSpacedText(
      ctx,
      [config.subtitle?.toUpperCase(), config.dateText?.toUpperCase()].filter(Boolean).join('  ·  '),
      width / 2,
      height * (style === 'selo_litoral' ? 0.62 : 0.42),
      baseUnit * 0.009
    );
  } else if (style === 'aquarela_serif') {
    // Soft translucent watercolor wash strip over photo (Fernanda & Pedro)
    if (mainImg) {
      drawImageFitted(ctx, mainImg, 0, 0, width, height, {
        zoom: config.photoZoom,
        focusX: config.photoFocusX,
        focusY: config.photoFocusY,
      });
    } else {
      drawPhotoPlaceholder(0, 0, width, height);
    }
    const bandY = height * 0.33;
    const bandH = height * 0.34;
    const washGrad = ctx.createLinearGradient(0, bandY, 0, bandY + bandH);
    washGrad.addColorStop(0, rgba(config.coverColor || '#F7F3EE', 0));
    washGrad.addColorStop(0.22, rgba(config.coverColor || '#F7F3EE', 0.88));
    washGrad.addColorStop(0.78, rgba(config.coverColor || '#F7F3EE', 0.88));
    washGrad.addColorStop(1, rgba(config.coverColor || '#F7F3EE', 0));
    ctx.fillStyle = washGrad;
    ctx.fillRect(0, bandY, width, bandH);

    drawEditorialOrnamentOnCanvas(
      ctx,
      resolvedOrnament !== 'none' ? resolvedOrnament : 'botanical_sprig',
      width / 2,
      height * 0.41,
      baseUnit * 0.24,
      config.foilColor || '#6D655E'
    );

    ctx.textBaseline = 'middle';
    ctx.fillStyle = config.textColor || '#2B2520';
    let ts = Math.round(baseUnit * 0.068);
    ctx.font = `400 ${ts}px ${fontPair.display}`;
    const raw = String(config.title || 'Nossa História');
    while (ts > 20 && ctx.measureText(raw).width > width * 0.82) {
      ts -= 2;
      ctx.font = `400 ${ts}px ${fontPair.display}`;
    }
    drawSpacedText(ctx, raw, width / 2, height * 0.5, ts * 0.06);

    ctx.fillStyle = rgba(config.textColor || '#2B2520', 0.72);
    ctx.font = `500 ${Math.round(baseUnit * 0.016)}px ${fontPair.body}`;
    drawSpacedText(
      ctx,
      [config.subtitle?.toUpperCase(), config.dateText?.toUpperCase()].filter(Boolean).join('  ·  '),
      width / 2,
      height * 0.57,
      baseUnit * 0.009
    );
  }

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
  const pad = Math.round(Math.min(width, height) * 0.055);
  const gap = Math.round(getGapWidthPx(params.gapSize) * scale);
  const borderW = Math.round(getBorderWidthPx(params.borderType) * scale);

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
    const pad = Math.round(innerH * 0.048);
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
    const halfW = Math.floor(innerW / 2);
    const leftCanvas = document.createElement('canvas');
    const rightCanvas = document.createElement('canvas');
    await Promise.all([
      renderSinglePageToCanvas(
        leftCanvas,
        {
          images: params.leftImages,
          layoutIdx: params.leftLayoutIdx,
          customCells: params.leftCustomCells,
          caption: params.leftCaption,
          pageIndex: params.pageNumberStart - 1,
          pageNumber: params.pageNumberStart,
          bgColor: params.bgColor,
          borderType: params.borderType,
          borderColor: params.borderColor,
          gapSize: params.gapSize,
          slotTransforms: params.slotTransforms,
          collection: params.collection,
          includePageNumbers: params.includePageNumbers,
          includeCreaseShadow: false,
          isLeftPage: true,
        },
        { width: halfW, height: innerH }
      ),
      renderSinglePageToCanvas(
        rightCanvas,
        {
          images: params.rightImages,
          layoutIdx: params.rightLayoutIdx,
          customCells: params.rightCustomCells,
          caption: params.rightCaption,
          pageIndex: params.pageNumberStart,
          pageNumber: params.pageNumberStart + 1,
          bgColor: params.bgColor,
          borderType: params.borderType,
          borderColor: params.borderColor,
          gapSize: params.gapSize,
          slotTransforms: params.slotTransforms,
          collection: params.collection,
          includePageNumbers: params.includePageNumbers,
          includeCreaseShadow: false,
          isLeftPage: false,
        },
        { width: innerW - halfW, height: innerH }
      ),
    ]);
    ctx.drawImage(leftCanvas, 0, 0);
    ctx.drawImage(rightCanvas, halfW, 0);
  }

  if (params.includeCreaseShadow) {
    const mid = innerW / 2;
    const sw = innerW * 0.032;
    const leftG = ctx.createLinearGradient(mid - sw, 0, mid, 0);
    leftG.addColorStop(0, 'rgba(0,0,0,0)');
    leftG.addColorStop(1, 'rgba(0,0,0,0.18)');
    ctx.fillStyle = leftG;
    ctx.fillRect(mid - sw, 0, sw, innerH);

    const rightG = ctx.createLinearGradient(mid, 0, mid + sw, 0);
    rightG.addColorStop(0, 'rgba(0,0,0,0.18)');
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
