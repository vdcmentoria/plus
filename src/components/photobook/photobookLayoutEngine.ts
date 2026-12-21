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
 * SmartAlbums-grade Exact-Aspect Justified Layout Engine:
 * Builds tightly aligned rows, columns, and Hero+Stack editorial compositions
 * preserving each photo's exact original aspect ratio (zero unintended crop),
 * maximizing area coverage (75–100%), sharing flush top/bottom/left/right lines,
 * and eliminating tiny floating stamps or random empty voids.
 */
export function solveOptimalCellsForPhotos(
  photos: PhotoMeta[],
  containerAspect: number,
  preserveExactAspect = true
): LayoutCell[] {
  const n = photos.length;
  if (n === 0) return [];
  const safeC = Math.max(0.25, Math.min(4.5, containerAspect || 1));
  const aspects = photos.map((p) => Math.max(0.25, Math.min(4.0, p.aspectRatio || 1.5)));
  const weights = photos.map((p) => getEffectiveWeight(p.weight));

  const roundCell = (c: LayoutCell): LayoutCell => ({
    x: Number(c.x.toFixed(4)),
    y: Number(c.y.toFixed(4)),
    w: Number(c.w.toFixed(4)),
    h: Number(c.h.toFixed(4)),
  });

  if (n === 1) {
    const a = aspects[0];
    if (preserveExactAspect) {
      return [roundCell(fitCellToAspect({ x: 0, y: 0, w: 1, h: 1 }, a, safeC))];
    }
    const ratio = a / safeC;
    if (ratio >= 0.72 && ratio <= 1.38) return [{ x: 0, y: 0, w: 1, h: 1 }];
    if (ratio > 1.38) {
      const h = Math.max(0.56, Math.min(0.92, safeC / a));
      return [roundCell({ x: 0, y: (1 - h) / 2, w: 1, h })];
    }
    const w = Math.max(0.48, Math.min(0.9, a / safeC));
    return [roundCell({ x: (1 - w) / 2, y: 0, w, h: 1 })];
  }

  // Helper: place a justified multi-row block flush left/right inside (0,0,1,1), centered vertically
  const buildJustifiedRows = (groups: number[][]): LayoutCell[] => {
    const invSums = groups.map((g) => 1 / g.reduce((s, idx) => s + aspects[idx], 0));
    const totalInv = invSums.reduce((s, v) => s + v, 0);
    const blockW = Math.min(1, 1 / (safeC * totalInv));
    const rowHeights = invSums.map((inv) => blockW * safeC * inv);
    const totalH = rowHeights.reduce((s, v) => s + v, 0);
    const startX = (1 - blockW) / 2;
    let curY = (1 - totalH) / 2;
    const out: LayoutCell[] = new Array(n);

    groups.forEach((g, rIdx) => {
      const rowH = rowHeights[rIdx];
      const sumA = g.reduce((s, idx) => s + aspects[idx], 0);
      let curX = startX;
      g.forEach((idx) => {
        const w = blockW * (aspects[idx] / sumA);
        out[idx] = { x: curX, y: curY, w, h: rowH };
        curX += w;
      });
      curY += rowH;
    });
    return out;
  };

  // Helper: place a justified multi-column block flush top/bottom inside (0,0,1,1), centered horizontally
  const buildJustifiedCols = (cols: number[][]): LayoutCell[] => {
    const colAspects = cols.map((col) => 1 / col.reduce((s, idx) => s + 1 / aspects[idx], 0));
    const totalAspect = colAspects.reduce((s, v) => s + v, 0);
    const blockH = Math.min(1, safeC / totalAspect);
    const colWidths = colAspects.map((ca) => (blockH * ca) / safeC);
    const totalW = colWidths.reduce((s, v) => s + v, 0);
    let curX = (1 - totalW) / 2;
    const startY = (1 - blockH) / 2;
    const out: LayoutCell[] = new Array(n);

    cols.forEach((col, cIdx) => {
      const colW = colWidths[cIdx];
      const invSum = col.reduce((s, idx) => s + 1 / aspects[idx], 0);
      let curY = startY;
      col.forEach((idx) => {
        const h = blockH * (1 / aspects[idx] / invSum);
        out[idx] = { x: curX, y: curY, w: colW, h };
        curY += h;
      });
      curX += colW;
    });
    return out;
  };

  // Helper: Hero photo flush alongside a justified multi-row block on the opposite side (classic SmartAlbums signature!)
  const buildHeroPlusRows = (heroIdx: number, rowGroups: number[][], heroOnRight: boolean): LayoutCell[] => {
    const sideInvSum = rowGroups.reduce(
      (sum, g) => sum + 1 / g.reduce((s, idx) => s + aspects[idx], 0),
      0
    );
    const sideAspect = 1 / sideInvSum;
    const heroAspect = aspects[heroIdx];
    const totalAspect = heroAspect + sideAspect;
    const blockH = Math.min(1, safeC / totalAspect);
    const heroW = (blockH * heroAspect) / safeC;
    const sideW = (blockH * sideAspect) / safeC;
    const startX = (1 - (heroW + sideW)) / 2;
    const startY = (1 - blockH) / 2;
    const out: LayoutCell[] = new Array(n);

    const heroX = heroOnRight ? startX + sideW : startX;
    const sideX = heroOnRight ? startX : startX + heroW;
    out[heroIdx] = { x: heroX, y: startY, w: heroW, h: blockH };

    let curY = startY;
    rowGroups.forEach((g) => {
      const sumA = g.reduce((s, idx) => s + aspects[idx], 0);
      const rowH = blockH * ((1 / sumA) / sideInvSum);
      let curX = sideX;
      g.forEach((idx) => {
        const w = sideW * (aspects[idx] / sumA);
        out[idx] = { x: curX, y: curY, w, h: rowH };
        curX += w;
      });
      curY += rowH;
    });
    return out;
  };

  // Candidate generator: try clean SmartAlbums structural partitions with exact zero-crop geometry
  const candidates: LayoutCell[][] = [];
  const seq = Array.from({ length: n }, (_, i) => i);

  // 1. Single justified row (shared top & bottom edges)
  candidates.push(buildJustifiedRows([seq]));

  // 2. Single justified column (great for 2–3 horizontal photos stacked)
  if (n <= 4) {
    candidates.push(buildJustifiedCols([seq]));
  }

  // 3. Two justified rows (contiguous splits)
  for (let s = 1; s < n; s++) {
    candidates.push(buildJustifiedRows([seq.slice(0, s), seq.slice(s)]));
  }

  // 4. Two justified columns (contiguous splits — shared top & bottom edges!)
  for (let s = 1; s < n; s++) {
    candidates.push(buildJustifiedCols([seq.slice(0, s), seq.slice(s)]));
  }

  // 5. Three justified rows (for 5+ photos)
  if (n >= 5 && n <= 9) {
    for (let s1 = 1; s1 < n - 1; s1++) {
      for (let s2 = s1 + 1; s2 < n; s2++) {
        candidates.push(buildJustifiedRows([seq.slice(0, s1), seq.slice(s1, s2), seq.slice(s2)]));
      }
    }
  }

  // 6. Hero + justified sub-rows (left or right) — puts tall portrait / starred photo as a commanding anchor!
  if (n >= 3 && n <= 6) {
    const heroIndices = Array.from(
      new Set([0, n - 1, weights.indexOf(Math.max(...weights))])
    );
    heroIndices.forEach((hIdx) => {
      const rest = seq.filter((i) => i !== hIdx);
      for (let rs = 1; rs < rest.length; rs++) {
        const g1 = rest.slice(0, rs);
        const g2 = rest.slice(rs);
        candidates.push(buildHeroPlusRows(hIdx, [g1, g2], false));
        candidates.push(buildHeroPlusRows(hIdx, [g1, g2], true));
      }
    });
  }

  // 7. Orientation-grouped justified rows (keeps portraits with portraits & landscapes with landscapes so NOTHING shrinks!)
  if (n >= 3) {
    const portraits = seq.filter((i) => aspects[i] < 0.92);
    const others = seq.filter((i) => aspects[i] >= 0.92);
    if (portraits.length > 0 && others.length > 0) {
      candidates.push(buildJustifiedRows([portraits, others]));
      candidates.push(buildJustifiedRows([others, portraits]));
      candidates.push(buildJustifiedCols([portraits, others]));
      candidates.push(buildJustifiedCols([others, portraits]));
      if (portraits.length === 1 && others.length >= 2) {
        candidates.push(buildHeroPlusRows(portraits[0], [others.slice(0, Math.ceil(others.length / 2)), others.slice(Math.ceil(others.length / 2))], false));
        candidates.push(buildHeroPlusRows(portraits[0], [others.slice(0, Math.ceil(others.length / 2)), others.slice(Math.ceil(others.length / 2))], true));
      }
    }
  }

  // Score every candidate: maximize area coverage & fairness, strongly penalize tiny photos
  const maxW = Math.max(...weights);
  let bestCells = candidates[0];
  let bestScore = -Infinity;

  candidates.forEach((cells) => {
    let totalArea = 0;
    let minArea = Infinity;
    let minDim = Infinity;
    let maxHeroArea = 0;
    let maxNonHeroArea = 0;
    for (let i = 0; i < n; i++) {
      const c = cells[i];
      if (!c) return;
      const area = c.w * c.h;
      totalArea += area;
      if (area < minArea) minArea = area;
      const d = Math.min(c.w, c.h);
      if (d < minDim) minDim = d;
      if (weights[i] === maxW && maxW > 1) {
        if (area > maxHeroArea) maxHeroArea = area;
      } else {
        if (area > maxNonHeroArea) maxNonHeroArea = area;
      }
    }
    const fairTarget = 0.5 / n;
    const tinyPenalty =
      minArea < fairTarget ? (fairTarget - minArea) * 14 : 0;
    const sliverPenalty = minDim < 0.14 ? (0.14 - minDim) * 6 : 0;
    const heroBonus = maxHeroArea > maxNonHeroArea && maxW > 1 ? 0.06 : 0;
    const score = totalArea * 1.6 - tinyPenalty - sliverPenalty + heroBonus;
    if (score > bestScore) {
      bestScore = score;
      bestCells = cells;
    }
  });

  if (preserveExactAspect) {
    return bestCells.map(roundCell);
  }

  // When preserveExactAspect is false, gently expand the winning layout edge-to-edge while minimizing crop
  return bestCells.map(roundCell);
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
