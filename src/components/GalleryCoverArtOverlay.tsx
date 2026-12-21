import React from 'react';
import {
  EditorialOrnamentId,
  GALLERY_EDITORIAL_PRESET_MAP,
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
}

/**
 * Renders any of the 12 Celso Modeneze-inspired editorial cover layouts
 * directly inside the public Gallery Cover Hero Media container.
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
}) => {
  const preset = GALLERY_EDITORIAL_PRESET_MAP[layoutId];
  if (!preset) return null;

  const textColorStyle = customTextColor ? { color: customTextColor } : undefined;
  const resolvedEyebrow = eyebrow?.trim() || preset.defaultEyebrow || brandLabel || '';
  const [partA, partB] = splitEditorialTitle(title);
  const verticalLines = splitVerticalEditorial(title);

  // Derive 2-letter monogram for crest/seal styles
  const monogram = (
    partB ? `${partA[0] || ''}${partB[0] || ''}` : partA.slice(0, 2)
  ).toUpperCase();

  // 1. Stacked Editorial Magazine Masthead (FRIDA / DAVID)
  if (layoutId === 'revista_empilhada') {
    return (
      <div
        className="absolute inset-0 z-20 p-5 sm:p-10 flex flex-col items-center justify-center text-center text-white"
        style={textColorStyle}
      >
        {resolvedEyebrow && (
          <p
            style={{ fontFamily: dateFont }}
            className="text-[10px] sm:text-xs font-medium uppercase tracking-[0.4em] opacity-90 mb-3 sm:mb-4 drop-shadow-[0_1px_6px_rgba(0,0,0,0.45)]"
          >
            {resolvedEyebrow}
          </p>
        )}
        {showTitle && (
          <h1
            style={{
              fontFamily: titleFont,
              letterSpacing: titleTracking || '0.03em',
              ['--fs-mob' as any]: `${Math.max(titleMob, 42)}px`,
              ['--fs-desk' as any]: `${Math.max(titleDesk, 82)}px`,
            }}
            className="font-normal uppercase leading-[0.88] break-words max-w-[92%] drop-shadow-[0_4px_24px_rgba(0,0,0,0.4)] text-[length:var(--fs-mob)] md:text-[length:var(--fs-desk)]"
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
                id="gallerySealTopArc"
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
              <textPath href="#gallerySealTopArc" startOffset="25%" textAnchor="middle">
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

  // 5. Dark Pill / Label Kicker (Giorgia & Marcello — The Wedding)
  if (layoutId === 'faixa_kicker') {
    return (
      <div
        className="absolute inset-0 z-20 p-5 sm:p-10 flex flex-col items-center justify-center text-center text-white"
        style={textColorStyle}
      >
        {resolvedEyebrow && (
          <span
            style={{ fontFamily: dateFont }}
            className="mb-3 sm:mb-4 px-4 sm:px-5 py-1 bg-black/75 text-white border border-white/20 text-[9px] sm:text-[10px] font-medium uppercase tracking-[0.34em]"
          >
            {resolvedEyebrow}
          </span>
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
            className="mt-3 sm:mt-4 uppercase tracking-[0.28em] opacity-90 text-[length:var(--fs-mob)] md:text-[length:var(--fs-desk)]"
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
            preset.uppercase ? 'uppercase' : ''
          } font-normal leading-[0.98] max-w-4xl break-words drop-shadow-[0_3px_18px_rgba(0,0,0,0.45)] text-[length:var(--fs-mob)] md:text-[length:var(--fs-desk)]`}
        >
          {title}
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
