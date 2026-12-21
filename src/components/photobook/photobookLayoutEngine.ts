/**
 * Frame+ Photobook Smart Layout & Preflight Engine
 *
 * Synthesizes architectural patterns from:
 * - EddyXorb/fotobuch: Dynamic Programming spread partitioning & aspect-ratio-preserving layouts
 * - vincedarley/cewe-layout: Importance weight / star-rating driven area allocation
 * - imgly/starterkit-photobook-editor-react-web: Minimum-crop auto-fill & DPI/bleed/crease preflight
 * - tillheidrich/billerbook: Fast ratio-safe fitting decisions
 */

import {
  BorderStyle,
  DesignStyleId,
  GapStyle,
  LayoutCell,
  PhotoWeight,
  PhotobookPreflightIssue,
  PhotobookSlotTransform,
  getPageDimensionsCm,
} from './photobookTypes';
import { EventNarrativeType } from '../../data/editorialCoverPresets';

export interface PhotoMeta {
  url: string;
  width: number;
  height: number;
  aspectRatio: number; // width / height
  weight: PhotoWeight;
  orientation: 'landscape' | 'portrait' | 'square';
}

export interface DesignStylePreset {
  id: DesignStyleId;
  name: string;
  subtitle: string;
  bgColor: string;
  borderType: BorderStyle;
  borderColor: string;
  gapSize: GapStyle;
  showPageNumbers: boolean;
  captionColor: string;
  captionFont: 'serif' | 'sans';
  pageMarginPct: number;
}

export const DESIGN_STYLE_PRESETS: DesignStylePreset[] = [
  {
    id: 'celso_clean',
    name: 'Editorial Autoral (Padrão)',
    subtitle: 'Branco puro, 24% de respiro e filete fino',
    bgColor: '#FFFFFF',
    borderType: 'Nenhuma',
    borderColor: '#E5DFD6',
    gapSize: 'Fina',
    showPageNumbers: false,
    captionColor: '#2B2C2E',
    captionFont: 'serif',
    pageMarginPct: 12,
  },
  {
    id: 'minimal',
    name: 'Minimalista',
    subtitle: 'Branco puro e respiro equilibrado',
    bgColor: '#FFFFFF',
    borderType: 'Nenhuma',
    borderColor: '#111111',
    gapSize: 'Média',
    showPageNumbers: true,
    captionColor: '#52525B',
    captionFont: 'sans',
    pageMarginPct: 6,
  },
  {
    id: 'editorial',
    name: 'Fine Art Editorial',
    subtitle: 'Papel algodão quente e respiro amplo',
    bgColor: '#FAF8F5',
    borderType: 'Nenhuma',
    borderColor: '#D6CFC4',
    gapSize: 'Fina',
    showPageNumbers: false,
    captionColor: '#44403C',
    captionFont: 'serif',
    pageMarginPct: 10,
  },
  {
    id: 'gallery',
    name: 'Galeria Sem Margem',
    subtitle: 'Foco total nas imagens coladas',
    bgColor: '#FFFFFF',
    borderType: 'Nenhuma',
    borderColor: '#FFFFFF',
    gapSize: 'Sem espaço',
    showPageNumbers: false,
    captionColor: '#27272A',
    captionFont: 'sans',
    pageMarginPct: 0,
  },
  {
    id: 'magazine',
    name: 'Revista Clássica',
    subtitle: 'Creme suave e espaçamento fino',
    bgColor: '#EDE6DB',
    borderType: 'Fina',
    borderColor: '#FFFFFF',
    gapSize: 'Fina',
    showPageNumbers: true,
    captionColor: '#292524',
    captionFont: 'serif',
    pageMarginPct: 6,
  },
  {
    id: 'noir',
    name: 'Noir Cinema',
    subtitle: 'Fundo escuro dramático de alto contraste',
    bgColor: '#141416',
    borderType: 'Nenhuma',
    borderColor: '#27272A',
    gapSize: 'Fina',
    showPageNumbers: true,
    captionColor: '#D4D4D8',
    captionFont: 'serif',
    pageMarginPct: 7,
  },
];

/**
 * Computes crop distortion penalty >= 0.
 * 0 = exact aspect match (zero crop). Higher = more image cropped when fit='cover'.
 */
export function computeAspectPenalty(photoAspect: number, slotAspect: number): number {
  const pa = Math.max(0.15, Math.min(6, photoAspect || 1.5));
  const sa = Math.max(0.15, Math.min(6, slotAspect || 1));
  const ratio = Math.max(pa / sa, sa / pa);
  return Math.log(ratio);
}

/**
 * Returns visible crop ratio (1.0 = no crop, 1.5 = 33% cut off, 2.0 = 50% cut off).
 */
export function computeCropFactor(
  photoAspect: number,
  slotAspect: number,
  zoom = 1,
  fit: 'cover' | 'contain' = 'cover'
): number {
  if (fit === 'contain') return Math.max(1, zoom);
  const pa = Math.max(0.15, Math.min(6, photoAspect || 1.5));
  const sa = Math.max(0.15, Math.min(6, slotAspect || 1));
  return Math.max(pa / sa, sa / pa) * Math.max(1, zoom);
}

/**
 * Estimates effective print DPI at actual physical size in centimeters.
 */
export function estimateSlotDpi(
  photoWidthPx: number,
  photoHeightPx: number,
  slotWidthCm: number,
  slotHeightCm: number,
  transform?: PhotobookSlotTransform
): number {
  if (!photoWidthPx || !photoHeightPx || slotWidthCm <= 0 || slotHeightCm <= 0) return 300;
  const frameScale = Math.max(0.45, Math.min(1, transform?.frameScale ?? 1));
  const zoom = Math.max(1, Math.min(2.8, transform?.zoom ?? 1));
  const fit = transform?.fit || 'cover';

  const effWIn = (slotWidthCm * frameScale) / 2.54;
  const effHIn = (slotHeightCm * frameScale) / 2.54;
  const dpiX = photoWidthPx / effWIn;
  const dpiY = photoHeightPx / effHIn;

  // In cover mode, limiting dimension is the smaller dpi divided by zoom
  // In contain mode, image shrinks inside box so effective DPI is higher
  const baseDpi = fit === 'cover' ? Math.max(dpiX, dpiY) : Math.min(dpiX, dpiY);
  return Math.round(baseDpi / zoom);
}

function getEffectiveWeight(weight?: PhotoWeight): number {
  if (weight === 3) return 2.4; // Hero
  if (weight === 2) return 1.55; // Destaque
  return 1.0; // Normal
}

/**
 * Fits a cell rectangle strictly inside `container` while preserving the photo's
 * exact original aspect ratio (zero unintended crop).
 */
export function fitCellToAspect(
  container: LayoutCell,
  photoAspect: number,
  containerAspect: number
): LayoutCell {
  const safePhoto = Math.max(0.2, Math.min(5, photoAspect || 1.5));
  const safeContainer = Math.max(0.2, Math.min(5, containerAspect || 1));
  const slotAspect = (container.w * safeContainer) / Math.max(0.01, container.h);

  // Near-exact match -> keep clean edge fill
  if (slotAspect / safePhoto >= 0.96 && slotAspect / safePhoto <= 1.04) {
    return container;
  }

  if (safePhoto > slotAspect) {
    // Wider photo than slot -> shrink height proportionally and center vertically
    const newH = Math.max(0.16, container.h * (slotAspect / safePhoto));
    return {
      x: container.x,
      y: container.y + (container.h - newH) / 2,
      w: container.w,
      h: newH,
    };
  }

  // Taller photo than slot -> shrink width proportionally and center horizontally
  const newW = Math.max(0.16, container.w * (safePhoto / slotAspect));
  return {
    x: container.x + (container.w - newW) / 2,
    y: container.y,
    w: newW,
    h: container.h,
  };
}

/**
 * Recursive optimal binary slicing tree (inspired by EddyXorb/fotobuch & cewe-layout):
 * Partitions a rectangle into N non-overlapping cells whose aspect ratios and relative areas
 * closely match the photos' natural aspect ratios and importance weights (1..3 stars).
 * When `preserveExactAspect` is true (default), each photo cell is fitted precisely
 * to its original horizontal / vertical / square proportion so photos never enter cropped.
 */
export function solveOptimalCellsForPhotos(
  photos: PhotoMeta[],
  containerAspect: number,
  preserveExactAspect = true
): LayoutCell[] {
  const n = photos.length;
  if (n === 0) return [];
  if (n === 1) {
    const p = photos[0];
    if (preserveExactAspect) {
      return [fitCellToAspect({ x: 0, y: 0, w: 1, h: 1 }, p.aspectRatio, containerAspect)];
    }
    const ratio = p.aspectRatio / Math.max(0.2, containerAspect);
    if (ratio >= 0.72 && ratio <= 1.38) {
      return [{ x: 0, y: 0, w: 1, h: 1 }];
    }
    if (ratio > 1.38) {
      const h = Math.max(0.54, Math.min(0.92, containerAspect / Math.max(0.3, p.aspectRatio)));
      return [{ x: 0, y: (1 - h) / 2, w: 1, h }];
    }
    const w = Math.max(0.46, Math.min(0.9, p.aspectRatio / Math.max(0.2, containerAspect)));
    return [{ x: (1 - w) / 2, y: 0, w, h: 1 }];
  }

  // Evaluate split trees and pick the one with minimum weighted crop + balance error
  type NodeResult = { cost: number; cells: LayoutCell[] };

  const memo = new Map<string, NodeResult>();

  const solveRange = (
    start: number,
    end: number,
    x: number,
    y: number,
    w: number,
    h: number,
    rectAspect: number
  ): NodeResult => {
    const count = end - start;
    if (count === 1) {
      const p = photos[start];
      const cropPenalty = computeAspectPenalty(p.aspectRatio, rectAspect);
      const areaPenalty = cropPenalty * (1 + (p.weight - 1) * 0.45);
      return { cost: areaPenalty, cells: [{ x, y, w, h }] };
    }

    const key = `${start}:${end}:${rectAspect.toFixed(2)}`;
    const cached = memo.get(key);
    if (cached) {
      return {
        cost: cached.cost,
        cells: cached.cells.map((c) => ({
          x: x + c.x * w,
          y: y + c.y * h,
          w: c.w * w,
          h: c.h * h,
        })),
      };
    }

    let totalWeight = 0;
    for (let i = start; i < end; i++) totalWeight += getEffectiveWeight(photos[i].weight);

    let best: NodeResult = { cost: Infinity, cells: [] };
    let leftWeight = 0;

    for (let split = start + 1; split < end; split++) {
      leftWeight += getEffectiveWeight(photos[split - 1].weight);
      const frac = Math.max(0.22, Math.min(0.78, leftWeight / totalWeight));

      // Option A: Vertical split (left | right)
      const leftAspectV = rectAspect * frac;
      const rightAspectV = rectAspect * (1 - frac);
      const resLeftV = solveRange(start, split, 0, 0, frac, 1, leftAspectV);
      const resRightV = solveRange(split, end, frac, 0, 1 - frac, 1, rightAspectV);
      const costV = resLeftV.cost + resRightV.cost + (rectAspect < 0.7 ? 0.14 : 0);

      if (costV < best.cost) {
        best = { cost: costV, cells: [...resLeftV.cells, ...resRightV.cells] };
      }

      // Option B: Horizontal split (top / bottom)
      const topAspectH = rectAspect / frac;
      const botAspectH = rectAspect / (1 - frac);
      const resTopH = solveRange(start, split, 0, 0, 1, frac, topAspectH);
      const resBotH = solveRange(split, end, 0, frac, 1, 1 - frac, botAspectH);
      const costH = resTopH.cost + resBotH.cost + (rectAspect > 1.55 ? 0.14 : 0);

      if (costH < best.cost) {
        best = { cost: costH, cells: [...resTopH.cells, ...resBotH.cells] };
      }
    }

    // Store relative to (0,0,1,1)
    memo.set(key, best);
    return {
      cost: best.cost,
      cells: best.cells.map((c) => ({
        x: x + c.x * w,
        y: y + c.y * h,
        w: c.w * w,
        h: c.h * h,
      })),
    };
  };

  const rawCells = solveRange(0, n, 0, 0, 1, 1, Math.max(0.25, containerAspect)).cells;
  if (!preserveExactAspect) return rawCells;
  return rawCells.map((cell, idx) =>
    fitCellToAspect(cell, photos[idx]?.aspectRatio || 1.5, containerAspect)
  );
}

/**
 * Reorders photos inside a page to minimize total crop distortion against given layout cells
 * (inspired by imgly/starterkit-photobook-editor-react-web smart auto-fill).
 */
export function smartMatchPhotosToCells(
  photos: PhotoMeta[],
  cells: LayoutCell[],
  containerAspect: number
): PhotoMeta[] {
  if (photos.length <= 1 || photos.length !== cells.length) return photos;
  const remaining = photos.map((p, idx) => ({ p, idx }));
  const result: PhotoMeta[] = new Array(photos.length);

  // Assign largest/most extreme slots first so Hero photos claim primary slots
  const cellOrder = cells
    .map((c, idx) => ({
      idx,
      area: c.w * c.h,
      aspect: (c.w * containerAspect) / Math.max(0.01, c.h),
    }))
    .sort((a, b) => b.area - a.area);

  for (const slot of cellOrder) {
    let bestPos = 0;
    let bestScore = Infinity;
    for (let i = 0; i < remaining.length; i++) {
      const candidate = remaining[i].p;
      const cropScore = computeAspectPenalty(candidate.aspectRatio, slot.aspect);
      // Prefer hero photos in larger slots
      const weightBonus = slot.area > 0.35 ? -(candidate.weight - 1) * 0.22 : (candidate.weight - 1) * 0.1;
      const score = cropScore + weightBonus;
      if (score < bestScore) {
        bestScore = score;
        bestPos = i;
      }
    }
    result[slot.idx] = remaining[bestPos].p;
    remaining.splice(bestPos, 1);
  }

  return result;
}

/**
 * Dynamic Programming album paginator (inspired by EddyXorb/fotobuch):
 * Splits ordered photos into `targetSpreads` contiguous spreads minimizing total editorial cost:
 * - Preserves chronological order
 * - Rewards Hero (3-star) photos with solo panoramic or low-density spreads
 * - Computes exact aspect-preserving custom cells for every page / panoramic spread
 */
export function buildDpSmartSpreads(
  images: string[],
  metaMap: Record<string, PhotoMeta>,
  targetSpreads: number,
  pageAspect: number,
  options?: {
    startWithHero?: boolean;
    endWithHero?: boolean;
    preserveOrder?: boolean;
    eventType?: EventNarrativeType;
    includeTitleSpread?: boolean;
    enforceAlternatingDensity?: boolean;
  }
): {
  pages: string[][];
  layouts: Record<number, number>;
  panoSpreads: number[];
  customCells: Record<number, LayoutCell[]>;
} {
  const n = images.length;
  if (n === 0) {
    return { pages: [[], []], layouts: {}, panoSpreads: [], customCells: {} };
  }

  const getMeta = (url: string): PhotoMeta =>
    metaMap[url] || {
      url,
      width: 2400,
      height: 1600,
      aspectRatio: 1.5,
      weight: 1,
      orientation: 'landscape',
    };

  // Optional ritual opening title spread (photo on left, blank clean identity on right)
  const useTitleSpread = Boolean(options?.includeTitleSpread && n >= 2);
  const openingPhotoUrl = useTitleSpread ? images[0] : null;
  const workingImages = useTitleSpread ? images.slice(1) : images;
  const wn = workingImages.length;

  const k = Math.max(
    1,
    Math.min(wn, Math.round((targetSpreads || Math.ceil(n / 3)) - (useTitleSpread ? 1 : 0)))
  );
  const idealPerSpread = wn / k;
  const maxPerSpread = Math.min(6, Math.max(4, Math.ceil(idealPerSpread * 1.8)));
  const minPerSpread = 1;

  // DP table: dp[s][i] = min cost to place first i photos in s spreads
  const INF = 1e9;
  const dp: number[][] = Array.from({ length: k + 1 }, () => new Array(wn + 1).fill(INF));
  const parent: number[][] = Array.from({ length: k + 1 }, () => new Array(wn + 1).fill(0));
  dp[0][0] = 0;

  const spreadChunkCost = (start: number, end: number, sIdx: number): number => {
    const count = end - start;
    if (count <= 0) return INF;
    const chunk = workingImages.slice(start, end).map(getMeta);
    const hasHero = chunk.some((p) => p.weight === 3);

    // Density cost around target ideal
    const diff = count - idealPerSpread;
    let cost = diff * diff * 0.85;

    // Bookends bonus (opening hero & quiet affective closing spread)
    if (!useTitleSpread && sIdx === 0 && options?.startWithHero !== false && count === 1) cost -= 1.4;
    if (sIdx === k - 1 && options?.endWithHero !== false) {
      if (count === 1) cost -= 1.3;
      else if (count >= 4) cost += 2.2; // designer.md: never close with dense grid
    }

    // Hero photos love solo or 2-3 photo spreads
    if (hasHero && count === 1) cost -= 1.1;
    if (hasHero && count >= 5) cost += 1.6;

    // Estimate layout crop penalty quickly
    const spreadAspect = pageAspect * 2;
    if (count === 1) {
      cost += computeAspectPenalty(chunk[0].aspectRatio, spreadAspect) * 0.55;
    } else if (count === 2) {
      cost +=
        (computeAspectPenalty(chunk[0].aspectRatio, pageAspect) +
          computeAspectPenalty(chunk[1].aspectRatio, pageAspect)) *
        0.5;
    } else {
      const landscapes = chunk.filter((p) => p.orientation === 'landscape').length;
      const portraits = chunk.filter((p) => p.orientation === 'portrait').length;
      if (landscapes > 0 && portraits > 0 && count === 2) cost += 0.35;
      cost += 0.14 * Math.max(0, count - 4);
    }

    return cost;
  };

  for (let s = 1; s <= k; s++) {
    for (let i = s; i <= wn; i++) {
      const minPrev = Math.max(s - 1, i - maxPerSpread);
      const maxPrev = i - minPerSpread;
      for (let prev = minPrev; prev <= maxPrev; prev++) {
        if (dp[s - 1][prev] >= INF) continue;
        let c = dp[s - 1][prev] + spreadChunkCost(prev, i, s - 1);

        // Enforce alternating density rhythm: penalize 3 consecutive dense spreads (>=4 photos)
        if (options?.enforceAlternatingDensity !== false && s >= 3 && i - prev >= 4) {
          const prev2 = parent[s - 1][prev];
          const prev3 = parent[s - 2][prev2];
          if (prev - prev2 >= 4 && prev2 - prev3 >= 4) {
            c += 4.5;
          }
        }

        if (c < dp[s][i]) {
          dp[s][i] = c;
          parent[s][i] = prev;
        }
      }
    }
  }

  // Backtrack optimal partition
  const ranges: [number, number][] = [];
  let cursor = wn;
  for (let s = k; s >= 1; s--) {
    const prev = parent[s][cursor];
    ranges.unshift([prev, cursor]);
    cursor = prev;
  }

  // Fallback if DP couldn't partition cleanly
  if (ranges.some(([a, b]) => b <= a)) {
    ranges.length = 0;
    const base = Math.floor(wn / k);
    const rem = wn % k;
    let c = 0;
    for (let s = 0; s < k; s++) {
      const len = base + (s < rem ? 1 : 0);
      ranges.push([c, c + len]);
      c += len;
    }
  }

  const pages: string[][] = [];
  const layouts: Record<number, number> = {};
  const panoSpreads: number[] = [];
  const customCells: Record<number, LayoutCell[]> = {};

  const spreadOffset = useTitleSpread ? 1 : 0;
  if (useTitleSpread && openingPhotoUrl) {
    pages.push([openingPhotoUrl], []);
    layouts[0] = 0;
    customCells[0] = [{ x: 0, y: 0, w: 1, h: 1 }];
  }

  ranges.forEach(([start, end], rawIdx) => {
    const sIdx = rawIdx + spreadOffset;
    const chunkUrls = workingImages.slice(start, end);
    const chunkMetas = chunkUrls.map(getMeta);
    const leftIdx = sIdx * 2;
    const rightIdx = leftIdx + 1;

    if (chunkMetas.length === 1) {
      pages.push([chunkUrls[0]], []);
      layouts[leftIdx] = 0;
      panoSpreads.push(sIdx);
      customCells[leftIdx] = solveOptimalCellsForPhotos(chunkMetas, pageAspect * 2);
      return;
    }

    if (chunkMetas.length === 2) {
      pages.push([chunkUrls[0]], [chunkUrls[1]]);
      layouts[leftIdx] = 0;
      layouts[rightIdx] = 0;
      customCells[leftIdx] = solveOptimalCellsForPhotos([chunkMetas[0]], pageAspect);
      customCells[rightIdx] = solveOptimalCellsForPhotos([chunkMetas[1]], pageAspect);
      return;
    }

    // Choose split point between left & right page maximizing aspect harmony
    let bestSplit = Math.ceil(chunkMetas.length / 2);
    let bestBalance = Infinity;
    for (let sp = 1; sp < chunkMetas.length; sp++) {
      const leftM = chunkMetas.slice(0, sp);
      const rightM = chunkMetas.slice(sp);
      const lw = leftM.reduce((acc, m) => acc + getEffectiveWeight(m.weight), 0);
      const rw = rightM.reduce((acc, m) => acc + getEffectiveWeight(m.weight), 0);
      const balance = Math.abs(lw - rw) * 0.4 + Math.abs(sp - chunkMetas.length / 2) * 0.25;
      if (balance < bestBalance) {
        bestBalance = balance;
        bestSplit = sp;
      }
    }

    const leftMetas = chunkMetas.slice(0, bestSplit);
    const rightMetas = chunkMetas.slice(bestSplit);
    pages.push(leftMetas.map((m) => m.url), rightMetas.map((m) => m.url));
    layouts[leftIdx] = 0;
    layouts[rightIdx] = 0;
    customCells[leftIdx] = solveOptimalCellsForPhotos(leftMetas, pageAspect);
    customCells[rightIdx] = solveOptimalCellsForPhotos(rightMetas, pageAspect);
  });

  return { pages, layouts, panoSpreads, customCells };
}

/**
 * Full-album preflight checker (inspired by imgly/starterkit-photobook-editor-react-web):
 * Flags low print DPI (< 150 DPI error, < 220 DPI warning), heavy cropping (> 1.65x),
 * and panoramic photos crossing awkwardly with zoom.
 */
export function runAlbumPreflight(params: {
  pages: string[][];
  panoSpreads: number[];
  customCells: Record<number, LayoutCell[]>;
  pageLayouts: Record<number, number>;
  slotTransforms: Record<string, PhotobookSlotTransform>;
  metaMap: Record<string, PhotoMeta>;
  albumSize: string;
  pageMarginPct?: number;
  getCells: (count: number, layoutIdx: number, custom?: LayoutCell[] | null) => LayoutCell[];
}): PhotobookPreflightIssue[] {
  const issues: PhotobookPreflightIssue[] = [];
  const dims = getPageDimensionsCm(params.albumSize);
  const spreadCount = Math.ceil(params.pages.length / 2);

  const marginRatio = Math.max(0, Math.min(0.22, (params.pageMarginPct ?? 11) / 100));
  const innerPageW = dims.width * (1 - marginRatio * 2);
  const innerPageH = dims.height * (1 - marginRatio * 2);
  const innerSpreadW = dims.width * 2 * (1 - marginRatio * 2);
  const innerSpreadH = dims.height * (1 - marginRatio * 2);

  const inspectSlot = (
    url: string,
    spreadIndex: number,
    pageIndex: number,
    imgIndex: number,
    cell: LayoutCell,
    containerW: number,
    containerH: number,
    isPano: boolean
  ) => {
    const meta = params.metaMap[url];
    if (!meta || !meta.width || !meta.height) return;
    const slotW = Math.max(0.5, cell.w * containerW);
    const slotH = Math.max(0.5, cell.h * containerH);
    const slotAspect = slotW / slotH;
    const transform = params.slotTransforms[`${pageIndex}:${imgIndex}`];
    const dpi = estimateSlotDpi(meta.width, meta.height, slotW, slotH, transform);
    const cropFactor = computeCropFactor(meta.aspectRatio, slotAspect, transform?.zoom || 1, transform?.fit || 'cover');

    if (dpi < 150) {
      issues.push({
        id: `dpi-${pageIndex}-${imgIndex}`,
        spreadIndex,
        pageIndex,
        imgIndex,
        severity: 'error',
        pass: 'producao',
        code: 'LOW_DPI',
        message: `Lâmina ${spreadIndex + 1} · Resolução baixa (${dpi} DPI)`,
        detail: `Recomendado mín. 220 DPI para impressão nítida (${slotW.toFixed(1)}×${slotH.toFixed(1)} cm). Reduza a foto.`,
      });
    } else if (dpi < 220) {
      issues.push({
        id: `dpi-w-${pageIndex}-${imgIndex}`,
        spreadIndex,
        pageIndex,
        imgIndex,
        severity: 'warning',
        pass: 'producao',
        code: 'LOW_DPI',
        message: `Lâmina ${spreadIndex + 1} · Resolução média (${dpi} DPI)`,
        detail: `Impressão aceitável, porém ideal ≥ 250 DPI (${slotW.toFixed(1)}×${slotH.toFixed(1)} cm).`,
      });
    }

    if ((transform?.fit || 'cover') === 'cover' && cropFactor > 1.7) {
      const cutPct = Math.round((1 - 1 / cropFactor) * 100);
      issues.push({
        id: `crop-${pageIndex}-${imgIndex}`,
        spreadIndex,
        pageIndex,
        imgIndex,
        severity: cropFactor > 2.2 ? 'error' : 'warning',
        pass: 'producao',
        code: 'HIGH_CROP',
        message: `Lâmina ${spreadIndex + 1} · Corte acentuado (~${cutPct}%)`,
        detail: `Use "Inteira" (tecla F) ou clique em "Otimizar DP" para preservar a proporção original.`,
      });
    }

    if (isPano && cell.x < 0.48 && cell.x + cell.w > 0.52) {
      const edgeNearCrease = Math.abs(cell.x - 0.5) < 0.05 || Math.abs(cell.x + cell.w - 0.5) < 0.05;
      if (edgeNearCrease) {
        issues.push({
          id: `crease-${pageIndex}-${imgIndex}`,
          spreadIndex,
          pageIndex,
          imgIndex,
          severity: 'warning',
          pass: 'producao',
          code: 'CENTER_CREASE',
          message: `Lâmina ${spreadIndex + 1} · Borda próxima à dobra`,
          detail: `Evite alinhar o limite da foto exatamente sobre o vinco central.`,
        });
      }
    }
  };

  for (let s = 0; s < spreadCount; s++) {
    const leftIdx = s * 2;
    const rightIdx = leftIdx + 1;
    const isPano = params.panoSpreads.includes(s);
    if (isPano) {
      const leftImgs = params.pages[leftIdx] || [];
      const rightImgs = params.pages[rightIdx] || [];
      const all = [...leftImgs, ...rightImgs];
      const cells = params.getCells(all.length, params.pageLayouts[leftIdx] || 0, params.customCells[leftIdx]);
      all.forEach((url, absIdx) => {
        const pg = absIdx < leftImgs.length ? leftIdx : rightIdx;
        const idx = absIdx < leftImgs.length ? absIdx : absIdx - leftImgs.length;
        const cell = cells[absIdx];
        if (cell) inspectSlot(url, s, pg, idx, cell, innerSpreadW, innerSpreadH, true);
      });
    } else {
      [leftIdx, rightIdx].forEach((pgIdx) => {
        const imgs = params.pages[pgIdx] || [];
        const cells = params.getCells(imgs.length, params.pageLayouts[pgIdx] || 0, params.customCells[pgIdx]);
        imgs.forEach((url, idx) => {
          const cell = cells[idx];
          if (cell) inspectSlot(url, s, pgIdx, idx, cell, innerPageW, innerPageH, false);
        });
      });
    }
  }

  // === 3-Pass Editorial Review (designer.md): Narrativa · Ritmo · Produção ===
  let consecutiveDense = 0;
  for (let s = 0; s < spreadCount; s++) {
    const leftCount = (params.pages[s * 2] || []).length;
    const rightCount = (params.pages[s * 2 + 1] || []).length;
    const totalInSpread = leftCount + rightCount;

    // Pass 1: Narrativa — ritual opening & quiet closing
    if (s === 0 && totalInSpread >= 3) {
      issues.push({
        id: `ed-open-${s}`,
        spreadIndex: 0,
        pageIndex: 0,
        imgIndex: 0,
        severity: 'warning',
        pass: 'narrativa',
        code: 'OPENING_GRID',
        message: 'Abertura em grade (Lâmina 1)',
        detail: 'Padrão editorial: abra com 1 foto sangrada + página de título limpa, nunca grade.',
      });
    }
    if (spreadCount >= 3 && s === spreadCount - 1 && totalInSpread >= 4) {
      issues.push({
        id: `ed-close-${s}`,
        spreadIndex: s,
        pageIndex: s * 2,
        imgIndex: 0,
        severity: 'warning',
        pass: 'narrativa',
        code: 'CLOSING_GRID',
        message: `Fechamento denso (Lâmina ${s + 1})`,
        detail: 'Termine com uma foto afetiva grande e muito respiro — nunca em grade densa.',
      });
    }

    // Pass 2: Ritmo — alternating density & max photos per spread
    if (totalInSpread >= 4) {
      consecutiveDense += 1;
      if (consecutiveDense === 3) {
        issues.push({
          id: `ed-streak-${s}`,
          spreadIndex: s,
          pageIndex: s * 2,
          imgIndex: 0,
          severity: 'warning',
          pass: 'ritmo',
          code: 'DENSE_STREAK',
          message: `3 lâminas densas seguidas (Lâmina ${s + 1})`,
          detail: 'Intercale uma lâmina de 1–2 fotos com bastante branco para criar respiro visual.',
        });
      }
    } else {
      consecutiveDense = 0;
    }

    if (totalInSpread > 6) {
      issues.push({
        id: `ed-over-${s}`,
        spreadIndex: s,
        pageIndex: s * 2,
        imgIndex: 0,
        severity: 'warning',
        pass: 'ritmo',
        code: 'OVERDENSE_SPREAD',
        message: `Lâmina ${s + 1} · Muitas fotos (${totalInSpread})`,
        detail: 'O ideal editorial é de 2 a 5 fotos por lâmina (máx. 6 em detalhes agrupados).',
      });
    }
  }

  // Pass 3: Produção — generous outer white margin check (20–30% total)
  const marginPct = params.pageMarginPct ?? 12;
  if (marginPct > 0 && marginPct < 7 && spreadCount >= 1) {
    issues.push({
      id: 'ed-margin-tight',
      spreadIndex: 0,
      pageIndex: 0,
      imgIndex: 0,
      severity: 'warning',
      pass: 'producao',
      code: 'TIGHT_MARGIN',
      message: `Margem externa curta (${marginPct * 2}% total)`,
      detail: 'Padrão editorial usa 20–30% de branco (10–15% por lado) para máximo respiro.',
    });
  }

  return issues;
}
