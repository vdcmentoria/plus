import React, { useEffect, useRef, useState } from 'react';
import { db } from '../lib/firebase';
import { 
  collection as firestoreCollection, 
  addDoc, 
  serverTimestamp, 
  getDocs, 
  query, 
  orderBy, 
  limit 
} from 'firebase/firestore';
import { Shield, ShieldAlert, Eye, Lock, RefreshCw, AlertTriangle, UserCheck } from 'lucide-react';
import { StockWatermarkOverlay, drawStockWatermarkOnCanvas } from './StockWatermarkOverlay';

// ==========================================
// 1. SIGNED TOKEN SYSTEM (Obfuscated Lifetime URLs)
// ==========================================

export function generateLocalSessionSecret() {
  if (typeof window !== 'undefined') {
    try {
      let secret = sessionStorage.getItem('gallery_session_secret') || localStorage.getItem('gallery_session_secret');
      if (!secret) {
        secret = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
      }
      try { sessionStorage.setItem('gallery_session_secret', secret); } catch {}
      try { localStorage.setItem('gallery_session_secret', secret); } catch {}
      return secret;
    } catch {
      return 'fallback-secret-key';
    }
  }
  return 'fallback-secret-key';
}

// 12-hour rolling session validity so clients browsing large galleries never hit artificial 15-minute lockouts
export function generateSignedToken(imageIndex: number, clientEmail: string, sessionSecret: string, expirationMs: number = 12 * 60 * 60 * 1000) {
  const expires = Date.now() + expirationMs;
  const str = `${imageIndex}-${clientEmail.trim().toLowerCase()}-${expires}-${sessionSecret}`;
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return {
    expires,
    signature: Math.abs(hash).toString(36)
  };
}

export function verifySignedToken(imageIndex: number, clientEmail: string, expires: number, signature: string, sessionSecret: string) {
  if (Date.now() > expires) return false;
  const str = `${imageIndex}-${clientEmail.trim().toLowerCase()}-${expires}-${sessionSecret}`;
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash).toString(36) === signature;
}


// ==========================================
// 2. AUDIT LOG INTERFACES & LOGGER
// ==========================================

export interface AuditLogEntry {
  id?: string;
  timestamp: any;
  clientEmail: string;
  clientName: string;
  sessionId: string;
  action: string; // 'login' | 'view_image' | 'devtools_attempt' | 'print_attempt' | 'screenshot_attempt' | 'blur_tab' | 'focus_tab' | 'purchase' | 'download'
  imageIndex?: number | null;
  severity: 'info' | 'warning' | 'danger';
  details?: string;
  userAgent?: string;
  screenWidth?: number;
}

export async function addAuditLog(collectionId: string, entry: Omit<AuditLogEntry, 'timestamp'>) {
  // Completely disabled by user request to remove Firestore logging
  return;
}

// Fetch helper for admin logs dashboard
export async function fetchAuditLogs(collectionId: string, resultsLimit: number = 100): Promise<AuditLogEntry[]> {
  return [];
}


// ==========================================
// 3. SECURITY ENFORCER REACT HOOK
// ==========================================

export interface SecurityEnforcerOpts {
  collectionId: string;
  antiPrintEnabled: boolean;
  blockInspect?: boolean;
  clientEmail: string;
  clientName: string;
  sessionId: string;
  onBlockStatusChange: (status: boolean) => void;
  onDevtoolsDetected?: (detected: boolean) => void;
}

export function useSecurityEnforcer({
  collectionId,
  antiPrintEnabled,
  blockInspect = false,
  clientEmail,
  clientName,
  sessionId,
  onBlockStatusChange,
  onDevtoolsDetected
}: SecurityEnforcerOpts) {

  const hasLoggedDevtools = useRef(false);
  const hasLoggedPrint = useRef(false);
  const activeInspectGuard = Boolean(antiPrintEnabled || blockInspect);

  useEffect(() => {
    if (!activeInspectGuard) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const code = e.code || '';
      const key = (e.key || '').toLowerCase();
      const hasCtrlOrCmd = e.ctrlKey || e.metaKey;

      // 1. Block Print Screen / Printing keys
      if (e.key === 'PrintScreen' || code === 'PrintScreen') {
        e.preventDefault();
        e.stopPropagation();
        if (antiPrintEnabled) onBlockStatusChange(true);
        if (!hasLoggedPrint.current) {
          addAuditLog(collectionId, {
            clientEmail,
            clientName,
            sessionId,
            action: 'print_attempt',
            severity: 'danger',
            details: 'PrintScreen key pressed.'
          });
          hasLoggedPrint.current = true;
          setTimeout(() => { hasLoggedPrint.current = false; }, 3000);
        }
        return;
      }

      // 2. Block Command+P / Ctrl+P (Printing) and Command+S / Ctrl+S (Save page)
      if (hasCtrlOrCmd && (key === 'p' || code === 'KeyP' || key === 's' || code === 'KeyS')) {
        e.preventDefault();
        e.stopPropagation();
        if (antiPrintEnabled) onBlockStatusChange(true);
        if (!hasLoggedPrint.current) {
          addAuditLog(collectionId, {
            clientEmail,
            clientName,
            sessionId,
            action: 'print_attempt',
            severity: 'danger',
            details: `Print/Save shortcut (${code || key}) intercepted.`
          });
          hasLoggedPrint.current = true;
          setTimeout(() => { hasLoggedPrint.current = false; }, 3000);
        }
        return;
      }

      // 3. Block DevTools Hotkeys: F12, Ctrl+Shift+I/J/C/K, Cmd+Opt+I/J/C/U/K, Ctrl/Cmd+U
      const isF12 = e.key === 'F12' || code === 'F12';
      const isCtrlShiftInspect =
        hasCtrlOrCmd &&
        e.shiftKey &&
        ['i', 'c', 'j', 'k'].includes(key) ||
        (hasCtrlOrCmd && e.shiftKey && ['KeyI', 'KeyC', 'KeyJ', 'KeyK'].includes(code));
      const isMacOptInspect =
        e.metaKey &&
        e.altKey &&
        (['i', 'c', 'j', 'u', 'k'].includes(key) || ['KeyI', 'KeyC', 'KeyJ', 'KeyU', 'KeyK'].includes(code));
      const isViewSource = hasCtrlOrCmd && !e.shiftKey && (key === 'u' || code === 'KeyU');

      if (isF12 || isCtrlShiftInspect || isMacOptInspect || isViewSource) {
        e.preventDefault();
        e.stopPropagation();
        onDevtoolsDetected?.(true);
        if (antiPrintEnabled) onBlockStatusChange(true);
        if (!hasLoggedDevtools.current) {
          addAuditLog(collectionId, {
            clientEmail,
            clientName,
            sessionId,
            action: 'devtools_attempt',
            severity: 'warning',
            details: `Developer tools hotkey intercepted (${code || e.key}).`
          });
          hasLoggedDevtools.current = true;
          setTimeout(() => { hasLoggedDevtools.current = false; }, 4000);
        }
      }
    };

    // B. Block context menu ("Inspecionar", "Salvar como"), drag, copy, cut, and text selection outside inputs
    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
    };

    const handleDragStart = (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
    };

    const handleSelectStart = (e: Event) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }
      e.preventDefault();
    };

    const handleCopy = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }
      e.preventDefault();
      addAuditLog(collectionId, {
        clientEmail,
        clientName,
        sessionId,
        action: 'print_attempt',
        severity: 'warning',
        details: 'Attempted to copy content.'
      });
    };

    window.addEventListener('keydown', handleKeyDown, { capture: true });
    document.addEventListener('contextmenu', handleContextMenu, { capture: true });
    window.addEventListener('contextmenu', handleContextMenu, { capture: true });
    window.addEventListener('dragstart', handleDragStart, { capture: true });
    document.addEventListener('selectstart', handleSelectStart, { capture: true });
    window.addEventListener('copy', handleCopy, { capture: true });
    window.addEventListener('cut', handleCopy as any, { capture: true });

    return () => {
      window.removeEventListener('keydown', handleKeyDown, { capture: true });
      document.removeEventListener('contextmenu', handleContextMenu, { capture: true });
      window.removeEventListener('contextmenu', handleContextMenu, { capture: true });
      window.removeEventListener('dragstart', handleDragStart, { capture: true });
      document.removeEventListener('selectstart', handleSelectStart, { capture: true });
      window.removeEventListener('copy', handleCopy, { capture: true });
      window.removeEventListener('cut', handleCopy as any, { capture: true });
    };
  }, [collectionId, antiPrintEnabled, activeInspectGuard, clientEmail, clientName, sessionId, onBlockStatusChange, onDevtoolsDetected]);

  // D. Active DevTools Open Detector (docked side/bottom DevTools on top-level desktop window)
  useEffect(() => {
    if (!activeInspectGuard) {
      onDevtoolsDetected?.(false);
      return;
    }

    const checkDevtoolsOpen = () => {
      try {
        // Only compare outer vs inner dimensions when top-level window (never inside preview iframe)
        if (window.self !== window.top) return;
        const isDesktop =
          window.innerWidth > 420 &&
          (navigator.maxTouchPoints === 0 || window.matchMedia?.('(pointer: fine)').matches);
        if (!isDesktop) return;

        const widthDiff = window.outerWidth - window.innerWidth;
        const heightDiff = window.outerHeight - window.innerHeight;
        // Normal browser chrome + bookmark bar + tab bar is ~85-130px vertically and ~0-24px horizontally
        const dockedOpen = widthDiff > 170 || heightDiff > 210;
        onDevtoolsDetected?.(dockedOpen);
      } catch {}
    };

    checkDevtoolsOpen();
    window.addEventListener('resize', checkDevtoolsOpen);
    const intervalId = window.setInterval(checkDevtoolsOpen, 600);

    return () => {
      window.removeEventListener('resize', checkDevtoolsOpen);
      window.clearInterval(intervalId);
    };
  }, [activeInspectGuard, onDevtoolsDetected]);
}

// ==========================================
// 3B. INTERACTIVE 50% GAUSSIAN BLUR REVEAL LAYER
// ==========================================

export type Blur50Orientation = 'horizontal' | 'vertical';

export function isBlur50EnabledForCollection(collection: any): boolean {
  return Boolean(collection?.blur50Enabled);
}

export function getEffectiveBlur50Orientation(collection: any): Blur50Orientation {
  return collection?.blur50Orientation === 'vertical' ? 'vertical' : 'horizontal';
}

export interface Blur50RevealLayerProps {
  enabled: boolean;
  orientation: Blur50Orientation;
  variant?: 'grid' | 'lightbox';
  className?: string;
  style?: React.CSSProperties;
  onClick?: (e: React.MouseEvent<HTMLDivElement>) => void;
  onDoubleClick?: (e: React.MouseEvent<HTMLDivElement>) => void;
  onContextMenu?: (e: React.MouseEvent<HTMLDivElement>) => void;
  children: React.ReactNode;
}

export function Blur50RevealLayer({
  enabled,
  orientation,
  variant = 'grid',
  className = '',
  style,
  onClick,
  onDoubleClick,
  onContextMenu,
  children,
}: Blur50RevealLayerProps) {
  const frameRef = useRef<HTMLDivElement | null>(null);
  const firstCurtainRef = useRef<HTMLDivElement | null>(null);
  const secondCurtainRef = useRef<HTMLDivElement | null>(null);
  const hintRef = useRef<HTMLDivElement | null>(null);
  const touchOriginRef = useRef<{ x: number; y: number } | null>(null);
  const lastDragAtRef = useRef<number>(0);

  const applyRevealPosition = (clientX: number, clientY: number) => {
    const el = frameRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const norm =
      orientation === 'vertical'
        ? (clientX - rect.left) / rect.width
        : (clientY - rect.top) / rect.height;
    const clampedNorm = Math.max(0, Math.min(1, norm));
    // Strictly 50% clear window centered on pointer/finger, leaving strictly 50% intensely blurred
    const startPct = Math.max(0, Math.min(50, (clampedNorm - 0.25) * 100));
    const endPct = startPct + 50;
    const secondSizePct = Math.max(0, 100 - endPct);

    const firstEl = firstCurtainRef.current;
    const secondEl = secondCurtainRef.current;

    if (orientation === 'vertical') {
      if (firstEl) {
        firstEl.style.width = `${startPct}%`;
        firstEl.style.borderRightWidth = startPct > 0.4 ? '1px' : '0px';
      }
      if (secondEl) {
        secondEl.style.left = `${endPct}%`;
        secondEl.style.width = `${secondSizePct}%`;
        secondEl.style.borderLeftWidth = secondSizePct > 0.4 ? '1px' : '0px';
      }
    } else {
      if (firstEl) {
        firstEl.style.height = `${startPct}%`;
        firstEl.style.borderBottomWidth = startPct > 0.4 ? '1px' : '0px';
      }
      if (secondEl) {
        secondEl.style.top = `${endPct}%`;
        secondEl.style.height = `${secondSizePct}%`;
        secondEl.style.borderTopWidth = secondSizePct > 0.4 ? '1px' : '0px';
      }
    }

    if (hintRef.current && hintRef.current.style.opacity !== '0') {
      hintRef.current.style.opacity = '0';
    }
  };

  // Reset curtains to clean initial 50% state whenever orientation toggles
  useEffect(() => {
    if (!enabled) return;
    const firstEl = firstCurtainRef.current;
    const secondEl = secondCurtainRef.current;
    if (orientation === 'vertical') {
      if (firstEl) {
        firstEl.style.top = '0';
        firstEl.style.bottom = '0';
        firstEl.style.left = '0';
        firstEl.style.right = 'auto';
        firstEl.style.height = '100%';
        firstEl.style.width = '0%';
        firstEl.style.borderTopWidth = '0px';
        firstEl.style.borderRightWidth = '0px';
        firstEl.style.borderBottomWidth = '0px';
        firstEl.style.borderLeftWidth = '0px';
      }
      if (secondEl) {
        secondEl.style.top = '0';
        secondEl.style.bottom = '0';
        secondEl.style.left = '50%';
        secondEl.style.right = '0';
        secondEl.style.height = '100%';
        secondEl.style.width = '50%';
        secondEl.style.borderTopWidth = '0px';
        secondEl.style.borderRightWidth = '0px';
        secondEl.style.borderBottomWidth = '0px';
        secondEl.style.borderLeftWidth = '1px';
      }
    } else {
      if (firstEl) {
        firstEl.style.left = '0';
        firstEl.style.right = '0';
        firstEl.style.top = '0';
        firstEl.style.bottom = 'auto';
        firstEl.style.width = '100%';
        firstEl.style.height = '0%';
        firstEl.style.borderTopWidth = '0px';
        firstEl.style.borderRightWidth = '0px';
        firstEl.style.borderBottomWidth = '0px';
        firstEl.style.borderLeftWidth = '0px';
      }
      if (secondEl) {
        secondEl.style.left = '0';
        secondEl.style.right = '0';
        secondEl.style.top = '50%';
        secondEl.style.bottom = '0';
        secondEl.style.width = '100%';
        secondEl.style.height = '50%';
        secondEl.style.borderTopWidth = '1px';
        secondEl.style.borderRightWidth = '0px';
        secondEl.style.borderBottomWidth = '0px';
        secondEl.style.borderLeftWidth = '0px';
      }
    }
    if (hintRef.current) {
      hintRef.current.style.opacity = '1';
    }
  }, [enabled, orientation]);

  if (!enabled) {
    return (
      <div
        className={className}
        style={style}
        onClick={onClick}
        onDoubleClick={onDoubleClick}
        onContextMenu={onContextMenu}
      >
        {children}
      </div>
    );
  }

  const blurCurtainBaseStyle: React.CSSProperties = {
    position: 'absolute',
    pointerEvents: 'none',
    zIndex: 6,
    backdropFilter: 'blur(42px) saturate(0.72) contrast(0.92)',
    WebkitBackdropFilter: 'blur(42px) saturate(0.72) contrast(0.92)',
    backgroundColor: 'rgba(12, 12, 16, 0.30)',
    borderStyle: 'solid',
    borderColor: 'rgba(255, 255, 255, 0.38)',
    borderTopWidth: 0,
    borderRightWidth: 0,
    borderBottomWidth: 0,
    borderLeftWidth: 0,
    transform: 'translate3d(0, 0, 0)',
    willChange: orientation === 'vertical' ? 'width, left' : 'height, top',
  };

  return (
    <div
      ref={frameRef}
      className={`relative overflow-hidden ${className}`}
      style={{
        ...style,
        isolation: 'isolate',
        touchAction: variant === 'lightbox' ? 'none' : 'pan-y',
        WebkitTouchCallout: 'none',
        WebkitUserSelect: 'none',
        userSelect: 'none',
      }}
      onMouseMove={(e) => {
        applyRevealPosition(e.clientX, e.clientY);
      }}
      onTouchStart={(e) => {
        const touch = e.touches[0];
        if (!touch) return;
        touchOriginRef.current = { x: touch.clientX, y: touch.clientY };
        applyRevealPosition(touch.clientX, touch.clientY);
      }}
      onTouchMove={(e) => {
        const touch = e.touches[0];
        if (!touch) return;
        if (touchOriginRef.current) {
          const dx = Math.abs(touch.clientX - touchOriginRef.current.x);
          const dy = Math.abs(touch.clientY - touchOriginRef.current.y);
          if (dx > 10 || dy > 10) {
            lastDragAtRef.current = Date.now();
          }
        }
        applyRevealPosition(touch.clientX, touch.clientY);
      }}
      onTouchEnd={() => {
        touchOriginRef.current = null;
      }}
      onClick={(e) => {
        if (Date.now() - lastDragAtRef.current < 320) {
          e.stopPropagation();
          return;
        }
        onClick?.(e);
      }}
      onDoubleClick={onDoubleClick}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onContextMenu?.(e);
      }}
    >
      {children}

      {/* Curtain 1: Top (horizontal) or Left (vertical) intense Gaussian blur */}
      <div
        ref={firstCurtainRef}
        aria-hidden="true"
        style={
          orientation === 'vertical'
            ? { ...blurCurtainBaseStyle, top: 0, bottom: 0, left: 0, width: '0%' }
            : { ...blurCurtainBaseStyle, left: 0, right: 0, top: 0, height: '0%' }
        }
      />

      {/* Curtain 2: Bottom (horizontal) or Right (vertical) intense Gaussian blur */}
      <div
        ref={secondCurtainRef}
        aria-hidden="true"
        style={
          orientation === 'vertical'
            ? {
                ...blurCurtainBaseStyle,
                top: 0,
                bottom: 0,
                left: '50%',
                width: '50%',
                borderLeftWidth: 1,
              }
            : {
                ...blurCurtainBaseStyle,
                left: 0,
                right: 0,
                top: '50%',
                height: '50%',
                borderTopWidth: 1,
              }
        }
      />

      {/* Subtle initial reveal cue inside the blurred half (fades smoothly on first hover/touch) */}
      <div
        ref={hintRef}
        aria-hidden="true"
        className={`pointer-events-none select-none absolute z-[7] transition-opacity duration-300 flex items-center justify-center ${
          orientation === 'vertical'
            ? 'top-0 bottom-0 left-1/2 right-0'
            : 'left-0 right-0 top-1/2 bottom-0'
        }`}
      >
        <div className="px-2.5 py-1 rounded-full bg-black/50 backdrop-blur-md border border-white/20 text-white/90 text-[10px] font-semibold tracking-wide flex items-center gap-1.5 shadow-sm">
          <Eye className="w-3 h-3 shrink-0" />
          <span>{variant === 'lightbox' ? 'Deslize para revelar' : 'Deslize'}</span>
        </div>
      </div>
    </div>
  );
}


// ==========================================
// 4. SECURE CANVAS IMAGE VIEW & WATERMARK
// ==========================================

export interface SecureCanvasViewerProps {
  imageIndex: number;
  url: string;
  fallbackUrl?: string;
  clientEmail: string;
  clientName: string;
  sessionId: string;
  sessionSecret: string;
  expires: number;
  signature: string;
  antiPrintEnabled: boolean;
  collectionId: string;
  isPurchased: boolean;
  imageRounding?: string;
  aspectRatioClass?: string;
  fillMode?: 'cover' | 'auto' | 'contain';
  collection?: any;
  watermarkVariant?: 'grid' | 'lightbox';
  onDirectClick?: () => void;
  onAuditLogged?: () => void;
  onLoadSuccess?: (measuredAspectRatio?: number) => void;
}

// Global concurrency limiter for SecureCanvasViewer so mobile browsers never decode dozens of high-res images simultaneously
let activeVaultDecodes = 0;
const pendingVaultQueue: Array<() => void> = [];

function getMaxConcurrentVaultDecodes(): number {
  if (typeof window === 'undefined') return 8;
  const cores = typeof navigator !== 'undefined' && navigator.hardwareConcurrency ? navigator.hardwareConcurrency : 4;
  if (window.innerWidth <= 768) return Math.max(5, Math.min(8, cores));
  return Math.max(8, Math.min(16, cores * 2));
}

function acquireVaultDecodeSlot(signal?: AbortSignal): Promise<void> {
  if (signal?.aborted) {
    return Promise.reject(Object.assign(new Error('Aborted'), { name: 'AbortError' }));
  }
  const limit = getMaxConcurrentVaultDecodes();
  if (activeVaultDecodes < limit) {
    activeVaultDecodes += 1;
    return Promise.resolve();
  }
  return new Promise<void>((resolve, reject) => {
    const entry = () => {
      if (signal) signal.removeEventListener('abort', onAbort);
      activeVaultDecodes += 1;
      resolve();
    };
    const onAbort = () => {
      const idx = pendingVaultQueue.indexOf(entry);
      if (idx !== -1) pendingVaultQueue.splice(idx, 1);
      reject(Object.assign(new Error('Aborted'), { name: 'AbortError' }));
    };
    if (signal) signal.addEventListener('abort', onAbort, { once: true });
    pendingVaultQueue.push(entry);
  });
}

function releaseVaultDecodeSlot() {
  activeVaultDecodes = Math.max(0, activeVaultDecodes - 1);
  const limit = getMaxConcurrentVaultDecodes();
  while (activeVaultDecodes < limit && pendingVaultQueue.length > 0) {
    const next = pendingVaultQueue.shift();
    if (next) next();
  }
}

export function SecureCanvasViewer({
  imageIndex,
  url,
  fallbackUrl,
  clientEmail,
  clientName,
  sessionId,
  sessionSecret,
  expires,
  signature,
  antiPrintEnabled,
  collectionId,
  isPurchased,
  imageRounding = 'rounded-none',
  aspectRatioClass = 'aspect-auto w-full',
  fillMode = 'cover',
  collection,
  watermarkVariant = 'grid',
  onDirectClick,
  onAuditLogged,
  onLoadSuccess
}: SecureCanvasViewerProps) {

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  
  const [useFallbackElement, setUseFallbackElement] = useState(false);
  const [activeSrc, setActiveSrc] = useState<string>(url);
  const [canvasZoom, setCanvasZoom] = useState(1);
  const [tabIsBlurred, setTabIsBlurred] = useState(false);
  const [naturalAspect, setNaturalAspect] = useState<number | null>(null);
  const [isNearViewport, setIsNearViewport] = useState<boolean>(watermarkVariant === 'lightbox');
  const triggerLogOnce = useRef(false);
  const hasDrawnRef = useRef(false);
  const onLoadSuccessRef = useRef(onLoadSuccess);
  onLoadSuccessRef.current = onLoadSuccess;

  const isMobileViewport = typeof window !== 'undefined' && window.innerWidth <= 768;

  // Append lightweight preview width param for Media Vault previews so mobile never downloads/decodes 3MB+ originals into RAM
  const getOptimizedPreviewUrl = (rawUrl: string, allowResizeParam = true) => {
    if (rawUrl.startsWith('/api/media-vault/')) {
      if (!allowResizeParam) return rawUrl;
      const targetReqW = watermarkVariant === 'lightbox'
        ? (isMobileViewport ? 1200 : 1400)
        : (isMobileViewport ? 480 : 720);
      if (rawUrl.includes('?')) {
        return rawUrl.includes('w=') ? rawUrl : `${rawUrl}&w=${targetReqW}`;
      }
      return `${rawUrl}?w=${targetReqW}`;
    }

    if (isPurchased) return rawUrl;
    
    // Unsplash supports dynamic width
    if (rawUrl.includes('unsplash.com')) {
      let cleaned = rawUrl;
      cleaned = cleaned.replace(/w=\d+/g, isMobileViewport ? 'w=640' : 'w=950').replace(/q=\d+/g, 'q=65');
      if (!cleaned.includes('w=')) {
        cleaned += isMobileViewport ? '&w=640&q=65' : '&w=950&q=65';
      }
      return cleaned;
    }
    return rawUrl;
  };

  useEffect(() => {
    setActiveSrc(url);
    setUseFallbackElement(false);
    hasDrawnRef.current = false;
  }, [url]);

  // Viewport-aware lazy rendering + offscreen GPU canvas recycling (prevents iOS Safari / Android Chrome OOM crashes & reloads!)
  useEffect(() => {
    if (watermarkVariant === 'lightbox') {
      setIsNearViewport(true);
      return;
    }
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setIsNearViewport(true);
      return;
    }

    const marginPx = isMobileViewport ? 900 : 1400;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((entry) => entry.isIntersecting);
        setIsNearViewport(visible);
        if (!visible) {
          // Immediately free GPU backing store when far offscreen (aspectRatio stays locked so scroll NEVER jumps)
          const canvas = canvasRef.current;
          if (canvas && (canvas.width > 0 || canvas.height > 0)) {
            canvas.width = 0;
            canvas.height = 0;
            hasDrawnRef.current = false;
          }
        }
      },
      { rootMargin: `${marginPx}px 0px` }
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
      const canvas = canvasRef.current;
      if (canvas && (canvas.width > 0 || canvas.height > 0)) {
        canvas.width = 0;
        canvas.height = 0;
        hasDrawnRef.current = false;
      }
    };
  }, [watermarkVariant, isMobileViewport]);

  // Blur/blackout photos during tab switch, App Switcher, or Control Center / Screen Recording (with instant touch/focus recovery)
  useEffect(() => {
    if (!antiPrintEnabled) {
      setTabIsBlurred(false);
      return;
    }

    const handleBlur = () => {
      setTabIsBlurred(true);
    };

    const handleRecover = () => {
      if (!document.hidden) {
        setTabIsBlurred(false);
      }
    };

    const handleVisibility = () => {
      setTabIsBlurred(document.hidden);
    };
    
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('blur', handleBlur);
    window.addEventListener('focus', handleRecover);
    window.addEventListener('pageshow', handleRecover);
    window.addEventListener('touchstart', handleRecover, { passive: true });
    
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('focus', handleRecover);
      window.removeEventListener('pageshow', handleRecover);
      window.removeEventListener('touchstart', handleRecover);
    };
  }, [antiPrintEnabled]);

  // Main Canvas Render (never expires; silently auto-retries on transient network hiccups; never shows "Falha ao carregar")
  useEffect(() => {
    if (!isNearViewport) return;

    let cancelled = false;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setUseFallbackElement(true);
      onLoadSuccessRef.current?.();
      return;
    }

    let cycleController = new AbortController();
    let activeObjectUrl: string | null = null;
    let slotAcquired = false;
    let retryTimer: number | null = null;

    const clearRetryTimer = () => {
      if (retryTimer !== null) {
        window.clearTimeout(retryTimer);
        retryTimer = null;
      }
    };

    const releaseSlotOnce = () => {
      if (slotAcquired) {
        slotAcquired = false;
        releaseVaultDecodeSlot();
      }
    };

    const loadImageSource = async (
      srcToLoad: string,
      allowRetryFallback: boolean,
      allowResizeParam = true,
      attempt = 0
    ) => {
      if (cancelled) return;
      const resolvedLoadSrc = getOptimizedPreviewUrl(srcToLoad, allowResizeParam);

      try {
        await acquireVaultDecodeSlot(cycleController.signal);
        slotAcquired = true;
      } catch {
        return;
      }

      if (cancelled) {
        releaseSlotOnce();
        return;
      }

      let imageSrcForTag = resolvedLoadSrc;

      // Encrypted Media Vault URLs require X-Vault-Client header and are immediately converted to ephemeral Blob -> Canvas
      if (srcToLoad.startsWith('/api/media-vault/')) {
        try {
          const resp = await fetch(resolvedLoadSrc, {
            headers: { 'X-Vault-Client': 'frame-vault-1' },
            signal: cycleController.signal,
            cache: attempt > 0 ? 'reload' : 'default',
          });
          if (!resp.ok) {
            throw new Error(`Vault HTTP ${resp.status}`);
          }
          const blob = await resp.blob();
          if (cancelled) {
            releaseSlotOnce();
            return;
          }
          activeObjectUrl = URL.createObjectURL(blob);
          imageSrcForTag = activeObjectUrl;
        } catch (err: any) {
          releaseSlotOnce();
          if (cancelled || err?.name === 'AbortError') return;
          // If resized preview failed, immediately try un-resized vault URL once
          if (allowResizeParam && srcToLoad.startsWith('/api/media-vault/')) {
            loadImageSource(srcToLoad, allowRetryFallback, false, attempt);
            return;
          }
          if (allowRetryFallback && fallbackUrl && fallbackUrl !== srcToLoad && !fallbackUrl.startsWith('/api/media-vault/')) {
            loadImageSource(fallbackUrl, false, false, 0);
            return;
          }
          // Silent background retry with exponential backoff (never displays error card)
          if (attempt < 4 && !cancelled) {
            const delayMs = Math.min(4000, 650 * Math.pow(2, attempt));
            clearRetryTimer();
            retryTimer = window.setTimeout(() => {
              if (!cancelled) {
                loadImageSource(srcToLoad, allowRetryFallback, false, attempt + 1);
              }
            }, delayMs);
            return;
          }
          onLoadSuccessRef.current?.();
          return;
        }
      }

      const img = new Image();
      img.referrerPolicy = 'no-referrer';
      img.decoding = 'async';

      const detachHandlers = () => {
        img.onload = null;
        img.onerror = null;
      };

      img.onload = () => {
        detachHandlers();
        if (activeObjectUrl) {
          try { URL.revokeObjectURL(activeObjectUrl); } catch {}
          activeObjectUrl = null;
        }
        releaseSlotOnce();
        if (cancelled) return;
        const imgWidth = img.naturalWidth || 1;
        const imgHeight = img.naturalHeight || 1;
        setNaturalAspect(imgWidth / imgHeight);
        onLoadSuccessRef.current?.(imgWidth / imgHeight);

        const containerWidth = containerRef.current?.getBoundingClientRect().width || (isMobileViewport ? 360 : 520);
        const rawDpr = typeof window !== 'undefined' ? (window.devicePixelRatio || 1.5) : 1.5;
        const dpr = isMobileViewport ? Math.min(rawDpr, 1.5) : Math.min(rawDpr, 2);
        const maxSafePreviewW =
          watermarkVariant === 'lightbox'
            ? (isMobileViewport ? 1100 : 1400)
            : (isMobileViewport ? 640 : 920);
        const minSafePreviewW = watermarkVariant === 'lightbox' ? 720 : 360;
        const desiredW = Math.max(minSafePreviewW, Math.round(containerWidth * dpr));
        const targetW = isPurchased
          ? Math.min(imgWidth, Math.max(desiredW, isMobileViewport ? 720 : 1100))
          : Math.min(imgWidth, maxSafePreviewW, desiredW);
        const targetH = Math.max(1, Math.round((imgHeight / imgWidth) * targetW));

        canvas.width = targetW;
        canvas.height = targetH;

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.clearRect(0, 0, targetW, targetH);
        ctx.drawImage(img, 0, 0, targetW, targetH);

        if (!isPurchased && collection) {
          drawStockWatermarkOnCanvas(ctx, targetW, targetH, collection);
        }

        hasDrawnRef.current = true;

        if (!triggerLogOnce.current && collectionId) {
          addAuditLog(collectionId, {
            clientEmail,
            clientName,
            sessionId,
            action: 'view_image',
            imageIndex,
            severity: 'info',
            details: `Foto #${imageIndex + 1} renderizada com sucesso em Canvas seguro.`
          });
          triggerLogOnce.current = true;
          onAuditLogged?.();
        }
      };

      img.onerror = () => {
        detachHandlers();
        if (activeObjectUrl) {
          try { URL.revokeObjectURL(activeObjectUrl); } catch {}
          activeObjectUrl = null;
        }
        releaseSlotOnce();
        if (cancelled || hasDrawnRef.current) return;
        if (allowResizeParam && srcToLoad.startsWith('/api/media-vault/')) {
          loadImageSource(srcToLoad, allowRetryFallback, false, attempt);
          return;
        }
        if (allowRetryFallback && fallbackUrl && fallbackUrl !== srcToLoad) {
          setActiveSrc(fallbackUrl);
          loadImageSource(fallbackUrl, false, false, 0);
          return;
        }
        // Never leak raw encrypted vault URLs into an HTML <img> fallback; silently retry in background
        if (srcToLoad.startsWith('/api/media-vault/')) {
          if (attempt < 4 && !cancelled) {
            const delayMs = Math.min(4000, 650 * Math.pow(2, attempt));
            clearRetryTimer();
            retryTimer = window.setTimeout(() => {
              if (!cancelled) {
                loadImageSource(srcToLoad, allowRetryFallback, false, attempt + 1);
              }
            }, delayMs);
            return;
          }
          onLoadSuccessRef.current?.();
          return;
        }
        setUseFallbackElement(true);
        onLoadSuccessRef.current?.();
      };

      img.src = imageSrcForTag;
    };

    loadImageSource(url, true, true, 0);

    const handleOnlineRetry = () => {
      if (!cancelled && !hasDrawnRef.current) {
        try { cycleController.abort(); } catch {}
        cycleController = new AbortController();
        loadImageSource(url, true, true, 0);
      }
    };
    window.addEventListener('online', handleOnlineRetry);

    return () => {
      cancelled = true;
      clearRetryTimer();
      window.removeEventListener('online', handleOnlineRetry);
      try { cycleController.abort(); } catch {}
      releaseSlotOnce();
      if (activeObjectUrl) {
        try { URL.revokeObjectURL(activeObjectUrl); } catch {}
        activeObjectUrl = null;
      }
    };
  }, [
    isNearViewport,
    imageIndex,
    url,
    fallbackUrl,
    isPurchased,
    collectionId,
    watermarkVariant,
    isMobileViewport,
    collection?.storeEnabled,
    collection?.watermarkEnabled,
    collection?.watermarkPattern,
    collection?.watermarkType,
    collection?.watermarkText,
    collection?.watermarkOpacity,
    collection?.watermarkPosition,
    collection?.watermarkColor,
  ]);

  const handleDoubleTap = () => {
    setCanvasZoom(prev => prev === 1 ? 1.4 : 1);
  };

  const isNaturalAuto = fillMode === 'auto' || (aspectRatioClass.includes('aspect-auto') && !aspectRatioClass.includes('h-full'));
  const canvasMediaClass =
    fillMode === 'contain'
      ? 'max-w-full max-h-full w-auto h-auto object-contain cursor-zoom-in transition-transform duration-300 block'
      : isNaturalAuto
        ? 'w-full h-auto block cursor-zoom-in transition-transform duration-300'
        : 'w-full h-full object-cover block cursor-zoom-in transition-transform duration-300';

  const isBlur50Active = !isPurchased && isBlur50EnabledForCollection(collection);
  const blur50Orientation = getEffectiveBlur50Orientation(collection);

  const mediaElement = (
    <>
      {/* Primary Canvas Drawing Element */}
      {!useFallbackElement ? (
        <canvas 
          ref={canvasRef}
          className={`${canvasMediaClass} ${tabIsBlurred ? 'opacity-0 invisible' : ''}`}
          style={{ 
            pointerEvents: 'none',
            WebkitTouchCallout: 'none',
            transform: canvasZoom !== 1 ? `scale(${canvasZoom})` : undefined
          }}
        />
      ) : (
        /* Dynamic Hybrid Fallback for general non-CORS images */
        <img 
          src={getOptimizedPreviewUrl(activeSrc)} 
          className={`${canvasMediaClass} select-none pointer-events-none ${tabIsBlurred ? 'opacity-0 invisible' : ''}`}
          alt="Protected preview"
          draggable={false}
          referrerPolicy="no-referrer"
          onLoad={() => onLoadSuccessRef.current?.()}
          style={{ 
            userSelect: 'none', 
            WebkitUserSelect: 'none',
            WebkitTouchCallout: 'none',
            transform: canvasZoom !== 1 ? `scale(${canvasZoom})` : undefined
          }}
        />
      )}

      {useFallbackElement && collection && !tabIsBlurred && (
        <StockWatermarkOverlay collection={collection} isPurchased={isPurchased} variant={watermarkVariant} />
      )}
    </>
  );

  return (
    <div 
      ref={containerRef}
      onDoubleClick={isBlur50Active ? undefined : handleDoubleTap}
      onClick={isBlur50Active ? undefined : onDirectClick}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
      className={`protected-photo-surface relative select-none overflow-hidden ${aspectRatioClass} ${imageRounding} ${
        fillMode === 'contain' ? 'flex items-center justify-center' : 'block w-full'
      } transition-colors ${tabIsBlurred ? 'bg-black' : ''}`}
      style={{
        touchAction: fillMode === 'contain' ? 'none' : 'pan-y',
        WebkitUserSelect: 'none',
        WebkitTouchCallout: 'none',
        userSelect: 'none',
        ...(isNaturalAuto && naturalAspect ? { aspectRatio: `${naturalAspect}` } : {})
      }}
    >
      {isBlur50Active ? (
        <Blur50RevealLayer
          enabled={true}
          orientation={blur50Orientation}
          variant={watermarkVariant}
          onClick={onDirectClick ? () => onDirectClick() : undefined}
          onDoubleClick={handleDoubleTap}
          className={
            fillMode === 'contain'
              ? 'inline-flex items-center justify-center max-w-full max-h-full'
              : 'w-full h-full'
          }
        >
          {mediaElement}
        </Blur50RevealLayer>
      ) : (
        mediaElement
      )}
    </div>
  );
}

export function VaultSafeThumb({
  url,
  alt = '',
  className = 'w-full h-full object-cover',
  style,
  collection,
  isPurchased = false,
  onNaturalSize,
}: {
  url: string;
  alt?: string;
  className?: string;
  style?: React.CSSProperties;
  collection?: any;
  isPurchased?: boolean;
  onNaturalSize?: (w: number, h: number) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onNaturalSizeRef = useRef(onNaturalSize);
  onNaturalSizeRef.current = onNaturalSize;
  const [failed, setFailed] = useState(false);
  const isVault = typeof url === 'string' && url.startsWith('/api/media-vault/');

  useEffect(() => {
    if (!isVault) return;
    let cancelled = false;
    let objUrl: string | null = null;
    const controller = new AbortController();
    setFailed(false);

    (async () => {
      try {
        const res = await fetch(url, {
          headers: { 'X-Vault-Client': 'frame-vault-1' },
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const blob = await res.blob();
        if (cancelled) return;
        objUrl = URL.createObjectURL(blob);
        const img = new Image();
        img.onload = () => {
          if (objUrl) {
            try { URL.revokeObjectURL(objUrl); } catch {}
            objUrl = null;
          }
          if (cancelled) return;
          const w = img.naturalWidth || 0;
          const h = img.naturalHeight || 0;
          if (w > 0 && h > 0) {
            onNaturalSizeRef.current?.(w, h);
          }
          const canvas = canvasRef.current;
          if (!canvas) return;
          const ctx = canvas.getContext('2d');
          if (!ctx) return;
          const safeW = w || 1;
          const safeH = h || 1;
          const targetW = Math.min(safeW, 900);
          const targetH = Math.max(1, Math.round((safeH / safeW) * targetW));
          canvas.width = targetW;
          canvas.height = targetH;
          ctx.clearRect(0, 0, targetW, targetH);
          ctx.drawImage(img, 0, 0, targetW, targetH);
          if (!isPurchased && collection) {
            drawStockWatermarkOnCanvas(ctx, targetW, targetH, collection);
          }
        };
        img.onerror = () => {
          if (objUrl) {
            try { URL.revokeObjectURL(objUrl); } catch {}
            objUrl = null;
          }
          if (!cancelled) setFailed(true);
        };
        img.src = objUrl;
      } catch (err: any) {
        if (!cancelled && err?.name !== 'AbortError') {
          setFailed(true);
        }
      }
    })();

    return () => {
      cancelled = true;
      try { controller.abort(); } catch {}
      if (objUrl) {
        try { URL.revokeObjectURL(objUrl); } catch {}
        objUrl = null;
      }
    };
  }, [url, isVault, isPurchased, collection?.storeEnabled, collection?.watermarkEnabled, collection?.watermarkPattern, collection?.watermarkText, collection?.watermarkOpacity]);

  if (!isVault) {
    return (
      <img
        src={url}
        alt={alt}
        className={className}
        style={style}
        referrerPolicy="no-referrer"
        draggable={false}
        onLoad={(e) => {
          const w = e.currentTarget.naturalWidth;
          const h = e.currentTarget.naturalHeight;
          if (w > 0 && h > 0) onNaturalSizeRef.current?.(w, h);
        }}
      />
    );
  }

  if (failed) {
    return <div className="w-full h-full bg-gray-200 animate-pulse" aria-label={alt} />;
  }

  return (
    <canvas
      ref={canvasRef}
      aria-label={alt}
      style={style}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
      className={`${className} select-none pointer-events-none block`}
    />
  );
}



// ==========================================
// 5. AUDIT LOGS DISPLAY PANEL (For photographer's reference)
// ==========================================

export function SecureAuditLogsDashboard({ collectionId }: { collectionId: string }) {
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterSeverity, setFilterSeverity] = useState<string>('all');

  const loadLogs = async () => {
    setLoading(true);
    const fetched = await fetchAuditLogs(collectionId, 100);
    setLogs(fetched);
    setLoading(false);
  };

  useEffect(() => {
    loadLogs();

    // Listen to local log updates happening in same session without waiting for db roundtrip
    const handleNewLocalLog = (e: any) => {
      if (e.detail) {
        setLogs(prev => [e.detail, ...prev].slice(0, 100));
      }
    };

    window.addEventListener('secure-add-local-audit-log', handleNewLocalLog);
    return () => {
      window.removeEventListener('secure-add-local-audit-log', handleNewLocalLog);
    };
  }, [collectionId]);

  const filtered = logs.filter(log => {
    if (filterSeverity === 'all') return true;
    return log.severity === filterSeverity;
  });

  const getSeverityStyles = (severity: string) => {
    switch(severity) {
      case 'danger': return 'bg-red-50 text-red-700 border-red-100 dark:bg-red-950/20 dark:text-red-400';
      case 'warning': return 'bg-amber-50 text-amber-700 border-amber-100 dark:bg-amber-950/20 dark:text-amber-400';
      default: return 'bg-blue-50 text-blue-700 border-blue-100 dark:bg-blue-950/20 dark:text-blue-400';
    }
  };

  return (
    <div className="bg-white dark:bg-neutral-900 rounded-3xl border border-gray-100 dark:border-neutral-800 p-6 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-gray-100 dark:border-neutral-800 pb-5 mb-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-emerald-50 dark:bg-emerald-950/20 flex items-center justify-center text-emerald-600">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-gray-900 dark:text-white">Trilha de Auditoria & Logs de Segurança</h3>
            <p className="text-xs text-gray-500 mt-0.5">Histórico completo de acessos, de visualizações e de capturas bloqueadas em tempo real.</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <select 
            value={filterSeverity} 
            onChange={(e) => setFilterSeverity(e.target.value)}
            className="text-xs font-semibold border border-gray-200 dark:border-neutral-700 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-[#D05634] dark:bg-neutral-800 dark:text-white"
          >
            <option value="all">Todas as Severidades</option>
            <option value="info">Informações (Acessos)</option>
            <option value="warning">Avisos (Intercepções)</option>
            <option value="danger">Alertas Críticos (Prints/Dev)</option>
          </select>
          <button 
            onClick={loadLogs}
            className="p-1.5 hover:bg-gray-50 dark:hover:bg-neutral-800 rounded-lg transition-colors border border-gray-100 dark:border-neutral-800 text-gray-500"
            title="Atualizar Logs"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-12 text-gray-400">
          <RefreshCw className="w-6 h-6 animate-spin text-[#D05634] mb-2" />
          <span className="text-xs font-medium">Sincronizando trilha de auditoria...</span>
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          <Shield className="w-12 h-12 mx-auto opacity-15 mb-2.5" />
          <p className="text-xs font-bold uppercase tracking-wider">Nenhum Log Encontrado</p>
          <p className="text-[11px] text-gray-500 mt-0.5">As interações de segurança correspondentes aparecerão aqui.</p>
        </div>
      ) : (
        <div className="overflow-x-auto max-h-[350px] overflow-y-auto pr-1">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-100 dark:border-neutral-800 text-[10px] uppercase tracking-widest text-gray-400 font-bold">
                <th className="py-2.5 px-3">Data/Hora</th>
                <th className="py-2.5 px-3">Cliente / Sessão</th>
                <th className="py-2.5 px-3">Evento</th>
                <th className="py-2.5 px-3">Detalhes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-neutral-800/50 text-xs">
              {filtered.map((log: AuditLogEntry, i) => {
                const formattedDate = log.timestamp ? new Date(log.timestamp).toLocaleString() : 'Sem data';
                return (
                  <tr key={log.id || i} className="hover:bg-gray-50/50 dark:hover:bg-neutral-800/10">
                    <td className="py-3 px-3 whitespace-nowrap text-gray-400 font-mono text-[10px]">
                      {formattedDate}
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-bold text-gray-900 dark:text-white leading-normal">{log.clientName || 'Cliente Autônomo'}</div>
                      <div className="text-[10px] text-gray-400 leading-normal">{log.clientEmail}</div>
                      <div className="text-[9px] font-mono text-gray-400 mt-0.5">SESS: {log.sessionId?.substring(0, 8)}...</div>
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-1.5">
                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider border leading-none ${getSeverityStyles(log.severity)}`}>
                          {log.action?.replace('_', ' ')}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-gray-600 dark:text-gray-300 font-medium max-w-[280px] break-words leading-relaxed text-[11px]">
                      {log.details}
                      {log.imageIndex !== undefined && log.imageIndex !== null && (
                        <span className="font-bold text-amber-500 ml-1"> (Foto #{log.imageIndex + 1})</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <div className="mt-4 flex items-center gap-1.5 justify-end">
        <Shield className="w-3.5 h-3.5 text-emerald-500" />
        <span className="text-[9px] font-black uppercase text-emerald-500 tracking-widest">Trilha Ativa & Criptografada</span>
      </div>
    </div>
  );
}
