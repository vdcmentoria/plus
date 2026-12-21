import React from 'react';
import {
  EditorialOrnamentId,
  GALLERY_EDITORIAL_PRESET_MAP,
  formatCoverTitleForFont,
  isScriptFontFamily,
  splitEditorialTitle,
  splitVerticalEditorial,
} from '../data/editorialCoverPresets';

/**
 * Crisp inline monoline SVG renderer matching the Canvas 2D ornaments
 * in `editorialCoverPresets.ts` so gallery covers render razor-sharp at any DPI.
 */
export const EditorialOrnamentSvg: React.FC<{
  ornamentId: EditorialOrnamentId;
  className?: string;
  color?: string;
}> = ({ ornamentId, className = 'w-28 h-12', color = 'currentColor' }) => {
  if (!ornamentId || ornamentId === 'none') return null;

  return (
    <svg
      viewBox="-50 -26 100 52"
      fill="none"
      stroke={color}
      strokeWidth={1.35}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {ornamentId === 'vineyard_sketch' && (
        <>
          <path d="M-48 12 Q-24 -10 0 2 Q22 -16 48 10" />
          <path d="M-42 16 Q-10 -2 18 12 Q32 4 46 15" />
          <path d="M-30 13 L-26 5 M-20 10 L-16 2 M-10 10 L-6 2 M0 12 L4 4 M10 14 L14 6 M20 14 L24 6 M30 12 L34 4" strokeOpacity={0.72} strokeWidth={1} />
          <path d="M-13 -13 A8 8 0 0 1 1 -13" strokeOpacity={0.85} />
        </>
      )}

      {ornamentId === 'botanical_sprig' && (
        <>
          <path d="M-38 6 Q0 -10 38 6" />
          <ellipse cx="-26" cy="-4" rx="2.2" ry="5.5" transform="rotate(-38 -26 -4)" />
          <ellipse cx="-14" cy="-7" rx="2.1" ry="5.2" transform="rotate(-24 -14 -7)" />
          <ellipse cx="14" cy="-7" rx="2.1" ry="5.2" transform="rotate(24 14 -7)" />
          <ellipse cx="26" cy="-4" rx="2.2" ry="5.5" transform="rotate(38 26 -4)" />
          <ellipse cx="-18" cy="4" rx="1.9" ry="4.6" transform="rotate(30 -18 4)" />
          <ellipse cx="18" cy="4" rx="1.9" ry="4.6" transform="rotate(-30 18 4)" />
          <circle cx="0" cy="-9" r="2" fill={color} stroke="none" />
        </>
      )}

      {ornamentId === 'floral_crown' && (
        <>
          <path d="M-36 10 Q0 -14 36 10" />
          <circle cx="-18" cy="0" r="2.8" />
          <circle cx="-8" cy="-4" r="3" />
          <circle cx="0" cy="-6" r="4.2" />
          <circle cx="8" cy="-4" r="3" />
          <circle cx="18" cy="0" r="2.8" />
          <circle cx="0" cy="-6" r="1.2" fill={color} stroke="none" />
          <ellipse cx="-28" cy="6" rx="6" ry="2.2" transform="rotate(-28 -28 6)" />
          <ellipse cx="28" cy="6" rx="6" ry="2.2" transform="rotate(28 28 6)" />
        </>
      )}

      {ornamentId === 'wreath_arcs' && (
        <>
          <path d="M-19 -20 A28 28 0 0 0 -19 20" />
          <path d="M19 -20 A28 28 0 0 1 19 20" />
          <ellipse cx="-27" cy="-9" rx="2" ry="4.8" transform="rotate(-32 -27 -9)" />
          <ellipse cx="-30" cy="0" rx="2" ry="4.8" />
          <ellipse cx="-27" cy="9" rx="2" ry="4.8" transform="rotate(32 -27 9)" />
          <ellipse cx="27" cy="-9" rx="2" ry="4.8" transform="rotate(32 27 -9)" />
          <ellipse cx="30" cy="0" rx="2" ry="4.8" />
          <ellipse cx="27" cy="9" rx="2" ry="4.8" transform="rotate(-32 27 9)" />
        </>
      )}

      {ornamentId === 'heart_swash' && (
        <>
          <path d="M-42 2 Q-20 10 -7 -2" />
          <path d="M42 2 Q20 10 7 -2" />
          <path d="M0 7 C-9 1 -9 -8 -4 -8 C-1 -8 0 -5 0 -4 C0 -5 1 -8 4 -8 C9 -8 9 1 0 7 Z" />
        </>
      )}

      {ornamentId === 'tiny_crown' && (
        <>
          <path d="M-14 7 L-17 -6 L-7 1 L0 -10 L7 1 L17 -6 L14 7 Z" />
          <circle cx="-17" cy="-8" r="1.4" fill={color} stroke="none" />
          <circle cx="0" cy="-12" r="1.5" fill={color} stroke="none" />
          <circle cx="17" cy="-8" r="1.4" fill={color} stroke="none" />
        </>
      )}

      {ornamentId === 'sun_flower' && (
        <>
          <circle cx="0" cy="0" r="5.5" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <ellipse key={deg} cx="0" cy="-10.5" rx="2.3" ry="4.2" transform={`rotate(${deg})`} />
          ))}
          <circle cx="0" cy="0" r="1.8" fill={color} stroke="none" />
        </>
      )}

      {ornamentId === 'cloud_arc' && (
        <>
          <path d="M-17 7 C-24 7 -24 -4 -16 -4 C-14 -12 0 -13 4 -5 C14 -6 17 7 9 7 Z" />
          <path d="M25 -10 L25 -2 M21 -6 L29 -6" />
        </>
      )}

      {ornamentId === 'perched_bird' && (
        <>
          <path d="M-28 8 Q0 4 28 9" strokeOpacity={0.85} />
          <path d="M-10 2 Q-2 -12 8 -4 Q13 -8 17 -4 L21 -2 L15 0 Q6 9 -8 6 L-17 10 Z" />
        </>
      )}

      {ornamentId === 'diamond_crest' && (
        <>
          <polygon points="0,-24 24,0 0,24 -24,0" />
          <polygon points="0,-19 19,0 0,19 -19,0" strokeOpacity={0.55} strokeWidth={0.9} />
        </>
      )}

      {ornamentId === 'lotus_crest' && (
        <>
          <path d="M0 -14 Q7 -4 0 8 Q-7 -4 0 -14 Z" />
          <path d="M1 7 Q12 -2 11 -10 Q5 -4 2 4" />
          <path d="M-1 7 Q-12 -2 -11 -10 Q-5 -4 -2 4" />
          <path d="M3 8 Q18 5 19 -2 Q12 -1 5 6" />
          <path d="M-3 8 Q-18 5 -19 -2 Q-12 -1 -5 6" />
          <path d="M-22 11 L22 11" />
        </>
      )}

      {ornamentId === 'compass_rings' && (
        <>
          <circle cx="-8" cy="0" r="16" />
          <circle cx="8" cy="0" r="16" />
          <path d="M-40 0 L-28 0 M28 0 L40 0" strokeOpacity={0.65} />
        </>
      )}

      {ornamentId === 'wave_rings' && (
        <>
          <circle cx="0" cy="0" r="22" />
          <path d="M-7 -6 A7 7 0 0 1 7 -6" />
          <path d="M-14 2 Q-7 -1 0 2 Q7 5 14 2" />
          <path d="M-11 8 Q-5 6 0 8 Q5 10 11 8" />
          <path d="M-7 14 Q0 12 7 14" />
        </>
      )}

      {ornamentId === 'hairline_arrow' && (
        <>
          <path d="M-40 0 L40 0" />
          <path d="M34 -4 L40 0 L34 4" />
          <path d="M-40 -3 L-34 0 L-40 3" />
        </>
      )}

      {ornamentId === 'crescent_star' && (
        <>
          <path d="M6 -10 A11 11 0 1 0 6 10 A8.5 8.5 0 1 1 6 -10 Z" />
          <path d="M16 -10 L16 -2 M12 -6 L20 -6" />
        </>
      )}

      {ornamentId === 'mariana_bouquet' && (
        <g stroke="none">
          {[
            [-14, -10, 3.2, 8.5, -43, '#6F7356'],
            [-19, 2, 2.8, 7.5, -69, '#7D8262'],
            [-12, 12, 2.8, 7.2, -132, '#6F7356'],
            [13, -12, 3.0, 8.2, 40, '#7A7F5F'],
            [19, 0, 2.9, 7.8, 77, '#62674A'],
            [14, 12, 2.8, 7.4, 129, '#7D8262'],
            [-3, -18, 2.2, 7.5, -9, '#9A845C'],
            [6, 17, 2.2, 6.5, 163, '#8A744F'],
            [10, 15, 2.0, 5.8, 135, '#A68D6A'],
            [-9, -15, 2.0, 6.2, -29, '#A68D6A'],
          ].map(([cx, cy, rx, ry, rot, fill], idx) => (
            <ellipse
              key={idx}
              cx={cx as number}
              cy={cy as number}
              rx={rx as number}
              ry={ry as number}
              fill={fill as string}
              transform={`rotate(${rot} ${cx} ${cy})`}
            />
          ))}
          <circle cx="-11" cy="-17" r="2.4" fill="#C9BCA6" />
          <circle cx="4" cy="-19" r="2.2" fill="#8E7A56" />
          <circle cx="-2" cy="20" r="3.4" fill="#8C5B45" />
          <circle cx="12" cy="-16" r="2.0" fill="#E4D8C4" />
          {/* Soft ivory upper rose */}
          <circle cx="-5" cy="-10" r="8.2" fill="#F7F1E5" />
          <circle cx="-5" cy="-10" r="5.6" fill="#E8DDD0" />
          <circle cx="-5" cy="-10" r="3.0" fill="none" stroke="#C4B198" strokeWidth="0.9" />
          <circle cx="-5" cy="-10" r="1.2" fill="#C4B198" />
          {/* Secondary cream bud */}
          <circle cx="7" cy="-8" r="5.8" fill="#EFE6D7" />
          <circle cx="7" cy="-8" r="3.6" fill="#DDD0BD" />
          <circle cx="7" cy="-8" r="1.1" fill="#B89E82" />
          {/* Deep espresso-burgundy focal rose */}
          <circle cx="9" cy="2" r="9.6" fill="#5A3229" />
          <circle cx="9" cy="2" r="6.8" fill="#4A241E" />
          <path d="M5 1 A4.2 4.2 0 1 1 12 4.5" fill="none" stroke="#2A120E" strokeWidth="0.9" />
          <circle cx="9" cy="2" r="1.5" fill="#2A120E" />
          {/* Large luminous ivory garden rose */}
          <circle cx="-7" cy="5" r="10.6" fill="#FAF6EE" />
          <circle cx="-7" cy="5" r="7.4" fill="#ECE4D8" />
          <path d="M-11.2 4 A4.5 4.5 0 1 1 -3.8 7.5" fill="none" stroke="#CFC3B0" strokeWidth="0.95" />
          <circle cx="-7" cy="5" r="1.5" fill="#CFC3B0" />
        </g>
      )}

      {ornamentId === 'olive_branch_sprig' && (
        <g transform="rotate(-26)">
          <path d="M-40 2 Q-4 -2 42 0" />
          <path d="M-12 0 Q4 -10 20 -14 M4 0 Q18 9 32 12" />
          {[
            [-28, -5, 8.5, 2.1, -28],
            [-16, -9, 9.5, 2.2, -20],
            [-4, -12, 9.0, 2.0, -14],
            [8, -14, 9.0, 2.1, -10],
            [24, -14, 8.5, 1.9, -6],
            [34, -2, 9.5, 2.2, 5],
            [-20, 6, 8.5, 2.0, 26],
            [-6, 7, 8.5, 2.0, 32],
            [14, 8, 9.2, 2.1, 24],
            [28, 12, 8.0, 1.9, 17],
          ].map(([cx, cy, rx, ry, rot], idx) => (
            <ellipse
              key={idx}
              cx={cx}
              cy={cy}
              rx={rx}
              ry={ry}
              fill={color}
              fillOpacity={0.72}
              stroke={color}
              strokeWidth={0.65}
              transform={`rotate(${rot} ${cx} ${cy})`}
            />
          ))}
          <ellipse cx="-9" cy="-3" rx="2.8" ry="3.6" fill={color} stroke="none" transform="rotate(14 -9 -3)" />
          <ellipse cx="6" cy="3" rx="2.8" ry="3.6" fill={color} stroke="none" transform="rotate(14 6 3)" />
          <ellipse cx="17" cy="-6" rx="2.8" ry="3.6" fill={color} stroke="none" transform="rotate(14 17 -6)" />
        </g>
      )}

      {ornamentId === 'lavender_wildflower' && (
        <g strokeWidth={1.05}>
          <path d="M-4 20 Q-14 4 -28 -14 M-2 22 Q-4 0 -4 -22 M4 22 Q18 4 28 -16" />
          {[
            [-10, 11, -55], [-16, 3, -55], [-21, -5, -55], [-25, -10, -55],
            [-3, 10, -90], [-3, 1, -90], [-4, -8, -90], [-4, -15, -90],
            [10, 12, -55], [16, 3, -55], [21, -6, -55], [25, -11, -55],
          ].map(([x, y, a], i) => (
            <g key={i} transform={`translate(${x} ${y}) rotate(${a})`}>
              <ellipse cx="0" cy="-3" rx="2.8" ry="1.2" transform="rotate(-28 0 -3)" />
              <ellipse cx="0" cy="3" rx="2.8" ry="1.2" transform="rotate(28 0 3)" />
            </g>
          ))}
        </g>
      )}

      {ornamentId === 'citrus_center_branch' && (
        <g strokeWidth={1.0}>
          <path d="M-4 23 C-1 8 5 -6 -6 -24 M0 8 Q10 0 14 -12 M0 -4 Q-10 -8 -16 -18" />
          {[
            [-8, -18, 5.5, 2.4, -34],
            [4, -19, 5.2, 2.2, 26],
            [-11, -10, 5.4, 2.3, -46],
            [10, -9, 5.6, 2.4, 43],
            [11, 2, 5.2, 2.1, 28],
            [-6, 4, 5.0, 2.1, -40],
            [6, 12, 4.8, 2.0, 26],
          ].map(([cx, cy, rx, ry, rot], idx) => (
            <ellipse key={idx} cx={cx} cy={cy} rx={rx} ry={ry} transform={`rotate(${rot} ${cx} ${cy})`} />
          ))}
          <circle cx="-3" cy="-7" r="3.2" />
          <circle cx="-3" cy="-7" r="1" fill={color} stroke="none" />
          <circle cx="6" cy="-13" r="3.2" />
          <circle cx="6" cy="-13" r="1" fill={color} stroke="none" />
        </g>
      )}

      {ornamentId === 'world_map_outline' && (
        <g strokeWidth={0.9} strokeOpacity={0.82}>
          <path d="M-42 -12 L-34 -16 L-24 -14 L-22 -6 L-27 0 L-24 4 L-17 7 L-15 14 L-20 23 L-24 15 L-28 6 L-34 -2 L-39 -6 Z" />
          <path d="M-6 -14 L6 -16 L14 -10 L10 -3 L16 4 L11 16 L4 19 L1 8 L-6 1 L-4 -8 Z" />
          <path d="M14 -14 L32 -15 L42 -8 L36 0 L28 3 L20 1 Z" />
          <ellipse cx="34" cy="13" rx="6.5" ry="4.2" transform="rotate(-9 34 13)" />
        </g>
      )}

      {ornamentId === 'peony_line_art' && (
        <g strokeWidth={1.1}>
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <path key={deg} d="M0 -3 C6 -10 5 -18 0 -17 C-5 -18 -6 -10 0 -3 Z" transform={`rotate(${deg})`} />
          ))}
          <circle cx="0" cy="0" r="2.2" fill={color} stroke="none" />
        </g>
      )}

      {ornamentId === 'starburst_constellation' && (
        <g fill={color} stroke="none">
          <path d="M0 -14 L1.1 -3.1 L7 -12.1 L2.3 -2.3 L12.1 -7 L3.1 -1.1 L14 0 L3.1 1.1 L12.1 7 L2.3 2.3 L7 12.1 L1.1 3.1 L0 14 L-1.1 3.1 L-7 12.1 L-2.3 2.3 L-12.1 7 L-3.1 1.1 L-14 0 L-3.1 -1.1 L-12.1 -7 L-2.3 -2.3 L-7 -12.1 L-1.1 -3.1 Z" />
          <path d="M-26 -12 L-25 -9 L-22 -8 L-25 -7 L-26 -4 L-27 -7 L-30 -8 L-27 -9 Z" />
          <path d="M25 -14 L26 -11 L29 -10 L26 -9 L25 -6 L24 -9 L21 -10 L24 -11 Z" />
          <path d="M22 3 L23 7 L27 8 L23 9 L22 13 L21 9 L17 8 L21 7 Z" />
          <path d="M-19 7 L-18 9 L-16 10 L-18 11 L-19 13 L-20 11 L-22 10 L-20 9 Z" />
          <circle cx="-14" cy="-14" r="1.2" />
          <circle cx="14" cy="-15" r="1.2" />
          <circle cx="-30" cy="5" r="1.1" />
          <circle cx="32" cy="-2" r="1.1" />
          <circle cx="0" cy="20" r="1.8" />
        </g>
      )}

      {ornamentId === 'palm_seagulls' && (
        <g>
          {[
            [-4, 4, 0.95, -5],
            [2, 4, 1.05, 1],
            [7, 4, 0.88, 7],
          ].map(([tx, ty, sc, lean], i) => (
            <g key={i} transform={`translate(${tx} ${ty}) scale(${sc})`}>
              <path d={`M0 16 Q${lean * 0.4} 0 ${lean} -14`} strokeWidth={1.85} />
              <path
                d={`M${lean} -14 Q${lean - 10} -18 ${lean - 16} -11 M${lean} -14 Q${lean - 8} -24 ${lean - 12} -21 M${lean} -14 Q${lean + 2} -25 ${lean + 8} -21 M${lean} -14 Q${lean + 10} -19 ${lean + 16} -11 M${lean} -14 Q${lean + 12} -12 ${lean + 15} -5`}
                strokeWidth={1.1}
              />
            </g>
          ))}
          {[
            [-28, -12, 0.7],
            [28, -6, 0.85],
            [20, 12, 1.1],
            [-22, 14, 0.65],
          ].map(([bx, by, bs], i) => (
            <path key={`b${i}`} d="M-7 1 Q-3 -4 0 1 Q3 -4 7 1" transform={`translate(${bx} ${by}) scale(${bs})`} />
          ))}
        </g>
      )}

      {ornamentId === 'tree_of_life' && (
        <g>
          <path d="M-18 20 Q-2 17 18 20 M-4 19 Q-2 6 -6 -1 M4 19 Q2 6 7 -1" strokeWidth={1.3} />
          {[
            [0, -10, 13], [-14, -6, 9], [14, -6, 9], [-21, 1, 7], [21, 1, 7], [-9, -15, 8], [9, -15, 8], [0, -19, 7],
          ].map(([cx, cy, r], i) => (
            <circle key={i} cx={cx} cy={cy} r={r} fill={color} fillOpacity={0.22} stroke={color} strokeWidth={0.9} />
          ))}
          <ellipse cx="-34" cy="-8" rx="2.2" ry="1.0" fill={color} stroke="none" transform="rotate(-15 -34 -8)" />
          <ellipse cx="28" cy="-14" rx="2.2" ry="1.0" fill={color} stroke="none" transform="rotate(20 28 -14)" />
          <ellipse cx="33" cy="8" rx="2.2" ry="1.0" fill={color} stroke="none" transform="rotate(-18 33 8)" />
          <ellipse cx="-28" cy="12" rx="2.2" ry="1.0" fill={color} stroke="none" transform="rotate(22 -28 12)" />
        </g>
      )}

      {ornamentId === 'rose_cluster_fine' && (
        <g strokeWidth={1.05}>
          {[
            [0, -1, 8.2],
            [-12, -5, 5.8],
            [12, -3, 5.5],
          ].map(([cx, cy, r], i) => (
            <g key={i}>
              <circle cx={cx} cy={cy} r={r} />
              <circle cx={cx} cy={cy} r={r * 0.6} strokeOpacity={0.8} />
              <path d={`M${cx - r * 0.25} ${cy} A${r * 0.25} ${r * 0.25} 0 1 1 ${cx + r * 0.25} ${cy}`} />
            </g>
          ))}
          {[
            [-16, 7, 6.2, 2.4, -40], [-6, 12, 5.8, 2.2, -68], [7, 11, 5.8, 2.2, 63], [16, 6, 5.6, 2.1, 40], [-3, -15, 5.5, 2.1, -22], [8, -14, 5.2, 2.0, 26],
          ].map(([cx, cy, rx, ry, rot], i) => (
            <ellipse key={`l${i}`} cx={cx} cy={cy} rx={rx} ry={ry} transform={`rotate(${rot} ${cx} ${cy})`} />
          ))}
        </g>
      )}

      {ornamentId === 'butterflies_drift' && (
        <g strokeWidth={1.05}>
          {[
            [-28, -4, 0.72, -20],
            [-8, -12, 0.56, 14],
            [14, -7, 0.85, 18],
            [30, 6, 0.62, -13],
            [-14, 12, 0.54, -23],
          ].map(([tx, ty, sc, rot], i) => (
            <g key={i} transform={`translate(${tx} ${ty}) rotate(${rot}) scale(${sc})`}>
              <ellipse cx="-4" cy="-3" rx="5" ry="3.2" transform="rotate(-28 -4 -3)" />
              <ellipse cx="4" cy="-3" rx="5" ry="3.2" transform="rotate(28 4 -3)" />
              <ellipse cx="-3" cy="3" rx="3.2" ry="2.2" transform="rotate(23 -3 3)" />
              <ellipse cx="3" cy="3" rx="3.2" ry="2.2" transform="rotate(-23 3 3)" />
            </g>
          ))}
        </g>
      )}

      {ornamentId === 'wheat_sparkles' && (
        <g>
          <path d="M-12 20 L-2 -18 M-10 20 L18 -16" strokeWidth={1.05} />
          {[0.25, 0.4, 0.55, 0.7, 0.85].map((t, i) => (
            <g key={`w1${i}`} fill={color} stroke="none">
              <ellipse cx={-12 + 10 * t} cy={20 - 38 * t} rx="3.2" ry="1.2" transform={`rotate(-105 ${-12 + 10 * t} ${20 - 38 * t})`} />
              <ellipse cx={-10 + 28 * t} cy={20 - 36 * t} rx="3.2" ry="1.2" transform={`rotate(-25 ${-10 + 28 * t} ${20 - 36 * t})`} />
            </g>
          ))}
          <path d="M-22 -7.4 L-19.8 -4 L-22 -0.6 L-24.2 -4 Z M24 2 L26.6 6 L24 10 L21.4 6 Z M2 -21.4 L3.6 -19 L2 -16.6 L0.4 -19 Z" fill={color} stroke="none" />
        </g>
      )}

      {ornamentId === 'travel_trio_icons' && (
        <g>
          <path d="M-28 5 C-36 -1 -36 -9 -31 -9 C-29 -9 -28 -6 -28 -5 C-28 -6 -27 -9 -25 -9 C-20 -9 -20 -1 -28 5 Z" />
          <path d="M-12 6 L-4 -9 L2 0 L7 -6 L13 6 Z" />
          <path d="M19 -1 A9 9 0 0 1 37 -1 Z M28 -1 L28 6 A2 2 0 0 1 24 6" />
        </g>
      )}

      {ornamentId === 'hot_air_balloon' && (
        <g strokeWidth={1.15}>
          <path d="M-15 -4 A15 15 0 1 1 15 -4 Q13 6 5 13 L-5 13 Q-13 6 -15 -4 Z" />
          <ellipse cx="0" cy="-4" rx="7.5" ry="16" />
          <path d="M-15 -4 L15 -4 M-5 13 L-3.5 18 M5 13 L3.5 18" />
          <rect x="-4" y="18" width="8" height="5" />
          <path d="M-32 4 A6 6 0 0 1 -20 4 M19 3 A5 5 0 0 1 29 3 A6 6 0 0 1 35 5" strokeOpacity={0.75} />
        </g>
      )}

      {ornamentId === 'monstera_waves' && (
        <g>
          <path d="M2 10 C6 -12 22 -14 18 4 Q10 12 2 10 Z M3 8 L14 -4" />
          <path d="M-2 10 C-6 -12 -22 -14 -18 4 Q-10 12 -2 10 Z M-3 8 L-14 -4" />
          <path d="M-36 14 C-18 8 -10 20 0 14 C10 8 18 20 36 14" />
        </g>
      )}

      {ornamentId === 'vintage_key' && (
        <g>
          <circle cx="-24" cy="0" r="8" />
          <circle cx="-24" cy="0" r="3.6" />
          <path d="M-16 0 L28 0 M18 0 L18 7 M24 0 L24 9 M28 0 L28 6" />
        </g>
      )}

      {ornamentId === 'twin_leaves_crest' && (
        <g>
          <path d="M1 14 Q16 2 14 -14 Q0 -4 1 14 Z M1 12 L11 -8" />
          <path d="M-1 14 Q-16 2 -14 -14 Q0 -4 -1 14 Z M-1 12 L-11 -8" />
        </g>
      )}

      {ornamentId === 'cactus_lightbulb' && (
        <g>
          <path d="M-10.5 4 A13 13 0 1 1 10.5 4 Q8 9 6 14 L-6 14 Q-8 9 -10.5 4 Z" />
          <path d="M-5 17 L5 17 M-4 20 L4 20" />
          <path d="M-2 13 L-2 -6 A2 2 0 0 1 2 -6 L2 13 M-2 3 L-6 3 L-6 -2 M2 1 L6 1 L6 -5" />
          <path d="M-15 -12 L-20 -16 M-7 -19 L-9 -24 M0 -21 L0 -26 M7 -19 L9 -24 M15 -12 L20 -16" strokeWidth={1.0} />
        </g>
      )}

      {ornamentId === 'lighthouse_banner' && (
        <g strokeWidth={1.1}>
          <path d="M-6 12 L-4 -8 L4 -8 L6 12" />
          <rect x="-5" y="-12" width="10" height="4" />
          <path d="M-5 -12 L0 -18 L5 -12 M-1.8 6 L-1.8 2 A1.8 1.8 0 0 1 1.8 2 L1.8 6 Z" />
          <path d="M-22 8 Q0 22 22 8 L18 13 Q0 26 -18 13 Z" />
          <path d="M-36 -2 L-14 -2 M-32 3 L-16 3 M14 -2 L36 -2 M16 3 L32 3" />
        </g>
      )}

      {ornamentId === 'mountain_trio' && (
        <path d="M-40 12 L40 12 M-30 12 L-14 -12 L0 12 M-10 4 L2 -16 L18 12 M12 5 L22 -6 L33 12" />
      )}

      {ornamentId === 'yarn_heart' && (
        <g>
          <path d="M0 14 C-22 0 -20 -22 -7 -20 C-2 -19 0 -14 0 -13 C0 -14 2 -19 7 -20 C20 -22 22 0 0 14 Z" />
          <path d="M-10 -12 L8 6 M-13 -4 L2 11 M-6 -17 L12 1 M10 -12 L-8 6 M13 -4 L-2 11 M6 -17 L-12 1" strokeWidth={0.95} strokeOpacity={0.85} />
          <path d="M-4 12 C-18 14 -18 22 -4 24 C4 25 2 29 -2 27" />
        </g>
      )}

      {ornamentId === 'copperplate_flourish' && (
        <g strokeWidth={1.15}>
          <path d="M-40 2 C-26 -12 -10 14 0 0 C10 -14 26 12 40 2 M-26 10 C-12 2 12 2 26 10" />
          <circle cx="-40" cy="2" r="1.8" fill={color} stroke="none" />
          <circle cx="40" cy="2" r="1.8" fill={color} stroke="none" />
        </g>
      )}

      {ornamentId === 'lotus_blossom_color' && (
        <g transform="translate(0 10)" stroke="rgba(255,255,255,0.45)" strokeWidth={0.65}>
          <path d="M0 0 C8 -8 8 -22 0 -28 C-8 -22 -8 -8 0 0 Z" fill="#F5C4D2" fillOpacity={0.9} />
          <path d="M0 0 C8 -8 8 -22 0 -28 C-8 -22 -8 -8 0 0 Z" fill="#EBA9BC" fillOpacity={0.88} transform="rotate(-26) scale(0.9)" />
          <path d="M0 0 C8 -8 8 -22 0 -28 C-8 -22 -8 -8 0 0 Z" fill="#EBA9BC" fillOpacity={0.88} transform="rotate(26) scale(0.9)" />
          <path d="M0 0 C8 -8 8 -22 0 -28 C-8 -22 -8 -8 0 0 Z" fill="#DF8CA5" fillOpacity={0.85} transform="rotate(-52) scale(0.78)" />
          <path d="M0 0 C8 -8 8 -22 0 -28 C-8 -22 -8 -8 0 0 Z" fill="#DF8CA5" fillOpacity={0.85} transform="rotate(52) scale(0.78)" />
          <ellipse cx="0" cy="-4" rx="4.5" ry="2.2" fill="#E8C56E" stroke="none" />
        </g>
      )}

      {ornamentId === 'birds_horizon' && (
        <g>
          {[
            [-28, -6, 0.85], [-14, 8, 0.65], [4, -12, 0.75], [24, -3, 1.05], [34, 10, 0.6],
          ].map(([bx, by, bs], i) => (
            <path key={i} d="M-8 2 Q-3 -5 0 1 Q3 -5 8 2" transform={`translate(${bx} ${by}) scale(${bs})`} />
          ))}
        </g>
      )}

      {ornamentId === 'botanical_vine_bloom' && (
        <g strokeWidth={1.1}>
          <path d="M-18 18 C-8 2 12 -2 22 -12" />
          <path d="M-6 6 C-22 4 -26 -12 -18 -16 C-12 -10 -10 0 -6 6 Z" />
          <path d="M2 2 C16 8 24 16 16 18 C6 14 2 6 2 2 Z" />
          <g transform="translate(22 -12) rotate(28)">
            {[-38, -19, 0, 19, 38].map((deg) => (
              <ellipse key={deg} cx="0" cy="-6" rx="2.5" ry="6.2" transform={`rotate(${deg})`} />
            ))}
          </g>
        </g>
      )}

      {ornamentId === 'pastel_bow' && (
        <g>
          <path d="M0 0 C-14 -12 -22 2 -6 4 Z M0 0 C14 -12 22 2 6 4 Z" />
          <path d="M-3 3 Q-8 12 -14 16 M3 3 Q8 12 14 16" />
          <circle cx="0" cy="1" r="2.8" fill={color} stroke="none" />
        </g>
      )}
    </svg>
  );
};

interface GalleryCoverArtOverlayProps {
  layoutId: string;
  title: string;
  eyebrow?: string;
  dateText?: string;
  showTitle?: boolean;
  showDate?: boolean;
  titleFont: string;
  dateFont: string;
  titleMob: number;
  titleDesk: number;
  dateMob: number;
  dateDesk: number;
  titleTracking?: string;
  customTextColor?: string;
  brandLabel?: string;
  extraContent?: React.ReactNode;
  inlineMode?: boolean;
}

/**
 * Renders any of the 32 Celso Modeneze-inspired editorial typography & ornament arts.
 * Supports both full-bleed hero overlay mode and inlineMode (inside split cream / passe-partout panels).
 */
export const GalleryCoverArtOverlay: React.FC<GalleryCoverArtOverlayProps> = ({
  layoutId,
  title,
  eyebrow,
  dateText,
  showTitle = true,
  showDate = true,
  titleFont,
  dateFont,
  titleMob,
  titleDesk,
  dateMob,
  dateDesk,
  titleTracking,
  customTextColor,
  brandLabel,
  extraContent,
  inlineMode = false,
}) => {
  const uid = React.useId().replace(/:/g, '');
  const preset = GALLERY_EDITORIAL_PRESET_MAP[layoutId];
  if (!preset) return null;

  const isScriptFont = isScriptFontFamily(titleFont);
  const formattedTitle = formatCoverTitleForFont(title, titleFont);
  const textColorStyle = customTextColor ? { color: customTextColor } : undefined;
  const resolvedEyebrow = eyebrow?.trim() || preset.defaultEyebrow || brandLabel || '';
  const [partA, partB] = splitEditorialTitle(formattedTitle);
  const verticalLines = splitVerticalEditorial(formattedTitle);
  const wrapClass = inlineMode
    ? 'relative w-full h-full flex flex-col items-center justify-center text-center'
    : 'absolute inset-0 z-20 p-5 sm:p-10 flex flex-col items-center justify-center text-center text-white';

  // Helper for CSS horizontal metallic/earth text gradients when no custom color overrides them
  const gradientTextStyle = (grad: string): React.CSSProperties =>
    customTextColor
      ? { color: customTextColor }
      : {
          backgroundImage: grad,
          WebkitBackgroundClip: 'text',
          backgroundClip: 'text',
          color: 'transparent',
          WebkitTextFillColor: 'transparent',
        };

  // Derive 2-letter monogram for crest/seal styles
  const monogram = (
    partB ? `${partA[0] || ''}${partB[0] || ''}` : partA.slice(0, 2)
  ).toUpperCase();

  // 1. Stacked Editorial Magazine Masthead (FRIDA / DAVID)
  if (layoutId === 'revista_empilhada') {
    return (
      <div
        className={wrapClass}
        style={textColorStyle}
      >
        {resolvedEyebrow && (
          <p
            style={{ fontFamily: dateFont }}
            className="text-[10px] sm:text-xs font-medium uppercase tracking-[0.4em] opacity-90 mb-5 sm:mb-7 drop-shadow-[0_1px_6px_rgba(0,0,0,0.25)]"
          >
            {resolvedEyebrow}
          </p>
        )}
        {showTitle && (
          <h1
            style={{
              fontFamily: titleFont,
              letterSpacing: isScriptFont ? '0em' : titleTracking || '0.03em',
              ['--fs-mob' as any]: `${Math.max(titleMob, 42)}px`,
              ['--fs-desk' as any]: `${Math.max(titleDesk, 82)}px`,
            }}
            className={`font-normal ${isScriptFont ? '' : 'uppercase'} leading-[0.94] break-words max-w-[92%] drop-shadow-[0_4px_24px_rgba(0,0,0,0.25)] text-[length:var(--fs-mob)] md:text-[length:var(--fs-desk)]`}
          >
            <span className="block">{partA}</span>
            {partB && <span className="block">{partB}</span>}
          </h1>
        )}
        {showDate && dateText && (
          <div className="mt-4 sm:mt-6 flex items-center gap-3 opacity-90">
            <span className="w-8 sm:w-12 h-px bg-current/70" />
            <p
              style={{
                fontFamily: dateFont,
                ['--fs-mob' as any]: `${dateMob}px`,
                ['--fs-desk' as any]: `${dateDesk}px`,
              }}
              className="uppercase tracking-[0.26em] text-[length:var(--fs-mob)] md:text-[length:var(--fs-desk)]"
            >
              {dateText}
            </p>
            <span className="w-8 sm:w-12 h-px bg-current/70" />
          </div>
        )}
        {extraContent}
      </div>
    );
  }

  // 2. Vertical Monolith (GABI / TEO)
  if (layoutId === 'vertical_monolith') {
    return (
      <div
        className="absolute inset-0 z-20 p-6 sm:p-12 flex flex-col items-center justify-center text-center text-white"
        style={textColorStyle}
      >
        {showTitle && (
          <h1
            style={{
              fontFamily: titleFont,
              letterSpacing: titleTracking || '0.08em',
              ['--fs-mob' as any]: `${Math.max(titleMob, 42)}px`,
              ['--fs-desk' as any]: `${Math.max(titleDesk, 72)}px`,
            }}
            className="font-normal uppercase leading-[0.94] drop-shadow-[0_3px_18px_rgba(0,0,0,0.42)] text-[length:var(--fs-mob)] md:text-[length:var(--fs-desk)]"
          >
            {verticalLines.map((line, i) => (
              <span key={i} className="block">
                {line}
              </span>
            ))}
          </h1>
        )}
        {resolvedEyebrow && (
          <p
            style={{ fontFamily: dateFont }}
            className="mt-4 sm:mt-5 text-[10px] sm:text-xs font-normal italic tracking-[0.24em] opacity-90 drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]"
          >
            {resolvedEyebrow}
          </p>
        )}
        {showDate && dateText && (
          <p
            style={{
              fontFamily: dateFont,
              ['--fs-mob' as any]: `${Math.max(10, dateMob - 1)}px`,
              ['--fs-desk' as any]: `${Math.max(11, dateDesk - 1)}px`,
            }}
            className="mt-1.5 uppercase tracking-[0.3em] opacity-80 text-[length:var(--fs-mob)] md:text-[length:var(--fs-desk)]"
          >
            {dateText}
          </p>
        )}
        {extraContent}
      </div>
    );
  }

  // 3. Circular Seal (Grazielli & Gabriel / Laís & Daniel)
  if (layoutId === 'selo_circular') {
    const ringLabel = `${resolvedEyebrow || 'NOSSO CASAMENTO'}${dateText ? ` · ${dateText}` : ''}`.toUpperCase();
    return (
      <div
        className="absolute inset-0 z-20 p-5 sm:p-10 flex flex-col items-center justify-center text-center text-white"
        style={textColorStyle}
      >
        <div className="relative w-56 h-56 sm:w-72 sm:h-72 flex items-center justify-center">
          <svg
            viewBox="0 0 240 240"
            className="absolute inset-0 w-full h-full drop-shadow-[0_2px_10px_rgba(0,0,0,0.35)]"
            aria-hidden="true"
          >
            <defs>
              <path
                id={`gallerySealTopArc_${uid}`}
                d="M 120,120 m -92,0 a 92,92 0 1,1 184,0 a 92,92 0 1,1 -184,0"
              />
            </defs>
            <circle cx="120" cy="120" r="76" fill="none" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1" />
            <text
              fill="currentColor"
              fillOpacity="0.92"
              fontSize="10.5"
              letterSpacing="3.2"
              style={{ fontFamily: dateFont }}
            >
              <textPath href={`#gallerySealTopArc_${uid}`} startOffset="25%" textAnchor="middle">
                {ringLabel}
              </textPath>
            </text>
          </svg>
          <div className="relative flex flex-col items-center px-6">
            {showTitle && (
              <h1
                style={{
                  fontFamily: titleFont,
                  ['--fs-mob' as any]: `${Math.min(titleMob, 36)}px`,
                  ['--fs-desk' as any]: `${Math.min(titleDesk, 50)}px`,
                }}
                className="font-normal leading-[1.02] drop-shadow-[0_2px_14px_rgba(0,0,0,0.45)] text-[length:var(--fs-mob)] md:text-[length:var(--fs-desk)]"
              >
                {partA}
                {partB && (
                  <>
                    <span className="block text-[0.5em] opacity-80 my-0.5">&amp;</span>
                    <span className="block">{partB}</span>
                  </>
                )}
              </h1>
            )}
          </div>
        </div>
        {extraContent}
      </div>
    );
  }

  // 4. Diamond Crest Monogram (Julia)
  if (layoutId === 'brasao_diamante') {
    return (
      <div
        className="absolute inset-0 z-20 p-5 sm:p-10 flex flex-col items-center justify-center text-center text-white"
        style={textColorStyle}
      >
        <div className="relative flex items-center justify-center w-36 h-36 sm:w-44 sm:h-44 mb-4 sm:mb-5">
          <EditorialOrnamentSvg
            ornamentId="diamond_crest"
            className="w-full h-full drop-shadow-[0_2px_10px_rgba(0,0,0,0.3)]"
          />
          <span
            style={{ fontFamily: titleFont }}
            className="absolute text-2xl sm:text-4xl tracking-[0.14em] font-medium drop-shadow-[0_2px_10px_rgba(0,0,0,0.4)]"
          >
            {monogram}
          </span>
        </div>
        {showTitle && (
          <h1
            style={{
              fontFamily: titleFont,
              letterSpacing: titleTracking || '0.16em',
              ['--fs-mob' as any]: `${Math.min(titleMob, 32)}px`,
              ['--fs-desk' as any]: `${Math.min(titleDesk, 48)}px`,
            }}
            className="font-normal uppercase leading-[1.12] drop-shadow-[0_2px_14px_rgba(0,0,0,0.4)] text-[length:var(--fs-mob)] md:text-[length:var(--fs-desk)]"
          >
            {title}
          </h1>
        )}
        {(resolvedEyebrow || (showDate && dateText)) && (
          <p
            style={{ fontFamily: dateFont }}
            className="mt-2 sm:mt-3 text-[10px] sm:text-[11px] uppercase tracking-[0.28em] opacity-85"
          >
            {[resolvedEyebrow, showDate ? dateText : ''].filter(Boolean).join(' · ')}
          </p>
        )}
        {extraContent}
      </div>
    );
  }

  // 5. Hairline Editorial Descriptor (zero boxes/bands behind text per designer.md)
  if (layoutId === 'faixa_kicker') {
    return (
      <div
        className="absolute inset-0 z-20 p-5 sm:p-10 flex flex-col items-center justify-center text-center text-white"
        style={textColorStyle}
      >
        {resolvedEyebrow && (
          <div className="mb-3 sm:mb-4 flex flex-col items-center gap-1.5">
            <span className="w-16 sm:w-24 h-px bg-current/55" />
            <span
              style={{ fontFamily: dateFont }}
              className="text-[9px] sm:text-[10px] font-medium uppercase tracking-[0.38em] opacity-95 drop-shadow-[0_1px_8px_rgba(0,0,0,0.4)]"
            >
              {resolvedEyebrow}
            </span>
            <span className="w-16 sm:w-24 h-px bg-current/55" />
          </div>
        )}
        {showTitle && (
          <h1
            style={{
              fontFamily: titleFont,
              letterSpacing: titleTracking || '0.02em',
              ['--fs-mob' as any]: `${Math.max(titleMob, 34)}px`,
              ['--fs-desk' as any]: `${Math.max(titleDesk, 60)}px`,
            }}
            className="font-normal italic leading-[1.04] max-w-4xl drop-shadow-[0_3px_16px_rgba(0,0,0,0.45)] text-[length:var(--fs-mob)] md:text-[length:var(--fs-desk)]"
          >
            {title}
          </h1>
        )}
        {showDate && dateText && (
          <p
            style={{
              fontFamily: dateFont,
              ['--fs-mob' as any]: `${dateMob}px`,
              ['--fs-desk' as any]: `${dateDesk}px`,
            }}
            className="mt-3 sm:mt-4 uppercase tracking-[0.3em] opacity-85 drop-shadow-[0_1px_8px_rgba(0,0,0,0.35)] text-[length:var(--fs-mob)] md:text-[length:var(--fs-desk)]"
          >
            {dateText}
          </p>
        )}
        {extraContent}
      </div>
    );
  }

  // 6. Hollow Outline Display (Chile / editorial statement)
  if (layoutId === 'contorno_destino') {
    return (
      <div
        className="absolute inset-0 z-20 p-5 sm:p-10 flex flex-col items-center justify-center text-center text-white"
        style={textColorStyle}
      >
        {resolvedEyebrow && (
          <p
            style={{ fontFamily: dateFont }}
            className="mb-2 sm:mb-3 text-[10px] sm:text-xs font-medium uppercase tracking-[0.42em] opacity-90"
          >
            {resolvedEyebrow}
          </p>
        )}
        {showTitle && (
          <h1
            style={{
              fontFamily: titleFont,
              letterSpacing: titleTracking || '0.1em',
              WebkitTextStroke: `1.5px ${customTextColor || '#FFFFFF'}`,
              color: 'transparent',
              ['--fs-mob' as any]: `${Math.max(titleMob, 44)}px`,
              ['--fs-desk' as any]: `${Math.max(titleDesk, 88)}px`,
            }}
            className="font-normal uppercase leading-[0.95] max-w-[95%] break-words drop-shadow-[0_3px_14px_rgba(0,0,0,0.35)] text-[length:var(--fs-mob)] md:text-[length:var(--fs-desk)]"
          >
            {title}
          </h1>
        )}
        {showDate && dateText && (
          <p
            style={{
              fontFamily: dateFont,
              ['--fs-mob' as any]: `${dateMob}px`,
              ['--fs-desk' as any]: `${dateDesk}px`,
            }}
            className="mt-3 sm:mt-4 uppercase tracking-[0.3em] opacity-90 text-[length:var(--fs-mob)] md:text-[length:var(--fs-desk)]"
          >
            {dateText}
          </p>
        )}
        {extraContent}
      </div>
    );
  }

  // === BESPOKE REFERENCE COLLECTION (20 high-fidelity identities) ===

  // 1. Mariana · Buquê Editorial (MARIANA [bouquet] DIOGO / the wedding)
  if (layoutId === 'mariana_bouquet_cover') {
    const goldGrad = 'linear-gradient(90deg, #9C7A52 0%, #BFA075 45%, #E4C99E 100%)';
    return (
      <div
        className="absolute inset-0 z-20 p-5 sm:p-10 flex flex-col items-center justify-center text-center"
        style={textColorStyle}
      >
        {showTitle && (
          <div className="flex items-center justify-center max-w-[96%] gap-1 sm:gap-2">
            <h1
              style={{
                fontFamily: titleFont,
                letterSpacing: titleTracking || '0.02em',
                ['--fs-mob' as any]: `${Math.max(24, Math.min(titleMob, 38))}px`,
                ['--fs-desk' as any]: `${Math.max(46, Math.min(titleDesk, 72))}px`,
                ...gradientTextStyle(goldGrad),
              }}
              className="font-normal uppercase leading-none text-[length:var(--fs-mob)] md:text-[length:var(--fs-desk)] drop-shadow-[0_1px_12px_rgba(255,255,255,0.35)]"
            >
              {partA}
            </h1>
            {partB && (
              <>
                <EditorialOrnamentSvg
                  ornamentId="mariana_bouquet"
                  className="w-12 h-12 sm:w-20 sm:h-20 -mx-2 sm:-mx-3 shrink-0 drop-shadow-[0_4px_12px_rgba(0,0,0,0.18)]"
                />
                <span
                  style={{
                    fontFamily: titleFont,
                    letterSpacing: titleTracking || '0.02em',
                    ['--fs-mob' as any]: `${Math.max(24, Math.min(titleMob, 38))}px`,
                    ['--fs-desk' as any]: `${Math.max(46, Math.min(titleDesk, 72))}px`,
                    ...gradientTextStyle(goldGrad),
                  }}
                  className="font-normal uppercase leading-none text-[length:var(--fs-mob)] md:text-[length:var(--fs-desk)] drop-shadow-[0_1px_12px_rgba(255,255,255,0.35)]"
                >
                  {partB}
                </span>
              </>
            )}
          </div>
        )}
        {(resolvedEyebrow || (showDate && dateText)) && (
          <p
            style={{
              fontFamily: preset.eyebrowFont || dateFont,
              color: customTextColor || '#A88961',
            }}
            className="mt-1 sm:mt-2 text-lg sm:text-2xl italic font-normal tracking-[0.04em] opacity-95"
          >
            {resolvedEyebrow || dateText}
          </p>
        )}
        {extraContent}
      </div>
    );
  }

  // 2. Nicole Swash (stacked tall swash script + top eyebrow + stacked date)
  if (layoutId === 'nicole_swash') {
    const earthGrad = 'linear-gradient(90deg, #C7A88C 0%, #9E8872 52%, #6D6862 100%)';
    return (
      <div
        className="absolute inset-0 z-20 p-5 sm:p-10 flex flex-col items-center justify-center text-center"
        style={textColorStyle}
      >
        {resolvedEyebrow && (
          <p
            style={{ fontFamily: dateFont, color: customTextColor || '#C2A386' }}
            className="mb-1 sm:mb-2 text-[9px] sm:text-[11px] font-medium uppercase tracking-[0.38em] opacity-95"
          >
            {resolvedEyebrow}
          </p>
        )}
        {showTitle && (
          <h1
            style={{
              fontFamily: titleFont,
              ['--fs-mob' as any]: `${Math.max(48, titleMob)}px`,
              ['--fs-desk' as any]: `${Math.max(88, titleDesk)}px`,
              ...gradientTextStyle(earthGrad),
            }}
            className="font-normal leading-[0.82] drop-shadow-[0_2px_16px_rgba(0,0,0,0.2)] text-[length:var(--fs-mob)] md:text-[length:var(--fs-desk)]"
          >
            <span className="block">{partA}</span>
            {partB && (
              <span className="block">
                <span className="text-[0.65em] mr-2 opacity-90">e</span>
                {partB}
              </span>
            )}
          </h1>
        )}
        {showDate && dateText && (
          <p
            style={{ fontFamily: dateFont, color: customTextColor || '#7E766E' }}
            className="mt-2 sm:mt-3 text-[10px] sm:text-xs uppercase tracking-[0.32em] opacity-90"
          >
            {dateText}
          </p>
        )}
        {extraContent}
      </div>
    );
  }

  // 3. Estela Lavender (triple lavender sprig + intertwined calligraphy + lowercase tracked eyebrow)
  if (layoutId === 'estela_lavender') {
    const warmBrown = 'linear-gradient(90deg, #523E30 0%, #826550 55%, #A68E79 100%)';
    return (
      <div
        className="absolute inset-0 z-20 p-5 sm:p-10 flex flex-col items-center justify-center text-center"
        style={textColorStyle}
      >
        <EditorialOrnamentSvg
          ornamentId="lavender_wildflower"
          color={customTextColor || '#8A6F5A'}
          className="w-24 sm:w-32 h-14 sm:h-20 mb-0.5 sm:mb-1 drop-shadow-[0_2px_10px_rgba(0,0,0,0.22)]"
        />
        {showTitle && (
          <h1
            style={{
              fontFamily: titleFont,
              ['--fs-mob' as any]: `${Math.max(46, titleMob)}px`,
              ['--fs-desk' as any]: `${Math.max(82, titleDesk)}px`,
              ...gradientTextStyle(warmBrown),
            }}
            className="font-normal leading-[0.95] drop-shadow-[0_2px_14px_rgba(0,0,0,0.22)] text-[length:var(--fs-mob)] md:text-[length:var(--fs-desk)]"
          >
            {title}
          </h1>
        )}
        {resolvedEyebrow && (
          <p
            style={{ fontFamily: dateFont, color: customTextColor || '#6B5647' }}
            className="mt-1 sm:mt-2 text-xs sm:text-sm lowercase tracking-[0.26em] opacity-95"
          >
            {resolvedEyebrow}
          </p>
        )}
        {extraContent}
      </div>
    );
  }

  // 4. Gabriela Olive (angled olive branch overlapping wide Italiana serif + italic location)
  if (layoutId === 'gabriela_olive') {
    const oliveGold = 'linear-gradient(90deg, #8F8052 0%, #A99E76 55%, #C9BF9D 100%)';
    return (
      <div
        className="absolute inset-0 z-20 p-5 sm:p-10 flex flex-col items-center justify-center text-center"
        style={textColorStyle}
      >
        <EditorialOrnamentSvg
          ornamentId="olive_branch_sprig"
          color={customTextColor || '#7E825C'}
          className="w-28 sm:w-40 h-14 sm:h-20 -mb-2 sm:-mb-3 drop-shadow-[0_2px_10px_rgba(0,0,0,0.2)]"
        />
        {showTitle && (
          <h1
            style={{
              fontFamily: titleFont,
              letterSpacing: titleTracking || '0.08em',
              ['--fs-mob' as any]: `${Math.max(26, Math.min(titleMob, 40))}px`,
              ['--fs-desk' as any]: `${Math.max(44, Math.min(titleDesk, 66))}px`,
              ...gradientTextStyle(oliveGold),
            }}
            className="font-normal uppercase leading-[1.06] text-[length:var(--fs-mob)] md:text-[length:var(--fs-desk)]"
          >
            <span className="block">{partA}{partB ? ' &' : ''}</span>
            {partB && <span className="block">{partB}</span>}
          </h1>
        )}
        {(resolvedEyebrow || (showDate && dateText)) && (
          <p
            style={{ fontFamily: preset.eyebrowFont || dateFont, color: customTextColor || '#8A7B50' }}
            className="mt-2 sm:mt-3 text-sm sm:text-lg italic tracking-[0.06em] opacity-95"
          >
            {resolvedEyebrow || dateText}
          </p>
        )}
        {extraContent}
      </div>
    );
  }

  // 5. Ana e Daniel Split (vertical citrus branch splitting fine Herr Von Muellerhoff script)
  if (layoutId === 'ana_daniel_split') {
    const inkColor = customTextColor || '#4C4E4A';
    return (
      <div
        className="absolute inset-0 z-20 p-5 sm:p-10 flex flex-col items-center justify-center text-center"
        style={{ color: inkColor }}
      >
        {showTitle && (
          <div className="flex items-center justify-center gap-1 sm:gap-2 max-w-[96%]">
            <span
              style={{
                fontFamily: titleFont,
                ['--fs-mob' as any]: `${Math.max(46, titleMob)}px`,
                ['--fs-desk' as any]: `${Math.max(84, titleDesk)}px`,
              }}
              className="font-normal leading-none text-[length:var(--fs-mob)] md:text-[length:var(--fs-desk)]"
            >
              {partA}
            </span>
            {partB && (
              <>
                <EditorialOrnamentSvg
                  ornamentId="citrus_center_branch"
                  color={inkColor}
                  className="w-12 h-20 sm:w-20 sm:h-28 -mx-1 sm:-mx-2 shrink-0 opacity-90"
                />
                <span
                  style={{
                    fontFamily: titleFont,
                    ['--fs-mob' as any]: `${Math.max(46, titleMob)}px`,
                    ['--fs-desk' as any]: `${Math.max(84, titleDesk)}px`,
                  }}
                  className="font-normal leading-none text-[length:var(--fs-mob)] md:text-[length:var(--fs-desk)]"
                >
                  {partB}
                </span>
              </>
            )}
          </div>
        )}
        {(resolvedEyebrow || (showDate && dateText)) && (
          <div style={{ fontFamily: dateFont }} className="mt-1 sm:mt-2 text-[9px] sm:text-[11px] uppercase tracking-[0.34em] opacity-85">
            {resolvedEyebrow && <span className="block">{resolvedEyebrow}</span>}
            {showDate && dateText && <span className="block mt-0.5">{dateText}</span>}
          </div>
        )}
        {extraContent}
      </div>
    );
  }

  // 6. Ali e Dan Mapa (world map outline spanning behind fluid script)
  if (layoutId === 'ali_dan_mapa') {
    const mapColor = customTextColor || '#FFFFFF';
    return (
      <div
        className="absolute inset-0 z-20 p-5 sm:p-10 flex flex-col items-center justify-center text-center text-white"
        style={{ color: mapColor }}
      >
        <div className="relative flex flex-col items-center justify-center w-64 sm:w-[440px]">
          <EditorialOrnamentSvg
            ornamentId="world_map_outline"
            color={mapColor}
            className="w-full h-36 sm:h-56 opacity-70 drop-shadow-[0_2px_10px_rgba(0,0,0,0.28)]"
          />
          {showTitle && (
            <h1
              style={{
                fontFamily: titleFont,
                ['--fs-mob' as any]: `${Math.max(42, titleMob)}px`,
                ['--fs-desk' as any]: `${Math.max(78, titleDesk)}px`,
              }}
              className="absolute font-normal leading-none drop-shadow-[0_3px_16px_rgba(0,0,0,0.45)] text-[length:var(--fs-mob)] md:text-[length:var(--fs-desk)]"
            >
              {title}
            </h1>
          )}
        </div>
        {(resolvedEyebrow || (showDate && dateText)) && (
          <p
            style={{ fontFamily: dateFont }}
            className="mt-1 sm:mt-2 text-[9px] sm:text-[11px] uppercase tracking-[0.34em] opacity-90 drop-shadow-[0_2px_8px_rgba(0,0,0,0.4)]"
          >
            {[resolvedEyebrow, showDate ? dateText : ''].filter(Boolean).join(' · ')}
          </p>
        )}
        {extraContent}
      </div>
    );
  }

  // 7. Bernardo Starburst (chunky retro serif + radiant starburst constellation)
  if (layoutId === 'bernardo_starburst') {
    return (
      <div
        className="absolute inset-0 z-20 p-5 sm:p-10 flex flex-col items-center justify-center text-center text-white"
        style={textColorStyle}
      >
        <EditorialOrnamentSvg
          ornamentId="starburst_constellation"
          color={customTextColor || '#F4E2B6'}
          className="w-28 sm:w-40 h-14 sm:h-16 mb-1 drop-shadow-[0_2px_10px_rgba(0,0,0,0.35)]"
        />
        {showTitle && (
          <h1
            style={{
              fontFamily: titleFont,
              letterSpacing: titleTracking || '-0.02em',
              ['--fs-mob' as any]: `${Math.max(40, titleMob)}px`,
              ['--fs-desk' as any]: `${Math.max(74, titleDesk)}px`,
            }}
            className="font-semibold leading-[0.95] drop-shadow-[0_3px_18px_rgba(0,0,0,0.4)] text-[length:var(--fs-mob)] md:text-[length:var(--fs-desk)]"
          >
            {title}
          </h1>
        )}
        {resolvedEyebrow && (
          <p
            style={{ fontFamily: dateFont }}
            className="mt-2 sm:mt-3 text-[10px] sm:text-xs uppercase tracking-[0.34em] opacity-90"
          >
            {resolvedEyebrow}
          </p>
        )}
        {extraContent}
      </div>
    );
  }

  // 8. Amanda Palms (triple coastal palms & seagulls + warm gradient Fraunces)
  if (layoutId === 'amanda_palms') {
    const sandGrad = 'linear-gradient(90deg, #E8DCC7 0%, #FFFFFF 50%, #D9C49F 100%)';
    return (
      <div
        className="absolute inset-0 z-20 p-5 sm:p-10 flex flex-col items-center justify-center text-center text-white"
        style={textColorStyle}
      >
        <EditorialOrnamentSvg
          ornamentId="palm_seagulls"
          color={customTextColor || '#FFFFFF'}
          className="w-28 sm:w-40 h-16 sm:h-20 mb-2 drop-shadow-[0_2px_12px_rgba(0,0,0,0.38)]"
        />
        {showTitle && (
          <h1
            style={{
              fontFamily: titleFont,
              ['--fs-mob' as any]: `${Math.max(32, titleMob)}px`,
              ['--fs-desk' as any]: `${Math.max(58, titleDesk)}px`,
              ...gradientTextStyle(sandGrad),
            }}
            className="font-normal leading-[1.02] drop-shadow-[0_3px_16px_rgba(0,0,0,0.4)] text-[length:var(--fs-mob)] md:text-[length:var(--fs-desk)]"
          >
            {title}
          </h1>
        )}
        {(resolvedEyebrow || (showDate && dateText)) && (
          <p
            style={{ fontFamily: dateFont }}
            className="mt-2 sm:mt-3 text-[9px] sm:text-[11px] uppercase tracking-[0.34em] opacity-90 drop-shadow-[0_2px_8px_rgba(0,0,0,0.4)]"
          >
            {[resolvedEyebrow, showDate ? dateText : ''].filter(Boolean).join(' · ')}
          </p>
        )}
        {extraContent}
      </div>
    );
  }

  // 9. Teodoro Tree (canopy tree of life + Cinzel Decorative tracked title)
  if (layoutId === 'teodoro_tree') {
    return (
      <div
        className="absolute inset-0 z-20 p-5 sm:p-10 flex flex-col items-center justify-center text-center text-white"
        style={textColorStyle}
      >
        <EditorialOrnamentSvg
          ornamentId="tree_of_life"
          color={customTextColor || '#F5EFE2'}
          className="w-28 sm:w-36 h-16 sm:h-24 mb-2 drop-shadow-[0_2px_12px_rgba(0,0,0,0.35)]"
        />
        {showTitle && (
          <h1
            style={{
              fontFamily: titleFont,
              letterSpacing: titleTracking || '0.14em',
              ['--fs-mob' as any]: `${Math.max(28, titleMob)}px`,
              ['--fs-desk' as any]: `${Math.max(54, titleDesk)}px`,
            }}
            className="font-normal uppercase leading-[1.05] drop-shadow-[0_3px_16px_rgba(0,0,0,0.45)] text-[length:var(--fs-mob)] md:text-[length:var(--fs-desk)]"
          >
            {title}
          </h1>
        )}
        {resolvedEyebrow && (
          <p
            style={{ fontFamily: dateFont }}
            className="mt-2 text-[10px] sm:text-xs uppercase tracking-[0.34em] opacity-90"
          >
            {resolvedEyebrow}
          </p>
        )}
        {extraContent}
      </div>
    );
  }

  // 10. Mary & Antonio Rose (fine monochrome rose cluster + gradient Italiana + hairline eyebrow)
  if (layoutId === 'mary_antonio_rose') {
    const blushGrad = 'linear-gradient(90deg, #EEDCD3 0%, #FFFFFF 52%, #DAC1B5 100%)';
    return (
      <div
        className="absolute inset-0 z-20 p-5 sm:p-10 flex flex-col items-center justify-center text-center text-white"
        style={textColorStyle}
      >
        <EditorialOrnamentSvg
          ornamentId="rose_cluster_fine"
          color={customTextColor || '#FFFFFF'}
          className="w-24 sm:w-36 h-14 sm:h-20 mb-2 drop-shadow-[0_2px_10px_rgba(0,0,0,0.35)]"
        />
        {showTitle && (
          <h1
            style={{
              fontFamily: titleFont,
              letterSpacing: titleTracking || '0.1em',
              ['--fs-mob' as any]: `${Math.max(24, Math.min(titleMob, 38))}px`,
              ['--fs-desk' as any]: `${Math.max(46, Math.min(titleDesk, 64))}px`,
              ...gradientTextStyle(blushGrad),
            }}
            className="font-normal uppercase leading-[1.04] drop-shadow-[0_2px_14px_rgba(0,0,0,0.4)] text-[length:var(--fs-mob)] md:text-[length:var(--fs-desk)]"
          >
            {title}
          </h1>
        )}
        {resolvedEyebrow && (
          <div className="mt-2 sm:mt-3 flex items-center gap-2 opacity-90">
            <span className="w-6 sm:w-10 h-px bg-current/70" />
            <span style={{ fontFamily: dateFont }} className="text-[9px] sm:text-[11px] uppercase tracking-[0.34em]">
              {resolvedEyebrow}
            </span>
            <span className="w-6 sm:w-10 h-px bg-current/70" />
          </div>
        )}
        {extraContent}
      </div>
    );
  }

  // 11. Beta & Samuel Arch (curved SVG textPath arch above botanical vine & bloom)
  if (layoutId === 'beta_samuel_arch') {
    const archLabel = `${partA}${partB ? ` & ${partB}` : ''}`.toUpperCase();
    return (
      <div
        className="absolute inset-0 z-20 p-5 sm:p-10 flex flex-col items-center justify-center text-center text-white"
        style={textColorStyle}
      >
        <div className="relative w-64 h-44 sm:w-96 sm:h-60 flex flex-col items-center justify-center">
          <svg viewBox="0 0 320 140" className="w-full h-28 sm:h-36 -mb-6 drop-shadow-[0_2px_10px_rgba(0,0,0,0.35)]" aria-hidden="true">
            <defs>
              <path id={`archCover_${uid}`} d="M 30,118 A 130,96 0 0,1 290,118" />
            </defs>
            {showTitle && (
              <text
                fill="currentColor"
                fontSize="24"
                letterSpacing="5.5"
                style={{ fontFamily: titleFont }}
              >
                <textPath href={`#archCover_${uid}`} startOffset="50%" textAnchor="middle">
                  {archLabel}
                </textPath>
              </text>
            )}
          </svg>
          <EditorialOrnamentSvg
            ornamentId="botanical_vine_bloom"
            color={customTextColor || '#FFFFFF'}
            className="w-24 sm:w-32 h-14 sm:h-16 drop-shadow-[0_2px_10px_rgba(0,0,0,0.35)]"
          />
          {resolvedEyebrow && (
            <p
              style={{ fontFamily: dateFont }}
              className="mt-2 text-[9px] sm:text-[11px] uppercase tracking-[0.32em] opacity-85"
            >
              {resolvedEyebrow}
            </p>
          )}
        </div>
        {extraContent}
      </div>
    );
  }

  // 12. Sophia Wheat (loose La Belle Aurore signature + wheat sprigs & sparkles)
  if (layoutId === 'sophia_wheat') {
    const champagne = customTextColor || '#F5E7CE';
    return (
      <div
        className="absolute inset-0 z-20 p-5 sm:p-10 flex flex-col items-center justify-center text-center"
        style={{ color: champagne }}
      >
        <EditorialOrnamentSvg
          ornamentId="wheat_sparkles"
          color={champagne}
          className="w-28 sm:w-36 h-16 sm:h-20 mb-1 drop-shadow-[0_2px_10px_rgba(0,0,0,0.35)]"
        />
        {showTitle && (
          <h1
            style={{
              fontFamily: titleFont,
              ['--fs-mob' as any]: `${Math.max(40, titleMob)}px`,
              ['--fs-desk' as any]: `${Math.max(72, titleDesk)}px`,
            }}
            className="font-normal leading-[0.98] drop-shadow-[0_3px_16px_rgba(0,0,0,0.4)] text-[length:var(--fs-mob)] md:text-[length:var(--fs-desk)]"
          >
            {title}
          </h1>
        )}
        {resolvedEyebrow && (
          <p
            style={{ fontFamily: dateFont }}
            className="mt-1 sm:mt-2 text-xs sm:text-sm lowercase tracking-[0.3em] opacity-90"
          >
            {resolvedEyebrow}
          </p>
        )}
        {extraContent}
      </div>
    );
  }

  // 13. João Balloon (curved eyebrow arch + vintage hot air balloon + spaced Italiana title)
  if (layoutId === 'joao_balloon') {
    const warmText = customTextColor || '#6B5D4D';
    return (
      <div
        className="absolute inset-0 z-20 p-5 sm:p-10 flex flex-col items-center justify-center text-center"
        style={{ color: warmText }}
      >
        {resolvedEyebrow && (
          <svg viewBox="0 0 220 46" className="w-40 sm:w-52 h-9 sm:h-11 -mb-1" aria-hidden="true">
            <defs>
              <path id={`balloonArch_${uid}`} d="M 22,42 A 95,46 0 0,1 198,42" />
            </defs>
            <text fill="currentColor" fontSize="10.5" letterSpacing="4" style={{ fontFamily: dateFont }}>
              <textPath href={`#balloonArch_${uid}`} startOffset="50%" textAnchor="middle">
                {resolvedEyebrow.toUpperCase()}
              </textPath>
            </text>
          </svg>
        )}
        <EditorialOrnamentSvg
          ornamentId="hot_air_balloon"
          color={warmText}
          className="w-24 sm:w-32 h-16 sm:h-22 mb-1 sm:mb-2 drop-shadow-[0_2px_8px_rgba(255,255,255,0.25)]"
        />
        {showTitle && (
          <h1
            style={{
              fontFamily: titleFont,
              letterSpacing: titleTracking || '0.14em',
              ['--fs-mob' as any]: `${Math.max(24, Math.min(titleMob, 38))}px`,
              ['--fs-desk' as any]: `${Math.max(42, Math.min(titleDesk, 60))}px`,
            }}
            className="font-normal uppercase leading-[1.06] text-[length:var(--fs-mob)] md:text-[length:var(--fs-desk)]"
          >
            {title}
          </h1>
        )}
        {extraContent}
      </div>
    );
  }

  // 14. Katiuce Lighthouse (circular coastal seal with monoline lighthouse & banner)
  if (layoutId === 'katiuce_lighthouse') {
    const ringLabel = `${resolvedEyebrow || 'THE WEDDING'}${dateText ? ` · ${dateText}` : ''}`.toUpperCase();
    return (
      <div
        className="absolute inset-0 z-20 p-5 sm:p-10 flex flex-col items-center justify-center text-center text-white"
        style={textColorStyle}
      >
        <div className="relative w-56 h-56 sm:w-72 sm:h-72 flex flex-col items-center justify-center">
          <svg viewBox="0 0 240 240" className="absolute inset-0 w-full h-full drop-shadow-[0_2px_10px_rgba(0,0,0,0.35)]" aria-hidden="true">
            <defs>
              <path id={`lightSeal_${uid}`} d="M 120,120 m -92,0 a 92,92 0 1,1 184,0 a 92,92 0 1,1 -184,0" />
            </defs>
            <circle cx="120" cy="120" r="80" fill="none" stroke="currentColor" strokeOpacity="0.65" strokeWidth="1" />
            <circle cx="120" cy="120" r="102" fill="none" stroke="currentColor" strokeOpacity="0.4" strokeWidth="0.9" />
            <text fill="currentColor" fontSize="10" letterSpacing="3.4" style={{ fontFamily: dateFont }}>
              <textPath href={`#lightSeal_${uid}`} startOffset="25%" textAnchor="middle">
                {ringLabel}
              </textPath>
            </text>
          </svg>
          <EditorialOrnamentSvg ornamentId="lighthouse_banner" className="w-20 sm:w-24 h-12 sm:h-14 mb-1" />
          {showTitle && (
            <h1
              style={{
                fontFamily: titleFont,
                letterSpacing: titleTracking || '0.16em',
                ['--fs-mob' as any]: `${Math.min(titleMob, 24)}px`,
                ['--fs-desk' as any]: `${Math.min(titleDesk, 32)}px`,
              }}
              className="font-normal uppercase leading-[1.15] px-8 drop-shadow-[0_2px_10px_rgba(0,0,0,0.4)] text-[length:var(--fs-mob)] md:text-[length:var(--fs-desk)]"
            >
              {partA}
              {partB && <span className="block text-[0.75em] opacity-85 mt-0.5">&amp; {partB}</span>}
            </h1>
          )}
        </div>
        {extraContent}
      </div>
    );
  }

  // 15. Barbara Copperplate (formal Spencerian Mr De Havilland + symmetrical flourish)
  if (layoutId === 'barbara_copperplate') {
    return (
      <div
        className="absolute inset-0 z-20 p-5 sm:p-10 flex flex-col items-center justify-center text-center text-white"
        style={textColorStyle}
      >
        {showTitle && (
          <h1
            style={{
              fontFamily: titleFont,
              ['--fs-mob' as any]: `${Math.max(46, titleMob)}px`,
              ['--fs-desk' as any]: `${Math.max(88, titleDesk)}px`,
            }}
            className="font-normal leading-[0.9] drop-shadow-[0_3px_18px_rgba(0,0,0,0.45)] text-[length:var(--fs-mob)] md:text-[length:var(--fs-desk)]"
          >
            {title}
          </h1>
        )}
        <EditorialOrnamentSvg
          ornamentId="copperplate_flourish"
          className="w-32 sm:w-44 h-8 sm:h-10 mt-1 sm:mt-2 opacity-90 drop-shadow-[0_2px_10px_rgba(0,0,0,0.35)]"
        />
        {(resolvedEyebrow || (showDate && dateText)) && (
          <p
            style={{ fontFamily: dateFont }}
            className="mt-1 sm:mt-2 text-[9px] sm:text-[11px] uppercase tracking-[0.34em] opacity-85"
          >
            {[resolvedEyebrow, showDate ? dateText : ''].filter(Boolean).join(' · ')}
          </p>
        )}
        {extraContent}
      </div>
    );
  }

  // 16. F | D Chalk Seal (double-circle artisan stamp with monogram split by botanical sprig)
  if (layoutId === 'fd_chalk_seal') {
    const initialA = (partA[0] || monogram[0] || 'A').toUpperCase();
    const initialB = (partB?.[0] || monogram[1] || 'D').toUpperCase();
    return (
      <div
        className="absolute inset-0 z-20 p-5 sm:p-10 flex flex-col items-center justify-center text-center text-white"
        style={textColorStyle}
      >
        <div className="relative w-52 h-52 sm:w-64 sm:h-64 flex flex-col items-center justify-center">
          <svg viewBox="0 0 220 220" className="absolute inset-0 w-full h-full opacity-85 drop-shadow-[0_2px_10px_rgba(0,0,0,0.28)]" aria-hidden="true">
            <circle cx="110" cy="110" r="98" fill="none" stroke="currentColor" strokeWidth="1.2" strokeDasharray="3 1.5" />
            <circle cx="110" cy="110" r="88" fill="none" stroke="currentColor" strokeWidth="0.9" strokeOpacity="0.7" />
          </svg>
          {resolvedEyebrow && (
            <p style={{ fontFamily: dateFont }} className="text-[8px] sm:text-[9px] uppercase tracking-[0.32em] opacity-85 mb-1">
              {resolvedEyebrow}
            </p>
          )}
          <div className="flex items-center justify-center gap-1 sm:gap-2">
            <span style={{ fontFamily: titleFont }} className="text-4xl sm:text-5xl font-normal tracking-wider">
              {initialA}
            </span>
            <EditorialOrnamentSvg ornamentId="citrus_center_branch" className="w-8 sm:w-10 h-14 sm:h-16" />
            <span style={{ fontFamily: titleFont }} className="text-4xl sm:text-5xl font-normal tracking-wider">
              {initialB}
            </span>
          </div>
          {showDate && dateText && (
            <p style={{ fontFamily: dateFont }} className="mt-1 text-[9px] sm:text-[10px] uppercase tracking-[0.3em] opacity-85">
              {dateText}
            </p>
          )}
        </div>
        {extraContent}
      </div>
    );
  }

  // 17. Isabella Mountains (geometric mountain trio above Satisfy brush script)
  if (layoutId === 'isabella_mountains') {
    return (
      <div
        className="absolute inset-0 z-20 p-5 sm:p-10 flex flex-col items-center justify-center text-center text-white"
        style={textColorStyle}
      >
        <EditorialOrnamentSvg
          ornamentId="mountain_trio"
          className="w-28 sm:w-40 h-12 sm:h-16 mb-1 drop-shadow-[0_2px_10px_rgba(0,0,0,0.35)]"
        />
        {showTitle && (
          <h1
            style={{
              fontFamily: titleFont,
              ['--fs-mob' as any]: `${Math.max(40, titleMob)}px`,
              ['--fs-desk' as any]: `${Math.max(76, titleDesk)}px`,
            }}
            className="font-normal leading-[0.98] drop-shadow-[0_3px_16px_rgba(0,0,0,0.4)] text-[length:var(--fs-mob)] md:text-[length:var(--fs-desk)]"
          >
            {title}
          </h1>
        )}
        {(resolvedEyebrow || (showDate && dateText)) && (
          <p
            style={{ fontFamily: dateFont }}
            className="mt-2 text-[9px] sm:text-[11px] uppercase tracking-[0.34em] opacity-90"
          >
            {[resolvedEyebrow, showDate ? dateText : ''].filter(Boolean).join(' · ')}
          </p>
        )}
        {extraContent}
      </div>
    );
  }

  // 18. Laura Yarn Heart (terracotta yarn-ball heart flanked by side captions + tall Amatic SC)
  if (layoutId === 'laura_yarn_heart') {
    const terra = customTextColor || '#B54238';
    return (
      <div
        className="absolute inset-0 z-20 p-5 sm:p-10 flex flex-col items-center justify-center text-center"
        style={{ color: customTextColor || '#8C6258' }}
      >
        <div className="flex items-center justify-center gap-3 sm:gap-5 mb-1">
          <span style={{ fontFamily: dateFont }} className="hidden sm:inline text-[9px] uppercase tracking-[0.32em] opacity-85">
            {resolvedEyebrow || 'NEWBORN'}
          </span>
          <EditorialOrnamentSvg
            ornamentId="yarn_heart"
            color={terra}
            className="w-16 h-16 sm:w-20 sm:h-20 drop-shadow-[0_2px_10px_rgba(0,0,0,0.18)]"
          />
          <span style={{ fontFamily: dateFont }} className="hidden sm:inline text-[9px] uppercase tracking-[0.32em] opacity-85">
            {showDate && dateText ? dateText : 'DEZ DIAS'}
          </span>
        </div>
        {showTitle && (
          <h1
            style={{
              fontFamily: titleFont,
              letterSpacing: titleTracking || '0.08em',
              ['--fs-mob' as any]: `${Math.max(48, titleMob)}px`,
              ['--fs-desk' as any]: `${Math.max(88, titleDesk)}px`,
            }}
            className="font-normal uppercase leading-[0.95] text-[length:var(--fs-mob)] md:text-[length:var(--fs-desk)]"
          >
            {title}
          </h1>
        )}
        {extraContent}
      </div>
    );
  }

  // 19. Melina Vine (scrolled botanical vine above golden Beau Rivage calligraphy)
  if (layoutId === 'melina_vine') {
    const goldColor = customTextColor || '#A88C61';
    return (
      <div
        className="absolute inset-0 z-20 p-5 sm:p-10 flex flex-col items-center justify-center text-center"
        style={{ color: goldColor }}
      >
        <EditorialOrnamentSvg
          ornamentId="botanical_vine_bloom"
          color={goldColor}
          className="w-24 sm:w-32 h-14 sm:h-18 mb-0.5 drop-shadow-[0_2px_8px_rgba(0,0,0,0.18)]"
        />
        {showTitle && (
          <h1
            style={{
              fontFamily: titleFont,
              ['--fs-mob' as any]: `${Math.max(48, titleMob)}px`,
              ['--fs-desk' as any]: `${Math.max(88, titleDesk)}px`,
            }}
            className="font-normal leading-[0.92] drop-shadow-[0_2px_14px_rgba(0,0,0,0.2)] text-[length:var(--fs-mob)] md:text-[length:var(--fs-desk)]"
          >
            {title}
          </h1>
        )}
        {resolvedEyebrow && (
          <p
            style={{ fontFamily: dateFont }}
            className="mt-1 sm:mt-2 text-[9px] sm:text-[11px] uppercase tracking-[0.34em] opacity-90"
          >
            {resolvedEyebrow}
          </p>
        )}
        {extraContent}
      </div>
    );
  }

  // 20. Larissa Lotus (blush watercolor lotus blossom above refined Petit Formal Script)
  if (layoutId === 'larissa_lotus') {
    return (
      <div
        className="absolute inset-0 z-20 p-5 sm:p-10 flex flex-col items-center justify-center text-center text-white"
        style={textColorStyle}
      >
        <EditorialOrnamentSvg
          ornamentId="lotus_blossom_color"
          className="w-24 sm:w-32 h-16 sm:h-22 mb-1 drop-shadow-[0_4px_14px_rgba(0,0,0,0.3)]"
        />
        {showTitle && (
          <h1
            style={{
              fontFamily: titleFont,
              ['--fs-mob' as any]: `${Math.max(32, titleMob)}px`,
              ['--fs-desk' as any]: `${Math.max(60, titleDesk)}px`,
            }}
            className="font-normal leading-[1.05] drop-shadow-[0_3px_16px_rgba(0,0,0,0.42)] text-[length:var(--fs-mob)] md:text-[length:var(--fs-desk)]"
          >
            {title}
          </h1>
        )}
        {resolvedEyebrow && (
          <p
            style={{ fontFamily: preset.eyebrowFont || dateFont }}
            className="mt-1 sm:mt-2 text-xs sm:text-sm italic lowercase tracking-[0.22em] opacity-90"
          >
            {resolvedEyebrow}
          </p>
        )}
        {extraContent}
      </div>
    );
  }

  // 7. Ornament-paired poetic covers (caligrafia_botanica, vinhedo_editorial, coracao_swash, coroa_floral, passaro_poetico, selo_praia)
  const isScriptStyle = ['caligrafia_botanica', 'coracao_swash', 'coroa_floral', 'passaro_poetico'].includes(layoutId);
  return (
    <div
      className="absolute inset-0 z-20 p-5 sm:p-10 flex flex-col items-center justify-center text-center text-white"
      style={textColorStyle}
    >
      <EditorialOrnamentSvg
        ornamentId={preset.ornamentId}
        className={`mb-2 sm:mb-3 drop-shadow-[0_2px_10px_rgba(0,0,0,0.35)] ${
          layoutId === 'vineyard_sketch' || layoutId === 'vinhedo_editorial'
            ? 'w-32 sm:w-44 h-12 sm:h-16'
            : layoutId === 'selo_praia'
            ? 'w-20 sm:w-24 h-20 sm:h-24'
            : 'w-24 sm:w-32 h-10 sm:h-14'
        }`}
      />
      {resolvedEyebrow && !isScriptStyle && (
        <p
          style={{ fontFamily: dateFont }}
          className="mb-1.5 text-[10px] sm:text-xs font-medium uppercase tracking-[0.32em] opacity-90 drop-shadow-[0_2px_8px_rgba(0,0,0,0.45)]"
        >
          {resolvedEyebrow}
        </p>
      )}
      {showTitle && (
        <h1
          style={{
            fontFamily: titleFont,
            letterSpacing: isScriptStyle ? '0em' : titleTracking || '0.08em',
            ['--fs-mob' as any]: `${isScriptStyle ? Math.max(titleMob, 44) : titleMob}px`,
            ['--fs-desk' as any]: `${isScriptStyle ? Math.max(titleDesk, 76) : titleDesk}px`,
          }}
          className={`${
            preset.uppercase && !isScriptFont ? 'uppercase' : ''
          } font-normal leading-[0.98] max-w-4xl break-words drop-shadow-[0_3px_18px_rgba(0,0,0,0.45)] text-[length:var(--fs-mob)] md:text-[length:var(--fs-desk)]`}
        >
          {formattedTitle}
        </h1>
      )}
      {resolvedEyebrow && isScriptStyle && (
        <p
          style={{ fontFamily: dateFont }}
          className="mt-2 sm:mt-3 text-[10px] sm:text-xs font-normal uppercase tracking-[0.32em] opacity-90 drop-shadow-[0_2px_8px_rgba(0,0,0,0.45)]"
        >
          {resolvedEyebrow}
        </p>
      )}
      {showDate && dateText && (
        <p
          style={{
            fontFamily: dateFont,
            ['--fs-mob' as any]: `${dateMob}px`,
            ['--fs-desk' as any]: `${dateDesk}px`,
          }}
          className="mt-1.5 sm:mt-2 uppercase tracking-[0.26em] opacity-85 drop-shadow-[0_2px_8px_rgba(0,0,0,0.4)] text-[length:var(--fs-mob)] md:text-[length:var(--fs-desk)]"
        >
          {dateText}
        </p>
      )}
      {extraContent}
    </div>
  );
};

interface DraggableGalleryTextProps {
  enabled: boolean;
  posX?: number;
  posY?: number;
  onChangePosition?: (x: number, y: number) => void;
  className?: string;
  children: React.ReactNode;
}

/**
 * Allows dragging the gallery cover text block ONLY inside the photographer's editor preview.
 * Includes invisible magnetic center snap guides (x=50%, y=50%) that appear only when snapped.
 * Public client viewers see a static positioned container with zero interactive controls.
 */
export const DraggableGalleryText: React.FC<DraggableGalleryTextProps> = ({
  enabled,
  posX,
  posY,
  onChangePosition,
  className = '',
  children,
}) => {
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const [dragging, setDragging] = React.useState(false);
  const [localPos, setLocalPos] = React.useState<{ x: number; y: number } | null>(null);
  const [snap, setSnap] = React.useState<{ v: boolean; h: boolean }>({ v: false, h: false });
  const dragRef = React.useRef<{
    startClientX: number;
    startClientY: number;
    startX: number;
    startY: number;
    parentW: number;
    parentH: number;
  } | null>(null);

  const hasCustom = typeof posX === 'number' || typeof posY === 'number';
  const curX = localPos ? localPos.x : typeof posX === 'number' ? posX : 50;
  const curY = localPos ? localPos.y : typeof posY === 'number' ? posY : 50;

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!enabled) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest('button, a, input, select, textarea')) return;
    const el = containerRef.current;
    const parent = el?.parentElement;
    if (!el || !parent) return;
    const pRect = parent.getBoundingClientRect();
    const elRect = el.getBoundingClientRect();
    if (pRect.width <= 0 || pRect.height <= 0) return;

    e.preventDefault();
    e.stopPropagation();
    el.setPointerCapture(e.pointerId);

    const startCenterX = hasCustom
      ? curX
      : ((elRect.left + elRect.width / 2 - pRect.left) / pRect.width) * 100;
    const startCenterY = hasCustom
      ? curY
      : ((elRect.top + elRect.height / 2 - pRect.top) / pRect.height) * 100;

    dragRef.current = {
      startClientX: e.clientX,
      startClientY: e.clientY,
      startX: startCenterX,
      startY: startCenterY,
      parentW: pRect.width,
      parentH: pRect.height,
    };
    setDragging(true);
    setLocalPos({ x: startCenterX, y: startCenterY });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d) return;
    const dxPct = ((e.clientX - d.startClientX) / d.parentW) * 100;
    const dyPct = ((e.clientY - d.startClientY) / d.parentH) * 100;
    let nx = Math.max(8, Math.min(92, Number((d.startX + dxPct).toFixed(1))));
    let ny = Math.max(8, Math.min(92, Number((d.startY + dyPct).toFixed(1))));
    const SNAP = 2.6;
    const sv = Math.abs(nx - 50) <= SNAP;
    const sh = Math.abs(ny - 50) <= SNAP;
    if (sv) nx = 50;
    if (sh) ny = 50;
    setSnap({ v: sv, h: sh });
    setLocalPos({ x: nx, y: ny });
  };

  const handlePointerUp = () => {
    if (!dragRef.current) return;
    const finalPos = localPos;
    dragRef.current = null;
    setDragging(false);
    setSnap({ v: false, h: false });
    if (finalPos && onChangePosition) {
      onChangePosition(finalPos.x, finalPos.y);
    }
    setLocalPos(null);
  };

  const useAbsolute = hasCustom || localPos !== null;

  return (
    <>
      {enabled && dragging && snap.v && (
        <div className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-px bg-[#0ab0c4] shadow-[0_0_8px_rgba(10,176,196,0.9)] z-50 pointer-events-none" />
      )}
      {enabled && dragging && snap.h && (
        <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-px bg-[#0ab0c4] shadow-[0_0_8px_rgba(10,176,196,0.9)] z-50 pointer-events-none" />
      )}
      <div
        ref={containerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        style={
          useAbsolute
            ? {
                position: 'absolute',
                left: `${curX}%`,
                top: `${curY}%`,
                transform: 'translate(-50%, -50%)',
                zIndex: 30,
              }
            : undefined
        }
        className={`${className} ${
          enabled
            ? `group/dragtxt cursor-grab active:cursor-grabbing rounded transition-[box-shadow] ${
                dragging
                  ? 'ring-1 ring-[#0ab0c4] shadow-[0_0_0_4px_rgba(10,176,196,0.12)]'
                  : 'hover:ring-1 hover:ring-dashed hover:ring-[#0ab0c4]/70'
              }`
            : ''
        }`}
        title={enabled ? 'Arraste para posicionar o texto na capa' : undefined}
      >
        {children}
        {enabled && (
          <span
            className={`pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded bg-black/75 text-white text-[9px] font-semibold uppercase tracking-wider whitespace-nowrap transition-opacity ${
              dragging ? 'opacity-100' : 'opacity-0 group-hover/dragtxt:opacity-100'
            }`}
          >
            {dragging ? `${Math.round(curX)}% · ${Math.round(curY)}%` : 'Arrastar texto'}
          </span>
        )}
      </div>
    </>
  );
};

