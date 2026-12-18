import React, { useEffect, useId, useRef, useState, useCallback } from 'react';

export type FolderArtVariant = 'aurora' | 'ember' | 'dusk' | 'glacier' | 'verdant' | 'none';

export interface FolderFile {
  id?: string | number;
  name: string;
  meta?: string;
  image?: string;
  href?: string;
  isFolder?: boolean;
}

export interface FolderMenuItem {
  label: string;
  onSelect?: () => void;
  href?: string;
  danger?: boolean;
}

export interface GlassFolderProps {
  label?: string;
  meta?: string;
  tone?: 'light' | 'dark';
  art?: FolderArtVariant;
  image?: string;
  files?: FolderFile[];
  action?: 'more' | 'none';
  menu?: FolderMenuItem[];
  labelPlacement?: 'bottom-left' | 'top-left';
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  onFileSelect?: (file: FolderFile, index: number) => void;
  onPrimaryAction?: () => void;
  onDoubleClick?: () => void;
  width?: number;
  fitContainer?: boolean;
  className?: string;
}

const BACKDROP_GRADIENTS: Record<Exclude<FolderArtVariant, 'none'>, string> = {
  aurora:
    'radial-gradient(125% 110% at 15% 18%, #f2e8df 0%, #e4b7ac 24%, #bf463e 48%, #262335 74%, #5d86b0 100%)',
  ember:
    'radial-gradient(130% 115% at 78% 14%, #ff8b5e 0%, #e14228 28%, #8f1d18 50%, #1c2d35 76%, #0b0d10 100%)',
  dusk:
    'radial-gradient(120% 110% at 22% 16%, #f8dfc9 0%, #dd9c76 28%, #9e472c 52%, #3d284d 78%, #15101c 100%)',
  glacier:
    'linear-gradient(145deg, #f8fafc 0%, #dce6ef 35%, #b2c5d6 68%, #eff4f8 100%)',
  verdant:
    'radial-gradient(130% 110% at 80% 20%, #f1df9d 0%, #b39246 30%, #446a4e 58%, #162b21 82%, #0a0f0c 100%)',
};

const STAGE_W = 340;
const STAGE_H = 272;
const HEADROOM = 52;
const FRONT_TOP = 76;
const FRONT_H = STAGE_H - FRONT_TOP;

const BACK_CLIP_PATH =
  'M0 54A22 22 0 0 1 22 32L148 32C170 32 174 0 198 0L318 0A22 22 0 0 1 340 22L340 250A22 22 0 0 1 318 272L22 272A22 22 0 0 1 0 250Z';

const FRONT_CLIP_PATH = `M0 22A22 22 0 0 1 22 0L116 0C142 0 146 32 172 32L318 32A22 22 0 0 1 340 54L340 ${
  FRONT_H - 22
}A22 22 0 0 1 318 ${FRONT_H}L22 ${FRONT_H}A22 22 0 0 1 0 ${FRONT_H - 22}Z`;

let styleInjected = false;

const GLASS_FOLDER_STYLES = `
.fp-gf-root {
  --fp-px: 0;
  --fp-py: 0;
  --fp-hinge: 0deg;
  --fp-lift: 40px;
  --fp-spread: 0px;
  --fp-fan: 0deg;
  --fp-stack: 14px;
  --fp-ink: #161618;
  --fp-ink-muted: rgba(22, 22, 24, 0.56);
  position: relative;
  display: inline-block;
  flex: none;
  vertical-align: top;
  isolation: isolate;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}
.fp-gf-root[data-tone="dark"] {
  --fp-ink: #f5f5f7;
  --fp-ink-muted: rgba(245, 245, 247, 0.62);
}
.fp-gf-root:hover,
.fp-gf-root:focus-within {
  --fp-hinge: -10deg;
  --fp-lift: -30px;
  --fp-spread: 8px;
  --fp-fan: 1.5deg;
  --fp-stack: 11px;
}
.fp-gf-root[data-open="true"] {
  --fp-hinge: -23deg;
  --fp-lift: -90px;
  --fp-spread: 36px;
  --fp-fan: 4.8deg;
  --fp-stack: 28px;
}

.fp-gf-stage {
  position: absolute;
  left: 0;
  top: 0;
  width: 340px;
  height: 272px;
  transform-origin: 0 0;
}
.fp-gf-tilt {
  position: absolute;
  inset: 0;
  transform: perspective(1350px) rotateX(calc(var(--fp-py) * -3deg)) rotateY(calc(var(--fp-px) * 3.8deg));
  transition: transform 0.75s cubic-bezier(0.2, 0.8, 0.2, 1);
}
.fp-gf-shadow {
  position: absolute;
  left: 20px;
  right: 20px;
  bottom: -6px;
  height: 54px;
  border-radius: 999px;
  background: rgba(15, 18, 24, 0.28);
  filter: blur(22px);
  transform: translateX(calc(var(--fp-px) * -7px));
  transition: transform 0.75s cubic-bezier(0.2, 0.8, 0.2, 1);
  pointer-events: none;
}
.fp-gf-root[data-tone="dark"] .fp-gf-shadow {
  background: rgba(0, 0, 0, 0.62);
}

.fp-gf-back {
  position: absolute;
  inset: 0;
  overflow: hidden;
  background: linear-gradient(180deg, #f2f2f4 0%, #e1e1e5 100%);
}
.fp-gf-root[data-tone="dark"] .fp-gf-back {
  background: linear-gradient(180deg, #2b2b30 0%, #141417 100%);
}
.fp-gf-back-media {
  position: absolute;
  inset: -12px;
  width: calc(100% + 24px);
  height: calc(100% + 24px);
  object-fit: cover;
  transform: translate(calc(var(--fp-px) * -6px), calc(var(--fp-py) * -5px)) scale(1.02);
  transition: transform 0.9s cubic-bezier(0.2, 0.8, 0.2, 1);
}
.fp-gf-back-sheen {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.24) 0%, rgba(255, 255, 255, 0) 26%),
    radial-gradient(110% 80% at 82% 0%, rgba(255, 255, 255, 0.18), transparent 62%);
}
.fp-gf-rim {
  position: absolute;
  left: 0;
  top: 0;
  pointer-events: none;
  fill: none;
  overflow: visible;
}
.fp-gf-back-rim path {
  stroke: rgba(255, 255, 255, 0.5);
  stroke-width: 1.1;
}
.fp-gf-root[data-tone="dark"] .fp-gf-back-rim path {
  stroke: rgba(255, 255, 255, 0.16);
}

.fp-gf-cards {
  position: absolute;
  inset: 0;
  z-index: 5;
  pointer-events: none;
  clip-path: inset(-360px -360px 10px -360px);
}
.fp-gf-card {
  all: unset;
  box-sizing: border-box;
  position: absolute;
  left: 34px;
  top: 96px;
  width: 272px;
  height: 180px;
  border-radius: 16px;
  overflow: hidden;
  cursor: pointer;
  pointer-events: auto;
  background: linear-gradient(180deg, #ffffff 0%, #f3f3f1 100%);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.92),
    0 0 0 0.5px rgba(0, 0, 0, 0.1),
    0 10px 24px -8px rgba(10, 12, 20, 0.28);
  transform-origin: 50% 100%;
  transform:
    translate(
      calc(var(--fp-jx, 0px) + var(--fp-slot, 0) * var(--fp-spread)),
      calc(var(--fp-lift) + var(--fp-depth, 0) * var(--fp-stack) * -1)
    )
    rotate(calc(var(--fp-jr, 0deg) + var(--fp-slot, 0) * var(--fp-fan)));
  transition:
    transform 0.68s cubic-bezier(0.32, 1.32, 0.48, 1) calc(var(--fp-depth, 0) * 35ms),
    box-shadow 0.35s ease;
}
.fp-gf-root[data-tone="dark"] .fp-gf-card {
  background: linear-gradient(180deg, #2d2d32 0%, #1d1d21 100%);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.14),
    0 0 0 0.5px rgba(255, 255, 255, 0.08),
    0 12px 26px -8px rgba(0, 0, 0, 0.68);
}
.fp-gf-card--photo {
  background: #1a1a1d;
}
.fp-gf-root[data-open="true"] .fp-gf-card:hover,
.fp-gf-root[data-open="true"] .fp-gf-card:focus-visible {
  transform:
    translate(
      calc(var(--fp-jx, 0px) + var(--fp-slot, 0) * var(--fp-spread)),
      calc(var(--fp-lift) + var(--fp-depth, 0) * var(--fp-stack) * -1 - 18px)
    )
    rotate(calc(var(--fp-slot, 0) * var(--fp-fan) * 0.55));
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.9),
    0 0 0 0.5px rgba(0, 0, 0, 0.12),
    0 20px 38px -10px rgba(10, 12, 20, 0.42);
  transition-delay: 0s;
}
.fp-gf-card-img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.fp-gf-card--photo::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: linear-gradient(180deg, rgba(0, 0, 0, 0.48) 0%, rgba(0, 0, 0, 0) 42%);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.22);
  pointer-events: none;
}
.fp-gf-card-head {
  position: absolute;
  left: 14px;
  right: 14px;
  top: 11px;
  z-index: 2;
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  white-space: nowrap;
}
.fp-gf-card-title {
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: 12.5px;
  font-weight: 600;
  color: #18181b;
}
.fp-gf-card-meta {
  flex: none;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 10px;
  color: rgba(24, 24, 27, 0.52);
}
.fp-gf-card--photo .fp-gf-card-title,
.fp-gf-root[data-tone="dark"] .fp-gf-card-title {
  color: #fafafa;
}
.fp-gf-card--photo .fp-gf-card-meta,
.fp-gf-root[data-tone="dark"] .fp-gf-card-meta {
  color: rgba(250, 250, 250, 0.72);
}
.fp-gf-paper-lines {
  position: absolute;
  left: 14px;
  right: 14px;
  top: 40px;
  display: flex;
  flex-direction: column;
  gap: 9px;
}
.fp-gf-paper-lines i {
  display: block;
  height: 5px;
  border-radius: 3px;
  background: rgba(24, 24, 27, 0.08);
}
.fp-gf-paper-lines i:first-child {
  height: 8px;
  background: rgba(24, 24, 27, 0.14);
}
.fp-gf-root[data-tone="dark"] .fp-gf-paper-lines i {
  background: rgba(255, 255, 255, 0.09);
}

.fp-gf-front {
  position: absolute;
  left: 0;
  top: 76px;
  width: 340px;
  height: 196px;
  z-index: 10;
  -webkit-backdrop-filter: blur(22px) saturate(1.55);
  backdrop-filter: blur(22px) saturate(1.55);
  transform-origin: 50% 100%;
  transform: perspective(780px) rotateX(var(--fp-hinge));
  transition: transform 0.72s cubic-bezier(0.32, 1.32, 0.48, 1);
}
.fp-gf-tint {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    180deg,
    rgba(255, 255, 255, 0.2) 0%,
    rgba(255, 255, 255, 0.56) 44%,
    rgba(252, 252, 253, 0.94) 100%
  );
}
.fp-gf-root[data-tone="dark"] .fp-gf-tint {
  background: linear-gradient(
    180deg,
    rgba(22, 22, 26, 0.24) 0%,
    rgba(16, 16, 20, 0.68) 46%,
    rgba(10, 10, 12, 0.94) 100%
  );
}
.fp-gf-spec {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: radial-gradient(
    250px 190px at calc(50% + var(--fp-px) * 44%) calc(28% + var(--fp-py) * 38%),
    rgba(255, 255, 255, 0.55),
    rgba(255, 255, 255, 0) 70%
  );
  mix-blend-mode: soft-light;
  opacity: 0.9;
}
.fp-gf-root[data-tone="dark"] .fp-gf-spec {
  mix-blend-mode: screen;
  opacity: 0.16;
}
.fp-gf-front-rim path {
  stroke-width: 2.3;
}
.fp-gf-root[data-tone="dark"] .fp-gf-front-rim {
  opacity: 0.55;
}
.fp-gf-hit {
  all: unset;
  position: absolute;
  inset: 0;
  z-index: 1;
  cursor: pointer;
}
.fp-gf-label {
  position: absolute;
  z-index: 2;
  display: flex;
  flex-direction: column;
  gap: 4px;
  max-width: 210px;
  pointer-events: none;
  color: var(--fp-ink);
}
.fp-gf-root[data-place="bottom-left"] .fp-gf-label {
  left: 26px;
  bottom: 28px;
}
.fp-gf-root[data-place="top-left"] .fp-gf-label {
  left: 26px;
  top: 30px;
}
.fp-gf-title {
  font-size: 18px;
  font-weight: 600;
  line-height: 1.18;
  letter-spacing: -0.015em;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.fp-gf-meta {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12px;
  letter-spacing: 0.02em;
  color: var(--fp-ink-muted);
  white-space: nowrap;
}

.fp-gf-key {
  all: unset;
  box-sizing: border-box;
  position: absolute;
  right: 22px;
  bottom: 22px;
  z-index: 14;
  width: 56px;
  height: 56px;
  border-radius: 18px;
  display: grid;
  place-items: center;
  cursor: pointer;
  color: #141416;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.94) 0%, rgba(228, 228, 232, 0.84) 100%);
  -webkit-backdrop-filter: blur(12px);
  backdrop-filter: blur(12px);
  box-shadow:
    inset 0 1px 0 #ffffff,
    inset 0 -2px 4px rgba(0, 0, 0, 0.06),
    0 0 0 1px rgba(0, 0, 0, 0.14),
    0 10px 18px -8px rgba(0, 0, 0, 0.28);
  transition: transform 0.3s cubic-bezier(0.32, 1.32, 0.48, 1), box-shadow 0.3s ease;
}
.fp-gf-root[data-tone="dark"] .fp-gf-key {
  color: #f5f5f7;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.16) 0%, rgba(255, 255, 255, 0.06) 100%);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.22),
    0 0 0 1px rgba(255, 255, 255, 0.12),
    0 10px 18px -8px rgba(0, 0, 0, 0.62);
}
.fp-gf-key:hover {
  transform: translateY(-2px);
}
.fp-gf-key:active {
  transform: scale(0.94);
}
.fp-gf-menu {
  position: absolute;
  right: 22px;
  bottom: 88px;
  z-index: 30;
  min-width: 196px;
  padding: 6px;
  border-radius: 16px;
  display: flex;
  flex-direction: column;
  gap: 2px;
  background: rgba(252, 252, 254, 0.86);
  -webkit-backdrop-filter: blur(24px) saturate(1.65);
  backdrop-filter: blur(24px) saturate(1.65);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.92),
    0 0 0 0.5px rgba(0, 0, 0, 0.14),
    0 24px 48px -16px rgba(10, 12, 20, 0.42);
  transform-origin: 100% 100%;
  opacity: 0;
  visibility: hidden;
  transform: translateY(6px) scale(0.94);
  transition: opacity 0.18s ease, transform 0.28s cubic-bezier(0.32, 1.32, 0.48, 1), visibility 0s 0.28s;
}
.fp-gf-menu[data-open="true"] {
  opacity: 1;
  visibility: visible;
  transform: none;
  transition-delay: 0s;
}
.fp-gf-root[data-tone="dark"] .fp-gf-menu {
  background: rgba(28, 28, 32, 0.88);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.12),
    0 0 0 0.5px rgba(255, 255, 255, 0.12),
    0 24px 48px -16px rgba(0, 0, 0, 0.8);
}
.fp-gf-menu-item {
  all: unset;
  box-sizing: border-box;
  display: block;
  width: 100%;
  padding: 9px 12px;
  border-radius: 10px;
  font-size: 13.5px;
  font-weight: 500;
  color: #18181b;
  cursor: pointer;
  text-decoration: none;
}
.fp-gf-root[data-tone="dark"] .fp-gf-menu-item {
  color: #f4f4f5;
}
.fp-gf-menu-item:hover,
.fp-gf-menu-item:focus-visible {
  background: rgba(24, 24, 27, 0.08);
}
.fp-gf-root[data-tone="dark"] .fp-gf-menu-item:hover,
.fp-gf-root[data-tone="dark"] .fp-gf-menu-item:focus-visible {
  background: rgba(255, 255, 255, 0.1);
}
.fp-gf-menu-item--danger {
  color: #d92d20;
}
.fp-gf-root[data-tone="dark"] .fp-gf-menu-item--danger {
  color: #ff6b5e;
}
`;

function ensureStyles() {
  if (styleInjected || typeof document === 'undefined') return;
  if (document.getElementById('fp-glass-folder-styles')) {
    styleInjected = true;
    return;
  }
  const el = document.createElement('style');
  el.id = 'fp-glass-folder-styles';
  el.textContent = GLASS_FOLDER_STYLES;
  document.head.appendChild(el);
  styleInjected = true;
}

function stableJitter(seedStr: string): { x: number; r: number } {
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    h = Math.imul(h ^ seedStr.charCodeAt(i), 16777619);
  }
  const a = ((h >>> 0) % 1000) / 1000;
  const b = (((h * 31) >>> 0) % 1000) / 1000;
  return {
    x: (a - 0.5) * 9,
    r: (b - 0.5) * 2.8,
  };
}

export default function GlassFolder({
  label = 'Pasta',
  meta,
  tone = 'light',
  art = 'aurora',
  image,
  files = [],
  action = 'more',
  menu = [],
  labelPlacement = 'bottom-left',
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  onFileSelect,
  onPrimaryAction,
  onDoubleClick,
  width = 300,
  fitContainer = false,
  className,
}: GlassFolderProps) {
  const uid = useId().replace(/:/g, '');
  const wrapperRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const keyRef = useRef<HTMLButtonElement>(null);
  const cardsRef = useRef<HTMLDivElement>(null);

  const [measuredWidth, setMeasuredWidth] = useState<number>(width);
  const [openState, setOpenState] = useState(defaultOpen);
  const [menuOpen, setMenuOpen] = useState(false);

  const isOpen = openProp !== undefined ? openProp : openState;
  const setOpen = useCallback(
    (next: boolean) => {
      if (openProp === undefined) setOpenState(next);
      onOpenChange?.(next);
    },
    [openProp, onOpenChange],
  );

  useEffect(() => {
    ensureStyles();
  }, []);

  useEffect(() => {
    if (!fitContainer) {
      setMeasuredWidth(width);
      return;
    }
    const el = wrapperRef.current;
    if (!el) return;
    const sync = () => {
      const w = el.clientWidth;
      if (w > 40) setMeasuredWidth(Math.min(width, w));
    };
    sync();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    return () => ro.disconnect();
  }, [fitContainer, width]);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    let raf = 0;
    let px = 0;
    let py = 0;
    const commit = () => {
      raf = 0;
      el.style.setProperty('--fp-px', px.toFixed(3));
      el.style.setProperty('--fp-py', py.toFixed(3));
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      px = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      py = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      if (!raf) raf = requestAnimationFrame(commit);
    };
    const onLeave = () => {
      px = 0;
      py = 0;
      if (!raf) raf = requestAnimationFrame(commit);
    };
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', onLeave);
    return () => {
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  useEffect(() => {
    cardsRef.current?.toggleAttribute('inert', !isOpen);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen && !menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (menuOpen) setMenuOpen(false);
      else setOpen(false);
    };
    const onDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (menuOpen && !menuRef.current?.contains(target) && !keyRef.current?.contains(target)) {
        setMenuOpen(false);
      }
      if (isOpen && !menuOpen && !rootRef.current?.contains(target)) {
        setOpen(false);
      }
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown);
    };
  }, [isOpen, menuOpen, setOpen]);

  const effectiveWidth = fitContainer ? measuredWidth : width;
  const scale = effectiveWidth / STAGE_W;
  const visibleFiles = files.slice(-4);
  const count = files.length;
  const metaText = meta ?? (count === 0 ? 'Pasta vazia' : `${count} ${count === 1 ? 'item' : 'itens'}`);

  const handleFrontClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setMenuOpen(false);
    if (visibleFiles.length === 0 && onPrimaryAction) {
      onPrimaryAction();
      return;
    }
    setOpen(!isOpen);
  };

  const handleFrontDoubleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setMenuOpen(false);
    if (onDoubleClick) {
      onDoubleClick();
    } else if (onPrimaryAction) {
      onPrimaryAction();
    }
  };

  const folderEl = (
    <div
      ref={rootRef}
      className={`fp-gf-root ${className || ''}`.trim()}
      data-tone={tone}
      data-open={isOpen ? 'true' : undefined}
      data-place={labelPlacement}
      style={{ width: effectiveWidth, height: (STAGE_H + HEADROOM) * scale }}
      onClick={(e) => e.stopPropagation()}
    >
      <div
        className="fp-gf-stage"
        style={{ transform: `translateY(${HEADROOM * scale}px) scale(${scale})` }}
      >
        <div className="fp-gf-tilt">
          <div className="fp-gf-shadow" aria-hidden="true" />

          {/* Back Panel */}
          <div
            className="fp-gf-back"
            style={{ clipPath: `path('${BACK_CLIP_PATH}')` }}
            aria-hidden="true"
          >
            {image ? (
              <img
                src={image}
                alt=""
                draggable={false}
                referrerPolicy="no-referrer"
                className="fp-gf-back-media"
              />
            ) : art !== 'none' ? (
              <div
                className="fp-gf-back-media"
                style={{ background: BACKDROP_GRADIENTS[art] }}
              />
            ) : null}
            <div className="fp-gf-back-sheen" />
          </div>
          <svg
            className="fp-gf-rim fp-gf-back-rim"
            width={STAGE_W}
            height={STAGE_H}
            viewBox={`0 0 ${STAGE_W} ${STAGE_H}`}
            aria-hidden="true"
          >
            <path d={BACK_CLIP_PATH} />
          </svg>

          {/* Stacked Gallery Cards Inside Pocket */}
          <div ref={cardsRef} className="fp-gf-cards" role="list" aria-label={`Conteúdo de ${label}`}>
            {visibleFiles.map((file, idx) => {
              const slot = visibleFiles.length <= 1 ? 0 : (idx / (visibleFiles.length - 1)) * 2 - 1;
              const depth = visibleFiles.length - 1 - idx;
              const jitter = stableJitter(`${file.id ?? idx}_${file.name}`);
              const hasPhoto = Boolean(file.image);
              const cardStyle = {
                '--fp-slot': slot,
                '--fp-depth': depth,
                '--fp-jx': `${jitter.x.toFixed(2)}px`,
                '--fp-jr': `${jitter.r.toFixed(2)}deg`,
                zIndex: idx + 1,
              } as React.CSSProperties;

              const inner = (
                <>
                  {hasPhoto ? (
                    <img
                      src={file.image}
                      alt=""
                      draggable={false}
                      referrerPolicy="no-referrer"
                      className="fp-gf-card-img"
                    />
                  ) : (
                    <span className="fp-gf-paper-lines" aria-hidden="true">
                      <i style={{ width: '84%' }} />
                      <i style={{ width: '92%' }} />
                      <i style={{ width: '62%' }} />
                      <i style={{ width: '80%' }} />
                      <i style={{ width: '44%' }} />
                    </span>
                  )}
                  <span className="fp-gf-card-head">
                    <span className="fp-gf-card-title">{file.name}</span>
                    {file.meta ? <span className="fp-gf-card-meta">{file.meta}</span> : null}
                  </span>
                </>
              );

              const cardKey = `${file.id ?? file.name}_${idx}`;
              const cardClass = `fp-gf-card${hasPhoto ? ' fp-gf-card--photo' : ''}`;

              return file.href ? (
                <a
                  key={cardKey}
                  role="listitem"
                  href={file.href}
                  className={cardClass}
                  style={cardStyle}
                  onClick={(e) => {
                    e.stopPropagation();
                    onFileSelect?.(file, idx);
                  }}
                >
                  {inner}
                </a>
              ) : (
                <button
                  key={cardKey}
                  type="button"
                  role="listitem"
                  className={cardClass}
                  style={cardStyle}
                  onClick={(e) => {
                    e.stopPropagation();
                    onFileSelect?.(file, idx);
                  }}
                >
                  {inner}
                </button>
              );
            })}
          </div>

          {/* Frosted Glass Front Panel */}
          <div
            className="fp-gf-front"
            style={{ clipPath: `path('${FRONT_CLIP_PATH}')` }}
          >
            <div className="fp-gf-tint" aria-hidden="true" />
            <div className="fp-gf-spec" aria-hidden="true" />
            <svg
              className="fp-gf-rim fp-gf-front-rim"
              width={STAGE_W}
              height={FRONT_H}
              viewBox={`0 0 ${STAGE_W} ${FRONT_H}`}
              aria-hidden="true"
            >
              <defs>
                <linearGradient id={`fp-gf-rim-${uid}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#ffffff" stopOpacity="0.95" />
                  <stop offset="0.38" stopColor="#ffffff" stopOpacity="0.35" />
                  <stop offset="1" stopColor="#ffffff" stopOpacity="0.12" />
                </linearGradient>
              </defs>
              <path d={FRONT_CLIP_PATH} stroke={`url(#fp-gf-rim-${uid})`} />
            </svg>
            <button
              type="button"
              className="fp-gf-hit"
              aria-expanded={isOpen}
              aria-label={`${isOpen ? 'Recolher' : 'Abrir prévia de'} ${label}`}
              onClick={handleFrontClick}
              onDoubleClick={handleFrontDoubleClick}
            />
            <div className="fp-gf-label">
              <span className="fp-gf-title">{label}</span>
              <span className="fp-gf-meta">{metaText}</span>
            </div>
          </div>

          {/* Action Menu Button */}
          {action === 'more' && menu.length > 0 && (
            <>
              <button
                ref={keyRef}
                type="button"
                className="fp-gf-key"
                aria-label={`Opções da pasta ${label}`}
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                onClick={(e) => {
                  e.stopPropagation();
                  setMenuOpen((prev) => !prev);
                }}
              >
                <svg width="28" height="12" viewBox="0 0 30 12" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
                  <rect x="1" y="1.5" width="8" height="9" rx="3.4" />
                  <rect x="11" y="1.5" width="8" height="9" rx="3.4" />
                  <rect x="21" y="1.5" width="8" height="9" rx="3.4" />
                </svg>
              </button>

              <div
                ref={menuRef}
                role="menu"
                aria-label={`Opções de ${label}`}
                className="fp-gf-menu"
                data-open={menuOpen ? 'true' : undefined}
              >
                {menu.map((item, i) =>
                  item.href ? (
                    <a
                      key={`${item.label}-${i}`}
                      role="menuitem"
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`fp-gf-menu-item${item.danger ? ' fp-gf-menu-item--danger' : ''}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setMenuOpen(false);
                        item.onSelect?.();
                      }}
                    >
                      {item.label}
                    </a>
                  ) : (
                    <button
                      key={`${item.label}-${i}`}
                      type="button"
                      role="menuitem"
                      disabled={!menuOpen}
                      className={`fp-gf-menu-item${item.danger ? ' fp-gf-menu-item--danger' : ''}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setMenuOpen(false);
                        item.onSelect?.();
                      }}
                    >
                      {item.label}
                    </button>
                  ),
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );

  if (!fitContainer) return folderEl;

  return (
    <div ref={wrapperRef} className="w-full flex justify-center">
      {folderEl}
    </div>
  );
}
