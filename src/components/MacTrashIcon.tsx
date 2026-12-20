import React, { useId } from 'react';

interface MacTrashIconProps {
  full: boolean;
  className?: string;
}

/**
 * Translucent frosted-gray 3D wastebasket icon inspired by macOS Dock Trash.
 * Renders completely standalone with no container background.
 * Switches cleanly between an empty hollow basket and a basket filled with crumpled items.
 */
export function MacTrashIcon({ full, className = 'w-16 h-16' }: MacTrashIconProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const id = (name: string) => `mactrash-${uid}-${name}`;

  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        {/* Ground shadow */}
        <radialGradient id={id('shadow')} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#1f2937" stopOpacity="0.24" />
          <stop offset="55%" stopColor="#1f2937" stopOpacity="0.10" />
          <stop offset="100%" stopColor="#1f2937" stopOpacity="0" />
        </radialGradient>

        {/* Back hollow interior */}
        <linearGradient id={id('interior')} x1="60" y1="22" x2="60" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6b7280" stopOpacity="0.58" />
          <stop offset="48%" stopColor="#9ca3af" stopOpacity="0.46" />
          <stop offset="100%" stopColor="#d1d5db" stopOpacity="0.34" />
        </linearGradient>

        {/* Outer frosted rim */}
        <linearGradient id={id('rim')} x1="20" y1="24" x2="100" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#e5e7eb" stopOpacity="0.92" />
          <stop offset="30%" stopColor="#f3f4f6" stopOpacity="0.95" />
          <stop offset="70%" stopColor="#d1d5db" stopOpacity="0.88" />
          <stop offset="100%" stopColor="#9ca3af" stopOpacity="0.82" />
        </linearGradient>

        {/* Semi-transparent frosted gray body (horizontal glass shading) */}
        <linearGradient id={id('body-h')} x1="18" y1="60" x2="102" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#8e949c" stopOpacity="0.62" />
          <stop offset="9%" stopColor="#d7dbe0" stopOpacity="0.72" />
          <stop offset="22%" stopColor="#eceff2" stopOpacity="0.66" />
          <stop offset="50%" stopColor="#cbd0d6" stopOpacity="0.58" />
          <stop offset="78%" stopColor="#bfc5cc" stopOpacity="0.64" />
          <stop offset="91%" stopColor="#d6dae0" stopOpacity="0.74" />
          <stop offset="100%" stopColor="#848b94" stopOpacity="0.62" />
        </linearGradient>

        {/* Vertical shading across body to give rounded 3D base */}
        <linearGradient id={id('body-v')} x1="60" y1="28" x2="60" y2="106" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.28" />
          <stop offset="45%" stopColor="#9ca3af" stopOpacity="0.06" />
          <stop offset="82%" stopColor="#6b7280" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#4b5563" stopOpacity="0.34" />
        </linearGradient>

        {/* Left/right crisp edge highlights */}
        <linearGradient id={id('edge-l')} x1="20" y1="30" x2="30" y2="100" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.92" />
          <stop offset="100%" stopColor="#e5e7eb" stopOpacity="0.35" />
        </linearGradient>

        {/* Subtle inner blurred glow behind frosted front */}
        <filter id={id('blur-inside')} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="5.5" />
        </filter>
        <filter id={id('blur-soft')} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="1.4" />
        </filter>

        {/* Clip to body shape */}
        <clipPath id={id('body-clip')}>
          <path d="M22 33 C22 38 38 42.5 60 42.5 C82 42.5 98 38 98 33 L90.8 92.5 C89.6 101.2 82.8 106 60 106 C37.2 106 30.4 101.2 29.2 92.5 Z" />
        </clipPath>

        {/* Clip to upper opening + space above rim so crumpled items sit realistically inside */}
        <clipPath id={id('contents-clip')}>
          <path d="M16 4 H104 V31.5 C104 37.5 84.5 41.8 60 41.8 C35.5 41.8 16 37.5 16 31.5 Z" />
        </clipPath>

        {/* Crumpled paper gradients */}
        <linearGradient id={id('paper-gray')} x1="28" y1="16" x2="54" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f9fafb" />
          <stop offset="48%" stopColor="#cbd5e1" />
          <stop offset="100%" stopColor="#6b7280" />
        </linearGradient>
        <linearGradient id={id('paper-yellow')} x1="48" y1="20" x2="64" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="55%" stopColor="#facc15" />
          <stop offset="100%" stopColor="#ca8a04" />
        </linearGradient>
        <linearGradient id={id('paper-pink-blue')} x1="58" y1="14" x2="80" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="42%" stopColor="#6366f1" />
          <stop offset="76%" stopColor="#fb7185" />
          <stop offset="100%" stopColor="#f97316" />
        </linearGradient>
        <linearGradient id={id('paper-blue')} x1="76" y1="15" x2="94" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#bae6fd" />
          <stop offset="52%" stopColor="#0ea5e9" />
          <stop offset="100%" stopColor="#0369a1" />
        </linearGradient>
        <linearGradient id={id('paper-white')} x1="36" y1="12" x2="56" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="60%" stopColor="#e5e7eb" />
          <stop offset="100%" stopColor="#9ca3af" />
        </linearGradient>
      </defs>

      {/* Soft contact shadow */}
      <ellipse cx="60" cy="106.5" rx="34" ry="7.5" fill={`url(#${id('shadow')})`} />

      {/* Back rim outer silhouette */}
      <ellipse cx="60" cy="31" rx="39" ry="11.5" fill={`url(#${id('rim')})`} />

      {/* Empty hollow interior (visible clearly when empty, behind items when full) */}
      <ellipse cx="60" cy="31.5" rx="35.2" ry="8.8" fill={`url(#${id('interior')})`} />

      {/* Inner back wall subtle depth */}
      <path
        d="M25.5 32.5 C25.5 36.8 40.5 40.2 60 40.2 C79.5 40.2 94.5 36.8 94.5 32.5 C94.5 35.4 79.2 38.8 60 38.8 C40.8 38.8 25.5 35.4 25.5 32.5 Z"
        fill="#4b5563"
        fillOpacity="0.22"
      />

      {/* FULL state: crumpled colorful papers peeking out the top opening */}
      {full && (
        <g clipPath={`url(#${id('contents-clip')})`}>
          {/* Soft paper shadow inside opening */}
          <ellipse cx="60" cy="36" rx="32" ry="7" fill="#374151" fillOpacity="0.28" filter={`url(#${id('blur-soft')})`} />

          {/* Back white/gray crumpled sheet peeking on left */}
          <path
            d="M34 33 L36 16.5 L44 13.5 L50 17 L48 34 Z"
            fill={`url(#${id('paper-white')})`}
          />
          <path
            d="M38 18 L43 15.5 L46 21 L40.5 23 Z"
            fill="#9ca3af"
            fillOpacity="0.45"
          />

          {/* Left crumpled silver-gray ball */}
          <path
            d="M26 36 C25.5 29 29.5 22 36 21 C42.5 20 48.5 24 50 31 L50 38 L26 38 Z"
            fill={`url(#${id('paper-gray')})`}
          />
          <path
            d="M31 28 C35 24 41 25 45 29 C40 28 36 29 31 33 Z"
            fill="#ffffff"
            fillOpacity="0.42"
          />
          <path
            d="M29 33 C34 30 40 31 46 34"
            stroke="#4b5563"
            strokeOpacity="0.35"
            strokeWidth="1.2"
            strokeLinecap="round"
          />

          {/* Center-left crumpled yellow sheet */}
          <path
            d="M46 36 L49 23.5 L56.5 21.5 L62.5 27 L60 38 Z"
            fill={`url(#${id('paper-yellow')})`}
          />
          <path
            d="M50.5 26.5 L55.5 23.5 L58 31 L52 30 Z"
            fill="#fef9c3"
            fillOpacity="0.65"
          />
          <path
            d="M51 32 L57 29.5 L59 35"
            stroke="#a16207"
            strokeOpacity="0.42"
            strokeWidth="1.2"
            strokeLinecap="round"
          />

          {/* Center-right vibrant folded rainbow/blue-coral sheet */}
          <path
            d="M56 36 L58.5 22.5 L66 15.5 L77 21 L82 32 L78 39 Z"
            fill={`url(#${id('paper-pink-blue')})`}
          />
          <path
            d="M59.5 25 L66.5 17.8 L74 22.5 L65 28 Z"
            fill="#7dd3fc"
            fillOpacity="0.55"
          />
          <path
            d="M61 31.5 C67 28.5 74 29 79 32.5 L76 38 L61 38 Z"
            fill="#ef4444"
            fillOpacity="0.55"
          />

          {/* Right crumpled cyan-blue paper */}
          <path
            d="M78 37 L80 23 L86.5 16.5 L92.5 20.5 L93.5 35 L86 40 Z"
            fill={`url(#${id('paper-blue')})`}
          />
          <path
            d="M82 23.5 L86.5 19 L89 26 L83 28 Z"
            fill="#e0f2fe"
            fillOpacity="0.62"
          />
          <path
            d="M82.5 31 L89.5 28 L91 34"
            stroke="#0c4a6e"
            strokeOpacity="0.38"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        </g>
      )}

      {/* Translucent frosted-gray wastebasket body */}
      <g clipPath={`url(#${id('body-clip')})`}>
        {/* Soft blurred shadows/colors glowing through translucent frosted glass when FULL */}
        {full && (
          <g filter={`url(#${id('blur-inside')})`} opacity="0.76">
            <ellipse cx="40" cy="52" rx="15" ry="20" fill="#6b7280" fillOpacity="0.62" />
            <ellipse cx="54" cy="57" rx="12" ry="17" fill="#eab308" fillOpacity="0.52" />
            <ellipse cx="69" cy="53" rx="15" ry="21" fill="#ec4899" fillOpacity="0.45" />
            <ellipse cx="80" cy="51" rx="13" ry="18" fill="#0ea5e9" fillOpacity="0.58" />
            <ellipse cx="60" cy="76" rx="24" ry="16" fill="#6b7280" fillOpacity="0.32" />
          </g>
        )}

        {/* Primary frosted translucent gray shell */}
        <path
          d="M22 33 C22 38 38 42.5 60 42.5 C82 42.5 98 38 98 33 L90.8 92.5 C89.6 101.2 82.8 106 60 106 C37.2 106 30.4 101.2 29.2 92.5 Z"
          fill={`url(#${id('body-h')})`}
        />

        {/* Vertical 3D curvature shading */}
        <path
          d="M22 33 C22 38 38 42.5 60 42.5 C82 42.5 98 38 98 33 L90.8 92.5 C89.6 101.2 82.8 106 60 106 C37.2 106 30.4 101.2 29.2 92.5 Z"
          fill={`url(#${id('body-v')})`}
        />

        {/* Smooth soft glass reflection sheen along left and right curves */}
        <g filter={`url(#${id('blur-soft')})`}>
          <path
            d="M24.8 36 L31.2 92 C31.7 96.2 33.8 99.1 37.2 100.6 L33.8 38.8 Z"
            fill="#ffffff"
            fillOpacity="0.30"
          />
          <path
            d="M95.2 36 L88.8 92 C88.3 96.2 86.2 99.1 82.8 100.6 L86.2 38.8 Z"
            fill="#ffffff"
            fillOpacity="0.26"
          />
        </g>

        {/* Subtle translucent bottom inner bevel */}
        <ellipse cx="60" cy="100.5" rx="28" ry="5.5" fill="#ffffff" fillOpacity="0.24" />
      </g>

      {/* Subtle crisp rim bevel & outline */}
      <path
        d="M22.2 32.8 C22.2 38.2 38.8 42.3 60 42.3 C81.2 42.3 97.8 38.2 97.8 32.8"
        stroke="#ffffff"
        strokeOpacity="0.72"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <ellipse
        cx="60"
        cy="31"
        rx="38.2"
        ry="10.8"
        stroke="#ffffff"
        strokeOpacity="0.52"
        strokeWidth="1"
      />
      <path
        d="M22 33 L29.2 92.5 C30.4 101.2 37.2 106 60 106 C82.8 106 89.6 101.2 90.8 92.5 L98 33"
        stroke={`url(#${id('edge-l')})`}
        strokeWidth="0.9"
        strokeOpacity="0.55"
      />
    </svg>
  );
}
