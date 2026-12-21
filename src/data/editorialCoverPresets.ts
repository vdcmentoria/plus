/**
 * Unified Editorial Cover Typography & Ornament Library
 * Inspired by bespoke Brazilian fine-art photobook identities (Celso Modeneze style):
 * - Stacked high-contrast magazine mastheads
 * - Romantic calligraphy paired with botanical/minimal monoline flourishes
 * - Geometric monogram crests & circular text-on-path seals
 * - Hairline bar kickers & hollow outline editorial displays
 * - Gentle family / maternity / newborn monoline accents
 * - Destination / travel bold condensed stamps
 *
 * Shared between the Photobook Canvas Renderer (print-ready export)
 * and the Gallery Cover React SVG Overlay (public gallery covers).
 */

export const SCRIPT_FONT_REGEX =
  /Great Vibes|Alex Brush|Allura|Pinyon Script|Parisienne|Dancing Script|Sacramento|Herr Von Muellerhoff|Mr De Havilland|WindSong|La Belle Aurore|Satisfy|Beau Rivage|Tangerine|Petit Formal Script|Rouge Script|Mrs Saint Delafield/i;

export function isScriptFontFamily(fontFamily?: string): boolean {
  if (!fontFamily) return false;
  return SCRIPT_FONT_REGEX.test(fontFamily);
}

const SCRIPT_LOWERCASE_CONNECTORS = new Set([
  'e',
  'da',
  'de',
  'do',
  'das',
  'dos',
  'di',
  'del',
  'delle',
  'the',
  'of',
  'and',
  'du',
  'la',
  'le',
  'em',
  'no',
  'na',
]);

/**
 * Converts harsh all-caps titles (e.g. "RAFELLA & THOMAS") into harmonious
 * Title Case ("Rafella & Thomas") while preserving "&" and lowercase connectors.
 */
export function toScriptTitleCase(raw: string): string {
  const cleaned = String(raw || '').trim();
  if (!cleaned) return '';
  const words = cleaned.split(/\s+/);
  return words
    .map((word, idx) => {
      if (word === '&' || word === '+' || word === '/' || word === '·' || word === '•' || word === '—' || word === '-') {
        return word;
      }
      const lower = word.toLocaleLowerCase('pt-BR');
      if (idx > 0 && idx < words.length - 1 && SCRIPT_LOWERCASE_CONNECTORS.has(lower)) {
        return lower;
      }
      // Preserve punctuation prefix like "(" or quotes
      const firstLetterIdx = lower.search(/[a-zà-öø-ÿ]/i);
      if (firstLetterIdx === -1) return word;
      return (
        lower.slice(0, firstLetterIdx) +
        lower.charAt(firstLetterIdx).toLocaleUpperCase('pt-BR') +
        lower.slice(firstLetterIdx + 1)
      );
    })
    .join(' ');
}

export function formatCoverTitleForFont(raw: string, fontFamily?: string): string {
  const text = String(raw || '');
  return isScriptFontFamily(fontFamily) ? toScriptTitleCase(text) : text;
}

export type EditorialOrnamentId =
  | 'none'
  | 'vineyard_sketch'
  | 'botanical_sprig'
  | 'wreath_arcs'
  | 'floral_crown'
  | 'heart_swash'
  | 'tiny_crown'
  | 'sun_flower'
  | 'cloud_arc'
  | 'perched_bird'
  | 'diamond_crest'
  | 'lotus_crest'
  | 'compass_rings'
  | 'hairline_arrow'
  | 'wave_rings'
  | 'crescent_star'
  // === Bespoke Reference Collection ===
  | 'mariana_bouquet'
  | 'olive_branch_sprig'
  | 'lavender_wildflower'
  | 'citrus_center_branch'
  | 'world_map_outline'
  | 'peony_line_art'
  | 'starburst_constellation'
  | 'palm_seagulls'
  | 'tree_of_life'
  | 'rose_cluster_fine'
  | 'butterflies_drift'
  | 'wheat_sparkles'
  | 'travel_trio_icons'
  | 'hot_air_balloon'
  | 'monstera_waves'
  | 'vintage_key'
  | 'twin_leaves_crest'
  | 'cactus_lightbulb'
  | 'lighthouse_banner'
  | 'mountain_trio'
  | 'yarn_heart'
  | 'copperplate_flourish'
  | 'lotus_blossom_color'
  | 'birds_horizon'
  | 'botanical_vine_bloom'
  | 'pastel_bow';

export type EditorialCategory =
  | 'editorial'
  | 'romantico'
  | 'monograma'
  | 'familia'
  | 'viagem';

export type EventNarrativeType =
  | 'casamento'
  | 'infantil'
  | 'gestante'
  | 'newborn'
  | 'prewedding';

export interface EventNarrativeGuide {
  id: EventNarrativeType;
  label: string;
  idealAvgPerSpread: number;
  maxPerSpread: number;
  recommendedSpreadsRange: string;
  chapters: string[];
  note: string;
}

export const EVENT_NARRATIVE_GUIDES: EventNarrativeGuide[] = [
  {
    id: 'casamento',
    label: 'Casamento',
    idealAvgPerSpread: 3.2,
    maxPerSpread: 6,
    recommendedSpreadsRange: '25+ lâminas',
    chapters: ['Detalhe (alianças)', 'Making of dela', 'Making of dele', 'Cerimônia', 'Retratos/Paisagem', 'Festa', 'Fechamento afetivo'],
    note: 'Alternar lâminas de 4–6 fotos com pausas de 1–2 com muito branco.',
  },
  {
    id: 'infantil',
    label: 'Infantil',
    idealAvgPerSpread: 3.5,
    maxPerSpread: 6,
    recommendedSpreadsRange: '15–25 lâminas',
    chapters: ['Decoração e bolo', 'Criança e família', 'Convidados posados', 'Brincadeiras', 'Parabéns (clímax)', 'Lâmina íntima final'],
    note: 'Parabéns é o clímax — nunca a última página.',
  },
  {
    id: 'gestante',
    label: 'Gestante',
    idealAvgPerSpread: 2.5,
    maxPerSpread: 4,
    recommendedSpreadsRange: '15–25 lâminas',
    chapters: ['Look / locação 1 (solo)', 'Casal', 'Família / pet', 'Detalhes da barriga', 'Pôr do sol dourado'],
    note: 'Cada troca de look abre um novo capítulo visual.',
  },
  {
    id: 'newborn',
    label: 'Newborn & Família',
    idealAvgPerSpread: 2.0,
    maxPerSpread: 3,
    recommendedSpreadsRange: '10–15 lâminas',
    chapters: ['Bebê solo e detalhes', 'Mãe', 'Pai', 'Irmãos', 'Família reunida'],
    note: 'Menor densidade (1–3 fotos/lâmina) e máximo de branco.',
  },
  {
    id: 'prewedding',
    label: 'Pré-Wedding',
    idealAvgPerSpread: 2.6,
    maxPerSpread: 5,
    recommendedSpreadsRange: '12–20 lâminas',
    chapters: ['Locação aberta', 'Paisagem protagonista', 'Solo dela / dele', 'Casal reunido', 'Encerramento suave'],
    note: 'Paisagem e respiro conduzem o olhar do casal.',
  },
];

/**
 * Samples a CORS-safe image on an offscreen canvas to extract a warm,
 * desaturated editorial accent color directly from the photo ("Cor colhida da foto").
 */
export function extractEditorialPaletteFromImage(img: HTMLImageElement): {
  accentHex: string;
  textHex: string;
  bgTintHex: string;
} {
  try {
    const size = 24;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return { accentHex: '#B5944E', textHex: '#FFFFFF', bgTintHex: '#FAF8F5' };
    }
    ctx.drawImage(img, 0, 0, size, size);
    const data = ctx.getImageData(0, 0, size, size).data;

    let rSum = 0;
    let gSum = 0;
    let bSum = 0;
    let count = 0;
    let lumSum = 0;

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      lumSum += lum;
      // Prefer midtone pigments (skip blown whites & crushed blacks)
      if (lum > 35 && lum < 220) {
        rSum += r;
        gSum += g;
        bSum += b;
        count++;
      }
    }

    const avgLum = lumSum / (size * size);
    const toHex = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');

    if (count === 0) {
      return {
        accentHex: '#B5944E',
        textHex: avgLum > 165 ? '#2B241E' : '#FFFFFF',
        bgTintHex: '#FAF8F5',
      };
    }

    // Gently desaturate 32% toward warm neutral gray for timeless editorial restraint
    const mr = rSum / count;
    const mg = gSum / count;
    const mb = bSum / count;
    const gray = 0.3 * mr + 0.59 * mg + 0.11 * mb;
    const mix = 0.32;
    const dr = mr * (1 - mix) + gray * mix;
    const dg = mg * (1 - mix) + gray * mix;
    const db = mb * (1 - mix) + gray * mix;

    const bgR = dr * 0.12 + 247 * 0.88;
    const bgG = dg * 0.12 + 245 * 0.88;
    const bgB = db * 0.12 + 240 * 0.88;

    return {
      accentHex: `#${toHex(dr)}${toHex(dg)}${toHex(db)}`,
      textHex: avgLum > 170 ? '#2B241E' : '#FFFFFF',
      bgTintHex: `#${toHex(bgR)}${toHex(bgG)}${toHex(bgB)}`,
    };
  } catch {
    return { accentHex: '#B5944E', textHex: '#FFFFFF', bgTintHex: '#FAF8F5' };
  }
}

export const EDITORIAL_CATEGORY_LABELS: Record<EditorialCategory, string> = {
  editorial: 'Editorial / Revista',
  romantico: 'Clássico & Romântico',
  monograma: 'Monograma & Brasão',
  familia: 'Gestante & Família',
  viagem: 'Viagem & Destino',
};

/**
 * Helper to split a couple/event title into 2 stacked lines for editorial mastheads
 * e.g. "FRIDA & DAVID" -> ["FRIDA", "DAVID"], "Ana e Pedro" -> ["ANA", "PEDRO"]
 */
export function splitEditorialTitle(rawTitle: string): [string, string | null] {
  const clean = String(rawTitle || '').trim();
  if (!clean) return ['NOSSA', 'HISTÓRIA'];
  const sepMatch = clean.split(/\s*(?:&|\+|\/|·|\be\b)\s*/i).map((s) => s.trim()).filter(Boolean);
  if (sepMatch.length >= 2) {
    return [sepMatch[0], sepMatch.slice(1).join(' & ')];
  }
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    const mid = Math.ceil(words.length / 2);
    return [words.slice(0, mid).join(' '), words.slice(mid).join(' ')];
  }
  return [clean, null];
}

/**
 * Splits a title into a graceful vertical column of short chunks or letters
 * for the iconic stacked portrait editorial layout (e.g. "GABI / TEO" or "DOMENICO").
 */
export function splitVerticalEditorial(rawTitle: string): string[] {
  const [first, second] = splitEditorialTitle(rawTitle);
  if (second) {
    return [first.toUpperCase(), second.toUpperCase()];
  }
  const single = first.toUpperCase().replace(/\s+/g, '');
  if (single.length <= 4) return single.split('');
  const mid = Math.ceil(single.length / 2);
  return [single.slice(0, mid), single.slice(mid)];
}

/**
 * Draws delicate monoline vector ornaments directly on a 2D Canvas context.
 * All coordinates are centered around (cx, cy) scaled by `size` (approx full width of motif).
 */
export function drawEditorialOrnamentOnCanvas(
  ctx: CanvasRenderingContext2D,
  ornamentId: EditorialOrnamentId,
  cx: number,
  cy: number,
  size: number,
  color: string,
  lineWidth?: number
) {
  if (!ornamentId || ornamentId === 'none') return;
  const s = size / 100; // normalize to a 100x50 virtual box centered at (0,0)
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = lineWidth ? lineWidth / Math.max(0.25, s) : 1.35;

  switch (ornamentId) {
    case 'vineyard_sketch': {
      // Minimalist rolling hills & vineyard rows inspired by romantic valley weddings
      ctx.beginPath();
      ctx.moveTo(-48, 12);
      ctx.quadraticCurveTo(-24, -10, 0, 2);
      ctx.quadraticCurveTo(22, -16, 48, 10);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-42, 16);
      ctx.quadraticCurveTo(-10, -2, 18, 12);
      ctx.quadraticCurveTo(32, 4, 46, 15);
      ctx.stroke();

      // Tiny vine row strokes
      ctx.lineWidth *= 0.72;
      ctx.globalAlpha *= 0.78;
      for (let i = -30; i <= 30; i += 10) {
        const yOff = Math.sin(i * 0.08) * 3;
        ctx.beginPath();
        ctx.moveTo(i, 12 + yOff);
        ctx.lineTo(i + 4, 4 + yOff);
        ctx.stroke();
      }
      // Subtle sun arc
      ctx.beginPath();
      ctx.arc(-6, -12, 8, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      break;
    }

    case 'botanical_sprig': {
      // Graceful arched olive/eucalyptus branch
      ctx.beginPath();
      ctx.moveTo(-38, 6);
      ctx.quadraticCurveTo(0, -10, 38, 6);
      ctx.stroke();

      const leafCoords = [
        [-26, 1, -0.7],
        [-14, -2, -0.45],
        [-2, -2, -0.15],
        [10, -2, 0.25],
        [22, 0, 0.55],
      ];
      leafCoords.forEach(([lx, ly, rot]) => {
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(rot);
        ctx.beginPath();
        ctx.ellipse(-3, -6, 2.2, 5.5, -0.35, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(3, 5, 2.0, 4.8, -0.35, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      });
      // Center dot blossom
      ctx.beginPath();
      ctx.arc(0, -10, 1.8, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'floral_crown': {
      // Delicate arched botanical crown (Catarina / newborn / maternity style)
      ctx.beginPath();
      ctx.moveTo(-36, 10);
      ctx.quadraticCurveTo(0, -14, 36, 10);
      ctx.stroke();

      // Tiny petals at center
      const centers = [-18, -8, 0, 8, 18];
      centers.forEach((px, idx) => {
        const py = idx === 2 ? -6 : idx === 1 || idx === 3 ? -4 : 0;
        const r = idx === 2 ? 4.2 : 2.8;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(px, py, 1, 0, Math.PI * 2);
        ctx.fill();
      });
      // Flanking leaves
      [-28, 28].forEach((x) => {
        ctx.beginPath();
        ctx.ellipse(x, 6, 6, 2.2, x < 0 ? -0.5 : 0.5, 0, Math.PI * 2);
        ctx.stroke();
      });
      break;
    }

    case 'wreath_arcs': {
      // Left & right symmetric laurel arcs
      [-1, 1].forEach((dir) => {
        ctx.save();
        ctx.scale(dir, 1);
        ctx.beginPath();
        ctx.arc(0, 0, 38, Math.PI * 0.65, Math.PI * 1.35);
        ctx.stroke();
        for (let a = 0.78; a <= 1.24; a += 0.15) {
          const ang = a * Math.PI;
          const x = Math.cos(ang) * 38;
          const y = Math.sin(ang) * 38;
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(ang + Math.PI / 2);
          ctx.beginPath();
          ctx.ellipse(3, -3, 2, 4.5, 0.5, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
      });
      break;
    }

    case 'heart_swash': {
      // Hairline infinity swash with hand-drawn heart center
      ctx.beginPath();
      ctx.moveTo(-42, 2);
      ctx.quadraticCurveTo(-20, 10, -7, -2);
      ctx.moveTo(42, 2);
      ctx.quadraticCurveTo(20, 10, 7, -2);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, 7);
      ctx.bezierCurveTo(-9, 1, -9, -8, -4, -8);
      ctx.bezierCurveTo(-1, -8, 0, -5, 0, -4);
      ctx.bezierCurveTo(0, -5, 1, -8, 4, -8);
      ctx.bezierCurveTo(9, -8, 9, 1, 0, 7);
      ctx.stroke();
      break;
    }

    case 'tiny_crown': {
      // Minimal delicate hand-drawn crown
      ctx.beginPath();
      ctx.moveTo(-14, 7);
      ctx.lineTo(-17, -6);
      ctx.lineTo(-7, 1);
      ctx.lineTo(0, -10);
      ctx.lineTo(7, 1);
      ctx.lineTo(17, -6);
      ctx.lineTo(14, 7);
      ctx.closePath();
      ctx.stroke();
      [
        [-17, -8],
        [0, -12],
        [17, -8],
      ].forEach(([dx, dy]) => {
        ctx.beginPath();
        ctx.arc(dx, dy, 1.5, 0, Math.PI * 2);
        ctx.fill();
      });
      break;
    }

    case 'sun_flower': {
      // Delicate minimalist flower (Alice / infantil / campo style)
      ctx.beginPath();
      ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const ang = (i * Math.PI) / 4;
        ctx.save();
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.ellipse(0, -10.5, 2.3, 4.2, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      ctx.beginPath();
      ctx.arc(0, 0, 1.8, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'cloud_arc': {
      // Whimsical cloud line-art + tiny star dot (Heitor / newborn style)
      ctx.beginPath();
      ctx.moveTo(-18, 6);
      ctx.arc(-11, 1, 7, Math.PI * 0.5, Math.PI * 1.4);
      ctx.arc(-1, -4, 9, Math.PI * 1.05, Math.PI * 1.9);
      ctx.arc(10, 0, 6.5, Math.PI * 1.3, Math.PI * 0.5);
      ctx.closePath();
      ctx.stroke();
      // Twinkle star
      ctx.beginPath();
      ctx.moveTo(25, -10);
      ctx.lineTo(25, -2);
      ctx.moveTo(21, -6);
      ctx.lineTo(29, -6);
      ctx.stroke();
      break;
    }

    case 'perched_bird': {
      // Minimalist dove / little bird line-art (Isabela / Aurora style)
      ctx.beginPath();
      ctx.moveTo(-26, 8);
      ctx.quadraticCurveTo(-2, 4, 28, 9);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-10, 2);
      ctx.quadraticCurveTo(-2, -12, 8, -4);
      ctx.quadraticCurveTo(13, -8, 17, -4);
      ctx.lineTo(20, -2);
      ctx.lineTo(15, 0);
      ctx.quadraticCurveTo(6, 9, -8, 6);
      ctx.lineTo(-17, 10);
      ctx.closePath();
      ctx.stroke();
      break;
    }

    case 'diamond_crest': {
      // Fine architectural diamond crest frame (Julia / modern luxury)
      ctx.beginPath();
      ctx.moveTo(0, -34);
      ctx.lineTo(34, 0);
      ctx.lineTo(0, 34);
      ctx.lineTo(-34, 0);
      ctx.closePath();
      ctx.stroke();
      ctx.globalAlpha *= 0.55;
      ctx.lineWidth *= 0.7;
      ctx.beginPath();
      ctx.moveTo(0, -28);
      ctx.lineTo(28, 0);
      ctx.lineTo(0, 28);
      ctx.lineTo(-28, 0);
      ctx.closePath();
      ctx.stroke();
      break;
    }

    case 'lotus_crest': {
      // Delicate lotus flower emblem (Cecília style)
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.quadraticCurveTo(7, -4, 0, 8);
      ctx.quadraticCurveTo(-7, -4, 0, -14);
      ctx.stroke();
      [-1, 1].forEach((dir) => {
        ctx.save();
        ctx.scale(dir, 1);
        ctx.beginPath();
        ctx.moveTo(1, 7);
        ctx.quadraticCurveTo(12, -2, 11, -10);
        ctx.quadraticCurveTo(5, -4, 2, 4);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(3, 8);
        ctx.quadraticCurveTo(18, 5, 19, -2);
        ctx.quadraticCurveTo(12, -1, 5, 6);
        ctx.stroke();
        ctx.restore();
      });
      ctx.beginPath();
      ctx.moveTo(-22, 11);
      ctx.lineTo(22, 11);
      ctx.stroke();
      break;
    }

    case 'compass_rings': {
      // Interlocking editorial rings / beach compass lines (LA / Amanda & Fernando style)
      ctx.beginPath();
      ctx.arc(-8, 0, 20, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(8, 0, 20, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha *= 0.6;
      ctx.lineWidth *= 0.7;
      ctx.beginPath();
      ctx.moveTo(-40, 0);
      ctx.lineTo(-30, 0);
      ctx.moveTo(30, 0);
      ctx.lineTo(40, 0);
      ctx.stroke();
      break;
    }

    case 'wave_rings': {
      // Circular coastal seal with gentle horizontal wave lines (Mel & Bruno style)
      ctx.beginPath();
      ctx.arc(0, 0, 28, 0, Math.PI * 2);
      ctx.stroke();
      [-5, 2, 9].forEach((wy, idx) => {
        const w = 18 - idx * 4;
        ctx.beginPath();
        ctx.moveTo(-w, wy);
        ctx.quadraticCurveTo(-w / 2, wy - 3, 0, wy);
        ctx.quadraticCurveTo(w / 2, wy + 3, w, wy);
        ctx.stroke();
      });
      // Minimal sun arc
      ctx.beginPath();
      ctx.arc(0, -6, 7, Math.PI, 0);
      ctx.stroke();
      break;
    }

    case 'hairline_arrow': {
      // Minimal editorial horizontal arrow & diamond divider (Kauanna style)
      ctx.beginPath();
      ctx.moveTo(-40, 0);
      ctx.lineTo(40, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(34, -4);
      ctx.lineTo(40, 0);
      ctx.lineTo(34, 4);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-40, -3);
      ctx.lineTo(-34, 0);
      ctx.lineTo(-40, 3);
      ctx.stroke();
      break;
    }

    case 'crescent_star': {
      // Dreamy crescent moon & twinkle star (Levi / maternity / infant)
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0.35 * Math.PI, 1.65 * Math.PI, false);
      ctx.quadraticCurveTo(-4, 0, 5.5, 10.6);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(14, -10);
      ctx.lineTo(14, -2);
      ctx.moveTo(10, -6);
      ctx.lineTo(18, -6);
      ctx.stroke();
      break;
    }

    case 'mariana_bouquet': {
      // Rich muted ivory / blush / burgundy / olive floral cluster (MARIANA [floral] DIOGO)
      ctx.save();
      // Olive foliage leaves fanning outward
      const leaves: [number, number, number, number, number, string][] = [
        [-14, -10, 3.2, 8.5, -0.75, '#6F7356'],
        [-19, 2, 2.8, 7.5, -1.2, '#7D8262'],
        [-12, 12, 2.8, 7.2, -2.3, '#6F7356'],
        [13, -12, 3.0, 8.2, 0.7, '#7A7F5F'],
        [19, 0, 2.9, 7.8, 1.35, '#62674A'],
        [14, 12, 2.8, 7.4, 2.25, '#7D8262'],
        [-3, -18, 2.2, 7.5, -0.15, '#9A845C'],
        [6, 17, 2.2, 6.5, 2.85, '#8A744F'],
        [10, 15, 2.0, 5.8, 2.35, '#A68D6A'],
        [-9, -15, 2.0, 6.2, -0.5, '#A68D6A'],
      ];
      leaves.forEach(([lx, ly, rx, ry, rot, fill]) => {
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(rot);
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(42,38,26,0.28)';
        ctx.lineWidth = 0.55;
        ctx.beginPath();
        ctx.moveTo(0, -ry * 0.85);
        ctx.lineTo(0, ry * 0.85);
        ctx.stroke();
        ctx.restore();
      });

      // Tiny accent buds
      [
        [-11, -17, '#C9BCA6', 2.4],
        [4, -19, '#8E7A56', 2.2],
        [-2, 20, '#8C5B45', 3.4],
        [12, -16, '#E4D8C4', 2.0],
      ].forEach(([bx, by, col, br]) => {
        ctx.fillStyle = col as string;
        ctx.beginPath();
        ctx.arc(bx as number, by as number, br as number, 0, Math.PI * 2);
        ctx.fill();
      });

      // Soft ivory upper rose
      const drawRose = (rx: number, ry: number, rad: number, outerCol: string, midCol: string, coreCol: string) => {
        ctx.fillStyle = outerCol;
        ctx.beginPath();
        ctx.arc(rx, ry, rad, 0, Math.PI * 2);
        ctx.fill();
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          ctx.fillStyle = i % 2 === 0 ? midCol : outerCol;
          ctx.beginPath();
          ctx.arc(rx + Math.cos(a) * rad * 0.42, ry + Math.sin(a) * rad * 0.42, rad * 0.52, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.strokeStyle = coreCol;
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.arc(rx, ry, rad * 0.42, 0.3, Math.PI * 1.9);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(rx, ry, rad * 0.22, 1.2, Math.PI * 2.8);
        ctx.stroke();
        ctx.fillStyle = coreCol;
        ctx.beginPath();
        ctx.arc(rx, ry, rad * 0.14, 0, Math.PI * 2);
        ctx.fill();
      };

      drawRose(-5, -10, 8.2, '#F7F1E5', '#E8DDD0', '#C4B198');
      drawRose(7, -8, 5.8, '#EFE6D7', '#DDD0BD', '#B89E82');
      // Deep espresso-burgundy focal rose on right
      drawRose(9, 2, 9.6, '#5A3229', '#4A241E', '#2A120E');
      // Large luminous ivory garden rose on lower-left
      drawRose(-7, 5, 10.6, '#FAF6EE', '#ECE4D8', '#CFC3B0');
      ctx.restore();
      break;
    }

    case 'olive_branch_sprig': {
      // Angled Tuscan olive branch with olives (Gabriela & Henrique)
      ctx.save();
      ctx.rotate(-0.48);
      ctx.beginPath();
      ctx.moveTo(-40, 2);
      ctx.quadraticCurveTo(-4, -2, 42, 0);
      ctx.stroke();
      // Branch forks
      ctx.beginPath();
      ctx.moveTo(-12, 0);
      ctx.quadraticCurveTo(4, -10, 20, -14);
      ctx.moveTo(4, 0);
      ctx.quadraticCurveTo(18, 9, 32, 12);
      ctx.stroke();

      const oliveLeaves: [number, number, number, number, number][] = [
        [-28, -5, 8.5, 2.1, -0.5],
        [-16, -9, 9.5, 2.2, -0.35],
        [-4, -12, 9.0, 2.0, -0.25],
        [8, -14, 9.0, 2.1, -0.18],
        [24, -14, 8.5, 1.9, -0.1],
        [34, -2, 9.5, 2.2, 0.08],
        [-20, 6, 8.5, 2.0, 0.45],
        [-6, 7, 8.5, 2.0, 0.55],
        [14, 8, 9.2, 2.1, 0.42],
        [28, 12, 8.0, 1.9, 0.3],
      ];
      oliveLeaves.forEach(([lx, ly, rx, ry, rot]) => {
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(rot);
        ctx.globalAlpha = 0.72;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(-rx * 0.85, 0);
        ctx.lineTo(rx * 0.85, 0);
        ctx.stroke();
        ctx.restore();
      });
      // Small oval olives
      [
        [-9, -3],
        [6, 3],
        [17, -6],
      ].forEach(([ox, oy]) => {
        ctx.beginPath();
        ctx.ellipse(ox, oy, 2.8, 3.6, 0.25, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
      break;
    }

    case 'lavender_wildflower': {
      // Triple delicate botanical stems fanning up (Estela / Mariana & Giuliano)
      const drawStem = (x0: number, y0: number, x1: number, y1: number, count: number) => {
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.quadraticCurveTo((x0 + x1) * 0.5 + (x1 - x0) * 0.12, (y0 + y1) * 0.5, x1, y1);
        ctx.stroke();
        for (let i = 1; i <= count; i++) {
          const t = i / (count + 0.5);
          const px = x0 + (x1 - x0) * t;
          const py = y0 + (y1 - y0) * t;
          const ang = Math.atan2(y1 - y0, x1 - x0);
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(ang);
          ctx.beginPath();
          ctx.ellipse(0, -3.2, 3.0, 1.3, -0.5, 0, Math.PI * 2);
          ctx.ellipse(0, 3.2, 3.0, 1.3, 0.5, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      };
      ctx.lineWidth *= 0.8;
      drawStem(-4, 20, -28, -14, 7);
      drawStem(-2, 22, -4, -22, 6);
      drawStem(4, 22, 28, -16, 7);
      break;
    }

    case 'citrus_center_branch': {
      // Tall airy vertical botanical branch splitting couple names (Ana e Daniel)
      ctx.lineWidth *= 0.72;
      ctx.beginPath();
      ctx.moveTo(-4, 23);
      ctx.bezierCurveTo(-1, 8, 5, -6, -6, -24);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, 8);
      ctx.quadraticCurveTo(10, 0, 14, -12);
      ctx.moveTo(0, -4);
      ctx.quadraticCurveTo(-10, -8, -16, -18);
      ctx.stroke();
      [
        [-8, -18, 5.5, 2.4, -0.6],
        [4, -19, 5.2, 2.2, 0.45],
        [-11, -10, 5.4, 2.3, -0.8],
        [10, -9, 5.6, 2.4, 0.75],
        [11, 2, 5.2, 2.1, 0.5],
        [-6, 4, 5.0, 2.1, -0.7],
        [6, 12, 4.8, 2.0, 0.45],
      ].forEach(([lx, ly, rx, ry, rot]) => {
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(rot);
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      });
      // Delicate blossoms
      [
        [-3, -7],
        [6, -13],
      ].forEach(([fx, fy]) => {
        ctx.beginPath();
        ctx.arc(fx, fy, 3.2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(fx, fy, 1.0, 0, Math.PI * 2);
        ctx.fill();
      });
      break;
    }

    case 'world_map_outline': {
      // Hairline monoline minimalist world map silhouette (Ali e Dan)
      ctx.lineWidth *= 0.65;
      ctx.globalAlpha *= 0.78;
      // Americas
      ctx.beginPath();
      ctx.moveTo(-42, -12);
      ctx.lineTo(-34, -16);
      ctx.lineTo(-24, -14);
      ctx.lineTo(-22, -6);
      ctx.lineTo(-27, 0);
      ctx.lineTo(-24, 4);
      ctx.lineTo(-17, 7);
      ctx.lineTo(-15, 14);
      ctx.lineTo(-20, 23);
      ctx.lineTo(-24, 15);
      ctx.lineTo(-28, 6);
      ctx.lineTo(-34, -2);
      ctx.lineTo(-39, -6);
      ctx.closePath();
      ctx.stroke();
      // Europe & Africa
      ctx.beginPath();
      ctx.moveTo(-6, -14);
      ctx.lineTo(6, -16);
      ctx.lineTo(14, -10);
      ctx.lineTo(10, -3);
      ctx.lineTo(16, 4);
      ctx.lineTo(11, 16);
      ctx.lineTo(4, 19);
      ctx.lineTo(1, 8);
      ctx.lineTo(-6, 1);
      ctx.lineTo(-4, -8);
      ctx.closePath();
      ctx.stroke();
      // Asia & Australia
      ctx.beginPath();
      ctx.moveTo(14, -14);
      ctx.lineTo(32, -15);
      ctx.lineTo(42, -8);
      ctx.lineTo(36, 0);
      ctx.lineTo(28, 3);
      ctx.lineTo(20, 1);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(34, 13, 6.5, 4.2, -0.15, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }

    case 'peony_line_art': {
      // Delicate inked peony / wild rose blossom (Angelina)
      ctx.lineWidth *= 0.85;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.save();
        ctx.rotate(a);
        ctx.beginPath();
        ctx.moveTo(0, -3);
        ctx.bezierCurveTo(6, -10, 5, -18, 0, -17);
        ctx.bezierCurveTo(-5, -18, -6, -10, 0, -3);
        ctx.stroke();
        ctx.restore();
      }
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + 0.3;
        ctx.save();
        ctx.rotate(a);
        ctx.beginPath();
        ctx.arc(0, -6.5, 4, Math.PI, 0);
        ctx.stroke();
        ctx.restore();
      }
      ctx.beginPath();
      ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'starburst_constellation': {
      // Radiant 12-point starburst + scattered 4-point twinkles (bernardo)
      const drawStar = (sx: number, sy: number, rOut: number, rIn: number, pts: number) => {
        ctx.beginPath();
        for (let i = 0; i < pts * 2; i++) {
          const r = i % 2 === 0 ? rOut : rIn;
          const a = (i * Math.PI) / pts - Math.PI / 2;
          const x = sx + Math.cos(a) * r;
          const y = sy + Math.sin(a) * r;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fill();
      };
      drawStar(0, 0, 14, 3.2, 12);
      drawStar(-26, -8, 4.2, 1.4, 8);
      drawStar(25, -10, 4.6, 1.5, 8);
      drawStar(-19, 10, 3.2, 0.9, 4);
      drawStar(22, 8, 4.8, 1.1, 4);
      drawStar(0, 20, 3.2, 1.0, 8);
      [
        [-14, -14],
        [14, -15],
        [-30, 5],
        [32, -2],
        [-8, 15],
        [12, 16],
      ].forEach(([dx, dy]) => {
        ctx.beginPath();
        ctx.arc(dx, dy, 1.1, 0, Math.PI * 2);
        ctx.fill();
      });
      break;
    }

    case 'palm_seagulls': {
      // Triple coastal palm cluster + flying seagulls (amanda e felipe)
      const drawPalm = (tx: number, ty: number, scale: number, lean: number) => {
        ctx.save();
        ctx.translate(tx, ty);
        ctx.scale(scale, scale);
        ctx.beginPath();
        ctx.moveTo(0, 16);
        ctx.quadraticCurveTo(lean * 0.4, 0, lean, -14);
        ctx.lineWidth = 1.9;
        ctx.stroke();
        ctx.lineWidth = 1.15;
        [-2.4, -1.7, -0.9, -0.2, 0.5, 1.2, 1.9].forEach((a) => {
          ctx.beginPath();
          ctx.moveTo(lean, -14);
          ctx.quadraticCurveTo(
            lean + Math.cos(a) * 10,
            -14 + Math.sin(a) * 6 - 3,
            lean + Math.cos(a) * 17,
            -14 + Math.sin(a) * 11 + 2
          );
          ctx.stroke();
        });
        ctx.restore();
      };
      drawPalm(-4, 4, 0.95, -5);
      drawPalm(2, 4, 1.05, 1);
      drawPalm(7, 4, 0.88, 7);
      // Soaring seagulls
      const birds: [number, number, number][] = [
        [-28, -12, 0.7],
        [28, -6, 0.85],
        [20, 12, 1.1],
        [-22, 14, 0.65],
      ];
      birds.forEach(([bx, by, bs]) => {
        ctx.save();
        ctx.translate(bx, by);
        ctx.scale(bs, bs);
        ctx.beginPath();
        ctx.moveTo(-7, 1);
        ctx.quadraticCurveTo(-3, -4, 0, 1);
        ctx.quadraticCurveTo(3, -4, 7, 1);
        ctx.stroke();
        ctx.restore();
      });
      break;
    }

    case 'tree_of_life': {
      // Fine-art canopy tree + drifting leaves (TEODORO)
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-18, 20);
      ctx.quadraticCurveTo(-2, 17, 18, 20);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-4, 19);
      ctx.quadraticCurveTo(-2, 6, -6, -1);
      ctx.moveTo(4, 19);
      ctx.quadraticCurveTo(2, 6, 7, -1);
      ctx.stroke();
      // Lacy canopy crown
      const puffs: [number, number, number][] = [
        [0, -10, 13],
        [-14, -6, 9],
        [14, -6, 9],
        [-21, 1, 7],
        [21, 1, 7],
        [-9, -15, 8],
        [9, -15, 8],
        [0, -19, 7],
      ];
      puffs.forEach(([px, py, pr]) => {
        ctx.globalAlpha = 0.25;
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.9;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.stroke();
      });
      ctx.globalAlpha = 0.85;
      [
        [-34, -8],
        [-28, 12],
        [28, -14],
        [33, 8],
        [20, 18],
        [-18, 16],
      ].forEach(([dx, dy]) => {
        ctx.save();
        ctx.translate(dx, dy);
        ctx.rotate(dx * 0.05);
        ctx.beginPath();
        ctx.ellipse(0, 0, 2.2, 1.0, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
      break;
    }

    case 'rose_cluster_fine': {
      // Delicate monochrome botanical rose ink cluster (MARY & ANTONIO)
      ctx.lineWidth *= 0.82;
      const drawInkRose = (rx: number, ry: number, r: number) => {
        ctx.beginPath();
        ctx.arc(rx, ry, r, 0, Math.PI * 2);
        ctx.stroke();
        for (let k = 0; k < 5; k++) {
          const a = (k / 5) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(rx + Math.cos(a) * r * 0.34, ry + Math.sin(a) * r * 0.34, r * 0.48, a - 1, a + 1.2);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(rx, ry, r * 0.25, 0, Math.PI * 1.8);
        ctx.stroke();
      };
      drawInkRose(0, -1, 8.2);
      drawInkRose(-12, -5, 5.8);
      drawInkRose(12, -3, 5.5);
      [
        [-16, 7, 6.2, 2.4, -0.7],
        [-6, 12, 5.8, 2.2, -1.2],
        [7, 11, 5.8, 2.2, 1.1],
        [16, 6, 5.6, 2.1, 0.7],
        [-3, -15, 5.5, 2.1, -0.4],
        [8, -14, 5.2, 2.0, 0.45],
      ].forEach(([lx, ly, rx, ry, rot]) => {
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(rot);
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      });
      break;
    }

    case 'butterflies_drift': {
      // Scattered delicate fluttering butterflies (ANTONELLA / Stella)
      const flies: [number, number, number, number][] = [
        [-28, -4, 0.72, -0.35],
        [-8, -12, 0.56, 0.25],
        [14, -7, 0.85, 0.32],
        [30, 6, 0.62, -0.22],
        [-14, 12, 0.54, -0.4],
      ];
      flies.forEach(([fx, fy, fs, rot]) => {
        ctx.save();
        ctx.translate(fx, fy);
        ctx.rotate(rot);
        ctx.scale(fs, fs);
        ctx.beginPath();
        ctx.ellipse(-4, -3, 5, 3.2, -0.5, 0, Math.PI * 2);
        ctx.ellipse(4, -3, 5, 3.2, 0.5, 0, Math.PI * 2);
        ctx.ellipse(-3, 3, 3.2, 2.2, 0.4, 0, Math.PI * 2);
        ctx.ellipse(3, 3, 3.2, 2.2, -0.4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      });
      break;
    }

    case 'wheat_sparkles': {
      // Tall golden wheat sprigs + diamond sparkles (Sophia 15 anos)
      const drawWheat = (x0: number, y0: number, x1: number, y1: number) => {
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
        for (let i = 2; i <= 8; i++) {
          const t = i / 9;
          const px = x0 + (x1 - x0) * t;
          const py = y0 + (y1 - y0) * t;
          const ang = Math.atan2(y1 - y0, x1 - x0);
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(ang);
          ctx.beginPath();
          ctx.ellipse(0, -3.2, 3.4, 1.3, -0.55, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(0, 3.2, 3.4, 1.3, 0.55, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      };
      drawWheat(-12, 20, -2, -18);
      drawWheat(-10, 20, 18, -16);
      // Diamond sparkles
      [
        [-22, -4, 3.4],
        [24, 6, 4.0],
        [2, -19, 2.4],
        [-28, 12, 2.0],
      ].forEach(([dx, dy, dr]) => {
        ctx.beginPath();
        ctx.moveTo(dx, dy - dr);
        ctx.lineTo(dx + dr * 0.65, dy);
        ctx.lineTo(dx, dy + dr);
        ctx.lineTo(dx - dr * 0.65, dy);
        ctx.closePath();
        ctx.fill();
      });
      break;
    }

    case 'travel_trio_icons': {
      // Minimal monoline heart · mountain · umbrella trio (Carolina e Humberto)
      // Heart
      ctx.beginPath();
      ctx.moveTo(-28, 5);
      ctx.bezierCurveTo(-36, -1, -36, -9, -31, -9);
      ctx.bezierCurveTo(-29, -9, -28, -6, -28, -5);
      ctx.bezierCurveTo(-28, -6, -27, -9, -25, -9);
      ctx.bezierCurveTo(-20, -9, -20, -1, -28, 5);
      ctx.stroke();
      // Mountain
      ctx.beginPath();
      ctx.moveTo(-12, 6);
      ctx.lineTo(-4, -9);
      ctx.lineTo(2, 0);
      ctx.lineTo(7, -6);
      ctx.lineTo(13, 6);
      ctx.closePath();
      ctx.stroke();
      // Umbrella
      ctx.beginPath();
      ctx.arc(28, -1, 9, Math.PI, 0);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(28, -1);
      ctx.lineTo(28, 6);
      ctx.arc(26, 6, 2, 0, Math.PI);
      ctx.stroke();
      break;
    }

    case 'hot_air_balloon': {
      // Vintage striped hot air balloon & soft clouds (O LAR DO JOÃO PEDRO)
      ctx.lineWidth *= 0.9;
      ctx.beginPath();
      ctx.arc(0, -6, 15, Math.PI * 0.95, Math.PI * 2.05);
      ctx.quadraticCurveTo(13, 6, 5, 13);
      ctx.lineTo(-5, 13);
      ctx.quadraticCurveTo(-13, 6, -15, -4);
      ctx.closePath();
      ctx.stroke();
      // Vertical stripes
      ctx.beginPath();
      ctx.ellipse(0, -4, 7.5, 16, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-15, -4);
      ctx.lineTo(15, -4);
      ctx.stroke();
      // Basket ropes & basket
      ctx.beginPath();
      ctx.moveTo(-5, 13);
      ctx.lineTo(-3.5, 18);
      ctx.moveTo(5, 13);
      ctx.lineTo(3.5, 18);
      ctx.stroke();
      ctx.strokeRect(-4, 18, 8, 5);
      // Flanking cloud wisps
      ctx.beginPath();
      ctx.arc(-26, 4, 6, Math.PI, 0);
      ctx.arc(-19, 3, 5, Math.PI * 1.1, Math.PI * 1.85);
      ctx.moveTo(19, 3);
      ctx.arc(21, 3, 5, Math.PI * 1.1, 0);
      ctx.arc(29, 5, 6, Math.PI, 0);
      ctx.stroke();
      break;
    }

    case 'monstera_waves': {
      // Twin monstera leaves + coastal ribbon waves (sara e joel)
      [-1, 1].forEach((dir) => {
        ctx.save();
        ctx.scale(dir, 1);
        ctx.beginPath();
        ctx.moveTo(2, 10);
        ctx.bezierCurveTo(6, -12, 22, -14, 18, 4);
        ctx.quadraticCurveTo(10, 12, 2, 10);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(3, 8);
        ctx.lineTo(14, -4);
        ctx.stroke();
        ctx.restore();
      });
      // Flowing waves underneath
      ctx.beginPath();
      ctx.moveTo(-36, 14);
      ctx.bezierCurveTo(-18, 8, -10, 20, 0, 14);
      ctx.bezierCurveTo(10, 8, 18, 20, 36, 14);
      ctx.stroke();
      break;
    }

    case 'vintage_key': {
      // Ornate horizontal vintage key (24 HORAS FAMÍLIA KREULICHS)
      ctx.beginPath();
      ctx.arc(-24, 0, 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-24, 0, 3.6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-16, 0);
      ctx.lineTo(28, 0);
      ctx.moveTo(18, 0);
      ctx.lineTo(18, 7);
      ctx.moveTo(24, 0);
      ctx.lineTo(24, 9);
      ctx.moveTo(28, 0);
      ctx.lineTo(28, 6);
      ctx.stroke();
      break;
    }

    case 'twin_leaves_crest': {
      // Symmetrical twin veined leaf emblem (Gael e Dante)
      [-1, 1].forEach((dir) => {
        ctx.save();
        ctx.scale(dir, 1);
        ctx.beginPath();
        ctx.moveTo(1, 14);
        ctx.quadraticCurveTo(16, 2, 14, -14);
        ctx.quadraticCurveTo(0, -4, 1, 14);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(1, 12);
        ctx.lineTo(11, -8);
        ctx.stroke();
        ctx.restore();
      });
      break;
    }

    case 'cactus_lightbulb': {
      // Glowing lightbulb with minimalist cactus inside (Dê & Jon)
      ctx.beginPath();
      ctx.arc(0, -4, 13, Math.PI * 0.78, Math.PI * 2.22);
      ctx.quadraticCurveTo(8, 9, 6, 14);
      ctx.lineTo(-6, 14);
      ctx.quadraticCurveTo(-8, 9, -10.5, 4);
      ctx.stroke();
      // Bulb screw base
      ctx.beginPath();
      ctx.moveTo(-5, 17);
      ctx.lineTo(5, 17);
      ctx.moveTo(-4, 20);
      ctx.lineTo(4, 20);
      ctx.stroke();
      // Cactus inside
      ctx.beginPath();
      ctx.moveTo(-2, 13);
      ctx.lineTo(-2, -6);
      ctx.arc(0, -6, 2, Math.PI, 0);
      ctx.lineTo(2, 13);
      ctx.moveTo(-2, 3);
      ctx.lineTo(-6, 3);
      ctx.lineTo(-6, -2);
      ctx.moveTo(2, 1);
      ctx.lineTo(6, 1);
      ctx.lineTo(6, -5);
      ctx.stroke();
      // Starburst rays
      [-2.6, -2.0, -1.5, -1.0, -0.5].forEach((a) => {
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 17, -4 + Math.sin(a) * 17);
        ctx.lineTo(Math.cos(a) * 23, -4 + Math.sin(a) * 23);
        ctx.stroke();
      });
      break;
    }

    case 'lighthouse_banner': {
      // Coastal monoline lighthouse + curved banner ribbon (KATIUCE & ADRIAN)
      ctx.beginPath();
      ctx.moveTo(-6, 12);
      ctx.lineTo(-4, -8);
      ctx.lineTo(4, -8);
      ctx.lineTo(6, 12);
      ctx.stroke();
      ctx.strokeRect(-5, -12, 10, 4);
      ctx.beginPath();
      ctx.moveTo(-5, -12);
      ctx.lineTo(0, -18);
      ctx.lineTo(5, -12);
      ctx.stroke();
      // Door
      ctx.beginPath();
      ctx.arc(0, 2, 1.8, Math.PI, 0);
      ctx.lineTo(1.8, 6);
      ctx.lineTo(-1.8, 6);
      ctx.closePath();
      ctx.stroke();
      // Curved banner ribbon at base
      ctx.beginPath();
      ctx.moveTo(-22, 8);
      ctx.quadraticCurveTo(0, 22, 22, 8);
      ctx.lineTo(18, 13);
      ctx.quadraticCurveTo(0, 26, -18, 13);
      ctx.closePath();
      ctx.stroke();
      // Double horizon lines
      ctx.beginPath();
      ctx.moveTo(-36, -2);
      ctx.lineTo(-14, -2);
      ctx.moveTo(-32, 3);
      ctx.lineTo(-16, 3);
      ctx.moveTo(14, -2);
      ctx.lineTo(36, -2);
      ctx.moveTo(16, 3);
      ctx.lineTo(32, 3);
      ctx.stroke();
      break;
    }

    case 'mountain_trio': {
      // Crisp geometric triple mountain line peaks (Isabella e Hugo)
      ctx.beginPath();
      ctx.moveTo(-40, 12);
      ctx.lineTo(40, 12);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-30, 12);
      ctx.lineTo(-14, -12);
      ctx.lineTo(0, 12);
      ctx.moveTo(-10, 4);
      ctx.lineTo(2, -16);
      ctx.lineTo(18, 12);
      ctx.moveTo(12, 5);
      ctx.lineTo(22, -6);
      ctx.lineTo(33, 12);
      ctx.stroke();
      break;
    }

    case 'yarn_heart': {
      // Terracotta yarn-ball heart with unraveling thread (Laura)
      ctx.save();
      ctx.strokeStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, 14);
      ctx.bezierCurveTo(-22, 0, -20, -22, -7, -20);
      ctx.bezierCurveTo(-2, -19, 0, -14, 0, -13);
      ctx.bezierCurveTo(0, -14, 2, -19, 7, -20);
      ctx.bezierCurveTo(20, -22, 22, 0, 0, 14);
      ctx.closePath();
      ctx.stroke();
      ctx.clip();
      // Yarn strand criss-cross lines
      ctx.lineWidth *= 0.85;
      for (let i = -20; i <= 20; i += 5.5) {
        ctx.beginPath();
        ctx.moveTo(i - 10, -22);
        ctx.lineTo(i + 14, 16);
        ctx.moveTo(i + 12, -22);
        ctx.lineTo(i - 12, 16);
        ctx.stroke();
      }
      ctx.restore();
      // Unraveling trailing curl
      ctx.beginPath();
      ctx.moveTo(-4, 12);
      ctx.bezierCurveTo(-18, 14, -18, 22, -4, 24);
      ctx.bezierCurveTo(4, 25, 2, 29, -2, 27);
      ctx.stroke();
      break;
    }

    case 'copperplate_flourish': {
      // Symmetrical Spencerian calligraphic cartouche flourish (barbara & henrique)
      ctx.lineWidth *= 0.9;
      ctx.beginPath();
      ctx.moveTo(-40, 2);
      ctx.bezierCurveTo(-26, -12, -10, 14, 0, 0);
      ctx.bezierCurveTo(10, -14, 26, 12, 40, 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-26, 10);
      ctx.bezierCurveTo(-12, 2, 12, 2, 26, 10);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-40, 2, 1.8, 0, Math.PI * 2);
      ctx.arc(40, 2, 1.8, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'lotus_blossom_color': {
      // Luminous blush/pink watercolor lotus blossom (Larissa)
      const petals: [number, number, number, string][] = [
        [0, -1.0, 1.0, '#F5C4D2'],
        [-0.45, -0.8, 0.9, '#EBA9BC'],
        [0.45, -0.8, 0.9, '#EBA9BC'],
        [-0.9, -0.45, 0.78, '#DF8CA5'],
        [0.9, -0.45, 0.78, '#DF8CA5'],
      ];
      petals.forEach(([rot, , sc, col]) => {
        ctx.save();
        ctx.translate(0, 10);
        ctx.rotate(rot);
        ctx.scale(sc, sc);
        ctx.fillStyle = col;
        ctx.globalAlpha = 0.88;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(8, -8, 8, -22, 0, -28);
        ctx.bezierCurveTo(-8, -22, -8, -8, 0, 0);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.lineWidth = 0.6;
        ctx.stroke();
        ctx.restore();
      });
      ctx.fillStyle = '#E8C56E';
      ctx.beginPath();
      ctx.ellipse(0, 6, 4.5, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'birds_horizon': {
      // Delicate silhouettes of soaring birds (liz)
      [
        [-28, -6, 0.85],
        [-14, 8, 0.65],
        [4, -12, 0.75],
        [24, -3, 1.05],
        [34, 10, 0.6],
      ].forEach(([bx, by, bs]) => {
        ctx.save();
        ctx.translate(bx, by);
        ctx.scale(bs, bs);
        ctx.beginPath();
        ctx.moveTo(-8, 2);
        ctx.quadraticCurveTo(-3, -5, 0, 1);
        ctx.quadraticCurveTo(3, -5, 8, 2);
        ctx.stroke();
        ctx.restore();
      });
      break;
    }

    case 'botanical_vine_bloom': {
      // Scrolled vine + detailed lotus-like bloom (Melina)
      ctx.lineWidth *= 0.85;
      ctx.beginPath();
      ctx.moveTo(-18, 18);
      ctx.bezierCurveTo(-8, 2, 12, -2, 22, -12);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-6, 6);
      ctx.bezierCurveTo(-22, 4, -26, -12, -18, -16);
      ctx.bezierCurveTo(-12, -10, -10, 0, -6, 6);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(2, 2);
      ctx.bezierCurveTo(16, 8, 24, 16, 16, 18);
      ctx.bezierCurveTo(6, 14, 2, 6, 2, 2);
      ctx.stroke();
      // Right blooming petals
      ctx.save();
      ctx.translate(22, -12);
      ctx.rotate(0.5);
      for (let i = -2; i <= 2; i++) {
        ctx.save();
        ctx.rotate(i * 0.34);
        ctx.beginPath();
        ctx.ellipse(0, -6, 2.5, 6.2, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
      break;
    }

    case 'pastel_bow': {
      // Delicate pastel ribbon bow (ANA LILA)
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-14, -12, -22, 2, -6, 4);
      ctx.closePath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(14, -12, 22, 2, 6, 4);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-3, 3);
      ctx.quadraticCurveTo(-8, 12, -14, 16);
      ctx.moveTo(3, 3);
      ctx.quadraticCurveTo(8, 12, 14, 16);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 1, 2.8, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }
  ctx.restore();
}

/**
 * Draws text curved cleanly along a circular arc (used in Circular Seal covers like
 * Grazielli & Gabriel / Laís & Daniel / Ana & Tiago).
 */
export function drawCircularTextOnCanvas(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  cy: number,
  radius: number,
  startAngle: number,
  angleSpread: number,
  clockwise = true
) {
  const chars = Array.from(String(text || '').trim());
  if (chars.length === 0) return;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const step = chars.length > 1 ? angleSpread / (chars.length - 1) : 0;
  chars.forEach((ch, idx) => {
    const angle = clockwise ? startAngle + idx * step : startAngle - idx * step;
    const x = cx + Math.cos(angle) * radius;
    const y = cy + Math.sin(angle) * radius;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle + (clockwise ? Math.PI / 2 : -Math.PI / 2));
    ctx.fillText(ch, 0, 0);
    ctx.restore();
  });
  ctx.restore();
}

/**
 * Curated Gallery Cover editorial presets (adds 12 distinct Celso Modeneze-inspired styles
 * directly into the public gallery cover customizer without touching legacy layouts).
 */
export interface GalleryEditorialPreset {
  id: string;
  label: string;
  shortDesc: string;
  category: EditorialCategory;
  titleFont: string;
  eyebrowFont: string;
  defaultEyebrow: string;
  defaultOverlay: number;
  ornamentId: EditorialOrnamentId;
  uppercase?: boolean;
  italic?: boolean;
  titleDesk: number;
  titleMob: number;
}

export const GALLERY_EDITORIAL_PRESETS: GalleryEditorialPreset[] = [
  {
    id: 'revista_empilhada',
    label: 'Revista Empilhada',
    shortDesc: 'Duas linhas altas estilo Frida / David',
    category: 'editorial',
    titleFont: 'Bodoni Moda',
    eyebrowFont: 'Montserrat',
    defaultEyebrow: 'THE WEDDING · EDIÇÃO EDITORIAL',
    defaultOverlay: 28,
    ornamentId: 'none',
    uppercase: true,
    titleDesk: 92,
    titleMob: 48,
  },
  {
    id: 'vertical_monolith',
    label: 'Coluna Vertical',
    shortDesc: 'Tipografia empilhada estilo Gabi / Teo',
    category: 'editorial',
    titleFont: 'Bodoni Moda',
    eyebrowFont: 'Montserrat',
    defaultEyebrow: 'PRÉ-WEDDING',
    defaultOverlay: 30,
    ornamentId: 'none',
    uppercase: true,
    titleDesk: 78,
    titleMob: 46,
  },
  {
    id: 'caligrafia_botanica',
    label: 'Caligrafia Botânica',
    shortDesc: 'Script fluido + ramo delicado',
    category: 'romantico',
    titleFont: 'Great Vibes',
    eyebrowFont: 'Montserrat',
    defaultEyebrow: 'NOSSO CASAMENTO',
    defaultOverlay: 24,
    ornamentId: 'botanical_sprig',
    titleDesk: 88,
    titleMob: 48,
  },
  {
    id: 'vinhedo_editorial',
    label: 'Vinhedo & Vale',
    shortDesc: 'Traço minimalista de montanhas + serifada',
    category: 'romantico',
    titleFont: 'Cormorant Garamond',
    eyebrowFont: 'Montserrat',
    defaultEyebrow: 'DESTINATION WEDDING',
    defaultOverlay: 20,
    ornamentId: 'vineyard_sketch',
    uppercase: true,
    titleDesk: 54,
    titleMob: 30,
  },
  {
    id: 'selo_circular',
    label: 'Selo Circular',
    shortDesc: 'Texto em arco + monograma central',
    category: 'monograma',
    titleFont: 'Cormorant Garamond',
    eyebrowFont: 'Montserrat',
    defaultEyebrow: 'NOSSO CASAMENTO',
    defaultOverlay: 32,
    ornamentId: 'wreath_arcs',
    titleDesk: 62,
    titleMob: 38,
  },
  {
    id: 'brasao_diamante',
    label: 'Brasão Diamante',
    shortDesc: 'Losango fino editorial + iniciais',
    category: 'monograma',
    titleFont: 'Cinzel',
    eyebrowFont: 'Montserrat',
    defaultEyebrow: 'HISTÓRIA DE AMOR',
    defaultOverlay: 28,
    ornamentId: 'diamond_crest',
    uppercase: true,
    titleDesk: 56,
    titleMob: 32,
  },
  {
    id: 'faixa_kicker',
    label: 'Etiqueta Editorial',
    shortDesc: 'Tarja escura minimalista estilo The Wedding',
    category: 'editorial',
    titleFont: 'Playfair Display',
    eyebrowFont: 'Montserrat',
    defaultEyebrow: 'THE WEDDING',
    defaultOverlay: 26,
    ornamentId: 'none',
    titleDesk: 66,
    titleMob: 36,
  },
  {
    id: 'coracao_swash',
    label: 'Script Coração',
    shortDesc: 'Assinatura romântica + coração em traço fino',
    category: 'romantico',
    titleFont: 'Allura',
    eyebrowFont: 'Montserrat',
    defaultEyebrow: 'ENSAIO ROMÂNTICO',
    defaultOverlay: 24,
    ornamentId: 'heart_swash',
    titleDesk: 88,
    titleMob: 50,
  },
  {
    id: 'contorno_destino',
    label: 'Contorno Vazado',
    shortDesc: 'Display vazado de impacto editorial',
    category: 'viagem',
    titleFont: 'Bodoni Moda',
    eyebrowFont: 'Montserrat',
    defaultEyebrow: 'DESTINATION',
    defaultOverlay: 30,
    ornamentId: 'none',
    uppercase: true,
    titleDesk: 96,
    titleMob: 48,
  },
  {
    id: 'coroa_floral',
    label: 'Coroa Floral',
    shortDesc: 'Guirlanda delicada estilo Catarina / Família',
    category: 'familia',
    titleFont: 'Pinyon Script',
    eyebrowFont: 'Montserrat',
    defaultEyebrow: 'DOCE ESPERA',
    defaultOverlay: 20,
    ornamentId: 'floral_crown',
    titleDesk: 86,
    titleMob: 48,
  },
  {
    id: 'passaro_poetico',
    label: 'Pássaro & Script',
    shortDesc: 'Traço minimalista de pássaro sobre script',
    category: 'familia',
    titleFont: 'Parisienne',
    eyebrowFont: 'Montserrat',
    defaultEyebrow: 'ENSAIO AUTORAL',
    defaultOverlay: 22,
    ornamentId: 'perched_bird',
    titleDesk: 80,
    titleMob: 46,
  },
  {
    id: 'selo_praia',
    label: 'Selo Litoral',
    shortDesc: 'Anéis náuticos com sol e ondas',
    category: 'viagem',
    titleFont: 'Oswald',
    eyebrowFont: 'Montserrat',
    defaultEyebrow: 'PRÉ-WEDDING · PRAIA',
    defaultOverlay: 26,
    ornamentId: 'wave_rings',
    uppercase: true,
    titleDesk: 68,
    titleMob: 38,
  },
  // === Bespoke Reference Collection (Gallery + Album 1:1) ===
  {
    id: 'mariana_bouquet_cover',
    label: 'Mariana · Buquê Editorial',
    shortDesc: 'Serifa ultra-fina dourada + buquê floral central + ligadura',
    category: 'romantico',
    titleFont: 'Italiana',
    eyebrowFont: 'Cormorant Garamond',
    defaultEyebrow: 'the wedding',
    defaultOverlay: 10,
    ornamentId: 'mariana_bouquet',
    uppercase: true,
    titleDesk: 62,
    titleMob: 32,
  },
  {
    id: 'nicole_swash',
    label: 'Swash Condensado',
    shortDesc: 'Tipografia alta com curvas fluidas estilo Nicole & Rafael',
    category: 'romantico',
    titleFont: 'Tangerine',
    eyebrowFont: 'Montserrat',
    defaultEyebrow: 'NOSSO CASAMENTO',
    defaultOverlay: 18,
    ornamentId: 'none',
    titleDesk: 92,
    titleMob: 54,
  },
  {
    id: 'estela_lavender',
    label: 'Caligrafia & Lavanda',
    shortDesc: 'Assinatura entrelaçada + raminho fino estilo Estela',
    category: 'familia',
    titleFont: 'WindSong',
    eyebrowFont: 'Tenor Sans',
    defaultEyebrow: 'doce espera',
    defaultOverlay: 16,
    ornamentId: 'lavender_wildflower',
    titleDesk: 82,
    titleMob: 48,
  },
  {
    id: 'gabriela_olive',
    label: 'Toscana & Oliveira',
    shortDesc: 'Romanas finas + ramo de oliveira estilo Gabriela & Henrique',
    category: 'romantico',
    titleFont: 'Italiana',
    eyebrowFont: 'Cormorant Garamond',
    defaultEyebrow: 'Toscana · Itália',
    defaultOverlay: 14,
    ornamentId: 'olive_branch_sprig',
    uppercase: true,
    titleDesk: 58,
    titleMob: 30,
  },
  {
    id: 'ana_daniel_split',
    label: 'Ramo Central Split',
    shortDesc: 'Assinatura ultrafina dividida por ramo botânico',
    category: 'romantico',
    titleFont: 'Herr Von Muellerhoff',
    eyebrowFont: 'Tenor Sans',
    defaultEyebrow: 'NOSSO CASAMENTO',
    defaultOverlay: 16,
    ornamentId: 'citrus_center_branch',
    titleDesk: 96,
    titleMob: 52,
  },
  {
    id: 'ali_dan_mapa',
    label: 'Mapa Mundi Linear',
    shortDesc: 'Mapa mundi em traço fino + caligrafia fluida de viagem',
    category: 'viagem',
    titleFont: 'Allura',
    eyebrowFont: 'Tenor Sans',
    defaultEyebrow: 'DESTINATION WEDDING',
    defaultOverlay: 24,
    ornamentId: 'world_map_outline',
    titleDesk: 82,
    titleMob: 46,
  },
  {
    id: 'bernardo_starburst',
    label: 'Estrela & Retro Serif',
    shortDesc: 'Serifa retrô encorpada + constelação de estrelas',
    category: 'familia',
    titleFont: 'Fraunces',
    eyebrowFont: 'Montserrat',
    defaultEyebrow: 'DOCE ESPERA',
    defaultOverlay: 28,
    ornamentId: 'starburst_constellation',
    titleDesk: 84,
    titleMob: 48,
  },
  {
    id: 'amanda_palms',
    label: 'Palmeiras & Gaivotas',
    shortDesc: 'Serifa moderna em degradê + silhuetas de praia',
    category: 'viagem',
    titleFont: 'Fraunces',
    eyebrowFont: 'Tenor Sans',
    defaultEyebrow: 'PRAIA · DESTINATION',
    defaultOverlay: 22,
    ornamentId: 'palm_seagulls',
    titleDesk: 68,
    titleMob: 36,
  },
  {
    id: 'teodoro_tree',
    label: 'Árvore da Vida',
    shortDesc: 'Romanas ornamentadas + copa delicada estilo Teodoro',
    category: 'familia',
    titleFont: 'Cinzel Decorative',
    eyebrowFont: 'Tenor Sans',
    defaultEyebrow: 'DOCE ESPERA',
    defaultOverlay: 28,
    ornamentId: 'tree_of_life',
    uppercase: true,
    titleDesk: 66,
    titleMob: 36,
  },
  {
    id: 'mary_antonio_rose',
    label: 'Buquê de Rosas Ink',
    shortDesc: 'Serifa fina em degradê + buquê de rosas desenhado à mão',
    category: 'romantico',
    titleFont: 'Italiana',
    eyebrowFont: 'Montserrat',
    defaultEyebrow: '— THE — WEDDING',
    defaultOverlay: 18,
    ornamentId: 'rose_cluster_fine',
    uppercase: true,
    titleDesk: 56,
    titleMob: 30,
  },
  {
    id: 'beta_samuel_arch',
    label: 'Arco Botânico Curvo',
    shortDesc: 'Nomes curvados em arco sobre ilustração floral & borboleta',
    category: 'romantico',
    titleFont: 'Cormorant Garamond',
    eyebrowFont: 'Montserrat',
    defaultEyebrow: 'NOSSO CASAMENTO',
    defaultOverlay: 18,
    ornamentId: 'botanical_vine_bloom',
    uppercase: true,
    titleDesk: 52,
    titleMob: 28,
  },
  {
    id: 'sophia_wheat',
    label: 'Trigo & Brilho 15 Anos',
    shortDesc: 'Assinatura solta + ramos de trigo dourado e estrelas',
    category: 'familia',
    titleFont: 'La Belle Aurore',
    eyebrowFont: 'Tenor Sans',
    defaultEyebrow: 'quinze • anos',
    defaultOverlay: 16,
    ornamentId: 'wheat_sparkles',
    titleDesk: 78,
    titleMob: 44,
  },
  {
    id: 'joao_balloon',
    label: 'Balão Vintage',
    shortDesc: 'Cabeçalho em arco + balão de ar quente ilustrado',
    category: 'familia',
    titleFont: 'Italiana',
    eyebrowFont: 'Tenor Sans',
    defaultEyebrow: 'O LAR DO',
    defaultOverlay: 14,
    ornamentId: 'hot_air_balloon',
    uppercase: true,
    titleDesk: 56,
    titleMob: 30,
  },
  {
    id: 'katiuce_lighthouse',
    label: 'Selo Farol Costeiro',
    shortDesc: 'Selo circular com farol em linha fina e faixa curva',
    category: 'viagem',
    titleFont: 'Tenor Sans',
    eyebrowFont: 'Tenor Sans',
    defaultEyebrow: 'THE WEDDING',
    defaultOverlay: 26,
    ornamentId: 'lighthouse_banner',
    uppercase: true,
    titleDesk: 46,
    titleMob: 26,
  },
  {
    id: 'barbara_copperplate',
    label: 'Copperplate Clássico',
    shortDesc: 'Caligrafia inglesa formal + arabesco simétrico',
    category: 'romantico',
    titleFont: 'Mr De Havilland',
    eyebrowFont: 'Montserrat',
    defaultEyebrow: 'NOSSO CASAMENTO',
    defaultOverlay: 28,
    ornamentId: 'copperplate_flourish',
    titleDesk: 92,
    titleMob: 52,
  },
  {
    id: 'fd_chalk_seal',
    label: 'Selo Monograma Giz',
    shortDesc: 'Selo circular duplo estilo carimbo artesanal texturizado',
    category: 'monograma',
    titleFont: 'Cormorant Garamond',
    eyebrowFont: 'Cormorant Garamond',
    defaultEyebrow: 'O CASAMENTO DE',
    defaultOverlay: 24,
    ornamentId: 'citrus_center_branch',
    uppercase: true,
    titleDesk: 68,
    titleMob: 38,
  },
  {
    id: 'isabella_mountains',
    label: 'Montanhas & Brush',
    shortDesc: 'Escrita brush expressiva + trio geométrico de montanhas',
    category: 'viagem',
    titleFont: 'Satisfy',
    eyebrowFont: 'Tenor Sans',
    defaultEyebrow: 'ENSAIO FOTOGRÁFICO',
    defaultOverlay: 22,
    ornamentId: 'mountain_trio',
    titleDesk: 82,
    titleMob: 48,
  },
  {
    id: 'laura_yarn_heart',
    label: 'Coração de Lã Newborn',
    shortDesc: 'Coração em fio de lã + letras altas finas laterais',
    category: 'familia',
    titleFont: 'Amatic SC',
    eyebrowFont: 'Tenor Sans',
    defaultEyebrow: 'NEWBORN',
    defaultOverlay: 12,
    ornamentId: 'yarn_heart',
    uppercase: true,
    titleDesk: 96,
    titleMob: 58,
  },
  {
    id: 'melina_vine',
    label: 'Vinha Botânica Ouro',
    shortDesc: 'Caligrafia volumosa dourada + vinha floral acima',
    category: 'familia',
    titleFont: 'Beau Rivage',
    eyebrowFont: 'Tenor Sans',
    defaultEyebrow: 'DOCE ESPERA E PRIMEIROS DIAS',
    defaultOverlay: 16,
    ornamentId: 'botanical_vine_bloom',
    titleDesk: 92,
    titleMob: 54,
  },
  {
    id: 'larissa_lotus',
    label: 'Lótus Aquarela Rosa',
    shortDesc: 'Flor de lótus em aquarela rosa sobre script branco fino',
    category: 'familia',
    titleFont: 'Petit Formal Script',
    eyebrowFont: 'Cormorant Garamond',
    defaultEyebrow: 'ensaio newborn',
    defaultOverlay: 20,
    ornamentId: 'lotus_blossom_color',
    titleDesk: 72,
    titleMob: 40,
  },
];

export const GALLERY_EDITORIAL_PRESET_MAP: Record<string, GalleryEditorialPreset> =
  Object.fromEntries(GALLERY_EDITORIAL_PRESETS.map((p) => [p.id, p]));
