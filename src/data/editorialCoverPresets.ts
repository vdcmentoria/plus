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
  | 'crescent_star';

export type EditorialCategory =
  | 'editorial'
  | 'romantico'
  | 'monograma'
  | 'familia'
  | 'viagem';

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
];

export const GALLERY_EDITORIAL_PRESET_MAP: Record<string, GalleryEditorialPreset> =
  Object.fromEntries(GALLERY_EDITORIAL_PRESETS.map((p) => [p.id, p]));
