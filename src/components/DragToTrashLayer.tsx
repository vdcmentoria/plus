import React, { useId } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Folder, Image as ImageIcon } from 'lucide-react';

export interface ActiveDragTrashItem {
  id: string;
  title: string;
  previewUrl: string | null;
  isFolder: boolean;
  x: number;
  y: number;
}

export interface FallingPaperDrop {
  id: string;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  previewUrl: string | null;
  isFolder: boolean;
}

interface CrumpledPaperBallProps {
  previewUrl?: string | null;
  isFolder?: boolean;
  size?: number;
}

/**
 * Faceted crumpled paper ball SVG with optional subtle cover tint peeking through the folds.
 */
export function CrumpledPaperBall({ previewUrl, isFolder, size = 46 }: CrumpledPaperBallProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const id = (name: string) => `cpb-${uid}-${name}`;

  return (
    <div
      className="relative flex items-center justify-center select-none pointer-events-none"
      style={{ width: size, height: size }}
    >
      <svg
        viewBox="0 0 80 80"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full drop-shadow-[0_6px_12px_rgba(0,0,0,0.22)]"
      >
        <defs>
          <radialGradient id={id('base')} cx="35%" cy="28%" r="72%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="52%" stopColor="#e5e7eb" />
            <stop offset="100%" stopColor="#9ca3af" />
          </radialGradient>
          <linearGradient id={id('fold-dark')} x1="15" y1="20" x2="65" y2="68" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#d1d5db" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#6b7280" stopOpacity="0.75" />
          </linearGradient>
          <clipPath id={id('clip')}>
            <path d="M40 7 L54 11 L66 19 L72 34 L70 50 L60 64 L46 72 L30 70 L17 61 L9 47 L11 31 L19 18 L31 11 Z" />
          </clipPath>
        </defs>

        {/* Organic crumpled silhouette */}
        <path
          d="M40 7 L54 11 L66 19 L72 34 L70 50 L60 64 L46 72 L30 70 L17 61 L9 47 L11 31 L19 18 L31 11 Z"
          fill={`url(#${id('base')})`}
        />

        {/* Subtle peek of the dragged cover image/folder color inside folds */}
        <g clipPath={`url(#${id('clip')})`}>
          {previewUrl ? (
            <image
              href={previewUrl}
              x="6"
              y="6"
              width="68"
              height="68"
              preserveAspectRatio="xMidYMid slice"
              opacity="0.34"
            />
          ) : isFolder ? (
            <rect x="0" y="0" width="80" height="80" fill="#cbd5e1" fillOpacity="0.35" />
          ) : null}

          {/* Faceted paper crease planes */}
          <path d="M11 31 L34 26 L40 7 L19 18 Z" fill="#ffffff" fillOpacity="0.58" />
          <path d="M40 7 L34 26 L56 22 L54 11 Z" fill="#f3f4f6" fillOpacity="0.45" />
          <path d="M56 22 L66 19 L72 34 L50 40 Z" fill="#9ca3af" fillOpacity="0.44" />
          <path d="M34 26 L50 40 L29 48 L11 31 Z" fill="#ffffff" fillOpacity="0.32" />
          <path d="M50 40 L70 50 L60 64 L44 54 Z" fill={`url(#${id('fold-dark')})`} fillOpacity="0.55" />
          <path d="M29 48 L44 54 L46 72 L30 70 L17 61 Z" fill="#9ca3af" fillOpacity="0.42" />
          <path d="M9 47 L29 48 L17 61 Z" fill="#6b7280" fillOpacity="0.32" />
          <path d="M50 40 L72 34 L70 50 Z" fill="#e5e7eb" fillOpacity="0.46" />
          <path d="M34 26 L56 22 L50 40 Z" fill="#d1d5db" fillOpacity="0.52" />

          {/* Crisp crease lines */}
          <path
            d="M11 31 L34 26 L56 22 L66 19 M34 26 L40 7 M34 26 L50 40 L44 54 L29 48 L34 26 M29 48 L9 47 M29 48 L17 61 M44 54 L60 64 M44 54 L46 72 M50 40 L70 50 M50 40 L72 34"
            stroke="#4b5563"
            strokeOpacity="0.36"
            strokeWidth="1.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Top specular edge */}
          <path
            d="M19 20 L34 12 L48 13"
            stroke="#ffffff"
            strokeOpacity="0.88"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </g>

        <path
          d="M40 7 L54 11 L66 19 L72 34 L70 50 L60 64 L46 72 L30 70 L17 61 L9 47 L11 31 L19 18 L31 11 Z"
          stroke="#6b7280"
          strokeOpacity="0.22"
          strokeWidth="1"
        />
      </svg>
    </div>
  );
}

interface DragToTrashLayerProps {
  draggingItem: ActiveDragTrashItem | null;
  isOverTrash: boolean;
  fallingDrop: FallingPaperDrop | null;
}

/**
 * Floating drag overlay:
 * - Renders the dragged gallery/folder card under the cursor.
 * - Morphs smoothly into a crumpled paper ball ONLY while hovering over the trash icon.
 * - Uncrumples back into the flat card if moved away without dropping.
 * - Animates the crumpled ball dropping into the trash opening on release.
 */
export function DragToTrashLayer({
  draggingItem,
  isOverTrash,
  fallingDrop,
}: DragToTrashLayerProps) {
  return (
    <div className="fixed inset-0 pointer-events-none z-[180] overflow-hidden" aria-hidden="true">
      {/* Cursor-following dragged card / crumpled paper ball */}
      <AnimatePresence>
        {draggingItem && (
          <div
            className="fixed top-0 left-0 will-change-transform"
            style={{
              transform: `translate3d(${draggingItem.x}px, ${draggingItem.y}px, 0) translate(-50%, -50%)`,
            }}
          >
            <div className="relative flex items-center justify-center">
              {/* Flat card preview (folds/shrinks when over trash; unfolds smoothly when leaving) */}
              <motion.div
                initial={{ opacity: 0, scale: 0.9, rotate: 0 }}
                animate={
                  isOverTrash
                    ? {
                        opacity: 0,
                        scale: 0.24,
                        rotate: -28,
                        borderRadius: '44% 56% 38% 62% / 58% 42% 58% 42%',
                      }
                    : {
                        opacity: 0.95,
                        scale: 1,
                        rotate: -3,
                        borderRadius: '18px',
                      }
                }
                exit={{ opacity: 0, scale: 0.6 }}
                transition={{ type: 'spring', stiffness: 420, damping: 28, mass: 0.7 }}
                className="w-24 h-28 bg-white dark:bg-zinc-900 shadow-2xl border border-gray-200/80 dark:border-zinc-700 overflow-hidden flex flex-col"
              >
                <div className="flex-1 bg-gray-100 dark:bg-zinc-800 relative flex items-center justify-center overflow-hidden">
                  {draggingItem.previewUrl ? (
                    <img
                      src={draggingItem.previewUrl}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  ) : draggingItem.isFolder ? (
                    <Folder className="w-9 h-9 text-gray-500 dark:text-zinc-400" />
                  ) : (
                    <ImageIcon className="w-8 h-8 text-gray-400 dark:text-zinc-500" />
                  )}
                </div>
                <div className="px-2 py-1.5 bg-white dark:bg-zinc-900 text-[10px] font-semibold text-gray-800 dark:text-zinc-100 truncate text-center">
                  {draggingItem.title}
                </div>
              </motion.div>

              {/* Crumpled paper ball (appears ONLY while hovering over the trash icon) */}
              <motion.div
                initial={false}
                animate={
                  isOverTrash
                    ? { opacity: 1, scale: 1, rotate: -14 }
                    : { opacity: 0, scale: 0.35, rotate: 24 }
                }
                transition={{ type: 'spring', stiffness: 440, damping: 24, mass: 0.65 }}
                className="absolute inset-0 flex items-center justify-center"
              >
                <motion.div
                  animate={
                    isOverTrash
                      ? { scale: [1, 0.9, 1.04, 0.96, 1], rotate: [-14, -24, -8, -16] }
                      : { scale: 1, rotate: 0 }
                  }
                  transition={
                    isOverTrash
                      ? { duration: 0.45, ease: 'easeOut' }
                      : { duration: 0.2 }
                  }
                >
                  <CrumpledPaperBall
                    previewUrl={draggingItem.previewUrl}
                    isFolder={draggingItem.isFolder}
                    size={54}
                  />
                </motion.div>
              </motion.div>
            </div>
          </div>
        )}
      </AnimatePresence>

      {/* Falling crumpled paper ball dropping into the trash can on release */}
      <AnimatePresence>
        {fallingDrop && (
          <motion.div
            key={fallingDrop.id}
            className="fixed top-0 left-0 will-change-transform"
            style={{ marginLeft: -27, marginTop: -27 }}
            initial={{
              x: fallingDrop.startX,
              y: fallingDrop.startY,
              scale: 1,
              rotate: -16,
              opacity: 1,
            }}
            animate={{
              x: [fallingDrop.startX, (fallingDrop.startX + fallingDrop.targetX) / 2, fallingDrop.targetX],
              y: [fallingDrop.startY, Math.min(fallingDrop.startY, fallingDrop.targetY) - 24, fallingDrop.targetY],
              scale: [1, 0.86, 0.42],
              rotate: [-16, 42, 130],
              opacity: [1, 1, 0],
            }}
            transition={{
              duration: 0.42,
              times: [0, 0.32, 1],
              ease: [0.32, 0.04, 0.72, 0.98],
            }}
          >
            <CrumpledPaperBall
              previewUrl={fallingDrop.previewUrl}
              isFolder={fallingDrop.isFolder}
              size={54}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
