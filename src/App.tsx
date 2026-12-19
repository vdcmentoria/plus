import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { get, set } from 'idb-keyval';
import { 
  Moon, 
  Sun,
  ArrowRight, 
  Check, 
  Grid, 
  List, 
  FolderPlus, 
  Folder,
  FolderMinus,
  FolderUp,
  Plus, 
  Image as ImageIcon, 
  MoreVertical, 
  ExternalLink,
  Sparkles,
  Settings,
  Home,
  X,
  ArrowLeft,
  PanelLeftClose,
  LayoutTemplate,
  Store,
  Palette,
  Lock,
  Download,
  ArrowDownUp,
  ZoomIn,
  ZoomOut,
  Pencil,
  Trash,
  Upload,
  Type,
  Smartphone,
  Monitor,
  Layout,
  LayoutGrid,
  Columns,
  Rows,
  LayoutDashboard,
  Grid3X3,
  Maximize,
  Minimize2,
  ChevronDown,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Globe,
  Key,
  AlertTriangle,
  Shield,
  ShieldAlert,
  Truck,
  MapPin,
  Info,
  Clock,
  Calendar,
  CreditCard,
  Database,
  Instagram,
  Twitter,
  Github,
  Users,
  Loader2,
  HardDrive,
  Search,
  RotateCcw,
  Link,
  Shuffle,
  RefreshCcw,
  RefreshCw,
  Share2,
  Award,
  Copy,
  Eye,
  EyeOff,
  QrCode,
  FileText,
  CheckCircle2,
  ShieldCheck,
  MessageCircle,
  ScanFace,
  Tag,
  Video,
  Volume2,
  VolumeX,
  Maximize2,
  ShoppingBag,
  LogOut,
  Play,
  Film
} from 'lucide-react';
import QRCode from 'qrcode';
import JSZip from 'jszip';

import { 
  getAuth, 
  onAuthStateChanged, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  updateProfile,
  User
} from 'firebase/auth';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  doc, 
  getDoc,
  setDoc, 
  updateDoc, 
  getDocs,
  deleteDoc,
  writeBatch,
  serverTimestamp,
  arrayUnion,
  orderBy,
  limit
} from 'firebase/firestore';
import { auth, db, checkConnection } from './lib/firebase';
import { LojaSidebar } from './components/LojaSidebar';
import { PublicWebsiteView } from './components/PublicWebsiteView';
import { SiteBuilderView } from './components/SiteBuilderView';
import { AIStudioView } from './components/AIStudioView';
import { PublicBioView } from './components/PublicBioView';
import { LinkBioBuilderView } from './components/LinkBioBuilderView';
import { OFFICIAL_ASSOCIATION_SEALS, getAssociationSealLogoUrl } from './components/ScrollytellingThemes';
import { 
  SecureCanvasViewer,
  VaultSafeThumb,
  Blur50RevealLayer,
  isBlur50EnabledForCollection,
  getEffectiveBlur50Orientation,
  useSecurityEnforcer, 
  SecureAuditLogsDashboard, 
  addAuditLog, 
  generateSignedToken, 
  generateLocalSessionSecret 
} from './components/SecurePhotoProtection';
import { StockWatermarkOverlay, isWatermarkEnabledForCollection } from './components/StockWatermarkOverlay';
import { FaceIndexManagerPanel } from './components/FaceIndexManagerPanel';
import {
  GalleryFaceSearchBar,
  GalleryFaceSearchDrawer,
  GalleryFaceResultsHeader
} from './components/GalleryFaceSearch';
import {
  GalleryFaceIndex,
  FaceMatchMode,
  filterMediaByFacesAndKeyword
} from './lib/faceRecognition';
import {
  GalleryCategory,
  GalleryCategoryDisplayMode,
  GalleryCategoryBanner,
  GalleryCategoryBar,
  EditorCategoryRibbon,
  CategoryBannerModal,
  CategoryAssignMenu,
  getCategoryPhotoKey,
  getCategoriesForPhoto,
  getMediaForCategory,
  getUncategorizedMedia
} from './components/GalleryCategories';
import { EditorMediaThumb, EditorLightboxImage } from './components/EditorThumbTile';
import { GalleryEditorialHeader } from './components/GalleryEditorialHeader';
import { GallerySlideshow } from './components/GallerySlideshow';
import {
  preloadSlideshowAudioResources,
  resolveGallerySlideshowPlaylist,
  unlockSlideshowAudioOnGesture,
} from './lib/slideshowAudioEngine';
import { SlideshowSettingsPanel } from './components/SlideshowSettingsPanel';
import { VideoGallerySection } from './components/VideoGallerySection';
import { VideoGallerySettingsPanel } from './components/VideoGallerySettingsPanel';
import {
  GalleryVideoItem,
  groupGalleryVideosByPlacement,
  resolveVideoPlayingHudConfig,
} from './lib/videoGallery';
import {
  CoverBottomFadeMode,
  buildCoverBottomFadeGradient,
  isLightHexColor,
  resolveCoverBottomFadeColor,
} from './lib/coverFade';
import { CoverBottomFadeControls } from './components/CoverBottomFadeControls';
import { FolderCoverEditorModal, FolderCoverPatch } from './components/FolderCoverEditorModal';
import GlassFolder, { FolderArtVariant, FolderFile, FolderMenuItem } from './components/ui/glass-folder-cards';
import { PhotobookStudio } from './components/photobook/PhotobookStudio';

const GLASS_FOLDER_ART_PRESETS: Exclude<FolderArtVariant, 'none'>[] = [
  'aurora',
  'glacier',
  'ember',
  'dusk',
  'verdant',
];

function slugifyFolderName(text: string): string {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function getFolderPublicSlug(folder: any): string {
  if (!folder) return '';
  const existing = String(folder.slug || '').trim().replace(/^folder\//i, '');
  if (existing) return existing;
  const fromTitle = slugifyFolderName(folder.title || '');
  if (fromTitle) return fromTitle;
  return String(folder.id || '');
}

function getFolderPublicUrl(folder: any): string {
  const slug = getFolderPublicSlug(folder);
  if (!slug) return window.location.origin;
  return `${window.location.origin}/?gallery=folder/${encodeURIComponent(slug)}`;
}

function getFolderArtVariant(folderId: string | number): Exclude<FolderArtVariant, 'none'> {
  const str = String(folderId || '');
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return GLASS_FOLDER_ART_PRESETS[hash % GLASS_FOLDER_ART_PRESETS.length];
}

function findFolderBySlugOrId(list: any[], rawSlug: string): any | undefined {
  if (!Array.isArray(list) || !rawSlug) return undefined;
  let decoded = rawSlug;
  try {
    decoded = decodeURIComponent(rawSlug);
  } catch {}
  const target = decoded.replace(/^folder\//i, '').trim().toLowerCase();
  const targetNormalized = slugifyFolderName(target);
  if (!target) return undefined;

  const candidates = list.filter((c: any) => {
    if (!c || c.type !== 'folder') return false;
    const idStr = String(c.id ?? '').toLowerCase();
    const slugRaw = String(c.slug ?? '').trim().replace(/^folder\//i, '').toLowerCase();
    const slugNorm = slugifyFolderName(slugRaw);
    const titleNorm = slugifyFolderName(c.title || '');
    return (
      idStr === target ||
      (slugRaw && (slugRaw === target || slugRaw === `${target}-folder`)) ||
      (slugNorm && targetNormalized && (slugNorm === targetNormalized || slugNorm === `${targetNormalized}-folder`)) ||
      (titleNorm && targetNormalized && titleNorm === targetNormalized)
    );
  });

  candidates.sort((a: any, b: any) => {
    if (String(a.id ?? '').toLowerCase() === target) return -1;
    if (String(b.id ?? '').toLowerCase() === target) return 1;
    const aSlug = String(a.slug ?? '').trim().replace(/^folder\//i, '').toLowerCase();
    const bSlug = String(b.slug ?? '').trim().replace(/^folder\//i, '').toLowerCase();
    if (aSlug === target && bSlug !== target) return -1;
    if (bSlug === target && aSlug !== target) return 1;
    const aIsReal = Boolean(a.ownerId || String(a.id ?? '').startsWith('col_'));
    const bIsReal = Boolean(b.ownerId || String(b.id ?? '').startsWith('col_'));
    if (aIsReal && !bIsReal) return -1;
    if (!aIsReal && bIsReal) return 1;
    return new Date(b.updatedAt || b.createdAt || 0).getTime() - new Date(a.updatedAt || a.createdAt || 0).getTime();
  });

  return candidates[0];
}

async function copyTextSafe(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {}
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

function isGalleryPaymentConfigured(col: any, ownerProfile?: any): boolean {
  if (!col || !col.storeEnabled) return true;
  const pixEnabled =
    col.pixEnabled !== undefined
      ? Boolean(col.pixEnabled)
      : ownerProfile
        ? ownerProfile.pixEnabled !== false
        : true;
  const hasPixKey = Boolean(String(col.pixKey || ownerProfile?.pixKey || '').trim());
  const cardEnabled =
    col.cardEnabled !== undefined
      ? Boolean(col.cardEnabled)
      : Boolean(ownerProfile?.cardEnabled);
  const hasCardKeys =
    Boolean(String(col.cardPublicKey || ownerProfile?.cardPublicKey || '').trim()) &&
    Boolean(String(col.cardSecretKey || ownerProfile?.cardSecretKey || '').trim());
  if ((pixEnabled && hasPixKey) || (cardEnabled && hasCardKeys)) return true;
  if (col.paymentConfigured !== undefined) return Boolean(col.paymentConfigured);
  return false;
}
import { 
  isUserAdmin, 
  calculateUserStorage, 
  getCollectionStorageBytes, 
  StorageInfo,
  isTrialExpired,
  getTrialDaysRemaining,
  getUserExpirationDate,
  getUserDaysRemaining,
  hasActiveAppAccess,
  getAccessSourceLabel,
  getEffectiveAccessExpiration
} from './lib/storageUtils';
import {
  isDisposableEmail,
  isMasterAdminEmail,
  extractEmailDomain,
  DISPOSABLE_EMAIL_DOMAINS
} from './lib/disposableDomains';
import { convertToWebP } from './utils/imageOptimizer';
import {
  DriveAccountInfo,
  DriveFolderItem,
  DriveMediaItem,
  initDriveAuthListener,
  subscribeDriveAuth,
  isDriveConnectInProgress,
  connectGoogleDrive,
  ensureDriveAccessToken,
  clearDriveAuth,
  disconnectGoogleDrive,
  hydrateDriveAccountFromProfile,
  setDriveAccountSyncHandler,
  createDriveFolder,
  ensureDrivePublicRead,
  ensureDriveItemsPublicRead,
  ensureDriveFolderAndItemsPublicRead,
  openDriveMediaPicker,
  listDriveFolderMedia,
  listDriveFolderMediaDetailed,
  readPublicDriveFolder,
  DrivePublicFolderError,
  getDriveAccessToken,
  buildDriveFolderUrl,
  uploadFileToDriveFolder,
  trashDriveFiles,
  extractDriveFileIdFromUrl,
  isGoogleDriveUrl,
  formatDriveBytes,
  sortDriveMediaItems,
  compareFileNamesNatural,
  fetchDriveFilesMetadataByIds,
  DriveLowResJobStatus,
} from './lib/googleDrive';
import {
  subscribeClientLowResJobs,
  startClientDriveLowResJob,
  cancelClientDriveLowResJob,
  dismissClientDriveLowResJob,
} from './lib/clientLowResProcessor';
import {
  runClientBatchDownload,
  downloadItemsAsFastZip,
  fetchMediaResponseFast,
  BatchDownloadItem,
} from './lib/clientDownloadEngine';
import {
  GoogleDriveLogo,
  GoogleSignInDriveButton,
  GoogleDriveFolderBrowser,
  DriveActionConfirmModal,
  DriveConfirmDialogState,
  DriveFolderPermissionModal,
  DrivePermissionModalState,
  DriveLowResTopBar,
  DriveLowResGeneratorCard,
} from './components/GoogleDriveComponents';
import { CachedCoverImage } from './lib/thumbCache';
import {
  isVideoFile,
  isVideoUrl,
  getMediaThumbnailUrl,
  getMediaDuration,
  getSafeImageCoverUrl,
  getFilenameFromUrl,
  extractVideoThumbnail,
  uploadFileWithProgress
} from './utils/videoUtils';
import { GalleryVideoThumbnail } from './components/GalleryVideoCard';

import {
  getClientPreviewCandidateUrls,
  getPrimaryPreviewImageUrl,
  ensureImageCdnPreconnect,
  preloadHeroCoverLink,
  startClientPreviewPreload,
} from './lib/clientPreviewPreloader';

// Resolves lightweight 1600px "fotos em baixa" preview URL for browser viewing (downloads always keep the original high-res URL)
function getClientPreviewImageUrl(rawUrl: string, collection?: any, preferredWidth = 1600): string {
  return getPrimaryPreviewImageUrl(rawUrl, collection, preferredWidth);
}

function extractFallbackSortName(url: string): string {
  if (!url) return '';
  try {
    const clean = url.split('?')[0].split('#')[0];
    const parts = clean.split('/');
    let base = parts[parts.length - 1] || clean;
    try {
      base = decodeURIComponent(base);
    } catch {}
    // Remove leading upload timestamp prefix (e.g. 1733801234567-Casamento_001.webp)
    base = base.replace(/^\d{10,14}[-_]/, '');
    return base.trim();
  } catch {
    return url;
  }
}

function extractSortTimestamp(meta: any, url: string): number {
  const candidates = [meta?.createdTime, meta?.uploadedAt, meta?.modifiedTime];
  for (const raw of candidates) {
    if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) return raw;
    if (typeof raw === 'string' && raw.trim()) {
      const parsed = Date.parse(raw);
      if (Number.isFinite(parsed) && parsed > 0) return parsed;
    }
  }
  try {
    const clean = url.split('?')[0];
    const base = clean.split('/').pop() || '';
    const match = base.match(/^(\d{13})[-_]/);
    if (match) {
      const parsed = Number(match[1]);
      if (Number.isFinite(parsed) && parsed > 0) return parsed;
    }
  } catch {}
  return 0;
}

function sortGalleryMediaUrls(
  urls: string[],
  mediaMetadata: any[] | undefined,
  sortType: string
): string[] {
  if (!Array.isArray(urls) || urls.length <= 1) return [...(urls || [])];
  if (
    sortType !== 'Nome: A-Z' &&
    sortType !== 'Nome: Z-A' &&
    sortType !== 'Hora: Novo → Antigo' &&
    sortType !== 'Hora: Antigo → Novo'
  ) {
    return [...urls];
  }

  const metaByUrl = new Map<string, any>();
  const metaByDriveId = new Map<string, any>();
  if (Array.isArray(mediaMetadata)) {
    for (const m of mediaMetadata) {
      if (!m || typeof m !== 'object') continue;
      if (typeof m.url === 'string' && m.url) {
        metaByUrl.set(m.url, m);
      }
      const fid = m.driveFileId
        ? String(m.driveFileId)
        : typeof m.url === 'string'
          ? extractDriveFileIdFromUrl(m.url)
          : null;
      if (fid && !metaByDriveId.has(fid)) {
        metaByDriveId.set(fid, m);
      }
    }
  }

  const entries = urls.map((url, index) => {
    const driveId = extractDriveFileIdFromUrl(url);
    const meta = metaByUrl.get(url) || (driveId ? metaByDriveId.get(driveId) : undefined);
    const resolvedName =
      typeof meta?.name === 'string' && meta.name.trim()
        ? meta.name.trim()
        : extractFallbackSortName(url);
    const timestamp = extractSortTimestamp(meta, url);
    return { url, index, name: resolvedName, timestamp };
  });

  entries.sort((a, b) => {
    if (sortType === 'Nome: A-Z') {
      const byName = compareFileNamesNatural(a.name, b.name);
      if (byName !== 0) return byName;
      if (a.timestamp !== b.timestamp) return a.timestamp - b.timestamp;
      return a.index - b.index;
    }
    if (sortType === 'Nome: Z-A') {
      const byName = compareFileNamesNatural(b.name, a.name);
      if (byName !== 0) return byName;
      if (b.timestamp !== a.timestamp) return b.timestamp - a.timestamp;
      return a.index - b.index;
    }
    if (sortType === 'Hora: Novo → Antigo') {
      if (b.timestamp !== a.timestamp) return b.timestamp - a.timestamp;
      const byName = compareFileNamesNatural(b.name, a.name);
      if (byName !== 0) return byName;
      return b.index - a.index;
    }
    if (sortType === 'Hora: Antigo → Novo') {
      if (a.timestamp !== b.timestamp) return a.timestamp - b.timestamp;
      const byName = compareFileNamesNatural(a.name, b.name);
      if (byName !== 0) return byName;
      return a.index - b.index;
    }
    return a.index - b.index;
  });

  return entries.map((e) => e.url);
}

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const isQuotaError = error instanceof Error && (error.message.includes('Quota exceeded') || (error as any).code === 'resource-exhausted');
  
  if (isQuotaError) {
    console.warn("Firestore Quota Exceeded. Switching to local-only mode for this session.");
    try {
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('firestore_quota_exceeded', 'true');
        (window as any).isFirestoreQuotaExceeded = true;
        window.dispatchEvent(new CustomEvent('firestore-quota-exceeded'));
      }
    } catch (e) {}
  }

  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

const primaryColor = '#D05634';

const APP_TAB_TO_PATH: Record<string, string> = {
  inicio: '/inicio',
  planos: '/planos',
  colecoes: '/galerias',
  site: '/site',
  'link-bio': '/link',
  'ai-studio': '/estudio-ia',
  admin: '/admin',
  configuracoes: '/configuracoes',
  login: '/login',
  cadastro: '/cadastro',
};

const APP_PATH_TO_TAB: Record<string, string> = {
  '': 'inicio',
  inicio: 'inicio',
  planos: 'planos',
  galerias: 'colecoes',
  colecoes: 'colecoes',
  site: 'site',
  link: 'link-bio',
  'link-bio': 'link-bio',
  'estudio-ia': 'ai-studio',
  'ai-studio': 'ai-studio',
  admin: 'admin',
  configuracoes: 'configuracoes',
  login: 'login',
  cadastro: 'cadastro',
  editor: 'editor',
};

const APP_RESERVED_PATHS = [
  'admin',
  'hub',
  'dashboard',
  'planos',
  'colecoes',
  'galerias',
  'inicio',
  'editor',
  'login',
  'cadastro',
  'configuracoes',
  'api',
  'site',
  'bio',
  'link-bio',
  'link',
  'ai-studio',
  'estudio-ia',
];

function parseAppRouteFromLocation(): { tab: string; collectionId: string | null } {
  if (typeof window === 'undefined') return { tab: 'inicio', collectionId: null };
  try {
    const segments = window.location.pathname.replace(/^\/+/, '').split('/').filter(Boolean);
    const seg0 = (segments[0] || '').toLowerCase();
    const seg1 = segments[1] ? decodeURIComponent(segments[1]) : null;

    if ((seg0 === 'galerias' || seg0 === 'colecoes' || seg0 === 'editor') && seg1) {
      return { tab: 'editor', collectionId: seg1 };
    }
    if (seg0 && APP_PATH_TO_TAB[seg0]) {
      return { tab: APP_PATH_TO_TAB[seg0], collectionId: null };
    }

    const requested = new URLSearchParams(window.location.search).get('tab');
    if (requested) {
      const normalized = requested.toLowerCase();
      return { tab: APP_PATH_TO_TAB[normalized] || requested, collectionId: null };
    }
  } catch {}
  return { tab: 'inicio', collectionId: null };
}

function getAppPathForRoute(tab: string, collectionId?: any): string {
  if (tab === 'editor') {
    if (collectionId !== null && collectionId !== undefined && String(collectionId).trim() !== '') {
      return `/galerias/${encodeURIComponent(String(collectionId))}`;
    }
    return '/galerias';
  }
  return APP_TAB_TO_PATH[tab] || '/inicio';
}

function Navbar({ 
  activeTab, 
  setActiveTab, 
  user,
  userProfile,
  storageInfo,
  isAdmin,
  onLogout,
  globalTheme,
  onToggleGlobalTheme,
  hiddenNavMenus = []
}: { 
  activeTab: string; 
  setActiveTab: (t: string) => void; 
  user: any | null;
  userProfile?: any;
  storageInfo?: StorageInfo;
  isAdmin?: boolean;
  onLogout?: () => void;
  globalTheme?: 'light' | 'dark';
  onToggleGlobalTheme?: () => void;
  hiddenNavMenus?: string[];
}) {
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isDriveMenuOpen, setIsDriveMenuOpen] = useState(false);
  const [driveStatus, setDriveStatus] = useState<{ connected: boolean; account: DriveAccountInfo | null }>({
    connected: false,
    account: null,
  });
  const [connectingDriveNav, setConnectingDriveNav] = useState(false);
  const [avatarLoadError, setAvatarLoadError] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const driveMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    return subscribeDriveAuth((state) => {
      setDriveStatus({ connected: state.connected, account: state.account });
    });
  }, []);

  const effectivePhotoUrl = [userProfile?.photoURL, user?.photoURL, userProfile?.avatar_url, user?.avatar_url]
    .find((u) => typeof u === 'string' && u.trim() !== '' && !u.includes('1472099645785-5658abf4ff4e')) || '';

  const userInitial = (
    userProfile?.displayName ||
    user?.displayName ||
    userProfile?.studioName ||
    user?.email ||
    'U'
  )
    .toString()
    .trim()
    .charAt(0)
    .toUpperCase() || 'U';

  useEffect(() => {
    setAvatarLoadError(false);
  }, [effectivePhotoUrl]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsProfileMenuOpen(false);
      }
      if (driveMenuRef.current && !driveMenuRef.current.contains(event.target as Node)) {
        setIsDriveMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const allTabs = [
    { id: 'inicio', label: 'INÍCIO' },
    { id: 'planos', label: 'PLANOS' },
    { id: 'colecoes', label: 'COLEÇÕES' },
    { id: 'ai-studio', label: 'ESTÚDIO IA' },
    { id: 'site', label: 'SITE' },
    { id: 'link-bio', label: 'LINK NA BIO' },
  ];
  const visibleTabs = allTabs.filter((tab) => !(hiddenNavMenus || []).includes(tab.id));

  return (
    <nav className="shrink-0 flex items-center justify-between px-3 sm:px-6 md:px-8 py-3 sm:py-4 border-b border-gray-100 dark:border-zinc-800 bg-white dark:bg-zinc-900 sticky top-0 z-[9990]">
      <div className="flex items-center gap-2 cursor-pointer shrink-0" onClick={() => setActiveTab('inicio')}>
        <img 
          src="https://cdn.plus.framepro.click/uploads/m30bw01epp9ab69/1778538221316-logo%20frame%20plus.png" 
          alt="Frame+" 
          className="h-8 sm:h-10 w-auto"
          referrerPolicy="no-referrer"
        />
      </div>

      <div className="flex space-x-2 sm:space-x-4 overflow-x-auto no-scrollbar py-0.5 mx-2">
        {visibleTabs.map(tab => (
          <a
            key={tab.id}
            href={getAppPathForRoute(tab.id)}
            onClick={(e) => {
              if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
                e.preventDefault();
                setActiveTab(tab.id);
              }
            }}
            className={`px-2 sm:px-3 py-1.5 sm:py-2 border-b-2 text-xs sm:text-sm font-medium transition-colors shrink-0 whitespace-nowrap ${
              activeTab === tab.id 
                ? 'border-[#D05634] text-[#D05634] dark:text-[#ff7854]' 
                : 'border-transparent text-gray-500 hover:text-gray-900 dark:text-zinc-400 dark:hover:text-white'
            }`}
          >
            {tab.label}
          </a>
        ))}
      </div>

      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {/* Google Drive Status Button (only visible on Coleções tab) */}
        {user && activeTab === 'colecoes' && (
          <div className="relative z-[9996]" ref={driveMenuRef}>
            <button
              type="button"
              disabled={connectingDriveNav}
              onClick={async () => {
                if (driveStatus.connected) {
                  setIsDriveMenuOpen((prev) => !prev);
                  setIsProfileMenuOpen(false);
                } else {
                  setConnectingDriveNav(true);
                  try {
                    await connectGoogleDrive();
                  } catch {
                    // User closed popup or cancelled
                  } finally {
                    setConnectingDriveNav(false);
                  }
                }
              }}
              className={`w-9 h-9 rounded-xl flex items-center justify-center text-white shadow-xs transition-colors cursor-pointer disabled:opacity-70 ${
                driveStatus.connected
                  ? 'bg-emerald-600 hover:bg-emerald-700'
                  : 'bg-red-600 hover:bg-red-700'
              }`}
              title={
                driveStatus.connected
                  ? `Google Drive conectado (${driveStatus.account?.email || 'conta vinculada'})`
                  : 'Google Drive não conectado — clique para conectar'
              }
              aria-label={driveStatus.connected ? 'Google Drive conectado' : 'Conectar Google Drive'}
            >
              {connectingDriveNav ? (
                <RefreshCw className="w-4 h-4 animate-spin text-white" />
              ) : (
                <GoogleDriveLogo monochrome className="w-4 h-4 text-white" />
              )}
            </button>

            <AnimatePresence>
              {isDriveMenuOpen && driveStatus.connected && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  className="absolute right-0 mt-2 w-64 bg-white dark:bg-zinc-900 rounded-2xl shadow-xl border border-gray-100 dark:border-zinc-800 p-3.5 z-[10000] text-sm"
                >
                  <div className="flex items-center gap-2.5 pb-3 border-b border-gray-100 dark:border-zinc-800">
                    <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0">
                      <GoogleDriveLogo monochrome className="w-4 h-4 text-white" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-gray-900 dark:text-white truncate">
                        Google Drive Conectado
                      </div>
                      <div className="text-[11px] text-gray-500 dark:text-zinc-400 truncate">
                        {driveStatus.account?.email}
                      </div>
                    </div>
                  </div>

                  {driveStatus.account?.storageLimitBytes ? (
                    <div className="py-2.5 border-b border-gray-100 dark:border-zinc-800 text-[11px] text-gray-600 dark:text-zinc-300">
                      <div className="flex items-center justify-between mb-1">
                        <span>Espaço usado</span>
                        <span className="font-semibold">
                          {formatDriveBytes(driveStatus.account.storageUsageBytes)} / {formatDriveBytes(driveStatus.account.storageLimitBytes)}
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-gray-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full bg-emerald-500"
                          style={{
                            width: `${Math.min(
                              100,
                              ((driveStatus.account.storageUsageBytes || 0) / driveStatus.account.storageLimitBytes) * 100
                            )}%`,
                          }}
                        />
                      </div>
                    </div>
                  ) : null}

                  <div className="pt-2 space-y-1">
                    <button
                      type="button"
                      onClick={async () => {
                        setIsDriveMenuOpen(false);
                        setConnectingDriveNav(true);
                        try {
                          await connectGoogleDrive({ forceAccountSelect: true });
                        } catch {
                          // ignore cancel
                        } finally {
                          setConnectingDriveNav(false);
                        }
                      }}
                      className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium text-gray-700 dark:text-zinc-200 hover:bg-gray-50 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5 text-gray-500" />
                      Trocar conta do Drive
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsDriveMenuOpen(false);
                        disconnectGoogleDrive();
                      }}
                      className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      Desconectar Drive
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* Global Dark / Light Mode Toggle */}
        <button
          type="button"
          onClick={() => {
            if (onToggleGlobalTheme) {
              onToggleGlobalTheme();
            }
          }}
          className="p-2 rounded-xl text-gray-500 hover:text-gray-900 hover:bg-gray-100 dark:text-zinc-400 dark:hover:text-white dark:hover:bg-zinc-800 transition-colors"
          title={globalTheme === 'dark' ? 'Mudar para Modo Claro' : 'Mudar para Modo Escuro'}
        >
          {globalTheme === 'dark' ? (
            <Sun className="w-5 h-5 text-amber-400" />
          ) : (
            <Moon className="w-5 h-5 text-gray-600" />
          )}
        </button>
        {user ? (
          <div className="relative z-[9995]" ref={menuRef}>
            <button 
              onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full overflow-hidden border border-gray-200 dark:border-zinc-700 flex items-center justify-center bg-[#FFF0EB] dark:bg-zinc-800 text-[#D05634] font-black text-sm select-none"
            >
              {effectivePhotoUrl && !avatarLoadError ? (
                <img 
                  src={effectivePhotoUrl} 
                  alt="User avatar" 
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarLoadError(true)}
                />
              ) : (
                <span>{userInitial}</span>
              )}
            </button>
            
            <AnimatePresence>
              {isProfileMenuOpen && (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  className="absolute right-0 mt-2 w-[calc(100vw-1.5rem)] max-w-72 bg-white dark:bg-zinc-900 rounded-2xl shadow-xl border border-gray-100 dark:border-zinc-800 p-4 z-[10000] text-sm"
                >
                  <div className="pb-4 border-b border-gray-100 mb-4">
                    <div className="flex items-center justify-between">
                      <p className="font-bold text-gray-900">{userProfile?.displayName || user.displayName || 'Usuário'}</p>
                      {isAdmin && (
                        <span className="text-[10px] bg-[#FFF0EB] text-[#D05634] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                          Admin
                        </span>
                      )}
                    </div>
                    <p className="text-gray-500 text-xs truncate mt-0.5">{user.email}</p>
                    <div className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 dark:text-emerald-300 px-2 py-0.5 rounded-md">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                      {getAccessSourceLabel(userProfile, user)}
                    </div>
                  </div>

                  {!isAdmin && userProfile && (() => {
                    const daysLeft = getUserDaysRemaining(userProfile);
                    const expDate = getEffectiveAccessExpiration(userProfile);
                    const active = hasActiveAppAccess(userProfile, user);
                    return (
                      <div className={`mb-3 rounded-xl px-3 py-2 border text-xs ${
                        active
                          ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200/70 dark:border-emerald-800/50 text-emerald-800 dark:text-emerald-300'
                          : 'bg-red-50/80 dark:bg-red-950/30 border-red-200 dark:border-red-800/50 text-red-700 dark:text-red-300'
                      }`}>
                        <div className="flex items-center justify-between font-semibold">
                          <span className="flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5" />
                            Plano de Uso
                          </span>
                          <span>{active ? `${daysLeft} ${daysLeft === 1 ? 'dia' : 'dias'}` : 'Expirado'}</span>
                        </div>
                        <div className="text-[10px] opacity-80 mt-0.5">
                          {active && expDate
                            ? `Válido até ${expDate.toLocaleDateString('pt-BR')}`
                            : 'Ative no FramePro ou contrate o Frame+'}
                        </div>
                      </div>
                    );
                  })()}
                  
                  <div className="mb-4">
                    <div className="flex items-center justify-between text-gray-700 dark:text-zinc-200 mb-1 text-xs">
                      <div className="flex items-center gap-1.5 font-medium">
                        <Database className="w-3.5 h-3.5 text-[#D05634]" />
                        <span>Armazenamento</span>
                      </div>
                      <span className="font-bold text-[#D05634]">{storageInfo?.formattedPercent || '0.0%'}</span>
                    </div>
                    <div className="text-[11px] text-gray-500 dark:text-zinc-400 mb-2 flex items-center justify-between gap-2">
                      <span>{storageInfo?.formattedUsed || '0 MB'} de {storageInfo?.formattedLimit || '3 GB'} usado</span>
                      <span className="font-semibold text-[#D05634] truncate">{storageInfo?.storagePlanName || 'Basic (3 GB)'}</span>
                    </div>
                    <div className="w-full bg-gray-100 dark:bg-zinc-800 h-2 rounded-full overflow-hidden">
                      <div 
                        className={`h-full transition-all duration-500 ${storageInfo?.isOverLimit ? 'bg-red-500' : 'bg-[#D05634]'}`} 
                        style={{ width: `${Math.min(100, storageInfo?.percent || 0)}%` }} 
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <button onClick={() => { setActiveTab('colecoes'); setIsProfileMenuOpen(false); }} className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 text-gray-700">
                      <Grid className="w-4 h-4" /> Coleções
                    </button>
                    <button onClick={() => { setActiveTab('site'); setIsProfileMenuOpen(false); }} className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 text-gray-700">
                      <Globe className="w-4 h-4 text-[#D05634]" /> Meu Site Pro
                    </button>
                    <button onClick={() => { setActiveTab('configuracoes'); setIsProfileMenuOpen(false); }} className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 text-gray-700">
                      <Settings className="w-4 h-4" /> Configurações
                    </button>
                    <a
                      href="https://crm.framepro.click/hub"
                      className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 text-gray-700"
                    >
                      <Globe className="w-4 h-4 text-[#D05634]" /> Ecossistema Frame (Hub)
                    </a>
                    {isAdmin && (
                      <button onClick={() => { setActiveTab('admin'); setIsProfileMenuOpen(false); }} className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-[#FFF0EB] text-[#D05634] font-medium">
                        <Shield className="w-4 h-4" /> Painel Admin
                      </button>
                    )}
                  </div>

                  <div className="border-t border-gray-100 mt-4 pt-4">
                    <button 
                      onClick={() => {
                        setIsProfileMenuOpen(false);
                        if (onLogout) onLogout();
                        else signOut(auth);
                      }} 
                      className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-red-50 text-red-500"
                    >
                      <ArrowLeft className="w-4 h-4" /> Sair
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <button 
              onClick={() => setActiveTab('login')}
              className="px-4 py-2 text-sm font-bold text-gray-700 hover:text-[#D05634] transition-colors"
            >
              Entrar
            </button>
            <button 
              onClick={() => setActiveTab('cadastro')}
              className="bg-[#D05634] text-white px-5 py-2 rounded-full text-sm font-bold hover:bg-[#b84a2b] transition-colors shadow-sm"
            >
              Cadastrar
            </button>
          </div>
        )}
      </div>
    </nav>
  );
}

function AuthForm({ 
  mode, 
  onToggleMode, 
  onToggleRecovery,
  onAuthSuccess
}: { 
  mode: 'login' | 'register' | 'recovery'; 
  onToggleMode: () => void; 
  onToggleRecovery: (v: boolean) => void;
  onAuthSuccess?: (userObj: any) => void;
}) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isDeviceBanned, setIsDeviceBanned] = useState(() => {
    try {
      return localStorage.getItem('frameplus_device_banned') === '1' || document.cookie.includes('frameplus_device_banned=1');
    } catch {
      return false;
    }
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    setSuccess('');

    const cleanEmail = email.trim().toLowerCase();
    const isMaster = isMasterAdminEmail(cleanEmail);

    if (isMaster) {
      try {
        localStorage.removeItem('frameplus_device_banned');
        document.cookie = 'frameplus_device_banned=; Path=/; Max-Age=0; SameSite=Lax';
        setIsDeviceBanned(false);
        fetch('/api/auth/unban-self', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: cleanEmail })
        }).catch(() => {});
      } catch {}
    } else if (isDisposableEmail(cleanEmail)) {
      try {
        await fetch(mode === 'register' ? '/api/auth/framepro-register' : '/api/auth/framepro-login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: cleanEmail, password: password || 'blocked', name: name || 'Blocked' })
        }).catch(() => {});
        localStorage.setItem('frameplus_device_banned', '1');
        document.cookie = 'frameplus_device_banned=1; Path=/; Max-Age=315360000; SameSite=Lax';
      } catch {}
      setIsDeviceBanned(true);
      setIsLoading(false);
      return;
    }

    try {
      if (mode === 'login') {
        // 1. Primary: Unified Login against FramePro CRM database
        const fpRes = await fetch('/api/auth/framepro-login', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-user-email': cleanEmail
          },
          body: JSON.stringify({ email: cleanEmail, password })
        });
        const fpData = await fpRes.json().catch(() => ({}));

        if (!isMaster && (fpData.banned === true || fpData.code === 'IP_BANNED')) {
          try {
            localStorage.setItem('frameplus_device_banned', '1');
          } catch {}
          setIsDeviceBanned(true);
          return;
        }

        if (fpRes.ok && fpData.user) {
          if (onAuthSuccess) {
            onAuthSuccess(fpData.user);
          }
          return;
        }

        // 2. Direct Browser Fallback to CRM GoTrue (/api/auth/v1/token?grant_type=password)
        try {
          const crmAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJyb2xlIjoiYW5vbiIsImlzcyI6InN1cGFiYXNlLWRlbW8iLCJpYXQiOjE3ODgzMzI0ODAsImV4cCI6MTk0NjAxMjQ4MH0.3CSAfSwSgm2h0ugWQYE6GZGGcL937OA3u3fZ-QMkMao';
          const directGoTrue = await fetch('https://crm.framepro.click/api/auth/v1/token?grant_type=password', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'apikey': crmAnonKey,
              'x-user-email': 'felipemachadophotography@gmail.com'
            },
            body: JSON.stringify({ email: cleanEmail, password })
          });
          if (directGoTrue.ok) {
            const gtData = await directGoTrue.json();
            const gtUser = gtData.user || {};
            if (gtUser.id || gtData.access_token) {
              const syncRes = await fetch(`/api/users/${gtUser.id || cleanEmail}`, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'x-user-email': cleanEmail
                },
                body: JSON.stringify({
                  uid: gtUser.id,
                  crmId: gtUser.id,
                  email: gtUser.email || cleanEmail,
                  displayName: gtUser.user_metadata?.full_name || gtUser.user_metadata?.name || cleanEmail.split('@')[0],
                  photoURL: gtUser.user_metadata?.avatar_url || '',
                  ...(isMaster ? { role: 'admin', isAdmin: true } : {})
                })
              });
              const syncedUser = syncRes.ok ? await syncRes.json() : {
                uid: gtUser.id || cleanEmail,
                email: gtUser.email || cleanEmail,
                displayName: gtUser.user_metadata?.full_name || cleanEmail.split('@')[0],
                role: isMaster ? 'admin' : 'user',
                isAdmin: isMaster
              };
              if (onAuthSuccess) {
                onAuthSuccess(syncedUser);
              }
              return;
            }
          }
        } catch {}

        // 3. Fallback: Check if user has a legacy Firebase account and sync it
        try {
          const fbCred = await signInWithEmailAndPassword(auth, cleanEmail, password);
          const syncRes = await fetch(`/api/users/${fbCred.user.uid}`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-user-email': cleanEmail
            },
            body: JSON.stringify({
              uid: fbCred.user.uid,
              email: fbCred.user.email || cleanEmail,
              displayName: fbCred.user.displayName || cleanEmail.split('@')[0],
              photoURL: fbCred.user.photoURL || '',
              ...(isMaster ? { role: 'admin', isAdmin: true } : {})
            })
          });
          const syncedUser = syncRes.ok ? await syncRes.json() : {
            uid: fbCred.user.uid,
            email: fbCred.user.email || cleanEmail,
            displayName: fbCred.user.displayName || cleanEmail.split('@')[0],
            role: isMaster ? 'admin' : 'user',
            isAdmin: isMaster
          };
          if (onAuthSuccess) {
            onAuthSuccess(syncedUser);
          }
          return;
        } catch {
          throw new Error(fpData.error || 'Usuário não encontrado ou senha incorreta.');
        }
      } else if (mode === 'register') {
        // Unified Registration in FramePro CRM database + FramePlus
        const fpRes = await fetch('/api/auth/framepro-register', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-user-email': cleanEmail
          },
          body: JSON.stringify({ email: cleanEmail, password, name })
        });
        const fpData = await fpRes.json().catch(() => ({}));

        if (!isMaster && (fpData.banned === true || fpData.code === 'IP_BANNED')) {
          try {
            localStorage.setItem('frameplus_device_banned', '1');
          } catch {}
          setIsDeviceBanned(true);
          return;
        }

        if (!fpRes.ok) {
          throw new Error(fpData.error || 'Não foi possível criar a conta.');
        }

        if (fpData.requireVerification) {
          setSuccess('Conta criada no Ecossistema FramePro! Verifique seu e-mail ou faça login.');
          return;
        }

        if (fpData.user && onAuthSuccess) {
          onAuthSuccess(fpData.user);
          return;
        }
      } else if (mode === 'recovery') {
        const fpRes = await fetch('/api/auth/framepro-reset-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: cleanEmail })
        });
        if (fpRes.ok) {
          setSuccess('E-mail de recuperação enviado pelo FramePro! Verifique sua caixa de entrada.');
        } else {
          await sendPasswordResetEmail(auth, cleanEmail);
          setSuccess('E-mail de recuperação enviado! Verifique sua caixa de entrada.');
        }
      }
    } catch (err: any) {
      console.error(err);
      if (err.code === 'auth/user-not-found') setError('Usuário não encontrado.');
      else if (err.code === 'auth/wrong-password') setError('Senha incorreta.');
      else if (err.code === 'auth/email-already-in-use') setError('E-mail já está em uso.');
      else if (err.code === 'auth/weak-password') setError('A senha deve ter pelo menos 6 caracteres.');
      else setError(err.message || 'Ocorreu um erro. Tente novamente.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setIsLoading(true);
    setError('');
    const provider = new GoogleAuthProvider();
    try {
      const result = await signInWithPopup(auth, provider);
      // Create/Update user doc on Server (links by email if already in FramePro)
      try {
        const gEmail = (result.user.email || '').toLowerCase().trim();
        const isMaster = isMasterAdminEmail(gEmail);
        let extraLinkedUids: string[] = [result.user.uid];
        try {
          const prevSess = localStorage.getItem('frameplus_sso_session');
          if (prevSess) {
            const parsedPrev = JSON.parse(prevSess);
            if (parsedPrev?.email && parsedPrev.email.toLowerCase().trim() === gEmail) {
              if (parsedPrev.uid) extraLinkedUids.push(parsedPrev.uid);
              if (parsedPrev.crmId) extraLinkedUids.push(parsedPrev.crmId);
              if (Array.isArray(parsedPrev.linkedUids)) extraLinkedUids.push(...parsedPrev.linkedUids);
            }
          }
        } catch {}
        const res = await fetch(`/api/users/${result.user.uid}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-user-email': gEmail,
            'x-user-id': result.user.uid
          },
          body: JSON.stringify({
            uid: result.user.uid,
            email: result.user.email,
            displayName: result.user.displayName,
            photoURL: result.user.photoURL,
            linkedUids: Array.from(new Set(extraLinkedUids.filter(Boolean))),
            ...(isMaster ? { role: 'admin', isAdmin: true } : {})
          })
        });
        if (res.ok) {
          const userData = await res.json();
          if (onAuthSuccess) onAuthSuccess(userData);
        } else {
          if (onAuthSuccess) {
            onAuthSuccess({
              uid: result.user.uid,
              email: result.user.email,
              displayName: result.user.displayName,
              photoURL: result.user.photoURL
            });
          }
        }
      } catch (e) {
        console.error("Error setting user profile on server:", e);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  if (isDeviceBanned) {
    return (
      <div className="fixed inset-0 z-[9999] bg-zinc-950 text-white flex flex-col items-center justify-center p-6 text-center">
        <div className="max-w-md w-full bg-zinc-900 border border-zinc-800 rounded-3xl p-8 shadow-2xl space-y-5">
          <div className="w-16 h-16 rounded-2xl bg-red-500/15 border border-red-500/30 text-red-500 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold text-white">Acesso Bloqueado Permanentemente</h1>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Seu endereço de IP e dispositivo foram bloqueados e banidos instantaneamente por tentativa de acesso com domínio de e-mail temporário/descartável não autorizado.
          </p>
          <div className="p-3 rounded-xl bg-zinc-950 border border-zinc-800 text-[11px] font-mono text-zinc-500">
            STATUS: IP_AND_DEVICE_BANNED_PERMANENTLY
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA] flex flex-col pt-20 px-4 pb-16">
      <div className="flex justify-center mb-6">
        <div className="flex flex-col items-center justify-center mb-6">
          <img 
            src="https://cdn.plus.framepro.click/uploads/m30bw01epp9ab69/1778538221316-logo%20frame%20plus.png" 
            alt="Frame+" 
            className="h-12 w-auto cursor-pointer mb-3"
            onClick={() => onToggleRecovery(false)}
            referrerPolicy="no-referrer"
          />
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-[#FFF0EB] text-[#D05634] tracking-wide uppercase">
            <span className="w-1.5 h-1.5 rounded-full bg-[#D05634]"></span>
            Login Unificado Ecossistema FramePro
          </span>
        </div>
      </div>

      <div className="w-full max-w-md mx-auto bg-white rounded-[2rem] shadow-sm border border-gray-100 p-10">
        <h2 className="text-3xl font-bold text-center text-gray-900 mb-2">
          {mode === 'login' ? 'Bem-vindo de volta' : mode === 'register' ? 'Crie sua conta' : 'Recuperar Senha'}
        </h2>
        <p className="text-gray-500 text-center mb-8 text-sm px-4">
          {mode === 'login' 
            ? 'Entre com a mesma conta e senha do seu FramePro CRM' 
            : mode === 'register' 
              ? 'Sua conta funcionará integrada no FramePro e no Frame+' 
              : 'Informe seu e-mail e enviaremos instruções para redefinir sua senha.'}
        </p>

        {error && <div className="mb-6 p-4 bg-red-50 text-red-600 rounded-xl text-sm font-medium">{error}</div>}
        {success && <div className="mb-6 p-4 bg-green-50 text-green-600 rounded-xl text-sm font-medium">{success}</div>}

        <form onSubmit={handleSubmit} className="space-y-6">
          {mode === 'register' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Nome Completo</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="João Silva"
                className="w-full px-5 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#D05634]/20 focus:border-[#D05634] bg-gray-50/50"
              />
            </div>
          )}
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">E-mail do FramePro</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="seu@email.com"
              className="w-full px-5 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#D05634]/20 focus:border-[#D05634] bg-gray-50/50"
            />
          </div>

          {mode !== 'recovery' && (
            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="block text-sm font-medium text-gray-700">Senha</label>
                {mode === 'login' && (
                  <button type="button" onClick={() => onToggleRecovery(true)} className="text-xs text-[#D05634] font-medium hover:underline">
                    Esqueceu a senha?
                  </button>
                )}
              </div>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'register' ? 'Mínimo 6 caracteres' : '••••••••••••'}
                className="w-full px-5 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#D05634]/20 focus:border-[#D05634] bg-gray-50/50"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-[#D05634] text-white py-4 rounded-2xl font-bold hover:bg-[#b84a2b] transition-all transform active:scale-[0.98] disabled:opacity-70"
          >
            {isLoading ? 'Autenticando...' : mode === 'login' ? 'Entrar com FramePro' : mode === 'register' ? 'Criar Conta Unificada' : 'Enviar Instruções'}
          </button>
        </form>

        {mode !== 'recovery' && (
          <>
            <div className="relative my-8">
              <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-gray-100"></div></div>
              <div className="relative flex justify-center text-xs uppercase"><span className="bg-white px-4 text-gray-400 font-medium">Ou continue com</span></div>
            </div>

            <div className="space-y-3">
              <button
                onClick={handleGoogleLogin}
                type="button"
                className="w-full flex items-center justify-center gap-3 py-3.5 border border-gray-200 rounded-2xl font-medium text-gray-700 hover:bg-gray-50 transition-all hover:border-gray-300"
              >
                <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" className="w-5 h-5" alt="Google" />
                Entrar com Google
              </button>

              <a
                href="https://crm.framepro.click/hub"
                className="w-full flex items-center justify-center gap-2.5 py-3.5 bg-zinc-900 text-white rounded-2xl font-medium text-sm hover:bg-zinc-800 transition-all"
              >
                <Globe className="w-4 h-4 text-[#D05634]" />
                Acessar pelo Hub FramePro
              </a>
            </div>
          </>
        )}

        <div className="mt-8 text-center">
          {mode === 'login' ? (
            <p className="text-sm text-gray-500 font-medium">
              Não tem uma conta? <button onClick={onToggleMode} className="text-[#D05634] hover:underline">Cadastre-se grátis</button>
            </p>
          ) : mode === 'register' ? (
            <p className="text-sm text-gray-500 font-medium">
              Já tem uma conta? <button onClick={onToggleMode} className="text-[#D05634] hover:underline">Faça login</button>
            </p>
          ) : (
            <button onClick={() => onToggleRecovery(false)} className="text-sm text-[#D05634] font-medium hover:underline flex items-center justify-center gap-2 mx-auto">
              <ArrowLeft className="w-4 h-4" /> Voltar para o login
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function HomeView({ setActiveTab }: { setActiveTab: (t: string) => void }) {
  const [isAnnualPlan, setIsAnnualPlan] = useState(true);

  const plansRow1 = [
    { name: "Basic", storage: "3GB de Armazenamento", annualPrice: "10,00", monthlyPrice: "12,00", list: ["3GB de armazenamento", "Galeria básica"] },
    { name: "Crop", storage: "15GB de Armazenamento", annualPrice: "37,00", monthlyPrice: "46,00", list: ["15GB de armazenamento", "Galeria avançada", "Compartilhamento"] },
    { name: "Luz", storage: "30GB de Armazenamento", annualPrice: "47,00", monthlyPrice: "59,00", list: ["30GB de armazenamento", "Galeria premium", "Compartilhamento avançado"] },
    { name: "Shoot", storage: "50GB de Armazenamento", annualPrice: "57,00", monthlyPrice: "71,00", list: ["50GB de armazenamento", "Galeria profissional", "Suporte prioritário"] },
  ];

  const plansRow2 = [
    { name: "Click", storage: "100GB de Armazenamento", annualPrice: "77,00", monthlyPrice: "96,00", list: ["100GB de armazenamento", "Galeria profissional", "Suporte 24/7", "Downloads ilimitados"], recommended: true },
    { name: "Plus", storage: "500GB de Armazenamento", annualPrice: "97,00", monthlyPrice: "121,00", list: ["500GB de armazenamento", "Galeria enterprise", "Suporte dedicado", "API access"] },
    { name: "PRO", storage: "2048GB de Armazenamento", annualPrice: "197,00", monthlyPrice: "246,00", list: ["2TB de armazenamento", "Galeria enterprise", "Suporte dedicado", "API access", "Integrações customizadas"] },
    { name: "Founder", storage: "4096GB de Armazenamento", annualPrice: "297,00", monthlyPrice: "371,00", list: ["4TB de armazenamento", "Galeria enterprise", "Suporte dedicado 24/7", "API access", "Integrações customizadas", "Consultoria"] },
  ];

  const renderPlanCard = (p: any) => {
    const price = isAnnualPlan ? p.annualPrice : p.monthlyPrice;
    return (
      <div 
        key={p.name}
        className={`bg-white rounded-3xl p-8 border transition-all flex flex-col relative ${p.recommended ? 'border-2 border-[#D05634] shadow-lg shadow-[#D05634]/5' : 'border-gray-100 shadow-sm hover:shadow-md'}`}
      >
        {p.recommended && (
          <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-[#D05634] text-white text-[9px] font-black tracking-widest px-4 py-1 rounded-full uppercase shadow-sm">
            Recomendado
          </span>
        )}
        <div className="mb-6">
          <h3 className="text-xl font-bold text-gray-900">{p.name}</h3>
          <p className="text-xs text-gray-400 font-medium italic mt-0.5">{p.storage}</p>
        </div>
        
        <div className="mb-6">
          <div className="flex items-baseline gap-1">
            <span className="text-sm font-bold text-gray-400">R$</span>
            <span className="text-3xl font-black text-gray-900 tracking-tight">{price}</span>
            <span className="text-xs font-semibold text-gray-400">/mês</span>
          </div>
          <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider mt-1">
            {isAnnualPlan ? 'faturado anualmente' : 'faturado mensalmente'}
          </p>
        </div>
        
        <ul className="space-y-3 mb-8 flex-1">
          {p.list.map((feat: string, idx: number) => (
            <li key={idx} className="flex items-start gap-2.5">
              <div className="w-4 h-4 rounded-full bg-[#FFF0EB] flex items-center justify-center shrink-0 mt-0.5">
                <Check className="w-3 h-3 text-[#D05634]" />
              </div>
              <span className="text-gray-600 text-xs font-medium leading-tight">{feat}</span>
            </li>
          ))}
        </ul>
        
        <button 
          onClick={() => setActiveTab('cadastro')}
          className={`w-full py-3 rounded-full font-bold transition-all text-xs uppercase tracking-widest ${p.recommended ? 'bg-[#D05634] text-white hover:bg-[#b84a2b] shadow-md shadow-[#D05634]/10' : 'border border-gray-200 text-gray-700 hover:bg-gray-50'}`}
        >
          Escolher Plano
        </button>
      </div>
    );
  };

  return (
    <div className="bg-[#FAFAFA] dark:bg-[#121212] min-h-screen">
      {/* 1. Hero Section */}
      <div className="max-w-7xl mx-auto px-8 py-20 flex flex-col lg:flex-row items-center justify-between gap-12">
        <div className="flex-1 max-w-xl">
          <div className="inline-flex items-center gap-2 bg-[#FFF0EB] dark:bg-[#D05634]/20 text-[#D05634] dark:text-[#ff8361] px-4 py-1.5 rounded-full text-sm font-medium mb-6">
            <div className="w-2 h-2 rounded-full bg-[#D05634]"></div>
            A plataforma definitiva para fotógrafos
          </div>
          
          <h1 className="text-[3.5rem] font-bold text-gray-900 leading-[1.1] mb-6 tracking-tight">
            Entregue<br />
            galerias incríveis<br />
            em segundos.
          </h1>
          
          <p className="text-gray-500 text-lg mb-10 leading-relaxed">
            A escolha dos profissionais para entrega de imagens. Faça upload de fotos em alta resolução, personalize sua marca e compartilhe links privados lindos com seus clientes de forma rápida e segura.
          </p>
          
          <div className="flex gap-4">
            <button 
              onClick={() => setActiveTab('cadastro')}
              className="bg-[#D05634] text-white px-8 py-3.5 rounded-full font-medium hover:bg-[#b84a2b] transition-colors flex items-center gap-2 shadow-lg shadow-[#D05634]/20"
            >
              Começar Agora
              <ArrowRight className="w-5 h-5" />
            </button>
            <button 
              onClick={() => setActiveTab('login')}
              className="border-2 border-gray-200 text-gray-700 px-8 py-3.5 rounded-full font-medium hover:bg-gray-50 transition-colors"
            >
              Acessar Conta
            </button>
          </div>
        </div>

        <div className="flex-1 relative w-full lg:max-w-xl">
          <div className="bg-[#111111] rounded-[2rem] shadow-2xl p-6 aspect-[4/3] flex flex-col relative overflow-hidden border-8 border-gray-900">
            {/* Mock app UI Header */}
            <div className="flex items-center justify-between text-gray-400 mb-6 text-sm">
              <div className="flex items-center gap-4">
                <span>3:50</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-4 h-4 bg-gray-500 rounded-sm"></span>
                <span>LTE</span>
              </div>
            </div>
            
            <div className="text-white text-sm text-center mb-6">Number selected: 0</div>
            
            <div className="flex items-center gap-2 text-white mb-4">
              <span className="text-xs">▾</span>
              <span className="text-sm font-medium">Mar. 3, 2020 (18)</span>
            </div>

            {/* Mock Grid */}
            <div className="grid grid-cols-4 gap-2 flex-1">
              {[...Array(12)].map((_, i) => (
                <div key={i} className="bg-[#222222] rounded overflow-hidden relative group">
                  <div className="absolute top-1 left-1 w-4 h-4 border border-white/50 rounded-full z-10"></div>
                  <div className="absolute bottom-1 right-1 bg-black/50 p-1 rounded-full z-10 opacity-0 group-hover:opacity-100">
                    <span className="text-white text-[10px]">Q</span>
                  </div>
                  {/* Randomly fill some mock images */}
                  <div className="w-full h-full bg-cover bg-center opacity-80" 
                    style={{
                      backgroundImage: i % 3 === 0 ? 'url(https://images.unsplash.com/photo-1469474968028-56623f02e42e?auto=format&fit=crop&w=200&q=80)' : 
                                     i % 5 === 0 ? 'url(https://images.unsplash.com/photo-1447752875215-b2761acb3c5d?auto=format&fit=crop&w=200&q=80)' : 'none',
                      backgroundColor: i % 3 !== 0 && i % 5 !== 0 ? '#333' : 'transparent'
                    }}>
                  </div>
                </div>
              ))}
            </div>

            {/* Mock Bottom Tab Bar */}
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-8 text-xs text-white/70 bg-black/80 px-8 py-3 rounded-2xl backdrop-blur-sm">
              <div className="flex flex-col items-center gap-1"><Grid className="w-5 h-5 text-white" /><span className="text-white">View</span></div>
              <div className="flex flex-col items-center gap-1 opacity-50"><ArrowRight className="w-5 h-5" /><span>Jump</span></div>
              <div className="flex flex-col items-center gap-1 opacity-50"><FolderPlus className="w-5 h-5" /><span>Import</span></div>
              <div className="flex flex-col items-center gap-1 opacity-50"><Settings className="w-5 h-5" /><span>Apps</span></div>
              <div className="flex flex-col items-center gap-1 opacity-50"><span className="w-5 h-5 block text-center leading-none">🗑</span><span>Delete</span></div>
            </div>
          </div>
          
          {/* Soft blob shadow behind the device */}
          <div className="absolute top-10 right-10 w-full h-full bg-[#FFF0EB] dark:bg-[#D05634]/15 rounded-full blur-[100px] -z-10 opacity-70"></div>
        </div>
      </div>

      {/* 2. First Fold: Tudo o que você precisa */}
      <div className="max-w-7xl mx-auto px-8 py-24 border-t border-gray-100 dark:border-zinc-800">
        <div className="max-w-4xl mx-auto text-center mb-20">
          <h2 className="text-3xl md:text-5xl font-extrabold text-[#111827] dark:text-white tracking-tight leading-tight">
            Tudo o que você precisa para<br />gerenciar seu negócio de fotografia
          </h2>
          <p className="text-gray-500 text-sm md:text-base max-w-2xl mx-auto mt-4 leading-relaxed">
            Pare de lutar com armazenamento em nuvem genérico. Criado especificamente para as necessidades de fotógrafos profissionais.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-5 space-y-6">
            <div className="w-12 h-12 bg-[#FFF0EB] rounded-2xl flex items-center justify-center text-[#D05634] shadow-sm border border-[#FFF0EB]">
              <ImageIcon className="w-6 h-6" />
            </div>
            
            <h3 className="text-2xl md:text-3xl font-bold text-gray-900 tracking-tight">
              Galerias lindas e personalizáveis
            </h3>
            
            <p className="text-gray-500 leading-relaxed text-sm md:text-base">
              Apresente seu trabalho exatamente como você imaginou. Escolha entre layouts de alvenaria, grade ou apresentação de slides. Personalize cores e tipografia para combinar com a identidade única da sua marca.
            </p>

            <ul className="space-y-4 pt-4 border-t border-gray-100">
              <li className="flex items-center gap-3">
                <div className="w-5 h-5 rounded-full bg-[#FFF0EB] flex items-center justify-center shrink-0">
                  <Check className="w-3.5 h-3.5 text-[#D05634]" />
                </div>
                <span className="text-gray-700 text-sm font-medium">Marca e cores personalizadas</span>
              </li>
              <li className="flex items-center gap-3">
                <div className="w-5 h-5 rounded-full bg-[#FFF0EB] flex items-center justify-center shrink-0">
                  <Check className="w-3.5 h-3.5 text-[#D05634]" />
                </div>
                <span className="text-gray-700 text-sm font-medium">Múltiplas opções de layout</span>
              </li>
              <li className="flex items-center gap-3">
                <div className="w-5 h-5 rounded-full bg-[#FFF0EB] flex items-center justify-center shrink-0">
                  <Check className="w-3.5 h-3.5 text-[#D05634]" />
                </div>
                <span className="text-gray-700 text-sm font-medium">Visualização otimizada para celular</span>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-7">
            <div className="bg-white border border-gray-100 p-8 rounded-[2.5rem] shadow-sm space-y-4">
              <div className="flex gap-4 items-end">
                <div className="w-[60%]">
                  <img 
                    src="https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=600&q=80" 
                    className="rounded-3xl w-full h-48 object-cover shadow-sm hover:scale-[1.01] transition-transform"
                    alt="Casamento sparklers"
                  />
                </div>
                <div className="w-[40%]">
                  <img 
                    src="https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=600&q=80" 
                    className="rounded-3xl w-full h-64 object-cover shadow-sm hover:scale-[1.01] transition-transform"
                    alt="Casamento pôr do sol"
                  />
                </div>
              </div>
              <div>
                <img 
                  src="https://images.unsplash.com/photo-1519225495810-7517c31d2d32?auto=format&fit=crop&w=1200&q=80" 
                  className="rounded-3xl w-full h-40 object-cover shadow-sm hover:scale-[1.005] transition-transform"
                  alt="Comemoração casamento"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Second Fold: Rastreamento de armazenamento transparente */}
      <div className="max-w-7xl mx-auto px-8 py-24 border-t border-gray-100">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-5 order-2 lg:order-1">
            <div className="bg-white border border-gray-100 p-10 rounded-[2.5rem] shadow-sm flex flex-col justify-center max-w-sm w-full mx-auto">
              <div className="flex justify-between items-center text-sm font-bold text-gray-800">
                <span className="font-sans font-semibold text-gray-800">Armazenamento</span>
                <span className="text-gray-500 font-medium">750 GB de 1 TB</span>
              </div>
              <div className="w-full bg-gray-100 h-2.5 rounded-full mt-4 overflow-hidden">
                <div className="bg-[#10B981] h-full rounded-full" style={{ width: '75%' }}></div>
              </div>
              <p className="text-[11px] text-gray-400 font-medium text-center mt-4">
                Acompanhe seu uso em tempo real e nunca fique sem espaço.
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-6 order-1 lg:order-2 lg:pl-8">
            <div className="w-12 h-12 bg-[#FFF0EB] rounded-2xl flex items-center justify-center text-[#D05634] shadow-sm border border-[#FFF0EB]">
              <Database className="w-6 h-6" />
            </div>
            
            <h3 className="text-2xl md:text-3xl font-bold text-gray-900 tracking-tight">
              Rastreamento de armazenamento transparente
            </h3>
            
            <p className="text-gray-500 leading-relaxed text-sm md:text-base">
              Nunca adivinhe quanto espaço você ainda tem. Nosso painel intuitivo fornece insights em tempo real sobre o uso do seu armazenamento em todas as galerias de clientes.
            </p>

            <ul className="space-y-4 pt-4 border-t border-gray-100">
              <li className="flex items-center gap-3">
                <div className="w-5 h-5 rounded-full bg-[#FFF0EB] flex items-center justify-center shrink-0">
                  <Check className="w-3.5 h-3.5 text-[#D05634]" />
                </div>
                <span className="text-gray-700 text-sm font-medium">Arquivos originais em alta resolução</span>
              </li>
              <li className="flex items-center gap-3">
                <div className="w-5 h-5 rounded-full bg-[#FFF0EB] flex items-center justify-center shrink-0">
                  <Check className="w-3.5 h-3.5 text-[#D05634]" />
                </div>
                <span className="text-gray-700 text-sm font-medium">Geração automática de tamanho web</span>
              </li>
              <li className="flex items-center gap-3">
                <div className="w-5 h-5 rounded-full bg-[#FFF0EB] flex items-center justify-center shrink-0">
                  <Check className="w-3.5 h-3.5 text-[#D05634]" />
                </div>
                <span className="text-gray-700 text-sm font-medium">Métricas de uso claras</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* 4. Third Fold: Planos de Armazenamento */}
      <div className="max-w-7xl mx-auto px-8 py-24 border-t border-gray-100 dark:border-zinc-800">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-5xl font-extrabold text-[#111827] dark:text-white tracking-tight leading-none mb-4">
            Planos de Armazenamento
          </h2>
          <p className="text-gray-500 text-sm md:text-base max-w-2xl mx-auto">
            Comece de graça, atualize quando precisar de mais espaço.
          </p>
          
          {/* Toggle billing */}
          <div className="flex justify-center items-center gap-4 mt-10">
            <span className={`text-sm font-semibold transition-colors ${!isAnnualPlan ? 'text-gray-900' : 'text-gray-400'}`}>
              Mensal
            </span>
            <button 
              onClick={() => setIsAnnualPlan(!isAnnualPlan)}
              className="w-14 h-8 bg-[#D05634] rounded-full p-1 cursor-pointer transition-colors flex items-center relative"
            >
              <div className={`w-6 h-6 bg-white rounded-full shadow-md transform transition-all duration-300 ${isAnnualPlan ? 'translate-x-6' : 'translate-x-0'}`}></div>
            </button>
            <div className="flex items-center gap-2">
              <span className={`text-sm font-semibold transition-colors ${isAnnualPlan ? 'text-gray-900 font-bold' : 'text-gray-400'}`}>
                Anual
              </span>
              <span className="bg-[#FFF0EB] text-[#D05634] text-[9px] font-black tracking-widest px-2.5 py-1 rounded-full uppercase">
                Economize 20%
              </span>
            </div>
          </div>
        </div>

        {/* Row 1 Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {plansRow1.map(p => renderPlanCard(p))}
        </div>

        {/* Row 2 Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {plansRow2.map(p => renderPlanCard(p))}
        </div>

        {/* Bottom link */}
        <div className="text-center mt-12">
          <button 
            onClick={() => setActiveTab('planos')}
            className="inline-flex items-center gap-2 text-[#D05634] font-bold text-sm tracking-tight hover:underline transition-all group"
          >
            Ver todos os planos 
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>
      </div>

      {/* 5. Footer */}
      <footer className="border-t border-gray-100 bg-white py-12">
        <div className="max-w-7xl mx-auto px-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2.5">
            <img 
              src="https://cdn.plus.framepro.click/uploads/m30bw01epp9ab69/1778538221316-logo%20frame%20plus.png" 
              alt="Frame+" 
              className="h-8 w-auto"
              referrerPolicy="no-referrer"
            />
            <span className="text-xs text-gray-400 font-semibold">
              © 2026 Todos os direitos reservados.
            </span>
          </div>
          
          <div className="flex items-center gap-6 text-xs text-gray-400 font-bold uppercase tracking-wider">
            <button onClick={() => setActiveTab('inicio')} className="hover:text-gray-900 transition-colors">
              Início
            </button>
            <button onClick={() => setActiveTab('planos')} className="hover:text-gray-900 transition-colors">
              Planos
            </button>
            <button onClick={() => setActiveTab('inicio')} className="hover:text-gray-900 transition-colors">
              Termos
            </button>
            <button onClick={() => setActiveTab('inicio')} className="hover:text-gray-900 transition-colors">
              Privacidade
            </button>
          </div>
          
          <div className="flex items-center gap-4 text-gray-400">
            <a href="#" className="hover:text-gray-600 transition-colors"><Twitter className="w-4 h-4" /></a>
            <a href="#" className="hover:text-gray-600 transition-colors"><Instagram className="w-4 h-4" /></a>
            <a href="#" className="hover:text-gray-600 transition-colors"><Github className="w-4 h-4" /></a>
          </div>
        </div>
      </footer>
    </div>
  );
}

interface Plan {
  id: string;
  name: string;
  storageGB: number;
  priceMonthly: string;
  priceAnnual: string;
  stripePriceIdMonthly: string;
  stripePriceIdAnnual: string;
  features: string[];
  ctaText: string;
  displayOrder: number;
  isRecommended: boolean;
  category: 'top' | 'bottom';
}

const pricingPlansTop = [
  { price: "10,00", storage: "3GB de armazenamento", features: ["Galeria básica"] },
  { price: "37,00", storage: "15GB de armazenamento", features: ["Galeria avançada", "Compartilhamento"] },
  { price: "47,00", storage: "30GB de armazenamento", features: ["Galeria premium", "Compartilhamento avançado"] },
  { price: "57,00", storage: "50GB de armazenamento", features: ["Galeria profissional", "Suporte prioritário"] },
];

const pricingPlansBottom = [
  { 
    name: "Click", storageText: "100GB de Armazenamento", price: "77,00", 
    features: ["100GB de armazenamento", "Galeria profissional", "Suporte 24/7", "Downloads ilimitados"],
    recommended: true
  },
  { 
    name: "Plus", storageText: "500GB de Armazenamento", price: "97,00", 
    features: ["500GB de armazenamento", "Galeria enterprise", "Suporte dedicado", "API access"],
  },
  { 
    name: "PRO", storageText: "2048GB de Armazenamento", price: "197,00", 
    features: ["2TB de armazenamento", "Galeria enterprise", "Suporte dedicado", "API access", "Integrações customizadas"],
  },
  { 
    name: "Founder", storageText: "4096GB de Armazenamento", price: "297,00", 
    features: ["4TB de armazenamento", "Galeria enterprise", "Suporte dedicado 24/7", "API access", "Integrações customizadas", "Consultoria"],
  },
];

function PlanSettingsModal({ 
  plan, 
  onClose, 
  onSave, 
  onDelete 
}: { 
  plan: Partial<Plan>, 
  onClose: () => void, 
  onSave: (data: any) => Promise<void>, 
  onDelete?: (id: string) => Promise<void> 
}) {
  const [formData, setFormData] = useState<Partial<Plan>>({
    name: '',
    storageGB: 0,
    priceMonthly: '',
    priceAnnual: '',
    stripePriceIdMonthly: '',
    stripePriceIdAnnual: '',
    features: [''],
    ctaText: 'Escolher Plano',
    displayOrder: 0,
    isRecommended: false,
    category: 'bottom',
    ...plan
  });

  const handleFeatureChange = (index: number, value: string) => {
    const newFeatures = [...(formData.features || [])];
    newFeatures[index] = value;
    setFormData({ ...formData, features: newFeatures });
  };

  const addFeature = () => {
    setFormData({ ...formData, features: [...(formData.features || []), ''] });
  };

  const removeFeature = (index: number) => {
    const newFeatures = (formData.features || []).filter((_, i) => i !== index);
    setFormData({ ...formData, features: newFeatures });
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[1000] flex items-center justify-center p-4">
      <div className="bg-white rounded-[2.5rem] w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col shadow-2xl transition-all scale-100">
        <div className="p-8 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
          <h2 className="text-2xl font-bold text-gray-900">
            Configurar Plano de Armazenamento: <span className="text-[#D05634]">{formData.name || 'Novo'}</span>
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-200 rounded-full transition-colors">
            <X className="w-6 h-6 text-gray-500" />
          </button>
        </div>

        <div className="p-8 overflow-y-auto flex-1 space-y-6">
          <div className="grid grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2 uppercase tracking-wide">Nome do Plano</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-5 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#D05634]/20 focus:border-[#D05634] bg-gray-50/50 transition-all font-medium"
                placeholder="Ex: Click"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2 uppercase tracking-wide">Armazenamento (GB)</label>
              <input
                type="number"
                value={formData.storageGB}
                onChange={(e) => setFormData({ ...formData, storageGB: Number(e.target.value) })}
                className="w-full px-5 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#D05634]/20 focus:border-[#D05634] bg-gray-50/50 transition-all font-medium"
                placeholder="Ex: 100"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2 uppercase tracking-wide">Preço Mensal (Ex: R$50,00)</label>
              <input
                type="text"
                value={formData.priceMonthly}
                onChange={(e) => setFormData({ ...formData, priceMonthly: e.target.value })}
                className="w-full px-5 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#D05634]/20 focus:border-[#D05634] bg-gray-50/50 transition-all font-medium"
                placeholder="Ex: 92,40"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2 uppercase tracking-wide">Preço Anual (Ex: R$500,00)</label>
              <input
                type="text"
                value={formData.priceAnnual}
                onChange={(e) => setFormData({ ...formData, priceAnnual: e.target.value })}
                className="w-full px-5 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#D05634]/20 focus:border-[#D05634] bg-gray-50/50 transition-all font-medium"
                placeholder="Ex: 77,00"
              />
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2 uppercase tracking-wide">Stripe Price ID (Mensal)</label>
              <input
                type="text"
                value={formData.stripePriceIdMonthly}
                onChange={(e) => setFormData({ ...formData, stripePriceIdMonthly: e.target.value })}
                className="w-full px-5 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#D05634]/20 focus:border-[#D05634] bg-gray-50/50 transition-all font-medium"
                placeholder="price_..."
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2 uppercase tracking-wide">Stripe Price ID (Anual)</label>
              <input
                type="text"
                value={formData.stripePriceIdAnnual}
                onChange={(e) => setFormData({ ...formData, stripePriceIdAnnual: e.target.value })}
                className="w-full px-5 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#D05634]/20 focus:border-[#D05634] bg-gray-50/50 transition-all font-medium"
                placeholder="price_..."
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-4 uppercase tracking-wide">Features</label>
            <div className="space-y-3">
              {(formData.features || []).map((feature, idx) => (
                <div key={idx} className="flex gap-2">
                  <input
                    type="text"
                    value={feature}
                    onChange={(e) => handleFeatureChange(idx, e.target.value)}
                    className="flex-1 px-5 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#D05634]/20 focus:border-[#D05634] bg-gray-50/50 transition-all font-medium"
                    placeholder="Ex: 100GB de armazenamento"
                  />
                  <button 
                    onClick={() => removeFeature(idx)}
                    className="p-3 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"
                  >
                    <Trash className="w-5 h-5" />
                  </button>
                </div>
              ))}
              <button 
                onClick={addFeature}
                className="flex items-center gap-2 text-[#D05634] font-bold text-sm bg-[#FFF0EB] px-6 py-3 rounded-xl hover:bg-[#ffe0d6] transition-all"
              >
                <Plus className="w-4 h-4" /> Adicionar Feature
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2 uppercase tracking-wide">Texto do Botão (CTA)</label>
              <input
                type="text"
                value={formData.ctaText}
                onChange={(e) => setFormData({ ...formData, ctaText: e.target.value })}
                className="w-full px-5 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#D05634]/20 focus:border-[#D05634] bg-gray-50/50 transition-all font-medium"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2 uppercase tracking-wide">Ordem de Exibição</label>
              <input
                type="number"
                value={formData.displayOrder}
                onChange={(e) => setFormData({ ...formData, displayOrder: Number(e.target.value) })}
                className="w-full px-5 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#D05634]/20 focus:border-[#D05634] bg-gray-50/50 transition-all font-medium"
              />
            </div>
          </div>

          <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-2xl border border-gray-100">
            <label className="relative inline-flex items-center cursor-pointer">
              <input 
                type="checkbox" 
                checked={formData.isRecommended}
                onChange={(e) => setFormData({ ...formData, isRecommended: e.target.checked })}
                className="sr-only peer" 
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-[#D05634]/20 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:after:w-5 after:transition-all peer-checked:bg-[#D05634]"></div>
            </label>
            <span className="text-sm font-bold text-gray-700">Destacar este plano (Recomendado)</span>
          </div>
        </div>

        <div className="p-8 bg-gray-50/80 border-t border-gray-100 flex justify-between items-center gap-4">
          {onDelete && formData.id && (
            <button 
              onClick={() => onDelete(formData.id!)}
              className="bg-red-500 text-white px-8 py-3.5 rounded-2xl font-bold hover:bg-red-600 transition-all flex items-center gap-2 shadow-lg shadow-red-500/20"
            >
              <Trash className="w-5 h-5" /> Deletar
            </button>
          )}
          <div className="flex gap-4 ml-auto">
            <button 
              onClick={onClose}
              className="bg-white border border-gray-200 text-gray-700 px-8 py-3.5 rounded-2xl font-bold hover:bg-gray-50 transition-all"
            >
              Cancelar
            </button>
            <button 
              onClick={() => onSave(formData)}
              className="bg-[#D05634] text-white px-10 py-3.5 rounded-2xl font-bold hover:bg-[#b84a2b] transition-all shadow-lg shadow-[#D05634]/20"
            >
              Salvar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function PricingCard({ plan, isTopRow = false, onEdit, isAdmin, onDelete, isAnnualPlan }: { 
  plan: any, 
  isTopRow?: boolean, 
  onEdit?: () => void, 
  isAdmin?: boolean, 
  onDelete?: () => void, 
  key?: any,
  isAnnualPlan: boolean
}) {
  const currentPrice = isAnnualPlan ? (plan.price || plan.priceYearly || '') : (plan.priceMonthly || '');
  return (
    <div className={`relative bg-white rounded-[1.5rem] p-8 flex flex-col items-start h-full ${
      plan.recommended || plan.isRecommended
        ? 'border-2 border-[#D05634] shadow-lg shadow-[#D05634]/10' 
        : 'border border-gray-200'
    }`}>
      {isAdmin && (
        <div className="absolute top-4 right-4 flex gap-2 z-20">
          {onEdit && (
            <button 
              onClick={onEdit}
              className="text-gray-400 hover:text-[#D05634] hover:bg-[#FFF0EB] p-2 rounded-full transition-all hover:scale-110 active:scale-95"
              title="Editar Plano"
            >
              <Settings className="w-5 h-5"/>
            </button>
          )}
          {onDelete && plan.id && (
            <button 
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
              className="text-gray-300 hover:text-red-500 hover:bg-red-50 p-2 rounded-full transition-all hover:scale-110 active:scale-95"
              title="Excluir Plano"
            >
              <Trash className="w-5 h-5" />
            </button>
          )}
        </div>
      )}
      {(plan.recommended || plan.isRecommended) && (
        <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-[#D05634] text-white text-[11px] font-bold px-3 py-1.5 rounded-full flex items-center gap-1.5 whitespace-nowrap z-10">
          <Sparkles className="w-3 h-3" /> RECOMENDADO
        </div>
      )}
      
      <div className="flex justify-between items-start w-full mb-6 relative">
        <div>
          <h3 className="text-xl font-bold text-gray-900">{plan.name || (plan.storage)}</h3>
          <p className="text-sm text-gray-500 mt-1">{plan.storageText || (isTopRow ? plan.storage : '')}</p>
        </div>
      </div>

      <div className="mb-2">
        <span className="text-[2.5rem] font-bold tracking-tight text-gray-900">R${currentPrice}</span>
        <span className="text-gray-500 font-medium">/mês</span>
      </div>
      <p className="text-sm text-gray-500 mb-8 font-medium">{isAnnualPlan ? 'faturado anualmente' : 'faturado mensalmente'}</p>

      <ul className="space-y-4 mb-8 flex-1">
        {plan.features.map((feature: string, idx: number) => (
          feature.trim() && (
            <li key={idx} className="flex items-start gap-3">
              <Check className="w-5 h-5 text-[#D05634] shrink-0 mt-0.5" />
              <span className="text-gray-700 text-sm">{feature}</span>
            </li>
          )
        ))}
      </ul>

      <button className={`w-full py-4 rounded-full font-bold transition-all transform active:scale-[0.98] ${
        plan.recommended || plan.isRecommended
          ? 'bg-[#D05634] text-white hover:bg-[#b84a2b] shadow-md' 
          : 'border border-gray-200 text-gray-700 hover:bg-gray-50'
      }`}>
        {plan.ctaText || 'Escolher Plano'}
      </button>
    </div>
  );
}

function AccessLockedView({
  userProfile,
  setActiveTab,
  onSyncFramePro,
  isSyncingFramePro,
  syncFeedback,
}: {
  userProfile: any;
  setActiveTab: (t: string) => void;
  onSyncFramePro: () => void;
  isSyncingFramePro: boolean;
  syncFeedback: string | null;
}) {
  const expDate = getEffectiveAccessExpiration(userProfile);

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12 sm:py-20">
      <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-3xl p-6 sm:p-10 shadow-xl text-center space-y-6">
        <div className="w-16 h-16 rounded-2xl bg-[#FFF0EB] dark:bg-[#D05634]/15 text-[#D05634] flex items-center justify-center mx-auto">
          <Lock className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-zinc-100">
            Plano de Uso Necessário
          </h2>
          <p className="text-sm text-gray-600 dark:text-zinc-400 leading-relaxed max-w-lg mx-auto">
            Para utilizar o Frame+ (galerias, Google Drive, site e Link na Bio), você precisa ter dias ativos no <strong className="text-gray-900 dark:text-zinc-200">FramePro</strong> ou contratar o acesso diretamente no <strong className="text-gray-900 dark:text-zinc-200">Frame+</strong>.
          </p>
          {expDate && (
            <p className="text-xs text-red-600 dark:text-red-400 font-semibold pt-1">
              Última validade registrada: {expDate.toLocaleDateString('pt-BR')} (0 dias restantes)
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
          <div className="rounded-2xl border border-emerald-200/80 dark:border-emerald-800/50 bg-emerald-50/50 dark:bg-emerald-950/20 p-4">
            <div className="text-xs font-bold text-emerald-800 dark:text-emerald-300 uppercase tracking-wider mb-1">
              Acesso via FramePro
            </div>
            <p className="text-xs text-gray-600 dark:text-zinc-400 leading-relaxed">
              Ao ativar o FramePro, seu acesso aqui é liberado automaticamente pelo <strong className="text-gray-800 dark:text-zinc-200">mesmo tempo</strong>, com <strong className="text-gray-800 dark:text-zinc-200">3 GB inclusos</strong> e <strong className="text-gray-800 dark:text-zinc-200">Google Drive</strong> liberado.
            </p>
          </div>
          <div className="rounded-2xl border border-gray-200 dark:border-zinc-800 bg-gray-50/70 dark:bg-zinc-950/50 p-4">
            <div className="text-xs font-bold text-gray-800 dark:text-zinc-200 uppercase tracking-wider mb-1">
              Armazenamento Extra
            </div>
            <p className="text-xs text-gray-600 dark:text-zinc-400 leading-relaxed">
              Os planos de armazenamento (15 GB até 4 TB) são contratados à parte e somados ao seu plano de uso sem alterar seus dias do FramePro.
            </p>
          </div>
        </div>

        {syncFeedback && (
          <div className="rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 px-4 py-2.5 text-xs font-semibold text-amber-800 dark:text-amber-300">
            {syncFeedback}
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-2">
          <button
            type="button"
            disabled={isSyncingFramePro}
            onClick={onSyncFramePro}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300 text-sm font-bold transition-colors disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${isSyncingFramePro ? 'animate-spin' : ''}`} />
            {isSyncingFramePro ? 'Sincronizando...' : 'Sincronizar com FramePro'}
          </button>
          <a
            href="https://crm.framepro.click/hub"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#D05634] hover:bg-[#b84a2b] text-white text-sm font-bold transition-colors shadow-sm"
          >
            Ativar no FramePro
            <ExternalLink className="w-4 h-4" />
          </a>
          <button
            type="button"
            onClick={() => setActiveTab('planos')}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-gray-50 dark:hover:bg-zinc-700 text-gray-800 dark:text-zinc-100 text-sm font-bold transition-colors cursor-pointer"
          >
            Ver Planos
          </button>
        </div>
      </div>
    </div>
  );
}

function PricingView({ plans, isAdmin, onEditPlan, onAddPlan, onDeletePlan, userProfile, storageInfo, onSyncFramePro, isSyncingFramePro, syncFeedback }: { 
  plans: Plan[], 
  isAdmin: boolean, 
  onEditPlan: (p: Plan) => void,
  onAddPlan: (category: 'top' | 'bottom') => void,
  onDeletePlan: (id: string) => void,
  userProfile?: any,
  storageInfo?: StorageInfo,
  onSyncFramePro?: () => void,
  isSyncingFramePro?: boolean,
  syncFeedback?: string | null
}) {
  const [isAnnualPlan, setIsAnnualPlan] = useState(true);
  const topPlans = plans.filter(p => p.category === 'top').sort((a, b) => a.displayOrder - b.displayOrder);
  const bottomPlans = plans.filter(p => p.category === 'bottom').sort((a, b) => a.displayOrder - b.displayOrder);

  // Fallback if no plans in DB yet
  const displayTop = topPlans.length > 0 ? topPlans : pricingPlansTop.map((p, i) => ({ ...p, category: 'top', displayOrder: i }));
  const displayBottom = bottomPlans.length > 0 ? bottomPlans : pricingPlansBottom.map((p, i) => ({ ...p, category: 'bottom', displayOrder: i }));

  const usageDaysLeft = userProfile ? getUserDaysRemaining(userProfile) : 0;
  const usageExpDate = userProfile ? getEffectiveAccessExpiration(userProfile) : null;
  const usageActive = isAdmin || (userProfile ? hasActiveAppAccess(userProfile) : false);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8 py-8 sm:py-14 space-y-8 sm:space-y-10">
      {/* Separação clara: Plano de Uso (Acesso) vs Plano de Armazenamento (Contratado à parte) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#D05634]">
                1. Plano de Uso (Acesso ao App)
              </span>
              {userProfile && (
                <span className={`text-xs font-bold px-2.5 py-0.5 rounded-md ${
                  usageActive
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                    : 'bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300'
                }`}>
                  {isAdmin
                    ? 'Admin (Vitalício)'
                    : usageActive
                      ? `${usageDaysLeft} ${usageDaysLeft === 1 ? 'dia restante' : 'dias restantes'}`
                      : 'Sem acesso ativo'}
                </span>
              )}
            </div>
            <p className="text-sm text-gray-600 dark:text-zinc-400 leading-relaxed">
              Os dias de uso são <strong className="text-gray-900 dark:text-zinc-100">sincronizados exatamente com o seu FramePro</strong>. Quem tem acesso ao FramePro recebe automaticamente o app completo + <strong className="text-gray-900 dark:text-zinc-100">Google Drive</strong> + <strong className="text-gray-900 dark:text-zinc-100">3 GB inclusos</strong> pelo mesmo período.
            </p>
            {userProfile && !isAdmin && usageExpDate && usageActive && (
              <p className="text-xs text-gray-500 dark:text-zinc-400 mt-2">
                Origem: <strong className="text-gray-800 dark:text-zinc-200">{getAccessSourceLabel(userProfile)}</strong> · Válido até <strong className="text-gray-800 dark:text-zinc-200">{usageExpDate.toLocaleDateString('pt-BR')}</strong>
              </p>
            )}
            {syncFeedback && (
              <p className="text-xs font-semibold text-[#D05634] mt-2">{syncFeedback}</p>
            )}
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {userProfile && onSyncFramePro && (
              <button
                type="button"
                disabled={isSyncingFramePro}
                onClick={onSyncFramePro}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300 text-xs font-bold transition-colors disabled:opacity-60 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncingFramePro ? 'animate-spin' : ''}`} />
                {isSyncingFramePro ? 'Sincronizando...' : 'Sincronizar com FramePro'}
              </button>
            )}
            <a
              href="https://crm.framepro.click/hub"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-gray-200 dark:border-zinc-700 text-gray-700 dark:text-zinc-200 hover:bg-gray-50 dark:hover:bg-zinc-800 text-xs font-bold transition-colors"
            >
              Abrir Hub FramePro
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        <div className="rounded-2xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-zinc-300">
                2. Plano de Armazenamento (Contratado à Parte)
              </span>
              {storageInfo && (
                <span className="text-xs font-bold text-[#D05634]">
                  Atual: {storageInfo.formattedLimit}
                </span>
              )}
            </div>
            <p className="text-sm text-gray-600 dark:text-zinc-400 leading-relaxed">
              O armazenamento em nuvem do Frame+ é independente dos dias de uso. Você começa com <strong className="text-gray-900 dark:text-zinc-100">3 GB (Basic)</strong> inclusos no FramePro e pode aumentar contratando qualquer plano abaixo — somando ao seu plano sem afetar seu acesso do FramePro.
            </p>
            {storageInfo && (
              <p className="text-xs text-gray-500 dark:text-zinc-400 mt-2">
                Cota atual: <strong className="text-gray-800 dark:text-zinc-200">{storageInfo.storagePlanName}</strong> ({storageInfo.formattedUsed} de {storageInfo.formattedLimit} usados) · Google Drive não consome esta cota.
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
        <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-zinc-100 tracking-tight flex items-center gap-2">
          Planos de Armazenamento
          {isAdmin && <span className="text-[10px] bg-[#FFF0EB] text-[#D05634] px-2 py-0.5 rounded uppercase">Admin</span>}
        </h2>
        {isAdmin && (
          <div className="flex flex-wrap gap-2 sm:gap-3 w-full sm:w-auto">
            <button 
              onClick={() => onAddPlan('top')}
              className="bg-white border border-gray-200 text-gray-700 px-3.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold hover:bg-gray-50 transition-all flex items-center gap-2"
            >
              <Plus className="w-4 h-4" /> Add Plano Topo
            </button>
            <button 
              onClick={() => onAddPlan('bottom')}
              className="bg-[#D05634] text-white px-3.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold hover:bg-[#b84a2b] transition-all flex items-center gap-2 shadow-sm"
            >
              <Plus className="w-4 h-4" /> Add Plano Principal
            </button>
          </div>
        )}
      </div>

      <div className="flex justify-center items-center gap-4 mb-8">
        <span className={`text-sm font-semibold transition-colors ${!isAnnualPlan ? 'text-gray-900' : 'text-gray-400'}`}>
          Mensal
        </span>
        <button 
          onClick={() => setIsAnnualPlan(!isAnnualPlan)}
          className="w-14 h-8 bg-[#D05634] rounded-full p-1 cursor-pointer transition-colors flex items-center relative"
        >
          <div className={`w-6 h-6 bg-white rounded-full shadow-md transform transition-all duration-300 ${isAnnualPlan ? 'translate-x-6' : 'translate-x-0'}`}></div>
        </button>
        <div className="flex items-center gap-2">
          <span className={`text-sm font-semibold transition-colors ${isAnnualPlan ? 'text-gray-900 font-bold' : 'text-gray-400'}`}>
            Anual
          </span>
          <span className="bg-[#FFF0EB] text-[#D05634] text-[9px] font-black tracking-widest px-2.5 py-1 rounded-full uppercase">
            Economize 20%
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {displayTop.map((plan: any, i) => (
          <PricingCard 
            key={plan.id || `top-${i}`} 
            plan={plan} 
            isTopRow={true} 
            isAdmin={isAdmin} 
            onEdit={() => onEditPlan(plan)} 
            onDelete={() => plan.id && onDeletePlan(plan.id)}
            isAnnualPlan={isAnnualPlan}
          />
        ))}
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {displayBottom.map((plan: any, i) => (
          <PricingCard 
            key={plan.id || `bottom-${i}`} 
            plan={plan} 
            isAdmin={isAdmin} 
            onEdit={() => onEditPlan(plan)} 
            onDelete={() => plan.id && onDeletePlan(plan.id)}
            isAnnualPlan={isAnnualPlan}
          />
        ))}
      </div>
    </div>
  );
}

const initialCollections: any[] = [];

function normalizeGalleryLinkSegment(raw: string): string {
  return (raw || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

function splitGalleryLinkParts(col: any): { prefix: string; name: string } {
  const directPrefix = normalizeGalleryLinkSegment(col?.linkPrefix || '');
  const directName = normalizeGalleryLinkSegment(col?.linkName || '');
  if (directPrefix || directName) {
    return { prefix: directPrefix, name: directName };
  }
  const rawSlug = typeof col?.slug === 'string' ? col.slug.trim() : '';
  if (rawSlug.includes('/')) {
    const [p, ...rest] = rawSlug.split('/');
    return {
      prefix: normalizeGalleryLinkSegment(p),
      name: normalizeGalleryLinkSegment(rest.join('-')),
    };
  }
  return {
    prefix: '',
    name: normalizeGalleryLinkSegment(rawSlug || col?.title || ''),
  };
}

function CollectionsView({ 
  setActiveTab, 
  collections, 
  setCollections, 
  setCurrentCollectionId,
  onUpdateCollection,
  onCancelPendingSaves,
  user,
  userProfile,
  storageInfo,
  onSyncFramePro,
  isSyncingFramePro
}: { 
  setActiveTab: (t: string) => void,
  collections: any[],
  setCollections: any,
  setCurrentCollectionId: any,
  onUpdateCollection?: (id: any, updates: any) => void,
  onCancelPendingSaves?: (ids: Array<string | number>) => void,
  user: User | null,
  userProfile?: any,
  storageInfo?: StorageInfo,
  onSyncFramePro?: () => void,
  isSyncingFramePro?: boolean
}) {
  const [openMenuId, setOpenMenuId] = useState<number | null>(null);
  const [folderCoverModalOpen, setFolderCoverModalOpen] = useState(false);
  const [selectedFolderForCover, setSelectedFolderForCover] = useState<any>(null);
  const [paymentWarningCollection, setPaymentWarningCollection] = useState<any | null>(null);
  const [copiedFolderId, setCopiedFolderId] = useState<string | null>(null);
  const [folderToast, setFolderToast] = useState<string | null>(null);
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() =>
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
  );

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    const sync = () => setIsDarkMode(root.classList.contains('dark'));
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  const copyFolderPublicLink = useCallback(async (folder: any) => {
    const url = getFolderPublicUrl(folder);
    await copyTextSafe(url);
    const idKey = String(folder.id);
    setCopiedFolderId(idKey);
    setFolderToast(`Link público da pasta "${folder.title}" copiado!`);
    window.setTimeout(() => {
      setCopiedFolderId((prev) => (prev === idKey ? null : prev));
    }, 2200);
    window.setTimeout(() => {
      setFolderToast((prev) => (prev && prev.includes(folder.title) ? null : prev));
    }, 3000);
  }, []);

  useEffect(() => {
    const handleClickOutside = () => setOpenMenuId(null);
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  const getSavedGalleryPrefix = useCallback(() => {
    try {
      const uidKey = user?.uid ? `frame_gallery_prefix_${user.uid}` : 'frame_gallery_prefix_guest';
      const saved = localStorage.getItem(uidKey);
      if (saved && saved.trim()) return normalizeGalleryLinkSegment(saved);
    } catch {}
    const fromCollections = (collections || []).find((c: any) => c?.linkPrefix)?.linkPrefix;
    if (fromCollections) return normalizeGalleryLinkSegment(fromCollections);
    if (userProfile?.defaultGalleryPrefix) return normalizeGalleryLinkSegment(userProfile.defaultGalleryPrefix);
    return '';
  }, [user?.uid, collections, userProfile?.defaultGalleryPrefix]);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newGalleryName, setNewGalleryName] = useState('');
  const [newGalleryPrefix, setNewGalleryPrefix] = useState('');
  const [newGalleryLinkName, setNewGalleryLinkName] = useState('');
  const [linkNameManuallyEdited, setLinkNameManuallyEdited] = useState(false);
  const [linkCheckState, setLinkCheckState] = useState<{
    status: 'idle' | 'checking' | 'available' | 'taken' | 'invalid';
    normalizedLink: string;
    reason: string | null;
  }>({ status: 'idle', normalizedLink: '', reason: null });
  const [newGalleryDesc, setNewGalleryDesc] = useState('');
  const [newGalleryDate, setNewGalleryDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [newGallerySource, setNewGallerySource] = useState<'frame' | 'google_drive'>('google_drive');
  const [driveFolderMode, setDriveFolderMode] = useState<'auto' | 'existing'>('existing');
  const [driveIncludeSubfolders, setDriveIncludeSubfolders] = useState<boolean>(true);
  const [selectedDriveFolder, setSelectedDriveFolder] = useState<DriveFolderItem | null>(null);
  const [drivePreviewItems, setDrivePreviewItems] = useState<DriveMediaItem[]>([]);
  const [isImportingDrive, setIsImportingDrive] = useState(false);
  const [driveModalError, setDriveModalError] = useState<string | null>(null);
  const [driveConfirmDialog, setDriveConfirmDialog] = useState<DriveConfirmDialogState | null>(null);
  const [driveAuthState, setDriveAuthState] = useState<{
    connected: boolean;
    account: DriveAccountInfo | null;
  }>({ connected: false, account: null });

  // Inline card title edit state (Image 2)
  const [editingCardId, setEditingCardId] = useState<string | null>(null);
  const [editingCardTitle, setEditingCardTitle] = useState('');

  const commitCardTitleEdit = (item: any) => {
    const trimmed = editingCardTitle.trim();
    setEditingCardId(null);
    if (!trimmed || trimmed === item.title) return;
    if (onUpdateCollection) {
      onUpdateCollection(item.id, { title: trimmed });
    } else {
      setCollections((prev: any[]) =>
        (prev || []).map((c) => (String(c.id) === String(item.id) ? { ...c, title: trimmed } : c))
      );
      if (user) {
        const ownerEmail = (userProfile?.email || user?.email || '').toLowerCase().trim();
        fetch('/api/collections', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(ownerEmail ? { 'x-user-email': ownerEmail } : {}),
            ...(user?.uid ? { 'x-user-id': user.uid } : {}),
          },
          body: JSON.stringify({
            id: String(item.id),
            title: trimmed,
            ownerId: item.ownerId || user?.uid,
            ...(ownerEmail ? { ownerEmail } : {}),
            __partialUpdate: true,
          }),
          keepalive: true,
        }).catch(() => {});
      }
    }
  };

  useEffect(() => {
    return subscribeDriveAuth(setDriveAuthState);
  }, []);

  // Auto-sync link name from gallery name unless user manually edited it
  useEffect(() => {
    if (!linkNameManuallyEdited) {
      const sourceText = newGalleryName.trim() || selectedDriveFolder?.name || '';
      setNewGalleryLinkName(sourceText ? normalizeGalleryLinkSegment(sourceText) : '');
    }
  }, [newGalleryName, selectedDriveFolder?.name, linkNameManuallyEdited]);

  // Live availability check against global server link bank
  useEffect(() => {
    if (!isModalOpen) return;
    const normPrefix = normalizeGalleryLinkSegment(newGalleryPrefix);
    const normName = normalizeGalleryLinkSegment(newGalleryLinkName);
    if (!normPrefix || !normName) {
      setLinkCheckState({
        status: 'idle',
        normalizedLink: normPrefix && normName ? `${normPrefix}/${normName}` : '',
        reason: null,
      });
      return;
    }

    let cancelled = false;
    setLinkCheckState({
      status: 'checking',
      normalizedLink: `${normPrefix}/${normName}`,
      reason: null,
    });

    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/gallery-links/check?prefix=${encodeURIComponent(normPrefix)}&name=${encodeURIComponent(normName)}`
        );
        const data = await res.json();
        if (cancelled) return;
        if (data?.available) {
          setLinkCheckState({
            status: 'available',
            normalizedLink: data.normalizedLink || `${normPrefix}/${normName}`,
            reason: null,
          });
        } else {
          setLinkCheckState({
            status: 'taken',
            normalizedLink: data?.normalizedLink || `${normPrefix}/${normName}`,
            reason: data?.reason || 'Este link já está em uso por outra galeria.',
          });
        }
      } catch {
        if (!cancelled) {
          setLinkCheckState({
            status: 'invalid',
            normalizedLink: `${normPrefix}/${normName}`,
            reason: 'Não foi possível verificar o link agora. Tente novamente.',
          });
        }
      }
    }, 280);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [isModalOpen, newGalleryPrefix, newGalleryLinkName]);

  const [isFolderModalOpen, setIsFolderModalOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'loose' | 'dense'>('loose');
  const [newFolderName, setNewFolderName] = useState('');
  const [currentFolderId, setCurrentFolderId] = useState<any>(null);
  const [dragOverFolderId, setDragOverFolderId] = useState<any>(null);
  const [isReorderMode, setIsReorderMode] = useState(false);
  const [draggedReorderId, setDraggedReorderId] = useState<string | null>(null);
  const [dragOverReorderId, setDragOverReorderId] = useState<string | null>(null);
  const [itemToDelete, setItemToDelete] = useState<any>(null);
  const [deleteErrorMessage, setDeleteErrorMessage] = useState<string | null>(null);

  const executeDelete = async (id: string | number) => {
    const idStr = String(id ?? '').trim();
    if (!idStr) return;
    setDeleteErrorMessage(null);
    console.log("[Wipe] Iniciando exclusão de:", idStr);

    // Encontrar o item no estado atual mais recente
    const item = collections.find(c => String(c?.id ?? '') === idStr);
    if (!item) {
      console.warn("[Wipe] Item não encontrado no estado local:", idStr);
      return;
    }

    const previousCollections = [...collections];

    // Função recursiva segura contra ciclos para pegar todos os descendentes
    const getDescendants = (targetParentId: string, state: any[], visited = new Set<string>()): string[] => {
      if (!targetParentId || visited.has(targetParentId)) return [];
      visited.add(targetParentId);
      const children = state.filter(c => c?.parentId !== undefined && c?.parentId !== null && String(c.parentId) === targetParentId);
      let ids = children.map(c => String(c.id));
      children.forEach(child => {
        const childId = String(child.id);
        if (child.type === 'folder' && !visited.has(childId)) {
          ids = [...ids, ...getDescendants(childId, state, visited)];
        }
      });
      return ids;
    };

    const idsToDelete = [idStr];
    if (item.type === 'folder') {
      const descendants = getDescendants(idStr, collections);
      idsToDelete.push(...descendants);
      console.log(`[Wipe] Folder ${idStr} has ${descendants.length} descendants.`);
    }

    // Se estivermos dentro da pasta que vai ser deletada (ou um de seus descendentes), voltamos para o root
    if (currentFolderId?.toString() === idStr || idsToDelete.includes(currentFolderId?.toString() || '')) {
      console.log("[Wipe] Reseting currentFolderId to null because the current folder (or its parent) is being deleted.");
      setCurrentFolderId(null);
    }

    // Cancel any pending debounced saves / beforeunload keepalive payloads for deleted IDs
    onCancelPendingSaves?.(idsToDelete);

    // 2. Atualização Otimista da Interface
    setCollections((prev: any[] | null) => {
      if (!prev) return prev;

      const finalIdsToDelete = [idStr];
      if (item.type === 'folder') {
        finalIdsToDelete.push(...getDescendants(idStr, prev));
      }
      if (finalIdsToDelete.length > idsToDelete.length) {
        onCancelPendingSaves?.(finalIdsToDelete);
      }

      console.log("[Wipe] Removendo", finalIdsToDelete.length, "itens do estado local.");
      (window as any)._lastWipeIds = finalIdsToDelete;

      const remaining = prev.filter((c: any) => !finalIdsToDelete.includes(String(c?.id ?? '')));
      if (user && remaining.length === 0) {
        try {
          localStorage.setItem(`frame_collections_user_cleared_${user.uid}`, '1');
        } catch {}
      }
      return remaining;
    });

    // Skip server call for purely local guest items
    if (user && !idStr.startsWith('guest_')) {
      try {
        const ownerEmail = (userProfile?.email || user?.email || '').toLowerCase().trim();
        const res = await fetch('/api/collections/delete', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(ownerEmail ? { 'x-user-email': ownerEmail } : {}),
            ...(user?.uid ? { 'x-user-id': user.uid } : {}),
          },
          body: JSON.stringify({ id: idStr, descendantIds: idsToDelete })
        });
        if (res.status === 404) {
          // Item já não existe no servidor — manter a exclusão local sem reverter
          console.log("[Wipe] Item já não existia no servidor; removido do cache local.");
          return;
        }
        if (!res.ok) {
          const errPayload = await res.json().catch(() => ({}));
          throw new Error(errPayload?.error || `HTTP ${res.status} ao excluir no servidor`);
        }
        console.log("[Wipe] Servidor sincronizado e fotos excluídas do Cloudflare R2.");
      } catch (err: any) {
        console.error("[Wipe] Erro ao deletar galeria:", err);
        setCollections(previousCollections);
        setDeleteErrorMessage(err?.message || "Erro ao excluir do servidor. Alterações revertidas.");
        setTimeout(() => setDeleteErrorMessage(null), 5000);
      }
    }
  };

  const resetNewGalleryModal = () => {
    setIsModalOpen(false);
    setNewGalleryName('');
    setNewGalleryLinkName('');
    setLinkNameManuallyEdited(false);
    setLinkCheckState({ status: 'idle', normalizedLink: '', reason: null });
    setNewGalleryDesc('');
    setNewGallerySource('google_drive');
    setDriveFolderMode('existing');
    setDriveIncludeSubfolders(true);
    setSelectedDriveFolder(null);
    setDrivePreviewItems([]);
    setDriveModalError(null);
    setIsImportingDrive(false);
  };

  const finalizeCreateCollection = async (extraFields: Record<string, any> = {}) => {
    const finalTitle = newGalleryName.trim() || selectedDriveFolder?.name || '';
    if (!finalTitle) return;
    const normPrefix = normalizeGalleryLinkSegment(newGalleryPrefix);
    const normLinkName = normalizeGalleryLinkSegment(newGalleryLinkName || finalTitle);
    if (!normPrefix || !normLinkName) {
      setDriveModalError('Informe o prefixo e o nome do link da galeria (ex: felipefotos / nicole-e-rafael).');
      setIsImportingDrive(false);
      return;
    }
    const fullLinkSlug = `${normPrefix}/${normLinkName}`;
    const nowIso = new Date().toISOString();
    const ownerEmail = (userProfile?.email || user?.email || '').toLowerCase().trim();
    const newCollection = {
      title: finalTitle,
      description: newGalleryDesc.trim() || '',
      date: newGalleryDate.split('-').reverse().join('/') || new Date().toLocaleDateString('pt-BR'),
      status: 'Rascunho',
      image: null,
      media: [],
      type: 'collection',
      slug: fullLinkSlug,
      linkPrefix: normPrefix,
      linkName: normLinkName,
      albumEnabled: false,
      albumPhotoPrice: 20,
      parentId: currentFolderId,
      ownerId: user?.uid,
      ...(ownerEmail ? { ownerEmail } : {}),
      ...(userProfile?.crmId || (user as any)?.crmId ? { crmId: userProfile?.crmId || (user as any)?.crmId } : {}),
      createdAt: nowIso,
      updatedAt: nowIso,
      ...extraFields
    };

    if (user) {
      try {
        const response = await fetch('/api/collections', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(ownerEmail ? { 'x-user-email': ownerEmail } : {}),
            ...(user?.uid ? { 'x-user-id': user.uid } : {})
          },
          body: JSON.stringify(newCollection)
        });
        if (response.ok) {
          const savedDoc = await response.json();
          try {
            localStorage.removeItem(`frame_collections_user_cleared_${user.uid}`);
            localStorage.setItem(`frame_gallery_prefix_${user.uid}`, normPrefix);
          } catch {}
          setCollections((prev: any) => [savedDoc, ...(Array.isArray(prev) ? prev : [])]);
          setCurrentCollectionId(savedDoc.id);
          setActiveTab('editor');
          resetNewGalleryModal();
        } else {
          const errPayload = await response.json().catch(() => ({}));
          if (response.status === 409 || response.status === 400) {
            const msg = errPayload?.error || 'Este link já está em uso por outra galeria. Escolha outro prefixo ou nome.';
            setDriveModalError(msg);
            setLinkCheckState({ status: 'taken', normalizedLink: fullLinkSlug, reason: msg });
            setIsImportingDrive(false);
            return;
          }
          throw new Error(errPayload?.error || "HTTP error creating collection");
        }
      } catch (err: any) {
        console.error("Error creating collection:", err);
        setDriveModalError(err?.message || "Erro ao salvar nova coleção no servidor. Tente novamente.");
        setIsImportingDrive(false);
      }
    } else {
      const collWithId = { ...newCollection, id: `guest_${Date.now()}` };
      try {
        localStorage.setItem('frame_gallery_prefix_guest', normPrefix);
      } catch {}
      setCollections((prev: any) => [collWithId, ...(Array.isArray(prev) ? prev : [])]);
      setCurrentCollectionId(collWithId.id);
      setActiveTab('editor');
      resetNewGalleryModal();
    }
  };

  const executeDriveImportAndCreate = async (
    mode: 'auto' | 'existing',
    existingFolder: DriveFolderItem | null,
    pickedItems: DriveMediaItem[],
    galleryTitle: string
  ) => {
    setIsImportingDrive(true);
    setDriveModalError(null);
    try {
      const targetFolder =
        mode === 'existing' && existingFolder
          ? existingFolder
          : await createDriveFolder(galleryTitle);

      const mergedMap = new Map<string, DriveMediaItem>();
      pickedItems.forEach((it) => mergedMap.set(it.fileId, it));
      let scannedSubfolderIds: string[] = [];

      // Scan existing folder via public link reader first (works without OAuth), then merge any drive.file items if connected
      if (mode === 'existing' && existingFolder) {
        const publicResult = await readPublicDriveFolder(targetFolder.id, {
          includeSubfolders: driveIncludeSubfolders,
        }).catch(() => null);
        if (publicResult?.items) {
          publicResult.items.forEach((it) => {
            if (!mergedMap.has(it.fileId)) mergedMap.set(it.fileId, it);
          });
        }
        if (getDriveAccessToken()) {
          const apiScan = await listDriveFolderMediaDetailed(targetFolder.id, {
            includeSubfolders: driveIncludeSubfolders,
          }).catch(() => ({
            items: [] as DriveMediaItem[],
            subfolderIds: [] as string[],
            scannedFolderCount: 1,
            truncatedBySafetyLimit: false,
          }));
          scannedSubfolderIds = apiScan.subfolderIds;
          apiScan.items.forEach((it) => {
            if (!mergedMap.has(it.fileId)) mergedMap.set(it.fileId, it);
          });
        }
      }

      const driveItems = sortDriveMediaItems(Array.from(mergedMap.values()));

      // Only invoke Drive permission API when user has an active OAuth token (public link folders are already readable)
      if (getDriveAccessToken()) {
        await ensureDriveFolderAndItemsPublicRead(targetFolder.id, driveItems, scannedSubfolderIds);
      }

      const mediaUrls: string[] = [];
      const mediaSizes: Record<string, number> = {};
      const mediaThumbnails: Record<string, string> = {};
      const mediaMetadata: any[] = [];

      for (const item of driveItems) {
        mediaUrls.push(item.mediaUrl);
        mediaSizes[item.mediaUrl] = item.size || 0;
        if (item.posterUrl) {
          mediaThumbnails[item.mediaUrl] = item.posterUrl;
        }
        mediaMetadata.push({
          url: item.mediaUrl,
          size: item.size || 0,
          name: item.name,
          type: item.mimeType,
          isVideo: item.isVideo,
          storage: 'google_drive',
          driveFileId: item.fileId,
          ...(item.posterUrl ? { posterUrl: item.posterUrl } : {}),
          ...(item.durationSec ? { duration: item.durationSec } : {}),
          ...(item.width && item.height ? { width: item.width, height: item.height } : {}),
          ...(item.createdTime ? { createdTime: item.createdTime } : {}),
          ...(item.modifiedTime ? { modifiedTime: item.modifiedTime } : {}),
          uploadedAt: item.createdTime || new Date().toISOString()
        });
      }

      const firstPhoto = driveItems.find((i) => !i.isVideo)?.mediaUrl;
      const firstThumb = driveItems.find((i) => i.posterUrl)?.posterUrl;
      const coverUrl = firstPhoto || firstThumb || null;

      await finalizeCreateCollection({
        image: coverUrl,
        media: mediaUrls,
        mediaSizes,
        mediaThumbnails,
        mediaMetadata,
        mediaSort: 'Nome: A-Z',
        totalStorageBytes: 0,
        storageProvider: 'google_drive',
        driveFolderId: targetFolder.id,
        driveFolderName: targetFolder.name,
        driveIncludeSubfolders,
        driveAccountEmail: driveAuthState.account?.email || '',
        driveLastSyncedAt: new Date().toISOString(),
        __mediaUpdate: true
      });
    } catch (err: any) {
      console.error('[GoogleDrive] Erro ao importar galeria:', err);
      setDriveModalError(
        err?.message === 'DRIVE_AUTH_REQUIRED' || err?.message === 'DRIVE_AUTH_EXPIRED'
          ? 'Sua conexão com o Google Drive expirou. Reconecte sua conta e tente novamente.'
          : err?.message || 'Erro ao criar galeria no Google Drive.'
      );
      setIsImportingDrive(false);
    }
  };

  const handleCreate = async () => {
    setDriveModalError(null);
    const normPrefix = normalizeGalleryLinkSegment(newGalleryPrefix);
    const normLinkName = normalizeGalleryLinkSegment(newGalleryLinkName);
    if (!normPrefix || !normLinkName) {
      setDriveModalError('Escolha um prefixo e um nome para o link da galeria (ex: felipefotos / nicole-e-rafael).');
      return;
    }
    if (linkCheckState.status === 'checking') {
      setDriveModalError('Aguarde a verificação de disponibilidade do link.');
      return;
    }
    if (linkCheckState.status === 'taken' || linkCheckState.status === 'invalid') {
      setDriveModalError(linkCheckState.reason || 'Este link já está em uso. Escolha outro prefixo ou nome.');
      return;
    }

    if (newGallerySource === 'google_drive') {
      if (driveFolderMode === 'auto' && !driveAuthState.connected) {
        setDriveModalError('Conecte sua conta do Google Drive para criar uma pasta nova automaticamente.');
        return;
      }
      if (driveFolderMode === 'existing' && !selectedDriveFolder) {
        setDriveModalError('Cole o link de uma pasta do Google Drive ou clique em "Escolher pasta no Drive".');
        return;
      }
      const finalTitle = newGalleryName.trim() || selectedDriveFolder?.name || '';
      if (!finalTitle) {
        setDriveModalError('Informe um nome para a galeria.');
        return;
      }

      const pickedCount = drivePreviewItems.length;
      const folderLine =
        driveFolderMode === 'existing' && selectedDriveFolder
          ? `Pasta vinculada: ${selectedDriveFolder.name}`
          : `Nova pasta a ser criada no Meu Drive: ${finalTitle}`;

      setDriveConfirmDialog({
        title: pickedCount > 0 ? 'Importar fotos e criar galeria no Drive?' : 'Criar galeria vinculada ao Google Drive?',
        description:
          pickedCount > 0
            ? `${pickedCount} ${pickedCount === 1 ? 'arquivo encontrado será importado' : 'arquivos encontrados serão importados'} para esta galeria diretamente do Google Drive.`
            : `Uma galeria vinculada à pasta do Google Drive será criada. Você poderá sincronizar novas fotos da pasta ou enviar arquivos pelo editor.`,
        details: [
          folderLine,
          `Link exclusivo: ${normPrefix}/${normLinkName}`,
          ...(driveAuthState.account?.email
            ? [`Conta: ${driveAuthState.account.email}`]
            : ['Leitura via link público (Qualquer pessoa com o link → Leitor)']),
          ...(pickedCount > 0
            ? [`Mídias prontas para importar: ${pickedCount} ${pickedCount === 1 ? 'arquivo' : 'arquivos'}`]
            : ['Você poderá clicar em "Sincronizar" ou "Importar" dentro do editor a qualquer momento.']),
        ],
        confirmLabel: pickedCount > 0 ? 'Confirmar e Importar Galeria' : 'Confirmar e Criar Galeria',
        onConfirm: async () => {
          await executeDriveImportAndCreate(driveFolderMode, selectedDriveFolder, drivePreviewItems, finalTitle);
        }
      });
      return;
    }

    if (!newGalleryName.trim()) return;
    await finalizeCreateCollection({
      storageProvider: 'frame'
    });
  };

  const handleCreateFolder = async () => {
    const trimmedTitle = newFolderName.trim();
    if (!trimmedTitle) return;
    const baseSlug = slugifyFolderName(trimmedTitle) || `pasta-${Date.now().toString(36)}`;
    const existingFolderSlugs = new Set(
      (collections || [])
        .filter((c: any) => c?.type === 'folder')
        .map((c: any) => getFolderPublicSlug(c).toLowerCase())
    );
    let slug = baseSlug;
    let suffix = 2;
    while (existingFolderSlugs.has(slug.toLowerCase())) {
      slug = `${baseSlug}-${suffix++}`;
    }
    const ownerEmail = (userProfile?.email || user?.email || '').toLowerCase().trim();
    const newFolder = {
      title: trimmedTitle,
      date: new Date().toLocaleDateString('pt-BR'),
      status: 'Pública',
      tags: ["Pasta"],
      image: null,
      type: 'folder',
      slug,
      parentId: currentFolderId,
      ownerId: user?.uid,
      ...(ownerEmail ? { ownerEmail } : {}),
      ...(userProfile?.crmId || (user as any)?.crmId ? { crmId: userProfile?.crmId || (user as any)?.crmId } : {}),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    if (user) {
      try {
        const response = await fetch('/api/collections', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(ownerEmail ? { 'x-user-email': ownerEmail } : {}),
            ...(user?.uid ? { 'x-user-id': user.uid } : {})
          },
          body: JSON.stringify(newFolder)
        });
        if (response.ok) {
          const savedDoc = await response.json();
          try {
            localStorage.removeItem(`frame_collections_user_cleared_${user.uid}`);
          } catch {}
          setCollections((prev: any) => [savedDoc, ...(Array.isArray(prev) ? prev : [])]);
          setFolderToast(`Pasta "${trimmedTitle}" criada com link público pronto!`);
          window.setTimeout(() => setFolderToast(null), 3200);
        } else {
          throw new Error("HTTP error creating folder");
        }
      } catch (err) {
        console.error("Error creating folder:", err);
        setFolderToast("Erro ao criar nova pasta no servidor.");
        window.setTimeout(() => setFolderToast(null), 3500);
      }
    } else {
      setCollections((prev: any) => [{ ...newFolder, id: Date.now() }, ...(Array.isArray(prev) ? prev : [])]);
    }

    setIsFolderModalOpen(false);
    setNewFolderName('');
  };

  const handleMoveToRoot = async (e: React.MouseEvent | null, itemId: string | number) => {
    e?.stopPropagation();
    e?.preventDefault();
    
    const idStr = itemId.toString();
    const item = collections.find(c => c.id.toString() === idStr);
    if (!item) return;

    // Atualização Otimista
    setCollections((prev: any[]) => prev.map(c => 
      c.id.toString() === idStr ? { ...c, parentId: null } : c
    ));

    if (user) {
      const ownerEmail = (userProfile?.email || user?.email || '').toLowerCase().trim();
      try {
        const response = await fetch('/api/collections/move', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(ownerEmail ? { 'x-user-email': ownerEmail } : {}),
            ...(user?.uid ? { 'x-user-id': user.uid } : {}),
          },
          body: JSON.stringify({
            id: idStr,
            parentId: null,
          }),
          keepalive: true,
        });
        if (!response.ok) {
          throw new Error(`HTTP ${response.status} moving item to root`);
        }
        const savedDoc = await response.json().catch(() => null);
        if (savedDoc && savedDoc.id && (savedDoc.title || savedDoc.type)) {
          setCollections((prev: any[]) =>
            Array.isArray(prev)
              ? prev.map((c) => (c.id.toString() === idStr ? { ...c, ...savedDoc, parentId: null } : c))
              : prev
          );
        }
      } catch (err) {
        console.error("[MoveToRoot] Error:", err);
        // Reverte em caso de erro
        setCollections((prev: any[]) => prev.map(c => 
          c.id.toString() === idStr ? { ...c, parentId: item.parentId } : c
        ));
        setFolderToast('Erro ao mover item para o início. Tente novamente.');
        window.setTimeout(() => setFolderToast(null), 3200);
      }
    }
  };

  const handleDragStart = (e: React.DragEvent, item: any) => {
    if (isReorderMode) {
      e.dataTransfer.effectAllowed = 'move';
      const idStr = item.id.toString();
      e.dataTransfer.setData('reorderItemId', idStr);
      setDraggedReorderId(idStr);
      return;
    }
    e.dataTransfer.setData('itemId', item.id.toString());
  };

  const handleDragOver = (e: React.DragEvent, targetFolder: any) => {
    if (isReorderMode) return;
    e.preventDefault();
    setDragOverFolderId(targetFolder.id);
  };

  const handleDragLeave = (e: React.DragEvent, targetFolder: any) => {
    if (isReorderMode) return;
    e.preventDefault();
    setDragOverFolderId(null);
  };

  const handleDrop = async (e: React.DragEvent, targetFolder: any) => {
    if (isReorderMode) {
      e.preventDefault();
      setDragOverFolderId(null);
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    setDragOverFolderId(null);
    const itemIdString = e.dataTransfer.getData('itemId');
    if (!itemIdString) return;
    const itemId = itemIdString.toString();
    if (itemId === targetFolder.id.toString()) return;

    const item = collections.find((c: any) => c.id.toString() === itemId);
    if (!item) return;

    const prevParentId = item.parentId ?? null;
    const nextParentId = targetFolder.id;

    // Prevent cycles when moving a folder into its own descendant
    if (item.type === 'folder') {
      const visited = new Set<string>([itemId]);
      let cursor: any = targetFolder.parentId;
      while (cursor !== null && cursor !== undefined && String(cursor).trim() !== '') {
        const cursorStr = String(cursor).trim();
        if (visited.has(cursorStr)) return;
        visited.add(cursorStr);
        const parentObj = collections.find((c: any) => c.id?.toString() === cursorStr);
        cursor = parentObj ? parentObj.parentId : null;
      }
    }

    setCollections((prev: any) => {
      if (!prev) return prev;
      return prev.map((c: any) => c.id.toString() === itemId ? { ...c, parentId: nextParentId } : c);
    });

    if (user) {
      const ownerEmail = (userProfile?.email || user?.email || '').toLowerCase().trim();
      try {
        const response = await fetch('/api/collections/move', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(ownerEmail ? { 'x-user-email': ownerEmail } : {}),
            ...(user?.uid ? { 'x-user-id': user.uid } : {}),
          },
          body: JSON.stringify({
            id: itemId,
            parentId: nextParentId,
          }),
          keepalive: true,
        });
        if (!response.ok) {
          throw new Error(`HTTP ${response.status} moving collection to folder`);
        }
        const savedDoc = await response.json().catch(() => null);
        if (savedDoc && savedDoc.id && (savedDoc.title || savedDoc.type)) {
          setCollections((prev: any) => {
            if (!Array.isArray(prev)) return prev;
            return prev.map((c: any) =>
              c.id.toString() === itemId ? { ...c, ...savedDoc, parentId: nextParentId } : c
            );
          });
        }
        setFolderToast(`"${item.title || 'Galeria'}" movida para "${targetFolder.title}"`);
        window.setTimeout(() => setFolderToast(null), 2600);
      } catch (err) {
        console.error("[DropToFolder] Error:", err);
        setCollections((prev: any) => {
          if (!prev) return prev;
          return prev.map((c: any) => c.id.toString() === itemId ? { ...c, parentId: prevParentId } : c);
        });
        setFolderToast('Erro ao mover galeria para a pasta. Tente novamente.');
        window.setTimeout(() => setFolderToast(null), 3200);
      }
    }
  };

  const handleReorderDragOver = (e: React.DragEvent, targetItem: any) => {
    if (!isReorderMode) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    const targetIdStr = targetItem.id.toString();
    if (dragOverReorderId !== targetIdStr) {
      setDragOverReorderId(targetIdStr);
    }
  };

  const handleReorderDragLeave = (e: React.DragEvent, targetItem: any) => {
    if (!isReorderMode) return;
    const targetIdStr = targetItem.id.toString();
    if (dragOverReorderId === targetIdStr) {
      setDragOverReorderId(null);
    }
  };

  const handleReorderDrop = async (e: React.DragEvent, targetItem: any) => {
    if (!isReorderMode) return;
    e.preventDefault();
    e.stopPropagation();

    const draggedId = (draggedReorderId || e.dataTransfer.getData('reorderItemId') || '').toString();
    const targetId = targetItem.id.toString();
    setDraggedReorderId(null);
    setDragOverReorderId(null);
    setDragOverFolderId(null);

    if (!draggedId || draggedId === targetId) return;

    const folderId = currentFolderId?.toString() || null;
    const isVisibleItem = (c: any) => (c?.parentId?.toString() || null) === folderId;

    const visibleItems = (collections || []).filter(isVisibleItem);
    const fromIdx = visibleItems.findIndex((c: any) => c.id.toString() === draggedId);
    const toIdx = visibleItems.findIndex((c: any) => c.id.toString() === targetId);
    if (fromIdx === -1 || toIdx === -1) return;

    const reorderedVisible = [...visibleItems];
    const [movedItem] = reorderedVisible.splice(fromIdx, 1);
    reorderedVisible.splice(toIdx, 0, movedItem);

    let visCursor = 0;
    const nextCollections = (collections || []).map((c: any) => {
      if (isVisibleItem(c)) {
        const replacement = reorderedVisible[visCursor];
        visCursor += 1;
        return replacement;
      }
      return c;
    }).map((c: any, idx: number) => ({ ...c, displayOrder: idx }));

    setCollections(nextCollections);

    if (user) {
      try {
        await fetch('/api/collections/reorder', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(userProfile?.email || user?.email ? { 'x-user-email': String(userProfile?.email || user?.email) } : {}),
            ...(user?.uid ? { 'x-user-id': user.uid } : {})
          },
          body: JSON.stringify({
            orderedIds: nextCollections.map((c: any) => c.id.toString())
          })
        });
      } catch (err) {
        console.error('[ReorderCollections] Error:', err);
      }
    }
  };

  const handleReorderDragEnd = () => {
    setDraggedReorderId(null);
    setDragOverReorderId(null);
    setDragOverFolderId(null);
  };

  const visibleCollections = (collections || [])
    .filter(c => {
      const itemParentId = c.parentId?.toString() || null;
      const folderId = currentFolderId?.toString() || null;
      return itemParentId === folderId;
    })
    .map((c, idx) => ({ c, idx }))
    .sort((a, b) => {
      const ao = typeof a.c?.displayOrder === 'number' ? a.c.displayOrder : Number.MAX_SAFE_INTEGER;
      const bo = typeof b.c?.displayOrder === 'number' ? b.c.displayOrder : Number.MAX_SAFE_INTEGER;
      if (ao !== bo) return ao - bo;
      return a.idx - b.idx;
    })
    .map(entry => entry.c);

  const computedStorage = storageInfo || calculateUserStorage(collections, userProfile);
  const isExpired = isTrialExpired(userProfile);
  const trialDaysRemaining = getTrialDaysRemaining(userProfile);
  const accessExpDate = getEffectiveAccessExpiration(userProfile);
  const accessLabel = getAccessSourceLabel(userProfile, user);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8 pt-3 sm:pt-4 pb-8 sm:pb-12">
      {userProfile && !isUserAdmin(user, userProfile) && (
        <div className="mb-5">
          {isExpired ? (
            <div className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800/60 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center gap-4 text-red-800 dark:text-red-200 animate-in fade-in duration-300">
              <div className="w-10 h-10 rounded-xl bg-red-100 dark:bg-red-900/50 flex items-center justify-center text-red-600 dark:text-red-300 shrink-0">
                <AlertTriangle className="w-5 h-5 animate-pulse" />
              </div>
              <div className="flex-1 text-sm text-left">
                <p className="font-bold text-base mb-0.5">Seu plano de uso expirou!</p>
                <p className="opacity-90">Renove seu acesso no FramePro ou contrate um plano do Frame+ para continuar usando o app e o Google Drive.</p>
              </div>
              <div className="flex items-center gap-2 self-stretch sm:self-auto">
                {onSyncFramePro && (
                  <button
                    type="button"
                    disabled={isSyncingFramePro}
                    onClick={onSyncFramePro}
                    className="border border-red-300 dark:border-red-700 px-4 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer"
                  >
                    {isSyncingFramePro ? 'Sincronizando...' : 'Sincronizar FramePro'}
                  </button>
                )}
                <button 
                  onClick={() => setActiveTab('planos')}
                  className="bg-red-600 hover:bg-red-700 text-white px-5 py-2.5 rounded-xl text-xs font-bold transition-all shadow-md whitespace-nowrap text-center cursor-pointer"
                >
                  Ver Planos
                </button>
              </div>
            </div>
          ) : trialDaysRemaining <= 5 ? (
            <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center gap-3 text-amber-900 dark:text-amber-200 animate-in fade-in duration-300">
              <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-900/50 flex items-center justify-center text-amber-700 dark:text-amber-300 shrink-0">
                <Clock className="w-4 h-4" />
              </div>
              <div className="flex-1 text-xs sm:text-sm text-left">
                <p className="font-bold">
                  Plano de Uso ({accessLabel}): restam {trialDaysRemaining} {trialDaysRemaining === 1 ? 'dia' : 'dias'}
                  {accessExpDate ? ` (até ${accessExpDate.toLocaleDateString('pt-BR')})` : ''}
                </p>
                <p className="opacity-85">Renove no FramePro para manter seu acesso, Google Drive e galerias liberados sem interrupções.</p>
              </div>
              <a
                href="https://crm.framepro.click/hub"
                target="_blank"
                rel="noopener noreferrer"
                className="bg-[#D05634] hover:bg-[#b84a2b] text-white px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap"
              >
                Renovar no FramePro
              </a>
            </div>
          ) : (
            <div className="rounded-xl border border-gray-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/80 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 text-gray-700 dark:text-zinc-200 flex-wrap">
                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                <span className="font-semibold">Plano de Uso: {accessLabel}</span>
                <span className="text-gray-400 dark:text-zinc-500">·</span>
                <span className="font-bold text-emerald-700 dark:text-emerald-400">
                  {trialDaysRemaining} {trialDaysRemaining === 1 ? 'dia restante' : 'dias restantes'}
                </span>
                {accessExpDate && (
                  <span className="text-gray-500 dark:text-zinc-400">
                    (válido até {accessExpDate.toLocaleDateString('pt-BR')})
                  </span>
                )}
              </div>
              {onSyncFramePro && (
                <button
                  type="button"
                  disabled={isSyncingFramePro}
                  onClick={onSyncFramePro}
                  className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-gray-600 dark:text-zinc-300 hover:text-[#D05634] transition-colors cursor-pointer disabled:opacity-60"
                  title="Sincronizar dias de uso com o FramePro"
                >
                  <RefreshCw className={`w-3 h-3 ${isSyncingFramePro ? 'animate-spin' : ''}`} />
                  <span>{isSyncingFramePro ? 'Sincronizando...' : 'Sincronizar FramePro'}</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Compact Unified Storage Summary */}
      <div
        className={`grid gap-3 sm:gap-6 mb-5 sm:mb-7 pb-3.5 border-b border-gray-200/70 dark:border-zinc-800 ${
          driveAuthState.connected && driveAuthState.account ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'
        }`}
      >
        <div>
          <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
            <div className="flex items-center gap-1.5 min-w-0">
              <div className={`w-1.5 h-1.5 rounded-full shrink-0 ${computedStorage.isOverLimit ? 'bg-red-500' : 'bg-[#D05634]'}`} />
              <span className="font-semibold text-gray-700 dark:text-zinc-200 truncate">Armazenamento</span>
              <span className="text-[11px] text-[#D05634] font-semibold uppercase tracking-wide shrink-0">
                · {computedStorage.storagePlanName}
              </span>
              <button
                type="button"
                onClick={() => setActiveTab('planos')}
                className="text-[11px] font-semibold text-gray-500 dark:text-zinc-400 hover:text-[#D05634] underline underline-offset-2 ml-1 shrink-0 cursor-pointer"
              >
                Aumentar
              </button>
            </div>
            <span className={`font-semibold text-[11px] shrink-0 tabular-nums ${computedStorage.isOverLimit ? 'text-red-500' : 'text-gray-500 dark:text-zinc-400'}`}>
              {computedStorage.formattedUsed} / {computedStorage.formattedLimit} ({computedStorage.formattedPercent})
            </span>
          </div>
          <div className="w-full h-1.5 bg-gray-200/70 dark:bg-zinc-800 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-700 ease-out ${
                computedStorage.isOverLimit
                  ? 'bg-red-500'
                  : 'bg-gradient-to-r from-[#D05634] to-[#f4744d]'
              }`}
              style={{ width: `${Math.min(100, computedStorage.percent)}%` }}
            />
          </div>
        </div>

        {driveAuthState.connected && driveAuthState.account && (() => {
          const driveUsed = driveAuthState.account.storageUsageBytes || 0;
          const driveLimit = driveAuthState.account.storageLimitBytes || 0;
          const hasLimit = driveLimit > 0;
          const drivePercent = hasLimit ? Math.min(100, (driveUsed / driveLimit) * 100) : 0;
          const isDriveNearLimit = hasLimit && drivePercent >= 95;
          return (
            <div className="md:border-l md:border-gray-200/70 dark:md:border-zinc-800 md:pl-6">
              <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                <div className="flex items-center gap-1.5 min-w-0">
                  <GoogleDriveLogo className="w-3.5 h-3.5 shrink-0" />
                  <span className="font-semibold text-gray-700 dark:text-zinc-200 shrink-0">Google Drive</span>
                  {driveAuthState.account.email && (
                    <span className="text-[11px] text-gray-400 dark:text-zinc-500 truncate">
                      · {driveAuthState.account.email}
                    </span>
                  )}
                </div>
                <span className={`font-semibold text-[11px] shrink-0 tabular-nums ${isDriveNearLimit ? 'text-red-500' : 'text-gray-500 dark:text-zinc-400'}`}>
                  {hasLimit
                    ? `${formatDriveBytes(driveUsed)} / ${formatDriveBytes(driveLimit)} (${drivePercent.toFixed(1)}%)`
                    : `${formatDriveBytes(driveUsed)} usado`}
                </span>
              </div>
              <div className="w-full h-1.5 bg-gray-200/70 dark:bg-zinc-800 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-700 ease-out ${
                    isDriveNearLimit
                      ? 'bg-red-500'
                      : 'bg-gradient-to-r from-emerald-500 to-teal-500'
                  }`}
                  style={{ width: `${drivePercent}%` }}
                />
              </div>
            </div>
          );
        })()}
      </div>

      {folderToast && (
        <div className="fixed bottom-6 right-6 z-[120] bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 px-4 py-2.5 rounded-2xl shadow-2xl text-xs font-semibold flex items-center gap-2 border border-white/10 animate-in fade-in slide-in-from-bottom-3">
          <Check className="w-4 h-4 text-emerald-400 dark:text-emerald-600 shrink-0" />
          <span>{folderToast}</span>
        </div>
      )}

      {/* Header Actions */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 mb-6 sm:mb-8">
        <div>
          <h2 className="text-2xl sm:text-[2rem] font-medium text-gray-900 dark:text-zinc-100 mb-1 sm:mb-2">
            {currentFolderId 
              ? collections.find(c => String(c.id) === String(currentFolderId))?.title 
              : 'Suas Coleções'}
          </h2>
          <div className="flex flex-wrap items-center text-sm text-gray-500 dark:text-zinc-400 gap-2">
            <button onClick={() => setCurrentFolderId(null)} className="flex items-center gap-1.5 hover:text-gray-900 dark:hover:text-white transition-colors">
              <Home className="w-4 h-4" />
              <span>Início</span>
            </button>
            {currentFolderId && (() => {
              const activeFolder = collections.find(c => String(c.id) === String(currentFolderId));
              if (!activeFolder) return null;
              const activeFolderUrl = getFolderPublicUrl(activeFolder);
              const isCopied = copiedFolderId === String(activeFolder.id);
              return (
                <>
                  <span>/</span>
                  <span className="text-gray-900 dark:text-zinc-100 font-medium">{activeFolder.title}</span>
                  <div className="flex items-center gap-1.5 ml-1">
                    <button
                      type="button"
                      onClick={() => copyFolderPublicLink(activeFolder)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 text-gray-700 dark:text-zinc-200 hover:border-[#D05634] hover:text-[#D05634] transition-colors"
                      title={activeFolderUrl}
                    >
                      {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Link className="w-3.5 h-3.5" />}
                      <span>{isCopied ? 'Link copiado' : 'Copiar link público'}</span>
                    </button>
                    <a
                      href={activeFolderUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#FFF0EB] dark:bg-[#D05634]/20 text-[#D05634] hover:bg-[#ffe4db] transition-colors"
                      title="Abrir link público da pasta em nova aba"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Abrir</span>
                    </a>
                  </div>
                </>
              );
            })()}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3 w-full sm:w-auto">
          <div className="flex bg-gray-50 rounded-xl p-1 gap-1 border border-gray-100 shadow-inner">
            <button 
              onClick={() => setViewMode('loose')}
              className={`p-1.5 rounded-lg transition-all duration-300 ${viewMode === 'loose' ? 'bg-white shadow-sm text-[#D05634]' : 'text-gray-400 hover:text-gray-600'}`}
              title="Visualização espaçosa"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
            <button 
              onClick={() => setViewMode('dense')}
              className={`p-1.5 rounded-lg transition-all duration-300 ${viewMode === 'dense' ? 'bg-white shadow-sm text-[#D05634]' : 'text-gray-400 hover:text-gray-600'}`}
              title="Visualização compacta"
            >
              <Grid3X3 className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setIsReorderMode((prev) => !prev);
              setDraggedReorderId(null);
              setDragOverReorderId(null);
              setDragOverFolderId(null);
            }}
            aria-pressed={isReorderMode}
            className={`flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-full font-medium text-xs sm:text-sm border transition-all cursor-pointer ${
              isReorderMode
                ? 'bg-[#D05634] text-white border-[#D05634] shadow-sm'
                : 'border-gray-200 dark:border-zinc-700 text-gray-700 dark:text-zinc-200 hover:bg-gray-50 dark:hover:bg-zinc-800 bg-white dark:bg-zinc-900'
            }`}
            title={
              isReorderMode
                ? 'Reordenação ativa: arraste para trocar de lugar (mover para pastas fica bloqueado enquanto ativo)'
                : 'Ativar reordenação de galerias por drag and drop'
            }
          >
            {isReorderMode ? <Check className="w-3.5 h-3.5" /> : <ArrowDownUp className="w-3.5 h-3.5" />}
            <span>{isReorderMode ? 'Concluir' : 'Reordenar'}</span>
          </button>
          
          <button 
            onClick={() => setIsFolderModalOpen(true)}
            className="flex-1 sm:flex-none flex items-center justify-center gap-2 border border-gray-200 dark:border-zinc-700 text-gray-700 dark:text-zinc-200 bg-white dark:bg-zinc-900 px-4 sm:px-5 py-2 rounded-full font-medium hover:bg-gray-50 dark:hover:bg-zinc-800 text-xs sm:text-sm"
          >
            <FolderPlus className="w-4 h-4" />
            Pasta
          </button>
          
          <button 
            onClick={() => {
              setNewGallerySource('google_drive');
              setNewGalleryPrefix((prev) => prev || getSavedGalleryPrefix());
              setLinkNameManuallyEdited(false);
              setDriveModalError(null);
              setIsModalOpen(true);
            }}
            className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-[#D05634] text-white px-4 sm:px-5 py-2 rounded-full font-medium hover:bg-[#b84a2b] text-xs sm:text-sm shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Coleção
          </button>
        </div>
      </div>

      {/* Grid */}
      <div className={`grid transition-all duration-500 ${
        viewMode === 'dense' 
          ? "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-6" 
          : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8"
      }`}>
        {visibleCollections.length === 0 ? (
          <div className="col-span-full py-20 flex flex-col items-center justify-center text-center bg-white rounded-[2rem] border-2 border-dashed border-gray-100">
            <div className="mb-6">
              <img 
                src="https://cdn.plus.framepro.click/uploads/m30bw01epp9ab69/1778538219920-favicon%20fplus.webp" 
                alt="Favicon" 
                className="w-[90px] h-[90px] object-contain grayscale opacity-25 animate-in fade-in zoom-in-95"
                referrerPolicy="no-referrer"
              />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">
              {currentFolderId ? 'Esta pasta está vazia' : 'Você ainda não tem coleções'}
            </h3>
            <p className="text-gray-500 max-w-xs mb-8">
              {currentFolderId 
                ? 'Mova coleções para cá ou crie uma nova aqui dentro.' 
                : 'Comece criando sua primeira galeria de fotos para compartilhar com seus clientes.'}
            </p>
            <button 
              onClick={() => setIsModalOpen(true)}
              className="flex items-center gap-2 bg-[#D05634] text-white px-8 py-3 rounded-full font-bold hover:bg-[#b84a2b] transition-all shadow-lg hover:shadow-xl active:scale-95"
            >
              <Plus className="w-5 h-5" />
              Criar Coleção
            </button>
          </div>
        ) : (
          visibleCollections.map((item) => {
            const itemIdStr = item.id.toString();
            const isBeingDragged = isReorderMode && draggedReorderId === itemIdStr;
            const isReorderDropTarget = isReorderMode && dragOverReorderId === itemIdStr && draggedReorderId !== itemIdStr;
            return (
            <div 
              key={item.id} 
              className={`flex flex-col group relative animate-in fade-in slide-in-from-bottom-4 duration-500 transition-transform duration-300 ${
                item.type === 'folder' ? 'hover:z-30 focus-within:z-30' : ''
              } ${
                isReorderMode
                  ? `cursor-grab active:cursor-grabbing ${isBeingDragged ? 'opacity-40 scale-95' : ''} ${isReorderDropTarget ? 'ring-2 ring-[#D05634] ring-offset-4 rounded-[2rem] scale-[1.02]' : ''}`
                  : item.type === 'folder'
                    ? 'cursor-pointer'
                    : 'cursor-pointer hover:scale-[1.03]'
              }`} 
              draggable={isReorderMode || item.type === 'collection'}
              onDragStart={(e) => {
                if (isReorderMode || item.type === 'collection') {
                  handleDragStart(e, item);
                }
              }}
              onDragOver={(e) => {
                if (isReorderMode) {
                  handleReorderDragOver(e, item);
                } else if (item.type === 'folder') {
                  handleDragOver(e, item);
                }
              }}
              onDragLeave={(e) => {
                if (isReorderMode) {
                  handleReorderDragLeave(e, item);
                } else if (item.type === 'folder') {
                  handleDragLeave(e, item);
                }
              }}
              onDrop={(e) => {
                if (isReorderMode) {
                  handleReorderDrop(e, item);
                } else if (item.type === 'folder') {
                  handleDrop(e, item);
                }
              }}
              onDragEnd={handleReorderDragEnd}
              onClick={() => {
                if (isReorderMode) return;
                if (item.type === 'folder') {
                  setCurrentFolderId(item.id);
                } else {
                  setCurrentCollectionId(item.id);
                  setActiveTab('editor');
                }
              }}
            >
              {isReorderMode && (
                <div className="absolute top-3 right-3 z-40 pointer-events-none bg-[#D05634] text-white px-2 py-1 rounded-full text-[9px] font-bold uppercase tracking-wider shadow-md flex items-center gap-1">
                  <ArrowDownUp className="w-2.5 h-2.5" />
                  Mover
                </div>
              )}
              {item.type === 'folder' ? (() => {
                const folderChildren = (collections || []).filter(
                  (c: any) => c.parentId?.toString() === itemIdStr
                );
                const hasOnlyGalleries = folderChildren.every((c: any) => c.type !== 'folder');
                const folderFiles: FolderFile[] = folderChildren.map((child: any) => ({
                  id: child.id,
                  name: child.title || 'Sem título',
                  meta:
                    child.type === 'folder'
                      ? 'Pasta'
                      : `${Array.isArray(child.media) ? child.media.length : 0} fotos`,
                  image:
                    child.type === 'folder'
                      ? child.image || undefined
                      : getSafeImageCoverUrl(child) || undefined,
                  isFolder: child.type === 'folder',
                }));
                const folderSlug = getFolderPublicSlug(item);
                const folderPublicUrl = getFolderPublicUrl(item);
                const isCopied = copiedFolderId === itemIdStr;
                const isDragTarget = !isReorderMode && dragOverFolderId === item.id;
                const folderMetaLabel =
                  folderChildren.length === 0
                    ? 'Pasta vazia'
                    : hasOnlyGalleries
                      ? `${folderChildren.length} ${folderChildren.length === 1 ? 'galeria' : 'galerias'}`
                      : `${folderChildren.length} ${folderChildren.length === 1 ? 'item' : 'itens'}`;

                const folderMenu: FolderMenuItem[] = [
                  {
                    label: 'Abrir pasta',
                    onSelect: () => setCurrentFolderId(item.id),
                  },
                  {
                    label: isCopied ? 'Link copiado!' : 'Copiar link público',
                    onSelect: () => copyFolderPublicLink(item),
                  },
                  {
                    label: 'Abrir link público',
                    href: folderPublicUrl,
                  },
                  {
                    label: 'Capa da pasta',
                    onSelect: () => {
                      setSelectedFolderForCover(item);
                      setFolderCoverModalOpen(true);
                    },
                  },
                  ...(item.parentId
                    ? [
                        {
                          label: 'Mover para início',
                          onSelect: () => handleMoveToRoot(null, item.id),
                        },
                      ]
                    : []),
                  {
                    label: 'Excluir pasta',
                    danger: true,
                    onSelect: () => setItemToDelete(item),
                  },
                ];

                return (
                  <div
                    className={`flex flex-col items-center justify-end w-full rounded-[2rem] transition-all duration-300 ${
                      viewMode === 'dense' ? 'px-1 pt-2 pb-2' : 'px-2 pt-3 pb-3'
                    } ${
                      isDragTarget
                        ? 'ring-2 ring-[#D05634] bg-[#FFF0EB]/40 dark:bg-[#D05634]/10 scale-[1.02]'
                        : isReorderMode
                          ? 'border-2 border-dashed border-[#D05634]/40'
                          : ''
                    }`}
                  >
                    <GlassFolder
                      label={item.title}
                      meta={folderMetaLabel}
                      tone={isDarkMode ? 'dark' : 'light'}
                      art={getFolderArtVariant(item.id)}
                      image={item.image || undefined}
                      files={folderFiles}
                      action="more"
                      menu={folderMenu}
                      open={isDragTarget ? true : undefined}
                      width={viewMode === 'dense' ? 210 : 300}
                      fitContainer
                      onPrimaryAction={() => {
                        if (!isReorderMode) setCurrentFolderId(item.id);
                      }}
                      onDoubleClick={() => {
                        if (!isReorderMode) setCurrentFolderId(item.id);
                      }}
                      onFileSelect={(file) => {
                        if (isReorderMode || file.id === undefined) return;
                        if (file.isFolder) {
                          setCurrentFolderId(file.id);
                        } else {
                          setCurrentCollectionId(file.id);
                          setActiveTab('editor');
                        }
                      }}
                    />

                    {/* Folder quick bar: open folder + working public link */}
                    <div
                      className={`w-full mt-3 flex items-center gap-1.5 ${
                        viewMode === 'dense' ? 'max-w-[210px]' : 'max-w-[300px]'
                      }`}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          if (!isReorderMode) setCurrentFolderId(item.id);
                        }}
                        className={`shrink-0 inline-flex items-center gap-1 rounded-xl font-semibold transition-colors bg-white dark:bg-zinc-900 border border-gray-200/80 dark:border-zinc-800 text-gray-800 dark:text-zinc-100 hover:border-[#D05634] hover:text-[#D05634] shadow-xs ${
                          viewMode === 'dense' ? 'px-2 py-1 text-[10px]' : 'px-3 py-1.5 text-xs'
                        }`}
                      >
                        <Folder className={viewMode === 'dense' ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
                        <span>Abrir</span>
                      </button>

                      <div className="flex-1 min-w-0 flex items-center gap-1 bg-white/90 dark:bg-zinc-900/90 border border-gray-200/80 dark:border-zinc-800 rounded-xl px-2 py-1 shadow-xs">
                        {viewMode !== 'dense' && (
                          <button
                            type="button"
                            onClick={() => copyFolderPublicLink(item)}
                            className="flex-1 min-w-0 text-left text-[11px] font-mono text-gray-500 dark:text-zinc-400 hover:text-gray-900 dark:hover:text-white truncate transition-colors"
                            title={`Copiar: ${folderPublicUrl}`}
                          >
                            /?gallery=folder/{folderSlug}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => copyFolderPublicLink(item)}
                          className={`shrink-0 inline-flex items-center justify-center rounded-lg transition-colors ${
                            isCopied
                              ? 'text-emerald-600 bg-emerald-50 dark:bg-emerald-500/15'
                              : 'text-gray-500 dark:text-zinc-400 hover:text-[#D05634] hover:bg-gray-100 dark:hover:bg-zinc-800'
                          } ${viewMode === 'dense' ? 'flex-1 gap-1 py-0.5 text-[10px] font-medium' : 'p-1'}`}
                          title={isCopied ? 'Link público copiado!' : 'Copiar link público da pasta'}
                        >
                          {isCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                          {viewMode === 'dense' && <span>{isCopied ? 'Copiado' : 'Link'}</span>}
                        </button>
                        <a
                          href={folderPublicUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="shrink-0 p-1 rounded-lg text-gray-500 dark:text-zinc-400 hover:text-[#D05634] hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors"
                          title="Abrir link público da pasta"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </div>
                  </div>
                );
              })() : (
                <div className={`flex flex-col ${viewMode === 'dense' ? 'gap-2' : 'gap-4'}`}>
                  <div className={`aspect-[3/4] rounded-[2rem] bg-white border-2 overflow-hidden relative shadow-sm group-hover:shadow-2xl transition-all duration-500 ${isReorderMode ? 'cursor-grab active:cursor-grabbing border-dashed border-[#D05634]/40' : 'cursor-pointer border-gray-50 group-hover:border-white group-hover:-translate-y-1'}`}>
                    {/* Google Drive Storage Logo (transparent overlay icon only, no background) */}
                    {item.storageProvider === 'google_drive' && (
                      <div className={`absolute ${item.associationSeals && item.associationSeals.length > 0 ? 'bottom-14 left-3.5' : 'top-3.5 left-3.5'} z-30 pointer-events-none`}>
                        <GoogleDriveLogo className={viewMode === 'dense' ? 'w-[14px] h-[14px] opacity-75' : 'w-[17px] h-[17px] opacity-75'} />
                      </div>
                    )}
                    {/* Overlaid Association Seals on Gallery Card */}
                    {item.associationSeals && item.associationSeals.length > 0 && (
                      <div className="absolute top-3 left-3 z-30 flex flex-wrap gap-1.5 max-w-[70%] pointer-events-none">
                        {item.associationSeals.map((seal: any, idx: number) => {
                          const resolvedLogo = getAssociationSealLogoUrl(seal.id || seal.name, seal.iconUrl);
                          return (
                            <div 
                              key={seal.id || idx}
                              className={`px-2 py-0.5 rounded-full bg-black/60 backdrop-blur-md border border-white/20 text-white flex items-center gap-1 shadow-md ${
                                viewMode === 'dense' ? 'text-[8px]' : 'text-[9px]'
                              }`}
                            >
                              {resolvedLogo ? (
                                <img src={resolvedLogo} alt={seal.name} className="w-3.5 h-3.5 rounded object-contain shrink-0" />
                              ) : (
                                <Award className="w-2.5 h-2.5 text-amber-400 shrink-0" />
                              )}
                              <span className="font-bold truncate max-w-[80px]">{seal.name}</span>
                              {seal.badgeText && viewMode !== 'dense' && (
                                <span className="text-[7.5px] uppercase tracking-wider text-[#FF9E80] font-extrabold truncate max-w-[50px]">
                                  · {seal.badgeText}
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity z-10 pointer-events-none" />
                    {!isReorderMode && (
                    <div className="absolute top-4 right-4 z-30 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-all translate-y-[-10px] group-hover:translate-y-0 duration-300">
                      {item.parentId && (
                        <button 
                          onClick={(e) => handleMoveToRoot(e, item.id)}
                          className="p-2 bg-white/90 backdrop-blur-md hover:bg-orange-50 text-gray-700 hover:text-[#D05634] rounded-full shadow-lg transition-all hover:scale-110"
                          title="Mover de Volta para o Início (Raiz)"
                        >
                          <FolderUp className="w-4 h-4" />
                        </button>
                      )}
                      <button 
                        onClick={(e) => { e.stopPropagation(); setCurrentCollectionId(item.id); setActiveTab('editor'); }}
                        className="p-2 bg-white/90 backdrop-blur-md hover:bg-[#FFF0EB] text-gray-700 hover:text-[#D05634] rounded-full shadow-lg transition-all hover:scale-110"
                        title="Editar Coleção"
                      >
                        <Settings className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={(e) => { e.stopPropagation(); setItemToDelete(item); }}
                        className="p-2 bg-white/90 backdrop-blur-md hover:bg-red-50 text-gray-700 hover:text-red-500 rounded-full shadow-lg transition-all hover:scale-110"
                        title="Excluir Coleção"
                      >
                        <Trash className="w-4 h-4" />
                      </button>
                    </div>
                    )}
                    {(() => {
                      const coverUrl = getSafeImageCoverUrl(item);
                      const fallbackVideo = !coverUrl && Array.isArray(item.media) ? item.media.find((u: string) => isVideoUrl(u, item.mediaMetadata)) : null;
                      const grainOverlay = item?.coverGrainEnabled ? (
                        <div
                          className="absolute inset-0 pointer-events-none mix-blend-overlay z-10"
                          style={{
                            backgroundImage: FILM_GRAIN_SVG_URI,
                            opacity: Math.min(0.45, Math.max(0.04, ((Number(item?.coverGrainIntensity) || 32) / 100) * 0.42)),
                          }}
                        />
                      ) : null;
                      if (coverUrl) {
                        return (
                          <>
                            <CachedCoverImage
                              cacheKey={`col_${item.id}`}
                              src={coverUrl}
                              alt={item.title}
                              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 pointer-events-none"
                              style={{ objectPosition: `${item?.coverPositionX ?? 50}% ${item?.coverPositionY ?? 50}%` }}
                            />
                            {grainOverlay}
                          </>
                        );
                      }
                      if (fallbackVideo) {
                        return (
                          <>
                            <video
                              src={`${fallbackVideo}#t=0.4`}
                              preload="metadata"
                              muted
                              playsInline
                              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 pointer-events-none"
                            />
                            {grainOverlay}
                          </>
                        );
                      }
                      return (
                        <div className="w-full h-full flex items-center justify-center bg-gray-50 pointer-events-none">
                          <ImageIcon className={viewMode === 'dense' ? "w-8 h-8 text-gray-200" : "w-14 h-14 text-gray-200"} />
                        </div>
                      );
                    })()}
                    <div className={`absolute ${viewMode === 'dense' ? 'bottom-2 left-2 right-2' : 'bottom-4 left-4 right-4'} z-20 translate-y-4 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300`}>
                      <a 
                        href={`${window.location.origin}/?gallery=${item.slug || item.id || item.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`bg-white/90 backdrop-blur-md ${viewMode === 'dense' ? 'px-2 py-1' : 'px-4 py-2'} rounded-xl flex items-center justify-between shadow-lg hover:bg-white transition-colors cursor-pointer`}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (item.storeEnabled && !isGalleryPaymentConfigured(item, userProfile)) {
                            e.preventDefault();
                            setPaymentWarningCollection(item);
                          }
                        }}
                      >
                        <span className={`${viewMode === 'dense' ? 'text-[8px]' : 'text-[10px]'} font-bold text-gray-900 uppercase text-center flex-1`}>Ver Galeria</span>
                        <ExternalLink className={`${viewMode === 'dense' ? 'w-3 h-3' : 'w-3.5 h-3.5'} text-[#D05634] ml-1`} />
                      </a>
                    </div>
                  </div>
                  <div className="px-1">
                    {editingCardId === String(item.id) ? (
                      <div
                        className="flex items-center gap-1 mb-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="text"
                          autoFocus
                          value={editingCardTitle}
                          onChange={(e) => setEditingCardTitle(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              commitCardTitleEdit(item);
                            } else if (e.key === 'Escape') {
                              e.preventDefault();
                              setEditingCardId(null);
                            }
                          }}
                          onBlur={() => commitCardTitleEdit(item)}
                          className={`w-full font-bold text-gray-900 bg-white border border-[#D05634] rounded-md px-2 py-0.5 focus:outline-none focus:ring-2 focus:ring-[#D05634]/20 ${viewMode === 'dense' ? 'text-xs' : 'text-sm'}`}
                        />
                        <button
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            commitCardTitleEdit(item);
                          }}
                          className="p-1 text-emerald-600 hover:bg-emerald-50 rounded shrink-0"
                          title="Salvar título"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5 mb-1 group/title">
                        <h3 className={`font-bold text-gray-900 leading-tight group-hover:text-[#D05634] transition-colors truncate ${viewMode === 'dense' ? 'text-sm' : 'text-lg'}`}>
                          {item.title}
                        </h3>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingCardId(String(item.id));
                            setEditingCardTitle(item.title || '');
                          }}
                          className="p-1 text-gray-400 hover:text-[#D05634] hover:bg-gray-100 rounded opacity-60 sm:opacity-0 sm:group-hover:opacity-100 group-hover/title:opacity-100 transition-opacity shrink-0 cursor-pointer"
                          title="Alterar título da galeria"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                    <div className="flex items-center justify-between">
                      <div className="flex flex-col">
                        <span className="text-gray-400 font-medium text-[10px]">Publicado:</span>
                        <span className={`text-gray-500 font-medium leading-none ${viewMode === 'dense' ? 'text-[10px]' : 'text-xs'}`}>{item.date}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`font-bold uppercase tracking-wider flex items-center gap-1 ${viewMode === 'dense' ? 'text-[8px]' : 'text-[10px]'} ${item.status === 'Rascunho' ? 'text-amber-500' : 'text-emerald-500'}`}>
                          <span className={`rounded-full ${viewMode === 'dense' ? 'w-1 h-1' : 'w-1.5 h-1.5'} ${item.status === 'Rascunho' ? 'bg-amber-500' : 'bg-emerald-500'}`}></span>
                          {item.status}
                        </span>
                        {(item.storeEnabled || (item.tags && item.tags.includes("Loja"))) && (
                          <span className={`bg-[#22C55E] text-white rounded-full font-bold uppercase tracking-wide ${viewMode === 'dense' ? 'px-1.5 py-0.5 text-[8px]' : 'px-2.5 py-1 text-[9px]'}`}>Loja</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
            );
          })
        )}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 z-[1000] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="flex justify-between items-center px-6 pt-5 pb-2 shrink-0">
              <div>
                <h2 className="text-xl font-bold text-gray-900">Nova Galeria</h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Escolha onde suas fotos e vídeos ficarão armazenados.
                </p>
              </div>
              <button 
                onClick={resetNewGalleryModal} 
                className="text-gray-400 hover:text-gray-600 rounded-full p-1 hover:bg-gray-100 transition-colors cursor-pointer"
                title="Fechar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-6 pb-5 pt-1 overflow-y-auto flex-1 space-y-3">
              {/* Storage Source Selector (compact, summarized, Drive on left & Frame+ on right) */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setNewGallerySource('google_drive');
                    setDriveModalError(null);
                  }}
                  className={`flex items-center justify-between gap-2 text-left px-3 py-2.5 rounded-xl border-2 transition-all cursor-pointer ${
                    newGallerySource === 'google_drive'
                      ? 'border-[#D05634] bg-[#FFF8F5] shadow-2xs'
                      : 'border-gray-200 hover:border-gray-300 bg-white'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-white border border-gray-200 flex items-center justify-center shrink-0">
                      <GoogleDriveLogo className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold text-xs sm:text-sm text-gray-900 truncate">Google Drive</div>
                      <div className="text-[11px] text-gray-500 truncate">Usar seu Drive</div>
                    </div>
                  </div>
                  {newGallerySource === 'google_drive' && (
                    <span className="w-4 h-4 rounded-full bg-[#D05634] text-white flex items-center justify-center shrink-0">
                      <Check className="w-2.5 h-2.5" strokeWidth={3} />
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setNewGallerySource('frame');
                    setDriveModalError(null);
                  }}
                  className={`flex items-center justify-between gap-2 text-left px-3 py-2.5 rounded-xl border-2 transition-all cursor-pointer ${
                    newGallerySource === 'frame'
                      ? 'border-[#D05634] bg-[#FFF8F5] shadow-2xs'
                      : 'border-gray-200 hover:border-gray-300 bg-white'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${newGallerySource === 'frame' ? 'bg-[#D05634] text-white' : 'bg-gray-100 text-gray-600'}`}>
                      <ImageIcon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold text-xs sm:text-sm text-gray-900 truncate">Fora do Drive</div>
                      <div className="text-[11px] text-gray-500 truncate">Nuvem Frame+</div>
                    </div>
                  </div>
                  {newGallerySource === 'frame' && (
                    <span className="w-4 h-4 rounded-full bg-[#D05634] text-white flex items-center justify-center shrink-0">
                      <Check className="w-2.5 h-2.5" strokeWidth={3} />
                    </span>
                  )}
                </button>
              </div>

              {newGallerySource === 'google_drive' && (
                <GoogleDriveFolderBrowser
                  selectedItems={drivePreviewItems}
                  onChangeItems={(items) => {
                    setDrivePreviewItems(items);
                    setDriveModalError(null);
                  }}
                  selectedFolder={selectedDriveFolder}
                  onSelectFolder={(folder) => {
                    setSelectedDriveFolder(folder);
                    setDriveModalError(null);
                  }}
                  folderMode={driveFolderMode}
                  onChangeFolderMode={(mode) => {
                    setDriveFolderMode(mode);
                    setDriveModalError(null);
                  }}
                  galleryName={newGalleryName}
                  includeSubfolders={driveIncludeSubfolders}
                  onChangeIncludeSubfolders={setDriveIncludeSubfolders}
                  onSuggestedGalleryName={(suggested) => {
                    if (!newGalleryName.trim() && suggested) {
                      setNewGalleryName(suggested);
                    }
                  }}
                />
              )}

              {driveModalError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-red-500" />
                  <span>{driveModalError}</span>
                </div>
              )}
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nome da Galeria <span className="text-red-500">*</span>
                  </label>
                  <input 
                    type="text" 
                    value={newGalleryName}
                    onChange={(e) => setNewGalleryName(e.target.value)}
                    placeholder={newGallerySource === 'google_drive' ? 'Ex: Nicole e Rafael' : 'Ex: Casamento da Maria e João'} 
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#D05634]/20 focus:border-[#D05634]" 
                  />
                </div>

                {/* Mandatory Exclusive Gallery Link (Prefix / Link Name) */}
                <div className="p-3.5 rounded-xl border border-gray-200 bg-gray-50/70 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-sm font-semibold text-gray-800 flex items-center gap-1.5">
                      <Link className="w-3.5 h-3.5 text-[#D05634]" />
                      Link Exclusivo da Galeria <span className="text-red-500">*</span>
                    </label>
                    <span className="text-[11px] text-gray-400">Obrigatório e único</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1.2fr] items-center gap-2">
                    <div>
                      <span className="block text-[11px] font-medium text-gray-500 mb-1">Prefixo (seu estúdio)</span>
                      <input
                        type="text"
                        value={newGalleryPrefix}
                        onChange={(e) => {
                          setNewGalleryPrefix(e.target.value);
                          setDriveModalError(null);
                        }}
                        placeholder="ex: felipefotos"
                        className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#D05634]/20 focus:border-[#D05634]"
                      />
                    </div>
                    <span className="hidden sm:block text-gray-400 font-bold text-base pt-5">/</span>
                    <div>
                      <span className="block text-[11px] font-medium text-gray-500 mb-1">Nome do link</span>
                      <input
                        type="text"
                        value={newGalleryLinkName}
                        onChange={(e) => {
                          setLinkNameManuallyEdited(true);
                          setNewGalleryLinkName(e.target.value);
                          setDriveModalError(null);
                        }}
                        placeholder="ex: nicole-e-rafael"
                        className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#D05634]/20 focus:border-[#D05634]"
                      />
                    </div>
                  </div>

                  {(() => {
                    const p = normalizeGalleryLinkSegment(newGalleryPrefix);
                    const n = normalizeGalleryLinkSegment(newGalleryLinkName);
                    const previewPath = p && n ? `${p}/${n}` : `${p || 'prefixo'}/${n || 'nome-da-galeria'}`;
                    return (
                      <div className="space-y-1.5 pt-0.5">
                        <div className="text-[11px] font-mono text-gray-600 bg-white border border-gray-200 rounded-lg px-2.5 py-1.5 truncate">
                          {typeof window !== 'undefined' ? window.location.host : 'site.framepro.click'}/?gallery=
                          <span className={p && n ? 'text-[#D05634] font-semibold' : 'text-gray-400'}>{previewPath}</span>
                        </div>
                        {linkCheckState.status === 'checking' && (
                          <div className="flex items-center gap-1.5 text-[11px] text-gray-500">
                            <RefreshCw className="w-3 h-3 animate-spin" />
                            <span>Verificando disponibilidade no banco de links...</span>
                          </div>
                        )}
                        {linkCheckState.status === 'available' && (
                          <div className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-600">
                            <Check className="w-3.5 h-3.5" />
                            <span>Link disponível!</span>
                          </div>
                        )}
                        {(linkCheckState.status === 'taken' || linkCheckState.status === 'invalid') && (
                          <div className="flex items-center gap-1.5 text-[11px] font-medium text-red-600">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                            <span>{linkCheckState.reason || 'Este link já está em uso. Escolha outro.'}</span>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Descrição (Opcional)
                  </label>
                  <textarea 
                    value={newGalleryDesc}
                    onChange={(e) => setNewGalleryDesc(e.target.value)}
                    placeholder="Uma breve descrição da galeria..." 
                    rows={2} 
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#D05634]/20 focus:border-[#D05634] resize-none"
                  ></textarea>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Data de Publicação (Opcional)
                  </label>
                  <div className="relative">
                    <input 
                      type="date" 
                      value={newGalleryDate}
                      onChange={(e) => setNewGalleryDate(e.target.value)}
                      className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#D05634]/20 focus:border-[#D05634]" 
                    />
                  </div>
                </div>
              </div>
            </div>
            
            <div className="flex justify-end gap-3 p-5 border-t border-gray-100 bg-gray-50/70 shrink-0">
              <button
                type="button"
                disabled={isImportingDrive}
                onClick={resetNewGalleryModal}
                className="px-6 py-2.5 border border-gray-300 text-gray-700 rounded-full font-medium hover:bg-gray-100 transition-colors bg-white disabled:opacity-50 cursor-pointer"
              >
                Cancelar
              </button>
              <button 
                type="button"
                onClick={handleCreate}
                disabled={
                  isImportingDrive ||
                  !normalizeGalleryLinkSegment(newGalleryPrefix) ||
                  !normalizeGalleryLinkSegment(newGalleryLinkName) ||
                  linkCheckState.status !== 'available' ||
                  (newGallerySource === 'google_drive'
                    ? (driveFolderMode === 'auto' && !driveAuthState.connected) ||
                      (driveFolderMode === 'existing' && !selectedDriveFolder) ||
                      !(newGalleryName.trim() || selectedDriveFolder?.name)
                    : !newGalleryName.trim())
                }
                className="px-6 py-2.5 bg-[#D05634] text-white rounded-full font-medium hover:bg-[#b84a2b] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 cursor-pointer"
              >
                {isImportingDrive ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Importando do Drive...
                  </>
                ) : newGallerySource === 'google_drive' ? (
                  <>
                    <GoogleDriveLogo className="w-4 h-4" />
                    {drivePreviewItems.length > 0
                      ? `Importar (${drivePreviewItems.length}) e Criar Galeria`
                      : 'Criar Galeria no Drive'}
                  </>
                ) : (
                  'Criar Galeria'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      <DriveActionConfirmModal
        dialog={driveConfirmDialog}
        onClose={() => setDriveConfirmDialog(null)}
      />

      {isFolderModalOpen && (
        <div className="fixed inset-0 bg-black/60 z-[1000] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl">
            <div className="flex justify-between items-center p-6 pb-2">
              <h2 className="text-xl font-bold text-gray-900">Nova Pasta</h2>
              <button 
                onClick={() => setIsFolderModalOpen(false)} 
                className="text-gray-400 hover:text-gray-600 rounded-full p-1 hover:bg-gray-100 transition-colors"
                title="Fechar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="px-6 pb-6 pt-2">
              <p className="text-sm text-gray-500 mb-6">
                Crie uma pasta para organizar suas galerias.
              </p>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nome da Pasta <span className="text-red-500">*</span>
                  </label>
                  <input 
                    type="text" 
                    value={newFolderName}
                    onChange={(e) => setNewFolderName(e.target.value)}
                    placeholder="Ex: Casamentos 2026" 
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#D05634]/20 focus:border-[#D05634]" 
                  />
                </div>
              </div>
            </div>
            
            <div className="flex justify-end gap-3 p-6 pt-4 border-t border-gray-100 bg-gray-50/50">
              <button onClick={() => setIsFolderModalOpen(false)} className="px-6 py-2.5 border border-gray-300 text-gray-700 rounded-full font-medium hover:bg-gray-100 transition-colors bg-white">
                Cancelar
              </button>
              <button 
                onClick={handleCreateFolder}
                disabled={!newFolderName.trim()}
                className="px-6 py-2.5 bg-[#D05634] text-white rounded-full font-medium hover:bg-[#b84a2b] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Criar Pasta
              </button>
            </div>
          </div>
        </div>
      )}

      {folderCoverModalOpen && selectedFolderForCover && (
        <FolderCoverEditorModal
          folder={selectedFolderForCover}
          allCollections={collections}
          user={user}
          userProfile={userProfile}
          onClose={() => {
            setFolderCoverModalOpen(false);
            setSelectedFolderForCover(null);
          }}
          onSave={async (folderId: string, patch: FolderCoverPatch) => {
            setCollections((prev: any[]) =>
              prev.map((c) => (c.id?.toString() === folderId ? { ...c, ...patch } : c))
            );
            if (user) {
              const ownerEmail = (userProfile?.email || user?.email || '').toLowerCase().trim();
              const res = await fetch('/api/collections', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  ...(ownerEmail ? { 'x-user-email': ownerEmail } : {}),
                  ...(user?.uid ? { 'x-user-id': user.uid } : {}),
                },
                body: JSON.stringify({
                  id: folderId,
                  ...patch,
                  ownerId: selectedFolderForCover.ownerId || user?.uid,
                  ...(ownerEmail ? { ownerEmail } : {}),
                  __partialUpdate: true,
                }),
                keepalive: true,
              });
              if (!res.ok) {
                throw new Error('Não foi possível salvar as alterações da capa da pasta.');
              }
            }
          }}
        />
      )}

      {/* Custom Delete Confirmation Modal */}
      {itemToDelete && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[2000] flex items-center justify-center p-4">
          <div className="bg-white rounded-[2rem] w-full max-w-md shadow-2xl animate-in zoom-in-95 duration-300 overflow-hidden">
            <div className="p-8 text-center text-gray-900">
              <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-6">
                <Trash className="w-10 h-10 text-red-500" />
              </div>
              <h3 className="text-2xl font-bold mb-4">
                {itemToDelete.type === 'folder' 
                  ? "Gostaria mesmo de deletar essa pasta?" 
                  : "Gostaria mesmo de deletar essa coleçao?"}
              </h3>
              <p className="text-gray-500 leading-relaxed">
                {itemToDelete.type === 'folder'
                  ? `A pasta "${itemToDelete.title}" e tudo o que estiver dentro dela será removido permanentemente.`
                  : itemToDelete.storageProvider === 'google_drive'
                    ? `A galeria "${itemToDelete.title}" será removida apenas do painel Frame+. Suas fotos originais na pasta "${itemToDelete.driveFolderName || 'Google Drive'}" permanecerão intactas no Google Drive.`
                    : `A coleção "${itemToDelete.title}" e todas as suas fotos serão removidas permanentemente.`}
              </p>
            </div>
            <div className="p-6 bg-gray-50 flex gap-4">
              <button 
                onClick={() => setItemToDelete(null)}
                className="flex-1 px-6 py-4 rounded-2xl font-bold text-gray-600 bg-white border border-gray-200 hover:bg-gray-50 transition-all text-lg"
              >
                Não
              </button>
              <button 
                onClick={() => {
                  executeDelete(itemToDelete.id);
                  setItemToDelete(null);
                }}
                className="flex-1 bg-red-500 text-white px-6 py-4 rounded-2xl font-bold hover:bg-red-600 transition-all shadow-lg shadow-red-500/20 text-lg"
              >
                Sim
              </button>
            </div>
          </div>
        </div>
      )}
      {deleteErrorMessage && (
        <div className="fixed bottom-6 right-6 z-[110] max-w-sm rounded-2xl bg-red-600 text-white px-5 py-3.5 shadow-2xl flex items-center gap-3 text-sm font-semibold">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <span>{deleteErrorMessage}</span>
          <button
            type="button"
            onClick={() => setDeleteErrorMessage(null)}
            className="ml-auto text-white/80 hover:text-white"
            aria-label="Fechar aviso"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
      {paymentWarningCollection && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[120] flex items-center justify-center p-4" onClick={() => setPaymentWarningCollection(null)}>
          <div className="bg-white rounded-3xl max-w-md w-full p-7 shadow-2xl border border-red-100 text-center space-y-5" onClick={(e) => e.stopPropagation()}>
            <div className="w-16 h-16 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-8 h-8" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-gray-900">Configure a parte de pagamento</h3>
              <p className="text-sm text-gray-600 mt-2 leading-relaxed">
                A loja da galeria <strong>{paymentWarningCollection.title}</strong> está ativada, mas nenhum método de pagamento (Chave PIX ou Cartão) foi configurado ainda. Configure o pagamento antes de abrir ou enviar a galeria.
              </p>
            </div>
            <div className="flex gap-3 pt-1">
              <button
                type="button"
                onClick={() => setPaymentWarningCollection(null)}
                className="flex-1 py-3 rounded-xl border border-gray-200 text-gray-600 text-xs font-bold uppercase tracking-wider hover:bg-gray-50 cursor-pointer"
              >
                Fechar
              </button>
              <button
                type="button"
                onClick={() => {
                  setCurrentCollectionId(paymentWarningCollection.id);
                  setPaymentWarningCollection(null);
                  setActiveTab('editor');
                }}
                className="flex-[1.5] py-3 rounded-xl bg-[#D05634] hover:bg-[#b84a2b] text-white text-xs font-bold uppercase tracking-wider shadow-lg shadow-[#D05634]/20 cursor-pointer"
              >
                Configurar Pagamento
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

type CoverExtraTextItem = {
  id: string;
  text: string;
  fontFamily?: string;
  sizeDesktop: number;
  sizeMobile: number;
  weight?: 'light' | 'normal' | 'semibold' | 'bold';
  uppercase?: boolean;
  italic?: boolean;
};

const COVER_FONT_OPTIONS: Array<{ value: string; label: string; stack: string }> = [
  { value: 'Poppins', label: 'Poppins (Moderna)', stack: "'Poppins', sans-serif" },
  { value: 'Plus Jakarta Sans', label: 'Plus Jakarta Sans (Limpa)', stack: "'Plus Jakarta Sans', sans-serif" },
  { value: 'Raleway', label: 'Raleway (Elegante)', stack: "'Raleway', sans-serif" },
  { value: 'Montserrat', label: 'Montserrat (Geométrica)', stack: "'Montserrat', sans-serif" },
  { value: 'DM Sans', label: 'DM Sans (Minimalista)', stack: "'DM Sans', sans-serif" },
  { value: 'Playfair Display', label: 'Playfair Display (Editorial)', stack: "'Playfair Display', serif" },
  { value: 'Cormorant Garamond', label: 'Cormorant Garamond (Poética)', stack: "'Cormorant Garamond', serif" },
  { value: 'Cinzel', label: 'Cinzel (Clássica Luxo)', stack: "'Cinzel', serif" },
  { value: 'Lora', label: 'Lora (Serifada)', stack: "'Lora', serif" },
  { value: 'Great Vibes', label: 'Great Vibes (Caligráfica)', stack: "'Great Vibes', cursive" },
];

function resolveCoverFontStack(fontName?: string): string {
  const found = COVER_FONT_OPTIONS.find((f) => f.value === fontName);
  return found ? found.stack : "'Poppins', sans-serif";
}

function getDefaultCoverFontSizes(coverLayout?: string) {
  switch (coverLayout) {
    case 'editorial':
      return { titleDesktop: 52, titleMobile: 32, dateDesktop: 12, dateMobile: 10 };
    case 'dividida':
      return { titleDesktop: 64, titleMobile: 32, dateDesktop: 14, dateMobile: 11 };
    case 'contorno':
      return { titleDesktop: 68, titleMobile: 30, dateDesktop: 16, dateMobile: 12 };
    case 'novela':
      return { titleDesktop: 60, titleMobile: 28, dateDesktop: 18, dateMobile: 13 };
    case 'diario':
      return { titleDesktop: 40, titleMobile: 22, dateDesktop: 13, dateMobile: 11 };
    default:
      return { titleDesktop: 52, titleMobile: 26, dateDesktop: 16, dateMobile: 12 };
  }
}

function EditorAccordionSection({
  title,
  icon,
  summary,
  isOpen,
  onToggle,
  children,
}: {
  title: string;
  icon?: React.ReactNode;
  summary?: string;
  isOpen: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="border border-gray-200 dark:border-zinc-800 rounded-xl bg-white dark:bg-zinc-900 shadow-xs overflow-hidden transition-colors">
      <button
        type="button"
        onClick={onToggle}
        className="w-full px-4 py-3.5 flex items-center justify-between gap-2 text-left hover:bg-gray-50/80 dark:hover:bg-zinc-800/60 transition-colors cursor-pointer group"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          {icon && (
            <span className={`shrink-0 transition-colors ${isOpen ? 'text-[#D05634]' : 'text-gray-400 dark:text-zinc-500 group-hover:text-[#D05634]'}`}>
              {icon}
            </span>
          )}
          <div className="min-w-0">
            <span className={`block text-xs font-bold uppercase tracking-wider transition-colors ${isOpen ? 'text-[#D05634]' : 'text-gray-800 dark:text-zinc-200 group-hover:text-[#D05634]'}`}>
              {title}
            </span>
            {summary && !isOpen && (
              <span className="block text-[11px] text-gray-400 dark:text-zinc-500 truncate mt-0.5">
                {summary}
              </span>
            )}
          </div>
        </div>
        <ChevronDown
          className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-[#D05634]' : 'text-gray-400 dark:text-zinc-500 group-hover:text-gray-700 dark:group-hover:text-zinc-300'
          }`}
        />
      </button>
      {isOpen && (
        <div className="px-4 pb-4 pt-3 border-t border-gray-100 dark:border-zinc-800 space-y-4">
          {children}
        </div>
      )}
    </div>
  );
}

type CoverHeroEffectId =
  | 'none'
  | 'parallax'
  | 'ken_burns'
  | 'scroll_zoom'
  | 'bw_to_color'
  | 'curtain_reveal'
  | 'film_grain'
  | 'blur_focus';

const COVER_HERO_EFFECT_OPTIONS: Array<{
  id: CoverHeroEffectId;
  label: string;
  desc: string;
  usesScroll?: boolean;
}> = [
  { id: 'none', label: 'Padrão', desc: 'Imagem fixa limpa sem animação' },
  { id: 'parallax', label: 'Parallax no Scroll', desc: 'Profundidade suave ao rolar para as fotos', usesScroll: true },
  { id: 'ken_burns', label: 'Ken Burns Cinema', desc: 'Zoom lento e contínuo de cinema' },
  { id: 'scroll_zoom', label: 'Zoom-Out no Scroll', desc: 'Foto aproxima e recua suavemente no scroll', usesScroll: true },
  { id: 'bw_to_color', label: 'P&B → Colorido', desc: 'Abre em preto e branco e revela cor no scroll', usesScroll: true },
  { id: 'curtain_reveal', label: 'Abertura Cortina', desc: 'Moldura editorial que expande até a borda', usesScroll: true },
  { id: 'film_grain', label: 'Filme 35mm', desc: 'Grão analógico sutil com vinheta cinematográfica' },
  { id: 'blur_focus', label: 'Desfoque no Scroll', desc: 'Foco nítido que suaviza ao descer para a galeria', usesScroll: true },
];

const FILM_GRAIN_SVG_URI =
  "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='1'/%3E%3C/svg%3E\")";

function resolveCoverVideoEmbed(rawUrl?: string | null): { type: 'iframe' | 'video'; src: string } | null {
  const clean = String(rawUrl || '').trim();
  if (!clean) return null;

  // YouTube watch / short / embed links -> autoplay muted looping background embed
  const ytMatch =
    clean.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{6,20})/) ||
    null;
  if (ytMatch?.[1]) {
    const id = ytMatch[1];
    return {
      type: 'iframe',
      src: `https://www.youtube.com/embed/${id}?autoplay=1&mute=1&loop=1&playlist=${id}&controls=0&showinfo=0&rel=0&modestbranding=1&playsinline=1&iv_load_policy=3`,
    };
  }

  // Vimeo links -> background autoplay muted loop embed
  const vimeoMatch = clean.match(/vimeo\.com\/(?:video\/)?(\d{5,15})/);
  if (vimeoMatch?.[1]) {
    return {
      type: 'iframe',
      src: `https://player.vimeo.com/video/${vimeoMatch[1]}?background=1&autoplay=1&loop=1&muted=1&byline=0&title=0&portrait=0`,
    };
  }

  return { type: 'video', src: clean };
}

function CoverHeroMedia({
  imageUrl,
  fallbackUrls = [],
  videoUrl,
  mediaType = 'image',
  fullScreen = false,
  showScrollCue = true,
  scrollCueLabel = 'Ver Galeria',
  allowAudioToggle = true,
  onScrollToGallery,
  alt,
  posX,
  posY,
  zoom = 100,
  effect = 'none',
  intensity = 'medio',
  overlayOpacity = 30,
  grainEnabled = false,
  grainIntensity = 32,
  bottomFadeMode = 'none',
  bottomFadeColor,
  bottomFadeHeight = 48,
  pageBgColor = '#FFFFFF',
  scrollCueDarkInk = false,
  scrollContainerRef,
  className = '',
  children,
}: {
  imageUrl?: string | null;
  fallbackUrls?: string[];
  videoUrl?: string | null;
  mediaType?: 'image' | 'video';
  fullScreen?: boolean;
  showScrollCue?: boolean;
  scrollCueLabel?: string;
  allowAudioToggle?: boolean;
  onScrollToGallery?: () => void;
  alt: string;
  posX: number;
  posY: number;
  zoom?: number;
  effect?: CoverHeroEffectId;
  intensity?: 'suave' | 'medio' | 'intenso';
  overlayOpacity?: number;
  grainEnabled?: boolean;
  grainIntensity?: number;
  bottomFadeMode?: CoverBottomFadeMode;
  bottomFadeColor?: string;
  bottomFadeHeight?: number;
  pageBgColor?: string;
  scrollCueDarkInk?: boolean;
  scrollContainerRef?: React.RefObject<HTMLDivElement | null>;
  className?: string;
  children?: React.ReactNode;
}) {
  const heroRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [isVideoMuted, setIsVideoMuted] = useState(true);
  const [coverFallbackIdx, setCoverFallbackIdx] = useState(0);

  const coverSources = useMemo(() => {
    const list: string[] = [];
    if (imageUrl) list.push(imageUrl);
    for (const fb of fallbackUrls) {
      if (fb && !list.includes(fb)) list.push(fb);
    }
    return list;
  }, [imageUrl, fallbackUrls]);

  useEffect(() => {
    setCoverFallbackIdx(0);
  }, [imageUrl]);

  const activeCoverSrc = coverSources[Math.min(coverFallbackIdx, Math.max(0, coverSources.length - 1))] || imageUrl || '';

  const resolvedVideo = mediaType === 'video' ? resolveCoverVideoEmbed(videoUrl) : null;
  const hasMedia = Boolean(resolvedVideo) || Boolean(activeCoverSrc);

  const isScrollEffect =
    effect === 'parallax' ||
    effect === 'scroll_zoom' ||
    effect === 'bw_to_color' ||
    effect === 'curtain_reveal' ||
    effect === 'blur_focus';

  useEffect(() => {
    const v = videoRef.current;
    if (!v || !resolvedVideo || resolvedVideo.type !== 'video') return;
    v.muted = isVideoMuted;
    const playPromise = v.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        v.muted = true;
        setIsVideoMuted(true);
        v.play().catch(() => {});
      });
    }
  }, [resolvedVideo?.src, resolvedVideo?.type, isVideoMuted]);

  useEffect(() => {
    if (!isScrollEffect) {
      setScrollProgress(0);
      return;
    }

    let rafId = 0;
    const computeProgress = () => {
      rafId = 0;
      const heroEl = heroRef.current;
      if (!heroEl) return;
      const container = scrollContainerRef?.current;
      const heroHeight = Math.max(1, heroEl.offsetHeight);
      let raw = 0;
      if (container) {
        raw = container.scrollTop / heroHeight;
      } else {
        const rect = heroEl.getBoundingClientRect();
        raw = -rect.top / heroHeight;
      }
      const clamped = Math.min(1, Math.max(0, raw));
      setScrollProgress((prev) => (Math.abs(prev - clamped) > 0.002 ? clamped : prev));
    };

    const handleScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(computeProgress);
      }
    };

    computeProgress();
    const target: EventTarget = scrollContainerRef?.current || window;
    target.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });
    return () => {
      target.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [isScrollEffect, scrollContainerRef]);

  const factor = intensity === 'suave' ? 0.65 : intensity === 'intenso' ? 1.45 : 1;
  const p = scrollProgress;

  // Compute GPU-composited media styles per selected effect + optional user zoom
  const userZoomFactor = Math.max(1, Math.min(2, Number(zoom || 100) / 100));
  const imgStyle: React.CSSProperties = {
    objectPosition: `${posX}% ${posY}%`,
    transformOrigin: `${posX}% ${posY}%`,
    ...(userZoomFactor > 1.001 ? { transform: `scale(${userZoomFactor.toFixed(3)})` } : {}),
  };
  let imgExtraClass = '';

  if (effect === 'parallax') {
    const shiftPx = p * 84 * factor;
    const baseScale = 1.12 + 0.04 * factor;
    imgStyle.transform = `translate3d(0, ${shiftPx.toFixed(1)}px, 0) scale(${baseScale.toFixed(3)})`;
    imgStyle.willChange = 'transform';
  } else if (effect === 'ken_burns') {
    imgExtraClass =
      intensity === 'suave'
        ? 'animate-ken-burns-soft'
        : intensity === 'intenso'
        ? 'animate-ken-burns-strong'
        : 'animate-ken-burns';
  } else if (effect === 'scroll_zoom') {
    const zoomScale = 1 + (1 - p) * 0.16 * factor;
    imgStyle.transform = `scale(${zoomScale.toFixed(3)})`;
    imgStyle.willChange = 'transform';
  } else if (effect === 'bw_to_color') {
    const effectiveReveal = isHovered ? Math.max(p, 0.72) : p;
    const grayPct = Math.max(0, 100 - effectiveReveal * 165 * factor);
    const contrastVal = 1 + (grayPct / 100) * 0.08;
    imgStyle.filter = `grayscale(${grayPct.toFixed(0)}%) contrast(${contrastVal.toFixed(2)})`;
    imgStyle.transition = 'filter 320ms ease-out';
  } else if (effect === 'blur_focus') {
    const blurPx = p * 9 * factor;
    const scaleVal = 1 + p * 0.07 * factor;
    imgStyle.filter = blurPx > 0.1 ? `blur(${blurPx.toFixed(1)}px)` : 'none';
    imgStyle.transform = `scale(${scaleVal.toFixed(3)})`;
    imgStyle.willChange = 'transform, filter';
  } else if (effect === 'film_grain') {
    const contrast = 1 + 0.05 * factor;
    const sepia = 0.08 * factor;
    imgStyle.filter = `contrast(${contrast.toFixed(2)}) sepia(${sepia.toFixed(2)})`;
  }

  // Curtain reveal clips outer frame gently and opens edge-to-edge on scroll
  const wrapperStyle: React.CSSProperties = {};
  if (effect === 'curtain_reveal' && hasMedia) {
    const insetPct = Math.max(0, (1 - p * 1.65) * 4.5 * factor);
    const radiusPx = Math.max(0, (1 - p * 1.65) * 22 * factor);
    wrapperStyle.clipPath = `inset(${insetPct.toFixed(2)}% ${insetPct.toFixed(2)}% round ${radiusPx.toFixed(1)}px)`;
    wrapperStyle.transition = 'clip-path 120ms linear';
  }

  const clampedOpacity = Math.min(80, Math.max(0, Number(overlayOpacity ?? 30)));
  const topAlpha = (clampedOpacity * 0.45) / 100;
  const midAlpha = (clampedOpacity * 0.85) / 100;
  const botAlpha = Math.min(0.88, (clampedOpacity * 1.45) / 100);

  return (
    <div
      ref={heroRef}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={`protected-photo-cover relative w-full overflow-hidden ${className}`}
      style={wrapperStyle}
    >
      {hasMedia ? (
        <>
          {resolvedVideo ? (
            resolvedVideo.type === 'iframe' ? (
              <div className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none bg-black">
                <iframe
                  src={resolvedVideo.src}
                  title={alt}
                  allow="autoplay; fullscreen; picture-in-picture"
                  className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 min-w-full min-h-full w-[177.78vh] h-[56.25vw] pointer-events-none border-0"
                  style={imgStyle.filter ? { filter: imgStyle.filter } : undefined}
                />
              </div>
            ) : (
              <video
                ref={videoRef}
                key={resolvedVideo.src}
                src={resolvedVideo.src}
                poster={imageUrl || undefined}
                autoPlay
                loop
                muted={isVideoMuted}
                playsInline
                preload="auto"
                className={`protected-photo-surface w-full h-full object-cover ${imgExtraClass}`}
                style={imgStyle}
              />
            )
          ) : activeCoverSrc ? (
            <img
              src={activeCoverSrc}
              alt={alt}
              loading="eager"
              decoding="async"
              fetchPriority="high"
              className={`protected-photo-surface w-full h-full object-cover ${imgExtraClass}`}
              style={imgStyle}
              referrerPolicy="no-referrer"
              onError={() => {
                if (coverFallbackIdx < coverSources.length - 1) {
                  setCoverFallbackIdx((prev) => prev + 1);
                }
              }}
            />
          ) : null}

          {/* Customizable dark gradient scrim for reliable text contrast */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: `linear-gradient(to bottom, rgba(0,0,0,${topAlpha.toFixed(2)}) 0%, rgba(0,0,0,${midAlpha.toFixed(2)}) 50%, rgba(0,0,0,${botAlpha.toFixed(2)}) 100%)`,
            }}
          />

          {/* 35mm Analog Film Grain (standalone toggle OR film_grain preset) */}
          {(grainEnabled || effect === 'film_grain') && (
            <>
              <div
                className="absolute inset-0 pointer-events-none mix-blend-overlay"
                style={{
                  backgroundImage: FILM_GRAIN_SVG_URI,
                  opacity: grainEnabled
                    ? Math.min(0.45, Math.max(0.04, (grainIntensity / 100) * 0.42))
                    : Math.min(0.32, 0.14 * factor),
                }}
              />
              {effect === 'film_grain' && (
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background: `radial-gradient(circle at center, transparent 48%, rgba(0,0,0,${Math.min(0.68, 0.36 * factor).toFixed(2)}) 100%)`,
                  }}
                />
              )}
            </>
          )}

          {/* Silky Bottom Fade Gradient dissolving smoothly into gallery background / chosen color */}
          {(() => {
            const resolvedHex = resolveCoverBottomFadeColor({
              mode: bottomFadeMode,
              customColor: bottomFadeColor,
              pageBgColor,
            });
            if (!resolvedHex) return null;
            const hPct = Math.min(85, Math.max(15, Number(bottomFadeHeight ?? 48)));
            return (
              <div
                aria-hidden="true"
                className="absolute inset-x-0 -bottom-[1px] pointer-events-none z-10"
                style={{
                  height: `${hPct}%`,
                  background: buildCoverBottomFadeGradient(resolvedHex),
                }}
              />
            );
          })()}
        </>
      ) : null}

      {children}

      {/* Discrete Audio Mute/Unmute Toggle for Direct HTML5 Video Covers */}
      {resolvedVideo?.type === 'video' && allowAudioToggle && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setIsVideoMuted((prev) => !prev);
          }}
          title={isVideoMuted ? 'Ativar som do vídeo' : 'Silenciar vídeo'}
          className="absolute bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-black/40 hover:bg-black/60 text-white backdrop-blur-md border border-white/25 flex items-center justify-center transition-all cursor-pointer shadow-lg"
        >
          {isVideoMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
      )}

      {/* Full Screen Scroll-to-Gallery Presentation Cue */}
      {fullScreen && showScrollCue && hasMedia && (() => {
        const resolvedFadeHex = resolveCoverBottomFadeColor({
          mode: bottomFadeMode,
          customColor: bottomFadeColor,
          pageBgColor,
        });
        const useDarkCue = scrollCueDarkInk || isLightHexColor(resolvedFadeHex);
        return (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onScrollToGallery?.();
            }}
            className={`absolute bottom-6 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-1.5 group cursor-pointer transition-all ${
              useDarkCue ? 'text-zinc-800 hover:text-black' : 'text-white/90 hover:text-white'
            }`}
          >
            {scrollCueLabel?.trim() && (
              <span
                className={`px-4 py-1.5 rounded-full backdrop-blur-md border text-[11px] font-semibold uppercase tracking-[0.2em] transition-colors ${
                  useDarkCue
                    ? 'bg-white/75 group-hover:bg-white border-zinc-900/15 shadow-sm'
                    : 'bg-black/30 group-hover:bg-black/50 border-white/25 shadow-md'
                }`}
              >
                {scrollCueLabel.trim()}
              </span>
            )}
            <ChevronDown className="w-5 h-5 opacity-85 animate-bounce" />
          </button>
        );
      })()}
    </div>
  );
}

function EditorView({ 
  setActiveTab, 
  collection,
  onUpdateCollection,
  userProfile,
  storageInfo,
  lowResJob,
  onStartLowResJob,
  onCancelLowResJob,
}: { 
  key?: React.Key;
  setActiveTab: (t: string) => void;
  collection: any;
  onUpdateCollection: (id: number | string, updates: any) => void;
  userProfile?: any;
  storageInfo?: StorageInfo;
  lowResJob?: DriveLowResJobStatus | null;
  onStartLowResJob?: (col: any) => Promise<void>;
  onCancelLowResJob?: (collectionId: string) => Promise<void>;
}) {
  const getThemeVars = (themeId?: string) => {
    const theme = themeId || collection?.theme || 'light';
    switch (theme) {
      case 'gold': return { bg: '#FCF8F2', text: '#242424', primary: '#C5A059', isDark: false };
      case 'rose': return { bg: '#FFF5F5', text: '#4A3131', primary: '#B06D6D', isDark: false };
      case 'terracotta': return { bg: '#FFF2EE', text: '#3E2723', primary: '#D05634', isDark: false };
      case 'sand': return { bg: '#F8F5F0', text: '#4A4A4A', primary: '#C2B280', isDark: false };
      case 'olive': return { bg: '#F2F4F0', text: '#2F3E2F', primary: '#708238', isDark: false };
      case 'agave': return { bg: '#F0F4F4', text: '#2C3E50', primary: '#82A3A1', isDark: false };
      case 'sea': return { bg: '#F0F4F8', text: '#1E3A5F', primary: '#4682B4', isDark: false };
      case 'dark': return { bg: '#121212', text: '#FFFFFF', primary: '#FFFFFF', isDark: true };
      case 'light':
      default: return { bg: '#FFFFFF', text: '#111827', primary: '#111827', isDark: false };
    }
  };

  const previewTheme = getThemeVars();
  const [media, setMedia] = useState<string[]>(collection?.media || []);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStatusText, setUploadStatusText] = useState('Enviando arquivos...');
  const [uploadErrorMessage, setUploadErrorMessage] = useState<string | null>(null);
  const [currentFileIndex, setCurrentFileIndex] = useState(0);
  const [uploadQueue, setUploadQueue] = useState<File[]>([]);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('Mídia enviada com sucesso');
  const [draggedMediaIndex, setDraggedMediaIndex] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const uploadCancelledRef = useRef(false);
  const activeUploadAbortRef = useRef<(() => void) | null>(null);
  const lastUpdateRef = useRef<string>(JSON.stringify(collection?.media || []));
  const [isSortMenuOpen, setIsSortMenuOpen] = useState(false);
  const [currentSort, setCurrentSort] = useState<string>(collection?.mediaSort || 'Ordem Manual');
  const [isSortingMedia, setIsSortingMedia] = useState(false);
  const sortMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setCurrentSort(collection?.mediaSort || 'Ordem Manual');
  }, [collection?.id, collection?.mediaSort]);
  const [selectedClientDetails, setSelectedClientDetails] = useState<any | null>(null);
  const [showAuditDashboard, setShowAuditDashboard] = useState(false);
  const [isR2Configured, setIsR2Configured] = useState<boolean | null>(null);
  const isDriveGallery = Boolean(collection?.storageProvider === 'google_drive' && collection?.driveFolderId);
  const [driveAuthState, setDriveAuthState] = useState<{
    connected: boolean;
    account: DriveAccountInfo | null;
  }>({ connected: false, account: null });
  const [isSyncingDrive, setIsSyncingDrive] = useState(false);
  const [isImportingMoreDrive, setIsImportingMoreDrive] = useState(false);
  const [editorDriveConfirm, setEditorDriveConfirm] = useState<DriveConfirmDialogState | null>(null);
  const [editorPermissionModal, setEditorPermissionModal] = useState<DrivePermissionModalState | null>(null);

  // Inline gallery title editing state (Image 1)
  const [isEditingHeaderTitle, setIsEditingHeaderTitle] = useState(false);
  const [headerTitleDraft, setHeaderTitleDraft] = useState(collection?.title || '');

  useEffect(() => {
    setHeaderTitleDraft(collection?.title || '');
    setIsEditingHeaderTitle(false);
  }, [collection?.id, collection?.title]);

  const commitHeaderTitleEdit = () => {
    const trimmed = headerTitleDraft.trim();
    setIsEditingHeaderTitle(false);
    if (!trimmed || trimmed === collection?.title || !collection?.id) {
      setHeaderTitleDraft(collection?.title || '');
      return;
    }
    onUpdateCollection(collection.id, { title: trimmed });
  };

  // Editable gallery link state (Privacy tab -> frees old link when renamed)
  const initialLinkParts = useMemo(() => splitGalleryLinkParts(collection), [collection?.id, collection?.slug, collection?.linkPrefix, collection?.linkName]);
  const [editLinkPrefix, setEditLinkPrefix] = useState(initialLinkParts.prefix);
  const [editLinkName, setEditLinkName] = useState(initialLinkParts.name);
  const [editLinkCheck, setEditLinkCheck] = useState<{
    status: 'idle' | 'checking' | 'available' | 'taken' | 'unchanged';
    normalizedLink: string;
    reason: string | null;
  }>({ status: 'unchanged', normalizedLink: collection?.slug || '', reason: null });
  const [isSavingLink, setIsSavingLink] = useState(false);
  const [copiedGalleryLink, setCopiedGalleryLink] = useState(false);

  useEffect(() => {
    setEditLinkPrefix(initialLinkParts.prefix);
    setEditLinkName(initialLinkParts.name);
  }, [initialLinkParts.prefix, initialLinkParts.name]);

  const [editorTab, setEditorTab] = useState<'midia' | 'videos' | 'design' | 'layout' | 'loja' | 'aparencia' | 'privacidade' | 'download' | 'album' | 'slideshow' | 'rostos'>('midia');
  const [showPaymentWarningModal, setShowPaymentWarningModal] = useState(false);
  const [requestedLojaTab, setRequestedLojaTab] = useState<'geral' | 'marca' | 'escolhas' | 'historico' | 'config' | undefined>(undefined);
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');
  const previewIframeRef = useRef<HTMLIFrameElement | null>(null);
  const previewStageRef = useRef<HTMLDivElement | null>(null);
  const [previewStageSize, setPreviewStageSize] = useState<{ width: number; height: number }>({ width: 960, height: 760 });
  const [previewIframeReady, setPreviewIframeReady] = useState(false);
  const [livePreviewFaceIndex, setLivePreviewFaceIndex] = useState<GalleryFaceIndex | null | undefined>(undefined);
  const coverVideoInputRef = useRef<HTMLInputElement | null>(null);

  // Measure the right preview stage so Desktop replica fits 1280px PC viewport crisply and flush to bottom
  useEffect(() => {
    const el = previewStageRef.current;
    if (!el) return;
    const update = () => {
      setPreviewStageSize({ width: el.clientWidth || 960, height: el.clientHeight || 760 });
    };
    update();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(update);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', update, { passive: true });
    return () => window.removeEventListener('resize', update);
  }, [editorTab, previewDevice]);

  const sendLivePreviewPayload = useCallback(() => {
    const win = previewIframeRef.current?.contentWindow;
    if (!win || !collection) return;
    try {
      win.postMessage(
        {
          type: 'FRAMEPLUS_PREVIEW_SYNC',
          collection: { ...collection, media },
          ownerProfile: userProfile || null,
          faceIndexOverride: livePreviewFaceIndex,
        },
        window.location.origin
      );
    } catch {}
  }, [collection, media, userProfile, livePreviewFaceIndex]);

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin) return;
      if (e.data?.type === 'FRAMEPLUS_PREVIEW_READY') {
        setPreviewIframeReady(true);
        sendLivePreviewPayload();
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [sendLivePreviewPayload]);

  useEffect(() => {
    if (previewIframeReady) {
      sendLivePreviewPayload();
    }
  }, [previewIframeReady, sendLivePreviewPayload]);

  // Reset faceIndexOverride when switching to a different collection
  useEffect(() => {
    setLivePreviewFaceIndex(undefined);
  }, [collection?.id]);
  const [coverVideoUploading, setCoverVideoUploading] = useState(false);
  const [coverVideoUploadProgress, setCoverVideoUploadProgress] = useState(0);
  const [coverVideoError, setCoverVideoError] = useState<string | null>(null);
  const [openDesignSections, setOpenDesignSections] = useState<Record<string, boolean>>({ cover_image: true });
  const toggleDesignSection = (sectionKey: string) => {
    setOpenDesignSections((prev) => ({ ...prev, [sectionKey]: !prev[sectionKey] }));
  };

  const collectionVideoItems = useMemo(() => {
    const meta = Array.isArray(collection?.mediaMetadata) ? collection.mediaMetadata : [];
    return (media || []).filter((u) => isVideoUrl(u, meta));
  }, [media, collection?.mediaMetadata]);

  const handleCoverVideoFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !collection?.id) return;
    setCoverVideoError(null);
    setCoverVideoUploading(true);
    setCoverVideoUploadProgress(2);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const uploaded = await uploadFileWithProgress('/api/upload', formData, (pct) => {
        setCoverVideoUploadProgress(pct);
      });
      const uploadedUrl = uploaded?.url;
      if (!uploadedUrl) {
        throw new Error('Não foi possível obter a URL do vídeo enviado.');
      }

      // Extract a clean poster frame if the collection does not yet have a cover image
      let extractedPosterUrl: string | undefined;
      if (!collection?.image) {
        try {
          const thumbInfo = await extractVideoThumbnail(file);
          if (thumbInfo.thumbnailFile) {
            const posterForm = new FormData();
            posterForm.append('file', thumbInfo.thumbnailFile);
            const posterRes = await uploadFileWithProgress('/api/upload', posterForm);
            if (posterRes?.url) extractedPosterUrl = posterRes.url;
          }
        } catch {}
      }

      onUpdateCollection(collection.id, {
        coverMediaType: 'video',
        coverVideoUrl: uploadedUrl,
        ...(extractedPosterUrl ? { image: extractedPosterUrl } : {}),
      });
      setToastMessage('Vídeo de capa enviado com sucesso');
      setShowToast(true);
      setTimeout(() => setShowToast(false), 3000);
    } catch (err: any) {
      if (err?.message !== 'UPLOAD_CANCELLED') {
        setCoverVideoError(err?.message || 'Erro ao enviar vídeo de capa.');
      }
    } finally {
      setCoverVideoUploading(false);
      setCoverVideoUploadProgress(0);
      if (coverVideoInputRef.current) coverVideoInputRef.current.value = '';
    }
  };

  const coverDefaults = getDefaultCoverFontSizes(collection?.coverLayout);
  const resolvedCoverFont = collection?.coverFontFamily || 'Poppins';
  const resolvedTitleFont = collection?.coverTitleFont || resolvedCoverFont;
  const resolvedDateFont = collection?.coverDateFont || resolvedCoverFont;
  const resolvedTitleSizeDesktop = typeof collection?.coverTitleSizeDesktop === 'number' ? collection.coverTitleSizeDesktop : coverDefaults.titleDesktop;
  const resolvedTitleSizeMobile = typeof collection?.coverTitleSizeMobile === 'number' ? collection.coverTitleSizeMobile : coverDefaults.titleMobile;
  const resolvedDateSizeDesktop = typeof collection?.coverDateSizeDesktop === 'number' ? collection.coverDateSizeDesktop : coverDefaults.dateDesktop;
  const resolvedDateSizeMobile = typeof collection?.coverDateSizeMobile === 'number' ? collection.coverDateSizeMobile : coverDefaults.dateMobile;
  const coverExtraTexts: CoverExtraTextItem[] = Array.isArray(collection?.coverExtraTexts) ? collection.coverExtraTexts : [];

  const handleAddCoverExtraText = () => {
    const newItem: CoverExtraTextItem = {
      id: `txt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      text: 'Novo texto na capa',
      fontFamily: '',
      sizeDesktop: 18,
      sizeMobile: 13,
      weight: 'normal',
      uppercase: false,
      italic: false,
    };
    onUpdateCollection(collection.id, { coverExtraTexts: [...coverExtraTexts, newItem] });
  };

  const handleUpdateCoverExtraText = (textId: string, patch: Partial<CoverExtraTextItem>) => {
    const updated = coverExtraTexts.map((t) => (t.id === textId ? { ...t, ...patch } : t));
    onUpdateCollection(collection.id, { coverExtraTexts: updated });
  };

  const handleDeleteCoverExtraText = (textId: string) => {
    const updated = coverExtraTexts.filter((t) => t.id !== textId);
    onUpdateCollection(collection.id, { coverExtraTexts: updated });
  };
  const [albumPriceDraft, setAlbumPriceDraft] = useState<string>(() =>
    collection?.albumPhotoPrice !== undefined && collection?.albumPhotoPrice !== null
      ? String(collection.albumPhotoPrice)
      : '20'
  );
  const [albumPriceSaved, setAlbumPriceSaved] = useState(false);

  useEffect(() => {
    setAlbumPriceDraft(
      collection?.albumPhotoPrice !== undefined && collection?.albumPhotoPrice !== null
        ? String(collection.albumPhotoPrice)
        : '20'
    );
  }, [collection?.id, collection?.albumPhotoPrice]);

  const handleSaveAlbumPrice = () => {
    if (!collection?.id) return;
    const normalized = String(albumPriceDraft).replace(',', '.').trim();
    const parsed = normalized === '' ? 0 : Math.max(0, Number(normalized));
    const finalPrice = Number.isFinite(parsed) ? parsed : 20;
    setAlbumPriceDraft(String(finalPrice));
    onUpdateCollection(collection.id, {
      albumPhotoPrice: finalPrice,
      priceUpdatedAt: new Date().toISOString(),
      __explicitPriceUpdate: true,
    });
    setAlbumPriceSaved(true);
    setToastMessage('Preço por foto no álbum salvo!');
    setShowToast(true);
    setTimeout(() => setShowToast(false), 2500);
    setTimeout(() => setAlbumPriceSaved(false), 2500);
  };

  useEffect(() => {
    if (editorTab !== 'privacidade' || !collection?.id) return;
    const p = normalizeGalleryLinkSegment(editLinkPrefix);
    const n = normalizeGalleryLinkSegment(editLinkName);
    const candidate = p && n ? `${p}/${n}` : '';
    const currentSlug = (collection?.slug || '').toLowerCase();
    if (!p || !n) {
      setEditLinkCheck({
        status: 'idle',
        normalizedLink: candidate,
        reason: 'Informe o prefixo e o nome do link.',
      });
      return;
    }
    if (candidate === currentSlug) {
      setEditLinkCheck({ status: 'unchanged', normalizedLink: candidate, reason: null });
      return;
    }

    let cancelled = false;
    setEditLinkCheck({ status: 'checking', normalizedLink: candidate, reason: null });
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/gallery-links/check?prefix=${encodeURIComponent(p)}&name=${encodeURIComponent(n)}&excludeCollectionId=${encodeURIComponent(String(collection.id))}`
        );
        const data = await res.json();
        if (cancelled) return;
        if (data?.available) {
          setEditLinkCheck({ status: 'available', normalizedLink: data.normalizedLink || candidate, reason: null });
        } else {
          setEditLinkCheck({
            status: 'taken',
            normalizedLink: data?.normalizedLink || candidate,
            reason: data?.reason || 'Este link já está em uso por outra galeria.',
          });
        }
      } catch {
        if (!cancelled) {
          setEditLinkCheck({ status: 'taken', normalizedLink: candidate, reason: 'Erro ao verificar disponibilidade.' });
        }
      }
    }, 260);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [editorTab, editLinkPrefix, editLinkName, collection?.id, collection?.slug]);

  const handleSaveGalleryLink = async () => {
    if (!collection?.id) return;
    const p = normalizeGalleryLinkSegment(editLinkPrefix);
    const n = normalizeGalleryLinkSegment(editLinkName);
    if (!p || !n) return;
    const nextSlug = `${p}/${n}`;
    setIsSavingLink(true);
    try {
      const ownerEmail = (userProfile?.email || collection?.ownerEmail || '').toLowerCase().trim();
      const actorUid = String(userProfile?.uid || collection?.ownerId || '').trim();
      const res = await fetch('/api/collections', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(ownerEmail ? { 'x-user-email': ownerEmail } : {}),
          ...(actorUid ? { 'x-user-id': actorUid } : {}),
        },
        body: JSON.stringify({
          id: String(collection.id),
          slug: nextSlug,
          linkPrefix: p,
          linkName: n,
          ...(actorUid ? { ownerId: actorUid } : {}),
          ...(ownerEmail ? { ownerEmail } : {}),
        }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        setEditLinkCheck({
          status: 'taken',
          normalizedLink: nextSlug,
          reason: payload?.error || 'Este link já está em uso por outra galeria.',
        });
        return;
      }
      onUpdateCollection(collection.id, { slug: nextSlug, linkPrefix: p, linkName: n });
      setEditLinkCheck({ status: 'unchanged', normalizedLink: nextSlug, reason: null });
      setToastMessage('Link da galeria atualizado! O link anterior foi liberado.');
      setShowToast(true);
      setTimeout(() => setShowToast(false), 3000);
    } catch {
      setEditLinkCheck({
        status: 'taken',
        normalizedLink: nextSlug,
        reason: 'Não foi possível atualizar o link. Tente novamente.',
      });
    } finally {
      setIsSavingLink(false);
    }
  };

  useEffect(() => {
    return subscribeDriveAuth(setDriveAuthState);
  }, []);

  useEffect(() => {
    // Check if Cloudflare R2 is configured and update state
    fetch('/api/health')
      .then(res => res.json())
      .then(data => {
        setIsR2Configured(!!data.r2Configured);
      })
      .catch((err) => {
        console.error('Erro ao verificar status do R2:', err);
        setIsR2Configured(false);
      });
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (sortMenuRef.current && !sortMenuRef.current.contains(event.target as Node)) {
        setIsSortMenuOpen(false);
      }
      if (floatingSelectionMenuRef.current && !floatingSelectionMenuRef.current.contains(event.target as Node)) {
        setIsFloatingSelectionMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSort = async (type: string) => {
    setCurrentSort(type);
    setIsSortMenuOpen(false);
    setSelectedMediaIndices([]);

    let resolvedMeta: any[] = Array.isArray(collection?.mediaMetadata)
      ? collection.mediaMetadata.map((m: any) => (m && typeof m === 'object' ? { ...m } : m))
      : [];
    let didHydrateMeta = false;

    // Check if any Google Drive media items are missing real filenames in mediaMetadata
    const existingNameByUrl = new Map<string, string>();
    const existingNameByDriveId = new Map<string, string>();
    for (const m of resolvedMeta) {
      if (!m || typeof m !== 'object') continue;
      const nameStr = typeof m.name === 'string' ? m.name.trim() : '';
      if (!nameStr) continue;
      if (typeof m.url === 'string' && m.url) existingNameByUrl.set(m.url, nameStr);
      const fid = m.driveFileId
        ? String(m.driveFileId)
        : typeof m.url === 'string'
          ? extractDriveFileIdFromUrl(m.url)
          : null;
      if (fid) existingNameByDriveId.set(fid, nameStr);
    }

    const missingDriveEntries = media
      .map((u) => ({ url: u, driveId: extractDriveFileIdFromUrl(u) }))
      .filter(({ url, driveId }) => {
        if (!driveId) return false;
        return !existingNameByUrl.has(url) && !existingNameByDriveId.has(driveId);
      });

    if (missingDriveEntries.length > 0 && driveAuthState.connected) {
      setIsSortingMedia(true);
      try {
        await ensureDriveAccessToken();
        const hydratedById = new Map<string, { name: string; createdTime?: string; modifiedTime?: string; mimeType?: string; size?: number }>();

        if (collection?.driveFolderId) {
          const folderItems = await listDriveFolderMedia(collection.driveFolderId).catch(() => [] as DriveMediaItem[]);
          for (const it of folderItems) {
            hydratedById.set(it.fileId, {
              name: it.name,
              createdTime: it.createdTime,
              modifiedTime: it.modifiedTime,
              mimeType: it.mimeType,
              size: it.size,
            });
          }
        }

        const stillMissingIds = missingDriveEntries
          .map((e) => e.driveId!)
          .filter((id) => !hydratedById.has(id));
        if (stillMissingIds.length > 0) {
          const fetchedMap = await fetchDriveFilesMetadataByIds(stillMissingIds);
          Object.entries(fetchedMap).forEach(([id, info]) => {
            hydratedById.set(id, info);
          });
        }

        for (const entry of missingDriveEntries) {
          const info = hydratedById.get(entry.driveId!);
          if (!info?.name) continue;
          const existingIdx = resolvedMeta.findIndex(
            (m: any) =>
              m &&
              (m.url === entry.url ||
                (m.driveFileId && String(m.driveFileId) === entry.driveId) ||
                (typeof m.url === 'string' && extractDriveFileIdFromUrl(m.url) === entry.driveId))
          );
          if (existingIdx >= 0) {
            resolvedMeta[existingIdx] = {
              ...resolvedMeta[existingIdx],
              name: info.name,
              driveFileId: entry.driveId,
              ...(info.createdTime ? { createdTime: info.createdTime } : {}),
              ...(info.modifiedTime ? { modifiedTime: info.modifiedTime } : {}),
              ...(!resolvedMeta[existingIdx].uploadedAt && info.createdTime ? { uploadedAt: info.createdTime } : {}),
            };
          } else {
            resolvedMeta.push({
              url: entry.url,
              name: info.name,
              size: info.size || 0,
              type: info.mimeType || 'image/jpeg',
              isVideo: Boolean(info.mimeType && info.mimeType.startsWith('video/')),
              storage: 'google_drive',
              driveFileId: entry.driveId,
              ...(info.createdTime ? { createdTime: info.createdTime } : {}),
              ...(info.modifiedTime ? { modifiedTime: info.modifiedTime } : {}),
              uploadedAt: info.createdTime || new Date().toISOString(),
            });
          }
          didHydrateMeta = true;
        }
      } catch (err) {
        console.warn('[Sort] Não foi possível atualizar nomes pendentes do Drive:', err);
      } finally {
        setIsSortingMedia(false);
      }
    }

    const sorted = sortGalleryMediaUrls(media, resolvedMeta, type);
    lastUpdateRef.current = JSON.stringify(sorted);
    setMedia(sorted);

    if (collection?.id) {
      onUpdateCollection(collection.id, {
        media: sorted,
        mediaSort: type,
        ...(didHydrateMeta ? { mediaMetadata: resolvedMeta } : {}),
        __mediaUpdate: true,
      });
    }
  };

  useEffect(() => {
    if (collection?.media && !isUploading) {
      const mediaStr = JSON.stringify(collection.media);
      if (mediaStr !== lastUpdateRef.current) {
        setMedia(collection.media);
        lastUpdateRef.current = mediaStr;
      }
    }
  }, [collection?.media, isUploading]);

  const [selectedMediaIndices, setSelectedMediaIndices] = useState<number[]>([]);
  const [editorZoom, setEditorZoom] = useState(100);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [editorLightboxIndex, setEditorLightboxIndex] = useState<number | null>(null);
  const [showPhotobook, setShowPhotobook] = useState(false);
  const [photobookImages, setPhotobookImages] = useState<string[]>([]);
  const mediaToolbarRef = useRef<HTMLDivElement | null>(null);
  const floatingSelectionMenuRef = useRef<HTMLDivElement | null>(null);
  const [isToolbarOutOfView, setIsToolbarOutOfView] = useState(false);
  const [isFloatingSelectionMenuOpen, setIsFloatingSelectionMenuOpen] = useState(false);
  const [floatingNewCategoryName, setFloatingNewCategoryName] = useState('');
  const prevSelectionCountRef = useRef(0);

  useEffect(() => {
    if (editorTab !== 'midia') {
      setIsToolbarOutOfView(false);
      setIsFloatingSelectionMenuOpen(false);
      return;
    }

    const checkToolbarVisibility = () => {
      const el = mediaToolbarRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      setIsToolbarOutOfView(rect.bottom < 74);
    };

    checkToolbarVisibility();

    let observer: IntersectionObserver | null = null;
    if (mediaToolbarRef.current && typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (entry) {
            setIsToolbarOutOfView(!entry.isIntersecting && entry.boundingClientRect.bottom < 80);
          }
        },
        { threshold: 0, rootMargin: '-74px 0px 0px 0px' }
      );
      observer.observe(mediaToolbarRef.current);
    }

    window.addEventListener('scroll', checkToolbarVisibility, { passive: true });
    return () => {
      observer?.disconnect();
      window.removeEventListener('scroll', checkToolbarVisibility);
    };
  }, [editorTab, media.length, isDriveGallery]);

  useEffect(() => {
    if (selectedMediaIndices.length === 0) {
      setIsFloatingSelectionMenuOpen(false);
    }
    prevSelectionCountRef.current = selectedMediaIndices.length;
  }, [selectedMediaIndices.length]);

  useEffect(() => {
    if (collection && !isUploading) {
      const mediaStr = JSON.stringify(media);
      if (mediaStr !== lastUpdateRef.current) {
        onUpdateCollection(collection.id, { media });
        lastUpdateRef.current = mediaStr;
      }
    }
  }, [media, isUploading]);

  // Gallery Categories Management (Mídia tab)
  const [editorCategoryFilter, setEditorCategoryFilter] = useState<string>('__all__');
  const [editingBannerCategoryId, setEditingBannerCategoryId] = useState<string | null>(null);
  const [categoryFeedbackToast, setCategoryFeedbackToast] = useState<string | null>(null);
  const lastSelectedMediaIndexRef = useRef<number | null>(null);

  const galleryCategories: GalleryCategory[] = useMemo(
    () => (Array.isArray(collection?.galleryCategories) ? collection.galleryCategories : []),
    [collection?.galleryCategories]
  );

  const categoryDisplayMode: GalleryCategoryDisplayMode =
    collection?.categoryDisplayMode === 'filter' ? 'filter' : 'sections';

  const { categoryCounts, uncategorizedCount, visibleEditorMediaItems } = useMemo(() => {
    const counts: Record<string, number> = {};
    const assignedKeys = new Set<string>();
    const mediaKeys = media.map((u) => getCategoryPhotoKey(u));
    const mediaKeySet = new Set(mediaKeys);

    for (const cat of galleryCategories) {
      let c = 0;
      const catKeySet = new Set(cat.photoKeys || []);
      for (const mk of mediaKeys) {
        if (catKeySet.has(mk)) c += 1;
      }
      counts[cat.id] = c;
      for (const k of cat.photoKeys || []) {
        if (mediaKeySet.has(k)) assignedKeys.add(k);
      }
    }

    let uncat = 0;
    const allItems = media.map((url, originalIndex) => ({
      url,
      originalIndex,
      photoKey: mediaKeys[originalIndex]
    }));
    for (const item of allItems) {
      if (!assignedKeys.has(item.photoKey)) uncat += 1;
    }

    let visible = allItems;
    if (editorCategoryFilter === '__uncategorized__') {
      visible = allItems.filter((item) => !assignedKeys.has(item.photoKey));
    } else if (editorCategoryFilter !== '__all__') {
      const targetCat = galleryCategories.find((c) => c.id === editorCategoryFilter);
      if (targetCat) {
        const keySet = new Set(targetCat.photoKeys || []);
        visible = allItems.filter((item) => keySet.has(item.photoKey));
      }
    }

    return {
      categoryCounts: counts,
      uncategorizedCount: uncat,
      visibleEditorMediaItems: visible
    };
  }, [media, galleryCategories, editorCategoryFilter]);

  const showCategoryToast = (msg: string) => {
    setCategoryFeedbackToast(msg);
    setTimeout(() => {
      setCategoryFeedbackToast((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  const persistCategories = (nextCategories: GalleryCategory[], toastMsg?: string) => {
    if (!collection?.id) return;
    onUpdateCollection(collection.id, { galleryCategories: nextCategories });
    if (toastMsg) showCategoryToast(toastMsg);
  };

  const handleCreateCategory = (name: string) => {
    const cleanName = name.trim();
    if (!cleanName) return;
    if (selectedMediaIndices.length > 0) {
      handleCreateAndAssignSelection(cleanName);
      return;
    }
    const newCat: GalleryCategory = {
      id: `cat_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      photoKeys: []
    };
    persistCategories([...galleryCategories, newCat], `Categoria "${cleanName}" criada`);
  };

  const handleRenameCategory = (categoryId: string, newName: string) => {
    const cleanName = newName.trim();
    if (!cleanName) return;
    const next = galleryCategories.map((c) =>
      c.id === categoryId ? { ...c, name: cleanName } : c
    );
    persistCategories(next, `Categoria renomeada para "${cleanName}"`);
  };

  const handleUpdateCategoryBanner = (categoryId: string, updates: Partial<GalleryCategory>) => {
    const target = galleryCategories.find((c) => c.id === categoryId);
    const next = galleryCategories.map((c) => {
      if (c.id !== categoryId) return c;
      const merged: GalleryCategory = { ...c, ...updates };
      if (!merged.bannerImage) {
        delete merged.bannerImage;
        delete merged.bannerPositionY;
        delete merged.bannerOverlayOpacity;
        delete merged.bannerGrayscale;
        delete merged.bannerHeight;
        delete merged.bannerShowTitle;
        delete merged.bannerFontStyle;
      }
      return merged;
    });
    persistCategories(
      next,
      updates.bannerImage
        ? `Capa da categoria "${target?.name || ''}" atualizada`
        : `Capa da categoria "${target?.name || ''}" removida`
    );
  };

  const handleUploadCategoryBannerFile = async (file: File): Promise<string> => {
    const formData = new FormData();
    formData.append('file', file);
    const uploaded = await uploadFileWithProgress('/api/upload', formData);
    if (!uploaded?.url) {
      throw new Error('Não foi possível obter a URL da imagem enviada.');
    }
    return uploaded.url;
  };

  const handleDeleteCategory = (categoryId: string) => {
    const target = galleryCategories.find((c) => c.id === categoryId);
    const next = galleryCategories.filter((c) => c.id !== categoryId);
    if (editorCategoryFilter === categoryId) {
      setEditorCategoryFilter('__all__');
    }
    persistCategories(next, target ? `Categoria "${target.name}" excluída` : 'Categoria excluída');
  };

  const handleMoveCategory = (categoryId: string, direction: 'left' | 'right') => {
    const idx = galleryCategories.findIndex((c) => c.id === categoryId);
    if (idx < 0) return;
    const swapIdx = direction === 'left' ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= galleryCategories.length) return;
    const next = [...galleryCategories];
    [next[idx], next[swapIdx]] = [next[swapIdx], next[idx]];
    persistCategories(next);
  };

  const handleChangeCategoryDisplayMode = (mode: GalleryCategoryDisplayMode) => {
    if (!collection?.id) return;
    onUpdateCollection(collection.id, { categoryDisplayMode: mode });
    showCategoryToast(
      mode === 'sections'
        ? 'Modo alterado: clicar rola até a seção da categoria'
        : 'Modo alterado: clicar mostra somente a categoria na tela'
    );
  };

  const handleAssignSelectionToCategory = (categoryId: string, replaceExisting: boolean) => {
    const selectedKeys = selectedMediaIndices
      .map((idx) => media[idx])
      .filter(Boolean)
      .map((u) => getCategoryPhotoKey(u));
    if (selectedKeys.length === 0) return;

    const selectedKeySet = new Set(selectedKeys);
    const targetCat = galleryCategories.find((c) => c.id === categoryId);
    if (!targetCat) return;

    const next = galleryCategories.map((cat) => {
      if (cat.id === categoryId) {
        const merged = Array.from(new Set([...(cat.photoKeys || []), ...selectedKeys]));
        return { ...cat, photoKeys: merged };
      }
      if (replaceExisting) {
        return {
          ...cat,
          photoKeys: (cat.photoKeys || []).filter((k) => !selectedKeySet.has(k))
        };
      }
      return cat;
    });

    persistCategories(
      next,
      `${selectedKeys.length} ${selectedKeys.length === 1 ? 'foto atribuída' : 'fotos atribuídas'} em "${targetCat.name}"`
    );
    setSelectedMediaIndices([]);
    setIsFloatingSelectionMenuOpen(false);
  };

  const handleCreateAndAssignSelection = (name: string) => {
    const cleanName = name.trim();
    if (!cleanName) return;
    const selectedKeys: string[] = selectedMediaIndices
      .map((idx) => media[idx])
      .filter((u): u is string => Boolean(u))
      .map((u) => getCategoryPhotoKey(u));

    const selectedKeySet = new Set<string>(selectedKeys);
    const newCat: GalleryCategory = {
      id: `cat_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      photoKeys: Array.from(selectedKeySet)
    };
    const cleanedExisting = galleryCategories.map((cat) => ({
      ...cat,
      photoKeys: (cat.photoKeys || []).filter((k) => !selectedKeySet.has(k))
    }));

    persistCategories(
      [...cleanedExisting, newCat],
      `${selectedKeys.length} ${selectedKeys.length === 1 ? 'foto movida' : 'fotos movidas'} para "${cleanName}"`
    );
    setSelectedMediaIndices([]);
    setIsFloatingSelectionMenuOpen(false);
  };

  const handleRemoveSelectionFromCategory = (categoryId: string) => {
    const selectedKeySet = new Set(
      selectedMediaIndices
        .map((idx) => media[idx])
        .filter(Boolean)
        .map((u) => getCategoryPhotoKey(u))
    );
    if (selectedKeySet.size === 0) return;

    const targetCat = galleryCategories.find((c) => c.id === categoryId);
    const next = galleryCategories.map((cat) =>
      cat.id === categoryId
        ? { ...cat, photoKeys: (cat.photoKeys || []).filter((k) => !selectedKeySet.has(k)) }
        : cat
    );
    persistCategories(
      next,
      targetCat ? `Fotos removidas de "${targetCat.name}"` : 'Fotos removidas da categoria'
    );
    setSelectedMediaIndices([]);
    setIsFloatingSelectionMenuOpen(false);
  };

  const handleClearCategoriesFromSelection = () => {
    const selectedKeySet = new Set(
      selectedMediaIndices
        .map((idx) => media[idx])
        .filter(Boolean)
        .map((u) => getCategoryPhotoKey(u))
    );
    if (selectedKeySet.size === 0) return;

    const next = galleryCategories.map((cat) => ({
      ...cat,
      photoKeys: (cat.photoKeys || []).filter((k) => !selectedKeySet.has(k))
    }));
    persistCategories(next, 'Fotos retiradas de todas as categorias');
    setSelectedMediaIndices([]);
    setIsFloatingSelectionMenuOpen(false);
  };

  const toggleMediaSelection = (index: number, shiftKey = false) => {
    if (shiftKey && lastSelectedMediaIndexRef.current !== null) {
      const visibleOrder = visibleEditorMediaItems.map((item) => item.originalIndex);
      const startPos = visibleOrder.indexOf(lastSelectedMediaIndexRef.current);
      const endPos = visibleOrder.indexOf(index);
      if (startPos !== -1 && endPos !== -1) {
        const [from, to] = startPos <= endPos ? [startPos, endPos] : [endPos, startPos];
        const rangeIndices = visibleOrder.slice(from, to + 1);
        setSelectedMediaIndices((prev) => Array.from(new Set([...prev, ...rangeIndices])));
        lastSelectedMediaIndexRef.current = index;
        return;
      }
    }
    lastSelectedMediaIndexRef.current = index;
    setSelectedMediaIndices(prev => 
      prev.includes(index) ? prev.filter(i => i !== index) : [...prev, index]
    );
  };

  const handleUseSelectedAsCover = () => {
    if (selectedMediaIndices.length !== 1) return;
    const chosenUrl = media[selectedMediaIndices[0]];
    if (!chosenUrl) return;
    const coverCandidate = isVideoUrl(chosenUrl, collection?.mediaMetadata)
      ? getMediaThumbnailUrl(chosenUrl, collection) || chosenUrl
      : chosenUrl;
    onUpdateCollection(collection.id, { image: coverCandidate });
    setSelectedMediaIndices([]);
    setIsFloatingSelectionMenuOpen(false);
    setEditorTab('design');
  };

  const handleDeleteSelectedMedia = () => {
    const deletedUrls = selectedMediaIndices.map(i => media[i]).filter(Boolean);
    if (deletedUrls.length === 0) return;

    const applyGalleryRemoval = async (alsoTrashInDrive: boolean) => {
      const newMedia = media.filter((_, i) => !selectedMediaIndices.includes(i));
      const newMediaSizes = { ...(collection?.mediaSizes || {}) };
      const newMediaThumbnails = { ...(collection?.mediaThumbnails || {}) };
      const deletedThumbUrls: string[] = [];
      deletedUrls.forEach(u => {
        delete newMediaSizes[u];
        if (newMediaThumbnails[u]) {
          deletedThumbUrls.push(newMediaThumbnails[u]);
          delete newMediaThumbnails[u];
        }
      });

      const currentMetaArr = Array.isArray(collection?.mediaMetadata) ? collection.mediaMetadata : [];
      const driveIdsToTrash: string[] = [];
      if (alsoTrashInDrive) {
        for (const u of deletedUrls) {
          const meta = currentMetaArr.find((m: any) => m?.url === u);
          const fid = meta?.driveFileId || extractDriveFileIdFromUrl(u);
          if (fid) driveIdsToTrash.push(String(fid));
        }
        if (driveIdsToTrash.length > 0) {
          await ensureDriveAccessToken();
          await trashDriveFiles(driveIdsToTrash);
        }
      }

      const newMediaMetadata = currentMetaArr.filter((m: any) => !deletedUrls.includes(m?.url));
      const newTotalBytes = isDriveGallery
        ? 0
        : newMedia.reduce((sum, u) => sum + (newMediaSizes[u] || 3.5 * 1024 * 1024), 0);

      lastUpdateRef.current = JSON.stringify(newMedia);
      setMedia(newMedia);
      setSelectedMediaIndices([]);
      setIsFloatingSelectionMenuOpen(false);

      const urlsToWipe = [...deletedUrls, ...deletedThumbUrls];
      const nextUpdates: any = {
        media: newMedia,
        mediaSizes: newMediaSizes,
        mediaThumbnails: newMediaThumbnails,
        mediaMetadata: newMediaMetadata,
        totalStorageBytes: newTotalBytes,
        __mediaUpdate: true
      };

      if (collection?.image && urlsToWipe.includes(collection.image)) {
        const fallbackPhoto = newMedia.find((u) => !isVideoUrl(u, newMediaMetadata));
        const fallbackThumb = newMedia.map((u) => newMediaThumbnails[u]).find(Boolean);
        nextUpdates.image = fallbackPhoto || fallbackThumb || '';
      }

      onUpdateCollection(collection.id, nextUpdates);

      const r2OnlyUrls = urlsToWipe.filter((u) => !isGoogleDriveUrl(u));
      if (r2OnlyUrls.length > 0) {
        fetch('/api/delete-files', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            urls: r2OnlyUrls,
            ignoreCollectionId: collection.id
          })
        }).catch(e => console.warn('R2 delete error:', e));
      }
    };

    const hasDriveMedia = deletedUrls.some((u) => isGoogleDriveUrl(u));
    if (isDriveGallery || hasDriveMedia) {
      const selectedNames = deletedUrls.map((u, idx) => {
        const meta = Array.isArray(collection?.mediaMetadata)
          ? collection.mediaMetadata.find((m: any) => m?.url === u)
          : null;
        return meta?.name || `Arquivo ${idx + 1}`;
      });
      setEditorDriveConfirm({
        title: `Excluir ${deletedUrls.length} ${deletedUrls.length === 1 ? 'arquivo' : 'arquivos'}?`,
        description: 'Escolha se deseja apenas remover os itens desta galeria ou também movê-los para a lixeira do seu Google Drive.',
        details: selectedNames,
        danger: true,
        confirmLabel: 'Remover da galeria e mover para a lixeira do Drive',
        secondaryLabel: 'Remover apenas desta galeria (manter no Drive)',
        onConfirm: async () => {
          await applyGalleryRemoval(true);
        },
        onSecondary: async () => {
          await applyGalleryRemoval(false);
        }
      });
      return;
    }

    void applyGalleryRemoval(false);
  };
  const handleMediaDragStart = (e: React.DragEvent, index: number) => {
    e.dataTransfer.effectAllowed = 'move';
    setDraggedMediaIndex(index);
  };

  const handleMediaDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleMediaDrop = (e: React.DragEvent, targetIndex: number) => {
    e.preventDefault();
    if (draggedMediaIndex === null || draggedMediaIndex === targetIndex) return;

    const newMedia = [...media];
    const [draggedItem] = newMedia.splice(draggedMediaIndex, 1);
    newMedia.splice(targetIndex, 0, draggedItem);

    setCurrentSort('Ordem Manual');
    lastUpdateRef.current = JSON.stringify(newMedia);
    setMedia(newMedia);
    setDraggedMediaIndex(null);

    if (collection?.id) {
      onUpdateCollection(collection.id, {
        media: newMedia,
        mediaSort: 'Ordem Manual',
        __mediaUpdate: true,
      });
    }
  };

  const handleMediaDragEnd = () => {
    setDraggedMediaIndex(null);
  };

  const handleSyncFromDrive = async () => {
    if (!collection?.driveFolderId) return;
    setUploadErrorMessage(null);
    setIsSyncingDrive(true);
    try {
      const includeSubs = collection?.driveIncludeSubfolders !== false;
      const mergedMap = new Map<string, DriveMediaItem>();
      let publicNotAllowedErr: DrivePublicFolderError | null = null;
      let scannedSubfolderIds: string[] = [];

      // 1. Read public folder directly (works even without Google OAuth login!)
      try {
        const publicRes = await readPublicDriveFolder(collection.driveFolderId, {
          includeSubfolders: includeSubs,
        });
        publicRes.items.forEach((it) => mergedMap.set(it.fileId, it));
      } catch (pubErr: any) {
        if (pubErr instanceof DrivePublicFolderError && pubErr.code === 'FOLDER_NOT_PUBLIC') {
          publicNotAllowedErr = pubErr;
        }
      }

      // 2. If connected with an active drive.file token, also merge any files created/opened by Frame+
      if (getDriveAccessToken()) {
        const apiScan = await listDriveFolderMediaDetailed(collection.driveFolderId, {
          includeSubfolders: includeSubs,
        }).catch(() => ({
          items: [] as DriveMediaItem[],
          subfolderIds: [] as string[],
          scannedFolderCount: 1,
          truncatedBySafetyLimit: false,
        }));
        scannedSubfolderIds = apiScan.subfolderIds;
        apiScan.items.forEach((it) => {
          if (!mergedMap.has(it.fileId)) mergedMap.set(it.fileId, it);
        });
      }

      // If the folder is private and nothing could be read, pop up the guided permission modal
      if (publicNotAllowedErr && mergedMap.size === 0) {
        setEditorPermissionModal({
          folderId: collection.driveFolderId,
          folderName: collection.driveFolderName || collection.title,
          folderUrl: buildDriveFolderUrl(collection.driveFolderId),
          reason: 'not_public',
          onRetry: async () => {
            setEditorPermissionModal(null);
            await handleSyncFromDrive();
          },
        });
        return;
      }

      const driveItems = sortDriveMediaItems(Array.from(mergedMap.values()));
      if (getDriveAccessToken()) {
        await ensureDriveFolderAndItemsPublicRead(
          collection.driveFolderId,
          driveItems,
          scannedSubfolderIds
        );
      }
      setEditorPermissionModal(null);
      const existingMedia: string[] = Array.isArray(collection?.media) ? [...collection.media] : [...media];
      const existingSizes: Record<string, number> = { ...(collection?.mediaSizes || {}) };
      const existingThumbs: Record<string, string> = { ...(collection?.mediaThumbnails || {}) };
      const existingMeta: any[] = Array.isArray(collection?.mediaMetadata) ? [...collection.mediaMetadata] : [];

      const existingIds = new Set<string>();
      existingMeta.forEach((m: any) => {
        if (m?.driveFileId) existingIds.add(String(m.driveFileId));
      });
      existingMedia.forEach((u) => {
        const fid = extractDriveFileIdFromUrl(u);
        if (fid) existingIds.add(fid);
      });

      let addedCount = 0;
      const nextMedia = [...existingMedia];
      const nextMeta = [...existingMeta];

      for (const item of driveItems) {
        if (existingIds.has(item.fileId) || nextMedia.includes(item.mediaUrl)) {
          // Ensure thumbnail and filename/time metadata stay fresh for accurate sorting
          if (item.posterUrl && !existingThumbs[item.mediaUrl]) {
            existingThumbs[item.mediaUrl] = item.posterUrl;
          }
          const matchedUrl =
            nextMedia.find((u) => u === item.mediaUrl || extractDriveFileIdFromUrl(u) === item.fileId) ||
            item.mediaUrl;
          const metaIdx = nextMeta.findIndex(
            (m: any) =>
              m &&
              (m.driveFileId === item.fileId ||
                m.url === item.mediaUrl ||
                m.url === matchedUrl ||
                (typeof m.url === 'string' && extractDriveFileIdFromUrl(m.url) === item.fileId))
          );
          if (metaIdx >= 0) {
            nextMeta[metaIdx] = {
              ...nextMeta[metaIdx],
              url: nextMeta[metaIdx].url || matchedUrl,
              name: item.name,
              driveFileId: item.fileId,
              ...(item.createdTime ? { createdTime: item.createdTime } : {}),
              ...(item.modifiedTime ? { modifiedTime: item.modifiedTime } : {}),
              ...(!nextMeta[metaIdx].uploadedAt && item.createdTime ? { uploadedAt: item.createdTime } : {}),
            };
          } else {
            nextMeta.push({
              url: matchedUrl,
              size: item.size || 0,
              name: item.name,
              type: item.mimeType,
              isVideo: item.isVideo,
              storage: 'google_drive',
              driveFileId: item.fileId,
              ...(item.posterUrl ? { posterUrl: item.posterUrl } : {}),
              ...(item.durationSec ? { duration: item.durationSec } : {}),
              ...(item.width && item.height ? { width: item.width, height: item.height } : {}),
              ...(item.createdTime ? { createdTime: item.createdTime } : {}),
              ...(item.modifiedTime ? { modifiedTime: item.modifiedTime } : {}),
              uploadedAt: item.createdTime || new Date().toISOString()
            });
          }
          continue;
        }
        nextMedia.push(item.mediaUrl);
        existingSizes[item.mediaUrl] = item.size || 0;
        if (item.posterUrl) {
          existingThumbs[item.mediaUrl] = item.posterUrl;
        }
        nextMeta.push({
          url: item.mediaUrl,
          size: item.size || 0,
          name: item.name,
          type: item.mimeType,
          isVideo: item.isVideo,
          storage: 'google_drive',
          driveFileId: item.fileId,
          ...(item.posterUrl ? { posterUrl: item.posterUrl } : {}),
          ...(item.durationSec ? { duration: item.durationSec } : {}),
          ...(item.width && item.height ? { width: item.width, height: item.height } : {}),
          ...(item.createdTime ? { createdTime: item.createdTime } : {}),
          ...(item.modifiedTime ? { modifiedTime: item.modifiedTime } : {}),
          uploadedAt: item.createdTime || new Date().toISOString()
        });
        addedCount += 1;
      }

      const finalMedia =
        currentSort && currentSort !== 'Ordem Manual'
          ? sortGalleryMediaUrls(nextMedia, nextMeta, currentSort)
          : nextMedia;

      lastUpdateRef.current = JSON.stringify(finalMedia);
      setMedia(finalMedia);

      const syncUpdates: any = {
        media: finalMedia,
        mediaSizes: existingSizes,
        mediaThumbnails: existingThumbs,
        mediaMetadata: nextMeta,
        driveLastSyncedAt: new Date().toISOString(),
        __mediaUpdate: true
      };

      if (!collection?.image && nextMedia.length > 0) {
        const firstPhoto = nextMedia.find((u) => !isVideoUrl(u, nextMeta));
        const firstThumb = nextMedia.map((u) => existingThumbs[u]).find(Boolean);
        if (firstPhoto || firstThumb) {
          syncUpdates.image = firstPhoto || firstThumb;
        }
      }

      onUpdateCollection(collection.id, syncUpdates);

      setToastMessage(
        addedCount > 0
          ? `${addedCount} ${addedCount === 1 ? 'novo arquivo importado' : 'novos arquivos importados'} do Google Drive`
          : 'Galeria já está sincronizada com o Google Drive'
      );
      setShowToast(true);
      setTimeout(() => setShowToast(false), 4000);
    } catch (err: any) {
      console.error('[GoogleDrive] Erro ao sincronizar:', err);
      setUploadErrorMessage(
        err?.message === 'DRIVE_AUTH_REQUIRED' || err?.message === 'DRIVE_AUTH_EXPIRED'
          ? 'Conecte sua conta do Google Drive novamente para sincronizar.'
          : err?.message || 'Não foi possível sincronizar a pasta do Google Drive.'
      );
    } finally {
      setIsSyncingDrive(false);
    }
  };

  const handleImportMoreFromDrive = async () => {
    setUploadErrorMessage(null);
    setIsImportingMoreDrive(true);
    try {
      const { items } = await openDriveMediaPicker();
      if (!items || items.length === 0) return;

      setEditorDriveConfirm({
        title: `Importar ${items.length} ${items.length === 1 ? 'arquivo' : 'arquivos'} do Google Drive?`,
        description:
          'Os arquivos selecionados serão adicionados a esta galeria e receberão permissão de visualização por link no seu Google Drive para aparecerem no editor e no link público.',
        details: items.map((i) => i.name),
        confirmLabel: 'Confirmar e Importar',
        onConfirm: async () => {
          setIsImportingMoreDrive(true);
          try {
            await ensureDriveFolderAndItemsPublicRead(collection?.driveFolderId, items);

            const existingMedia: string[] = Array.isArray(collection?.media) ? [...collection.media] : [...media];
            const existingSizes: Record<string, number> = { ...(collection?.mediaSizes || {}) };
            const existingThumbs: Record<string, string> = { ...(collection?.mediaThumbnails || {}) };
            const existingMeta: any[] = Array.isArray(collection?.mediaMetadata) ? [...collection.mediaMetadata] : [];

            const existingIds = new Set<string>();
            existingMeta.forEach((m: any) => {
              if (m?.driveFileId) existingIds.add(String(m.driveFileId));
            });
            existingMedia.forEach((u) => {
              const fid = extractDriveFileIdFromUrl(u);
              if (fid) existingIds.add(fid);
            });

            let addedCount = 0;
            const nextMedia = [...existingMedia];
            const nextMeta = [...existingMeta];

            for (const item of items) {
              if (existingIds.has(item.fileId) || nextMedia.includes(item.mediaUrl)) {
                if (item.posterUrl && !existingThumbs[item.mediaUrl]) {
                  existingThumbs[item.mediaUrl] = item.posterUrl;
                }
                const matchedUrl =
                  nextMedia.find((u) => u === item.mediaUrl || extractDriveFileIdFromUrl(u) === item.fileId) ||
                  item.mediaUrl;
                const metaIdx = nextMeta.findIndex(
                  (m: any) =>
                    m &&
                    (m.driveFileId === item.fileId ||
                      m.url === item.mediaUrl ||
                      m.url === matchedUrl ||
                      (typeof m.url === 'string' && extractDriveFileIdFromUrl(m.url) === item.fileId))
                );
                if (metaIdx >= 0) {
                  nextMeta[metaIdx] = {
                    ...nextMeta[metaIdx],
                    url: nextMeta[metaIdx].url || matchedUrl,
                    name: item.name,
                    driveFileId: item.fileId,
                    ...(item.createdTime ? { createdTime: item.createdTime } : {}),
                    ...(item.modifiedTime ? { modifiedTime: item.modifiedTime } : {}),
                  };
                } else {
                  nextMeta.push({
                    url: matchedUrl,
                    size: item.size || 0,
                    name: item.name,
                    type: item.mimeType,
                    isVideo: item.isVideo,
                    storage: 'google_drive',
                    driveFileId: item.fileId,
                    ...(item.posterUrl ? { posterUrl: item.posterUrl } : {}),
                    ...(item.durationSec ? { duration: item.durationSec } : {}),
                    ...(item.width && item.height ? { width: item.width, height: item.height } : {}),
                    ...(item.createdTime ? { createdTime: item.createdTime } : {}),
                    ...(item.modifiedTime ? { modifiedTime: item.modifiedTime } : {}),
                    uploadedAt: item.createdTime || new Date().toISOString()
                  });
                }
                continue;
              }
              nextMedia.push(item.mediaUrl);
              existingSizes[item.mediaUrl] = item.size || 0;
              if (item.posterUrl) {
                existingThumbs[item.mediaUrl] = item.posterUrl;
              }
              nextMeta.push({
                url: item.mediaUrl,
                size: item.size || 0,
                name: item.name,
                type: item.mimeType,
                isVideo: item.isVideo,
                storage: 'google_drive',
                driveFileId: item.fileId,
                ...(item.posterUrl ? { posterUrl: item.posterUrl } : {}),
                ...(item.durationSec ? { duration: item.durationSec } : {}),
                ...(item.width && item.height ? { width: item.width, height: item.height } : {}),
                ...(item.createdTime ? { createdTime: item.createdTime } : {}),
                ...(item.modifiedTime ? { modifiedTime: item.modifiedTime } : {}),
                uploadedAt: item.createdTime || new Date().toISOString()
              });
              addedCount += 1;
            }

            const finalMedia =
              currentSort && currentSort !== 'Ordem Manual'
                ? sortGalleryMediaUrls(nextMedia, nextMeta, currentSort)
                : nextMedia;

            lastUpdateRef.current = JSON.stringify(finalMedia);
            setMedia(finalMedia);

            const importUpdates: any = {
              media: finalMedia,
              mediaSizes: existingSizes,
              mediaThumbnails: existingThumbs,
              mediaMetadata: nextMeta,
              driveLastSyncedAt: new Date().toISOString(),
              __mediaUpdate: true
            };

            if (!collection?.image && nextMedia.length > 0) {
              const firstPhoto = nextMedia.find((u) => !isVideoUrl(u, nextMeta));
              const firstThumb = nextMedia.map((u) => existingThumbs[u]).find(Boolean);
              if (firstPhoto || firstThumb) {
                importUpdates.image = firstPhoto || firstThumb;
              }
            }

            onUpdateCollection(collection.id, importUpdates);

            setToastMessage(
              addedCount > 0
                ? `${addedCount} ${addedCount === 1 ? 'arquivo importado' : 'arquivos importados'} do Google Drive`
                : 'Os arquivos selecionados já estão nesta galeria'
            );
            setShowToast(true);
            setTimeout(() => setShowToast(false), 4000);
          } catch (innerErr: any) {
            setUploadErrorMessage(innerErr?.message || 'Não foi possível importar os arquivos selecionados.');
          } finally {
            setIsImportingMoreDrive(false);
          }
        },
      });
    } catch (err: any) {
      console.error('[GoogleDrive] Erro ao abrir seletor:', err);
      setUploadErrorMessage(
        err?.message === 'DRIVE_AUTH_REQUIRED' || err?.message === 'DRIVE_AUTH_EXPIRED'
          ? 'Conecte sua conta do Google Drive novamente para importar fotos.'
          : err?.message || 'Não foi possível abrir o seletor do Google Drive.'
      );
    } finally {
      setIsImportingMoreDrive(false);
    }
  };

  const executeUploadQueue = async (files: File[], uploadToDrive: boolean) => {
    if (!files || files.length === 0) return;

    if (uploadToDrive) {
      try {
        await ensureDriveAccessToken();
      } catch (authErr: any) {
        setUploadErrorMessage(authErr?.message || 'Conecte sua conta do Google Drive para enviar arquivos para esta galeria.');
        return;
      }
    }

    uploadCancelledRef.current = false;
    setUploadErrorMessage(null);
    setUploadQueue(files);
    setIsUploading(true);
    setUploadProgress(0);
    setCurrentFileIndex(0);
    setShowToast(false);

    const currentSizes: Record<string, number> = { ...(collection?.mediaSizes || {}) };
    const currentThumbnails: Record<string, string> = { ...(collection?.mediaThumbnails || {}) };
    const currentMeta: any[] = Array.isArray(collection?.mediaMetadata) ? [...collection.mediaMetadata] : [];
    let runningMedia: string[] = Array.isArray(collection?.media) ? [...collection.media] : [...media];
    let assignedCoverUrl: string = collection?.image || '';
    const newUrls: string[] = [];
    let totalBytesAdded = 0;
    const totalFiles = files.length;
    const failedFiles: string[] = [];

    for (let i = 0; i < totalFiles; i++) {
      if (uploadCancelledRef.current) break;

      setCurrentFileIndex(i);
      setUploadProgress(2);
      const rawFile = files[i] as File;
      const videoFile = isVideoFile(rawFile);

      let fileToUpload = rawFile;
      let thumbFile: File | null = null;
      let videoDuration = 0;
      let videoWidth = 0;
      let videoHeight = 0;

      if (!uploadToDrive) {
        if (videoFile) {
          setUploadStatusText('Gerando thumbnail do vídeo...');
          const thumbResult = await extractVideoThumbnail(rawFile);
          thumbFile = thumbResult.thumbnailFile;
          videoDuration = thumbResult.duration;
          videoWidth = thumbResult.width;
          videoHeight = thumbResult.height;
        } else {
          setUploadStatusText('Otimizando imagem...');
          fileToUpload = await convertToWebP(rawFile, { quality: 0.92 });
        }
      } else {
        setUploadStatusText(videoFile ? 'Preparando vídeo para o Google Drive...' : 'Preparando foto para o Google Drive...');
      }

      if (uploadCancelledRef.current) break;

      // Check FramePlus Cloudflare storage quota only for non-Drive galleries
      if (!uploadToDrive && storageInfo && (storageInfo.totalBytes + totalBytesAdded + fileToUpload.size) > (storageInfo.limitMB * 1024 * 1024)) {
        setUploadErrorMessage(
          `Limite de armazenamento (${storageInfo.formattedLimit}) atingido! "${rawFile.name}" ultrapassa sua cota disponível.`
        );
        break;
      }

      let uploadedUrl = '';
      let uploadedThumbUrl = '';
      let uploadedDriveFileId = '';
      let fileSize = fileToUpload.size;

      try {
        if (uploadToDrive && collection?.driveFolderId) {
          setUploadStatusText(videoFile ? 'Enviando vídeo para o Google Drive...' : 'Enviando imagem para o Google Drive...');
          const driveItem = await uploadFileToDriveFolder(
            fileToUpload,
            collection.driveFolderId,
            (pct) => setUploadProgress(pct),
            (abortFn) => {
              activeUploadAbortRef.current = abortFn;
            }
          );
          activeUploadAbortRef.current = null;
          uploadedUrl = driveItem.mediaUrl;
          uploadedDriveFileId = driveItem.fileId;
          fileSize = driveItem.size || fileToUpload.size;
          if (driveItem.posterUrl) {
            uploadedThumbUrl = driveItem.posterUrl;
            currentThumbnails[uploadedUrl] = uploadedThumbUrl;
          }
          if (driveItem.durationSec) videoDuration = driveItem.durationSec;
          if (driveItem.width) videoWidth = driveItem.width;
          if (driveItem.height) videoHeight = driveItem.height;
        } else {
          setUploadStatusText(videoFile ? 'Enviando vídeo...' : 'Enviando imagem...');
          const formData = new FormData();
          formData.append('file', fileToUpload);

          const data = await uploadFileWithProgress(
            '/api/upload',
            formData,
            (pct) => setUploadProgress(pct),
            (abortFn) => {
              activeUploadAbortRef.current = abortFn;
            }
          );
          activeUploadAbortRef.current = null;

          uploadedUrl = data.url;
          if (typeof data.size === 'number' && data.size > 0) {
            fileSize = data.size;
          }

          if (uploadedUrl && videoFile && thumbFile && !uploadCancelledRef.current) {
            try {
              setUploadStatusText('Salvando miniatura do vídeo...');
              const thumbForm = new FormData();
              thumbForm.append('file', thumbFile);
              const thumbRes = await uploadFileWithProgress('/api/upload', thumbForm);
              if (thumbRes?.url) {
                uploadedThumbUrl = thumbRes.url;
                currentThumbnails[uploadedUrl] = uploadedThumbUrl;
              }
            } catch (thumbErr) {
              console.warn('Falha ao enviar miniatura do vídeo (usando frame direto):', thumbErr);
            }
          }
        }
      } catch (uploadErr: any) {
        activeUploadAbortRef.current = null;
        if (uploadErr?.message === 'UPLOAD_CANCELLED' || uploadCancelledRef.current) {
          break;
        }
        console.error(`Erro no upload de ${rawFile.name}:`, uploadErr);
        const friendlyErr =
          uploadErr?.message === 'DRIVE_AUTH_REQUIRED' || uploadErr?.message === 'DRIVE_AUTH_EXPIRED'
            ? 'Sessão do Google Drive expirada'
            : uploadErr?.message || 'Erro de conexão';
        failedFiles.push(`${rawFile.name} (${friendlyErr})`);
      }

      setUploadProgress(100);
      if (uploadedUrl) {
        newUrls.push(uploadedUrl);
        currentSizes[uploadedUrl] = fileSize;
        currentMeta.push({
          url: uploadedUrl,
          size: fileSize,
          name: rawFile.name || fileToUpload.name,
          type: fileToUpload.type || (videoFile ? 'video/mp4' : 'image/webp'),
          isVideo: videoFile,
          ...(uploadToDrive ? { storage: 'google_drive', driveFileId: uploadedDriveFileId } : {}),
          ...(uploadedThumbUrl ? { posterUrl: uploadedThumbUrl } : {}),
          ...(videoDuration > 0 ? { duration: videoDuration } : {}),
          ...(videoWidth > 0 && videoHeight > 0 ? { width: videoWidth, height: videoHeight } : {}),
          uploadedAt: new Date().toISOString()
        });
        totalBytesAdded += fileSize;

        runningMedia = [...runningMedia, uploadedUrl];
        const nextTotalBytes = uploadToDrive
          ? 0
          : runningMedia.reduce((sum, u) => sum + (currentSizes[u] || 3.5 * 1024 * 1024), 0);
        lastUpdateRef.current = JSON.stringify(runningMedia);
        setMedia([...runningMedia]);

        const incrementalUpdates: any = {
          media: [...runningMedia],
          mediaSizes: { ...currentSizes },
          mediaThumbnails: { ...currentThumbnails },
          mediaMetadata: [...currentMeta],
          totalStorageBytes: nextTotalBytes,
          ...(uploadToDrive ? { driveLastSyncedAt: new Date().toISOString() } : {}),
          __mediaUpdate: true
        };

        if (!assignedCoverUrl) {
          const firstPhoto = runningMedia.find((u) => !isVideoUrl(u, currentMeta));
          const firstThumb = runningMedia.map((u) => currentThumbnails[u]).find(Boolean);
          if (firstPhoto || firstThumb) {
            assignedCoverUrl = firstPhoto || firstThumb || '';
            incrementalUpdates.image = assignedCoverUrl;
          }
        }

        onUpdateCollection(collection.id, incrementalUpdates);
      }

      await new Promise((r) => setTimeout(r, 40));
    }

    if (newUrls.length > 0) {
      const videoCount = newUrls.filter((u) => isVideoUrl(u, currentMeta)).length;
      setToastMessage(
        uploadToDrive
          ? `${newUrls.length} ${newUrls.length === 1 ? 'arquivo salvo' : 'arquivos salvos'} no Google Drive`
          : videoCount > 0 && videoCount === newUrls.length
            ? `${videoCount === 1 ? 'Vídeo enviado' : `${videoCount} vídeos enviados`} com sucesso`
            : 'Mídia enviada com sucesso'
      );
      setShowToast(true);
      setTimeout(() => setShowToast(false), 4000);
    }

    if (failedFiles.length > 0) {
      setUploadErrorMessage(`Não foi possível enviar: ${failedFiles.join(', ')}`);
    }

    setIsUploading(false);
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      if (userProfile && isTrialExpired(userProfile)) {
        setUploadErrorMessage('Seu período de teste gratuito expirou! Ative um plano para liberar novos uploads.');
        return;
      }

      const files: File[] = Array.from(e.target.files) as File[];
      if (isDriveGallery) {
        setEditorDriveConfirm({
          title: `Enviar ${files.length} ${files.length === 1 ? 'arquivo' : 'arquivos'} para o Google Drive?`,
          description: `Estes arquivos serão enviados diretamente para a pasta "${collection?.driveFolderName || 'Google Drive'}" no seu Google Drive e adicionados automaticamente a esta galeria.`,
          details: files.map((f) => f.name),
          confirmLabel: 'Confirmar e Enviar para o Drive',
          onConfirm: () => {
            void executeUploadQueue(files, true);
          }
        });
        return;
      }

      await executeUploadQueue(files, false);
    }
  };

  const handleCancelUpload = () => {
    uploadCancelledRef.current = true;
    try {
      activeUploadAbortRef.current?.();
    } catch {}
    activeUploadAbortRef.current = null;
    setIsUploading(false);
    setUploadQueue([]);
    setUploadProgress(0);
  };

  return (
    <div className="flex flex-col flex-1 min-h-0 h-full overflow-hidden border-t border-gray-200 dark:border-zinc-800 bg-[#FAFAFA] dark:bg-[#121212] relative">
      {/* Toast Notification */}
      {showToast && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-[1100] bg-white border border-gray-200 shadow-lg rounded-xl px-4 py-3 flex items-center gap-3 animate-in fade-in slide-in-from-top-4 duration-300">
          <div className="bg-black text-white w-5 h-5 flex items-center justify-center rounded-full">
            <Check className="w-3.5 h-3.5" strokeWidth={3} />
          </div>
          <span className="text-sm font-semibold text-gray-900 pr-2">{toastMessage}</span>
        </div>
      )}

      {/* Upload Modal Overlay */}
      {isUploading && (
        <div className="fixed inset-0 bg-white/75 z-[1000] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl p-6 border border-gray-100">
            <div className="flex items-center gap-4 mb-6">
              <div className="p-2.5 bg-[#FFF0EB] text-[#D05634] rounded-lg">
                 <ImageIcon className="w-6 h-6"/>
              </div>
              <div className="flex-1 min-w-0">
                 <h3 className="text-gray-900 font-semibold text-base mb-0.5 truncate">{uploadStatusText}</h3>
                 <p className="text-gray-500 text-xs">Arquivo {currentFileIndex + 1} de {uploadQueue.length}</p>
              </div>
              <div className="font-semibold text-2xl text-gray-900 tabular-nums">{uploadProgress}%</div>
            </div>

            <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden mb-2">
                <div className="h-full bg-[#D05634] transition-all duration-150" style={{ width: `${uploadProgress}%` }}></div>
            </div>
            <div className="text-center text-xs text-gray-400 mb-6 truncate">
               {uploadQueue[currentFileIndex]?.name || 'arquivo'}
            </div>

            <button onClick={handleCancelUpload} className="w-full flex items-center justify-center gap-2 text-sm text-gray-500 hover:text-gray-800 font-medium cursor-pointer">
               <X className="w-4 h-4"/> Cancelar Upload
            </button>
          </div>
        </div>
      )}

      {/* Hidden File Input */}
      <input 
        type="file" 
        multiple 
        accept="image/*,video/*,.mp4,.mov,.webm,.m4v,.mkv,.avi"
        ref={fileInputRef}
        className="hidden"
        onChange={handleFileSelect}
        onClick={(e) => (e.target as HTMLInputElement).value = ''}
      />

      {/* Secondary Topbar */}
      <div className="flex items-center justify-between px-6 py-3 bg-white shadow-sm z-10 shrink-0 relative gap-3 flex-wrap">
        <div className="flex items-center gap-3 flex-wrap">
          <button 
            onClick={() => setActiveTab('colecoes')}
            className="p-1 text-gray-500 hover:text-gray-900 transition-colors"
            title="Voltar"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          {isEditingHeaderTitle ? (
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                autoFocus
                value={headerTitleDraft}
                onChange={(e) => setHeaderTitleDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    commitHeaderTitleEdit();
                  } else if (e.key === 'Escape') {
                    e.preventDefault();
                    setHeaderTitleDraft(collection?.title || '');
                    setIsEditingHeaderTitle(false);
                  }
                }}
                onBlur={commitHeaderTitleEdit}
                className="font-semibold text-gray-800 bg-white border border-[#D05634] rounded-md px-2.5 py-0.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#D05634]/20 min-w-[160px]"
              />
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  commitHeaderTitleEdit();
                }}
                className="p-1 text-emerald-600 hover:bg-gray-100 rounded cursor-pointer"
                title="Salvar título"
              >
                <Check className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setHeaderTitleDraft(collection?.title || '');
                setIsEditingHeaderTitle(true);
              }}
              className="group inline-flex items-center gap-1.5 font-semibold text-gray-800 hover:text-[#D05634] transition-colors cursor-pointer"
              title="Clique para alterar o título da galeria"
            >
              <span>{collection?.title || 'Galeria'}</span>
              <Pencil className="w-3.5 h-3.5 text-gray-400 group-hover:text-[#D05634] transition-colors" />
            </button>
          )}
          <div className={`flex items-center gap-1 text-xs font-medium ${collection?.status === 'Público' || collection?.status === 'Publicado' ? 'text-emerald-600' : 'text-gray-500'}`}>
            <Check className="w-3.5 h-3.5" />
            <span>{collection?.status || 'Salvo'}</span>
          </div>
          {isDriveGallery && (
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-600 dark:text-zinc-300 flex-wrap">
              <GoogleDriveLogo className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate max-w-[220px]">
                Google Drive: <span className="text-gray-800 dark:text-zinc-100 font-semibold">{collection?.driveFolderName || 'Pasta'}</span>
              </span>
              {collection?.driveFolderId && (
                <a
                  href={`https://drive.google.com/drive/folders/${encodeURIComponent(collection.driveFolderId)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-semibold text-[#D05634] hover:underline inline-flex items-center gap-1 ml-0.5"
                >
                  Abrir pasta
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          )}
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {isDriveGallery && (
            <>
              <button
                type="button"
                disabled={isSyncingDrive}
                onClick={handleSyncFromDrive}
                title="Sincronizar pasta do Google Drive"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300 text-xs font-semibold transition-colors disabled:opacity-60 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncingDrive ? 'animate-spin' : ''}`} />
                <span>{isSyncingDrive ? 'Sincronizando...' : 'Sincronizar'}</span>
              </button>
              {driveAuthState.connected ? (
                <button
                  type="button"
                  disabled={isImportingMoreDrive}
                  onClick={handleImportMoreFromDrive}
                  title="Importar arquivos do Google Drive"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-gray-50 dark:hover:bg-zinc-800 text-gray-700 dark:text-zinc-200 text-xs font-semibold transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {isImportingMoreDrive ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#D05634]" />
                  ) : (
                    <GoogleDriveLogo className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>{isImportingMoreDrive ? 'Abrindo...' : 'Importar'}</span>
                </button>
              ) : (
                <GoogleSignInDriveButton
                  compact
                  label="Conectar Drive"
                  onError={(msg) => setUploadErrorMessage(msg)}
                />
              )}
            </>
          )}
          <button 
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-2 border border-gray-200 text-gray-700 px-4 py-2 text-sm font-medium hover:bg-gray-50 transition-colors rounded cursor-pointer"
          >
            {isDriveGallery ? <GoogleDriveLogo className="w-4 h-4 shrink-0" /> : <Plus className="w-4 h-4" />}
            {isDriveGallery ? 'Enviar para o Drive' : 'Adicionar Mídia'}
          </button>
          <a 
            href={`${window.location.origin}/?gallery=${collection?.slug || collection?.id || (collection?.title || 'galeria').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => {
              if (collection?.storeEnabled && !isGalleryPaymentConfigured(collection, userProfile)) {
                e.preventDefault();
                setShowPaymentWarningModal(true);
                return;
              }
              let slug = collection?.slug;
              if (!slug) {
                slug = (collection?.title || 'galeria').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
              }
              onUpdateCollection(collection?.id, { status: 'Público', slug });
              if (bc) { bc.postMessage({ type: 'sync', ts: Date.now() }); }
            }}
            className="bg-[#D05634] text-white px-4 py-2 text-sm font-medium hover:bg-[#b84a2b] transition-colors rounded inline-flex items-center"
          >
            Ver Galeria
          </a>
        </div>
      </div>

      {showPaymentWarningModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[130] flex items-center justify-center p-4" onClick={() => setShowPaymentWarningModal(false)}>
          <div className="bg-white rounded-3xl max-w-md w-full p-7 shadow-2xl border border-red-100 text-center space-y-5" onClick={(e) => e.stopPropagation()}>
            <div className="w-16 h-16 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-8 h-8" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-gray-900">Configure a parte de pagamento</h3>
              <p className="text-sm text-gray-600 mt-2 leading-relaxed">
                A venda de fotos foi ativada nesta galeria, mas você ainda não configurou sua Chave PIX ou método de pagamento. Configure a parte de pagamento antes de abrir a galeria para clientes.
              </p>
            </div>
            <div className="flex gap-3 pt-1">
              <button
                type="button"
                onClick={() => setShowPaymentWarningModal(false)}
                className="flex-1 py-3 rounded-xl border border-gray-200 text-gray-600 text-xs font-bold uppercase tracking-wider hover:bg-gray-50 cursor-pointer"
              >
                Voltar
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditorTab('loja');
                  setRequestedLojaTab('config');
                  setShowPaymentWarningModal(false);
                }}
                className="flex-[1.5] py-3 rounded-xl bg-[#D05634] hover:bg-[#b84a2b] text-white text-xs font-bold uppercase tracking-wider shadow-lg shadow-[#D05634]/20 cursor-pointer"
              >
                Configurar Pagamento Agora
              </button>
            </div>
          </div>
        </div>
      )}

      <DriveActionConfirmModal
        dialog={editorDriveConfirm}
        onClose={() => setEditorDriveConfirm(null)}
      />

      <DriveFolderPermissionModal
        modal={editorPermissionModal}
        onClose={() => setEditorPermissionModal(null)}
      />

      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* Sidebar */}
        <div className={`${isSidebarCollapsed ? 'w-20' : 'w-64'} bg-white border-r border-gray-200 flex flex-col py-4 shrink-0 shadow-sm z-0 transition-all duration-300 overflow-x-hidden overflow-y-auto min-h-0`}>
          <div className="flex flex-col space-y-6">
            <div>
              <div className={`flex items-center ${isSidebarCollapsed ? 'justify-center mx-auto' : 'justify-between px-6'} mb-4`}>
                {!isSidebarCollapsed && <span className="font-bold text-gray-900 text-lg">Menu</span>}
                <button 
                  onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
                  className="text-gray-400 hover:text-gray-600 border border-gray-200 rounded p-1"
                >
                  <PanelLeftClose className={`w-4 h-4 transition-transform ${isSidebarCollapsed ? 'rotate-180' : ''}`}/>
                </button>
              </div>
            </div>

            <div className={`px-3 ${isSidebarCollapsed ? 'flex flex-col items-center' : ''}`}>
              {!isSidebarCollapsed && <h4 className="px-3 text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Editor</h4>}
              <div className={`space-y-1 ${isSidebarCollapsed ? 'w-full px-1' : ''}`}>
                <button 
                  onClick={() => setEditorTab('midia')}
                  className={`w-full flex items-center ${isSidebarCollapsed ? 'justify-center p-3' : 'gap-3 px-3 py-2'} font-medium text-sm rounded transition-colors ${editorTab === 'midia' ? 'bg-[#D05634] text-white' : 'text-gray-600 hover:bg-gray-50'}`}
                  title={isSidebarCollapsed ? "Fotos" : undefined}
                >
                  <ImageIcon className="w-4 h-4 shrink-0" />
                  {!isSidebarCollapsed && <span>Fotos</span>}
                </button>
                <button 
                  onClick={() => setEditorTab('videos')}
                  className={`w-full flex items-center ${isSidebarCollapsed ? 'justify-center p-3' : 'gap-3 px-3 py-2'} font-medium text-sm rounded transition-colors ${editorTab === 'videos' ? 'bg-[#D05634] text-white' : 'text-gray-600 hover:bg-gray-50'}`}
                  title={isSidebarCollapsed ? "Vídeos" : undefined}
                >
                  <Video className="w-4 h-4 shrink-0" />
                  {!isSidebarCollapsed && <span>Vídeos</span>}
                </button>
                <button 
                  onClick={() => setEditorTab('design')}
                  className={`w-full flex items-center ${isSidebarCollapsed ? 'justify-center p-3' : 'gap-3 px-3 py-2'} font-medium text-sm rounded transition-colors ${editorTab === 'design' ? 'bg-[#D05634] text-white' : 'text-gray-600 hover:bg-gray-50'}`}
                  title={isSidebarCollapsed ? "Design da Capa" : undefined}
                >
                  <Grid className="w-4 h-4 shrink-0" />
                  {!isSidebarCollapsed && <span>Design da Capa</span>}
                </button>
                <button 
                  onClick={() => setEditorTab('layout')}
                  className={`w-full flex items-center ${isSidebarCollapsed ? 'justify-center p-3' : 'gap-3 px-3 py-2'} font-medium text-sm rounded transition-colors ${editorTab === 'layout' ? 'bg-[#D05634] text-white' : 'text-gray-600 hover:bg-gray-50'}`}
                  title={isSidebarCollapsed ? "Layout" : undefined}
                >
                  <LayoutTemplate className="w-4 h-4 shrink-0" />
                  {!isSidebarCollapsed && <span>Layout</span>}
                </button>
              </div>
            </div>

            <div className={`px-3 ${isSidebarCollapsed ? 'flex flex-col items-center' : ''}`}>
              {!isSidebarCollapsed && <h4 className="px-3 text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Configurações</h4>}
              <div className={`space-y-1 ${isSidebarCollapsed ? 'w-full px-1' : ''}`}>
                <button 
                  onClick={() => setEditorTab('loja')}
                  className={`w-full flex items-center ${isSidebarCollapsed ? 'justify-center p-3' : 'gap-3 px-3 py-2'} font-medium text-sm rounded transition-colors ${editorTab === 'loja' ? 'bg-[#D05634] text-white' : 'text-gray-600 hover:bg-gray-50'}`}
                  title={isSidebarCollapsed ? "Loja" : undefined}
                >
                  <Store className="w-4 h-4 shrink-0" />
                  {!isSidebarCollapsed && <span>Loja</span>}
                </button>
                <button 
                  onClick={() => setEditorTab('aparencia')}
                  className={`w-full flex items-center ${isSidebarCollapsed ? 'justify-center p-3' : 'gap-3 px-3 py-2'} font-medium text-sm rounded transition-colors ${editorTab === 'aparencia' ? 'bg-[#D05634] text-white' : 'text-gray-600 hover:bg-gray-50'}`}
                  title={isSidebarCollapsed ? "Aparência" : undefined}
                >
                  <Palette className="w-4 h-4 shrink-0" />
                  {!isSidebarCollapsed && <span>Aparência</span>}
                </button>
                <button 
                  onClick={() => setEditorTab('privacidade')}
                  className={`w-full flex items-center ${isSidebarCollapsed ? 'justify-center p-3' : 'gap-3 px-3 py-2'} font-medium text-sm rounded transition-colors ${editorTab === 'privacidade' ? 'bg-[#D05634] text-white' : 'text-gray-600 hover:bg-gray-50'}`}
                  title={isSidebarCollapsed ? "Privacidade" : undefined}
                >
                  <Lock className="w-4 h-4 shrink-0" />
                  {!isSidebarCollapsed && <span>Privacidade</span>}
                </button>
                <button 
                  onClick={() => setEditorTab('download')}
                  className={`w-full flex items-center ${isSidebarCollapsed ? 'justify-center p-3' : 'gap-3 px-3 py-2'} font-medium text-sm rounded transition-colors ${editorTab === 'download' ? 'bg-[#D05634] text-white' : 'text-gray-600 hover:bg-gray-50'}`}
                  title={isSidebarCollapsed ? "Download" : undefined}
                >
                  <Download className="w-4 h-4 shrink-0" />
                  {!isSidebarCollapsed && <span>Download</span>}
                </button>
                <button 
                  onClick={() => setEditorTab('album')}
                  className={`w-full flex items-center ${isSidebarCollapsed ? 'justify-center p-3' : 'gap-3 px-3 py-2'} font-medium text-sm rounded transition-colors ${editorTab === 'album' ? 'bg-[#D05634] text-white' : 'text-gray-600 hover:bg-gray-50'}`}
                  title={isSidebarCollapsed ? "Álbum" : undefined}
                >
                  <BookOpen className="w-4 h-4 shrink-0" />
                  {!isSidebarCollapsed && <span>Álbum</span>}
                </button>
                <button 
                  onClick={() => setEditorTab('slideshow')}
                  className={`w-full flex items-center ${isSidebarCollapsed ? 'justify-center p-3' : 'gap-3 px-3 py-2'} font-medium text-sm rounded transition-colors ${editorTab === 'slideshow' ? 'bg-[#D05634] text-white' : 'text-gray-600 hover:bg-gray-50'}`}
                  title={isSidebarCollapsed ? "Slideshow" : undefined}
                >
                  <Film className="w-4 h-4 shrink-0" />
                  {!isSidebarCollapsed && <span>Slideshow</span>}
                </button>
                <button 
                  onClick={() => setEditorTab('rostos')}
                  className={`w-full flex items-center ${isSidebarCollapsed ? 'justify-center p-3' : 'gap-3 px-3 py-2'} font-medium text-sm rounded transition-colors ${editorTab === 'rostos' ? 'bg-[#D05634] text-white' : 'text-gray-600 hover:bg-gray-50'}`}
                  title={isSidebarCollapsed ? "Rostos (IA)" : undefined}
                >
                  <ScanFace className="w-4 h-4 shrink-0" />
                  {!isSidebarCollapsed && <span>Rostos (IA)</span>}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Main Editor Area */}
        {editorTab === 'midia' ? (
          <div className="flex-1 bg-[#fcfcfc] dark:bg-[#121212] flex flex-col p-8 min-w-0 min-h-0 overflow-y-auto">
            {/* Toolbar */}
            <div ref={mediaToolbarRef} className="flex flex-col gap-3 mb-5 pb-3.5 border-b border-gray-200 dark:border-zinc-800 shrink-0">
              <div className="flex flex-wrap items-center justify-between gap-4">
              {selectedMediaIndices.length > 0 ? (
                <div className="flex flex-wrap items-center gap-3">
                  <label className="flex items-center gap-2 cursor-pointer group" onClick={() => setSelectedMediaIndices([])}>
                    <div className="w-4 h-4 rounded-full border border-[#D05634] flex items-center justify-center transition-colors bg-white">
                      <div className="w-2 h-2 rounded-full bg-[#D05634]"></div>
                    </div>
                    <span className="text-sm font-medium text-gray-900 dark:text-white">{selectedMediaIndices.length} selecionadas</span>
                  </label>

                  <CategoryAssignMenu
                    categories={galleryCategories}
                    selectedCount={selectedMediaIndices.length}
                    activeCategoryFilter={editorCategoryFilter}
                    onAssignToCategory={handleAssignSelectionToCategory}
                    onCreateAndAssign={handleCreateAndAssignSelection}
                    onRemoveFromCategory={handleRemoveSelectionFromCategory}
                    onClearCategoriesFromSelection={handleClearCategoriesFromSelection}
                  />
                  
                  {selectedMediaIndices.length === 1 && (
                    <button 
                      onClick={handleUseSelectedAsCover}
                      className="flex items-center gap-2 bg-[#D05634] text-white px-4 py-1.5 rounded-lg text-sm font-medium hover:bg-[#b84a2b] transition-colors cursor-pointer"
                    >
                      <ImageIcon className="w-4 h-4" />
                      Usar como Capa
                    </button>
                  )}
                  
                  <button 
                    onClick={handleDeleteSelectedMedia}
                    className="flex items-center gap-2 bg-[#D05634] text-white px-4 py-1.5 rounded-lg text-sm font-medium hover:bg-[#b84a2b] transition-colors cursor-pointer"
                  >
                    <Trash className="w-4 h-4" />
                    Excluir
                  </button>
                </div>
              ) : (
                <label
                  className="flex items-center gap-2 cursor-pointer group"
                  onClick={() => setSelectedMediaIndices(visibleEditorMediaItems.map((item) => item.originalIndex))}
                >
                  <div className="w-4 h-4 rounded-full border border-gray-300 group-hover:border-[#D05634] flex items-center justify-center transition-colors"></div>
                  <span className="text-sm text-gray-700 group-hover:text-gray-900">
                    {editorCategoryFilter === '__all__'
                      ? 'Selecionar tudo'
                      : `Selecionar todas visíveis (${visibleEditorMediaItems.length})`}
                  </span>
                </label>
              )}
              
              <div className="flex items-center gap-6">
                <div className="relative" ref={sortMenuRef}>
                  <div 
                    onClick={() => setIsSortMenuOpen(!isSortMenuOpen)}
                    className="flex items-center gap-2 text-sm text-[#D05634] bg-[#FFF0EB] border border-transparent hover:border-[#D05634]/30 px-3 py-1.5 rounded-md font-medium cursor-pointer transition-colors"
                  >
                    {isSortingMedia ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <ArrowDownUp className="w-4 h-4" />
                    )}
                    <span>{isSortingMedia ? 'Ordenando...' : currentSort}</span>
                    <ChevronDown className="w-4 h-4 ml-1 opacity-70" />
                  </div>

                  {isSortMenuOpen && (
                    <div className="absolute top-full left-0 mt-2 w-56 bg-white rounded-xl shadow-xl border border-gray-100 py-2 z-50 animate-in fade-in slide-in-from-top-2">
                      <div className="px-3 pb-2 mb-2 border-b border-gray-50 text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                        Ordenar Arquivos
                      </div>
                      {['Hora: Novo → Antigo', 'Hora: Antigo → Novo', 'Nome: A-Z', 'Nome: Z-A'].map(option => (
                        <button 
                          key={option}
                          onClick={() => handleSort(option)}
                          className={`w-full flex items-center justify-between px-4 py-2.5 text-sm hover:bg-[#FFF0EB] transition-colors ${currentSort === option ? 'text-[#D05634] bg-[#FFF0EB]/30 font-bold' : 'text-gray-700'}`}
                        >
                          {option}
                          {currentSort === option && <Check className="w-4 h-4" />}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <button 
                    onClick={() => setEditorZoom(prev => Math.max(50, prev - 10))}
                    className="text-gray-900 hover:text-black bg-gray-100 p-1 rounded-full border border-transparent focus:outline-none"
                  >
                    <ZoomOut className="w-3.5 h-3.5"/>
                  </button>
                  <input 
                    type="range" 
                    min="50" 
                    max="150" 
                    value={editorZoom} 
                    onChange={e => setEditorZoom(Number(e.target.value))}
                    className="w-24 accent-[#D05634] h-1 bg-gray-200 rounded-lg appearance-none cursor-pointer" 
                  />
                  <button 
                    onClick={() => setEditorZoom(prev => Math.min(150, prev + 10))}
                    className="text-gray-900 hover:text-black bg-gray-100 p-1 rounded-full border border-transparent focus:outline-none"
                  >
                    <ZoomIn className="w-3.5 h-3.5"/>
                  </button>
                  <span className="text-sm text-gray-500 font-medium w-10 text-right">{editorZoom}%</span>
                </div>
              </div>
              </div>

              {media.length > 0 && (
                <EditorCategoryRibbon
                  categories={galleryCategories}
                  displayMode={categoryDisplayMode}
                  activeFilter={editorCategoryFilter}
                  totalMediaCount={media.length}
                  uncategorizedCount={uncategorizedCount}
                  categoryCounts={categoryCounts}
                  selectedCount={selectedMediaIndices.length}
                  onSelectFilter={(fid) => {
                    setEditorCategoryFilter(fid);
                    setSelectedMediaIndices([]);
                    lastSelectedMediaIndexRef.current = null;
                  }}
                  onCreateCategory={handleCreateCategory}
                  onRenameCategory={handleRenameCategory}
                  onDeleteCategory={handleDeleteCategory}
                  onMoveCategory={handleMoveCategory}
                  onChangeDisplayMode={handleChangeCategoryDisplayMode}
                  onEditCategoryBanner={(cat) => setEditingBannerCategoryId(cat.id)}
                />
              )}
            </div>

            {uploadErrorMessage && (
              <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 flex items-center justify-between gap-3 max-w-4xl mx-auto w-full">
                <div className="flex items-center gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                  <span>{uploadErrorMessage}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setUploadErrorMessage(null)}
                  className="text-red-500 hover:text-red-800 p-1 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Editor Content Area */}
            {isR2Configured === false && (
              <div id="cloudflare-r2-setup-guide" className="mb-6 p-4 bg-orange-50/80 border border-orange-200 rounded-xl text-xs max-w-4xl mx-auto w-full shadow-xs">
                <div className="flex gap-3 items-start">
                  <div className="px-2 py-0.5 rounded-full bg-orange-100 text-orange-800 font-bold shrink-0">Info</div>
                  <div className="flex-1 text-orange-800 leading-relaxed">
                    <strong>Armazenamento local ativo:</strong> suas fotos e vídeos estão sendo salvos diretamente no servidor. Se quiser também usar CDN Cloudflare R2, configure <code>R2_ACCOUNT_ID</code>, <code>R2_ACCESS_KEY_ID</code> e <code>R2_SECRET_ACCESS_KEY</code> nas configurações.
                  </div>
                </div>
              </div>
            )}

            {categoryFeedbackToast && (
              <div className="mb-4 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2 shrink-0">
                <Check className="w-4 h-4 shrink-0" />
                <span>{categoryFeedbackToast}</span>
              </div>
            )}

            {media.length === 0 ? (
              <div 
                onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
                onDrop={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                    fileInputRef.current!.files = e.dataTransfer.files;
                    handleFileSelect({ target: { files: e.dataTransfer.files } } as any);
                  }
                }}
                className="flex-1 min-h-[400px] border-2 border-dashed border-gray-200 rounded-[2rem] flex flex-col items-center justify-center hover:bg-gray-50/50 transition-colors overflow-hidden max-w-4xl mx-auto w-full"
              >
                <div className="w-16 h-16 bg-gray-50 shadow-sm rounded-2xl flex items-center justify-center mb-6 border border-gray-100 pointer-events-none">
                  <ImageIcon className="w-8 h-8 text-gray-400" />
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-2 pointer-events-none">Nenhuma mídia ainda</h3>
                <p className="text-gray-500 mb-6 max-w-sm text-center text-sm leading-relaxed pointer-events-none">
                  Arraste imagens ou vídeos (MP4, MOV, WebM) para cá ou clique no botão abaixo para fazer upload.
                </p>
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  className="bg-[#D05634] text-white px-6 py-2.5 rounded-lg font-medium hover:bg-[#b84a2b] transition-colors relative z-10 cursor-pointer"
                >
                  Procurar arquivos
                </button>
              </div>
            ) : visibleEditorMediaItems.length === 0 ? (
              <div className="flex-1 min-h-[280px] border-2 border-dashed border-gray-200 rounded-2xl flex flex-col items-center justify-center text-center p-8 bg-white">
                <p className="text-sm font-semibold text-gray-700 mb-1">Nenhuma foto nesta categoria ainda</p>
                <p className="text-xs text-gray-500 max-w-sm mb-4">
                  Volte para <strong>Todas</strong> ou <strong>Sem categoria</strong>, selecione uma ou várias fotos (use Shift + clique) e clique em <strong>Categoria</strong> para movê-las para cá.
                </p>
                <button
                  type="button"
                  onClick={() => setEditorCategoryFilter('__all__')}
                  className="px-4 py-2 rounded-lg bg-[#D05634] hover:bg-[#b84a2b] text-white text-xs font-semibold cursor-pointer"
                >
                  Ver todas as fotos
                </button>
              </div>
            ) : (
              <div 
                onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
                onDrop={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                    fileInputRef.current!.files = e.dataTransfer.files;
                    handleFileSelect({ target: { files: e.dataTransfer.files } } as any);
                  }
                }}
                className="grid gap-[2px] content-start min-h-[400px] shrink-0 pb-8"
                style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${200 * (100 / editorZoom)}px, 1fr))` }}
              >
                {visibleEditorMediaItems.map(({ url, originalIndex: i }) => {
                  const itemIsVideo = isVideoUrl(url, collection?.mediaMetadata);
                  const posterUrl = itemIsVideo ? getMediaThumbnailUrl(url, collection) : null;
                  const duration = itemIsVideo ? getMediaDuration(url, collection) : null;
                  const photoCats = getCategoriesForPhoto(url, galleryCategories);
                  return (
                    <div 
                      key={url + i} 
                      draggable={editorCategoryFilter === '__all__'}
                      onDragStart={(e) => handleMediaDragStart(e, i)}
                      onDragOver={handleMediaDragOver}
                      onDrop={(e) => handleMediaDrop(e, i)}
                      onDragEnd={handleMediaDragEnd}
                      onClick={(e) => toggleMediaSelection(i, e.shiftKey)}
                      className={`aspect-[4/3] sm:aspect-square border relative group cursor-pointer transition-all duration-200 select-none ${draggedMediaIndex === i ? 'opacity-30 border-dashed border-[#D05634] scale-95' : selectedMediaIndices.includes(i) ? 'border-[#D05634] ring-2 ring-[#D05634]' : 'border-gray-200 hover:border-[#D05634]'} bg-white shadow-sm hover:shadow-md flex items-center justify-center p-1 overflow-hidden`}
                    >
                      {itemIsVideo ? (
                        <GalleryVideoThumbnail
                          url={url}
                          posterUrl={posterUrl}
                          duration={duration}
                          className="w-full h-full object-cover"
                          allowInlinePlay={false}
                          onSelectClick={() => toggleMediaSelection(i)}
                          onExpand={() => setEditorLightboxIndex(i)}
                        />
                      ) : (
                        <>
                          <EditorMediaThumb
                            originalUrl={url}
                            driveFileId={
                              Array.isArray(collection?.mediaMetadata)
                                ? collection.mediaMetadata.find((m: any) => m?.url === url)?.driveFileId
                                : collection?.mediaMetadata?.[String(i)]?.driveFileId
                            }
                          />
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditorLightboxIndex(i);
                            }}
                            title="Visualizar mídia"
                            className="absolute bottom-3 right-3 p-2 rounded-full bg-black/55 hover:bg-[#D05634] text-white opacity-0 group-hover:opacity-100 transition-all shadow-md cursor-pointer"
                          >
                            <Maximize className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                      {photoCats.length > 0 && (
                        <div className="absolute bottom-2 left-2 z-20 flex flex-wrap gap-1 max-w-[75%] pointer-events-none">
                          {photoCats.slice(0, 2).map((pc) => (
                            <span
                              key={pc.id}
                              className="px-1.5 py-0.5 rounded bg-black/65 backdrop-blur-xs text-white text-[10px] font-medium truncate max-w-[110px]"
                            >
                              {pc.name}
                            </span>
                          ))}
                        </div>
                      )}
                      <div className={`absolute top-3 left-3 z-20 w-5 h-5 rounded-full border ${selectedMediaIndices.includes(i) ? 'border-[#D05634] bg-[#D05634] text-white' : 'border-gray-300 bg-white/90 opacity-0 group-hover:opacity-100'} transition-opacity flex items-center justify-center shadow-sm pointer-events-none`}>
                        {selectedMediaIndices.includes(i) && <Check className="w-3 h-3" strokeWidth={3} />}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Floating Dropdown Action Menu when top toolbar is scrolled out of view */}
            {selectedMediaIndices.length > 0 && isToolbarOutOfView && (
              <div
                ref={floatingSelectionMenuRef}
                className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[120] flex flex-col items-center animate-in fade-in slide-in-from-bottom-4 duration-200"
              >
                {isFloatingSelectionMenuOpen && (
                  <div className="mb-2.5 w-72 bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-zinc-700 py-2 overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-150">
                    <div className="px-4 py-2 border-b border-gray-100 dark:border-zinc-800 text-[11px] font-bold uppercase tracking-wider text-gray-400 dark:text-zinc-500">
                      Ações da Seleção ({selectedMediaIndices.length})
                    </div>

                    {/* Categorias existentes + Criar nova categoria */}
                    <div className="py-1.5 border-b border-gray-100 dark:border-zinc-800">
                      <div className="px-4 py-1 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-gray-400 dark:text-zinc-500">
                        <Tag className="w-3 h-3 text-[#D05634]" />
                        <span>Mover para categoria</span>
                      </div>

                      {galleryCategories.length > 0 && (
                        <div className="max-h-40 overflow-y-auto py-0.5">
                          {galleryCategories.map((cat) => (
                            <button
                              key={cat.id}
                              type="button"
                              onClick={() => handleAssignSelectionToCategory(cat.id, true)}
                              className="w-full flex items-center justify-between gap-2 px-4 py-2 text-xs font-medium text-gray-800 dark:text-zinc-100 hover:bg-[#FFF0EB] dark:hover:bg-zinc-800 hover:text-[#D05634] transition-colors cursor-pointer text-left"
                            >
                              <span className="truncate">{cat.name}</span>
                              <span className="text-[10px] text-gray-400 tabular-nums shrink-0">
                                {cat.photoKeys?.length || 0}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}

                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          const trimmed = floatingNewCategoryName.trim();
                          if (!trimmed) return;
                          handleCreateAndAssignSelection(trimmed);
                          setFloatingNewCategoryName('');
                        }}
                        className="px-3 pt-1.5 pb-1 flex items-center gap-1.5"
                      >
                        <input
                          type="text"
                          value={floatingNewCategoryName}
                          onChange={(e) => setFloatingNewCategoryName(e.target.value)}
                          placeholder="+ Criar nova categoria..."
                          className="flex-1 min-w-0 px-2.5 py-1.5 text-xs rounded-lg border border-gray-200 dark:border-zinc-700 bg-gray-50 dark:bg-zinc-800 text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-none focus:border-[#D05634]"
                        />
                        <button
                          type="submit"
                          disabled={!floatingNewCategoryName.trim()}
                          title="Criar categoria e mover selecionadas"
                          className="px-2.5 py-1.5 rounded-lg bg-[#D05634] hover:bg-[#b84a2b] disabled:opacity-40 text-white text-xs font-semibold cursor-pointer shrink-0 flex items-center gap-1"
                        >
                          <FolderPlus className="w-3.5 h-3.5" />
                        </button>
                      </form>
                    </div>

                    {selectedMediaIndices.length === 1 && (
                      <button
                        type="button"
                        onClick={handleUseSelectedAsCover}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-gray-800 dark:text-zinc-100 hover:bg-[#FFF0EB] dark:hover:bg-zinc-800 hover:text-[#D05634] transition-colors cursor-pointer text-left"
                      >
                        <ImageIcon className="w-4 h-4 text-[#D05634] shrink-0" />
                        <span>Usar como Capa</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handleDeleteSelectedMedia}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer text-left"
                    >
                      <Trash className="w-4 h-4 shrink-0" />
                      <span>
                        {selectedMediaIndices.length === 1
                          ? 'Excluir foto selecionada'
                          : `Excluir ${selectedMediaIndices.length} selecionadas`}
                      </span>
                    </button>

                    {selectedMediaIndices.length < media.length && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedMediaIndices(media.map((_, i) => i));
                          setIsFloatingSelectionMenuOpen(false);
                        }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-gray-700 dark:text-zinc-200 hover:bg-gray-50 dark:hover:bg-zinc-800 transition-colors cursor-pointer text-left border-t border-gray-100 dark:border-zinc-800"
                      >
                        <Check className="w-4 h-4 text-gray-400 shrink-0" />
                        <span>Selecionar tudo ({media.length})</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setSelectedMediaIndices([]);
                        setIsFloatingSelectionMenuOpen(false);
                      }}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-gray-500 dark:text-zinc-400 hover:bg-gray-50 dark:hover:bg-zinc-800 transition-colors cursor-pointer text-left border-t border-gray-100 dark:border-zinc-800"
                    >
                      <X className="w-4 h-4 shrink-0" />
                      <span>Limpar seleção</span>
                    </button>
                  </div>
                )}

                <div className="flex items-center gap-2 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md border border-gray-200 dark:border-zinc-700 shadow-2xl rounded-full px-3.5 py-2">
                  <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-gray-900 dark:text-white pl-1 pr-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#D05634]" />
                    {selectedMediaIndices.length}{' '}
                    {selectedMediaIndices.length === 1 ? 'selecionada' : 'selecionadas'}
                  </span>

                  <CategoryAssignMenu
                    categories={galleryCategories}
                    selectedCount={selectedMediaIndices.length}
                    activeCategoryFilter={editorCategoryFilter}
                    alignUp
                    onAssignToCategory={handleAssignSelectionToCategory}
                    onCreateAndAssign={handleCreateAndAssignSelection}
                    onRemoveFromCategory={handleRemoveSelectionFromCategory}
                    onClearCategoriesFromSelection={handleClearCategoriesFromSelection}
                  />

                  <button
                    type="button"
                    onClick={() => setIsFloatingSelectionMenuOpen((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 bg-[#D05634] hover:bg-[#b84a2b] text-white px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                  >
                    <span>Ações</span>
                    <ChevronDown
                      className={`w-4 h-4 transition-transform duration-150 ${
                        isFloatingSelectionMenuOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedMediaIndices([]);
                      setIsFloatingSelectionMenuOpen(false);
                    }}
                    className="p-1.5 rounded-full text-gray-400 hover:text-gray-700 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                    title="Limpar seleção"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : editorTab === 'videos' || editorTab === 'design' || editorTab === 'layout' || editorTab === 'privacidade' || editorTab === 'download' || editorTab === 'aparencia' || editorTab === 'loja' || editorTab === 'album' || editorTab === 'slideshow' || editorTab === 'rostos' ? (
          <div className="flex-1 flex min-h-0 overflow-hidden bg-[#fafafa] dark:bg-zinc-950">
            {/* Sidebar */}
            <div className={`${editorTab === 'rostos' || editorTab === 'videos' ? 'w-96' : 'w-80'} border-r border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-y-auto min-h-0 h-full shrink-0 ${editorTab === 'design' ? 'p-4 space-y-3' : 'p-6 space-y-8'}`}>
              {editorTab === 'design' ? (
                <>
                  {/* Hidden file input dedicated to cover video upload */}
                  <input
                    ref={coverVideoInputRef}
                    type="file"
                    accept="video/*,.mp4,.mov,.webm,.m4v"
                    className="hidden"
                    onChange={handleCoverVideoFileUpload}
                  />

                  {/* 1. Capa & Apresentação (Full Screen + Imagem ou Vídeo) */}
                  <EditorAccordionSection
                    title="Capa & Apresentação"
                    icon={collection?.coverFullScreen ? <Maximize2 className="w-4 h-4" /> : collection?.coverMediaType === 'video' ? <Video className="w-4 h-4" /> : <ImageIcon className="w-4 h-4" />}
                    summary={`${collection?.coverFullScreen ? 'Tela Cheia (Full Screen)' : 'Banner Padrão'} · ${collection?.coverMediaType === 'video' ? 'Vídeo' : 'Imagem'}`}
                    isOpen={Boolean(openDesignSections['cover_image'])}
                    onToggle={() => toggleDesignSection('cover_image')}
                  >
                    <div className="space-y-4">
                      {/* Modo de Apresentação: Banner Padrão vs Tela Cheia (Full Screen) */}
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-zinc-400 mb-2">
                          Formato da Capa
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => onUpdateCollection(collection.id, { coverFullScreen: false })}
                            className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col gap-1.5 ${
                              !collection?.coverFullScreen
                                ? 'border-[#D05634] bg-[#FFF0EB] dark:bg-[#D05634]/15 text-[#D05634]'
                                : 'border-gray-200 dark:border-zinc-700 text-gray-600 dark:text-zinc-400 hover:bg-gray-50 dark:hover:bg-zinc-800'
                            }`}
                          >
                            <div className="w-full h-7 rounded border border-current/40 flex flex-col overflow-hidden">
                              <div className="h-4 bg-current/25 w-full" />
                              <div className="flex-1 bg-transparent grid grid-cols-3 gap-0.5 p-0.5">
                                <div className="bg-current/20 rounded-[1px]" />
                                <div className="bg-current/20 rounded-[1px]" />
                                <div className="bg-current/20 rounded-[1px]" />
                              </div>
                            </div>
                            <span className="text-xs font-bold leading-tight">Banner Padrão</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => onUpdateCollection(collection.id, { coverFullScreen: true })}
                            className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col gap-1.5 ${
                              collection?.coverFullScreen
                                ? 'border-[#D05634] bg-[#FFF0EB] dark:bg-[#D05634]/15 text-[#D05634]'
                                : 'border-gray-200 dark:border-zinc-700 text-gray-600 dark:text-zinc-400 hover:bg-gray-50 dark:hover:bg-zinc-800'
                            }`}
                          >
                            <div className="w-full h-7 rounded border border-current/40 bg-current/25 flex items-center justify-center relative">
                              <Maximize2 className="w-3.5 h-3.5 opacity-80" />
                            </div>
                            <span className="text-xs font-bold leading-tight">Tela Cheia (Full Screen)</span>
                          </button>
                        </div>

                        {collection?.coverFullScreen && (
                          <div className="mt-2.5 p-2.5 rounded-xl bg-gray-50 dark:bg-zinc-800/60 border border-gray-200/80 dark:border-zinc-700 space-y-3">
                            {/* Botão Ver Galeria */}
                            <div className="space-y-2">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[11px] font-semibold text-gray-700 dark:text-zinc-200">
                                  Botão “Ver Galeria” na base
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    onUpdateCollection(collection.id, {
                                      coverFullScreenShowScrollCue: collection?.coverFullScreenShowScrollCue === false,
                                    })
                                  }
                                  className={`w-9 h-5 rounded-full flex items-center px-0.5 transition-colors cursor-pointer ${
                                    collection?.coverFullScreenShowScrollCue !== false ? 'bg-[#D05634]' : 'bg-gray-300 dark:bg-zinc-600'
                                  }`}
                                >
                                  <span
                                    className={`w-4 h-4 rounded-full bg-white shadow-sm transition-transform ${
                                      collection?.coverFullScreenShowScrollCue !== false ? 'translate-x-4' : 'translate-x-0'
                                    }`}
                                  />
                                </button>
                              </div>
                              {collection?.coverFullScreenShowScrollCue !== false && (
                                <input
                                  type="text"
                                  value={collection?.coverFullScreenCueLabel ?? 'Ver Galeria'}
                                  onChange={(e) => onUpdateCollection(collection.id, { coverFullScreenCueLabel: e.target.value })}
                                  placeholder="Ex: Ver Galeria"
                                  className="w-full border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 rounded-lg px-2.5 py-1.5 text-xs text-gray-800 dark:text-zinc-100 focus:outline-none focus:border-[#D05634]"
                                />
                              )}
                            </div>

                            {/* Margem Opcional no Tela Cheia */}
                            <div className="pt-2.5 border-t border-gray-200/80 dark:border-zinc-700/80 space-y-2">
                              <div className="flex items-center justify-between text-[11px]">
                                <span className="font-semibold text-gray-700 dark:text-zinc-200">
                                  Margem no Tela Cheia (Opcional)
                                </span>
                                <span className="font-bold text-[#D05634] tabular-nums">
                                  {(collection?.coverFullScreenMargin ?? 0) === 0 ? 'Sem margem' : `${collection?.coverFullScreenMargin}px`}
                                </span>
                              </div>
                              <input
                                type="range"
                                min="0"
                                max="56"
                                step="4"
                                value={collection?.coverFullScreenMargin ?? 0}
                                onChange={(e) =>
                                  onUpdateCollection(collection.id, { coverFullScreenMargin: Number(e.target.value) })
                                }
                                className="w-full accent-[#D05634] h-1.5 bg-gray-200 dark:bg-zinc-700 rounded-lg appearance-none cursor-pointer"
                              />
                              <div className="grid grid-cols-4 gap-1">
                                {[
                                  { label: '0px', val: 0 },
                                  { label: '16px', val: 16 },
                                  { label: '28px', val: 28 },
                                  { label: '44px', val: 44 },
                                ].map((preset) => (
                                  <button
                                    key={preset.val}
                                    type="button"
                                    onClick={() => onUpdateCollection(collection.id, { coverFullScreenMargin: preset.val })}
                                    className={`py-1 rounded-md text-[10px] font-semibold border transition-colors cursor-pointer ${
                                      (collection?.coverFullScreenMargin ?? 0) === preset.val
                                        ? 'border-[#D05634] bg-[#FFF0EB] text-[#D05634]'
                                        : 'border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-gray-600 dark:text-zinc-300'
                                    }`}
                                  >
                                    {preset.label}
                                  </button>
                                ))}
                              </div>

                              {(collection?.coverFullScreenMargin ?? 0) > 0 && (
                                <div className="pt-1.5 flex items-center justify-between gap-2">
                                  <span className="text-[10.5px] font-medium text-gray-600 dark:text-zinc-300">
                                    Cor da moldura:
                                  </span>
                                  <div className="flex items-center gap-1.5">
                                    {[
                                      { label: 'Tema', color: '' },
                                      { label: 'Branco', color: '#FFFFFF' },
                                      { label: 'Areia', color: '#F8F5F0' },
                                      { label: 'Champanhe', color: '#DFCF95' },
                                      { label: 'Escuro', color: '#121212' },
                                    ].map((sw) => {
                                      const active = (collection?.coverFullScreenFrameColor || '') === sw.color;
                                      return (
                                        <button
                                          key={sw.label}
                                          type="button"
                                          title={sw.label}
                                          onClick={() => onUpdateCollection(collection.id, { coverFullScreenFrameColor: sw.color })}
                                          className={`w-5 h-5 rounded-full border cursor-pointer transition-transform ${
                                            active ? 'ring-2 ring-[#D05634] ring-offset-1 scale-110' : 'border-gray-300'
                                          }`}
                                          style={{
                                            background: sw.color || 'linear-gradient(135deg, #fff 50%, #e5e7eb 50%)'
                                          }}
                                        />
                                      );
                                    })}
                                    <input
                                      type="color"
                                      title="Cor personalizada"
                                      value={collection?.coverFullScreenFrameColor || '#FFFFFF'}
                                      onChange={(e) =>
                                        onUpdateCollection(collection.id, { coverFullScreenFrameColor: e.target.value })
                                      }
                                      className="w-5 h-5 rounded cursor-pointer border-0 p-0 bg-transparent"
                                    />
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Tipo de Mídia da Capa: Imagem vs Vídeo */}
                      <div className="pt-2 border-t border-gray-100 dark:border-zinc-800">
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-zinc-400 mb-2">
                          Mídia da Capa
                        </label>
                        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-gray-100 dark:bg-zinc-800">
                          <button
                            type="button"
                            onClick={() => onUpdateCollection(collection.id, { coverMediaType: 'image' })}
                            className={`py-1.5 px-2.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                              (collection?.coverMediaType || 'image') === 'image'
                                ? 'bg-white dark:bg-zinc-900 text-[#D05634] shadow-xs'
                                : 'text-gray-600 dark:text-zinc-400 hover:text-gray-900 dark:hover:text-zinc-200'
                            }`}
                          >
                            <ImageIcon className="w-3.5 h-3.5" />
                            <span>Imagem</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onUpdateCollection(collection.id, { coverMediaType: 'video' })}
                            className={`py-1.5 px-2.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                              collection?.coverMediaType === 'video'
                                ? 'bg-white dark:bg-zinc-900 text-[#D05634] shadow-xs'
                                : 'text-gray-600 dark:text-zinc-400 hover:text-gray-900 dark:hover:text-zinc-200'
                            }`}
                          >
                            <Video className="w-3.5 h-3.5" />
                            <span>Vídeo</span>
                          </button>
                        </div>
                      </div>

                      {/* Enquadramento X/Y + Miniatura (Imagem ou Vídeo) */}
                      <div className="space-y-3">
                        <div className="flex items-stretch gap-2">
                          {/* Lateral Esquerda: Controle Vertical (Y) */}
                          <div className="flex flex-col items-center justify-between py-0.5 w-7 shrink-0">
                            <span className="text-[9px] font-bold text-gray-400 dark:text-zinc-500 uppercase leading-none">Y</span>
                            <div className="flex-1 flex items-center justify-center relative w-6 min-h-[116px] overflow-visible">
                              <input
                                type="range"
                                min="0"
                                max="100"
                                value={collection?.coverPositionY ?? 50}
                                onChange={(e) => onUpdateCollection(collection.id, { coverPositionY: Number(e.target.value) })}
                                title={`Posição vertical (Y): ${collection?.coverPositionY ?? 50}%`}
                                className="absolute w-24 rotate-90 appearance-none bg-gray-200 dark:bg-zinc-700 h-1.5 rounded-lg accent-[#D05634] cursor-pointer"
                              />
                            </div>
                            <span className="text-[9px] font-semibold text-gray-500 dark:text-zinc-400 tabular-nums leading-none">
                              {collection?.coverPositionY ?? 50}%
                            </span>
                          </div>

                          {/* Miniatura da Capa + Barra Horizontal (X) logo abaixo */}
                          <div className="flex-1 min-w-0 flex flex-col gap-2">
                            <div className="aspect-[896/500] rounded-lg bg-gray-100 dark:bg-zinc-800 overflow-hidden border border-gray-200 dark:border-zinc-700 relative">
                              {collection?.coverMediaType === 'video' && collection?.coverVideoUrl ? (
                                (() => {
                                  const resolved = resolveCoverVideoEmbed(collection.coverVideoUrl);
                                  if (resolved?.type === 'iframe') {
                                    return (
                                      <div className="w-full h-full bg-zinc-900 flex flex-col items-center justify-center text-white/90 gap-1 px-2 text-center">
                                        <Video className="w-6 h-6 text-[#D05634]" />
                                        <span className="text-[11px] font-semibold">Vídeo externo conectado</span>
                                      </div>
                                    );
                                  }
                                  return (
                                    <video
                                      key={collection.coverVideoUrl}
                                      src={collection.coverVideoUrl}
                                      poster={collection?.image || undefined}
                                      autoPlay
                                      muted
                                      loop
                                      playsInline
                                      className="w-full h-full object-cover"
                                      style={{ objectPosition: `${collection?.coverPositionX ?? 50}% ${collection?.coverPositionY ?? 50}%` }}
                                    />
                                  );
                                })()
                              ) : collection?.coverMediaType === 'video' ? (
                                <div className="w-full h-full flex flex-col items-center justify-center text-gray-400 gap-1.5 px-3 text-center">
                                  <Video className="w-6 h-6 opacity-50" />
                                  <span className="text-[11px]">Envie ou escolha um vídeo abaixo</span>
                                </div>
                              ) : collection?.image ? (
                                <>
                                  <img
                                    src={collection.image}
                                    alt={collection?.title || 'Capa'}
                                    className="w-full h-full object-cover"
                                    style={{ objectPosition: `${collection?.coverPositionX ?? 50}% ${collection?.coverPositionY ?? 50}%` }}
                                    referrerPolicy="no-referrer"
                                  />
                                  {collection?.coverGrainEnabled && (
                                    <div
                                      className="absolute inset-0 pointer-events-none mix-blend-overlay"
                                      style={{
                                        backgroundImage: FILM_GRAIN_SVG_URI,
                                        opacity: Math.min(0.45, Math.max(0.04, ((Number(collection?.coverGrainIntensity) || 32) / 100) * 0.42)),
                                      }}
                                    />
                                  )}
                                </>
                              ) : (
                                <div className="w-full h-full flex flex-col items-center justify-center text-gray-400 gap-2">
                                  <ImageIcon className="w-6 h-6 opacity-50" />
                                  <span className="text-xs">Sem Capa</span>
                                </div>
                              )}
                            </div>

                            {/* Lateral Inferior: Controle Horizontal (X) */}
                            <div className="flex items-center gap-2">
                              <span className="text-[9px] font-bold text-gray-400 dark:text-zinc-500 uppercase shrink-0">X</span>
                              <input
                                type="range"
                                min="0"
                                max="100"
                                value={collection?.coverPositionX ?? 50}
                                onChange={(e) => onUpdateCollection(collection.id, { coverPositionX: Number(e.target.value) })}
                                title={`Posição horizontal (X): ${collection?.coverPositionX ?? 50}%`}
                                className="flex-1 accent-[#D05634] h-1.5 bg-gray-200 dark:bg-zinc-700 rounded-lg appearance-none cursor-pointer"
                              />
                              <span className="text-[9px] font-semibold text-gray-500 dark:text-zinc-400 tabular-nums shrink-0 w-7 text-right">
                                {collection?.coverPositionX ?? 50}%
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <p className="text-[11px] text-gray-400 dark:text-zinc-500 leading-snug">
                            Arraste as barras laterais para enquadrar a capa.
                          </p>
                          {((collection?.coverPositionX ?? 50) !== 50 || (collection?.coverPositionY ?? 50) !== 50) && (
                            <button
                              type="button"
                              onClick={() => onUpdateCollection(collection.id, { coverPositionX: 50, coverPositionY: 50 })}
                              className="text-[11px] font-semibold text-[#D05634] hover:underline shrink-0 cursor-pointer"
                            >
                              Centralizar
                            </button>
                          )}
                        </div>

                        {collection?.coverMediaType === 'video' ? (
                          <div className="space-y-2.5 pt-1">
                            <div className="flex gap-2">
                              <button
                                type="button"
                                disabled={coverVideoUploading}
                                onClick={() => coverVideoInputRef.current?.click()}
                                className="flex-1 flex items-center justify-center gap-2 py-2 px-3 text-xs font-bold rounded-lg bg-[#D05634] hover:bg-[#b84a2b] text-white transition-colors cursor-pointer disabled:opacity-60"
                              >
                                {coverVideoUploading ? (
                                  <>
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    <span>Enviando ({coverVideoUploadProgress}%)...</span>
                                  </>
                                ) : (
                                  <>
                                    <Upload className="w-3.5 h-3.5" />
                                    <span>{collection?.coverVideoUrl ? 'Trocar Vídeo' : 'Enviar Vídeo'}</span>
                                  </>
                                )}
                              </button>
                              {collection?.coverVideoUrl && (
                                <button
                                  type="button"
                                  onClick={() => onUpdateCollection(collection.id, { coverVideoUrl: null })}
                                  className="p-2 bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-500/20 rounded-lg transition-colors border border-red-100 dark:border-red-500/20 cursor-pointer"
                                  title="Remover Vídeo da Capa"
                                >
                                  <X className="w-4 h-4" />
                                </button>
                              )}
                            </div>

                            {coverVideoError && (
                              <p className="text-[11px] text-red-600 dark:text-red-400 leading-snug">{coverVideoError}</p>
                            )}

                            {/* Escolher vídeo já existente na galeria */}
                            {collectionVideoItems.length > 0 && (
                              <div>
                                <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-zinc-400 mb-1">
                                  Ou usar vídeo desta galeria
                                </label>
                                <select
                                  value={collectionVideoItems.includes(collection?.coverVideoUrl || '') ? collection.coverVideoUrl : ''}
                                  onChange={(e) => {
                                    if (e.target.value) {
                                      onUpdateCollection(collection.id, { coverMediaType: 'video', coverVideoUrl: e.target.value });
                                    }
                                  }}
                                  className="w-full border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 rounded-lg px-2.5 py-1.5 text-xs text-gray-700 dark:text-zinc-200 focus:outline-none focus:border-[#D05634]"
                                >
                                  <option value="">Selecionar vídeo da galeria...</option>
                                  {collectionVideoItems.map((vidUrl, idx) => (
                                    <option key={vidUrl} value={vidUrl}>
                                      {getFilenameFromUrl(vidUrl, 'video', idx)}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            )}

                            {/* Link direto de vídeo (MP4 / WebM / YouTube / Vimeo) */}
                            <div>
                              <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-zinc-400 mb-1">
                                Ou colar link do vídeo (MP4, YouTube ou Vimeo)
                              </label>
                              <input
                                type="url"
                                value={collection?.coverVideoUrl || ''}
                                onChange={(e) => onUpdateCollection(collection.id, { coverVideoUrl: e.target.value.trim() || null })}
                                placeholder="https://..."
                                className="w-full border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 rounded-lg px-2.5 py-1.5 text-xs text-gray-800 dark:text-zinc-100 focus:outline-none focus:border-[#D05634]"
                              />
                            </div>

                            {/* Controle do botão de áudio no vídeo */}
                            <div className="flex items-center justify-between gap-2 pt-1">
                              <span className="text-[11px] font-medium text-gray-600 dark:text-zinc-400">
                                Permitir botão de som na capa
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateCollection(collection.id, {
                                    coverVideoAllowAudio: collection?.coverVideoAllowAudio === false,
                                  })
                                }
                                className={`w-9 h-5 rounded-full flex items-center px-0.5 transition-colors cursor-pointer ${
                                  collection?.coverVideoAllowAudio !== false ? 'bg-[#D05634]' : 'bg-gray-300 dark:bg-zinc-600'
                                }`}
                              >
                                <span
                                  className={`w-4 h-4 rounded-full bg-white shadow-sm transition-transform ${
                                    collection?.coverVideoAllowAudio !== false ? 'translate-x-4' : 'translate-x-0'
                                  }`}
                                />
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => setEditorTab('midia')}
                              className="flex-1 flex items-center justify-center gap-2 py-2 text-sm font-medium border border-gray-200 dark:border-zinc-700 rounded-lg text-gray-700 dark:text-zinc-200 hover:bg-gray-50 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                            >
                              <Upload className="w-4 h-4" />
                              Trocar
                            </button>
                            <button
                              type="button"
                              onClick={() => onUpdateCollection(collection.id, { image: null })}
                              className="p-2 bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-500/20 rounded-lg transition-colors border border-red-100 dark:border-red-500/20 cursor-pointer"
                              title="Remover Capa"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </EditorAccordionSection>

                  {/* 2. Textos e Fontes da Capa (Desktop & Mobile + Caixas Extras) */}
                  <EditorAccordionSection
                    title="Textos e Fontes da Capa"
                    icon={<Type className="w-4 h-4" />}
                    summary={`${resolvedCoverFont} · ${(collection?.showTitleOnCover !== false ? 1 : 0) + (collection?.showDateOnCover !== false ? 1 : 0) + coverExtraTexts.length} texto(s)`}
                    isOpen={Boolean(openDesignSections['cover_texts'])}
                    onToggle={() => toggleDesignSection('cover_texts')}
                  >
                    <div className="space-y-4">
                      {/* Fonte principal da capa */}
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-zinc-400 mb-1.5">
                          Fonte Padrão da Capa
                        </label>
                        <select
                          value={resolvedCoverFont}
                          onChange={(e) => onUpdateCollection(collection.id, { coverFontFamily: e.target.value })}
                          style={{ fontFamily: resolveCoverFontStack(resolvedCoverFont) }}
                          className="w-full border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-sm text-gray-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#D05634]/20 focus:border-[#D05634]"
                        >
                          {COVER_FONT_OPTIONS.map((font) => (
                            <option key={font.value} value={font.value} style={{ fontFamily: font.stack }}>
                              {font.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Caixa 1: Título Principal */}
                      {collection?.showTitleOnCover !== false ? (
                        <div className="rounded-lg border border-gray-200 dark:border-zinc-800 bg-gray-50/70 dark:bg-zinc-800/40 p-3 space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-gray-800 dark:text-zinc-200">Título Principal</span>
                            <button
                              type="button"
                              onClick={() => onUpdateCollection(collection.id, { showTitleOnCover: false })}
                              className="p-1 text-gray-400 hover:text-red-500 dark:hover:text-red-400 rounded transition-colors cursor-pointer"
                              title="Deletar texto do título na capa"
                            >
                              <Trash className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <input
                            type="text"
                            value={collection?.coverTitle ?? ''}
                            onChange={(e) => onUpdateCollection(collection.id, { coverTitle: e.target.value })}
                            placeholder={collection?.title || 'Título exibido na capa'}
                            className="w-full border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 rounded-lg px-2.5 py-1.5 text-sm text-gray-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#D05634]/20 focus:border-[#D05634]"
                          />

                          <div>
                            <label className="block text-[10px] font-semibold text-gray-500 dark:text-zinc-400 mb-1">
                              Tipo de Fonte
                            </label>
                            <select
                              value={collection?.coverTitleFont || ''}
                              onChange={(e) => onUpdateCollection(collection.id, { coverTitleFont: e.target.value })}
                              className="w-full border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 rounded-lg px-2.5 py-1.5 text-xs text-gray-800 dark:text-zinc-200 focus:outline-none focus:border-[#D05634]"
                            >
                              <option value="">Usar fonte padrão ({resolvedCoverFont})</option>
                              {COVER_FONT_OPTIONS.map((font) => (
                                <option key={font.value} value={font.value}>
                                  {font.label}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="grid grid-cols-1 gap-2.5 pt-1">
                            <div>
                              <div className="flex items-center justify-between text-[11px] mb-1">
                                <span className="flex items-center gap-1 text-gray-600 dark:text-zinc-400 font-medium">
                                  <Monitor className="w-3 h-3" /> Tamanho Desktop
                                </span>
                                <span className="font-bold text-gray-800 dark:text-zinc-200 tabular-nums">{resolvedTitleSizeDesktop}px</span>
                              </div>
                              <input
                                type="range"
                                min="20"
                                max="110"
                                value={resolvedTitleSizeDesktop}
                                onChange={(e) => onUpdateCollection(collection.id, { coverTitleSizeDesktop: Number(e.target.value) })}
                                className="w-full accent-[#D05634] h-1.5 bg-gray-200 dark:bg-zinc-700 rounded-lg appearance-none cursor-pointer"
                              />
                            </div>
                            <div>
                              <div className="flex items-center justify-between text-[11px] mb-1">
                                <span className="flex items-center gap-1 text-gray-600 dark:text-zinc-400 font-medium">
                                  <Smartphone className="w-3 h-3" /> Tamanho Mobile
                                </span>
                                <span className="font-bold text-[#D05634] tabular-nums">{resolvedTitleSizeMobile}px</span>
                              </div>
                              <input
                                type="range"
                                min="14"
                                max="56"
                                value={resolvedTitleSizeMobile}
                                onChange={(e) => onUpdateCollection(collection.id, { coverTitleSizeMobile: Number(e.target.value) })}
                                className="w-full accent-[#D05634] h-1.5 bg-gray-200 dark:bg-zinc-700 rounded-lg appearance-none cursor-pointer"
                              />
                            </div>
                            <div className="pt-1">
                              <span className="block text-[10px] font-semibold text-gray-500 dark:text-zinc-400 mb-1.5">
                                Espaçamento das Letras (Tracking)
                              </span>
                              <div className="grid grid-cols-4 gap-1">
                                {[
                                  { label: 'Compacto', val: '-0.02em' },
                                  { label: 'Normal', val: '0em' },
                                  { label: 'Elegante', val: '0.12em' },
                                  { label: 'Amplo', val: '0.32em' },
                                ].map((sp) => {
                                  const active = (collection?.coverTitleLetterSpacing ?? '0em') === sp.val;
                                  return (
                                    <button
                                      key={sp.val}
                                      type="button"
                                      onClick={() => onUpdateCollection(collection.id, { coverTitleLetterSpacing: sp.val })}
                                      className={`py-1 rounded-md text-[10px] font-semibold border transition-colors cursor-pointer ${
                                        active
                                          ? 'border-[#D05634] bg-[#FFF0EB] text-[#D05634]'
                                          : 'border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-gray-600 dark:text-zinc-300'
                                      }`}
                                    >
                                      {sp.label}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onUpdateCollection(collection.id, { showTitleOnCover: true })}
                          className="w-full py-2 px-3 rounded-lg border border-dashed border-gray-300 dark:border-zinc-700 text-xs font-medium text-gray-500 dark:text-zinc-400 hover:border-[#D05634] hover:text-[#D05634] transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" /> Restaurar Título Principal
                        </button>
                      )}

                      {/* Caixa 2: Data / Subtítulo */}
                      {collection?.showDateOnCover !== false ? (
                        <div className="rounded-lg border border-gray-200 dark:border-zinc-800 bg-gray-50/70 dark:bg-zinc-800/40 p-3 space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-gray-800 dark:text-zinc-200">Data / Subtítulo</span>
                            <button
                              type="button"
                              onClick={() => onUpdateCollection(collection.id, { showDateOnCover: false })}
                              className="p-1 text-gray-400 hover:text-red-500 dark:hover:text-red-400 rounded transition-colors cursor-pointer"
                              title="Deletar data/subtítulo da capa"
                            >
                              <Trash className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <input
                            type="text"
                            value={collection?.coverDateText ?? ''}
                            onChange={(e) => onUpdateCollection(collection.id, { coverDateText: e.target.value })}
                            placeholder={collection?.date || 'Ex: 09/12/2026 ou Florianópolis, SC'}
                            className="w-full border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 rounded-lg px-2.5 py-1.5 text-sm text-gray-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#D05634]/20 focus:border-[#D05634]"
                          />

                          <div>
                            <label className="block text-[10px] font-semibold text-gray-500 dark:text-zinc-400 mb-1">
                              Tipo de Fonte
                            </label>
                            <select
                              value={collection?.coverDateFont || ''}
                              onChange={(e) => onUpdateCollection(collection.id, { coverDateFont: e.target.value })}
                              className="w-full border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 rounded-lg px-2.5 py-1.5 text-xs text-gray-800 dark:text-zinc-200 focus:outline-none focus:border-[#D05634]"
                            >
                              <option value="">Usar fonte padrão ({resolvedCoverFont})</option>
                              {COVER_FONT_OPTIONS.map((font) => (
                                <option key={font.value} value={font.value}>
                                  {font.label}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="grid grid-cols-1 gap-2.5 pt-1">
                            <div>
                              <div className="flex items-center justify-between text-[11px] mb-1">
                                <span className="flex items-center gap-1 text-gray-600 dark:text-zinc-400 font-medium">
                                  <Monitor className="w-3 h-3" /> Tamanho Desktop
                                </span>
                                <span className="font-bold text-gray-800 dark:text-zinc-200 tabular-nums">{resolvedDateSizeDesktop}px</span>
                              </div>
                              <input
                                type="range"
                                min="10"
                                max="48"
                                value={resolvedDateSizeDesktop}
                                onChange={(e) => onUpdateCollection(collection.id, { coverDateSizeDesktop: Number(e.target.value) })}
                                className="w-full accent-[#D05634] h-1.5 bg-gray-200 dark:bg-zinc-700 rounded-lg appearance-none cursor-pointer"
                              />
                            </div>
                            <div>
                              <div className="flex items-center justify-between text-[11px] mb-1">
                                <span className="flex items-center gap-1 text-gray-600 dark:text-zinc-400 font-medium">
                                  <Smartphone className="w-3 h-3" /> Tamanho Mobile
                                </span>
                                <span className="font-bold text-[#D05634] tabular-nums">{resolvedDateSizeMobile}px</span>
                              </div>
                              <input
                                type="range"
                                min="10"
                                max="32"
                                value={resolvedDateSizeMobile}
                                onChange={(e) => onUpdateCollection(collection.id, { coverDateSizeMobile: Number(e.target.value) })}
                                className="w-full accent-[#D05634] h-1.5 bg-gray-200 dark:bg-zinc-700 rounded-lg appearance-none cursor-pointer"
                              />
                            </div>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onUpdateCollection(collection.id, { showDateOnCover: true })}
                          className="w-full py-2 px-3 rounded-lg border border-dashed border-gray-300 dark:border-zinc-700 text-xs font-medium text-gray-500 dark:text-zinc-400 hover:border-[#D05634] hover:text-[#D05634] transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" /> Restaurar Data / Subtítulo
                        </button>
                      )}

                      {/* Caixas de Texto Adicionais */}
                      {coverExtraTexts.map((extra, idx) => (
                        <div
                          key={extra.id}
                          className="rounded-lg border border-gray-200 dark:border-zinc-800 bg-gray-50/70 dark:bg-zinc-800/40 p-3 space-y-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-gray-800 dark:text-zinc-200">
                              Texto Extra {idx + 1}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleDeleteCoverExtraText(extra.id)}
                              className="p-1 text-gray-400 hover:text-red-500 dark:hover:text-red-400 rounded transition-colors cursor-pointer"
                              title="Deletar caixa de texto"
                            >
                              <Trash className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <input
                            type="text"
                            value={extra.text}
                            onChange={(e) => handleUpdateCoverExtraText(extra.id, { text: e.target.value })}
                            placeholder="Digite o texto..."
                            className="w-full border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 rounded-lg px-2.5 py-1.5 text-sm text-gray-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#D05634]/20 focus:border-[#D05634]"
                          />

                          <div className="flex items-center gap-1.5">
                            <select
                              value={extra.fontFamily || ''}
                              onChange={(e) => handleUpdateCoverExtraText(extra.id, { fontFamily: e.target.value })}
                              className="flex-1 min-w-0 border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 rounded-lg px-2 py-1.5 text-xs text-gray-800 dark:text-zinc-200 focus:outline-none focus:border-[#D05634]"
                            >
                              <option value="">Padrão ({resolvedCoverFont})</option>
                              {COVER_FONT_OPTIONS.map((font) => (
                                <option key={font.value} value={font.value}>
                                  {font.value}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateCoverExtraText(extra.id, {
                                  weight: extra.weight === 'bold' ? 'normal' : 'bold',
                                })
                              }
                              className={`px-2 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                                extra.weight === 'bold'
                                  ? 'border-[#D05634] bg-[#FFF0EB] dark:bg-[#D05634]/20 text-[#D05634]'
                                  : 'border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-gray-600 dark:text-zinc-400'
                              }`}
                              title="Negrito"
                            >
                              B
                            </button>
                            <button
                              type="button"
                              onClick={() => handleUpdateCoverExtraText(extra.id, { italic: !extra.italic })}
                              className={`px-2 py-1.5 rounded-lg text-xs italic font-semibold border transition-colors cursor-pointer ${
                                extra.italic
                                  ? 'border-[#D05634] bg-[#FFF0EB] dark:bg-[#D05634]/20 text-[#D05634]'
                                  : 'border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-gray-600 dark:text-zinc-400'
                              }`}
                              title="Itálico"
                            >
                              I
                            </button>
                            <button
                              type="button"
                              onClick={() => handleUpdateCoverExtraText(extra.id, { uppercase: !extra.uppercase })}
                              className={`px-2 py-1.5 rounded-lg text-[10px] font-bold border transition-colors cursor-pointer ${
                                extra.uppercase
                                  ? 'border-[#D05634] bg-[#FFF0EB] dark:bg-[#D05634]/20 text-[#D05634]'
                                  : 'border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-gray-600 dark:text-zinc-400'
                              }`}
                              title="Maiúsculas"
                            >
                              AA
                            </button>
                          </div>

                          <div className="grid grid-cols-1 gap-2.5 pt-0.5">
                            <div>
                              <div className="flex items-center justify-between text-[11px] mb-1">
                                <span className="flex items-center gap-1 text-gray-600 dark:text-zinc-400 font-medium">
                                  <Monitor className="w-3 h-3" /> Desktop
                                </span>
                                <span className="font-bold text-gray-800 dark:text-zinc-200 tabular-nums">{extra.sizeDesktop}px</span>
                              </div>
                              <input
                                type="range"
                                min="10"
                                max="80"
                                value={extra.sizeDesktop}
                                onChange={(e) => handleUpdateCoverExtraText(extra.id, { sizeDesktop: Number(e.target.value) })}
                                className="w-full accent-[#D05634] h-1.5 bg-gray-200 dark:bg-zinc-700 rounded-lg appearance-none cursor-pointer"
                              />
                            </div>
                            <div>
                              <div className="flex items-center justify-between text-[11px] mb-1">
                                <span className="flex items-center gap-1 text-gray-600 dark:text-zinc-400 font-medium">
                                  <Smartphone className="w-3 h-3" /> Mobile
                                </span>
                                <span className="font-bold text-[#D05634] tabular-nums">{extra.sizeMobile}px</span>
                              </div>
                              <input
                                type="range"
                                min="10"
                                max="44"
                                value={extra.sizeMobile}
                                onChange={(e) => handleUpdateCoverExtraText(extra.id, { sizeMobile: Number(e.target.value) })}
                                className="w-full accent-[#D05634] h-1.5 bg-gray-200 dark:bg-zinc-700 rounded-lg appearance-none cursor-pointer"
                              />
                            </div>
                          </div>
                        </div>
                      ))}

                      <button
                        type="button"
                        onClick={handleAddCoverExtraText}
                        className="w-full py-2.5 px-3 rounded-lg bg-[#FFF0EB] dark:bg-[#D05634]/15 hover:bg-[#ffe3d9] dark:hover:bg-[#D05634]/25 text-[#D05634] dark:text-[#FF9E80] border border-[#D05634]/25 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Plus className="w-4 h-4" /> Adicionar Caixa de Texto
                      </button>
                    </div>
                  </EditorAccordionSection>

                  {/* 3. Layout da Capa */}
                  <EditorAccordionSection
                    title="Layout da Capa"
                    icon={<Layout className="w-4 h-4" />}
                    summary={
                      ({
                        centered: 'Centralizado',
                        'left-aligned': 'Esquerda',
                        novela: 'Novela',
                        vintage: 'Vintage',
                        moldura: 'Moldura',
                        faixa: 'Faixa',
                        divisor: 'Divisor',
                        diario: 'Diário',
                        selo: 'Selo',
                        contorno: 'Contorno',
                        dividida: 'Dividida (50/50)',
                        editorial: 'Editorial (Foto + Texto)',
                      } as Record<string, string>)[collection?.coverLayout || 'centered'] || 'Centralizado'
                    }
                    isOpen={Boolean(openDesignSections['cover_layout'])}
                    onToggle={() => toggleDesignSection('cover_layout')}
                  >
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-2.5">
                        <button type="button" onClick={() => onUpdateCollection(collection.id, { coverLayout: 'centered' })} className={`p-3.5 rounded-xl border flex flex-col items-center gap-2 cursor-pointer transition-colors ${collection?.coverLayout === 'centered' || !collection?.coverLayout ? 'border-[#D05634] bg-[#FFF0EB] dark:bg-[#D05634]/15 text-[#D05634]' : 'border-gray-200 dark:border-zinc-700 text-gray-500 dark:text-zinc-400 hover:bg-gray-50 dark:hover:bg-zinc-800'}`}>
                          <div className="w-8 h-6 border-2 border-current rounded flex items-center justify-center shadow-sm">
                            <div className="w-4 h-1.5 bg-current rounded-sm"></div>
                          </div>
                          <span className="text-xs font-medium">Centralizado</span>
                        </button>
                        <button type="button" onClick={() => onUpdateCollection(collection.id, { coverLayout: 'left-aligned' })} className={`p-3.5 rounded-xl border flex flex-col items-center gap-2 cursor-pointer transition-colors ${collection?.coverLayout === 'left-aligned' ? 'border-[#D05634] bg-[#FFF0EB] dark:bg-[#D05634]/15 text-[#D05634]' : 'border-gray-200 dark:border-zinc-700 text-gray-500 dark:text-zinc-400 hover:bg-gray-50 dark:hover:bg-zinc-800'}`}>
                          <div className="w-8 h-6 border-2 border-current rounded flex items-center justify-start px-1.5 shadow-sm">
                            <div className="w-4 h-1.5 bg-current rounded-sm"></div>
                          </div>
                          <span className="text-xs font-medium">Esquerda</span>
                        </button>
                        <button type="button" onClick={() => onUpdateCollection(collection.id, { coverLayout: 'editorial', coverBgColor: collection?.coverBgColor || '#FFFFFF', coverTextColor: collection?.coverTextColor || '#4A4A4A', coverOverlayOpacity: 0 })} className={`p-3.5 rounded-xl border flex flex-col items-center gap-2 cursor-pointer transition-colors ${collection?.coverLayout === 'editorial' ? 'border-[#D05634] bg-[#FFF0EB] dark:bg-[#D05634]/15 text-[#D05634]' : 'border-gray-200 dark:border-zinc-700 text-gray-500 dark:text-zinc-400 hover:bg-gray-50 dark:hover:bg-zinc-800'}`}>
                          <div className="w-8 h-6 border-2 border-current rounded flex overflow-hidden shadow-sm">
                            <div className="w-1/2 h-full bg-current/35"></div>
                            <div className="w-1/2 h-full flex flex-col justify-center gap-0.5 px-1">
                              <div className="w-2 h-[1.5px] bg-current/60"></div>
                              <div className="w-2.5 h-[2px] bg-current"></div>
                              <div className="w-2 h-[1px] bg-current/50"></div>
                            </div>
                          </div>
                          <span className="text-xs font-medium">Editorial</span>
                        </button>
                        <button type="button" onClick={() => onUpdateCollection(collection.id, { coverLayout: 'dividida' })} className={`p-3.5 rounded-xl border flex flex-col items-center gap-2 cursor-pointer transition-colors ${collection?.coverLayout === 'dividida' ? 'border-[#D05634] bg-[#FFF0EB] dark:bg-[#D05634]/15 text-[#D05634]' : 'border-gray-200 dark:border-zinc-700 text-gray-500 dark:text-zinc-400 hover:bg-gray-50 dark:hover:bg-zinc-800'}`}>
                          <div className="w-8 h-6 border-2 border-current rounded flex overflow-hidden shadow-sm">
                            <div className="w-1/2 h-full flex items-end p-0.5">
                              <div className="w-2.5 h-1 bg-current rounded-xs"></div>
                            </div>
                            <div className="w-1/2 h-full bg-current/35"></div>
                          </div>
                          <span className="text-xs font-medium">Dividida (50/50)</span>
                        </button>
                        <button type="button" onClick={() => onUpdateCollection(collection.id, { coverLayout: 'novela' })} className={`p-3.5 rounded-xl border flex flex-col items-center gap-2 cursor-pointer transition-colors ${collection?.coverLayout === 'novela' ? 'border-[#D05634] bg-[#FFF0EB] dark:bg-[#D05634]/15 text-[#D05634]' : 'border-gray-200 dark:border-zinc-700 text-gray-500 dark:text-zinc-400 hover:bg-gray-50 dark:hover:bg-zinc-800'}`}>
                          <div className="w-8 h-6 border-2 border-current rounded flex flex-col items-center justify-end pb-1 shadow-sm">
                            <div className="w-5 h-1 bg-current rounded-sm"></div>
                          </div>
                          <span className="text-xs font-medium">Novela</span>
                        </button>
                        <button type="button" onClick={() => onUpdateCollection(collection.id, { coverLayout: 'vintage' })} className={`p-3.5 rounded-xl border flex flex-col items-center gap-2 cursor-pointer transition-colors ${collection?.coverLayout === 'vintage' ? 'border-[#D05634] bg-[#FFF0EB] dark:bg-[#D05634]/15 text-[#D05634]' : 'border-gray-200 dark:border-zinc-700 text-gray-500 dark:text-zinc-400 hover:bg-gray-50 dark:hover:bg-zinc-800'}`}>
                          <div className="w-8 h-6 border-2 border-current rounded flex items-center justify-center shadow-sm">
                            <div className="w-4 h-4 border border-current rounded-full flex items-center justify-center">
                              <div className="w-2 h-0.5 bg-current"></div>
                            </div>
                          </div>
                          <span className="text-xs font-medium">Vintage</span>
                        </button>
                        <button type="button" onClick={() => onUpdateCollection(collection.id, { coverLayout: 'moldura' })} className={`p-3.5 rounded-xl border flex flex-col items-center gap-2 cursor-pointer transition-colors ${collection?.coverLayout === 'moldura' ? 'border-[#D05634] bg-[#FFF0EB] dark:bg-[#D05634]/15 text-[#D05634]' : 'border-gray-200 dark:border-zinc-700 text-gray-500 dark:text-zinc-400 hover:bg-gray-50 dark:hover:bg-zinc-800'}`}>
                          <div className="w-8 h-6 border-2 border-current rounded flex items-center justify-center p-1 shadow-sm">
                            <div className="w-full h-full border border-current rounded-sm flex items-center justify-center">
                              <div className="w-3 h-0.5 bg-current"></div>
                            </div>
                          </div>
                          <span className="text-xs font-medium">Moldura</span>
                        </button>
                        <button type="button" onClick={() => onUpdateCollection(collection.id, { coverLayout: 'faixa' })} className={`p-3.5 rounded-xl border flex flex-col items-center gap-2 cursor-pointer transition-colors ${collection?.coverLayout === 'faixa' ? 'border-[#D05634] bg-[#FFF0EB] dark:bg-[#D05634]/15 text-[#D05634]' : 'border-gray-200 dark:border-zinc-700 text-gray-500 dark:text-zinc-400 hover:bg-gray-50 dark:hover:bg-zinc-800'}`}>
                          <div className="w-8 h-6 border-2 border-current rounded flex items-center shadow-sm">
                            <div className="w-full h-2 bg-current/20 flex items-center justify-center">
                              <div className="w-4 h-0.5 bg-current"></div>
                            </div>
                          </div>
                          <span className="text-xs font-medium">Faixa</span>
                        </button>
                        <button type="button" onClick={() => onUpdateCollection(collection.id, { coverLayout: 'divisor' })} className={`p-3.5 rounded-xl border flex flex-col items-center gap-2 cursor-pointer transition-colors ${collection?.coverLayout === 'divisor' ? 'border-[#D05634] bg-[#FFF0EB] dark:bg-[#D05634]/15 text-[#D05634]' : 'border-gray-200 dark:border-zinc-700 text-gray-500 dark:text-zinc-400 hover:bg-gray-50 dark:hover:bg-zinc-800'}`}>
                          <div className="w-8 h-6 border-2 border-current rounded flex flex-col items-center justify-center gap-1 shadow-sm">
                            <div className="w-4 h-px bg-current"></div>
                            <div className="w-3 h-0.5 bg-current"></div>
                            <div className="w-4 h-px bg-current"></div>
                          </div>
                          <span className="text-xs font-medium">Divisor</span>
                        </button>
                        <button type="button" onClick={() => onUpdateCollection(collection.id, { coverLayout: 'diario' })} className={`p-3.5 rounded-xl border flex flex-col items-center gap-2 cursor-pointer transition-colors ${collection?.coverLayout === 'diario' ? 'border-[#D05634] bg-[#FFF0EB] dark:bg-[#D05634]/15 text-[#D05634]' : 'border-gray-200 dark:border-zinc-700 text-gray-500 dark:text-zinc-400 hover:bg-gray-50 dark:hover:bg-zinc-800'}`}>
                          <div className="w-8 h-6 border-2 border-current rounded flex items-end justify-start p-1 shadow-sm">
                            <div className="w-3 h-1 bg-current rounded-sm"></div>
                          </div>
                          <span className="text-xs font-medium">Diário</span>
                        </button>
                        <button type="button" onClick={() => onUpdateCollection(collection.id, { coverLayout: 'selo' })} className={`p-3.5 rounded-xl border flex flex-col items-center gap-2 cursor-pointer transition-colors ${collection?.coverLayout === 'selo' ? 'border-[#D05634] bg-[#FFF0EB] dark:bg-[#D05634]/15 text-[#D05634]' : 'border-gray-200 dark:border-zinc-700 text-gray-500 dark:text-zinc-400 hover:bg-gray-50 dark:hover:bg-zinc-800'}`}>
                          <div className="w-8 h-6 border-2 border-current rounded relative shadow-sm">
                            <div className="absolute top-1 right-1 w-3 h-3 border border-current rounded-sm flex items-center justify-center">
                              <div className="w-1.5 h-0.5 bg-current"></div>
                            </div>
                          </div>
                          <span className="text-xs font-medium">Selo</span>
                        </button>
                        <button type="button" onClick={() => onUpdateCollection(collection.id, { coverLayout: 'contorno' })} className={`p-3.5 rounded-xl border flex flex-col items-center gap-2 cursor-pointer transition-colors ${collection?.coverLayout === 'contorno' ? 'border-[#D05634] bg-[#FFF0EB] dark:bg-[#D05634]/15 text-[#D05634]' : 'border-gray-200 dark:border-zinc-700 text-gray-500 dark:text-zinc-400 hover:bg-gray-50 dark:hover:bg-zinc-800'}`}>
                          <div className="w-8 h-6 border-2 border-current rounded flex items-center justify-center shadow-sm">
                            <div className="w-5 h-3 border border-current rounded-sm flex items-center justify-center bg-transparent">
                              <div className="w-3 h-0.5 bg-current"></div>
                            </div>
                          </div>
                          <span className="text-xs font-medium">Contorno</span>
                        </button>
                      </div>

                      {collection?.coverLayout === 'editorial' && (
                        <div className="p-3 rounded-xl bg-gray-50 dark:bg-zinc-800/60 border border-gray-200/80 dark:border-zinc-700 space-y-3">
                          <span className="block text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-zinc-400">
                            Capa Editorial (Foto + Texto)
                          </span>

                          <div>
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-zinc-400 mb-1">
                              Subtítulo superior (acima do nome)
                            </label>
                            <input
                              type="text"
                              value={collection?.coverEyebrow ?? ''}
                              onChange={(e) => onUpdateCollection(collection.id, { coverEyebrow: e.target.value })}
                              placeholder="Ex.: ÚLTIMA PROVA"
                              className="w-full px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs text-gray-800 dark:text-zinc-100 focus:outline-none focus:border-[#D05634]"
                            />
                          </div>

                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-medium text-gray-600 dark:text-zinc-300">Lado da foto</span>
                            <div className="inline-flex rounded-lg border border-gray-200 dark:border-zinc-700 p-0.5 bg-white dark:bg-zinc-900">
                              <button
                                type="button"
                                onClick={() => onUpdateCollection(collection.id, { coverPhotoSide: 'left' })}
                                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                                  (collection?.coverPhotoSide || 'left') === 'left'
                                    ? 'bg-[#D05634] text-white'
                                    : 'text-gray-500 dark:text-zinc-400'
                                }`}
                              >
                                Esquerda
                              </button>
                              <button
                                type="button"
                                onClick={() => onUpdateCollection(collection.id, { coverPhotoSide: 'right' })}
                                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                                  collection?.coverPhotoSide === 'right'
                                    ? 'bg-[#D05634] text-white'
                                    : 'text-gray-500 dark:text-zinc-400'
                                }`}
                              >
                                Direita
                              </button>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            {[
                              { name: 'Branco Puro', bg: '#FFFFFF', text: '#4A4A4A' },
                              { name: 'Marfim', bg: '#FAF7F2', text: '#2E2B26' },
                              { name: 'Areia', bg: '#EFECE6', text: '#35312B' },
                              { name: 'Preto', bg: '#111111', text: '#F5F5F5' },
                              { name: 'Oliva', bg: '#2F3B32', text: '#F3EFE6' },
                            ].map((pal) => {
                              const isSel =
                                (collection?.coverBgColor || '#FFFFFF') === pal.bg &&
                                (collection?.coverTextColor || '#4A4A4A') === pal.text;
                              return (
                                <button
                                  key={pal.name}
                                  type="button"
                                  title={pal.name}
                                  onClick={() =>
                                    onUpdateCollection(collection.id, {
                                      coverBgColor: pal.bg,
                                      coverTextColor: pal.text,
                                    })
                                  }
                                  className={`px-2 py-1 rounded-lg border text-[10px] font-semibold cursor-pointer transition-all ${
                                    isSel ? 'ring-2 ring-[#D05634] border-[#D05634]' : 'border-gray-200 dark:border-zinc-700'
                                  }`}
                                  style={{ backgroundColor: pal.bg, color: pal.text }}
                                >
                                  Aa
                                </button>
                              );
                            })}
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <label className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 text-[11px]">
                              <span className="text-gray-600 dark:text-zinc-300 font-medium">Fundo</span>
                              <input
                                type="color"
                                value={collection?.coverBgColor || '#FFFFFF'}
                                onChange={(e) => onUpdateCollection(collection.id, { coverBgColor: e.target.value })}
                                className="w-5 h-5 rounded border-0 p-0 bg-transparent cursor-pointer"
                              />
                            </label>
                            <label className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 text-[11px]">
                              <span className="text-gray-600 dark:text-zinc-300 font-medium">Texto</span>
                              <input
                                type="color"
                                value={collection?.coverTextColor || '#4A4A4A'}
                                onChange={(e) => onUpdateCollection(collection.id, { coverTextColor: e.target.value })}
                                className="w-5 h-5 rounded border-0 p-0 bg-transparent cursor-pointer"
                              />
                            </label>
                          </div>
                        </div>
                      )}

                      {collection?.coverLayout === 'dividida' && (
                        <div className="p-3 rounded-xl bg-gray-50 dark:bg-zinc-800/60 border border-gray-200/80 dark:border-zinc-700 space-y-2.5">
                          <span className="block text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-zinc-400">
                            Paleta da Capa Dividida (50/50)
                          </span>
                          <div className="flex flex-wrap items-center gap-2">
                            {[
                              { name: 'Oliva & Champanhe', bg: '#DFCF95', text: '#3B4728' },
                              { name: 'Creme Editorial', bg: '#FAF7F2', text: '#242424' },
                              { name: 'Floresta & Marfim', bg: '#2F3E2F', text: '#F5F2EB' },
                              { name: 'Preto & Branco', bg: '#161616', text: '#FFFFFF' },
                              { name: 'Terracota & Areia', bg: '#5E3023', text: '#FFF6F0' },
                            ].map((pal) => {
                              const isSel =
                                (collection?.coverBgColor || '#DFCF95') === pal.bg &&
                                (collection?.coverTextColor || '#3B4728') === pal.text;
                              return (
                                <button
                                  key={pal.name}
                                  type="button"
                                  title={pal.name}
                                  onClick={() =>
                                    onUpdateCollection(collection.id, {
                                      coverBgColor: pal.bg,
                                      coverTextColor: pal.text,
                                    })
                                  }
                                  className={`px-2 py-1 rounded-lg border text-[10px] font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
                                    isSel ? 'ring-2 ring-[#D05634] border-[#D05634]' : 'border-gray-200 dark:border-zinc-700'
                                  }`}
                                  style={{ backgroundColor: pal.bg, color: pal.text }}
                                >
                                  Aa
                                </button>
                              );
                            })}
                          </div>
                          <div className="grid grid-cols-2 gap-2 pt-1">
                            <label className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 text-[11px]">
                              <span className="text-gray-600 dark:text-zinc-300 font-medium">Fundo</span>
                              <input
                                type="color"
                                value={collection?.coverBgColor || '#DFCF95'}
                                onChange={(e) => onUpdateCollection(collection.id, { coverBgColor: e.target.value })}
                                className="w-5 h-5 rounded border-0 p-0 bg-transparent cursor-pointer"
                              />
                            </label>
                            <label className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 text-[11px]">
                              <span className="text-gray-600 dark:text-zinc-300 font-medium">Texto</span>
                              <input
                                type="color"
                                value={collection?.coverTextColor || '#3B4728'}
                                onChange={(e) => onUpdateCollection(collection.id, { coverTextColor: e.target.value })}
                                className="w-5 h-5 rounded border-0 p-0 bg-transparent cursor-pointer"
                              />
                            </label>
                          </div>
                        </div>
                      )}
                    </div>
                  </EditorAccordionSection>

                  {/* 4. Efeitos da Capa (Hero) — trazidos do Editor de Site */}
                  <EditorAccordionSection
                    title="Efeitos da Capa (Hero)"
                    icon={<Sparkles className="w-4 h-4" />}
                    summary={
                      COVER_HERO_EFFECT_OPTIONS.find((e) => e.id === (collection?.coverEffect || 'none'))?.label ||
                      'Padrão'
                    }
                    isOpen={Boolean(openDesignSections['cover_effects'])}
                    onToggle={() => toggleDesignSection('cover_effects')}
                  >
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 gap-2">
                        {COVER_HERO_EFFECT_OPTIONS.map((opt) => {
                          const isSelected = (collection?.coverEffect || 'none') === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => onUpdateCollection(collection.id, { coverEffect: opt.id })}
                              className={`w-full text-left px-3 py-2.5 rounded-xl border transition-all cursor-pointer flex items-start justify-between gap-2 ${
                                isSelected
                                  ? 'border-[#D05634] bg-[#FFF0EB] dark:bg-[#D05634]/15 text-[#D05634]'
                                  : 'border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-gray-50 dark:hover:bg-zinc-800 text-gray-800 dark:text-zinc-200'
                              }`}
                            >
                              <div className="min-w-0">
                                <div className={`text-xs font-bold ${isSelected ? 'text-[#D05634] dark:text-[#FF9E80]' : 'text-gray-800 dark:text-zinc-200'}`}>
                                  {opt.label}
                                </div>
                                <div className="text-[11px] text-gray-500 dark:text-zinc-400 leading-snug mt-0.5">
                                  {opt.desc}
                                </div>
                              </div>
                              {isSelected && <Check className="w-4 h-4 shrink-0 mt-0.5 text-[#D05634]" />}
                            </button>
                          );
                        })}
                      </div>

                      {(collection?.coverEffect || 'none') !== 'none' && (
                        <div className="pt-2 border-t border-gray-100 dark:border-zinc-800 space-y-2">
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-zinc-400">
                            Intensidade do Efeito
                          </label>
                          <div className="grid grid-cols-3 gap-1.5">
                            {(
                              [
                                { id: 'suave', label: 'Suave' },
                                { id: 'medio', label: 'Médio' },
                                { id: 'intenso', label: 'Intenso' },
                              ] as const
                            ).map((lvl) => {
                              const activeLvl = (collection?.coverEffectIntensity || 'medio') === lvl.id;
                              return (
                                <button
                                  key={lvl.id}
                                  type="button"
                                  onClick={() => onUpdateCollection(collection.id, { coverEffectIntensity: lvl.id })}
                                  className={`py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                                    activeLvl
                                      ? 'border-[#D05634] bg-[#FFF0EB] dark:bg-[#D05634]/20 text-[#D05634] dark:text-[#FF9E80]'
                                      : 'border-gray-200 dark:border-zinc-700 text-gray-600 dark:text-zinc-400 hover:bg-gray-50 dark:hover:bg-zinc-800'
                                  }`}
                                >
                                  {lvl.label}
                                </button>
                              );
                            })}
                          </div>
                          {COVER_HERO_EFFECT_OPTIONS.find((e) => e.id === collection?.coverEffect)?.usesScroll && (
                            <p className="text-[11px] text-gray-400 dark:text-zinc-500 leading-snug">
                              Role o preview ao lado para testar o efeito em tempo real.
                            </p>
                          )}
                        </div>
                      )}

                      {/* Opacidade da máscara escura sobre a foto da capa */}
                      <div className="pt-2 border-t border-gray-100 dark:border-zinc-800 space-y-1.5">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-bold uppercase tracking-wider text-gray-500 dark:text-zinc-400">
                            Escurecimento da Capa
                          </span>
                          <span className="font-bold text-gray-800 dark:text-zinc-200 tabular-nums">
                            {collection?.coverOverlayOpacity ?? 30}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min="0"
                          max="80"
                          step="5"
                          value={collection?.coverOverlayOpacity ?? 30}
                          onChange={(e) => onUpdateCollection(collection.id, { coverOverlayOpacity: Number(e.target.value) })}
                          className="w-full accent-[#D05634] h-1.5 bg-gray-200 dark:bg-zinc-700 rounded-lg appearance-none cursor-pointer"
                        />
                        <p className="text-[10px] text-gray-400 dark:text-zinc-500 leading-snug">
                          Aumenta o contraste dos textos sobre fotos muito claras.
                        </p>
                      </div>

                      {/* Grão Analógico na Capa (independente do estilo/efeito) */}
                      <div className="pt-3 border-t border-gray-100 dark:border-zinc-800 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <span className="block text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-zinc-400">
                              Grão na Capa (Filme)
                            </span>
                            <span className="block text-[10px] text-gray-400 dark:text-zinc-500">
                              Textura sutil 35mm em qualquer estilo de capa.
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateCollection(collection.id, {
                                coverGrainEnabled: !Boolean(collection?.coverGrainEnabled),
                                coverGrainIntensity: collection?.coverGrainIntensity ?? 32,
                              })
                            }
                            className={`w-10 h-6 rounded-full flex items-center px-1 shrink-0 cursor-pointer transition-colors ${
                              collection?.coverGrainEnabled ? 'bg-[#D05634]' : 'bg-gray-200 dark:bg-zinc-700'
                            }`}
                          >
                            <div
                              className={`w-4 h-4 bg-white rounded-full shadow-xs transition-transform ${
                                collection?.coverGrainEnabled ? 'translate-x-4' : 'translate-x-0'
                              }`}
                            />
                          </button>
                        </div>
                        {collection?.coverGrainEnabled && (
                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="text-gray-600 dark:text-zinc-400 font-medium">Intensidade do grão</span>
                              <span className="font-bold text-gray-800 dark:text-zinc-200 tabular-nums">
                                {collection?.coverGrainIntensity ?? 32}%
                              </span>
                            </div>
                            <input
                              type="range"
                              min="5"
                              max="100"
                              step="5"
                              value={collection?.coverGrainIntensity ?? 32}
                              onChange={(e) =>
                                onUpdateCollection(collection.id, { coverGrainIntensity: Number(e.target.value) })
                              }
                              className="w-full accent-[#D05634] h-1.5 bg-gray-200 dark:bg-zinc-700 rounded-lg appearance-none cursor-pointer"
                            />
                          </div>
                        )}
                      </div>

                      {/* Degradê Inferior da Capa (Transição suave para a galeria) */}
                      <div className="pt-3 border-t border-gray-100 dark:border-zinc-800">
                        <CoverBottomFadeControls
                          mode={(collection?.coverBottomFadeMode as CoverBottomFadeMode) || 'none'}
                          customColor={collection?.coverBottomFadeColor || '#FFFFFF'}
                          heightPct={collection?.coverBottomFadeHeight ?? 48}
                          pageBgColor={previewTheme.bg}
                          heroTextColor={collection?.coverHeroTextColor || ''}
                          showHeroTextColorPicker={collection?.coverLayout !== 'editorial' && collection?.coverLayout !== 'dividida'}
                          onChangeMode={(mode) =>
                            onUpdateCollection(collection.id, {
                              coverBottomFadeMode: mode,
                              coverBottomFadeHeight: collection?.coverBottomFadeHeight ?? 48,
                            })
                          }
                          onChangeCustomColor={(hex) =>
                            onUpdateCollection(collection.id, { coverBottomFadeColor: hex })
                          }
                          onChangeHeightPct={(pct) =>
                            onUpdateCollection(collection.id, { coverBottomFadeHeight: pct })
                          }
                          onChangeHeroTextColor={(hex) =>
                            onUpdateCollection(collection.id, { coverHeroTextColor: hex })
                          }
                        />
                      </div>
                    </div>
                  </EditorAccordionSection>
                </>
          ) : editorTab === 'layout' ? (
            <>
              <div>
                <h4 className="text-sm font-semibold text-gray-900 mb-4">Estilos de Grade</h4>
                <div className="grid grid-cols-3 gap-3">
                  <button onClick={() => onUpdateCollection(collection.id, { layoutStyle: 'mosaico' })} className={`p-4 rounded-xl flex flex-col items-center gap-2 border ${collection?.layoutStyle === 'mosaico' || !collection?.layoutStyle ? 'border-[#D05634] text-[#D05634] bg-[#FFF0EB]' : 'border-gray-200 text-gray-400 hover:border-gray-300'}`}>
                    <LayoutGrid className="w-6 h-6" />
                    <span className="text-[10px] uppercase font-bold tracking-wider">Mosaico</span>
                  </button>
                  <button onClick={() => onUpdateCollection(collection.id, { layoutStyle: 'vertical' })} className={`p-4 rounded-xl flex flex-col items-center gap-2 border ${collection?.layoutStyle === 'vertical' ? 'border-[#D05634] text-[#D05634] bg-[#FFF0EB]' : 'border-gray-200 text-gray-400 hover:border-gray-300'}`}>
                    <Columns className="w-6 h-6" />
                    <span className="text-[10px] uppercase font-bold tracking-wider">Vertical</span>
                  </button>
                  <button onClick={() => onUpdateCollection(collection.id, { layoutStyle: 'horizontal' })} className={`p-4 rounded-xl flex flex-col items-center gap-2 border ${collection?.layoutStyle === 'horizontal' ? 'border-[#D05634] text-[#D05634] bg-[#FFF0EB]' : 'border-gray-200 text-gray-400 hover:border-gray-300'}`}>
                    <Rows className="w-6 h-6" />
                    <span className="text-[10px] uppercase font-bold tracking-wider">Horizontal</span>
                  </button>
                  <button onClick={() => onUpdateCollection(collection.id, { layoutStyle: 'assimetrico' })} className={`p-4 rounded-xl flex flex-col items-center gap-2 border ${collection?.layoutStyle === 'assimetrico' ? 'border-[#D05634] text-[#D05634] bg-[#FFF0EB]' : 'border-gray-200 text-gray-400 hover:border-gray-300'}`}>
                    <LayoutDashboard className="w-6 h-6" />
                    <span className="text-[10px] uppercase font-bold tracking-wider">Assimétrico</span>
                  </button>
                  <button onClick={() => onUpdateCollection(collection.id, { layoutStyle: 'dinamico' })} className={`p-4 rounded-xl flex flex-col items-center gap-2 border ${collection?.layoutStyle === 'dinamico' ? 'border-[#D05634] text-[#D05634] bg-[#FFF0EB]' : 'border-gray-200 text-gray-400 hover:border-gray-300'}`}>
                    <Maximize className="w-6 h-6 shrink-0" />
                    <span className="text-[10px] uppercase font-bold tracking-wider truncate mx-[-10px] max-w-[80px]">Dinâmico</span>
                  </button>
                  <button onClick={() => onUpdateCollection(collection.id, { layoutStyle: 'equilibrado' })} className={`p-4 rounded-xl flex flex-col items-center gap-2 border ${collection?.layoutStyle === 'equilibrado' ? 'border-[#D05634] text-[#D05634] bg-[#FFF0EB]' : 'border-gray-200 text-gray-400 hover:border-gray-300'}`}>
                    <Grid3X3 className="w-6 h-6" />
                    <span className="text-[10px] uppercase font-bold tracking-wider shrink-0 max-w-[80px] break-all truncate mx-[-10px]">Equilibrado</span>
                  </button>
                  <button onClick={() => onUpdateCollection(collection.id, { layoutStyle: 'fluido' })} className={`p-4 rounded-xl flex flex-col items-center gap-2 border ${collection?.layoutStyle === 'fluido' ? 'border-[#D05634] text-[#D05634] bg-[#FFF0EB]' : 'border-gray-200 text-gray-400 hover:border-gray-300'}`}>
                    <LayoutTemplate className="w-6 h-6" />
                    <span className="text-[10px] uppercase font-bold tracking-wider">Fluido</span>
                  </button>
                </div>
              </div>

              <div>
                <h4 className="text-sm font-semibold text-gray-900 mb-4">Arredondamento das Imagens</h4>
                <div className="relative">
                  <select 
                    value={collection?.imageRounding || 'none'}
                    onChange={(e) => onUpdateCollection(collection.id, { imageRounding: e.target.value })}
                    className="w-full appearance-none bg-white border border-gray-200 text-gray-700 py-3 pl-4 pr-10 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-[#D05634]/50 focus:border-[#D05634] transition-colors"
                  >
                    <option value="none">Cantos Retos</option>
                    <option value="sm">Cantos Suaves</option>
                    <option value="md">Cantos Arredondados</option>
                    <option value="lg">Extra Arredondados</option>
                    <option value="full">Círculos</option>
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-4">
                  <h4 className="text-sm font-semibold text-gray-900">Espaçamento das Imagens</h4>
                  <span className="text-sm text-gray-500">{collection?.imageSpacing !== undefined ? collection.imageSpacing : 2}px</span>
                </div>
                <input 
                  type="range" 
                  min="0" 
                  max="40" 
                  step="2"
                  value={collection?.imageSpacing !== undefined ? collection.imageSpacing : 2}
                  onChange={(e) => onUpdateCollection(collection.id, { imageSpacing: Number(e.target.value) })}
                  className="w-full accent-[#D05634] h-1.5 bg-gray-200 rounded-lg appearance-none" 
                />
              </div>

              <div>
                <h4 className="text-sm font-semibold text-gray-900 mb-3">Largura da Galeria (Desktop)</h4>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => onUpdateCollection(collection.id, { gridWidth: 'centered' })}
                    className={`p-3.5 rounded-xl flex flex-col items-center gap-2 border transition-all cursor-pointer ${
                      (collection?.gridWidth || 'centered') === 'centered'
                        ? 'border-[#D05634] text-[#D05634] bg-[#FFF0EB]'
                        : 'border-gray-200 text-gray-500 hover:border-gray-300 bg-white'
                    }`}
                  >
                    <div className="w-12 h-7 rounded border border-current/40 flex items-center justify-center px-2.5">
                      <div className="w-full h-3.5 rounded-xs bg-current opacity-80" />
                    </div>
                    <span className="text-[10px] uppercase font-bold tracking-wider">Centralizado</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onUpdateCollection(collection.id, { gridWidth: 'full' })}
                    className={`p-3.5 rounded-xl flex flex-col items-center gap-2 border transition-all cursor-pointer ${
                      collection?.gridWidth === 'full'
                        ? 'border-[#D05634] text-[#D05634] bg-[#FFF0EB]'
                        : 'border-gray-200 text-gray-500 hover:border-gray-300 bg-white'
                    }`}
                  >
                    <div className="w-12 h-7 rounded border border-current/40 flex items-center justify-center px-0.5">
                      <div className="w-full h-3.5 rounded-xs bg-current opacity-80" />
                    </div>
                    <span className="text-[10px] uppercase font-bold tracking-wider">Tela Inteira</span>
                  </button>
                </div>
                <p className="text-[11px] text-gray-400 mt-2 leading-snug">
                  Em Tela Inteira, as fotos ocupam toda a largura da página no desktop.
                </p>

                {collection?.gridWidth === 'full' && (
                  <div className="mt-4 pt-4 border-t border-gray-100 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-gray-800">Margem</span>
                      <div className="flex items-center gap-1 bg-gray-50 border border-gray-200 rounded-lg px-1 py-0.5">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateCollection(collection.id, {
                              gridFullWidthMargin: Math.max(0, Number(collection?.gridFullWidthMargin ?? 12) - 8),
                            })
                          }
                          aria-label="Diminuir margem"
                          className="w-5 h-5 flex items-center justify-center rounded text-xs font-bold text-gray-600 hover:bg-gray-200/70 transition-colors cursor-pointer"
                        >
                          −
                        </button>
                        <input
                          type="number"
                          min={0}
                          max={600}
                          step={4}
                          aria-label="Margem lateral em pixels"
                          value={collection?.gridFullWidthMargin ?? 12}
                          onChange={(e) => {
                            const raw = Number(e.target.value);
                            const clamped = Number.isFinite(raw) ? Math.max(0, Math.min(600, raw)) : 0;
                            onUpdateCollection(collection.id, { gridFullWidthMargin: clamped });
                          }}
                          className="w-12 text-center text-xs font-semibold text-[#D05634] bg-transparent focus:outline-none tabular-nums [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                        />
                        <span className="text-[10px] font-medium text-gray-400 pr-0.5">px</span>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateCollection(collection.id, {
                              gridFullWidthMargin: Math.min(600, Number(collection?.gridFullWidthMargin ?? 12) + 8),
                            })
                          }
                          aria-label="Aumentar margem"
                          className="w-5 h-5 flex items-center justify-center rounded text-xs font-bold text-gray-600 hover:bg-gray-200/70 transition-colors cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={360}
                      step={4}
                      aria-label="Dial de margem lateral"
                      value={Math.min(360, Number(collection?.gridFullWidthMargin ?? 12))}
                      onChange={(e) => onUpdateCollection(collection.id, { gridFullWidthMargin: Number(e.target.value) })}
                      className="w-full accent-[#D05634] h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                    />
                    <p className="text-[10px] text-gray-400 leading-snug">
                      Ajuste o respiro lateral da galeria em Tela Inteira (0px = ponta a ponta).
                    </p>
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-gray-100">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-semibold text-gray-900">Barra de Navegação Editorial</h4>
                    <p className="text-[11px] text-gray-400 mt-0.5 leading-snug">
                      Barra limpa fixa abaixo da capa (Galeria, Loja/Álbum, Baixar, Compartilhar e sua Logo).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateCollection(collection.id, {
                        editorialHeader: collection?.editorialHeader === false,
                      })
                    }
                    className={`w-11 h-6 rounded-full flex items-center px-1 shrink-0 transition-colors cursor-pointer ${
                      collection?.editorialHeader !== false ? 'bg-[#D05634]' : 'bg-gray-200'
                    }`}
                  >
                    <span
                      className={`w-4 h-4 rounded-full bg-white shadow-xs transition-transform ${
                        collection?.editorialHeader !== false ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>
            </>
          ) : editorTab === 'privacidade' ? (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-bold text-gray-900 mb-1">Privacidade e Acesso</h3>
                <p className="text-sm text-gray-500">Controle quem pode ver e acessar sua galeria.</p>
              </div>

              {/* Exclusive Gallery Link Editor */}
              <div className="border border-gray-200 rounded-xl p-4 shadow-sm bg-white space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-gray-900">
                    <Link className="w-4 h-4 text-[#D05634]" />
                    <span>Link Exclusivo da Galeria</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const currentSlug = collection?.slug || collection?.id || '';
                      const fullUrl = `${window.location.origin}/?gallery=${currentSlug}`;
                      navigator.clipboard?.writeText(fullUrl).catch(() => {});
                      setCopiedGalleryLink(true);
                      setTimeout(() => setCopiedGalleryLink(false), 2000);
                    }}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#D05634] hover:underline cursor-pointer"
                  >
                    {copiedGalleryLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedGalleryLink ? 'Copiado!' : 'Copiar link'}
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-medium text-gray-500 mb-1">Prefixo</label>
                    <input
                      type="text"
                      value={editLinkPrefix}
                      onChange={(e) => setEditLinkPrefix(e.target.value)}
                      placeholder="felipefotos"
                      className="w-full border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#D05634]/20 focus:border-[#D05634]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-gray-500 mb-1">Nome do link</label>
                    <input
                      type="text"
                      value={editLinkName}
                      onChange={(e) => setEditLinkName(e.target.value)}
                      placeholder="nicole-e-rafael"
                      className="w-full border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#D05634]/20 focus:border-[#D05634]"
                    />
                  </div>
                </div>

                <div className="text-[11px] font-mono text-gray-600 bg-gray-50 border border-gray-200 rounded-lg px-2.5 py-1.5 truncate">
                  {typeof window !== 'undefined' ? window.location.host : 'site.framepro.click'}/?gallery=
                  <span className="text-[#D05634] font-semibold">
                    {normalizeGalleryLinkSegment(editLinkPrefix) && normalizeGalleryLinkSegment(editLinkName)
                      ? `${normalizeGalleryLinkSegment(editLinkPrefix)}/${normalizeGalleryLinkSegment(editLinkName)}`
                      : collection?.slug || ''}
                  </span>
                </div>

                {editLinkCheck.status === 'checking' && (
                  <p className="text-[11px] text-gray-500 flex items-center gap-1.5">
                    <RefreshCw className="w-3 h-3 animate-spin" /> Verificando disponibilidade...
                  </p>
                )}
                {editLinkCheck.status === 'available' && (
                  <p className="text-[11px] font-medium text-emerald-600 flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5" /> Novo link disponível! Ao salvar, o link anterior será liberado.
                  </p>
                )}
                {editLinkCheck.status === 'taken' && (
                  <p className="text-[11px] font-medium text-red-600 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" /> {editLinkCheck.reason}
                  </p>
                )}

                {editLinkCheck.status === 'available' && (
                  <button
                    type="button"
                    disabled={isSavingLink}
                    onClick={handleSaveGalleryLink}
                    className="w-full py-2 bg-[#D05634] text-white rounded-lg text-xs font-semibold hover:bg-[#b84a2b] transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {isSavingLink ? 'Salvando link...' : 'Salvar Novo Link'}
                  </button>
                )}
              </div>

              <div className="border border-gray-200 rounded-xl p-4 shadow-sm bg-white">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-[#EFF6FF] flex items-center justify-center text-blue-600 shrink-0">
                      <Globe className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-gray-900">Galeria Pública</div>
                      <p className="text-xs text-gray-500 mt-0.5 max-w-[180px]">Quando ativado, qualquer pessoa com o link poderá acessar a galeria.</p>
                    </div>
                  </div>
                  <div 
                    onClick={() => onUpdateCollection(collection.id, { isPublic: !(collection?.isPublic ?? true) })}
                    className={`w-10 h-6 rounded-full flex items-center px-1 shrink-0 cursor-pointer transition-colors ${collection?.isPublic !== false ? 'bg-[#D05634]' : 'bg-gray-200'}`}
                  >
                    <div className={`w-4 h-4 bg-white rounded-full shadow-sm transition-transform ${collection?.isPublic !== false ? 'translate-x-4' : 'translate-x-0'}`}></div>
                  </div>
                </div>
              </div>

              <div className="border border-gray-200 rounded-xl p-4 shadow-sm bg-white mt-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center text-red-600 shrink-0">
                      <Lock className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-gray-900">Proteção Anti-Print</div>
                      <p className="text-xs text-gray-500 mt-0.5 max-w-[180px]">Bloqueia capturas de tela e gravação nas galerias públicas.</p>
                    </div>
                  </div>
                  <div 
                    onClick={() => onUpdateCollection(collection.id, { antiPrintEnabled: !(collection?.antiPrintEnabled ?? false) })}
                    className={`w-10 h-6 rounded-full flex items-center px-1 shrink-0 cursor-pointer transition-colors ${collection?.antiPrintEnabled ? 'bg-red-500' : 'bg-gray-200'}`}
                  >
                    <div className={`w-4 h-4 bg-white rounded-full shadow-sm transition-transform ${collection?.antiPrintEnabled ? 'translate-x-4' : 'translate-x-0'}`}></div>
                  </div>
                </div>
              </div>

              <div className="border border-gray-200 rounded-xl p-4 shadow-sm bg-white mt-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-amber-50 flex items-center justify-center text-amber-600 shrink-0">
                      <EyeOff className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-gray-900">Desfoque 50%</div>
                      <p className="text-xs text-gray-500 mt-0.5 max-w-[180px]">
                        Desfoca 50% de cada prévia; a área nítida acompanha o dedo ou o mouse.
                      </p>
                    </div>
                  </div>
                  <div
                    onClick={() =>
                      onUpdateCollection(collection.id, {
                        blur50Enabled: !(collection?.blur50Enabled ?? false),
                        blur50Orientation: collection?.blur50Orientation || 'horizontal',
                      })
                    }
                    className={`w-10 h-6 rounded-full flex items-center px-1 shrink-0 cursor-pointer transition-colors ${collection?.blur50Enabled ? 'bg-[#D05634]' : 'bg-gray-200'}`}
                  >
                    <div className={`w-4 h-4 bg-white rounded-full shadow-sm transition-transform ${collection?.blur50Enabled ? 'translate-x-4' : 'translate-x-0'}`}></div>
                  </div>
                </div>

                {collection?.blur50Enabled && (
                  <div className="mt-3.5 pt-3.5 border-t border-gray-100">
                    <div className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider mb-2">
                      Direção do desfoque
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => onUpdateCollection(collection.id, { blur50Orientation: 'horizontal' })}
                        className={`flex items-center justify-center gap-2 px-3 py-2 rounded-lg border text-xs font-semibold transition-all cursor-pointer ${
                          (collection?.blur50Orientation || 'horizontal') === 'horizontal'
                            ? 'border-[#D05634] bg-[#FFF0EB] text-[#D05634]'
                            : 'border-gray-200 bg-gray-50/70 text-gray-600 hover:bg-gray-100'
                        }`}
                      >
                        <span className="w-4 h-4 rounded-[3px] border border-current overflow-hidden flex flex-col shrink-0">
                          <span className="h-1/2 w-full bg-transparent" />
                          <span className="h-1/2 w-full bg-current opacity-45" />
                        </span>
                        <span>Horizontal</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateCollection(collection.id, { blur50Orientation: 'vertical' })}
                        className={`flex items-center justify-center gap-2 px-3 py-2 rounded-lg border text-xs font-semibold transition-all cursor-pointer ${
                          collection?.blur50Orientation === 'vertical'
                            ? 'border-[#D05634] bg-[#FFF0EB] text-[#D05634]'
                            : 'border-gray-200 bg-gray-50/70 text-gray-600 hover:bg-gray-100'
                        }`}
                      >
                        <span className="w-4 h-4 rounded-[3px] border border-current overflow-hidden flex flex-row shrink-0">
                          <span className="w-1/2 h-full bg-transparent" />
                          <span className="w-1/2 h-full bg-current opacity-45" />
                        </span>
                        <span>Vertical</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className={`border rounded-xl p-4 shadow-sm bg-white transition-all ${!collection.storeEnabled ? 'opacity-50 grayscale' : 'border-gray-200'}`}>
                <div className="flex items-center justify-between mb-4">
                 <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-[#FFF0EB] flex items-center justify-center text-[#D05634] shrink-0">
                      <Lock className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-gray-900">Proteção por Senha</div>
                      <p className="text-xs text-gray-500 mt-0.5 max-w-[180px]">
                        {collection.storeEnabled ? 'Exija uma senha para ver as fotos.' : 'Ative a Loja para usar proteção por senha.'}
                      </p>
                    </div>
                 </div>
                  <div 
                    onClick={() => {
                      if (!collection.storeEnabled) return;
                      onUpdateCollection(collection.id, { passwordEnabled: !collection.passwordEnabled });
                    }}
                    className={`w-10 h-6 rounded-full flex items-center px-1 shrink-0 cursor-pointer transition-colors ${collection.passwordEnabled && collection.storeEnabled ? 'bg-[#D05634]' : 'bg-gray-200'}`}
                  >
                    <div className={`w-4 h-4 bg-white rounded-full shadow-sm transition-transform ${collection.passwordEnabled && collection.storeEnabled ? 'translate-x-4' : 'translate-x-0'}`}></div>
                  </div>
                </div>
                {collection.passwordEnabled && collection.storeEnabled && (
                  <div className="mt-2 pl-14">
                    <input
                      type="text"
                      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#D05634]"
                      placeholder="Digite a senha..."
                      value={collection.password || ''}
                      onChange={(e) => onUpdateCollection(collection.id, { password: e.target.value })}
                    />
                  </div>
                )}
              </div>
            </div>
          ) : editorTab === 'download' ? (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-bold text-gray-900 mb-1 flex items-center gap-2"><Download className="w-5 h-5 text-[#D05634]" /> Downloads</h3>
                <p className="text-sm text-gray-500">Configure como os clientes podem baixar as fotos da galeria.</p>
              </div>

              <div className="border border-gray-200 rounded-xl p-4 shadow-sm bg-white">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-[#F0FDF4] flex items-center justify-center text-green-600 shrink-0">
                      <Download className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-gray-900">Permitir Downloads</div>
                      <p className="text-xs text-gray-500 mt-0.5 max-w-[180px]">Habilite para permitir que os visitantes baixem as imagens da galeria.</p>
                    </div>
                  </div>
                  <div 
                    onClick={() => {
                      const newAllowDownload = !(collection?.allowDownload !== false);
                      onUpdateCollection(collection.id, { 
                        allowDownload: newAllowDownload,
                        storeEnabled: newAllowDownload ? false : collection?.storeEnabled
                      });
                    }}
                    className={`w-10 h-6 rounded-full flex items-center px-1 shrink-0 cursor-pointer transition-colors ${collection?.allowDownload !== false ? 'bg-[#D05634]' : 'bg-gray-200'}`}
                  >
                    <div className={`w-4 h-4 bg-white rounded-full shadow-sm transition-transform ${collection?.allowDownload !== false ? 'translate-x-4' : 'translate-x-0'}`}></div>
                  </div>
                </div>
              </div>

              <div className="border border-gray-200 rounded-xl p-4 shadow-sm bg-white">
                <h4 className="text-sm font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <ImageIcon className="w-4 h-4" />
                  Tamanhos Disponíveis
                </h4>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { id: 'small', label: 'Pequeno (Web)', desc: 'Ideal para redes sociais' },
                    { id: 'medium', label: 'Médio', desc: 'Boa qualidade, tamanho reduzido' },
                    { id: 'large', label: 'Grande', desc: 'Alta resolução' },
                    { id: 'original', label: 'Original', desc: 'Resolução máxima sem perdas' }
                  ].map(sizeObj => {
                    const isSelected = (collection.downloadSizes || ['original']).includes(sizeObj.id);
                    return (
                      <div 
                        key={sizeObj.id} 
                          onClick={() => {
                            // Single selection behavior
                            onUpdateCollection(collection.id, { downloadSizes: [sizeObj.id] });
                          }}
                        className={`border rounded-lg p-3 text-center cursor-pointer transition-colors ${isSelected ? 'border-[#D05634] bg-[#FFF0EB]' : 'border-gray-200 opacity-70 hover:opacity-100'}`}
                      >
                        <div className={`w-4 h-4 rounded-full flex items-center justify-center mx-auto mb-2 ${isSelected ? 'bg-[#D05634] text-white' : 'border border-gray-300'}`}>
                          {isSelected && <Check className="w-3 h-3" />}
                        </div>
                        <div className={`text-sm font-medium ${isSelected ? 'text-[#D05634]' : ''}`}>{sizeObj.label}</div>
                        <div className={`text-[10px] ${isSelected ? 'text-[#D05634]/70' : 'text-gray-500'}`}>{sizeObj.desc}</div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="border border-gray-200 rounded-xl p-4 shadow-sm bg-white">
                <div className="flex items-center justify-between mb-4">
                 <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-[#FFF0EB] flex items-center justify-center text-[#D05634] shrink-0">
                      <Key className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-gray-900">Proteção por PIN</div>
                      <p className="text-xs text-gray-500 mt-0.5 max-w-[180px]">Exija um PIN para baixar fotos.</p>
                    </div>
                 </div>
                  <div 
                    onClick={() => onUpdateCollection(collection.id, { downloadPinEnabled: !collection.downloadPinEnabled })}
                    className={`w-10 h-6 rounded-full flex items-center px-1 shrink-0 cursor-pointer transition-colors ${collection.downloadPinEnabled ? 'bg-[#D05634]' : 'bg-gray-200'}`}
                  >
                    <div className={`w-4 h-4 bg-white rounded-full shadow-sm transition-transform ${collection.downloadPinEnabled ? 'translate-x-4' : 'translate-x-0'}`}></div>
                  </div>
                </div>
                {collection.downloadPinEnabled && (
                  <div className="mt-2 pl-14">
                    <input
                      type="text"
                      maxLength={4}
                      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#D05634] tracking-widest text-center"
                      placeholder="PIN (4 dígitos)"
                      value={collection.downloadPin || ''}
                      onChange={(e) => onUpdateCollection(collection.id, { downloadPin: e.target.value.replace(/[^0-9]/g, '').slice(0, 4) })}
                    />
                  </div>
                )}
              </div>

              {onStartLowResJob && onCancelLowResJob && (
                <DriveLowResGeneratorCard
                  collection={collection}
                  activeJob={lowResJob || null}
                  onStartJob={() => onStartLowResJob(collection)}
                  onCancelJob={() => onCancelLowResJob(String(collection.id))}
                />
              )}
            </div>
          ) : editorTab === 'album' ? (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-bold text-gray-900 mb-1 flex items-center gap-2"><BookOpen className="w-5 h-5 text-[#D05634]" /> Configuração de Álbum</h3>
                <p className="text-sm text-gray-500">Ative os botões de álbum na galeria pública e defina o preço por foto.</p>
              </div>

              {/* Ativar botões de álbum na galeria pública */}
              <div className="border border-gray-200 rounded-xl p-4 shadow-sm bg-white">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-full bg-[#FFF0EB] flex items-center justify-center text-[#D05634] shrink-0">
                      <BookOpen className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-gray-900">Ativar Botões de Álbum</div>
                      <p className="text-xs text-gray-500 mt-0.5 max-w-[185px]">
                        Exibe os ícones e botões de Fotolivro na galeria pública para o cliente criar um álbum.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const nextEnabled = !Boolean(collection?.albumEnabled);
                      const updates: any = { albumEnabled: nextEnabled };
                      if (nextEnabled && (collection?.albumPhotoPrice === undefined || collection?.albumPhotoPrice === null)) {
                        updates.albumPhotoPrice = 20;
                        updates.priceUpdatedAt = new Date().toISOString();
                        updates.__explicitPriceUpdate = true;
                      }
                      onUpdateCollection(collection.id, updates);
                    }}
                    className={`w-11 h-6 rounded-full flex items-center px-1 shrink-0 cursor-pointer transition-colors ${collection?.albumEnabled ? 'bg-[#D05634]' : 'bg-gray-200'}`}
                    title={collection?.albumEnabled ? 'Desativar botões de álbum' : 'Ativar botões de álbum'}
                  >
                    <div className={`w-4 h-4 bg-white rounded-full shadow-sm transition-transform ${collection?.albumEnabled ? 'translate-x-5' : 'translate-x-0'}`}></div>
                  </button>
                </div>
                <div className="mt-3 pl-[54px] flex items-center gap-2">
                  <span className={`inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${collection?.albumEnabled ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-500'}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${collection?.albumEnabled ? 'bg-emerald-500' : 'bg-gray-400'}`} />
                    {collection?.albumEnabled ? 'Álbum ativado na galeria' : 'Desativado na galeria'}
                  </span>
                </div>
              </div>

              {/* Preço do álbum */}
              <div className="bg-[#FFF0EB] rounded-2xl p-5 border border-[#D05634]/20 shadow-sm">
                <label className="block text-xs font-bold text-[#D05634] mb-2 uppercase tracking-wide flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4" />
                  Preço por Foto no Álbum (R$)
                </label>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-sm font-bold">R$</span>
                    <input 
                      type="number"
                      step="0.01"
                      min="0"
                      value={albumPriceDraft}
                      onChange={(e) => setAlbumPriceDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleSaveAlbumPrice();
                        }
                      }}
                      className="w-full border border-gray-200/80 rounded-xl pl-10 pr-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#D05634]/50 focus:border-[#D05634] font-medium"
                      placeholder="20,00"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleSaveAlbumPrice}
                    className="px-4 py-2.5 rounded-xl bg-[#D05634] hover:bg-[#b84a2b] text-white text-xs font-bold uppercase tracking-wider transition-colors shadow-xs shrink-0 cursor-pointer flex items-center gap-1.5"
                  >
                    {albumPriceSaved ? <Check className="w-4 h-4" /> : null}
                    <span>{albumPriceSaved ? 'Salvo' : 'Salvar'}</span>
                  </button>
                </div>
                <p className="text-[10px] text-gray-500 mt-2 leading-normal">Padrão de R$ 20,00 por foto. Altere o valor e clique em Salvar para atualizar na galeria.</p>
              </div>

              <div className="pt-2 border-t border-gray-100">
                <h4 className="text-xs font-black uppercase tracking-widest text-gray-400 mb-3">Álbuns Escolhidos pelos Clientes</h4>
              </div>

              {collection.clientSelections && Object.keys(collection.clientSelections).some(k => collection.clientSelections[k].selection?.length > 0) ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {Object.entries(collection.clientSelections).filter(([_, data]: [any, any]) => data.selection?.length > 0).map(([key, data]: [string, any]) => {
                    const photoCount = data.selection?.length || 0;
                    return (
                      <div 
                        key={key} 
                        onClick={() => setSelectedClientDetails({key, data})}
                        className="bg-white rounded-xl border border-gray-200 shadow-sm hover:border-[#D05634] hover:shadow-md transition-all cursor-pointer group flex flex-col justify-center p-5 relative overflow-hidden"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-gray-50 flex items-center justify-center border border-gray-100 group-hover:border-[#D05634]/30 group-hover:bg-[#FFF0EB] transition-colors shrink-0">
                            <span className="text-[#D05634] font-bold text-sm">
                              {(data.email || key.replace(/_/g, '.')).charAt(0).toUpperCase()}
                            </span>
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-gray-900 truncate group-hover:text-[#D05634] transition-colors">
                              {data.email || key.replace(/_/g, '.')}
                            </div>
                            <div className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mt-1">
                              {photoCount} fotos selecionadas
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="bg-white border-2 border-dashed border-gray-200 rounded-[2rem] py-20 text-center">
                  <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
                    <BookOpen className="w-8 h-8 text-gray-300" />
                  </div>
                  <h4 className="text-gray-900 font-bold mb-2">Nenhum álbum em construção</h4>
                  <p className="text-sm text-gray-500 max-w-xs mx-auto">Assim que os clientes começarem a selecionar fotos para o álbum na galeria pública, elas aparecerão aqui.</p>
                </div>
              )}
            </div>
          ) : editorTab === 'aparencia' ? (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-bold text-gray-900 mb-1 flex items-center gap-2"><Palette className="w-5 h-5 text-[#D05634]" /> Aparência da Galeria</h3>
                <p className="text-sm text-gray-500">Escolha as cores e o estilo visual da sua galeria pública.</p>
              </div>

              <div className="grid grid-cols-3 gap-3 mt-6">
                {[
                  { id: 'light', name: 'Light', colors: ['#FFFFFF', '#D1D5DB', '#000000'] },
                  { id: 'gold', name: 'Gold', colors: ['#FFFFFF', '#333333', '#C5A059'] },
                  { id: 'rose', name: 'Rose', colors: ['#FFF5F5', '#4A3131', '#B06D6D'] },
                  { id: 'terracotta', name: 'Terracotta', colors: ['#FFFFFF', '#BC4749', '#3E2723'] },
                  { id: 'sand', name: 'Sand', colors: ['#FFFFFF', '#7B7167', '#A69080'] },
                  { id: 'olive', name: 'Olive', colors: ['#FFFFFF', '#4F5D2F', '#708238'] },
                  { id: 'agave', name: 'Agave', colors: ['#FFFFFF', '#457B9D', '#82A3A1'] },
                  { id: 'sea', name: 'Sea', colors: ['#FFFFFF', '#1E3A5F', '#4682B4'] },
                  { id: 'dark', name: 'Dark', colors: ['#000000', '#333333', '#FFFFFF'] },
                ].map(theme => (
                  <button
                    key={theme.id}
                    onClick={() => onUpdateCollection(collection.id, { theme: theme.id })}
                    className={`flex flex-col items-center gap-4 p-5 rounded-2xl border-2 transition-all group ${
                      (collection.theme || 'light') === theme.id 
                        ? 'border-[#D05634] bg-white shadow-xl scale-[1.02] z-10' 
                        : 'border-gray-50 bg-white hover:border-gray-200 text-gray-400 hover:bg-gray-50/50'
                    }`}
                  >
                    <div className="flex gap-2.5 justify-center mb-1">
                      {theme.colors.map((color, i) => (
                        <div 
                           key={i} 
                           className="w-5 h-5 rounded-full border border-gray-100 shadow-sm transition-transform group-hover:scale-110"
                           style={{ backgroundColor: color }}
                        />
                      ))}
                    </div>
                    <span className={`text-[13px] font-bold ${ (collection.theme || 'light') === theme.id ? 'text-[#D05634]' : 'text-gray-500' }`}>{theme.name}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : editorTab === 'loja' ? (
            <LojaSidebar collection={collection} onUpdateCollection={onUpdateCollection} userProfile={userProfile} requestedTab={requestedLojaTab} />
          ) : editorTab === 'slideshow' ? (
            <SlideshowSettingsPanel
              collection={collection}
              onUpdateCollection={onUpdateCollection}
              userProfile={userProfile}
              onPreviewSlideshow={() => {
                previewIframeRef.current?.contentWindow?.postMessage(
                  { type: 'FRAMEPLUS_OPEN_SLIDESHOW' },
                  '*'
                );
              }}
            />
          ) : editorTab === 'videos' ? (
            <VideoGallerySettingsPanel
              collection={collection}
              onUpdateCollection={onUpdateCollection}
            />
          ) : editorTab === 'rostos' ? (
            <FaceIndexManagerPanel
              collection={collection}
              onFaceIndexUpdated={(idx) => setLivePreviewFaceIndex(idx)}
            />
          ) : null}
        </div>

        {/* Live Replica Preview — exact PublicGalleryView rendered inside true Mobile (390px) or PC Desktop (1280px) viewport, pinned flush to bottom */}
        <div className="flex-1 min-h-0 h-full overflow-hidden px-4 sm:px-6 pt-3 sm:pt-4 pb-0 relative flex flex-col items-center">
              <div className="shrink-0 mb-3 flex items-center gap-1 bg-white dark:bg-zinc-900 p-1 rounded-full shadow-sm border border-gray-200 dark:border-zinc-700 text-sm font-medium z-20">
                <button
                  type="button"
                  onClick={() => setPreviewDevice('mobile')}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full transition-colors cursor-pointer whitespace-nowrap ${
                    previewDevice === 'mobile'
                      ? 'bg-[#FFF0EB] dark:bg-[#D05634]/20 text-[#D05634] dark:text-[#FF9E80] font-semibold'
                      : 'text-gray-500 dark:text-zinc-400 hover:bg-gray-50 dark:hover:bg-zinc-800'
                  }`}
                >
                  <Smartphone className="w-4 h-4" /> Mobile
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewDevice('desktop')}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full transition-colors cursor-pointer whitespace-nowrap ${
                    previewDevice === 'desktop'
                      ? 'bg-[#FFF0EB] dark:bg-[#D05634]/20 text-[#D05634] dark:text-[#FF9E80] font-semibold'
                      : 'text-gray-500 dark:text-zinc-400 hover:bg-gray-50 dark:hover:bg-zinc-800'
                  }`}
                >
                  <Monitor className="w-4 h-4" /> Desktop
                </button>
              </div>

              <div
                ref={previewStageRef}
                className="flex-1 min-h-0 w-full flex justify-center items-stretch overflow-hidden"
              >
                {(() => {
                  const isMobileFrame = previewDevice === 'mobile';
                  const desktopTargetWidth = 1280;
                  const availW = Math.max(320, previewStageSize.width - 2);
                  const availH = Math.max(320, previewStageSize.height - 1);
                  const desktopScale = !isMobileFrame && availW < desktopTargetWidth ? availW / desktopTargetWidth : 1;
                  const useScaledDesktop = !isMobileFrame && desktopScale < 0.995;

                  return (
                    <div
                      className={`${
                        isMobileFrame
                          ? 'w-[390px] max-w-full rounded-t-[32px] border-[6px] border-b-0 border-gray-800 dark:border-zinc-700'
                          : 'w-full max-w-[1280px] rounded-t-2xl border border-b-0 border-gray-200 dark:border-zinc-800'
                      } h-full shadow-xl overflow-hidden relative transition-[width,border-radius] duration-200`}
                      style={{ backgroundColor: previewTheme.bg }}
                    >
                      <iframe
                        ref={previewIframeRef}
                        src="/?preview-gallery=1"
                        title={isMobileFrame ? 'Preview Mobile da Galeria' : 'Preview Desktop da Galeria'}
                        onLoad={() => {
                          setPreviewIframeReady(true);
                          sendLivePreviewPayload();
                        }}
                        className="border-0 block"
                        style={
                          useScaledDesktop
                            ? {
                                width: `${desktopTargetWidth}px`,
                                height: `${Math.ceil(availH / desktopScale)}px`,
                                transform: `scale(${desktopScale})`,
                                transformOrigin: 'top left',
                                backgroundColor: previewTheme.bg,
                              }
                            : {
                                width: '100%',
                                height: '100%',
                                backgroundColor: previewTheme.bg,
                              }
                        }
                      />
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>
        ) : null}
      </div>

      {editingBannerCategoryId && (() => {
        const targetCat = galleryCategories.find((c) => c.id === editingBannerCategoryId);
        if (!targetCat) return null;
        return (
          <CategoryBannerModal
            category={targetCat}
            allMedia={media}
            mediaMetadata={collection?.mediaMetadata}
            onUploadFile={handleUploadCategoryBannerFile}
            onSave={(updates) => handleUpdateCategoryBanner(targetCat.id, updates)}
            onClose={() => setEditingBannerCategoryId(null)}
          />
        );
      })()}

      {editorLightboxIndex !== null && media[editorLightboxIndex] && (
        <div className="fixed inset-0 z-[1000] bg-black/95 animate-in fade-in duration-300 flex items-center justify-center p-4">
          <div className="absolute top-6 right-6 flex items-center gap-4 z-50">
            <button 
              onClick={() => setEditorLightboxIndex(null)}
              className="p-3 bg-white/10 hover:bg-white/20 text-white rounded-full transition-colors backdrop-blur-md cursor-pointer"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          {media.length > 1 && (
            <button 
              onClick={(e) => {
                e.stopPropagation();
                setEditorLightboxIndex(prev => (prev! - 1 + media.length) % media.length);
              }}
              className="absolute left-4 md:left-8 p-4 bg-white/10 hover:bg-white/20 text-white rounded-full transition-all active:scale-90 z-50 cursor-pointer"
            >
              <ChevronLeft className="w-8 h-8 md:w-10 md:h-10" />
            </button>
          )}

          <div className="relative w-full h-full flex items-center justify-center" onClick={() => setEditorLightboxIndex(null)}>
            {isVideoUrl(media[editorLightboxIndex], collection?.mediaMetadata) ? (
              <video
                key={media[editorLightboxIndex]}
                src={media[editorLightboxIndex]}
                poster={getMediaThumbnailUrl(media[editorLightboxIndex], collection) || undefined}
                controls
                autoPlay
                playsInline
                onClick={(e) => e.stopPropagation()}
                className="max-w-full max-h-[88vh] w-auto rounded-lg shadow-2xl bg-black outline-none"
              />
            ) : (
              <EditorLightboxImage
                originalUrl={media[editorLightboxIndex]}
                driveFileId={
                  Array.isArray(collection?.mediaMetadata)
                    ? collection.mediaMetadata.find((m: any) => m?.url === media[editorLightboxIndex])?.driveFileId
                    : collection?.mediaMetadata?.[String(editorLightboxIndex)]?.driveFileId
                }
                className="max-w-full max-h-[90vh] object-contain shadow-2xl rounded-sm"
                onClick={(e) => e.stopPropagation()}
              />
            )}
          </div>

          {media.length > 1 && (
            <button 
              onClick={(e) => {
                e.stopPropagation();
                setEditorLightboxIndex(prev => (prev! + 1) % media.length);
              }}
              className="absolute right-4 md:right-8 p-4 bg-white/10 hover:bg-white/20 text-white rounded-full transition-all active:scale-90 z-50 cursor-pointer"
            >
              <ChevronRight className="w-8 h-8 md:w-10 md:h-10" />
            </button>
          )}
        </div>
      )}

      {selectedClientDetails && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl relative">
            <button 
              onClick={() => setSelectedClientDetails(null)}
              className="absolute top-4 right-4 p-2 bg-gray-100 hover:bg-gray-200 text-gray-500 rounded-full transition-colors z-10"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="p-6 bg-gray-50 border-b border-gray-100">
              <div className="text-xl font-black text-gray-900 truncate pr-8">
                {selectedClientDetails.data.email || selectedClientDetails.key.replace(/_/g, '.')}
              </div>
              <div className="text-xs text-gray-400 mt-1 uppercase tracking-widest font-bold">
                Atualizado em: {selectedClientDetails.data.updatedAt ? new Date(selectedClientDetails.data.updatedAt).toLocaleDateString() : 'N/A'}
              </div>
            </div>
            
            <div className="p-6">
              <div className="grid grid-cols-5 gap-2 mb-6">
                {selectedClientDetails.data.selection?.slice(0, 10).map((idx: number) => (
                  <div key={idx} className="aspect-square rounded-lg bg-gray-100 overflow-hidden relative">
                    <VaultSafeThumb
                      url={collection.media[idx]}
                      collection={collection}
                      className="w-full h-full object-cover"
                    />
                  </div>
                ))}
                {(selectedClientDetails.data.selection?.length || 0) > 10 && (
                  <div className="aspect-square rounded-lg bg-gray-100 flex items-center justify-center text-xs font-bold text-gray-400">
                    +{(selectedClientDetails.data.selection?.length || 0) - 10}
                  </div>
                )}
              </div>
              
              {((collection.albumPhotoPrice ?? 20) > 0) && (
                <div className="mb-6 p-4 bg-[#FFF0EB] rounded-2xl flex items-center justify-between border border-[#D05634]/10">
                   <div className="text-xs font-bold uppercase tracking-widest text-[#D05634]">Valor Total</div>
                   <div className="text-xl font-black text-[#D05634]">R$ {((selectedClientDetails.data.selection?.length || 0) * (collection.albumPhotoPrice ?? 20)).toFixed(2).replace('.', ',')}</div>
                </div>
              )}
              
              {Array.isArray(collection.albumPagesObj) && collection.albumPagesObj.some((p: any) => Array.isArray(p?.images) && p.images.length > 0) && (
                <div className="mb-4 p-3.5 bg-emerald-50 rounded-2xl border border-emerald-200/70 flex items-center justify-between text-xs text-emerald-800">
                  <div>
                    <div className="font-bold">Lâminas prontas recebidas</div>
                    <div className="text-[11px] opacity-80">
                      {Math.ceil(collection.albumPagesObj.length / 2)} lâminas · {collection.albumSize || collection.albumSettings?.tamanho || '30x30'} cm
                    </div>
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider">Pronto p/ gráfica</span>
                </div>
              )}

              <button 
                onClick={() => {
                  const selectedUrls = selectedClientDetails.data.selection.map((idx: number) => collection.media[idx]).filter(Boolean);
                  setPhotobookImages(selectedUrls);
                  setSelectedClientDetails(null);
                  setShowPhotobook(true);
                }}
                className="w-full bg-[#D05634] text-white py-4 rounded-2xl text-sm font-bold uppercase tracking-widest shadow-lg shadow-[#D05634]/20 hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <BookOpen className="w-5 h-5" />
                {Array.isArray(collection.albumPagesObj) && collection.albumPagesObj.some((p: any) => Array.isArray(p?.images) && p.images.length > 0)
                  ? 'Abrir Lâminas Prontas'
                  : 'Gerar Prova de Álbum'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showPhotobook && (
        <PhotobookMockup 
          collection={collection} 
          images={photobookImages} 
          onClose={() => setShowPhotobook(false)} 
          onFinish={() => setShowPhotobook(false)}
          onUpdateCollection={onUpdateCollection}
        />
      )}

      {showAuditDashboard && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[2000] flex justify-end">
          <div className="bg-white dark:bg-neutral-900 w-full max-w-4xl h-full shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">
            <div className="p-6 border-b border-gray-100 dark:border-neutral-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Database className="w-5 h-5 text-teal-600" />
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">Auditoria de Logs & Rastreabilidade</h2>
              </div>
              <button 
                onClick={() => setShowAuditDashboard(false)}
                className="p-2 hover:bg-gray-100 dark:hover:bg-neutral-850 rounded-full transition-colors cursor-pointer text-gray-500"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <SecureAuditLogsDashboard collectionId={collection.id} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function getFastGridImageUrl(url: string, targetWidth = 1000): string {
  if (!url || typeof url !== 'string') return url;
  if (url.includes('drive.google.com/thumbnail?') && url.includes('sz=w')) {
    return url.replace(/sz=w\d+/i, `sz=w${targetWidth}`);
  }
  return url;
}

const ImageWrap = React.memo(function ImageWrap({
  url,
  displayUrl,
  previewCandidates,
  imgClassName,
  photobookSelection,
  togglePhotobookSelection,
  collection,
  onClick,
  clientEmail,
  itemIndex = -1,
  isPurchasedProp,
  aspectRatio,
  staggerMs = 0,
  isPriority = false,
  isHighFetchPriority = false,
  onAspectMeasure,
}: {
  url: string,
  displayUrl?: string,
  previewCandidates?: string[],
  imgClassName?: string,
  photobookSelection?: string[],
  togglePhotobookSelection?: (url: string) => void,
  key?: React.Key,
  collection?: any,
  onClick?: () => void,
  clientEmail?: string,
  itemIndex?: number,
  isPurchasedProp?: boolean,
  aspectRatio?: number,
  staggerMs?: number,
  isPriority?: boolean,
  isHighFetchPriority?: boolean,
  onAspectMeasure?: (url: string, ratio: number) => void,
}) {
  const isSelected = photobookSelection?.includes(url);
  const showIcon = photobookSelection !== undefined && (Boolean(collection?.storeEnabled) || Boolean(collection?.albumEnabled));
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  const candidates = useMemo(() => {
    if (Array.isArray(previewCandidates) && previewCandidates.length > 0) {
      return previewCandidates;
    }
    const resolved = getClientPreviewCandidateUrls(url, collection, 1100);
    if (resolved.length > 0) return resolved;
    return displayUrl ? [displayUrl] : [url];
  }, [previewCandidates, url, collection, displayUrl]);

  const [candidateIdx, setCandidateIdx] = useState(0);
  const primaryCandidate = candidates[0] || url;

  useEffect(() => {
    setCandidateIdx(0);
  }, [primaryCandidate]);

  const resolvedSrc = candidates[Math.min(candidateIdx, Math.max(0, candidates.length - 1))] || url;

  useEffect(() => {
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      setIsLoaded(true);
      if (el.naturalHeight > 0) {
        onAspectMeasure?.(url, el.naturalWidth / el.naturalHeight);
      }
    }
  }, [resolvedSrc, url, onAspectMeasure]);

  const IconComponent = collection?.storeEnabled ? Store : BookOpen;
  const accentColor = collection?.theme === 'dark' ? '#FFFFFF' : '#D05634';

  const imageIndex = itemIndex >= 0 ? itemIndex : (collection?.media ? collection.media.indexOf(url) : -1);
  const isPurchased = useMemo(() => {
    if (typeof isPurchasedProp === 'boolean') return isPurchasedProp;
    if (!clientEmail || imageIndex < 0) return false;
    const clientKey = clientEmail.replace(/\./g, '_');
    const localSyncKey = `acquired_${collection?.id}_${clientKey}`;
    let localDownloadedIndices: number[] = [];
    try {
      localDownloadedIndices = JSON.parse(localStorage.getItem(localSyncKey) || '[]');
    } catch {}
    const firestoreDownloadedIndices = collection?.clientSelections?.[clientKey]?.downloadedIndices || [];
    return localDownloadedIndices.includes(imageIndex) || firestoreDownloadedIndices.includes(imageIndex);
  }, [isPurchasedProp, clientEmail, collection?.id, collection?.clientSelections, imageIndex]);

  const isAntiPrint =
    collection?.antiPrintEnabled !== undefined
      ? Boolean(collection.antiPrintEnabled)
      : Boolean(collection?.storeEnabled);
  const isVaultProtected = typeof resolvedSrc === 'string' && resolvedSrc.startsWith('/api/media-vault/');
  const useSecureCanvas = isAntiPrint || isVaultProtected;
  const clientName = useMemo(() => {
    try {
      return localStorage.getItem(`client_name_${collection?.id}`) || clientEmail?.split('@')[0] || 'Cliente';
    } catch {
      return clientEmail?.split('@')[0] || 'Cliente';
    }
  }, [collection?.id, clientEmail]);
  const sessionSecret = useRef(generateLocalSessionSecret()).current;
  const sessionId = useRef('SES-' + Math.random().toString(36).substring(2, 9).toUpperCase()).current;
  const signedToken = useMemo(
    () => (useSecureCanvas ? generateSignedToken(imageIndex, clientEmail || 'anon@anon.com', sessionSecret) : null),
    [useSecureCanvas, imageIndex, clientEmail, sessionSecret]
  );

  const roundingClass = {
    'none': 'rounded-none',
    'sm': 'rounded-md',
    'md': 'rounded-xl',
    'lg': 'rounded-3xl',
    'full': 'rounded-full'
  }[collection?.imageRounding || 'none'] || 'rounded-none';

  const itemIsVideo = isVideoUrl(url, collection?.mediaMetadata);
  const videoPosterUrl = itemIsVideo ? getMediaThumbnailUrl(url, collection) : null;
  const videoDuration = itemIsVideo ? getMediaDuration(url, collection) : null;

  const placeholderBg = collection?.theme === 'dark' ? 'bg-white/[0.04]' : 'bg-black/[0.04]';

  const isBlur50GridActive = !isPurchased && !itemIsVideo && isBlur50EnabledForCollection(collection);
  const blur50Orientation = getEffectiveBlur50Orientation(collection);

  return (
    <div
      className={`protected-photo-surface relative group w-full h-full cursor-pointer ${roundingClass} overflow-hidden ${
        !isLoaded && !itemIsVideo ? `${placeholderBg} ${aspectRatio ? '' : 'min-h-[140px] sm:min-h-[220px]'}` : ''
      }`}
      style={aspectRatio ? { aspectRatio: `${aspectRatio}` } : undefined}
      onClick={onClick}
      onContextMenu={(e) => {
        if (useSecureCanvas || isBlur50GridActive || (!isPurchased && isWatermarkEnabledForCollection(collection))) {
          e.preventDefault();
          e.stopPropagation();
        }
      }}
    >
      {itemIsVideo ? (
        <GalleryVideoThumbnail
          url={url}
          posterUrl={videoPosterUrl}
          duration={videoDuration}
          className={imgClassName}
          allowInlinePlay={true}
          isProtected={isAntiPrint || collection?.allowDownload === false}
          onExpand={onClick}
        />
      ) : useSecureCanvas && signedToken ? (
        <SecureCanvasViewer
          imageIndex={imageIndex}
          url={resolvedSrc}
          fallbackUrl={url}
          clientEmail={clientEmail || 'anon@anon.com'}
          clientName={clientName}
          sessionId={sessionId}
          sessionSecret={sessionSecret}
          expires={signedToken.expires}
          signature={signedToken.signature}
          antiPrintEnabled={isAntiPrint}
          collectionId={collection?.id}
          isPurchased={isPurchased}
          collection={collection}
          watermarkVariant="grid"
          imageRounding={roundingClass}
          fillMode={aspectRatio || !imgClassName?.includes('h-auto') ? 'cover' : 'auto'}
          aspectRatioClass={
            aspectRatio || imgClassName?.includes('h-full')
              ? 'w-full h-full'
              : imgClassName?.includes('aspect-square')
                ? 'aspect-square w-full'
                : imgClassName?.includes('aspect-[4/3]')
                  ? 'aspect-[4/3] w-full'
                  : imgClassName?.includes('aspect-[3/4]')
                    ? 'aspect-[3/4] w-full'
                    : 'aspect-auto w-full'
          }
          onLoadSuccess={(measuredRatio) => {
            setIsLoaded(true);
            if (measuredRatio && measuredRatio > 0) {
              onAspectMeasure?.(url, measuredRatio);
            }
          }}
        />
      ) : (
        <Blur50RevealLayer
          enabled={isBlur50GridActive}
          orientation={blur50Orientation}
          variant="grid"
          className="w-full h-full"
        >
          <img
            ref={imgRef}
            src={resolvedSrc}
            className={`${imgClassName || ''} block transition-opacity duration-150 ease-out will-change-[opacity] ${
              isLoaded ? 'opacity-100' : 'opacity-0'
            }`}
            loading={isPriority ? 'eager' : 'lazy'}
            decoding="async"
            fetchPriority={isHighFetchPriority ? 'high' : 'auto'}
            onLoad={(e) => {
              setIsLoaded(true);
              const nw = e.currentTarget.naturalWidth;
              const nh = e.currentTarget.naturalHeight;
              if (nw > 0 && nh > 0) {
                onAspectMeasure?.(url, nw / nh);
              }
            }}
            onError={() => {
              if (candidateIdx < candidates.length - 1) {
                setCandidateIdx((prev) => prev + 1);
              } else {
                setIsLoaded(true);
              }
            }}
            referrerPolicy="no-referrer"
            draggable={false}
            style={{
              userSelect: 'none',
              WebkitUserSelect: 'none',
            }}
          />
          <StockWatermarkOverlay collection={collection} isPurchased={isPurchased} variant="grid" />
        </Blur50RevealLayer>
      )}
      
      {isPurchased && (
        <div className="absolute top-3 left-3 z-10 pointer-events-none">
          <div className="bg-emerald-500 text-white text-[9px] font-black uppercase tracking-wider px-2 py-1 rounded-full shadow-lg flex items-center gap-1 backdrop-blur-sm bg-emerald-500/90">
            <Check className="w-2.5 h-2.5" />
            Adquirida
          </div>
        </div>
      )}

      {isPurchased && collection?.storeEnabled && (
        <button
          type="button"
          onClick={async (e) => {
            e.preventDefault();
            e.stopPropagation();
            const metaItem = Array.isArray(collection?.mediaMetadata)
              ? collection.mediaMetadata.find((m: any) => m?.url === url)
              : null;
            const fileName =
              metaItem?.name ||
              getFilenameFromUrl(url, itemIsVideo ? 'video' : 'foto', imageIndex >= 0 ? imageIndex : 0);
            await downloadMediaToDevice({
              url,
              fileName,
              metadata: collection?.mediaMetadata,
              askDirectory: false,
              clientEmail,
            });
          }}
          title="Baixar foto em alta resolução"
          className="absolute bottom-3 left-3 px-2.5 py-1.5 bg-emerald-600/90 hover:bg-emerald-700 text-white rounded-full text-[10px] font-bold flex items-center gap-1 shadow-md backdrop-blur-sm z-10 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Baixar</span>
        </button>
      )}

      {showIcon && (
        <button 
          onClick={(e) => { 
            e.preventDefault(); 
            e.stopPropagation(); 
            togglePhotobookSelection && togglePhotobookSelection(url); 
          }}
          className={`absolute bottom-3 right-3 p-2 bg-black/40 rounded-full hover:bg-black/60 transition-colors shadow-sm backdrop-blur-sm z-10 ${isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}
        >
          <IconComponent
            className="w-5 h-5 transition-colors"
            style={isSelected ? { color: accentColor, fill: accentColor } : { color: 'rgba(255,255,255,0.9)' }}
          />
        </button>
      )}
    </div>
  );
});

function useResponsiveMasonryColumns(
  isFullWidth: boolean,
  containerRef: React.RefObject<HTMLDivElement | null>,
  layoutKey?: string
) {
  const computeCols = useCallback(
    (width: number) => {
      if (width < 680) return 2;
      if (width < 1024) return 3;
      if (isFullWidth && width >= 1480) return 5;
      return 4;
    },
    [isFullWidth]
  );

  const [cols, setCols] = useState<number>(() =>
    computeCols(typeof window !== 'undefined' ? window.innerWidth : 1280)
  );

  useEffect(() => {
    const updateFromWidth = (w: number) => {
      if (!w || w <= 0) return;
      const next = computeCols(w);
      setCols((prev) => (prev === next ? prev : next));
    };

    const el = containerRef.current;
    if (el && typeof ResizeObserver !== 'undefined') {
      updateFromWidth(el.clientWidth);
      const ro = new ResizeObserver((entries) => {
        const width = entries[0]?.contentRect?.width;
        if (width) updateFromWidth(width);
      });
      ro.observe(el);
      return () => ro.disconnect();
    }

    const onResize = () => updateFromWidth(window.innerWidth);
    onResize();
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, [computeCols, containerRef, layoutKey]);

  return cols;
}

function GalleryGrid({ 
  collection, 
  media,
  photobookSelection,
  togglePhotobookSelection,
  onImageClick,
  clientEmail
}: { 
  collection: any, 
  media: string[],
  photobookSelection?: string[],
  togglePhotobookSelection?: (url: string) => void,
  onImageClick?: (index: number) => void,
  clientEmail?: string
}) {
  const isMobileGrid = typeof window !== 'undefined' && window.innerWidth <= 768;
  const INITIAL_BATCH = isMobileGrid ? 24 : 44;
  const LOAD_MORE_BATCH = isMobileGrid ? 24 : 40;
  const [visibleCount, setVisibleCount] = useState<number>(() => {
    const total = media?.length || 0;
    let saved = 0;
    try {
      const raw = sessionStorage.getItem(`gallery_visible_${collection?.id}`);
      if (raw) saved = Number(raw) || 0;
    } catch {}
    return Math.min(total, Math.max(INITIAL_BATCH, saved));
  });
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const masonryContainerRef = useRef<HTMLDivElement | null>(null);
  const prevCollectionIdRef = useRef<any>(collection?.id);

  const isFullWidth = collection?.gridWidth === 'full';
  const masonryColCount = useResponsiveMasonryColumns(isFullWidth, masonryContainerRef, collection?.layoutStyle || 'mosaico');

  // Proactively warm & decode upcoming 1600px preview URLs ahead of viewport using the client's bandwidth + CPU + RAM
  useEffect(() => {
    if (!media || media.length === 0) return;
    const lookAheadEnd = Math.min(media.length, visibleCount + (isMobileGrid ? 28 : 52));
    const defaultGridW = isFullWidth ? 1000 : 900;
    const upcomingUrls: string[] = [];
    for (let i = 0; i < lookAheadEnd; i++) {
      const rawUrl = media[i];
      if (!rawUrl) continue;
      const primary = getPrimaryPreviewImageUrl(rawUrl, collection, defaultGridW);
      if (primary) upcomingUrls.push(primary);
    }
    return startClientPreviewPreload(upcomingUrls, { highPriorityCount: isMobileGrid ? 12 : 20 });
  }, [media, visibleCount, collection, isFullWidth, isMobileGrid]);

  // Persist loaded batch count per gallery so mobile OS tab reload resumes where the client left off
  useEffect(() => {
    if (!collection?.id || visibleCount <= 0) return;
    try {
      sessionStorage.setItem(`gallery_visible_${collection.id}`, String(visibleCount));
    } catch {}
  }, [collection?.id, visibleCount]);

  // Reset batch count only when switching to a different gallery; otherwise preserve scroll & grow cleanly
  useEffect(() => {
    if (prevCollectionIdRef.current !== collection?.id) {
      prevCollectionIdRef.current = collection?.id;
      let saved = 0;
      try {
        const raw = sessionStorage.getItem(`gallery_visible_${collection?.id}`);
        if (raw) saved = Number(raw) || 0;
      } catch {}
      setVisibleCount(Math.min(media?.length || 0, Math.max(INITIAL_BATCH, saved)));
    } else if (media && media.length > 0 && visibleCount < Math.min(media.length, INITIAL_BATCH)) {
      setVisibleCount(Math.min(media.length, INITIAL_BATCH));
    } else if (media && visibleCount > media.length) {
      setVisibleCount(media.length);
    }
  }, [collection?.id, media?.length]);

  // Progressive bottom-queue loader: strictly appends new batches well before user reaches bottom
  useEffect(() => {
    if (!media || visibleCount >= media.length) return;
    const node = sentinelRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setVisibleCount(media.length);
      return;
    }
    let scheduled = false;
    let timerId: number | null = null;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!scheduled && entries.some((entry) => entry.isIntersecting)) {
          scheduled = true;
          timerId = window.setTimeout(() => {
            setVisibleCount((prev) => Math.min(media.length, prev + LOAD_MORE_BATCH));
          }, 50);
        }
      },
      { rootMargin: isMobileGrid ? '950px 0px' : '1500px 0px' }
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
      if (timerId !== null) window.clearTimeout(timerId);
    };
  }, [media?.length, visibleCount, isMobileGrid, LOAD_MORE_BATCH]);

  // Precompute metadata map & measured natural aspect ratios for balanced mosaic packing
  const metaByUrl = useMemo(() => {
    const map = new Map<string, { width?: number; height?: number }>();
    if (Array.isArray(collection?.mediaMetadata)) {
      for (const m of collection.mediaMetadata) {
        if (m?.url) {
          map.set(m.url, { width: Number(m.width) || undefined, height: Number(m.height) || undefined });
        }
      }
    }
    return map;
  }, [collection?.mediaMetadata]);

  const [measuredRatios, setMeasuredRatios] = useState<Record<string, number>>({});
  const pendingRatiosRef = useRef<Record<string, number>>({});
  const flushRatiosTimerRef = useRef<number | null>(null);
  const measuredRatiosRef = useRef<Record<string, number>>({});
  measuredRatiosRef.current = measuredRatios;

  useEffect(() => {
    return () => {
      if (flushRatiosTimerRef.current !== null) {
        window.clearTimeout(flushRatiosTimerRef.current);
      }
    };
  }, []);

  const handleAspectMeasure = useCallback(
    (url: string, rawRatio: number) => {
      if (!url || !Number.isFinite(rawRatio) || rawRatio <= 0) return;
      const meta = metaByUrl.get(url);
      if (meta?.width && meta?.height) return;
      const clamped = Math.max(0.42, Math.min(2.6, Math.round(rawRatio * 1000) / 1000));
      const existing = measuredRatiosRef.current[url];
      if (existing && Math.abs(existing - clamped) < 0.02) return;
      if (pendingRatiosRef.current[url] && Math.abs(pendingRatiosRef.current[url] - clamped) < 0.02) return;
      pendingRatiosRef.current[url] = clamped;
      if (flushRatiosTimerRef.current === null) {
        flushRatiosTimerRef.current = window.setTimeout(() => {
          flushRatiosTimerRef.current = null;
          const batch = pendingRatiosRef.current;
          pendingRatiosRef.current = {};
          const keys = Object.keys(batch);
          if (keys.length === 0) return;
          setMeasuredRatios((prev) => ({ ...prev, ...batch }));
        }, 90);
      }
    },
    [metaByUrl]
  );

  const purchasedSet = useMemo(() => {
    const set = new Set<number>();
    if (!clientEmail) return set;
    const clientKey = clientEmail.replace(/\./g, '_');
    try {
      const localArr = JSON.parse(localStorage.getItem(`acquired_${collection?.id}_${clientKey}`) || '[]');
      if (Array.isArray(localArr)) localArr.forEach((idx: number) => set.add(idx));
    } catch {}
    const fsArr = collection?.clientSelections?.[clientKey]?.downloadedIndices;
    if (Array.isArray(fsArr)) fsArr.forEach((idx: number) => set.add(idx));
    return set;
  }, [clientEmail, collection?.id, collection?.clientSelections]);

  const originalIndexByUrl = useMemo(() => {
    const map = new Map<string, number>();
    if (Array.isArray(collection?.media)) {
      collection.media.forEach((u: string, idx: number) => {
        if (!map.has(u)) map.set(u, idx);
      });
    }
    return map;
  }, [collection?.media]);

  if (!media || media.length === 0) {
    return (
      <div className="text-center py-20 text-gray-400">
        <ImageIcon className="w-16 h-16 mx-auto mb-4 opacity-20" />
        <p className="text-lg">Nenhuma mídia disponível nesta galeria.</p>
      </div>
    );
  }

  const visibleMedia = media.slice(0, visibleCount);
  const hasMore = visibleCount < media.length;

  const roundingClass = {
    'none': 'rounded-none',
    'sm': 'rounded-md',
    'md': 'rounded-xl',
    'lg': 'rounded-3xl',
    'full': 'rounded-full'
  }[collection?.imageRounding || 'none'] || 'rounded-none';

  const gapValue = collection?.imageSpacing !== undefined ? collection.imageSpacing : 2;
  const layout = collection?.layoutStyle || 'mosaico';

  const getItemProps = (
    url: string,
    idx: number,
    colCountForStagger: number,
    wideTile = false,
    overrideAspectRatio?: number
  ) => {
    const origIdx = originalIndexByUrl.get(url) ?? idx;
    const meta = metaByUrl.get(url);
    const metaRatio = meta?.width && meta?.height ? meta.width / meta.height : undefined;
    const effectiveRatio = overrideAspectRatio ?? metaRatio ?? measuredRatios[url];
    const targetW = wideTile ? 1280 : isFullWidth ? 1000 : 900;
    // Always resolve through 1600px previews when generated (downloads keep raw `url`)
    const previewCandidates = getClientPreviewCandidateUrls(url, collection, targetW);
    return {
      url,
      displayUrl: previewCandidates[0] || getFastGridImageUrl(url, targetW),
      previewCandidates,
      itemIndex: origIdx,
      isPurchasedProp: purchasedSet.has(origIdx),
      aspectRatio: effectiveRatio,
      staggerMs: 0,
      isPriority: idx < 24,
      isHighFetchPriority: idx < 10,
      collection,
      photobookSelection,
      togglePhotobookSelection,
      clientEmail,
      onAspectMeasure: layout === 'mosaico' ? handleAspectMeasure : undefined,
      onClick: () => onImageClick?.(idx),
    };
  };

  const sentinelEl = hasMore ? (
    <div ref={sentinelRef} className="w-full py-8 flex items-center justify-center">
      <div className="w-5 h-5 rounded-full border-2 border-[#D05634]/25 border-t-[#D05634] animate-spin" />
    </div>
  ) : null;

  if (layout === 'vertical') {
    const gridColsClass = isFullWidth
      ? 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5'
      : 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4';
    return (
      <>
        <div className={`grid ${gridColsClass}`} style={{ gap: `${gapValue}px` }}>
          {visibleMedia.map((url: string, i: number) => (
            <div key={`${url}_${i}`} className="aspect-[3/4]">
              <ImageWrap {...getItemProps(url, i, isFullWidth ? 5 : 4)} aspectRatio={undefined} imgClassName={`w-full h-full object-cover ${roundingClass}`} />
            </div>
          ))}
        </div>
        {sentinelEl}
      </>
    );
  }

  if (layout === 'horizontal') {
    const gridColsClass = isFullWidth
      ? 'grid-cols-2 md:grid-cols-3 xl:grid-cols-4'
      : 'grid-cols-2 md:grid-cols-3';
    return (
      <>
        <div className={`grid ${gridColsClass}`} style={{ gap: `${gapValue}px` }}>
          {visibleMedia.map((url: string, i: number) => (
            <div key={`${url}_${i}`} className="aspect-[4/3]">
              <ImageWrap {...getItemProps(url, i, isFullWidth ? 4 : 3)} aspectRatio={undefined} imgClassName={`w-full h-full object-cover ${roundingClass}`} />
            </div>
          ))}
        </div>
        {sentinelEl}
      </>
    );
  }

  if (layout === 'assimetrico') {
    return (
      <>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 grid-flow-dense" style={{ gap: `${gapValue}px` }}>
          {visibleMedia.map((url: string, i: number) => {
            const isLarge = i % 5 === 0 || i % 7 === 0;
            return (
              <div key={`${url}_${i}`} className={isLarge ? 'col-span-2 row-span-2 aspect-square' : 'col-span-1 aspect-square'}>
                <ImageWrap {...getItemProps(url, i, 4, isLarge)} aspectRatio={undefined} imgClassName={`w-full h-full object-cover ${roundingClass}`} />
              </div>
            );
          })}
        </div>
        {sentinelEl}
      </>
    );
  }

  if (layout === 'dinamico') {
    return (
      <>
        <div className="grid grid-cols-2 md:grid-cols-3 grid-flow-dense" style={{ gap: `${gapValue}px` }}>
          {visibleMedia.map((url: string, i: number) => {
            const isLarge = i % 3 === 0;
            return (
              <div key={`${url}_${i}`} className={isLarge ? 'col-span-2 row-span-2 aspect-square' : 'col-span-1 aspect-square'}>
                <ImageWrap {...getItemProps(url, i, 3, isLarge)} aspectRatio={undefined} imgClassName={`w-full h-full object-cover ${roundingClass}`} />
              </div>
            );
          })}
        </div>
        {sentinelEl}
      </>
    );
  }

  if (layout === 'equilibrado') {
    const gridColsClass = isFullWidth
      ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5'
      : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4';
    return (
      <>
        <div className={`grid ${gridColsClass}`} style={{ gap: `${gapValue}px` }}>
          {visibleMedia.map((url: string, i: number) => (
            <div key={`${url}_${i}`} className="aspect-square">
              <ImageWrap {...getItemProps(url, i, isFullWidth ? 5 : 4)} aspectRatio={undefined} imgClassName={`w-full h-full object-cover ${roundingClass}`} />
            </div>
          ))}
        </div>
        {sentinelEl}
      </>
    );
  }

  if (layout === 'fluido') {
    return (
      <>
        <div className="flex flex-wrap" style={{ gap: `${gapValue}px` }}>
          {visibleMedia.map((url: string, i: number) => (
            <div key={`${url}_${i}`} className="flex-auto h-36 sm:h-56 md:h-80" style={{ width: i % 3 === 0 ? '40%' : i % 2 === 0 ? '30%' : '20%' }}>
              <ImageWrap {...getItemProps(url, i, 4, i % 3 === 0)} aspectRatio={undefined} imgClassName={`w-full h-full object-cover ${roundingClass}`} />
            </div>
          ))}
        </div>
        {sentinelEl}
      </>
    );
  }

  // Smart Height-Balanced Masonry + Flush Justified Tail/End-Edge Equalization for "mosaico"
  const getMosaicRatio = (url: string): number => {
    const meta = metaByUrl.get(url);
    if (meta?.width && meta?.height) {
      return Math.max(0.42, Math.min(2.6, meta.width / meta.height));
    }
    if (measuredRatios[url]) {
      return Math.max(0.42, Math.min(2.6, measuredRatios[url]));
    }
    return 1.15;
  };

  const totalVisible = visibleMedia.length;

  // Single photo in category/gallery: centered cleanly
  if (!hasMore && totalVisible === 1) {
    const url = visibleMedia[0];
    const ratio = getMosaicRatio(url);
    const itemProps = getItemProps(url, 0, 1, true, ratio);
    return (
      <>
        <div ref={masonryContainerRef} className="w-full">
          <div className="max-w-xl mx-auto">
            <ImageWrap {...itemProps} imgClassName={`w-full h-full object-cover ${roundingClass}`} />
          </div>
        </div>
        {sentinelEl}
      </>
    );
  }

  // Pure Uniform Masonry Columns: shortest-column packing + end-window LPT balancing when complete.
  // Keeps 100% uniform column dividers and identical gaps throughout (no horizontal seam breaking the grid).
  const effectiveCols = !hasMore ? Math.min(masonryColCount, Math.max(1, totalVisible)) : masonryColCount;
  type MosaicCell = { url: string; index: number; ratio: number; h: number };

  const packWithOrder = (orderedIndices: number[]) => {
    const cols: MosaicCell[][] = Array.from({ length: effectiveCols }, () => []);
    const colHeights = new Array<number>(effectiveCols).fill(0);
    for (const i of orderedIndices) {
      const url = visibleMedia[i];
      const ratio = getMosaicRatio(url);
      const h = 1 / ratio;
      let bestCol = 0;
      for (let c = 1; c < effectiveCols; c++) {
        if (colHeights[c] < colHeights[bestCol] - 0.001) {
          bestCol = c;
        }
      }
      cols[bestCol].push({ url, index: i, ratio, h });
      colHeights[bestCol] += h;
    }
    const minH = Math.min(...colHeights);
    const maxH = Math.max(...colHeights);
    return { cols, colHeights, spread: maxH - minH };
  };

  const seqOrder = Array.from({ length: totalVisible }, (_, i) => i);
  let chosen = packWithOrder(seqOrder);

  if (!hasMore && totalVisible > effectiveCols && chosen.spread > 0.35) {
    const tailWindow = Math.min(totalVisible, effectiveCols * 2);
    const headCount = totalVisible - tailWindow;
    const headOrder = seqOrder.slice(0, headCount);
    const tailSortedByHeight = seqOrder
      .slice(headCount)
      .sort((a, b) => 1 / getMosaicRatio(visibleMedia[b]) - 1 / getMosaicRatio(visibleMedia[a]));
    const lptCandidate = packWithOrder([...headOrder, ...tailSortedByHeight]);
    if (lptCandidate.spread < chosen.spread - 0.08) {
      chosen = lptCandidate;
    }
  }

  return (
    <>
      <div ref={masonryContainerRef} className="flex items-start w-full" style={{ gap: `${gapValue}px` }}>
        {chosen.cols.map((colItems, colIdx) => (
          <div key={colIdx} className="flex-1 min-w-0 flex flex-col" style={{ gap: `${gapValue}px` }}>
            {colItems.map(({ url, index }) => {
              const itemProps = getItemProps(url, index, effectiveCols);
              return (
                <div key={`${url}_${index}`} className="w-full">
                  <ImageWrap
                    {...itemProps}
                    imgClassName={`w-full ${itemProps.aspectRatio ? 'h-full object-cover' : 'h-auto'} ${roundingClass}`}
                  />
                </div>
              );
            })}
          </div>
        ))}
      </div>
      {sentinelEl}
    </>
  );
}

function StoreCartModal({ 
  images, 
  collection: galleryCollection, 
  onClose,
  themeVars,
  clientEmail,
  isAlbum = false,
  onUpdateCollection
}: { 
  images: string[], 
  collection: any, 
  onClose: () => void,
  themeVars: any,
  clientEmail: string,
  isAlbum?: boolean,
  onUpdateCollection?: (id: any, updates: any) => void
}) {
  const [localEmail, setLocalEmail] = useState(clientEmail || '');
  const finalEmail = (clientEmail || localEmail || '').trim();
  const clientKey = finalEmail.replace(/\./g, '_');

  const freePhotos = isAlbum ? 0 : (galleryCollection.freePhotos || 0);
  const photoPrice = isAlbum ? (galleryCollection.albumPhotoPrice ?? 20) : (galleryCollection.photoPrice || 0);
  
  const clientData = galleryCollection.clientSelections?.[clientKey] || {};
  
  const localSyncKey = `acquired_${galleryCollection.id}_${clientKey}`;
  const localDownloadedIndices = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem(localSyncKey) || '[]');
    } catch {
      return [];
    }
  }, [localSyncKey]);
  const firestoreDownloadedIndices = clientData.downloadedIndices || [];
  
  const downloadedIndices = Array.from(new Set([...firestoreDownloadedIndices, ...localDownloadedIndices]));
  const currentIndices = images.map(url => galleryCollection.media.indexOf(url)).filter(i => i !== -1);
  const alreadyDownloadedIndices = isAlbum ? [] : currentIndices.filter(idx => downloadedIndices.includes(idx));
  const newIndices = isAlbum ? currentIndices : currentIndices.filter(idx => !downloadedIndices.includes(idx));

  const totalCount = images.length;
  const usedFreeCount = downloadedIndices.length;
  const remainingFreeCount = Math.max(0, freePhotos - usedFreeCount);
  const billableCount = isAlbum ? totalCount : Math.max(0, newIndices.length - remainingFreeCount);
  const totalPrice = billableCount * photoPrice;

  const [checkoutStep, setCheckoutStep] = useState(0); // 0: Summary, 1: Data, 2: Payment, 3: PIX QR / Receipt Validation / Approved
  const [albumDetails, setAlbumDetails] = useState({
    nome: galleryCollection.albumSettings?.nome || '',
    whatsapp: '',
    endereco: galleryCollection.albumSettings?.endereco || '',
    tamanho: galleryCollection.albumSettings?.tamanho || '20x20',
    status: galleryCollection.albumSettings?.status || 'Em edição'
  });

  const [ownerProfile, setOwnerProfile] = useState<any>(null);
  const [isLoadingOwner, setIsLoadingOwner] = useState(true);

  useEffect(() => {
    if (galleryCollection?.ownerId) {
      fetch(`/api/users/${galleryCollection.ownerId}`)
        .then(res => res.json())
        .then(data => {
          setOwnerProfile(data);
          setIsLoadingOwner(false);
        })
        .catch(err => {
          console.error("Error loading owner profile from API:", err);
          setIsLoadingOwner(false);
        });
    } else {
      setIsLoadingOwner(false);
    }
  }, [galleryCollection?.ownerId]);

  const isPixActive =
    galleryCollection.pixEnabled !== undefined
      ? Boolean(galleryCollection.pixEnabled)
      : ownerProfile
      ? ownerProfile.pixEnabled !== false
      : true;
  const isCardActive =
    galleryCollection.cardEnabled !== undefined
      ? Boolean(galleryCollection.cardEnabled)
      : Boolean(ownerProfile?.cardEnabled);

  const [selectedMethod, setSelectedMethod] = useState<'pix' | 'card'>('pix');

  useEffect(() => {
    if (!isLoadingOwner) {
      if (isPixActive) {
        setSelectedMethod('pix');
      } else if (isCardActive) {
        setSelectedMethod('card');
      }
    }
  }, [isLoadingOwner, isPixActive, isCardActive]);

  const [processingPayment, setProcessingPayment] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [copiedPix, setCopiedPix] = useState(false);

  // Real PIX Order + QR Code + Receipt Validation state
  const [pixStage, setPixStage] = useState<'qr' | 'upload' | 'validating' | 'manual_review' | 'approved'>('qr');
  const [pixOrder, setPixOrder] = useState<any | null>(null);
  const [pixQrDataUrl, setPixQrDataUrl] = useState<string>('');
  const [pixOrderError, setPixOrderError] = useState<string | null>(null);
  const [isCreatingOrder, setIsCreatingOrder] = useState(false);

  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [receiptPreviewUrl, setReceiptPreviewUrl] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [validationResult, setValidationResult] = useState<any | null>(null);
  const [isCheckingStatus, setIsCheckingStatus] = useState(false);
  const [isDownloadingZip, setIsDownloadingZip] = useState(false);
  const [zipProgress, setZipProgress] = useState(0);
  const receiptInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (galleryCollection.albumSettings) {
      setAlbumDetails((prev) => ({
        ...prev,
        nome: galleryCollection.albumSettings.nome || prev.nome || '',
        endereco: galleryCollection.albumSettings.endereco || prev.endereco || '',
        tamanho: galleryCollection.albumSettings.tamanho || '20x20',
        status: galleryCollection.albumSettings.status || 'Em edição'
      }));
    }
  }, [galleryCollection.albumSettings]);

  useEffect(() => {
    return () => {
      if (receiptPreviewUrl) URL.revokeObjectURL(receiptPreviewUrl);
    };
  }, [receiptPreviewUrl]);

  const syncUnlockedPhotosLocally = useCallback(
    (unlockedIndices: number[]) => {
      const targetIndices = unlockedIndices.length > 0 ? unlockedIndices : currentIndices;
      if (targetIndices.length > 0 && finalEmail) {
        try {
          const prevLocal = JSON.parse(localStorage.getItem(localSyncKey) || '[]');
          const mergedLocal = Array.from(new Set([...(Array.isArray(prevLocal) ? prevLocal : []), ...targetIndices]));
          localStorage.setItem(localSyncKey, JSON.stringify(mergedLocal));
        } catch {}

        try {
          const sanitizedKey = finalEmail.replace(/\./g, '_');
          const currentSelections = galleryCollection.clientSelections?.[sanitizedKey] || {};
          const oldDl = Array.isArray(currentSelections.downloadedIndices) ? currentSelections.downloadedIndices : [];
          const updatedDl = Array.from(new Set([...oldDl, ...targetIndices]));
          const newSelections = {
            ...(galleryCollection.clientSelections || {}),
            [sanitizedKey]: {
              ...currentSelections,
              downloadedIndices: updatedDl,
              updatedAt: new Date().toISOString(),
              email: finalEmail,
              ...(albumDetails.nome ? { name: albumDetails.nome } : {}),
            },
          };
          if (onUpdateCollection) {
            onUpdateCollection(galleryCollection.id, { clientSelections: newSelections });
          }
        } catch (err) {
          console.error('Non-blocking local unlock sync error:', err);
        }
      }
    },
    [currentIndices, finalEmail, localSyncKey, galleryCollection.id, galleryCollection.clientSelections, albumDetails.nome, onUpdateCollection]
  );

  const createRealPixOrder = async () => {
    setIsCreatingOrder(true);
    setPixOrderError(null);
    setValidationError(null);
    setPixStage('qr');
    try {
      const res = await fetch('/api/store/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          collectionId: galleryCollection.id,
          photoIndices: currentIndices,
          clientEmail: finalEmail,
          clientName: albumDetails.nome || finalEmail,
          clientWhatsapp: albumDetails.whatsapp || '',
          isAlbum,
          albumDetails: isAlbum ? albumDetails : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Não foi possível gerar a cobrança PIX.');
      }
      const order = data.order;
      setPixOrder(order);
      const qrUrl = await QRCode.toDataURL(order.pixPayload, {
        width: 280,
        margin: 2,
        errorCorrectionLevel: 'M',
        color: {
          dark: '#111827',
          light: '#FFFFFF',
        },
      });
      setPixQrDataUrl(qrUrl);
    } catch (err: any) {
      setPixOrderError(err?.message || 'Erro ao gerar QR Code PIX.');
    } finally {
      setIsCreatingOrder(false);
    }
  };

  const handleReceiptFileChange = (file: File | null) => {
    if (!file) return;
    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'application/pdf'];
    if (!allowed.includes(file.type.toLowerCase())) {
      setValidationError('Formato inválido. Envie o print da tela (JPG, PNG, WEBP) ou o comprovante em PDF.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setValidationError('O arquivo ultrapassa o limite de 10 MB.');
      return;
    }
    setValidationError(null);
    setReceiptFile(file);
    if (receiptPreviewUrl) URL.revokeObjectURL(receiptPreviewUrl);
    if (file.type.startsWith('image/')) {
      setReceiptPreviewUrl(URL.createObjectURL(file));
    } else {
      setReceiptPreviewUrl(null);
    }
  };

  const handleSubmitReceiptValidation = async () => {
    if (!pixOrder?.orderCode || !receiptFile) return;
    setValidationError(null);
    setPixStage('validating');

    try {
      const base64Data: string = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const result = typeof reader.result === 'string' ? reader.result : '';
          const commaIdx = result.indexOf(',');
          resolve(commaIdx !== -1 ? result.slice(commaIdx + 1) : result);
        };
        reader.onerror = () => reject(new Error('Falha ao ler o arquivo do comprovante.'));
        reader.readAsDataURL(receiptFile);
      });

      const res = await fetch(`/api/store/orders/${encodeURIComponent(pixOrder.orderCode)}/validate-receipt`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileBase64: base64Data,
          mimeType: receiptFile.type || 'image/jpeg',
        }),
      });
      const data = await res.json();

      if (data.approved) {
        setValidationResult(data);
        setPixStage('approved');
        setPaymentSuccess(true);
        syncUnlockedPhotosLocally(Array.isArray(data.unlockedIndices) ? data.unlockedIndices : currentIndices);
        return;
      }

      if (data.manualReview) {
        setValidationResult(data);
        setPixStage('manual_review');
        return;
      }

      setValidationError(data.message || 'Não foi possível validar este comprovante. Verifique o arquivo e tente novamente.');
      setPixStage('upload');
    } catch (err: any) {
      setValidationError(err?.message || 'Erro de conexão ao validar o comprovante. Tente novamente.');
      setPixStage('upload');
    }
  };

  const handleCheckManualApproval = async () => {
    if (!pixOrder?.orderCode) return;
    setIsCheckingStatus(true);
    try {
      const res = await fetch(`/api/store/orders/${encodeURIComponent(pixOrder.orderCode)}`);
      if (res.ok) {
        const data = await res.json();
        if (data.status === 'paid') {
          setValidationResult(data);
          setPixStage('approved');
          setPaymentSuccess(true);
          syncUnlockedPhotosLocally(Array.isArray(data.unlockedIndices) ? data.unlockedIndices : currentIndices);
        } else if (data.status === 'rejected') {
          setValidationError(data.validationNotes || 'O fotógrafo não confirmou este comprovante. Envie um novo comprovante válido.');
          setPixStage('upload');
        }
      }
    } finally {
      setIsCheckingStatus(false);
    }
  };

  const handleDownloadAllAsZip = async () => {
    if (isDownloadingZip || images.length === 0) return;
    setIsDownloadingZip(true);
    setZipProgress(5);
    try {
      const zipItems: BatchDownloadItem[] = images.map((url, i) => {
        const metaItem = Array.isArray(galleryCollection?.mediaMetadata)
          ? galleryCollection.mediaMetadata.find((m: any) => m?.url === url)
          : null;
        const itemIsVideo = isVideoUrl(url, galleryCollection?.mediaMetadata);
        const fileName =
          metaItem?.name ||
          getFilenameFromUrl(url, itemIsVideo ? 'video' : 'foto', i);
        return {
          url,
          fileName,
          isVideo: itemIsVideo,
          driveFileId: metaItem?.driveFileId || extractDriveFileIdFromUrl(url),
        };
      });

      const safeTitle = (galleryCollection?.title || 'fotos')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-zA-Z0-9_-]+/g, '_');
      const zipFileName = `${safeTitle}_${pixOrder?.orderCode || 'pedido'}.zip`;

      await downloadItemsAsFastZip({
        items: zipItems,
        zipFileName,
        clientEmail: finalEmail || '',
        onProgress: (pct) => setZipProgress(pct),
      });
    } catch (err) {
      console.error('Erro ao gerar ZIP das fotos compradas:', err);
      // Fallback: download individually
      await completeFully();
    } finally {
      setTimeout(() => {
        setIsDownloadingZip(false);
        setZipProgress(0);
      }, 800);
    }
  };

  const handleCardSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setProcessingPayment(true);
    setTimeout(() => {
      setProcessingPayment(false);
      setPaymentSuccess(true);
      syncUnlockedPhotosLocally(currentIndices);
    }, 1500);
  };

  const completeFully = async () => {
    if (!isAlbum) {
      if (galleryCollection.downloadPinEnabled) {
        const pin = prompt('Digite o PIN de download:');
        if (pin !== galleryCollection.downloadPin) {
          alert('PIN incorreto!');
          return;
        }
      }

      syncUnlockedPhotosLocally(currentIndices);

      for (let i = 0; i < images.length; i++) {
        const url = images[i];
        const metaItem = Array.isArray(galleryCollection?.mediaMetadata)
          ? galleryCollection.mediaMetadata.find((m: any) => m?.url === url)
          : null;
        const filename =
          metaItem?.name ||
          getFilenameFromUrl(
            url,
            isVideoUrl(url, galleryCollection?.mediaMetadata) ? 'video' : 'foto',
            i
          );
        await downloadMediaToDevice({
          url,
          fileName: filename,
          metadata: galleryCollection?.mediaMetadata,
          askDirectory: false,
          clientEmail: finalEmail,
        });
      }

      onClose();
    } else {
      const updatedDetails = { ...albumDetails, status: 'Produzindo' };
      setAlbumDetails(updatedDetails);
      await set(`album_details_${galleryCollection.id}_${clientKey}`, updatedDetails);

      if (finalEmail) {
        try {
          const sanitizedKey = finalEmail.replace(/\./g, '_');
          const currentSelections = galleryCollection.clientSelections?.[sanitizedKey] || {};

          const newSelections = {
            ...(galleryCollection.clientSelections || {}),
            [sanitizedKey]: {
              ...currentSelections,
              selection: currentIndices,
              albumDetails: updatedDetails,
              updatedAt: new Date().toISOString(),
              email: finalEmail,
              name: albumDetails.nome || ''
            }
          };

          if (onUpdateCollection) {
            onUpdateCollection(galleryCollection.id, { clientSelections: newSelections });
          }

          localStorage.setItem(`client_email_${galleryCollection.id}`, finalEmail);
          if (albumDetails.nome) {
            localStorage.setItem(`client_name_${galleryCollection.id}`, albumDetails.nome);
          }
        } catch (err: any) {
          console.error("Non-blocking sync error:", err);
        }
      }
      onClose();
    }
  };

  const handleAction = async () => {
    if (checkoutStep === 0) {
      setCheckoutStep(1);
      return;
    }
    
    if (checkoutStep === 1) {
      setCheckoutStep(2);
      return;
    }

    // Now in payment step (index 2)
    if (totalPrice === 0 && !isAlbum) {
      await completeFully();
    } else {
      setCheckoutStep(3);
      if (selectedMethod === 'pix') {
        await createRealPixOrder();
      }
    }
  };

  const effectiveAmountDisplay = pixOrder?.expectedAmount ?? totalPrice;
  const whatsappClean = String(pixOrder?.photographerWhatsapp || ownerProfile?.studioPhone || '').replace(/\D/g, '');
  const whatsappLink = whatsappClean
    ? `https://wa.me/${whatsappClean.startsWith('55') ? whatsappClean : `55${whatsappClean}`}?text=${encodeURIComponent(
        `Olá! Acabei de enviar o comprovante PIX do pedido ${pixOrder?.orderCode || ''} (R$ ${Number(effectiveAmountDisplay).toFixed(2).replace('.', ',')}) na galeria "${galleryCollection.title}".`
      )}`
    : null;

  return (
    <div className="fixed inset-0 z-[110] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-300">
      <div className="bg-white rounded-[2rem] w-full max-w-4xl max-h-[92vh] overflow-hidden flex flex-col shadow-2xl">
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-gray-100 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5">
                <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[8px] font-bold ${checkoutStep >= 0 ? 'bg-[#D05634] text-white' : 'bg-gray-100 text-gray-400'}`}>1</div>
                <span className={`text-[9px] font-bold uppercase tracking-widest ${checkoutStep === 0 ? 'text-[#D05634]' : 'text-gray-400'}`}>Resumo</span>
              </div>
              <div className="w-4 h-[1px] bg-gray-200"></div>
              <div className="flex items-center gap-1.5">
                <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[8px] font-bold ${checkoutStep >= 1 ? 'bg-[#D05634] text-white' : 'bg-gray-100 text-gray-400'}`}>2</div>
                <span className={`text-[9px] font-bold uppercase tracking-widest ${checkoutStep === 1 ? 'text-[#D05634]' : 'text-gray-400'}`}>Dados</span>
              </div>
              <div className="w-4 h-[1px] bg-gray-200"></div>
              <div className="flex items-center gap-1.5">
                <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[8px] font-bold ${checkoutStep >= 2 ? 'bg-[#D05634] text-white' : 'bg-gray-100 text-gray-400'}`}>3</div>
                <span className={`text-[9px] font-bold uppercase tracking-widest ${checkoutStep >= 2 ? 'text-[#D05634]' : 'text-gray-400'}`}>Pagamento</span>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <div className="p-2 bg-[#FFF0EB] rounded-xl text-[#D05634]">
                {isAlbum ? <BookOpen className="w-6 h-6" /> : <Store className="w-6 h-6" />}
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-900 leading-none mb-1">
                  {checkoutStep === 0
                    ? isAlbum
                      ? 'Resumo do Álbum'
                      : 'Seu Carrinho'
                    : checkoutStep === 1
                    ? isAlbum
                      ? 'Dados de Entrega'
                      : 'Seus Dados'
                    : checkoutStep === 2
                    ? 'Pagamento'
                    : pixStage === 'approved' || paymentSuccess
                    ? 'Fotos Liberadas!'
                    : pixStage === 'upload' || pixStage === 'validating'
                    ? 'Enviar Comprovante PIX'
                    : pixStage === 'manual_review'
                    ? 'Comprovante em Análise'
                    : 'Pagamento via PIX'}
                </h2>
                <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">
                  {checkoutStep === 0
                    ? 'Confira os itens do seu pedido'
                    : checkoutStep === 1
                    ? isAlbum
                      ? 'Informe os detalhes para entrega'
                      : 'Identificação para liberar suas fotos'
                    : checkoutStep === 2
                    ? 'Escolha como deseja pagar'
                    : pixOrder?.orderCode
                    ? `Pedido ${pixOrder.orderCode} · Liberação Automática`
                    : 'Checkout Seguro'}
                </p>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 md:static p-2.5 hover:bg-red-50 text-gray-400 hover:text-red-500 rounded-2xl transition-all active:scale-90 border border-transparent hover:border-red-100 cursor-pointer"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 scroll-smooth">
          {checkoutStep === 3 ? (
            <div className="max-w-2xl mx-auto py-2 sm:py-4 animate-in slide-in-from-right-4 duration-300">
              {paymentSuccess || pixStage === 'approved' ? (
                <div className="bg-emerald-50/60 p-6 sm:p-8 rounded-[2rem] border border-emerald-200 flex flex-col items-center text-center animate-in zoom-in-95 duration-200 space-y-5">
                  <div className="w-16 h-16 bg-emerald-500 text-white rounded-full flex items-center justify-center shadow-lg shadow-emerald-500/25">
                    <CheckCircle2 className="w-9 h-9" />
                  </div>
                  <div>
                    <h3 className="text-2xl font-black text-gray-900">Pagamento PIX Confirmado!</h3>
                    <p className="text-sm text-gray-600 mt-1 max-w-md mx-auto">
                      {validationResult?.message ||
                        `Pagamento de R$ ${Number(effectiveAmountDisplay).toFixed(2).replace('.', ',')} validado com sucesso. A marca d'água foi removida e suas fotos em alta resolução estão liberadas.`}
                    </p>
                  </div>

                  <div className="p-4 bg-white border border-emerald-100 rounded-2xl w-full text-left space-y-2 text-xs">
                    {pixOrder?.orderCode && (
                      <div className="flex justify-between gap-2">
                        <span className="text-gray-500">Código do Pedido (TXID):</span>
                        <span className="font-mono font-black text-gray-900">{pixOrder.orderCode}</span>
                      </div>
                    )}
                    <div className="flex justify-between gap-2">
                      <span className="text-gray-500">Valor Pago:</span>
                      <span className="font-bold text-emerald-700">R$ {Number(effectiveAmountDisplay).toFixed(2).replace('.', ',')}</span>
                    </div>
                    {validationResult?.endToEndId && (
                      <div className="flex justify-between gap-2">
                        <span className="text-gray-500 shrink-0">ID End-to-End:</span>
                        <span className="font-mono text-[10px] font-semibold text-gray-700 truncate">{validationResult.endToEndId}</span>
                      </div>
                    )}
                    <div className="flex justify-between gap-2">
                      <span className="text-gray-500">Cliente:</span>
                      <span className="font-semibold text-gray-700 truncate">{finalEmail}</span>
                    </div>
                  </div>

                  {!isAlbum && (
                    <>
                      <div className="flex flex-col sm:flex-row gap-3 w-full">
                        <button
                          type="button"
                          disabled={isDownloadingZip}
                          onClick={handleDownloadAllAsZip}
                          className="flex-1 py-4 px-5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl text-xs font-bold uppercase tracking-widest transition-all shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                        >
                          {isDownloadingZip ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin" />
                              Gerando ZIP ({zipProgress}%)...
                            </>
                          ) : (
                            <>
                              <Download className="w-4 h-4" />
                              Baixar Todas (.zip)
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={completeFully}
                          className="flex-1 py-4 px-5 bg-gray-900 hover:bg-black text-white rounded-2xl text-xs font-bold uppercase tracking-widest transition-all flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <Download className="w-4 h-4" />
                          Baixar Uma a Uma
                        </button>
                      </div>

                      {/* Individual instant high-res download grid */}
                      <div className="w-full pt-2">
                        <p className="text-[10px] font-black uppercase tracking-widest text-gray-500 text-left mb-2.5">
                          Suas Fotos Liberadas em Alta Resolução ({images.length})
                        </p>
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 max-h-56 overflow-y-auto pr-1">
                          {images.map((url, idx) => {
                            const metaItem = Array.isArray(galleryCollection?.mediaMetadata)
                              ? galleryCollection.mediaMetadata.find((m: any) => m?.url === url)
                              : null;
                            const fileName =
                              metaItem?.name ||
                              getFilenameFromUrl(url, isVideoUrl(url, galleryCollection?.mediaMetadata) ? 'video' : 'foto', idx);
                            return (
                              <div key={`${url}_${idx}`} className="bg-white rounded-xl border border-emerald-100 overflow-hidden flex flex-col">
                                <div className="aspect-square bg-gray-100 overflow-hidden">
                                  <VaultSafeThumb
                                    url={url}
                                    alt={fileName}
                                    collection={galleryCollection}
                                    isPurchased={true}
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                                <button
                                  type="button"
                                  onClick={() =>
                                    downloadMediaToDevice({
                                      url,
                                      fileName,
                                      metadata: galleryCollection?.mediaMetadata,
                                      askDirectory: false,
                                      clientEmail: finalEmail,
                                    })
                                  }
                                  className="py-2 px-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[10px] font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                                >
                                  <Download className="w-3 h-3" /> Baixar em Alta
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </>
                  )}

                  {isAlbum && (
                    <button
                      type="button"
                      onClick={completeFully}
                      className="w-full py-4 bg-emerald-600 text-white rounded-2xl text-xs font-bold uppercase tracking-widest hover:bg-emerald-700 transition-all cursor-pointer"
                    >
                      Concluir Pedido do Álbum
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={onClose}
                    className="text-xs font-bold text-gray-500 hover:text-gray-800 underline cursor-pointer"
                  >
                    Voltar para a galeria (Minhas Fotos)
                  </button>
                </div>
              ) : processingPayment || isCreatingOrder ? (
                <div className="p-8 flex flex-col items-center justify-center text-center py-20">
                  <div className="w-12 h-12 border-4 border-[#D05634] border-t-transparent rounded-full animate-spin mb-5"></div>
                  <h3 className="text-lg font-bold text-gray-900 mb-1">
                    {isCreatingOrder ? 'Gerando QR Code PIX...' : 'Processando Pagamento...'}
                  </h3>
                  <p className="text-xs text-gray-500 max-w-xs leading-relaxed">
                    {isCreatingOrder
                      ? 'Criando código identificador exclusivo (TXID) padrão Banco Central para o seu pedido.'
                      : 'Aguarde um instante enquanto confirmamos a transação.'}
                  </p>
                </div>
              ) : selectedMethod === 'pix' ? (
                pixOrderError ? (
                  <div className="p-6 sm:p-8 bg-red-50/70 border border-red-200 rounded-[2rem] text-center space-y-4">
                    <div className="w-14 h-14 bg-red-100 text-red-600 rounded-2xl flex items-center justify-center mx-auto">
                      <AlertTriangle className="w-7 h-7" />
                    </div>
                    <h3 className="text-lg font-bold text-gray-900">Não foi possível gerar o PIX</h3>
                    <p className="text-xs text-red-700 max-w-md mx-auto leading-relaxed">{pixOrderError}</p>
                    <div className="flex gap-3 justify-center pt-2">
                      <button
                        type="button"
                        onClick={() => setCheckoutStep(2)}
                        className="px-5 py-3 bg-white border border-gray-200 text-gray-700 rounded-xl text-xs font-bold cursor-pointer"
                      >
                        Voltar
                      </button>
                      <button
                        type="button"
                        onClick={createRealPixOrder}
                        className="px-5 py-3 bg-[#D05634] text-white rounded-xl text-xs font-bold cursor-pointer"
                      >
                        Tentar Novamente
                      </button>
                    </div>
                  </div>
                ) : pixStage === 'validating' ? (
                  <div className="p-10 bg-white border border-gray-100 rounded-[2rem] flex flex-col items-center justify-center text-center space-y-4 py-16">
                    <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center relative">
                      <Loader2 className="w-8 h-8 animate-spin" />
                    </div>
                    <div>
                      <h3 className="text-lg font-black text-gray-900">Validando comprovante automaticamente...</h3>
                      <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto leading-relaxed">
                        Conferindo o código identificador <span className="font-mono font-bold text-gray-800">{pixOrder?.orderCode}</span>, valor exato, recebedor e autenticidade da transação PIX.
                      </p>
                    </div>
                  </div>
                ) : pixStage === 'manual_review' ? (
                  <div className={`p-6 sm:p-8 rounded-[2rem] flex flex-col items-center text-center space-y-5 border ${validationResult?.fraudSuspected ? 'bg-red-50/60 border-red-200' : 'bg-amber-50/60 border-amber-200'}`}>
                    <div className={`w-16 h-16 rounded-2xl flex items-center justify-center ${validationResult?.fraudSuspected ? 'bg-red-100 text-red-600' : 'bg-amber-100 text-amber-600'}`}>
                      {validationResult?.fraudSuspected ? <AlertTriangle className="w-8 h-8" /> : <Clock className="w-8 h-8" />}
                    </div>
                    <div>
                      <h3 className="text-xl font-black text-gray-900">
                        {validationResult?.fraudSuspected
                          ? 'Comprovante retido pela verificação antifraude'
                          : 'Comprovante enviado para análise rápida!'}
                      </h3>
                      <p className="text-xs text-gray-600 mt-2 max-w-md mx-auto leading-relaxed">
                        {validationResult?.message ||
                          'Recebemos o seu comprovante! Como o layout do seu banco ocultou parte das informações automáticas, o fotógrafo recebeu seu comprovante para liberar em instantes.'}
                      </p>
                    </div>

                    <div className={`w-full bg-white rounded-2xl p-4 text-left text-xs space-y-1.5 border ${validationResult?.fraudSuspected ? 'border-red-200/80' : 'border-amber-200/80'}`}>
                      <div className="flex justify-between">
                        <span className="text-gray-500">Pedido:</span>
                        <span className="font-mono font-black text-gray-900">{pixOrder?.orderCode}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">Valor esperado:</span>
                        <span className="font-bold text-gray-900">R$ {Number(effectiveAmountDisplay).toFixed(2).replace('.', ',')}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">Status:</span>
                        <span className={`font-bold ${validationResult?.fraudSuspected ? 'text-red-700' : 'text-amber-700'}`}>
                          {validationResult?.fraudSuspected ? 'Retido para Conferência Manual' : 'Em Análise pelo Fotógrafo'}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3 w-full">
                      <button
                        type="button"
                        disabled={isCheckingStatus}
                        onClick={handleCheckManualApproval}
                        className="flex-1 py-3.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                      >
                        <RefreshCw className={`w-4 h-4 ${isCheckingStatus ? 'animate-spin' : ''}`} />
                        {isCheckingStatus ? 'Verificando...' : 'Verificar se já foi aprovado'}
                      </button>
                      {whatsappLink && (
                        <a
                          href={whatsappLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 py-3.5 px-4 bg-[#25D366] hover:bg-[#1ebe5d] text-white rounded-2xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2"
                        >
                          <MessageCircle className="w-4 h-4" />
                          Avisar no WhatsApp
                        </a>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setValidationError(null);
                        setReceiptFile(null);
                        setReceiptPreviewUrl(null);
                        setPixStage('upload');
                      }}
                      className="text-xs font-semibold text-gray-500 hover:text-gray-800 underline cursor-pointer"
                    >
                      Enviar outro print ou PDF do comprovante
                    </button>
                  </div>
                ) : pixStage === 'upload' ? (
                  <div className="p-5 sm:p-7 bg-white border border-gray-200 rounded-[2rem] space-y-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-full border border-emerald-200">
                          <ShieldCheck className="w-3.5 h-3.5" /> Pedido {pixOrder?.orderCode}
                        </span>
                        <h3 className="text-lg font-black text-gray-900 mt-2">Envie o comprovante do seu PIX</h3>
                        <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                          Anexe o <strong>print da tela (JPG, PNG, WEBP)</strong> ou o <strong>PDF</strong> do comprovante gerado pelo seu banco. Nosso sistema confere automaticamente o código <span className="font-mono font-bold text-gray-800">{pixOrder?.orderCode}</span> e o valor de <strong>R$ {Number(effectiveAmountDisplay).toFixed(2).replace('.', ',')}</strong> para liberar suas fotos na hora.
                        </p>
                      </div>
                    </div>

                    <input
                      ref={receiptInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,application/pdf"
                      className="hidden"
                      onChange={(e) => handleReceiptFileChange(e.target.files?.[0] || null)}
                    />

                    <div
                      onClick={() => receiptInputRef.current?.click()}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault();
                        handleReceiptFileChange(e.dataTransfer.files?.[0] || null);
                      }}
                      className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all ${
                        receiptFile
                          ? 'border-emerald-400 bg-emerald-50/40'
                          : 'border-gray-300 bg-gray-50 hover:border-[#D05634] hover:bg-[#FFF0EB]/30'
                      }`}
                    >
                      {receiptFile ? (
                        <div className="flex flex-col items-center gap-3">
                          {receiptPreviewUrl ? (
                            <img
                              src={receiptPreviewUrl}
                              alt="Prévia do comprovante"
                              className="max-h-52 rounded-xl border border-gray-200 shadow-sm object-contain bg-white"
                            />
                          ) : (
                            <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                              <FileText className="w-7 h-7" />
                            </div>
                          )}
                          <div>
                            <p className="text-xs font-bold text-gray-900">{receiptFile.name}</p>
                            <p className="text-[11px] text-emerald-700 font-medium mt-0.5">
                              {(receiptFile.size / 1024).toFixed(0)} KB · Clique para trocar o arquivo
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center gap-2 py-4">
                          <div className="w-12 h-12 rounded-2xl bg-white border border-gray-200 text-[#D05634] flex items-center justify-center shadow-xs">
                            <Upload className="w-6 h-6" />
                          </div>
                          <p className="text-sm font-bold text-gray-800">Clique para anexar ou arraste o comprovante aqui</p>
                          <p className="text-[11px] text-gray-400">Aceita print de celular (JPG, PNG, WEBP) ou PDF bancário (até 10 MB)</p>
                        </div>
                      )}
                    </div>

                    {validationError && (
                      <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 flex items-start gap-2.5 text-xs text-red-700">
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-500" />
                        <span>{validationError}</span>
                      </div>
                    )}

                    <div className="flex gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setValidationError(null);
                          setPixStage('qr');
                        }}
                        className="flex-1 py-4 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-2xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer"
                      >
                        Voltar ao QR Code
                      </button>
                      <button
                        type="button"
                        disabled={!receiptFile}
                        onClick={handleSubmitReceiptValidation}
                        className="flex-[2] py-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl text-xs font-bold uppercase tracking-wider transition-all shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        <ShieldCheck className="w-4 h-4" />
                        Validar Comprovante e Liberar Fotos
                      </button>
                    </div>
                  </div>
                ) : (
                  /* Stage: QR Code PIX (Real BR Code EMV + TXID) */
                  <div className="p-5 sm:p-7 bg-white border border-gray-200 rounded-[2rem] flex flex-col items-center text-center space-y-5">
                    <div className="w-full flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-gray-100">
                      <div className="flex items-center gap-2.5">
                        <div className="w-10 h-10 bg-emerald-50 text-emerald-700 rounded-xl flex items-center justify-center">
                          <QrCode className="w-5 h-5" />
                        </div>
                        <div className="text-left">
                          <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Identificador do Pedido (TXID)</p>
                          <p className="font-mono text-base font-black text-gray-900 tracking-wider">{pixOrder?.orderCode || '...'}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Valor Exato do PIX</p>
                        <p className="text-xl font-black text-emerald-700">
                          R$ {Number(effectiveAmountDisplay).toFixed(2).replace('.', ',')}
                        </p>
                        {pixOrder?.uniqueCentsAdded > 0 && (
                          <p className="text-[9px] text-emerald-600 font-semibold">
                            Inclui +R$ 0,{String(pixOrder.uniqueCentsAdded).padStart(2, '0')} para identificação automática
                          </p>
                        )}
                      </div>
                    </div>

                    <div>
                      <h3 className="text-base font-bold text-gray-900">Escaneie o QR Code ou use o PIX Copia e Cola</h3>
                      <p className="text-xs text-gray-500 mt-1">
                        Favorecido: <strong className="text-gray-800">{pixOrder?.expectedReceiver || 'Fotógrafo'}</strong>
                        {pixOrder?.expectedMerchantCity ? ` · ${pixOrder.expectedMerchantCity}` : ''}
                      </p>
                    </div>

                    {/* Real Scannable QR Code */}
                    <div className="p-4 bg-white border-2 border-emerald-100 rounded-3xl shadow-sm">
                      {pixQrDataUrl ? (
                        <img
                          src={pixQrDataUrl}
                          alt={`QR Code PIX ${pixOrder?.orderCode}`}
                          className="w-52 h-52 sm:w-56 sm:h-56 object-contain"
                        />
                      ) : (
                        <div className="w-52 h-52 flex items-center justify-center text-gray-400 text-xs">
                          Gerando QR Code...
                        </div>
                      )}
                    </div>

                    {/* Official BR Code Copia e Cola */}
                    <div className="w-full space-y-1.5 text-left">
                      <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block">
                        Código PIX Copia e Cola (Padrão Banco Central)
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          readOnly
                          value={pixOrder?.pixPayload || ''}
                          className="flex-1 px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-[11px] font-mono text-gray-600 overflow-hidden text-ellipsis outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (pixOrder?.pixPayload) {
                              navigator.clipboard.writeText(pixOrder.pixPayload);
                              setCopiedPix(true);
                              setTimeout(() => setCopiedPix(false), 2500);
                            }
                          }}
                          className="px-4 py-2.5 bg-gray-900 hover:bg-black text-white rounded-xl text-xs font-bold whitespace-nowrap transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer"
                        >
                          {copiedPix ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                          {copiedPix ? 'Copiado!' : 'Copiar PIX'}
                        </button>
                      </div>
                    </div>

                    <div className="w-full p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200/80 text-left flex gap-3 text-emerald-900 text-[11px] leading-relaxed">
                      <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-bold">Como funciona a liberação imediata:</p>
                        <p>
                          1) Faça o pagamento no app do seu banco usando o QR Code ou Copia e Cola acima.{' '}
                          2) Salve o comprovante (print ou PDF) e clique no botão abaixo para liberar suas fotos automaticamente.
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3 w-full pt-1">
                      <button
                        type="button"
                        onClick={() => setCheckoutStep(2)}
                        className="sm:flex-1 py-4 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-2xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer"
                      >
                        Voltar
                      </button>
                      <button
                        type="button"
                        disabled={!pixOrder?.orderCode}
                        onClick={() => {
                          setValidationError(null);
                          setPixStage('upload');
                        }}
                        className="sm:flex-[2] py-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl text-xs font-bold uppercase tracking-wider transition-all shadow-lg shadow-emerald-600/20 active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40"
                      >
                        <Upload className="w-4 h-4" />
                        Já paguei — Enviar Comprovante
                      </button>
                    </div>
                  </div>
                )
              ) : (
                <form onSubmit={handleCardSubmit} className="p-6 bg-white border border-gray-100 rounded-[2.5rem] flex flex-col space-y-6">
                  <div className="text-center">
                    <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-3">
                      <CreditCard className="w-6 h-6" />
                    </div>
                    <h3 className="text-lg font-bold text-gray-900 font-sans">Cartão de Crédito</h3>
                    <p className="text-xs text-gray-500">Insira os dados do cartão para finalizar o pagamento.</p>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 block">Nome no Cartão</label>
                      <input
                        type="text"
                        required
                        className="w-full px-4 py-3 bg-gray-50 border border-gray-100 focus:border-[#D05634] rounded-xl text-xs font-medium outline-none"
                        placeholder="Ex: JOAO DA SILVA"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 block">Número do Cartão</label>
                      <input
                        type="text"
                        required
                        className="w-full px-4 py-3 bg-gray-50 border border-gray-100 focus:border-[#D05634] rounded-xl text-xs font-medium outline-none font-mono"
                        placeholder="4000 1234 5678 9010"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 block font-sans">Validade</label>
                        <input
                          type="text"
                          required
                          className="w-full px-4 py-3 bg-gray-50 border border-gray-100 focus:border-[#D05634] rounded-xl text-xs font-medium outline-none font-mono"
                          placeholder="MM/AA"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 block font-sans">Código CVV</label>
                        <input
                          type="text"
                          required
                          maxLength={4}
                          className="w-full px-4 py-3 bg-gray-50 border border-gray-100 focus:border-[#D05634] rounded-xl text-xs font-medium outline-none font-mono"
                          placeholder="123"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setCheckoutStep(2)}
                      className="flex-1 py-4 bg-gray-100 text-gray-500 rounded-2xl text-xs font-bold uppercase transition-all font-sans cursor-pointer"
                    >
                      Voltar
                    </button>
                    <button
                      type="submit"
                      className="flex-[2] py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl text-xs font-bold uppercase transition-all shadow-lg active:scale-95 flex items-center justify-center gap-1.5 font-sans cursor-pointer"
                    >
                      <CreditCard className="w-4 h-4" /> Concluir e Processar Cartão
                    </button>
                  </div>
                </form>
              )}
            </div>
          ) : checkoutStep === 1 ? (
            <div className="max-w-2xl mx-auto py-4 sm:py-6 animate-in slide-in-from-right-4 duration-300">
               <div className="space-y-5">
                  <div>
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 block">Nome Completo *</label>
                    <input 
                      type="text" 
                      value={albumDetails.nome}
                      onChange={(e) => setAlbumDetails({ ...albumDetails, nome: e.target.value })}
                      className="w-full px-5 py-3.5 bg-gray-50 border border-gray-200 focus:border-[#D05634] focus:bg-white rounded-2xl transition-all outline-none text-sm font-medium"
                      placeholder="Seu nome completo"
                    />
                  </div>

                  {!clientEmail && (
                    <div>
                      <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 block">Seu E-mail * (Para liberar suas fotos)</label>
                      <input 
                        type="email" 
                        value={localEmail}
                        onChange={(e) => setLocalEmail(e.target.value)}
                        className="w-full px-5 py-3.5 bg-gray-50 border border-gray-200 focus:border-[#D05634] focus:bg-white rounded-2xl transition-all outline-none text-sm font-medium"
                        placeholder="seu@e-mail.com"
                      />
                    </div>
                  )}

                  <div>
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 block">WhatsApp (Opcional)</label>
                    <input 
                      type="tel" 
                      value={albumDetails.whatsapp}
                      onChange={(e) => setAlbumDetails({ ...albumDetails, whatsapp: e.target.value })}
                      className="w-full px-5 py-3.5 bg-gray-50 border border-gray-200 focus:border-[#D05634] focus:bg-white rounded-2xl transition-all outline-none text-sm font-medium"
                      placeholder="(00) 90000-0000"
                    />
                  </div>

                  {isAlbum && (
                    <>
                      <div>
                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 block">Endereço de Entrega *</label>
                        <textarea 
                          value={albumDetails.endereco}
                          onChange={(e) => setAlbumDetails({ ...albumDetails, endereco: e.target.value })}
                          className="w-full px-5 py-3.5 bg-gray-50 border border-gray-200 focus:border-[#D05634] focus:bg-white rounded-2xl transition-all outline-none text-sm font-medium h-28 resize-none"
                          placeholder="Rua, Número, Bairro, Cidade, CEP..."
                        />
                      </div>

                      <div>
                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 block">Tamanho do Álbum</label>
                        <select 
                          value={albumDetails.tamanho}
                          onChange={(e) => setAlbumDetails({ ...albumDetails, tamanho: e.target.value })}
                          className="w-full px-5 py-3.5 bg-gray-50 border border-gray-200 focus:border-[#D05634] focus:bg-white rounded-2xl transition-all outline-none text-sm font-medium appearance-none"
                        >
                          <option value="20x20">20x20 cm</option>
                          <option value="25x25">25x25 cm</option>
                          <option value="30x30">30x30 cm</option>
                        </select>
                      </div>
                    </>
                  )}

                  <div className="p-4 bg-emerald-50/60 rounded-2xl border border-emerald-100 flex gap-3">
                    <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    <p className="text-xs text-emerald-800 font-medium leading-relaxed">
                      {isAlbum
                        ? 'O prazo estimado de produção e entrega é de 20 dias úteis após a confirmação do pagamento.'
                        : 'Após pagar via PIX e anexar o comprovante, o sistema valida automaticamente e libera o download em alta resolução na hora.'}
                    </p>
                  </div>

                  <div className="flex gap-4">
                    <button 
                      type="button"
                      onClick={() => setCheckoutStep(0)}
                      className="flex-1 py-4 bg-gray-100 text-gray-600 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-gray-200 transition-all cursor-pointer"
                    >
                      Voltar
                    </button>
                    <button 
                      type="button"
                      disabled={!albumDetails.nome.trim() || (isAlbum && !albumDetails.endereco.trim()) || (!clientEmail && !localEmail.trim())}
                      onClick={() => setCheckoutStep(2)}
                      className="flex-[2] py-4 bg-[#111827] text-white rounded-2xl text-xs font-bold uppercase tracking-widest hover:bg-black transition-all shadow-lg active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
                    >
                      Próximo Passo <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
               </div>
            </div>
          ) : checkoutStep === 2 ? (
            <div className="max-w-xl mx-auto py-6 animate-in slide-in-from-right-4 duration-300">
               <div className="bg-gray-50 p-6 sm:p-8 rounded-[2.5rem] border border-gray-100 flex flex-col items-center text-center">
                  <div className="w-16 h-16 bg-emerald-50 rounded-2xl flex items-center justify-center mb-5 text-emerald-600">
                    <QrCode className="w-8 h-8" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 mb-2">Método de Pagamento</h3>
                  <p className="text-sm text-gray-500 mb-6 max-w-xs">
                    Selecione como deseja pagar o pedido de <span className="font-bold text-gray-900">R$ {totalPrice.toFixed(2).replace('.', ',')}</span>.
                  </p>

                  <div className="grid grid-cols-1 gap-3 w-full mb-7">
                     {/* PIX Option */}
                     {isPixActive ? (
                       <button 
                         type="button"
                         onClick={() => setSelectedMethod('pix')}
                         className={`flex items-center justify-between p-5 bg-white border-2 rounded-2xl transition-all group cursor-pointer ${selectedMethod === 'pix' ? 'border-emerald-500 shadow-sm' : 'border-gray-100 hover:border-gray-200'}`}
                       >
                          <div className="flex items-center gap-4">
                             <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl font-black text-xs uppercase">PIX</div>
                             <div className="text-left">
                                 <p className="text-sm font-bold text-gray-900">PIX QR Code + Comprovante</p>
                                 <p className="text-[10px] text-emerald-600 font-bold uppercase">Validação Automática · Liberação Imediata</p>
                             </div>
                          </div>
                          <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${selectedMethod === 'pix' ? 'border-emerald-500 bg-emerald-500' : 'border-gray-200 group-hover:border-gray-300'}`}>
                             {selectedMethod === 'pix' && <div className="w-2 h-2 bg-white rounded-full"></div>}
                          </div>
                       </button>
                     ) : (
                       <div className="flex items-center justify-between p-5 bg-gray-50 border border-gray-100 rounded-2xl opacity-40 cursor-not-allowed">
                          <div className="flex items-center gap-4 py-1">
                             <div className="p-3 bg-gray-100 text-gray-400 rounded-xl font-bold text-xs uppercase">PIX</div>
                             <div className="text-left">
                                 <p className="text-sm font-bold text-gray-400">Pix Indisponível</p>
                                 <p className="text-[10px] text-gray-400 font-bold uppercase">Fotógrafo não habilitou nesta loja</p>
                             </div>
                          </div>
                       </div>
                     )}
                     
                     {/* Credit Card Option */}
                     {isCardActive && (
                       <button 
                         type="button"
                         onClick={() => setSelectedMethod('card')}
                         className={`flex items-center justify-between p-5 bg-white border-2 rounded-2xl transition-all group cursor-pointer ${selectedMethod === 'card' ? 'border-[#D05634] shadow-sm' : 'border-gray-100 hover:border-gray-200'}`}
                       >
                          <div className="flex items-center gap-4">
                             <div className="p-3 bg-[#EBF5FF] text-[#0080FF] rounded-xl">
                                <CreditCard className="w-5 h-5" />
                             </div>
                             <div className="text-left">
                                 <p className="text-sm font-bold text-gray-900">Cartão de Crédito</p>
                                 <p className="text-[10px] text-blue-500 font-bold uppercase">Até 12x</p>
                             </div>
                          </div>
                          <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${selectedMethod === 'card' ? 'border-[#D05634] bg-[#D05634]' : 'border-gray-200 group-hover:border-gray-300'}`}>
                             {selectedMethod === 'card' && <div className="w-2 h-2 bg-white rounded-full"></div>}
                          </div>
                       </button>
                     )}
                  </div>

                  {(!isPixActive && !isCardActive) && (
                    <p className="text-xs text-red-500 font-bold mb-6">Nenhum método de pagamento está configurado no momento pelo fotógrafo.</p>
                  )}

                  <div className="flex gap-4 w-full">
                    <button 
                      type="button"
                      onClick={() => setCheckoutStep(1)}
                      className="flex-1 py-4 bg-white border border-gray-200 text-gray-500 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-gray-50 transition-all cursor-pointer"
                    >
                      Voltar
                    </button>
                    <button 
                      type="button"
                      onClick={handleAction}
                      disabled={!isPixActive && !isCardActive}
                      className="flex-[2] py-4 bg-[#D05634] text-white rounded-2xl text-xs font-bold uppercase tracking-widest hover:brightness-110 transition-all shadow-xl shadow-[#D05634]/20 flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <QrCode className="w-4 h-4" />
                      {totalPrice === 0 && !isAlbum ? 'Baixar Fotos Gratuitas' : selectedMethod === 'pix' ? 'Gerar QR Code PIX' : 'Finalizar Pedido'}
                    </button>
                  </div>
               </div>
            </div>
          ) : (
            <div className="flex flex-col md:flex-row gap-8 animate-in fade-in duration-300">
              {/* Images Grid */}
              <div className="flex-1 space-y-8">
                {isAlbum && albumDetails.nome && (
                  <div className="p-6 bg-gray-50 rounded-2xl border border-gray-100 flex items-center gap-4">
                    <div className="w-12 h-12 bg-white rounded-xl shadow-sm flex items-center justify-center">
                      <Truck className="w-6 h-6 text-[#D05634]" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-gray-900 flex items-center gap-2">
                         {albumDetails.nome}
                         <span className="text-[10px] bg-gray-200 px-2 py-0.5 rounded text-gray-500">{albumDetails.tamanho}</span>
                      </p>
                      <p className="text-xs text-gray-400 truncate">{albumDetails.endereco || 'Endereço não informado'}</p>
                    </div>
                    <button 
                      type="button"
                      onClick={() => setCheckoutStep(1)}
                      className="ml-auto text-[10px] font-black text-[#D05634] uppercase tracking-widest hover:underline cursor-pointer"
                    >
                      Alterar
                    </button>
                  </div>
                )}

                {newIndices.length > 0 && (
                  <section>
                    <h3 className="text-sm font-bold text-gray-900 mb-4 uppercase tracking-wider flex items-center gap-2">
                       {isAlbum ? 'Fotos no Álbum' : 'Novas Escolhas'} <span className="bg-[#D05634] text-white text-[10px] px-2 py-0.5 rounded-full">{newIndices.length}</span>
                    </h3>
                    <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 gap-2">
                      {newIndices.map((idx) => (
                        <div key={idx} className="protected-photo-surface aspect-square rounded-lg overflow-hidden border border-gray-100 relative group">
                          <VaultSafeThumb
                            url={galleryCollection.media[idx]}
                            collection={galleryCollection}
                            isPurchased={false}
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                             <span className="text-white text-[10px] font-bold">#{idx + 1}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {alreadyDownloadedIndices.length > 0 && (
                  <section>
                    <h3 className="text-sm font-bold text-emerald-600 mb-4 uppercase tracking-wider flex items-center gap-2">
                      Minhas Fotos <span className="bg-emerald-500 text-white text-[10px] px-2 py-0.5 rounded-full">{alreadyDownloadedIndices.length}</span>
                    </h3>
                    <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 gap-2">
                      {alreadyDownloadedIndices.map((idx) => (
                        <div key={idx} className="protected-photo-surface aspect-square rounded-lg overflow-hidden ring-2 ring-emerald-500 ring-offset-1 relative group">
                          <VaultSafeThumb
                            url={galleryCollection.media[idx]}
                            collection={galleryCollection}
                            isPurchased={true}
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-1">
                             <span className="text-white text-[10px] font-bold">#{idx + 1}</span>
                             <span className="text-[8px] bg-emerald-500 text-white px-1 rounded font-bold uppercase">Já Adquirida</span>
                          </div>
                          <div className="absolute top-1 right-1 bg-emerald-500 text-white p-0.5 rounded-full shadow-sm">
                            <Check className="w-2.5 h-2.5" />
                          </div>
                        </div>
                      ))}
                    </div>
                    <p className="text-[10px] text-emerald-600 mt-2 font-medium">Fotos já adquiridas podem ser baixadas novamente sem custo.</p>
                  </section>
                )}

                {images.length === 0 && (
                  <div className="flex flex-col items-center justify-center py-20 text-gray-400">
                    <Store className="w-12 h-12 mb-4 opacity-20" />
                    <p className="text-sm font-medium">Carrinho vazio.</p>
                  </div>
                )}
              </div>

              {/* Resume */}
              <div className="w-full md:w-80 bg-gray-50 rounded-2xl p-6 h-fit border border-gray-100 shrink-0">
                <h3 className="text-sm font-bold text-gray-900 mb-6 uppercase tracking-wider">{isAlbum ? 'Resumo do Álbum' : 'Resumo do Pedido'}</h3>
                
                <div className="space-y-4 mb-8">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500 font-medium">{isAlbum ? 'Fotos selecionadas' : 'Total de fotos'}</span>
                    <span className="font-bold text-gray-900">{totalCount}</span>
                  </div>

                  {isAlbum && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500 font-medium italic">Tamanho</span>
                      <span className="font-bold text-gray-900">{albumDetails.tamanho} cm</span>
                    </div>
                  )}

                  {alreadyDownloadedIndices.length > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-emerald-600 font-medium italic">Já adquiridas</span>
                      <span className="font-bold text-emerald-600">-{alreadyDownloadedIndices.length}</span>
                    </div>
                  )}
                  
                  {remainingFreeCount > 0 && newIndices.length > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-[#D05634] font-medium">Fotos gratuitas restantes</span>
                      <span className="font-bold text-[#D05634]">-{Math.min(newIndices.length, remainingFreeCount)}</span>
                    </div>
                  )}

                  {remainingFreeCount === 0 && freePhotos > 0 && newIndices.length > 0 && (
                    <div className="p-2 bg-amber-50 border border-amber-100 rounded-lg text-[10px] text-amber-700 font-medium leading-tight">
                      Limite de fotos gratuitas atingido. Adicionais custam R$ {photoPrice.toFixed(2).replace('.', ',')} cada.
                    </div>
                  )}

                  <div className="flex justify-between text-sm pt-4 border-t border-gray-200">
                    <span className="text-gray-500 font-medium">{isAlbum ? 'Total de fotos no álbum' : 'Fotos a pagar'}</span>
                    <span className="font-bold text-gray-900">{isAlbum ? totalCount : billableCount}</span>
                  </div>
                  
                  <div className="flex justify-between text-sm text-gray-500">
                    <span>{isAlbum ? 'Preço por foto impressa' : 'Preço por foto'}</span>
                    <span>R$ {photoPrice.toFixed(2).replace('.', ',')}</span>
                  </div>
                </div>

                <div className="pt-6 border-t-2 border-dashed border-gray-200 mb-8">
                   <div className="flex justify-between items-center">
                      <div>
                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Total a Pagar</p>
                        <p className="text-3xl font-black text-gray-900 tracking-tighter">
                          R$ {totalPrice.toFixed(2).replace('.', ',')}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] font-black text-emerald-500 uppercase tracking-widest flex items-center justify-end gap-1">
                          <Lock className="w-3 h-3" /> Seguro
                        </p>
                      </div>
                   </div>
                </div>

                <button 
                  type="button"
                  disabled={images.length === 0}
                  onClick={handleAction}
                  className="w-full bg-[#111827] text-white py-4 rounded-xl font-bold shadow-lg hover:brightness-110 active:scale-95 transition-all text-sm uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40"
                >
                  Finalizar Compra
                  <ArrowRight className="w-4 h-4" />
                </button>
                
                <p className="text-[10px] text-gray-400 mt-4 text-center leading-relaxed">
                  {isAlbum 
                    ? 'Ao finalizar, você confirma que as fotos e o endereço de entrega estão corretos.'
                    : 'Pagamento via PIX com liberação automática das imagens em alta resolução.'}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function PhotobookMockup({ images, onClose, onFinish, collection, onUpdateCollection, isClientMode = false }: { images: string[], onClose: () => void, onFinish: () => void, collection: any, onUpdateCollection?: (id: any, updates: any) => void, isClientMode?: boolean }) {
  return (
    <PhotobookStudio
      images={images}
      onClose={onClose}
      onFinish={onFinish}
      collection={collection}
      onUpdateCollection={onUpdateCollection}
      isClientMode={isClientMode}
    />
  );
}

function PublicFolderView({
  folder,
  collections,
  allCollections = [],
  parentFolder = null,
}: {
  folder: any;
  collections: any[];
  allCollections?: any[];
  parentFolder?: any | null;
}) {
  const [copiedLink, setCopiedLink] = useState(false);
  const folderContentRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const prevTitle = document.title;
    const nextTitle = String(folder?.title || '').trim();
    if (nextTitle) {
      document.title = nextTitle;
    }
    return () => {
      document.title = prevTitle;
    };
  }, [folder?.title]);

  const subFolders = useMemo(
    () => (collections || []).filter((c: any) => c?.type === 'folder'),
    [collections]
  );
  const galleries = useMemo(
    () => (collections || []).filter((c: any) => c?.type !== 'folder'),
    [collections]
  );

  const handleCopyFolderLink = async () => {
    const url = getFolderPublicUrl(folder);
    await copyTextSafe(url);
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 2200);
  };

  const folderLayout =
    folder?.coverLayout === 'banner' || !folder?.coverLayout ? 'centered' : String(folder.coverLayout);
  const folderDefaults = getDefaultCoverFontSizes(folderLayout);
  const folderBaseFont = folder?.coverFontFamily || 'Poppins';
  const folderTitleFont = resolveCoverFontStack(folder?.coverTitleFont || folderBaseFont);
  const folderDateFont = resolveCoverFontStack(folder?.coverDateFont || folderBaseFont);
  const folderTitleDesk =
    typeof folder?.coverTitleSizeDesktop === 'number'
      ? folder.coverTitleSizeDesktop
      : folderDefaults.titleDesktop;
  const folderTitleMob =
    typeof folder?.coverTitleSizeMobile === 'number'
      ? folder.coverTitleSizeMobile
      : folderDefaults.titleMobile;
  const folderDateDesk =
    typeof folder?.coverDateSizeDesktop === 'number'
      ? folder.coverDateSizeDesktop
      : folderDefaults.dateDesktop;
  const folderDateMob =
    typeof folder?.coverDateSizeMobile === 'number'
      ? folder.coverDateSizeMobile
      : folderDefaults.dateMobile;
  const folderTitleTracking = folder?.coverTitleLetterSpacing ?? '0em';
  const folderExtraTexts: any[] = Array.isArray(folder?.coverExtraTexts) ? folder.coverExtraTexts : [];
  const folderDisplayTitle = String(folder?.coverTitle || '').trim() || String(folder?.title || 'Pasta');
  const folderDisplayDate = String(folder?.coverDateText || '').trim() || String(folder?.date || '').trim();
  const folderEyebrow = String(folder?.coverEyebrow || '').trim();
  const folderPosX = typeof folder?.coverPositionX === 'number' ? folder.coverPositionX : 50;
  const folderPosY = typeof folder?.coverPositionY === 'number' ? folder.coverPositionY : 50;
  const folderZoom = Math.max(100, Math.min(200, Number(folder?.coverZoom ?? 100)));
  const folderGrainEnabled = Boolean(folder?.coverGrainEnabled);
  const folderGrainIntensity = Number(folder?.coverGrainIntensity ?? 32);
  const folderOverlay = Math.min(80, Math.max(0, Number(folder?.coverOverlayOpacity ?? 35)));
  const folderFullScreen = Boolean(folder?.coverFullScreen);
  const folderFullScreenMargin = folderFullScreen
    ? Math.max(0, Math.min(56, Number(folder?.coverFullScreenMargin ?? 0)))
    : 0;
  const folderFullScreenFrameBg = folder?.coverFullScreenFrameColor || '#FAFAFA';
  const folderEffect = (folder?.coverEffect as CoverHeroEffectId) || 'none';
  const folderEffectIntensity: 'suave' | 'medio' | 'intenso' =
    folder?.coverEffectIntensity === 'suave' || folder?.coverEffectIntensity === 'intenso'
      ? folder.coverEffectIntensity
      : 'medio';
  const isEditorialFolder = folderLayout === 'editorial';
  const isSplitFolder = folderLayout === 'dividida';
  const photoRight = folder?.coverPhotoSide === 'right';

  const renderFolderHero = () => {
    if (!folder?.image) return null;

    if (isEditorialFolder) {
      return (
        <div
          className={`w-full mb-10 sm:mb-14 shadow-xs border-b border-gray-100 ${
            folderFullScreen ? 'h-[100dvh] min-h-[100svh]' : 'min-h-[420px] sm:min-h-[500px] lg:h-[68vh] lg:max-h-[680px]'
          }`}
          style={
            folderFullScreenMargin > 0
              ? {
                  padding: `clamp(8px, 2.5vw, ${folderFullScreenMargin}px)`,
                  backgroundColor: folderFullScreenFrameBg,
                }
              : undefined
          }
        >
          <div className="w-full h-full grid grid-cols-1 md:grid-cols-2 overflow-hidden">
            <CoverHeroMedia
              imageUrl={folder.image}
              alt={folderDisplayTitle}
              posX={folderPosX}
              posY={folderPosY}
              zoom={folderZoom}
              effect={folderEffect}
              intensity={folderEffectIntensity}
              overlayOpacity={folder?.coverOverlayOpacity ?? 0}
              grainEnabled={folderGrainEnabled}
              grainIntensity={folderGrainIntensity}
              fullScreen={false}
              showScrollCue={false}
              className={`h-[320px] md:h-full ${photoRight ? 'md:order-2' : 'md:order-1'}`}
            />
            <div
              className={`flex flex-col justify-center items-start text-left px-8 py-12 sm:px-14 lg:px-20 ${
                photoRight ? 'md:order-1' : 'md:order-2'
              }`}
              style={{
                backgroundColor: folder?.coverBgColor || '#FFFFFF',
                color: folder?.coverTextColor || '#4A4A4A',
              }}
            >
              {folderEyebrow && (
                <p
                  style={{ fontFamily: folderDateFont }}
                  className="text-[11px] sm:text-xs font-normal uppercase tracking-[0.22em] opacity-70 mb-2"
                >
                  {folderEyebrow}
                </p>
              )}
              {folder?.showTitleOnCover !== false && (
                <h1
                  style={{
                    fontFamily: folderTitleFont,
                    letterSpacing: folderTitleTracking,
                    ['--fs-mob' as any]: `${folderTitleMob}px`,
                    ['--fs-desk' as any]: `${folderTitleDesk}px`,
                  }}
                  className="font-light leading-[1.08] break-words [text-wrap:balance] text-[length:var(--fs-mob)] md:text-[length:var(--fs-desk)]"
                >
                  {folderDisplayTitle}
                </h1>
              )}
              <div
                style={{
                  fontFamily: folderDateFont,
                  ['--fs-mob' as any]: `${folderDateMob}px`,
                  ['--fs-desk' as any]: `${folderDateDesk}px`,
                }}
                className="flex flex-wrap items-center gap-2.5 uppercase tracking-[0.18em] opacity-65 mt-4 text-[length:var(--fs-mob)] md:text-[length:var(--fs-desk)]"
              >
                {folder?.showDateOnCover !== false && folderDisplayDate && (
                  <>
                    <span>{folderDisplayDate}</span>
                    <span>·</span>
                  </>
                )}
                <span>
                  {collections.length} {collections.length === 1 ? 'item' : 'itens'}
                </span>
              </div>
              {folderExtraTexts.map((extra: any) =>
                extra?.text?.trim() ? (
                  <p
                    key={extra.id || extra.text}
                    style={{
                      fontFamily: resolveCoverFontStack(extra.fontFamily || folderBaseFont),
                      ['--fs-mob' as any]: `${Number(extra.sizeMobile || 13)}px`,
                      ['--fs-desk' as any]: `${Number(extra.sizeDesktop || 16)}px`,
                    }}
                    className={`mt-2.5 opacity-80 leading-snug break-words text-[length:var(--fs-mob)] md:text-[length:var(--fs-desk)] ${
                      extra.weight === 'bold'
                        ? 'font-bold'
                        : extra.weight === 'semibold'
                        ? 'font-semibold'
                        : extra.weight === 'light'
                        ? 'font-light'
                        : 'font-normal'
                    } ${extra.uppercase ? 'uppercase tracking-wider' : ''} ${extra.italic ? 'italic' : ''}`}
                  >
                    {extra.text}
                  </p>
                ) : null
              )}
              <button
                type="button"
                onClick={handleCopyFolderLink}
                className="mt-7 inline-flex items-center gap-2 px-4 py-2 rounded-full border border-current/25 hover:border-current/55 text-xs font-medium transition-colors cursor-pointer"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
                <span>{copiedLink ? 'Link copiado!' : 'Compartilhar pasta'}</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    if (isSplitFolder) {
      return (
        <div
          className={`w-full mb-10 sm:mb-14 shadow-xs ${
            folderFullScreen ? 'h-[100dvh] min-h-[100svh]' : 'min-h-[460px] sm:min-h-[540px] lg:h-[68vh] lg:max-h-[680px]'
          }`}
          style={
            folderFullScreenMargin > 0
              ? {
                  padding: `clamp(8px, 2.5vw, ${folderFullScreenMargin}px)`,
                  backgroundColor: folderFullScreenFrameBg,
                }
              : undefined
          }
        >
          <div className="w-full h-full grid grid-cols-1 md:grid-cols-2 overflow-hidden shadow-sm">
            <div
              className="flex flex-col justify-between px-6 py-8 sm:px-10 sm:py-10 lg:px-12 lg:py-12 min-h-[260px]"
              style={{
                backgroundColor: folder?.coverBgColor || '#DFCF95',
                color: folder?.coverTextColor || '#3B4728',
              }}
            >
              <div className="flex items-start justify-between gap-4">
                <span className="text-[11px] uppercase tracking-[0.18em] opacity-75">
                  {collections.length} {collections.length === 1 ? 'item' : 'itens'}
                </span>
                {folder?.showDateOnCover !== false && folderDisplayDate && (
                  <p
                    style={{
                      fontFamily: folderDateFont,
                      ['--fs-mob' as any]: `${folderDateMob}px`,
                      ['--fs-desk' as any]: `${folderDateDesk}px`,
                    }}
                    className="font-medium tracking-[0.14em] uppercase opacity-90 text-right text-[length:var(--fs-mob)] md:text-[length:var(--fs-desk)]"
                  >
                    {folderDisplayDate}
                  </p>
                )}
              </div>
              <div className="mt-10 space-y-3">
                {folderEyebrow && (
                  <p
                    style={{ fontFamily: folderDateFont }}
                    className="text-[11px] uppercase tracking-[0.22em] opacity-75"
                  >
                    {folderEyebrow}
                  </p>
                )}
                {folder?.showTitleOnCover !== false && (
                  <h1
                    style={{
                      fontFamily: folderTitleFont,
                      letterSpacing: folderTitleTracking,
                      ['--fs-mob' as any]: `${folderTitleMob}px`,
                      ['--fs-desk' as any]: `${folderTitleDesk}px`,
                    }}
                    className="font-normal uppercase leading-[0.98] break-words [text-wrap:balance] text-[length:var(--fs-mob)] md:text-[length:var(--fs-desk)]"
                  >
                    {folderDisplayTitle}
                  </h1>
                )}
                {folderExtraTexts.map((extra: any) =>
                  extra?.text?.trim() ? (
                    <p
                      key={extra.id || extra.text}
                      style={{
                        fontFamily: resolveCoverFontStack(extra.fontFamily || folderBaseFont),
                        ['--fs-mob' as any]: `${Number(extra.sizeMobile || 13)}px`,
                        ['--fs-desk' as any]: `${Number(extra.sizeDesktop || 16)}px`,
                      }}
                      className={`opacity-90 leading-snug break-words text-[length:var(--fs-mob)] md:text-[length:var(--fs-desk)] ${
                        extra.weight === 'bold' ? 'font-bold' : ''
                      } ${extra.uppercase ? 'uppercase tracking-wider' : ''} ${extra.italic ? 'italic' : ''}`}
                    >
                      {extra.text}
                    </p>
                  ) : null
                )}
                <button
                  type="button"
                  onClick={handleCopyFolderLink}
                  className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-full border border-current/30 hover:border-current/60 text-xs font-semibold transition-colors cursor-pointer"
                >
                  {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
                  <span>{copiedLink ? 'Link copiado!' : 'Compartilhar pasta'}</span>
                </button>
              </div>
            </div>
            <CoverHeroMedia
              imageUrl={folder.image}
              alt={folderDisplayTitle}
              posX={folderPosX}
              posY={folderPosY}
              zoom={folderZoom}
              effect={folderEffect}
              intensity={folderEffectIntensity}
              overlayOpacity={folder?.coverOverlayOpacity ?? 0}
              grainEnabled={folderGrainEnabled}
              grainIntensity={folderGrainIntensity}
              fullScreen={false}
              showScrollCue={false}
              className="h-full min-h-[280px]"
            />
          </div>
        </div>
      );
    }

    const heroEl = (
      <CoverHeroMedia
        imageUrl={folder.image}
        alt={folderDisplayTitle}
        posX={folderPosX}
        posY={folderPosY}
        zoom={folderZoom}
        effect={folderEffect}
        intensity={folderEffectIntensity}
        overlayOpacity={folderOverlay}
        grainEnabled={folderGrainEnabled}
        grainIntensity={folderGrainIntensity}
        bottomFadeMode={(folder?.coverBottomFadeMode as CoverBottomFadeMode) || 'none'}
        bottomFadeColor={folder?.coverBottomFadeColor}
        bottomFadeHeight={folder?.coverBottomFadeHeight ?? 48}
        pageBgColor="#FAFAFA"
        scrollCueDarkInk={Boolean(folder?.coverHeroTextColor && !isLightHexColor(folder?.coverHeroTextColor))}
        fullScreen={folderFullScreen}
        showScrollCue={folderFullScreen}
        scrollCueLabel="Ver Galerias"
        onScrollToGallery={() => {
          folderContentRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }}
        className={
          folderFullScreen
            ? folderFullScreenMargin > 0
              ? 'w-full h-full shadow-lg rounded-[2px]'
              : `h-[100dvh] min-h-[100svh] mb-12 ${folder?.coverBottomFadeMode && folder.coverBottomFadeMode !== 'none' ? '' : 'shadow-lg'}`
            : `w-full aspect-[4/5] min-h-[340px] sm:min-h-0 sm:aspect-[896/500] max-h-[68vh] mb-12 ${folder?.coverBottomFadeMode && folder.coverBottomFadeMode !== 'none' ? '' : 'shadow-md'}`
        }
      >
        <div
          className={`absolute inset-0 flex flex-col ${
            folderLayout === 'left-aligned'
              ? 'items-start justify-center px-6 sm:px-16 lg:px-32'
              : folderLayout === 'novela'
              ? folderFullScreen
                ? 'items-center justify-end pb-24 sm:pb-28 px-5'
                : 'items-center justify-end pb-10 sm:pb-20 px-5'
              : folderLayout === 'diario'
              ? folderFullScreen
                ? 'items-start justify-end px-6 pt-6 pb-24 sm:px-12 sm:pt-12 sm:pb-28'
                : 'items-start justify-end p-6 sm:p-12'
              : folderLayout === 'selo'
              ? 'items-end justify-start pt-12 p-6 sm:p-12'
              : 'items-center justify-center px-5 sm:px-8'
          }`}
        >
          <div
            style={folder?.coverHeroTextColor ? { color: folder.coverHeroTextColor } : undefined}
            className={`flex flex-col max-w-full ${
              folderLayout === 'left-aligned'
                ? 'items-start text-left'
                : folderLayout === 'novela'
                ? 'items-center text-center space-y-1.5 sm:space-y-2'
                : folderLayout === 'moldura'
                ? 'border-2 border-white/40 px-5 py-6 sm:p-8 md:p-12 backdrop-blur-sm items-center text-center'
                : folderLayout === 'faixa'
                ? 'w-full bg-black/35 py-6 px-4 sm:py-10 sm:px-6 backdrop-blur-md items-center text-center'
                : folderLayout === 'selo'
                ? 'bg-white/10 backdrop-blur-md p-4 sm:p-6 border border-white/20 items-end text-right'
                : folderLayout === 'diario'
                ? 'items-start text-left'
                : 'items-center text-center'
            }`}
          >
            {folderLayout === 'divisor' && <div className="w-10 sm:w-12 h-0.5 bg-current mb-4 sm:mb-6 opacity-60" />}
            {folderEyebrow && (
              <p
                style={{ fontFamily: folderDateFont }}
                className={`text-[11px] sm:text-xs font-medium uppercase tracking-[0.22em] mb-2 ${folder?.coverHeroTextColor ? 'opacity-80' : 'text-white/80'}`}
              >
                {folderEyebrow}
              </p>
            )}
            {folder?.showTitleOnCover !== false && (
              <h1
                style={{
                  fontFamily: folderTitleFont,
                  letterSpacing: folderTitleTracking,
                  ...(folder?.coverHeroTextColor ? { color: folder.coverHeroTextColor } : {}),
                  ['--fs-mob' as any]: `${folderTitleMob}px`,
                  ['--fs-desk' as any]: `${folderTitleDesk}px`,
                }}
                className={`font-bold leading-[1.12] break-words [text-wrap:balance] text-[length:var(--fs-mob)] md:text-[length:var(--fs-desk)] ${
                  folder?.coverHeroTextColor ? '' : 'text-white'
                } ${
                  folderLayout === 'left-aligned'
                    ? 'text-left max-w-2xl'
                    : folderLayout === 'novela'
                    ? 'uppercase text-center'
                    : folderLayout === 'diario'
                    ? 'font-light text-left'
                    : folderLayout === 'contorno'
                    ? 'text-transparent [-webkit-text-stroke:1px_currentColor] text-center'
                    : 'text-center max-w-4xl'
                }`}
              >
                {folderDisplayTitle}
              </h1>
            )}
            <div
              style={{
                fontFamily: folderDateFont,
                ['--fs-mob' as any]: `${folderDateMob}px`,
                ['--fs-desk' as any]: `${folderDateDesk}px`,
              }}
              className={`flex flex-wrap items-center gap-3 text-[length:var(--fs-mob)] md:text-[length:var(--fs-desk)] ${
                folder?.coverHeroTextColor ? 'opacity-85' : 'text-white/85'
              } ${
                folderLayout === 'novela'
                  ? 'tracking-[0.2em] uppercase mt-2.5 sm:mt-4 justify-center'
                  : folderLayout === 'vintage'
                  ? 'mt-2.5 sm:mt-4 border-t border-b border-white/30 py-1.5 sm:py-2 px-4 sm:px-6 italic justify-center'
                  : folderLayout === 'diario'
                  ? 'mt-1.5 sm:mt-2 opacity-75 font-mono justify-start'
                  : folderLayout === 'left-aligned'
                  ? 'mt-3 justify-start'
                  : folderLayout === 'selo'
                  ? 'mt-3 justify-end'
                  : 'mt-3 justify-center'
              }`}
            >
              {folder?.showDateOnCover !== false && folderDisplayDate && (
                <>
                  <span className="font-medium">{folderDisplayDate}</span>
                  <span>·</span>
                </>
              )}
              <span>
                {collections.length} {collections.length === 1 ? 'item' : 'itens'}
              </span>
            </div>
            {folderExtraTexts.map((extra: any) =>
              extra?.text?.trim() ? (
                <p
                  key={extra.id || extra.text}
                  style={{
                    fontFamily: resolveCoverFontStack(extra.fontFamily || folderBaseFont),
                    ['--fs-mob' as any]: `${Number(extra.sizeMobile || 13)}px`,
                    ['--fs-desk' as any]: `${Number(extra.sizeDesktop || 16)}px`,
                  }}
                  className={`text-white/95 leading-snug break-words mt-2 sm:mt-3 text-[length:var(--fs-mob)] md:text-[length:var(--fs-desk)] ${
                    extra.weight === 'bold'
                      ? 'font-bold'
                      : extra.weight === 'semibold'
                      ? 'font-semibold'
                      : extra.weight === 'light'
                      ? 'font-light'
                      : 'font-normal'
                  } ${extra.uppercase ? 'uppercase tracking-wider' : ''} ${extra.italic ? 'italic' : ''}`}
                >
                  {extra.text}
                </p>
              ) : null
            )}
            {folderLayout === 'divisor' && <div className="w-10 sm:w-12 h-0.5 bg-white mt-4 sm:mt-6 opacity-60" />}
            <button
              type="button"
              onClick={handleCopyFolderLink}
              className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/25 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Share2 className="w-3.5 h-3.5" />}
              <span>{copiedLink ? 'Link copiado!' : 'Compartilhar pasta'}</span>
            </button>
          </div>
        </div>
      </CoverHeroMedia>
    );

    if (folderFullScreen && folderFullScreenMargin > 0) {
      return (
        <div
          className="w-full h-[100dvh] min-h-[100svh] mb-12"
          style={{
            backgroundColor: folderFullScreenFrameBg,
            padding: `clamp(8px, 2.5vw, ${folderFullScreenMargin}px)`,
          }}
        >
          {heroEl}
        </div>
      );
    }

    return heroEl;
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] font-sans">
      {parentFolder && (
        <div className="w-full bg-white/90 backdrop-blur-md border-b border-gray-100 py-3.5 px-6 sm:px-8 sticky top-0 z-40 flex items-center justify-between shadow-xs">
          <a
            href={`?gallery=folder/${encodeURIComponent(getFolderPublicSlug(parentFolder))}`}
            className="inline-flex items-center gap-2 text-xs font-bold text-gray-500 hover:text-[#D05634] uppercase tracking-widest transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Voltar para: {parentFolder.title}
          </a>
        </div>
      )}

      {renderFolderHero()}

      <div ref={folderContentRef} className={`max-w-7xl mx-auto px-6 ${folder?.image ? 'py-0 pb-16' : 'py-16'}`}>
        {!folder?.image && (
          <div className="text-center mb-14">
            {folderEyebrow && (
              <p className="text-[11px] uppercase tracking-[0.22em] text-gray-400 mb-2">{folderEyebrow}</p>
            )}
            <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-3 tracking-tight">{folderDisplayTitle}</h1>
            <div className="flex flex-wrap items-center justify-center gap-3 text-gray-500 text-sm mb-5">
              {folderDisplayDate && <span className="font-medium">{folderDisplayDate}</span>}
              {folderDisplayDate && <span>·</span>}
              <span>
                {collections.length} {collections.length === 1 ? 'item' : 'itens'}
              </span>
            </div>
            <button
              type="button"
              onClick={handleCopyFolderLink}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white hover:bg-gray-50 border border-gray-200 text-gray-700 text-xs font-semibold shadow-xs transition-colors cursor-pointer"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
              <span>{copiedLink ? 'Link copiado!' : 'Compartilhar pasta'}</span>
            </button>
          </div>
        )}

        {collections.length === 0 ? (
          <div className="text-center py-20 text-gray-400">
            <p className="text-lg">Esta pasta ainda não possui galerias.</p>
          </div>
        ) : (
          <div className="space-y-12">
            {subFolders.length > 0 && (
              <div>
                {galleries.length > 0 && (
                  <h2 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-6">Pastas</h2>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8 justify-items-center">
                  {subFolders.map((sub: any) => {
                    const subHref = `?gallery=folder/${encodeURIComponent(getFolderPublicSlug(sub))}`;
                    const subChildren = (allCollections || []).filter(
                      (c: any) => c.parentId?.toString() === sub.id?.toString()
                    );
                    const subFiles: FolderFile[] = subChildren.map((child: any) => ({
                      id: child.id,
                      name: child.title || 'Sem título',
                      meta:
                        child.type === 'folder'
                          ? 'Pasta'
                          : `${Array.isArray(child.media) ? child.media.length : 0} fotos`,
                      image:
                        child.type === 'folder'
                          ? child.image || undefined
                          : getSafeImageCoverUrl(child) || undefined,
                      href:
                        child.type === 'folder'
                          ? `?gallery=folder/${encodeURIComponent(getFolderPublicSlug(child))}`
                          : `?gallery=${encodeURIComponent(child.slug || slugifyFolderName(child.title) || String(child.id))}`,
                      isFolder: child.type === 'folder',
                    }));

                    return (
                      <div key={sub.id} className="w-full max-w-[300px] flex flex-col items-center hover:z-30 focus-within:z-30 relative">
                        <GlassFolder
                          label={sub.title}
                          meta={
                            subChildren.length === 0
                              ? 'Abrir pasta'
                              : `${subChildren.length} ${subChildren.length === 1 ? 'item' : 'itens'}`
                          }
                          tone="light"
                          art={getFolderArtVariant(sub.id)}
                          image={sub.image || undefined}
                          files={subFiles}
                          action="none"
                          width={290}
                          fitContainer
                          onPrimaryAction={() => {
                            window.location.href = subHref;
                          }}
                          onDoubleClick={() => {
                            window.location.href = subHref;
                          }}
                        />
                        <a
                          href={subHref}
                          className="mt-3 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white border border-gray-200 text-xs font-semibold text-gray-800 hover:border-[#D05634] hover:text-[#D05634] shadow-xs transition-colors"
                        >
                          <Folder className="w-3.5 h-3.5" />
                          <span>Abrir pasta</span>
                        </a>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {galleries.length > 0 && (
              <div>
                {subFolders.length > 0 && (
                  <h2 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-6">Galerias</h2>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                  {galleries.map((col: any) => {
                    const galleryTarget = col.slug || slugifyFolderName(col.title) || String(col.id);
                    const photoCount = Array.isArray(col.media) ? col.media.length : 0;
                    return (
                      <a
                        key={col.id}
                        href={`?gallery=${encodeURIComponent(galleryTarget)}`}
                        className="group bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-lg transition-all border border-gray-100 block"
                      >
                        <div className="aspect-[4/3] bg-gray-100 overflow-hidden relative">
                          {(() => {
                            const safeCover = getSafeImageCoverUrl(col);
                            const grainOverlay = col?.coverGrainEnabled ? (
                              <div
                                className="absolute inset-0 pointer-events-none mix-blend-overlay z-10"
                                style={{
                                  backgroundImage: FILM_GRAIN_SVG_URI,
                                  opacity: Math.min(0.45, Math.max(0.04, ((Number(col?.coverGrainIntensity) || 32) / 100) * 0.42)),
                                }}
                              />
                            ) : null;
                            if (safeCover) {
                              return (
                                <>
                                  <img
                                    src={safeCover}
                                    alt={col.title}
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                    style={{ objectPosition: `${col?.coverPositionX ?? 50}% ${col?.coverPositionY ?? 50}%` }}
                                    referrerPolicy="no-referrer"
                                  />
                                  {grainOverlay}
                                </>
                              );
                            }
                            const firstVid = Array.isArray(col.media)
                              ? col.media.find((u: string) => isVideoUrl(u, col.mediaMetadata))
                              : null;
                            if (firstVid) {
                              return (
                                <>
                                  <video
                                    src={`${firstVid}#t=0.4`}
                                    preload="metadata"
                                    muted
                                    playsInline
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                  />
                                  {grainOverlay}
                                </>
                              );
                            }
                            return <div className="w-full h-full flex items-center justify-center text-gray-400 text-sm">Sem capa</div>;
                          })()}
                          {photoCount > 0 && (
                            <div className="absolute bottom-3 right-3 bg-black/55 backdrop-blur-sm px-2.5 py-1 rounded-full text-[11px] font-semibold text-white">
                              {photoCount} {photoCount === 1 ? 'foto' : 'fotos'}
                            </div>
                          )}
                        </div>
                        <div className="p-4">
                          <h3 className="font-bold text-gray-900 group-hover:text-[#D05634] transition-colors line-clamp-1">{col.title}</h3>
                          <div className="mt-2 flex items-end justify-between">
                            <div className="flex flex-col">
                              <span className="text-gray-400 font-medium text-[10px]">Publicado:</span>
                              <span className="text-gray-500 font-medium text-xs leading-none">{col.date || 'Sem data'}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold uppercase tracking-wider flex items-center gap-1 text-[10px] text-emerald-500">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                                Publicado
                              </span>
                              {col.storeEnabled && (
                                <span className="bg-[#22C55E] text-white px-2.5 py-1 rounded-full font-bold uppercase tracking-wide text-[9px]">Loja</span>
                              )}
                            </div>
                          </div>
                        </div>
                      </a>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

async function resizeImage(url: string, targetSize: number | null, clientEmail?: string): Promise<Blob> {
  const isVault = url.startsWith('/api/media-vault/');
  const fetchUrl = isVault
    ? `${url}${url.includes('?') ? '&' : '?'}download=1&clientEmail=${encodeURIComponent(clientEmail || '')}`
    : url;
  const response = await fetch(fetchUrl, isVault ? { headers: { 'X-Vault-Client': 'frame-vault-1' } } : undefined);
  const blob = await response.blob();
  
  if (!targetSize) return blob;

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const { width, height } = img;
      const longestSide = Math.max(width, height);

      if (longestSide <= targetSize) {
        resolve(blob);
        URL.revokeObjectURL(img.src);
        return;
      }

      const ratio = targetSize / longestSide;
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Could not get canvas context'));
        return;
      }
      
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      
      canvas.toBlob((result) => {
        if (result) resolve(result);
        else reject(new Error('Canvas toBlob failed'));
        URL.revokeObjectURL(img.src);
      }, 'image/jpeg', 0.95);
    };
    img.onerror = () => {
      reject(new Error('Image load failed'));
      URL.revokeObjectURL(img.src);
    };
    img.src = URL.createObjectURL(blob);
  });
}

async function fetchMediaBlobForDownload(url: string, fileName: string, metadata?: any[], clientEmail?: string): Promise<Blob> {
  const metaItem = Array.isArray(metadata) ? metadata.find((m: any) => m?.url === url) : null;
  const driveId = metaItem?.driveFileId || extractDriveFileIdFromUrl(url);
  const resp = await fetchMediaResponseFast({
    url,
    fileName,
    driveFileId: driveId,
    clientEmail,
    isVideo: isVideoUrl(url, metadata),
  });
  return await resp.blob();
}

async function downloadMediaToDevice({
  url,
  fileName,
  metadata,
  askDirectory = true,
  clientEmail,
  onDownloadStart,
}: {
  url: string;
  fileName: string;
  metadata?: any[];
  askDirectory?: boolean;
  clientEmail?: string;
  onDownloadStart?: () => void;
}): Promise<{ status: 'saved-directory' | 'saved-file' | 'downloaded' | 'cancelled' }> {
  let directoryHandle: any = null;
  let saveFileHandle: any = null;

  if (askDirectory && typeof window !== 'undefined') {
    if ('showDirectoryPicker' in window) {
      try {
        directoryHandle = await (window as any).showDirectoryPicker({ mode: 'readwrite' });
      } catch (err: any) {
        if (err?.name === 'AbortError') {
          return { status: 'cancelled' };
        }
        // In iframes or restricted contexts, fall back to Save File Picker or Blob download
      }
    }

    if (!directoryHandle && 'showSaveFilePicker' in window) {
      try {
        saveFileHandle = await (window as any).showSaveFilePicker({ suggestedName: fileName });
      } catch (err: any) {
        if (err?.name === 'AbortError') {
          return { status: 'cancelled' };
        }
      }
    }
  }

  onDownloadStart?.();
  const blob = await fetchMediaBlobForDownload(url, fileName, metadata, clientEmail);

  if (directoryHandle) {
    try {
      const fileHandle = await directoryHandle.getFileHandle(fileName, { create: true });
      const writable = await fileHandle.createWritable();
      await writable.write(blob);
      await writable.close();
      return { status: 'saved-directory' };
    } catch (writeErr) {
      console.warn('Falha ao gravar no diretório selecionado, iniciando download padrão:', writeErr);
    }
  }

  if (saveFileHandle) {
    try {
      const writable = await saveFileHandle.createWritable();
      await writable.write(blob);
      await writable.close();
      return { status: 'saved-file' };
    } catch (writeErr) {
      console.warn('Falha ao gravar arquivo escolhido, iniciando download padrão:', writeErr);
    }
  }

  const blobUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = fileName;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(blobUrl), 2500);
  return { status: 'downloaded' };
}

function PublicGalleryView({
  collection,
  parentFolder,
  onUpdateCollection,
  ownerProfile,
  isEditorPreview = false,
  previewFaceIndex,
}: {
  collection: any;
  parentFolder?: any;
  onUpdateCollection?: (id: any, updates: any) => void;
  ownerProfile?: any;
  isEditorPreview?: boolean;
  previewFaceIndex?: GalleryFaceIndex | null;
}) {
  const [photobookSelection, setPhotobookSelection] = useState<string[]>([]);
  const [showPhotobook, setShowPhotobook] = useState(false);
  const [showCart, setShowCart] = useState(false);
  const [cartIsAlbum, setCartIsAlbum] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(Boolean(isEditorPreview));
  const [isClientAuthenticated, setIsClientAuthenticated] = useState(Boolean(isEditorPreview));
  const [clientEmail, setClientEmail] = useState(isEditorPreview ? (ownerProfile?.email || 'preview@galeria.local') : '');
  const [clientPassword, setClientPassword] = useState('');
  const [rememberStoreAccess, setRememberStoreAccess] = useState(true);
  const [showStorePass, setShowStorePass] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [rememberGalleryAccess, setRememberGalleryAccess] = useState(true);
  const [showGalleryPass, setShowGalleryPass] = useState(false);
  const [errorInput, setErrorInput] = useState(false);
  const [clientError, setClientError] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [isDownloadingSingle, setIsDownloadingSingle] = useState(false);
  const [singleDownloadNotice, setSingleDownloadNotice] = useState<string | null>(null);
  const [isDownloadingAll, setIsDownloadingAll] = useState(false);
  const [isDownloadMinimized, setIsDownloadMinimized] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [downloadCompletedCount, setDownloadCompletedCount] = useState(0);
  const [downloadTotalCount, setDownloadTotalCount] = useState(0);
  const [downloadCurrentFile, setDownloadCurrentFile] = useState('');
  const [downloadPhase, setDownloadPhase] = useState<'downloading' | 'packaging' | 'done'>('downloading');
  const [downloadDoneNotice, setDownloadDoneNotice] = useState<string | null>(null);
  const downloadAbortRef = useRef<AbortController | null>(null);
  const [isBlackout, setIsBlackout] = useState(false);
  const modifierKeys = useRef({ shift: false, meta: false, ctrl: false });

  const [sessionId] = useState(() => 'SES-' + Math.random().toString(36).substring(2, 9).toUpperCase());
  const [sessionSecret] = useState(() => generateLocalSessionSecret());
  const [devtoolsBlockActive, setDevtoolsBlockActive] = useState(false);

  // Memoize a SINGLE signed token object for the active lightbox photo (avoids 1ms double-call mismatch & re-renders)
  const lightboxSignedToken = useMemo(
    () =>
      lightboxIndex !== null
        ? generateSignedToken(lightboxIndex, clientEmail || 'anon@anon.com', sessionSecret)
        : null,
    [lightboxIndex, clientEmail, sessionSecret]
  );

  const [showIdentityModal, setShowIdentityModal] = useState(false);
  const [localInputEmail, setLocalInputEmail] = useState('');
  const [localInputName, setLocalInputName] = useState('');
  const [identityError, setIdentityError] = useState('');

  const effectiveAntiPrint =
    !isEditorPreview &&
    (collection?.antiPrintEnabled !== undefined
      ? Boolean(collection.antiPrintEnabled)
      : Boolean(collection?.storeEnabled));

  useSecurityEnforcer({
    collectionId: collection?.id,
    antiPrintEnabled: effectiveAntiPrint,
    blockInspect: !isEditorPreview && Boolean(effectiveAntiPrint || collection?.storeEnabled),
    clientEmail: clientEmail || 'anon@anon.com',
    clientName: localStorage.getItem(`client_name_${collection?.id}`) || clientEmail?.split('@')[0] || 'Cliente',
    sessionId,
    onBlockStatusChange: (status) => setIsBlackout(status),
    onDevtoolsDetected: (detected) => setDevtoolsBlockActive(detected)
  });
  const [pendingSelectionUrl, setPendingSelectionUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!effectiveAntiPrint) {
      setIsBlackout(false);
      return;
    }

    let recoverTimer: number | null = null;
    const clearRecoverTimer = () => {
      if (recoverTimer !== null) {
        window.clearTimeout(recoverTimer);
        recoverTimer = null;
      }
    };

    const isDesktopDevice =
      window.matchMedia?.('(pointer: fine)').matches || navigator.maxTouchPoints === 0;

    const removeBlackout = () => {
      if (
        document.hidden ||
        (isDesktopDevice && !document.hasFocus()) ||
        (modifierKeys.current.meta && modifierKeys.current.shift) ||
        (modifierKeys.current.ctrl && modifierKeys.current.shift)
      ) {
        return; // Stay blacked out while hidden, unfocused on desktop, or screenshot modifiers held
      }
      setIsBlackout(false);
    };

    const triggerBlackout = () => {
      clearRecoverTimer();
      setIsBlackout(true);
    };

    const handleScreenshotKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Shift') modifierKeys.current.shift = true;
      if (e.key === 'Meta') modifierKeys.current.meta = true;
      if (e.key === 'Control') modifierKeys.current.ctrl = true;

      if (
        e.key === 'PrintScreen' ||
        e.code === 'PrintScreen' ||
        (e.metaKey && e.shiftKey) ||
        (e.ctrlKey && e.shiftKey) ||
        ((e.ctrlKey || e.metaKey) && (e.key === 'p' || e.code === 'KeyP'))
      ) {
        triggerBlackout();
        try { navigator.clipboard.writeText('Captura de tela protegida.'); } catch {}
        if (e.key === 'PrintScreen' || e.code === 'PrintScreen' || ((e.ctrlKey || e.metaKey) && (e.key === 'p' || e.code === 'KeyP'))) {
          recoverTimer = window.setTimeout(removeBlackout, 1500);
        }
      }
    };

    const handleScreenshotKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Shift') modifierKeys.current.shift = false;
      if (e.key === 'Meta') modifierKeys.current.meta = false;
      if (e.key === 'Control') modifierKeys.current.ctrl = false;
      if (!modifierKeys.current.meta && !modifierKeys.current.ctrl && !modifierKeys.current.shift) {
        clearRecoverTimer();
        recoverTimer = window.setTimeout(removeBlackout, 1200);
      }
    };

    const handleMouseMove = (e: MouseEvent) => {
      modifierKeys.current.shift = e.shiftKey;
      modifierKeys.current.meta = e.metaKey;
      modifierKeys.current.ctrl = e.ctrlKey;
      if (isDesktopDevice && document.hasFocus() && !document.hidden) {
        const inside =
          e.clientX > 2 &&
          e.clientY > 2 &&
          e.clientX < window.innerWidth - 2 &&
          e.clientY < window.innerHeight - 2;
        if (inside && recoverTimer === null) {
          recoverTimer = window.setTimeout(() => {
            recoverTimer = null;
            removeBlackout();
          }, 250);
        }
      }
    };

    const handleBlur = () => {
      triggerBlackout();
    };

    const handleFocus = () => {
      clearRecoverTimer();
      recoverTimer = window.setTimeout(removeBlackout, isDesktopDevice ? 900 : 120);
    };

    const handleTouchRecover = () => {
      if (!document.hidden) {
        clearRecoverTimer();
        setIsBlackout(false);
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        triggerBlackout();
      } else {
        clearRecoverTimer();
        recoverTimer = window.setTimeout(removeBlackout, isDesktopDevice ? 900 : 120);
      }
    };

    const handlePageShow = () => {
      if (!document.hidden) {
        clearRecoverTimer();
        setIsBlackout(false);
      }
    };

    const handleMouseEnter = () => {
      if (!isDesktopDevice) return;
      clearRecoverTimer();
      recoverTimer = window.setTimeout(removeBlackout, 250);
    };

    window.addEventListener('keydown', handleScreenshotKeyDown, { capture: true });
    window.addEventListener('keyup', handleScreenshotKeyUp, { capture: true });
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('blur', handleBlur);
    window.addEventListener('focus', handleFocus);
    window.addEventListener('pageshow', handlePageShow);
    window.addEventListener('touchstart', handleTouchRecover, { passive: true });
    document.addEventListener('visibilitychange', handleVisibilityChange);
    if (isDesktopDevice) {
      document.addEventListener('mouseenter', handleMouseEnter);
    }

    return () => {
      clearRecoverTimer();
      window.removeEventListener('keydown', handleScreenshotKeyDown, { capture: true });
      window.removeEventListener('keyup', handleScreenshotKeyUp, { capture: true });
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('pageshow', handlePageShow);
      window.removeEventListener('touchstart', handleTouchRecover);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (isDesktopDevice) {
        document.removeEventListener('mouseenter', handleMouseEnter);
      }
    };
  }, [effectiveAntiPrint]);

  const [quotaExceeded, setQuotaExceeded] = useState(() => {
    try {
      return sessionStorage.getItem('firestore_quota_exceeded') === 'true' || (window as any).isFirestoreQuotaExceeded === true;
    } catch (e) {
      return false;
    }
  });

  useEffect(() => {
    const handleQuota = () => setQuotaExceeded(true);
    window.addEventListener('firestore-quota-exceeded', handleQuota);
    return () => window.removeEventListener('firestore-quota-exceeded', handleQuota);
  }, []);

  // Facial recognition index & client filter state
  const galleryContentStartRef = useRef<HTMLDivElement | null>(null);
  const [faceIndex, setFaceIndex] = useState<GalleryFaceIndex | null>(null);
  const [faceDrawerOpen, setFaceDrawerOpen] = useState(false);
  const [selectedFaceIds, setSelectedFaceIds] = useState<string[]>(() => {
    if (isEditorPreview || typeof window === 'undefined') return [];
    try {
      const sp = new URLSearchParams(window.location.search);
      const raw = sp.get('faces') || sp.get('identities');
      if (raw) {
        return raw
          .replace(/^\[|\]$/g, '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
      }
    } catch {}
    return [];
  });
  const [faceSearchKeyword, setFaceSearchKeyword] = useState('');
  const [faceMatchMode, setFaceMatchMode] = useState<FaceMatchMode>('all');
  const [activePublicCategoryId, setActivePublicCategoryId] = useState<string | null>(null);
  const [quickSelectHint, setQuickSelectHint] = useState(false);
  const [isSlideshowOpen, setIsSlideshowOpen] = useState(false);
  const [slideshowInitialIndex, setSlideshowInitialIndex] = useState(0);

  // Allow editor preview iframe to trigger slideshow live preview
  useEffect(() => {
    const onMsg = (ev: MessageEvent) => {
      if (ev.data?.type === 'FRAMEPLUS_OPEN_SLIDESHOW') {
        setSlideshowInitialIndex(0);
        setIsSlideshowOpen(true);
      }
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, []);

  // Preload YouTube IFrame API & default track early so mobile taps start music immediately without losing the gesture token
  useEffect(() => {
    if (collection?.slideshowEnabled === false || !collection?.id) return;
    try {
      const playlist = resolveGallerySlideshowPlaylist(collection);
      const preferredId = collection?.slideshowDefaultTrackId;
      const defaultTrack =
        (preferredId && playlist.find((t) => t.id === preferredId)) ||
        playlist[0] ||
        null;
      preloadSlideshowAudioResources(defaultTrack);
    } catch {}
  }, [collection?.id, collection?.slideshowEnabled, collection?.slideshowDefaultTrackId, collection?.slideshowTracks]);

  // Sync selected faces into URL (?faces=...) in public gallery view
  useEffect(() => {
    if (isEditorPreview || typeof window === 'undefined') return;
    try {
      const url = new URL(window.location.href);
      if (selectedFaceIds.length > 0) {
        url.searchParams.set('faces', selectedFaceIds.join(','));
      } else {
        url.searchParams.delete('faces');
      }
      window.history.replaceState({}, '', url.toString());
    } catch {}
  }, [selectedFaceIds, isEditorPreview]);

  const prevFaceCollectionIdRef = useRef<string | number | undefined>(collection?.id);
  useEffect(() => {
    const cid = collection?.id;
    if (prevFaceCollectionIdRef.current !== cid) {
      prevFaceCollectionIdRef.current = cid;
      setSelectedFaceIds([]);
    }
    if (previewFaceIndex !== undefined) {
      setFaceIndex(previewFaceIndex);
      return;
    }
    if (!cid) return;
    let active = true;
    setFaceSearchKeyword('');
    setFaceMatchMode('all');
    setActivePublicCategoryId(null);

    fetch(`/api/collections/${encodeURIComponent(String(cid))}/face-index`)
      .then((res) => (res.ok ? res.json() : { faceIndex: null }))
      .then((data) => {
        if (!active) return;
        setFaceIndex(data?.faceIndex || null);
      })
      .catch(() => {
        if (active) setFaceIndex(null);
      });

    return () => {
      active = false;
    };
  }, [collection?.id, previewFaceIndex]);

  // Sync browser tab title & social preview meta tags with the gallery's title and 200px cover thumbnail
  useEffect(() => {
    if (isEditorPreview) return;
    const prevTitle = document.title;
    const galleryTitle = String(collection?.title || '').trim();
    if (galleryTitle) {
      document.title = galleryTitle;
    }

    const upsertMeta = (attr: 'property' | 'name', key: string, content: string) => {
      if (!content) return;
      let el = document.head.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    };

    if (galleryTitle) {
      upsertMeta('property', 'og:title', galleryTitle);
      upsertMeta('name', 'twitter:title', galleryTitle);
    }
    if (collection?.id) {
      const coverKey = encodeURIComponent(String(collection?.image || collection?.updatedAt || collection.id).slice(-24));
      const ogImg = `${window.location.origin}/api/og-image/${encodeURIComponent(String(collection.id))}?v=${coverKey}`;
      upsertMeta('property', 'og:image', ogImg);
      upsertMeta('property', 'og:image:secure_url', ogImg);
      upsertMeta('property', 'og:image:width', '200');
      upsertMeta('name', 'twitter:image', ogImg);
    }

    return () => {
      document.title = prevTitle;
    };
  }, [isEditorPreview, collection?.id, collection?.title, collection?.image, collection?.updatedAt]);

  // Track visible category section while scrolling down OR up when categoryDisplayMode === 'sections'
  useEffect(() => {
    const cats: GalleryCategory[] = Array.isArray(collection?.galleryCategories)
      ? collection.galleryCategories
      : [];
    const mode: GalleryCategoryDisplayMode =
      collection?.categoryDisplayMode === 'filter' ? 'filter' : 'sections';
    if (mode !== 'sections' || cats.length === 0) return;

    let rafId: number | null = null;
    const syncActiveCategory = () => {
      rafId = null;
      const elements = cats
        .map((c) => ({ id: c.id, el: document.getElementById(`gallery-cat-${c.id}`) }))
        .filter((entry): entry is { id: string; el: HTMLElement } => Boolean(entry.el));
      if (elements.length === 0) return;

      const anchorLine = 135;
      let currentId = elements[0].id;
      for (const entry of elements) {
        const top = entry.el.getBoundingClientRect().top;
        if (top <= anchorLine) {
          currentId = entry.id;
        } else {
          break;
        }
      }
      setActivePublicCategoryId(currentId);
    };

    const onScroll = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(syncActiveCategory);
      }
    };

    syncActiveCategory();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [collection?.id, collection?.galleryCategories, collection?.categoryDisplayMode, collection?.media?.length]);

  // Try to load cached identification & remembered store/gallery access on mount (checks both localStorage & sessionStorage)
  useEffect(() => {
    if (isEditorPreview) return;
    try {
      if (collection.storeEnabled) {
        const savedStoreRaw =
          localStorage.getItem(`store_access_${collection.id}`) ||
          sessionStorage.getItem(`store_access_${collection.id}`);
        if (savedStoreRaw) {
          const parsed = JSON.parse(savedStoreRaw);
          const expectedLogin = String(collection.storeLogin || '').trim();
          const expectedPass = String(collection.storePassword || '');
          const savedLogin = String(parsed?.login || '').trim();
          if (
            parsed &&
            savedLogin.toLowerCase() === expectedLogin.toLowerCase() &&
            String(parsed.pass || '') === expectedPass
          ) {
            setClientEmail(expectedLogin || savedLogin);
            setIsClientAuthenticated(true);
          }
        }
      } else {
        const cachedEmail =
          localStorage.getItem(`client_email_${collection.id}`) ||
          sessionStorage.getItem(`client_email_${collection.id}`);
        if (cachedEmail) {
          setClientEmail(cachedEmail);
          setIsClientAuthenticated(true);
        }
      }

      if (collection.passwordEnabled) {
        const savedGalleryRaw =
          localStorage.getItem(`gallery_pass_access_${collection.id}`) ||
          sessionStorage.getItem(`gallery_pass_access_${collection.id}`);
        if (savedGalleryRaw) {
          const parsedPass = JSON.parse(savedGalleryRaw);
          if (parsedPass && String(parsedPass.pass || '') === String(collection.password || '')) {
            setIsAuthenticated(true);
          }
        }
      }
    } catch (_) {}
  }, [isEditorPreview, collection.id, collection.storeEnabled, collection.storeLogin, collection.storePassword, collection.passwordEnabled, collection.password]);

  // Persist & restore scroll position per gallery so if a mobile OS reloads a backgrounded tab, the client resumes right where she was
  const restoredScrollRef = useRef<string | null>(null);
  const canViewGalleryBody =
    isEditorPreview ||
    ((!collection.storeEnabled || (isClientAuthenticated && (!collection.passwordEnabled || isAuthenticated))) &&
    (!effectiveAntiPrint || Boolean(clientEmail)));

  useEffect(() => {
    if (isEditorPreview || !collection?.id || !canViewGalleryBody) return;
    const scrollKey = `gallery_scroll_${collection.id}`;

    if (restoredScrollRef.current !== String(collection.id)) {
      restoredScrollRef.current = String(collection.id);
      try {
        const savedY = Number(sessionStorage.getItem(scrollKey) || 0);
        if (savedY > 120) {
          window.requestAnimationFrame(() => {
            window.setTimeout(() => {
              window.scrollTo({ top: savedY, behavior: 'auto' });
            }, 180);
          });
        }
      } catch {}
    }

    let saveTimer: number | null = null;
    const handleScrollSave = () => {
      if (saveTimer !== null) return;
      saveTimer = window.setTimeout(() => {
        saveTimer = null;
        try {
          sessionStorage.setItem(scrollKey, String(Math.round(window.scrollY || 0)));
        } catch {}
      }, 250);
    };

    window.addEventListener('scroll', handleScrollSave, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScrollSave);
      if (saveTimer !== null) window.clearTimeout(saveTimer);
    };
  }, [collection?.id, canViewGalleryBody]);

  const hydratedSelectionKeyRef = useRef<string | null>(null);
  const skipNextSelectionSyncRef = useRef<boolean>(false);

  // Sync selections with Server & localStorage for client (works for both store and regular select)
  useEffect(() => {
    if (!isClientAuthenticated || !clientEmail) return;
    const sanitizedKey = clientEmail.trim().replace(/\./g, '_');
    const sessionKey = `${collection.id}_${sanitizedKey}`;

    // Wait until initial saved selection has been hydrated before writing back
    if (hydratedSelectionKeyRef.current !== sessionKey) return;
    if (skipNextSelectionSyncRef.current) {
      skipNextSelectionSyncRef.current = false;
      return;
    }

    const mediaArr = Array.isArray(collection.media) ? collection.media : [];
    const selections = Array.from(
      new Set(photobookSelection.map((url) => mediaArr.indexOf(url)).filter((i) => i !== -1))
    );

    // Persist locally immediately so refreshes never lose selections
    try {
      localStorage.setItem(
        `client_selection_${collection.id}_${sanitizedKey}`,
        JSON.stringify(selections)
      );
    } catch {}

    const updateSelection = async () => {
      try {
        const cachedName = localStorage.getItem(`client_name_${collection.id}`) || '';
        const storedData = collection.clientSelections?.[sanitizedKey];
        const storedSelections = Array.isArray(storedData?.selection) ? storedData.selection : [];
        const isSame =
          storedSelections.length === selections.length &&
          storedSelections.every((val: number, idx: number) => val === selections[idx]);

        if (isSame) return;

        const newSelections = {
          ...(collection.clientSelections || {}),
          [sanitizedKey]: {
            ...(collection.clientSelections?.[sanitizedKey] || {}),
            selection: selections,
            updatedAt: new Date().toISOString(),
            email: clientEmail,
            ...(cachedName ? { name: cachedName } : {})
          }
        };

        if (onUpdateCollection) {
          onUpdateCollection(collection.id, { clientSelections: newSelections });
        }
      } catch (err: any) {
        console.error("Error updating local client selection:", err);
      }
    };

    const timer = setTimeout(updateSelection, 500);
    return () => clearTimeout(timer);
  }, [photobookSelection, isClientAuthenticated, clientEmail, collection.id, collection.media, collection.clientSelections, onUpdateCollection]);

  // Hydrate saved selections ONCE per authenticated client + collection (never overwrite active picks)
  useEffect(() => {
    if (!isClientAuthenticated || !clientEmail) {
      hydratedSelectionKeyRef.current = null;
      return;
    }
    const key = clientEmail.trim().replace(/\./g, '_');
    const sessionKey = `${collection.id}_${key}`;
    if (hydratedSelectionKeyRef.current === sessionKey) {
      return;
    }

    const mediaArr = Array.isArray(collection.media) ? collection.media : [];
    if (mediaArr.length === 0) return;

    hydratedSelectionKeyRef.current = sessionKey;
    const serverSelection = collection.clientSelections?.[key]?.selection;
    let localSelection: number[] | null = null;
    try {
      const rawLocal = localStorage.getItem(`client_selection_${collection.id}_${key}`);
      if (rawLocal) {
        const parsed = JSON.parse(rawLocal);
        if (Array.isArray(parsed)) localSelection = parsed;
      }
    } catch {}

    const initialIndices =
      Array.isArray(localSelection) && localSelection.length >= (Array.isArray(serverSelection) ? serverSelection.length : 0)
        ? localSelection
        : Array.isArray(serverSelection)
          ? serverSelection
          : [];

    if (initialIndices.length > 0) {
      const urls = Array.from(
        new Set(initialIndices.map((idx: number) => mediaArr[idx]).filter(Boolean))
      );
      if (urls.length > 0) {
        skipNextSelectionSyncRef.current = true;
        setPhotobookSelection((prev) =>
          prev.length > 0 ? Array.from(new Set([...urls, ...prev])) : urls
        );
      }
    }
  }, [isClientAuthenticated, clientEmail, collection.id, collection.clientSelections, collection.media]);

  const handleCancelBatchDownload = () => {
    try {
      downloadAbortRef.current?.abort();
    } catch {}
    downloadAbortRef.current = null;
    setIsDownloadingAll(false);
    setIsDownloadMinimized(false);
    setDownloadProgress(0);
    setDownloadCompletedCount(0);
    setDownloadCurrentFile('');
  };

  const startBatchDownload = async () => {
    if (!collection.media || collection.media.length === 0) return;
    if (isDownloadingAll) {
      setIsDownloadMinimized(false);
      return;
    }

    // Resolution logic from gallery settings
    const sizesPriority = ['original', 'large', 'medium', 'small'];
    const activeSizes = collection.downloadSizes || ['original'];
    const targetSizeKey = sizesPriority.find(s => activeSizes.includes(s)) || 'original';

    let targetPx: number | null = null;
    if (targetSizeKey === 'small') targetPx = 900;
    else if (targetSizeKey === 'medium') targetPx = 1920;
    else if (targetSizeKey === 'large') targetPx = 4000;

    let directoryHandle: any = null;
    const supportsFileSystemAccess = typeof window !== 'undefined' && 'showDirectoryPicker' in window;

    if (supportsFileSystemAccess) {
      try {
        directoryHandle = await (window as any).showDirectoryPicker({
          mode: 'readwrite',
        });
      } catch (err: any) {
        if (err?.name === 'AbortError') {
          return;
        }
        // In iframes or restricted contexts, seamlessly fall back to parallel fast-STORE ZIP download
        directoryHandle = null;
      }
    }

    const items: BatchDownloadItem[] = collection.media.map((url: string, i: number) => {
      const itemIsVideo = isVideoUrl(url, collection.mediaMetadata);
      const metaItem = Array.isArray(collection.mediaMetadata)
        ? collection.mediaMetadata.find((m: any) => m?.url === url)
        : null;
      const driveFileId = metaItem?.driveFileId || extractDriveFileIdFromUrl(url);
      const fileName = metaItem?.name || getFilenameFromUrl(url, itemIsVideo ? 'video' : 'foto', i);
      return {
        url,
        fileName,
        isVideo: itemIsVideo,
        driveFileId,
      };
    });

    const controller = new AbortController();
    downloadAbortRef.current = controller;

    setDownloadDoneNotice(null);
    setIsDownloadingAll(true);
    setIsDownloadMinimized(false);
    setDownloadProgress(0);
    setDownloadCompletedCount(0);
    setDownloadTotalCount(items.length);
    setDownloadCurrentFile(items[0]?.fileName || '');
    setDownloadPhase('downloading');

    try {
      const result = await runClientBatchDownload({
        items,
        galleryTitle: collection.title || 'galeria',
        targetPx,
        directoryHandle,
        clientEmail,
        signal: controller.signal,
        onProgress: (prog) => {
          setDownloadCompletedCount(prog.completed);
          setDownloadTotalCount(prog.total);
          setDownloadProgress(prog.percent);
          setDownloadCurrentFile(prog.currentFile);
          setDownloadPhase(prog.phase);
        },
      });

      if (!result.cancelled) {
        setDownloadProgress(100);
        setDownloadCompletedCount(items.length);
        setDownloadDoneNotice(
          result.failed > 0
            ? `Download concluído (${result.completed} de ${items.length} arquivos salvos).`
            : `Download concluído! ${result.completed} ${result.completed === 1 ? 'arquivo salvo' : 'arquivos salvos'}.`
        );
        window.setTimeout(() => {
          setDownloadDoneNotice(null);
        }, 4500);
      }
    } catch (err) {
      console.error('Erro no download em lote:', err);
    } finally {
      downloadAbortRef.current = null;
      window.setTimeout(() => {
        setIsDownloadingAll(false);
        setIsDownloadMinimized(false);
        setDownloadProgress(0);
        setDownloadCompletedCount(0);
        setDownloadCurrentFile('');
      }, 650);
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (lightboxIndex === null) return;
      if (e.key === 'ArrowRight') setLightboxIndex(prev => (prev! + 1) % (collection.media?.length || 1));
      if (e.key === 'ArrowLeft') setLightboxIndex(prev => (prev! - 1 + (collection.media?.length || 1)) % (collection.media?.length || 1));
      if (e.key === 'Escape') setLightboxIndex(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxIndex, collection.media?.length]);

  // Preconnect CDN + immediately preload 1600px Hero Cover and Category Banners on gallery open
  const heroCoverCandidates = useMemo(
    () => (collection?.image ? getClientPreviewCandidateUrls(collection.image, collection, 1600) : []),
    [collection?.image, collection?.mediaMetadata]
  );

  useEffect(() => {
    ensureImageCdnPreconnect();
    const cleanups: Array<() => void> = [];
    if (heroCoverCandidates[0]) {
      cleanups.push(preloadHeroCoverLink(heroCoverCandidates[0]));
    }
    const immediateUrls: string[] = [];
    if (heroCoverCandidates[0]) immediateUrls.push(heroCoverCandidates[0]);
    if (Array.isArray(collection?.galleryCategories)) {
      for (const cat of collection.galleryCategories) {
        if (cat?.bannerImage) {
          const bannerPreview = getPrimaryPreviewImageUrl(cat.bannerImage, collection, 1600);
          if (bannerPreview) immediateUrls.push(bannerPreview);
        }
      }
    }
    if (immediateUrls.length > 0) {
      cleanups.push(startClientPreviewPreload(immediateUrls, { highPriorityCount: immediateUrls.length }));
    }
    return () => {
      for (const fn of cleanups) fn();
    };
  }, [heroCoverCandidates, collection]);

  // Preload neighboring 1600px Lightbox previews whenever a photo is opened in Lightbox
  useEffect(() => {
    if (lightboxIndex === null || !Array.isArray(collection?.media) || collection.media.length === 0) return;
    const total = collection.media.length;
    const neighborOffsets = [1, 2, 3, -1];
    const neighborUrls: string[] = [];
    for (const offset of neighborOffsets) {
      const idx = (lightboxIndex + offset + total) % total;
      const rawUrl = collection.media[idx];
      if (!rawUrl) continue;
      const preview = getPrimaryPreviewImageUrl(rawUrl, collection, 1600);
      if (preview) neighborUrls.push(preview);
    }
    return startClientPreviewPreload(neighborUrls, { highPriorityCount: 2 });
  }, [lightboxIndex, collection]);
  useEffect(() => {
    // If mounted and empty, ask for sync just in case
    if (collection && (!collection.media || collection.media.length === 0)) {
      const timer = setTimeout(() => {
        bc.postMessage({ type: 'request_sync' });
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [collection?.media?.length]);

  const handleIdentifySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedEmail = localInputEmail.trim();
    if (!cleanedEmail) {
      setIdentityError('Por favor, informe seu e-mail.');
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanedEmail)) {
      setIdentityError('Por favor, insira um e-mail válido.');
      return;
    }

    try {
      localStorage.setItem(`client_email_${collection.id}`, cleanedEmail);
      if (localInputName.trim()) {
        localStorage.setItem(`client_name_${collection.id}`, localInputName.trim());
      }
    } catch (_) {}

    setClientEmail(cleanedEmail);
    setIsClientAuthenticated(true);
    setShowIdentityModal(false);

    // Apply the pending selection if there is one
    if (pendingSelectionUrl) {
      setPhotobookSelection(prev => 
        prev.includes(pendingSelectionUrl) ? prev : [...prev, pendingSelectionUrl]
      );
      setPendingSelectionUrl(null);
    }
  };

  const togglePhotobookSelection = (url: string) => {
    if (!clientEmail) {
      setPendingSelectionUrl(url);
      setLocalInputEmail('');
      setLocalInputName('');
      setIdentityError('');
      setShowIdentityModal(true);
      return;
    }
    setPhotobookSelection(prev => 
      prev.includes(url) ? prev.filter(u => u !== url) : [...prev, url]
    );
  };

  if (!collection) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 text-gray-500">
        Galeria não encontrada
      </div>
    );
  }

  const getThemeVars = (themeId?: string) => {
    const theme = themeId || collection?.theme || 'light';
    switch (theme) {
      case 'gold': return { bg: '#FCF8F2', text: '#242424', primary: '#C5A059', isDark: false };
      case 'rose': return { bg: '#FFF5F5', text: '#4A3131', primary: '#B06D6D', isDark: false };
      case 'terracotta': return { bg: '#FFF2EE', text: '#3E2723', primary: '#D05634', isDark: false };
      case 'sand': return { bg: '#F8F5F0', text: '#4A4A4A', primary: '#C2B280', isDark: false };
      case 'olive': return { bg: '#F2F4F0', text: '#2F3E2F', primary: '#708238', isDark: false };
      case 'agave': return { bg: '#F0F4F4', text: '#2C3E50', primary: '#82A3A1', isDark: false };
      case 'sea': return { bg: '#F0F4F8', text: '#1E3A5F', primary: '#4682B4', isDark: false };
      case 'dark': return { bg: '#121212', text: '#FFFFFF', primary: '#FFFFFF', isDark: true };
      case 'light':
      default: return { bg: '#FFFFFF', text: '#111827', primary: '#111827', isDark: false };
    }
  };

  const themeVars = getThemeVars();

  // Local sync for already purchased items
  const clientKey = clientEmail.replace(/\./g, '_');
  const clientData = collection.clientSelections?.[clientKey] || {};
  const localSyncKey = `acquired_${collection.id}_${clientKey}`;
  const localDownloadedIndices = JSON.parse(localStorage.getItem(localSyncKey) || '[]');
  const firestoreDownloadedIndices = clientData.downloadedIndices || [];
  const downloadedIndices = Array.from(new Set([...firestoreDownloadedIndices, ...localDownloadedIndices]));
  const purchasedPhotosUrls = downloadedIndices.map(idx => collection.media[idx]).filter(Boolean);

  const [activeGalleryTab, setActiveGalleryTab] = useState<'all' | 'purchased' | 'album'>('all');
  const [copied, setCopied] = useState(false);

  const handleShareClick = () => {
    try {
      const url = window.location.href;
      navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch (err) {
      console.error(err);
    }
  };

  const handleFotolivroClick = () => {
    if (activeGalleryTab === 'album') {
      setActiveGalleryTab('all');
    } else {
      if (!clientEmail) {
        setLocalInputEmail('');
        setLocalInputName('');
        setIdentityError('');
        setPendingSelectionUrl(null);
        setShowIdentityModal(true);
        return;
      }
      setActiveGalleryTab('album');
    }
  };

  const handleDownloadAllClick = () => {
    if (collection.downloadPinEnabled) {
      const pin = prompt('Digite o PIN de download:');
      if (pin !== collection.downloadPin) {
        alert('PIN incorreto!');
        return;
      }
    }
    startBatchDownload();
  };

  // Quota Warning
  const QuotaWarning = quotaExceeded ? (
    <div className="bg-red-600 py-3 px-4 flex items-center justify-center gap-3 text-white text-xs font-black uppercase tracking-widest animate-pulse sticky top-0 z-[9999] shadow-lg">
      <AlertTriangle className="w-5 h-5" />
      <span>⚠️ Atenção: Cota do Firebase esgotada. Suas alterações serão salvas apenas localmente neste navegador até a renovação da cota (diária).</span>
    </div>
  ) : null;

  // Payment configuration gate when Store is enabled (bypassed inside editor live preview)
  if (!isEditorPreview && collection.storeEnabled && !isGalleryPaymentConfigured(collection, ownerProfile)) {
    return (
      <div className="min-h-screen flex flex-col bg-gray-50" style={{ backgroundColor: themeVars.bg, color: themeVars.text }}>
        {QuotaWarning}
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white p-8 rounded-[2rem] shadow-2xl border border-red-100 text-center animate-in zoom-in-95 duration-300 space-y-5">
            <div className="w-20 h-20 rounded-3xl bg-red-50 flex items-center justify-center mx-auto text-red-600">
              <AlertTriangle className="w-10 h-10" />
            </div>
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-gray-900">Configuração de Pagamento Pendente</h2>
              <p className="text-gray-600 mt-3 text-sm leading-relaxed">
                Esta galeria está com a loja ativada, mas a parte de pagamento ainda não foi configurada pelo fotógrafo.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs leading-relaxed text-left">
              <strong>Aviso ao administrador da galeria:</strong> acesse o painel da galeria → aba <strong>Escolha de Fotos</strong> → <strong>Pagamentos</strong>, informe sua Chave PIX (ou gateway de cartão) e clique em salvar para liberar a visualização da galeria.
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Authentication Gates (bypassed inside editor live preview)
  if (!isEditorPreview && collection.storeEnabled) {
    // 1. Mandatory Store Identification/Login
    if (!isClientAuthenticated) {
      return (
        <div className="min-h-screen flex flex-col bg-gray-50" style={{ backgroundColor: themeVars.bg, color: themeVars.text }}>
          {QuotaWarning}
          <div className="flex-1 flex items-center justify-center p-6">
            <div className="max-w-md w-full bg-white p-8 rounded-[2rem] shadow-2xl border border-gray-100 text-center animate-in zoom-in-95 duration-300">
            <div className="w-20 h-20 rounded-3xl bg-[#FFF0EB] flex items-center justify-center mx-auto mb-6 text-[#D05634]">
              <Store className="w-10 h-10" />
            </div>
            <h2 className="text-3xl font-bold mb-2 tracking-tight">Escolha de Fotos</h2>
            <p className="text-gray-500 mb-8 max-w-[280px] mx-auto text-sm leading-relaxed">
              Identifique-se para acessar a galeria e salvar suas escolhas de compra.
            </p>
            
            {(() => {
              const handleStoreLoginSubmit = () => {
                const expectedLogin = String(collection.storeLogin || '').trim();
                const expectedPass = String(collection.storePassword || '');
                const typedLogin = clientEmail.trim();
                if (typedLogin.toLowerCase() === expectedLogin.toLowerCase() && clientPassword === expectedPass) {
                  const payload = JSON.stringify({ login: expectedLogin || typedLogin, pass: clientPassword, ts: Date.now() });
                  try {
                    // Always keep in sessionStorage so a same-tab mobile refresh never kicks the client out
                    sessionStorage.setItem(`store_access_${collection.id}`, payload);
                    sessionStorage.setItem(`client_email_${collection.id}`, expectedLogin || typedLogin);
                    if (rememberStoreAccess) {
                      localStorage.setItem(`store_access_${collection.id}`, payload);
                      localStorage.setItem(`client_email_${collection.id}`, expectedLogin || typedLogin);
                    } else {
                      localStorage.removeItem(`store_access_${collection.id}`);
                    }
                  } catch {}
                  setClientEmail(expectedLogin || typedLogin);
                  setIsClientAuthenticated(true);
                  setClientError(false);
                } else {
                  setClientError(true);
                }
              };

              return (
                <div className="space-y-4">
                  <div className="text-left">
                    <label className="block text-[10px] font-black uppercase tracking-widest text-[#D05634] mb-1.5 ml-1">Login / Identificação</label>
                    <input
                      type="text"
                      name="vip_gallery_client_id"
                      autoComplete="off"
                      autoCorrect="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      data-lpignore="true"
                      data-1p-ignore="true"
                      data-form-type="other"
                      placeholder="Seu login de acesso"
                      value={clientEmail}
                      onChange={e => setClientEmail(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleStoreLoginSubmit();
                        }
                      }}
                      className={`w-full px-5 py-4 rounded-xl border focus:outline-none transition-all ${clientError ? 'border-red-500 bg-red-50' : 'border-gray-200 focus:ring-2 focus:ring-[#D05634]/20 focus:border-[#D05634]'}`}
                    />
                  </div>
                  <div className="text-left">
                    <label className="block text-[10px] font-black uppercase tracking-widest text-[#D05634] mb-1.5 ml-1">Código / Senha de Acesso</label>
                    <div className="relative">
                      <input
                        type="text"
                        name="vip_gallery_access_pin"
                        autoComplete="off"
                        autoCorrect="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        data-lpignore="true"
                        data-1p-ignore="true"
                        data-bwignore="true"
                        data-form-type="other"
                        placeholder="Seu código secreto"
                        value={clientPassword}
                        onChange={e => setClientPassword(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleStoreLoginSubmit();
                          }
                        }}
                        className={`w-full pl-5 pr-12 py-4 rounded-xl border focus:outline-none transition-all ${!showStorePass ? 'masked-access-input' : ''} ${clientError ? 'border-red-500 bg-red-50' : 'border-gray-200 focus:ring-2 focus:ring-[#D05634]/20 focus:border-[#D05634]'}`}
                      />
                      <button
                        type="button"
                        tabIndex={-1}
                        onClick={() => setShowStorePass(v => !v)}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1 cursor-pointer"
                        title={showStorePass ? 'Ocultar' : 'Mostrar'}
                      >
                        {showStorePass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    {clientError && <p className="text-red-500 text-[10px] font-bold mt-2 ml-1">Login ou senha inválidos. Verifique com o fotógrafo.</p>}
                  </div>

                  <label className="flex items-center gap-2.5 text-left cursor-pointer select-none py-1 px-1">
                    <input
                      type="checkbox"
                      checked={rememberStoreAccess}
                      onChange={e => setRememberStoreAccess(e.target.checked)}
                      className="w-4 h-4 rounded border-gray-300 accent-[#D05634] cursor-pointer"
                    />
                    <span className="text-xs font-medium text-gray-600">
                      Lembrar do meu acesso neste dispositivo
                    </span>
                  </label>

                  <button
                    type="button"
                    onClick={handleStoreLoginSubmit}
                    className="w-full py-4 rounded-xl font-bold text-white transition-all hover:scale-[1.02] active:scale-95 shadow-lg shadow-[#D05634]/20 cursor-pointer"
                    style={{ backgroundColor: themeVars.primary }}
                  >
                    Entrar na Loja
                  </button>
                </div>
              );
            })()}
            
            <p className="mt-8 text-[10px] text-gray-400 font-medium">Acesso exclusivo para visualização e escolha das suas fotos.</p>
          </div>
        </div>
      </div>
      );
    }

    // 2. Secondary Password Lock (Optional for Store)
    if (collection.passwordEnabled && !isAuthenticated) {
      const handleGalleryPassSubmit = () => {
        if (passwordInput === collection.password) {
          const payload = JSON.stringify({ pass: passwordInput, ts: Date.now() });
          try {
            sessionStorage.setItem(`gallery_pass_access_${collection.id}`, payload);
            if (rememberGalleryAccess) {
              localStorage.setItem(`gallery_pass_access_${collection.id}`, payload);
            } else {
              localStorage.removeItem(`gallery_pass_access_${collection.id}`);
            }
          } catch {}
          setIsAuthenticated(true);
          setErrorInput(false);
        } else {
          setErrorInput(true);
        }
      };

      return (
        <div className="min-h-screen flex items-center justify-center p-6" style={{ backgroundColor: themeVars.bg, color: themeVars.text }}>
          <div className="max-w-md w-full bg-white/50 backdrop-blur-md p-8 rounded-2xl shadow-xl border border-gray-200/50 text-center">
            <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6" style={{ backgroundColor: `${themeVars.primary}20`, color: themeVars.primary }}>
              <Lock className="w-8 h-8" />
            </div>
            <h2 className="text-2xl font-bold mb-2">{collection.title}</h2>
            <p className="opacity-70 mb-8 max-w-[280px] mx-auto text-sm">Esta galeria é protegida por senha. Insira a senha para visualizar.</p>
            
            <div>
              <div className="relative mb-3">
                <input 
                  type="text"
                  name="gallery_unlock_pin"
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  data-lpignore="true"
                  data-1p-ignore="true"
                  data-bwignore="true"
                  data-form-type="other"
                  placeholder="Senha de acesso"
                  value={passwordInput}
                  onChange={e => setPasswordInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleGalleryPassSubmit();
                    }
                  }}
                  className={`w-full pl-4 pr-11 py-3 rounded-lg border focus:outline-none ${!showGalleryPass ? 'masked-access-input' : ''} ${errorInput ? 'border-red-500 bg-red-50' : 'border-gray-300'}`}
                />
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => setShowGalleryPass(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1 cursor-pointer"
                  title={showGalleryPass ? 'Ocultar' : 'Mostrar'}
                >
                  {showGalleryPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errorInput && <p className="text-red-500 text-xs mb-3">Senha incorreta</p>}
              <label className="flex items-center gap-2 text-left cursor-pointer select-none mb-4">
                <input
                  type="checkbox"
                  checked={rememberGalleryAccess}
                  onChange={e => setRememberGalleryAccess(e.target.checked)}
                  className="w-4 h-4 rounded border-gray-300 accent-[#D05634] cursor-pointer"
                />
                <span className="text-xs opacity-80">Lembrar do meu acesso neste dispositivo</span>
              </label>
              <button 
                type="button"
                onClick={handleGalleryPassSubmit}
                className="w-full py-3 rounded-lg font-bold text-white transition-opacity hover:opacity-90 shadow-md cursor-pointer"
                style={{ backgroundColor: themeVars.primary }}
              >
                Acessar Galeria
              </button>
            </div>
          </div>
        </div>
      );
    }
  }

  if (!isEditorPreview && effectiveAntiPrint && !clientEmail) {
    return (
      <div className="min-h-screen flex flex-col bg-gray-50 dark:bg-neutral-950" style={{ backgroundColor: themeVars.bg, color: themeVars.text }}>
        {QuotaWarning}
        <div className="flex-1 flex items-center justify-center p-6 bg-cover bg-center bg-no-repeat" style={{ backgroundImage: collection.image ? `linear-gradient(to bottom, rgba(18,18,18,0.85), rgba(18,18,18,0.92)), url(${collection.image})` : 'none' }}>
          <div className="max-w-md w-full bg-white dark:bg-neutral-900 p-8 rounded-[2rem] shadow-2xl border border-gray-100 dark:border-neutral-800 text-center animate-in zoom-in-95 duration-300">
            <div className="w-16 h-16 rounded-3xl bg-amber-500/10 text-amber-500 flex items-center justify-center mx-auto mb-6">
              <Shield className="w-8 h-8 text-amber-500" />
            </div>
            <h2 className="text-2xl font-black mb-2 tracking-tight text-gray-900 dark:text-white">Galeria Privada Protegida</h2>
            <p className="text-gray-500 dark:text-gray-400 mb-8 max-w-[320px] mx-auto text-xs leading-relaxed text-center">
              Para ver as fotografias, por favor preencha sua identificação rápida. Isso gera marcas d&apos;água personalizadas e assegura os direitos de imagem.
            </p>
            
            <form onSubmit={handleIdentifySubmit} className="space-y-4 text-left">
              <div>
                <label className="block text-[10px] font-black uppercase tracking-widest text-[#D05634] mb-1.5 ml-1">Seu Nome Completo</label>
                <input 
                  type="text" 
                  required
                  placeholder="Nome completo para registro"
                  value={localInputName}
                  onChange={e => setLocalInputName(e.target.value)}
                  className="w-full px-5 py-4 border border-gray-200 dark:border-neutral-800 focus:border-[#D05634] focus:bg-white dark:bg-neutral-800 dark:text-white rounded-xl focus:outline-none transition-all text-sm font-medium"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase tracking-widest text-[#D05634] mb-1.5 ml-1">Seu E-mail</label>
                <input 
                  type="email" 
                  required
                  placeholder="exemplo@seuemail.com"
                  value={localInputEmail}
                  onChange={e => setLocalInputEmail(e.target.value)}
                  className="w-full px-5 py-4 border border-gray-200 dark:border-neutral-800 focus:border-[#D05634] focus:bg-white dark:bg-neutral-800 dark:text-white rounded-xl focus:outline-none transition-all text-sm font-medium"
                />
              </div>

              {identityError && (
                <p className="text-red-500 text-xs font-semibold ml-1">{identityError}</p>
              )}

              <button 
                type="submit"
                className="w-full py-4 rounded-xl font-bold text-white transition-all hover:scale-[1.02] active:scale-95 shadow-lg shadow-[#D05634]/20 mt-2"
                style={{ backgroundColor: themeVars.primary }}
              >
                Prosseguir com Segurança
              </button>
            </form>
            
            <p className="mt-8 text-[10px] text-zinc-400 dark:text-zinc-500 font-medium leading-relaxed">
              Protegido por rastreabilidade de sessão. Capturas e downloads são restritos ao titular.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const hasCoverMedia = Boolean(
    collection.image || (collection.coverMediaType === 'video' && collection.coverVideoUrl)
  );
  const editorialHeaderEnabled = collection?.editorialHeader !== false;

  const baseGalleryMedia: string[] =
    activeGalleryTab === 'album'
      ? photobookSelection
      : activeGalleryTab === 'all'
        ? collection.media || []
        : purchasedPhotosUrls;

  const hasVisibleFaces = Boolean(
    faceIndex &&
      faceIndex.enabled !== false &&
      (faceIndex.clusters || []).some((c) => !c.hidden && c.avatarDataUrl)
  );

  const isFaceSearchActive =
    selectedFaceIds.length > 0 || faceSearchKeyword.trim().length > 0;

  const publicCategories: GalleryCategory[] = Array.isArray(collection?.galleryCategories)
    ? collection.galleryCategories
    : [];
  const publicCategoryMode: GalleryCategoryDisplayMode =
    collection?.categoryDisplayMode === 'filter' ? 'filter' : 'sections';

  const populatedCategories = publicCategories
    .map((cat) => ({
      cat,
      media: getMediaForCategory(baseGalleryMedia, cat)
    }))
    .filter((entry) => entry.media.length > 0);

  const uncategorizedPublicMedia =
    populatedCategories.length > 0
      ? getUncategorizedMedia(baseGalleryMedia, publicCategories)
      : [];

  const hasPublicCategories = populatedCategories.length > 0;
  const effectiveSectionActiveId =
    publicCategoryMode === 'sections'
      ? activePublicCategoryId && populatedCategories.some((p) => p.cat.id === activePublicCategoryId)
        ? activePublicCategoryId
        : populatedCategories[0]?.cat.id || null
      : activePublicCategoryId && populatedCategories.some((p) => p.cat.id === activePublicCategoryId)
        ? activePublicCategoryId
        : null;

  const handleSelectPublicCategory = (categoryId: string | null) => {
    setActivePublicCategoryId(categoryId);
    if (publicCategoryMode === 'sections' && categoryId) {
      const targetEl = document.getElementById(`gallery-cat-${categoryId}`);
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  };

  const handleClientLogout = () => {
    try {
      localStorage.removeItem(`client_email_${collection.id}`);
      localStorage.removeItem(`client_name_${collection.id}`);
      localStorage.removeItem(`store_access_${collection.id}`);
      sessionStorage.removeItem(`client_email_${collection.id}`);
      sessionStorage.removeItem(`store_access_${collection.id}`);
      sessionStorage.removeItem(`gallery_scroll_${collection.id}`);
      sessionStorage.removeItem(`gallery_visible_${collection.id}`);
    } catch (_) {}
    setClientEmail('');
    setIsClientAuthenticated(false);
    setPhotobookSelection([]);
    setActiveGalleryTab('all');
  };

  return (
    <div
      className={`min-h-screen pb-24 relative ${isBlackout ? 'anti-print-photos-blackout' : ''}`}
      style={{ backgroundColor: themeVars.bg, color: themeVars.text }}
    >
      {devtoolsBlockActive && (
        <div className="fixed inset-0 bg-black z-[999999] flex flex-col items-center justify-center text-white p-6">
          <div className="bg-neutral-900 border border-neutral-800 p-8 rounded-3xl max-w-md w-full text-center shadow-2xl flex flex-col items-center">
            <div className="w-16 h-16 rounded-2xl bg-amber-500/10 text-amber-500 flex items-center justify-center mb-6 animate-pulse">
              <ShieldAlert className="w-8 h-8" />
            </div>
            <h2 className="text-xl font-black uppercase tracking-wider text-amber-500 mb-3">
              Inspeção Detectada
            </h2>
            <p className="text-neutral-300 text-xs mb-6 leading-relaxed">
              Por motivos de direitos autorais e segurança industrial, esta galeria desfecha proteção total contra o uso de ferramentas de desenvolvedor.
            </p>
            <div className="w-full flex flex-col gap-1 text-[10px] text-zinc-500 bg-neutral-950 px-4 py-3 rounded-xl border border-white/5 font-mono text-left">
              <div>SESSÃO: {sessionId}</div>
              <div>CLIENTE: {localStorage.getItem(`client_name_${collection?.id}`) || clientEmail || 'Identificação Pendente'}</div>
              <div>EMAIL: {clientEmail || 'anon@anon.com'}</div>
              <div>DATA: {new Date().toLocaleString()}</div>
            </div>
            <p className="text-zinc-500 text-[10px] mt-6 animate-pulse font-semibold">Feche as Ferramentas de Desenvolvedor (F12) de seu navegador para continuar.</p>
          </div>
        </div>
      )}
      {QuotaWarning}
      {isDownloadingAll && isDownloadMinimized && (
        <div className="fixed top-0 left-0 right-0 z-[155] h-[45px] bg-[#18181b]/95 backdrop-blur-md text-white border-b border-white/10 shadow-md flex flex-col justify-between">
          <div className="max-w-7xl w-full mx-auto px-3 sm:px-6 flex-1 flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5 min-w-0">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#FF8A65] shrink-0" />
              <span className="font-semibold truncate">
                {downloadPhase === 'packaging' ? (
                  <>Gerando arquivo ZIP ({downloadProgress}%)...</>
                ) : (
                  <>
                    Baixando fotos:{' '}
                    <span className="text-[#FF8A65] font-bold">
                      {downloadCompletedCount}/{downloadTotalCount}
                    </span>{' '}
                    ({downloadProgress}%)
                  </>
                )}
              </span>
              {downloadCurrentFile && downloadPhase !== 'packaging' && (
                <span className="hidden md:inline text-[11px] text-white/55 truncate max-w-[220px]">
                  · {downloadCurrentFile}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setIsDownloadMinimized(false)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/20 text-[11px] font-semibold text-white transition-colors cursor-pointer"
                title="Expandir janela de download"
              >
                <Maximize2 className="w-3 h-3" />
                <span>Expandir</span>
              </button>
              <button
                type="button"
                onClick={handleCancelBatchDownload}
                className="p-1 rounded-md hover:bg-white/15 text-white/70 hover:text-white transition-colors cursor-pointer"
                title="Cancelar download"
                aria-label="Cancelar download"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          <div className="w-full h-[2.5px] bg-white/10 overflow-hidden">
            <div
              className="h-full bg-[#D05634] transition-all duration-300 ease-out"
              style={{ width: `${Math.max(4, downloadProgress)}%` }}
            />
          </div>
        </div>
      )}
      {!isDownloadingAll && downloadDoneNotice && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[160] bg-[#18181b]/95 backdrop-blur-md text-white px-4 py-2.5 rounded-full shadow-xl border border-white/10 flex items-center gap-2 text-xs font-semibold animate-in fade-in slide-in-from-top-2 duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{downloadDoneNotice}</span>
        </div>
      )}
      {/* Intro Cover */}
      {(collection.image || (collection.coverMediaType === 'video' && collection.coverVideoUrl)) && (() => {
        const pubDefaults = getDefaultCoverFontSizes(collection?.coverLayout);
        const pubBaseFont = collection?.coverFontFamily || 'Poppins';
        const pubTitleFont = resolveCoverFontStack(collection?.coverTitleFont || pubBaseFont);
        const pubDateFont = resolveCoverFontStack(collection?.coverDateFont || pubBaseFont);
        const pubTitleDesk = typeof collection?.coverTitleSizeDesktop === 'number' ? collection.coverTitleSizeDesktop : pubDefaults.titleDesktop;
        const pubTitleMob = typeof collection?.coverTitleSizeMobile === 'number' ? collection.coverTitleSizeMobile : pubDefaults.titleMobile;
        const pubDateDesk = typeof collection?.coverDateSizeDesktop === 'number' ? collection.coverDateSizeDesktop : pubDefaults.dateDesktop;
        const pubDateMob = typeof collection?.coverDateSizeMobile === 'number' ? collection.coverDateSizeMobile : pubDefaults.dateMobile;
        const pubTitleTracking = collection?.coverTitleLetterSpacing ?? '0em';
        const pubExtraTexts: CoverExtraTextItem[] = Array.isArray(collection?.coverExtraTexts) ? collection.coverExtraTexts : [];
        const isPublicFullScreen = Boolean(collection?.coverFullScreen);
        const fullScreenMarginPx = isPublicFullScreen ? Math.max(0, Math.min(56, Number(collection?.coverFullScreenMargin ?? 0))) : 0;
        const fullScreenFrameBg = collection?.coverFullScreenFrameColor || themeVars.bg;
        const hasEditorialHeader = collection?.editorialHeader !== false;
        const isSplitLayout = collection?.coverLayout === 'dividida';
        const splitBg = collection?.coverBgColor || '#DFCF95';
        const splitText = collection?.coverTextColor || '#3B4728';
        const brandLabel = ownerProfile?.studioName || ownerProfile?.displayName || '';
        const brandLogoUrl = ownerProfile?.photoURL || ownerProfile?.avatar_url || '';

        const coverFloatingButtons = !hasEditorialHeader ? (
          <div className="absolute top-3 right-3 sm:top-6 sm:right-6 flex flex-wrap justify-end items-center gap-1.5 sm:gap-2.5 z-40">
            {!collection.storeEnabled && Boolean(collection.albumEnabled) && (
              <button
                onClick={handleFotolivroClick}
                className={`flex items-center gap-1.5 sm:gap-2 px-3 py-1.5 sm:px-4 sm:py-2 rounded-full text-[10px] sm:text-xs font-semibold uppercase tracking-wider backdrop-blur-md border border-white/20 transition-all cursor-pointer relative ${
                  activeGalleryTab === 'album'
                    ? 'bg-white text-gray-950 shadow-lg'
                    : 'bg-black/35 hover:bg-black/50 text-white'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                <span>Fotolivro {photobookSelection.length > 0 && `(${photobookSelection.length})`}</span>
              </button>
            )}
            {collection.allowDownload !== false && !collection.storeEnabled && (
              <button
                onClick={handleDownloadAllClick}
                className="flex items-center gap-1.5 sm:gap-2 px-3 py-1.5 sm:px-4 sm:py-2 rounded-full text-[10px] sm:text-xs font-semibold uppercase tracking-wider bg-black/35 hover:bg-black/50 text-white backdrop-blur-md border border-white/20 transition-all cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                <span className="hidden sm:inline">Baixar todas as fotos</span>
                <span className="sm:hidden">Baixar</span>
              </button>
            )}
            <button
              onClick={handleShareClick}
              className="flex items-center gap-1.5 sm:gap-2 px-3 py-1.5 sm:px-4 sm:py-2 rounded-full text-[10px] sm:text-xs font-semibold uppercase tracking-wider bg-black/35 hover:bg-black/50 text-white backdrop-blur-md border border-white/20 transition-all cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>{copied ? 'Copiado!' : 'Compartilhar'}</span>
            </button>
            {collection?.slideshowEnabled !== false && Array.isArray(collection?.media) && collection.media.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  unlockSlideshowAudioOnGesture();
                  setSlideshowInitialIndex(0);
                  setIsSlideshowOpen(true);
                }}
                className="flex items-center gap-1.5 sm:gap-2 px-3 py-1.5 sm:px-4 sm:py-2 rounded-full text-[10px] sm:text-xs font-semibold uppercase tracking-wider bg-black/35 hover:bg-black/50 text-white backdrop-blur-md border border-white/20 transition-all cursor-pointer"
                title="Iniciar slideshow com música"
              >
                <Play className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                <span className="hidden sm:inline">Slideshow</span>
              </button>
            )}
            {clientEmail && (
              <button
                type="button"
                onClick={handleClientLogout}
                title={`Sair / alterar conta (${clientEmail})`}
                aria-label="Sair ou alterar conta"
                className="p-2 rounded-full bg-black/35 hover:bg-black/55 text-white/80 hover:text-white backdrop-blur-md border border-white/20 transition-all cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>
            )}
          </div>
        ) : null;

        if (collection?.coverLayout === 'editorial') {
          const edBg = collection?.coverBgColor || '#FFFFFF';
          const edText = collection?.coverTextColor || '#4A4A4A';
          const edPhotoRight = collection?.coverPhotoSide === 'right';
          return (
            <div
              className={`w-full transition-all ${
                isPublicFullScreen ? 'h-[100dvh] min-h-[100svh]' : 'min-h-[440px] sm:min-h-[520px] lg:h-[78vh] lg:max-h-[760px]'
              } ${hasEditorialHeader ? 'mb-0' : 'mb-10 sm:mb-16'}`}
              style={
                fullScreenMarginPx > 0
                  ? {
                      padding: `clamp(8px, 2.5vw, ${fullScreenMarginPx}px)`,
                      backgroundColor: fullScreenFrameBg,
                    }
                  : undefined
              }
            >
              <div className="relative w-full h-full grid grid-cols-1 md:grid-cols-2 overflow-hidden">
                {coverFloatingButtons}

                {/* Left (or Right) Half: Full-bleed Photo / Video with optional Analog Grain */}
                <CoverHeroMedia
                  imageUrl={heroCoverCandidates[0] || collection.image}
                  fallbackUrls={heroCoverCandidates.slice(1)}
                  videoUrl={collection.coverVideoUrl}
                  mediaType={collection?.coverMediaType === 'video' ? 'video' : 'image'}
                  fullScreen={false}
                  showScrollCue={false}
                  allowAudioToggle={collection?.coverVideoAllowAudio !== false}
                  alt={collection.title || 'Capa da galeria'}
                  posX={collection?.coverPositionX ?? 50}
                  posY={collection?.coverPositionY ?? 50}
                  effect={(collection?.coverEffect as CoverHeroEffectId) || 'none'}
                  intensity={collection?.coverEffectIntensity || 'medio'}
                  overlayOpacity={collection?.coverOverlayOpacity ?? 0}
                  grainEnabled={Boolean(collection?.coverGrainEnabled)}
                  grainIntensity={collection?.coverGrainIntensity ?? 32}
                  bottomFadeMode={(collection?.coverBottomFadeMode as CoverBottomFadeMode) || 'none'}
                  bottomFadeColor={collection?.coverBottomFadeColor}
                  bottomFadeHeight={collection?.coverBottomFadeHeight ?? 48}
                  pageBgColor={themeVars.bg}
                  className={`h-[340px] md:h-full ${edPhotoRight ? 'md:order-2' : 'md:order-1'}`}
                />

                {/* Opposite Half: Pure Open Editorial Panel (Sirius / Galeria Átomo Style) */}
                <div
                  className={`relative flex flex-col justify-center items-start text-left px-8 py-12 sm:px-14 lg:px-20 ${edPhotoRight ? 'md:order-1' : 'md:order-2'}`}
                  style={{ backgroundColor: edBg, color: edText }}
                >
                  <div className="max-w-lg w-full">
                    {collection?.coverEyebrow?.trim() && (
                      <p
                        style={{ fontFamily: pubDateFont }}
                        className="text-[10px] sm:text-[11px] font-normal uppercase tracking-[0.22em] opacity-70 mb-2.5"
                      >
                        {collection.coverEyebrow}
                      </p>
                    )}

                    {collection.showTitleOnCover !== false && (
                      <h1
                        style={{
                          fontFamily: pubTitleFont,
                          letterSpacing: pubTitleTracking,
                          ['--fs-mob' as any]: `${pubTitleMob}px`,
                          ['--fs-desk' as any]: `${pubTitleDesk}px`,
                        }}
                        className="font-light leading-[1.08] break-words [text-wrap:balance] text-[length:var(--fs-mob)] md:text-[length:var(--fs-desk)]"
                      >
                        {(collection.coverTitle && collection.coverTitle.trim()) ? collection.coverTitle : collection.title}
                      </h1>
                    )}

                    {collection.showDateOnCover !== false && ((collection.coverDateText && collection.coverDateText.trim()) || collection.date) && (
                      <p
                        style={{
                          fontFamily: pubDateFont,
                          ['--fs-mob' as any]: `${pubDateMob}px`,
                          ['--fs-desk' as any]: `${pubDateDesk}px`,
                        }}
                        className="mt-4 sm:mt-5 font-normal uppercase tracking-[0.2em] opacity-65 text-[length:var(--fs-mob)] md:text-[length:var(--fs-desk)]"
                      >
                        {(collection.coverDateText && collection.coverDateText.trim()) ? collection.coverDateText : collection.date}
                      </p>
                    )}

                    {pubExtraTexts.map((extra) =>
                      extra.text?.trim() ? (
                        <p
                          key={extra.id}
                          style={{
                            fontFamily: resolveCoverFontStack(extra.fontFamily || pubBaseFont),
                            ['--fs-mob' as any]: `${extra.sizeMobile}px`,
                            ['--fs-desk' as any]: `${extra.sizeDesktop}px`,
                          }}
                          className={`mt-3 opacity-80 leading-snug break-words text-[length:var(--fs-mob)] md:text-[length:var(--fs-desk)] ${
                            extra.weight === 'bold'
                              ? 'font-bold'
                              : extra.weight === 'semibold'
                              ? 'font-semibold'
                              : extra.weight === 'light'
                              ? 'font-light'
                              : 'font-normal'
                          } ${extra.uppercase ? 'uppercase tracking-wider' : ''} ${extra.italic ? 'italic' : ''}`}
                        >
                          {extra.text}
                        </p>
                      ) : null
                    )}

                    {isPublicFullScreen && collection?.coverFullScreenShowScrollCue !== false && (
                      <div className="pt-8">
                        <button
                          type="button"
                          onClick={() => galleryContentStartRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                          className="inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.2em] border-b border-current/40 pb-1 opacity-70 hover:opacity-100 transition-opacity cursor-pointer"
                        >
                          <span>{collection?.coverFullScreenCueLabel ?? 'Ver Galeria'}</span>
                          <ChevronDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        }

        if (isSplitLayout) {
          return (
            <div
              className={`w-full transition-all ${
                isPublicFullScreen ? 'h-[100dvh] min-h-[100svh]' : 'min-h-[480px] sm:min-h-[540px] lg:min-h-[600px]'
              } ${hasEditorialHeader ? 'mb-0' : 'mb-10 sm:mb-16'}`}
              style={
                fullScreenMarginPx > 0
                  ? {
                      padding: `clamp(8px, 2.5vw, ${fullScreenMarginPx}px)`,
                      backgroundColor: fullScreenFrameBg,
                    }
                  : undefined
              }
            >
              <div className="relative w-full h-full grid grid-cols-1 md:grid-cols-2 overflow-hidden shadow-sm">
                {coverFloatingButtons}

                {/* Left Half: Editorial Typography Panel (Pic-Time 50/50 Style) */}
                <div
                  className="relative flex flex-col justify-between px-6 py-7 sm:px-10 sm:py-9 lg:px-12 lg:py-11 min-h-[260px]"
                  style={{ backgroundColor: splitBg, color: splitText }}
                >
                  {/* Top Row: Photographer Logo/Name (left) + Date (right) */}
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      {brandLogoUrl ? (
                        <img
                          src={brandLogoUrl}
                          alt={brandLabel || 'Logo'}
                          className="h-9 sm:h-11 w-auto object-contain max-w-[140px] rounded-xs"
                        />
                      ) : brandLabel ? (
                        <span className="text-xs sm:text-sm font-medium tracking-wider uppercase opacity-80">
                          {brandLabel}
                        </span>
                      ) : null}
                    </div>

                    {collection.showDateOnCover !== false && ((collection.coverDateText && collection.coverDateText.trim()) || collection.date) && (
                      <p
                        style={{
                          fontFamily: pubDateFont,
                          ['--fs-mob' as any]: `${pubDateMob}px`,
                          ['--fs-desk' as any]: `${pubDateDesk}px`,
                        }}
                        className="font-medium tracking-[0.14em] uppercase opacity-90 text-right shrink-0 text-[length:var(--fs-mob)] md:text-[length:var(--fs-desk)]"
                      >
                        {(collection.coverDateText && collection.coverDateText.trim()) ? collection.coverDateText : collection.date}
                      </p>
                    )}
                  </div>

                  {/* Bottom Row: Giant Title + Extra Texts + Scroll Cue */}
                  <div className="mt-10 space-y-3">
                    {collection.showTitleOnCover !== false && (
                      <h1
                        style={{
                          fontFamily: pubTitleFont,
                          letterSpacing: pubTitleTracking,
                          ['--fs-mob' as any]: `${pubTitleMob}px`,
                          ['--fs-desk' as any]: `${pubTitleDesk}px`,
                        }}
                        className="font-normal uppercase leading-[0.98] break-words [text-wrap:balance] text-[length:var(--fs-mob)] md:text-[length:var(--fs-desk)]"
                      >
                        {(collection.coverTitle && collection.coverTitle.trim()) ? collection.coverTitle : collection.title}
                      </h1>
                    )}

                    {pubExtraTexts.map((extra) =>
                      extra.text?.trim() ? (
                        <p
                          key={extra.id}
                          style={{
                            fontFamily: resolveCoverFontStack(extra.fontFamily || pubBaseFont),
                            ['--fs-mob' as any]: `${extra.sizeMobile}px`,
                            ['--fs-desk' as any]: `${extra.sizeDesktop}px`,
                          }}
                          className={`opacity-90 leading-snug break-words text-[length:var(--fs-mob)] md:text-[length:var(--fs-desk)] ${
                            extra.weight === 'bold'
                              ? 'font-bold'
                              : extra.weight === 'semibold'
                              ? 'font-semibold'
                              : extra.weight === 'light'
                              ? 'font-light'
                              : 'font-normal'
                          } ${extra.uppercase ? 'uppercase tracking-wider' : ''} ${extra.italic ? 'italic' : ''}`}
                        >
                          {extra.text}
                        </p>
                      ) : null
                    )}

                    {isPublicFullScreen && collection?.coverFullScreenShowScrollCue !== false && (
                      <div className="pt-2">
                        <button
                          type="button"
                          onClick={() => galleryContentStartRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                          className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] border-b border-current pb-1 opacity-80 hover:opacity-100 transition-opacity cursor-pointer"
                        >
                          <span>{collection?.coverFullScreenCueLabel ?? 'Ver Galeria'}</span>
                          <ChevronDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Right Half: Full-bleed Photo / Video */}
                <CoverHeroMedia
                  imageUrl={heroCoverCandidates[0] || collection.image}
                  fallbackUrls={heroCoverCandidates.slice(1)}
                  videoUrl={collection.coverVideoUrl}
                  mediaType={collection?.coverMediaType === 'video' ? 'video' : 'image'}
                  fullScreen={false}
                  showScrollCue={false}
                  allowAudioToggle={collection?.coverVideoAllowAudio !== false}
                  alt={collection.title || 'Capa da galeria'}
                  posX={collection?.coverPositionX ?? 50}
                  posY={collection?.coverPositionY ?? 50}
                  effect={(collection?.coverEffect as CoverHeroEffectId) || 'none'}
                  intensity={collection?.coverEffectIntensity || 'medio'}
                  overlayOpacity={collection?.coverOverlayOpacity ?? 0}
                  grainEnabled={Boolean(collection?.coverGrainEnabled)}
                  grainIntensity={collection?.coverGrainIntensity ?? 32}
                  bottomFadeMode={(collection?.coverBottomFadeMode as CoverBottomFadeMode) || 'none'}
                  bottomFadeColor={collection?.coverBottomFadeColor}
                  bottomFadeHeight={collection?.coverBottomFadeHeight ?? 48}
                  pageBgColor={themeVars.bg}
                  className="h-full min-h-[280px]"
                />
              </div>
            </div>
          );
        }

        const hasPublicBottomFade =
          Boolean(collection?.coverBottomFadeMode) && collection?.coverBottomFadeMode !== 'none';
        const customHeroTextColor = collection?.coverHeroTextColor?.trim() || '';

        const heroEl = (
          <CoverHeroMedia
            imageUrl={heroCoverCandidates[0] || collection.image}
            fallbackUrls={heroCoverCandidates.slice(1)}
            videoUrl={collection.coverVideoUrl}
            mediaType={collection?.coverMediaType === 'video' ? 'video' : 'image'}
            fullScreen={isPublicFullScreen}
            showScrollCue={collection?.coverFullScreenShowScrollCue !== false}
            scrollCueLabel={collection?.coverFullScreenCueLabel ?? 'Ver Galeria'}
            allowAudioToggle={collection?.coverVideoAllowAudio !== false}
            onScrollToGallery={() => {
              galleryContentStartRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
            alt={collection.title || 'Capa da galeria'}
            posX={collection?.coverPositionX ?? 50}
            posY={collection?.coverPositionY ?? 50}
            effect={(collection?.coverEffect as CoverHeroEffectId) || 'none'}
            intensity={collection?.coverEffectIntensity || 'medio'}
            overlayOpacity={collection?.coverOverlayOpacity ?? 30}
            grainEnabled={Boolean(collection?.coverGrainEnabled)}
            grainIntensity={collection?.coverGrainIntensity ?? 32}
            bottomFadeMode={(collection?.coverBottomFadeMode as CoverBottomFadeMode) || 'none'}
            bottomFadeColor={collection?.coverBottomFadeColor}
            bottomFadeHeight={collection?.coverBottomFadeHeight ?? 48}
            pageBgColor={themeVars.bg}
            scrollCueDarkInk={Boolean(customHeroTextColor && !isLightHexColor(customHeroTextColor))}
            className={
              isPublicFullScreen
                ? fullScreenMarginPx > 0
                  ? 'w-full h-full shadow-lg rounded-[2px]'
                  : `h-[100dvh] min-h-[100svh] ${hasPublicBottomFade ? '' : 'shadow-lg'} ${hasEditorialHeader ? 'mb-0' : 'mb-10 sm:mb-16'}`
                : `aspect-[4/5] min-h-[360px] sm:min-h-0 sm:aspect-[896/500] max-h-[85vh] ${hasPublicBottomFade ? '' : 'shadow-lg'} ${hasEditorialHeader ? 'mb-0' : 'mb-10 sm:mb-16'}`
            }
          >
            {coverFloatingButtons}
            <div className={`absolute inset-0 z-20 flex flex-col ${
              collection.coverLayout === 'left-aligned' ? 'items-start justify-center px-6 sm:px-16 lg:px-32' :
              collection.coverLayout === 'novela'
                ? (isPublicFullScreen && collection?.coverFullScreenShowScrollCue !== false
                  ? 'items-center justify-end pb-24 sm:pb-28 px-5'
                  : 'items-center justify-end pb-10 sm:pb-24 px-5') :
              collection.coverLayout === 'diario'
                ? (isPublicFullScreen && collection?.coverFullScreenShowScrollCue !== false
                  ? 'items-start justify-end px-6 pt-6 pb-24 sm:px-12 sm:pt-12 sm:pb-28'
                  : 'items-start justify-end p-6 sm:p-12') :
              collection.coverLayout === 'selo' ? 'items-end justify-start pt-16 p-6 sm:p-12' :
              'items-center justify-center px-5 sm:px-8'
            }`}>
              <div
                style={customHeroTextColor ? { color: customHeroTextColor } : undefined}
                className={`flex flex-col max-w-full ${
                collection.coverLayout === 'left-aligned' ? 'items-start text-left' :
                collection.coverLayout === 'novela' ? 'items-center text-center space-y-1.5 sm:space-y-2' :
                collection.coverLayout === 'moldura' ? 'border-2 border-white/40 px-5 py-6 sm:p-8 md:p-12 backdrop-blur-sm items-center text-center' :
                collection.coverLayout === 'faixa' ? 'w-full bg-black/35 py-6 px-4 sm:py-12 sm:px-6 backdrop-blur-md items-center text-center' :
                collection.coverLayout === 'divisor' ? 'items-center text-center' :
                collection.coverLayout === 'selo' ? 'bg-white/10 backdrop-blur-md p-4 sm:p-6 border border-white/20 items-end text-right' :
                collection.coverLayout === 'diario' ? 'items-start text-left' :
                'items-center text-center'
              }`}>
                {collection.coverLayout === 'divisor' && <div className="w-10 sm:w-12 h-0.5 bg-current mb-4 sm:mb-6 opacity-60"></div>}

                {collection.showTitleOnCover !== false && (
                  <h1
                    style={{
                      fontFamily: pubTitleFont,
                      letterSpacing: pubTitleTracking,
                      ...(customHeroTextColor ? { color: customHeroTextColor } : {}),
                      ['--fs-mob' as any]: `${pubTitleMob}px`,
                      ['--fs-desk' as any]: `${pubTitleDesk}px`,
                    }}
                    className={`font-bold leading-[1.12] break-words [text-wrap:balance] text-[length:var(--fs-mob)] md:text-[length:var(--fs-desk)] ${
                      customHeroTextColor ? '' : 'text-white'
                    } ${
                      collection.coverLayout === 'left-aligned' ? 'text-left max-w-2xl' :
                      collection.coverLayout === 'novela' ? 'uppercase text-center' :
                      collection.coverLayout === 'diario' ? 'font-light text-left' :
                      collection.coverLayout === 'contorno' ? 'text-transparent [-webkit-text-stroke:1px_currentColor] text-center' :
                      'text-center max-w-4xl'
                    }`}
                  >
                    {(collection.coverTitle && collection.coverTitle.trim()) ? collection.coverTitle : collection.title}
                  </h1>
                )}

                {collection.showDateOnCover !== false && ((collection.coverDateText && collection.coverDateText.trim()) || collection.date) && (
                  <p
                    style={{
                      fontFamily: pubDateFont,
                      ...(customHeroTextColor ? { color: customHeroTextColor } : {}),
                      ['--fs-mob' as any]: `${pubDateMob}px`,
                      ['--fs-desk' as any]: `${pubDateDesk}px`,
                    }}
                    className={`font-medium leading-snug break-words text-[length:var(--fs-mob)] md:text-[length:var(--fs-desk)] ${
                      customHeroTextColor ? 'opacity-85' : 'text-white/90'
                    } ${
                      collection.coverLayout === 'novela' ? 'tracking-[0.2em] uppercase mt-2.5 sm:mt-4' :
                      collection.coverLayout === 'vintage' ? 'mt-2.5 sm:mt-4 border-t border-b border-current/30 py-1.5 sm:py-2 px-4 sm:px-6 italic' :
                      collection.coverLayout === 'diario' ? 'mt-1.5 sm:mt-2 opacity-75 font-mono' :
                      'mt-2.5 sm:mt-4'
                    }`}
                  >
                    {(collection.coverDateText && collection.coverDateText.trim()) ? collection.coverDateText : collection.date}
                  </p>
                )}

                {pubExtraTexts.map((extra) =>
                  extra.text?.trim() ? (
                    <p
                      key={extra.id}
                      style={{
                        fontFamily: resolveCoverFontStack(extra.fontFamily || pubBaseFont),
                        ...(customHeroTextColor ? { color: customHeroTextColor } : {}),
                        ['--fs-mob' as any]: `${extra.sizeMobile}px`,
                        ['--fs-desk' as any]: `${extra.sizeDesktop}px`,
                      }}
                      className={`leading-snug break-words mt-2 sm:mt-3 text-[length:var(--fs-mob)] md:text-[length:var(--fs-desk)] ${
                        customHeroTextColor ? 'opacity-90' : 'text-white/95'
                      } ${
                        extra.weight === 'bold'
                          ? 'font-bold'
                          : extra.weight === 'semibold'
                          ? 'font-semibold'
                          : extra.weight === 'light'
                          ? 'font-light'
                          : 'font-normal'
                      } ${extra.uppercase ? 'uppercase tracking-wider' : ''} ${extra.italic ? 'italic' : ''}`}
                    >
                      {extra.text}
                    </p>
                  ) : null
                )}

                {collection.coverLayout === 'divisor' && <div className="w-10 sm:w-12 h-0.5 bg-current mt-4 sm:mt-6 opacity-60"></div>}

                {/* Overlaid Association Seals on Public Gallery Cover */}
                {collection?.associationSeals && collection.associationSeals.length > 0 && (
                  <div className="flex flex-wrap items-center justify-center gap-2 mt-4 sm:mt-6 z-20">
                    {collection.associationSeals.map((seal: any, idx: number) => {
                      const resolvedLogo = getAssociationSealLogoUrl(seal.id || seal.name, seal.iconUrl);
                      return (
                        <div
                          key={seal.id || idx}
                          className="px-3 py-1 sm:px-4 sm:py-1.5 rounded-full bg-black/45 backdrop-blur-md border border-white/25 text-white flex items-center gap-2 shadow-xl"
                        >
                          {resolvedLogo ? (
                            <img src={resolvedLogo} alt={seal.name} className="w-4 h-4 sm:w-5 sm:h-5 rounded object-contain shrink-0" />
                          ) : (
                            <Award className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400 shrink-0" />
                          )}
                          <span className="text-[11px] sm:text-xs font-bold tracking-tight">{seal.name}</span>
                          {seal.badgeText && (
                            <span className="text-[9px] sm:text-[10px] uppercase tracking-wider text-[#FF9E80] font-extrabold ml-0.5">· {seal.badgeText}</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </CoverHeroMedia>
        );

        if (isPublicFullScreen && fullScreenMarginPx > 0) {
          return (
            <div
              className={`w-full h-[100dvh] min-h-[100svh] transition-all ${hasEditorialHeader ? 'mb-0' : 'mb-10 sm:mb-16'}`}
              style={{
                backgroundColor: fullScreenFrameBg,
                padding: `clamp(8px, 2.5vw, ${fullScreenMarginPx}px)`,
              }}
            >
              {heroEl}
            </div>
          );
        }

        return heroEl;
      })()}

      {/* Pic-Time Style Unified Editorial Header (below cover; merges Row 1 + Row 2 when scrolling down, expands on scroll up) */}
      {editorialHeaderEnabled && (
        <GalleryEditorialHeader
          hasCoverMedia={hasCoverMedia}
          hasParentFolderBar={isDownloadingAll && isDownloadMinimized}
          isFullWidthGrid={collection.gridWidth === 'full'}
          gridFullWidthMargin={Number(collection?.gridFullWidthMargin ?? 12)}
          themeVars={themeVars}
          activeGalleryTab={activeGalleryTab}
          onChangeGalleryTab={setActiveGalleryTab}
          onFotolivroClick={handleFotolivroClick}
          onOpenCart={() => setShowCart(true)}
          storeEnabled={Boolean(collection.storeEnabled)}
          albumEnabled={Boolean(collection.albumEnabled)}
          allowDownload={collection?.videoGalleryMode === 'videos_only' ? false : collection.allowDownload !== false}
          purchasedCount={purchasedPhotosUrls.length}
          selectionCount={photobookSelection.length}
          quickSelectHint={quickSelectHint}
          onToggleQuickSelect={() => {
            setQuickSelectHint((v) => !v);
            galleryContentStartRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }}
          onDownloadAll={handleDownloadAllClick}
          onShare={handleShareClick}
          copied={copied}
          slideshowEnabled={collection?.videoGalleryMode === 'videos_only' ? false : collection?.slideshowEnabled !== false && Array.isArray(collection?.media) && collection.media.length > 0}
          onOpenSlideshow={() => {
            unlockSlideshowAudioOnGesture();
            setSlideshowInitialIndex(0);
            setIsSlideshowOpen(true);
          }}
          clientEmail={clientEmail}
          onClientLogout={handleClientLogout}
          ownerProfile={ownerProfile}
          hasVisibleFaces={collection?.videoGalleryMode === 'videos_only' ? false : hasVisibleFaces}
          faceIndex={faceIndex}
          selectedFaceIds={selectedFaceIds}
          onOpenFaceDrawer={() => setFaceDrawerOpen(true)}
          onQuickClearFaces={() => {
            setSelectedFaceIds([]);
            setFaceSearchKeyword('');
          }}
          categories={collection?.videoGalleryMode === 'videos_only' ? [] : populatedCategories.map((p) => ({
            id: p.cat.id,
            name: p.cat.name,
            count: p.media.length,
          }))}
          activeCategoryId={effectiveSectionActiveId}
          categoryDisplayMode={publicCategoryMode}
          onSelectCategory={handleSelectPublicCategory}
          onScrollToCover={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          anchorRef={galleryContentStartRef}
        />
      )}

      <div
        ref={!editorialHeaderEnabled ? galleryContentStartRef : undefined}
        className={`${collection.gridWidth === 'full' ? 'w-full max-w-none px-2 sm:px-[var(--full-margin)]' : 'max-w-7xl mx-auto px-2 sm:px-8'} ${hasCoverMedia ? 'py-0 pb-16' : 'py-16'}`}
        style={
          collection.gridWidth === 'full'
            ? ({
                '--full-margin': `${Math.max(0, Number(collection?.gridFullWidthMargin ?? 12))}px`,
              } as React.CSSProperties)
            : undefined
        }
      >
        {!(collection.image || (collection.coverMediaType === 'video' && collection.coverVideoUrl)) && (
          <div className="text-center mb-16">
              <h1 className="text-4xl md:text-5xl font-bold mb-4 tracking-tight" style={{ color: themeVars.text }}>{collection.title}</h1>
              {collection.date && <p className="font-medium opacity-70" style={{ color: themeVars.text }}>{collection.date}</p>}
              
              {/* Center Action Buttons */}
              <div className="flex flex-wrap items-center justify-center gap-2.5 mt-6">
                {/* Fotolivro */}
                {!collection.storeEnabled && Boolean(collection.albumEnabled) && (
                  <button 
                    onClick={handleFotolivroClick}
                    className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold uppercase tracking-wider border transition-all cursor-pointer ${
                      activeGalleryTab === 'album' 
                        ? 'bg-[#D05634] text-white border-[#D05634] shadow-md' 
                        : 'bg-transparent border-gray-300 dark:border-neutral-700 hover:bg-gray-50'
                    }`}
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>Fotolivro {photobookSelection.length > 0 && `(${photobookSelection.length})`}</span>
                  </button>
                )}

                {/* Baixar todas as fotos */}
                {collection.allowDownload !== false && !collection.storeEnabled && collection?.videoGalleryMode !== 'videos_only' && (
                  <button 
                    onClick={handleDownloadAllClick}
                    className="flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold uppercase tracking-wider border border-gray-300 dark:border-neutral-700 bg-transparent hover:bg-gray-50 transition-all cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Baixar todas as fotos</span>
                  </button>
                )}

                {/* Compartilhar */}
                <button 
                  onClick={handleShareClick}
                  className="flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold uppercase tracking-wider border border-gray-300 dark:border-neutral-700 bg-transparent hover:bg-gray-50 transition-all cursor-pointer"
                >
                  <Share2 className="w-4 h-4" />
                  <span>{copied ? 'Copiado!' : 'Compartilhar'}</span>
                </button>

                {collection?.videoGalleryMode !== 'videos_only' && collection?.slideshowEnabled !== false && Array.isArray(collection?.media) && collection.media.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      unlockSlideshowAudioOnGesture();
                      setSlideshowInitialIndex(0);
                      setIsSlideshowOpen(true);
                    }}
                    className="flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold uppercase tracking-wider border border-gray-300 dark:border-neutral-700 bg-transparent hover:bg-gray-50 transition-all cursor-pointer"
                  >
                    <Play className="w-4 h-4" />
                    <span>Slideshow</span>
                  </button>
                )}

                {clientEmail && (
                  <button
                    type="button"
                    onClick={handleClientLogout}
                    title={`Sair / alterar conta (${clientEmail})`}
                    aria-label="Sair ou alterar conta"
                    className="p-2 rounded-full border border-gray-300/70 dark:border-neutral-700 text-current opacity-65 hover:opacity-100 transition-opacity cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          )}

        {/* Store Tab Switcher (session text/logout moved to subtle top-right icon) */}
        {clientEmail && collection.storeEnabled && (
          <div className="flex justify-end items-center gap-4 mb-6 text-neutral-400 text-xs">
            <button
              onClick={() => setActiveGalleryTab('all')}
              className={`text-xs font-bold uppercase tracking-wider pb-1 ${activeGalleryTab === 'all' ? 'text-gray-900 border-b-2 border-gray-900 dark:text-white dark:border-white' : 'text-gray-400 hover:text-gray-600'}`}
            >
              Galeria ({collection.media?.length || 0})
            </button>
            <button
              onClick={() => setActiveGalleryTab('purchased')}
              className={`text-xs font-bold uppercase tracking-wider pb-1 ${activeGalleryTab === 'purchased' ? 'text-emerald-500 border-b-2 border-emerald-500' : 'text-gray-400 hover:text-gray-600'}`}
            >
              Minhas Fotos ({purchasedPhotosUrls.length})
            </button>
          </div>
        )}

        {isDownloadingAll && !isDownloadMinimized && (
          <div className="fixed inset-0 z-[200] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="relative bg-white rounded-3xl p-7 sm:p-8 max-w-sm w-full shadow-2xl animate-in zoom-in-95 duration-200">
              <button
                type="button"
                onClick={() => setIsDownloadMinimized(true)}
                className="absolute top-4 right-4 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 hover:text-gray-900 text-[11px] font-semibold transition-colors cursor-pointer"
                title="Minimizar para o topo e continuar navegando"
              >
                <Minimize2 className="w-3.5 h-3.5" />
                <span>Minimizar</span>
              </button>

              <div className="flex flex-col items-center text-center pt-2">
                <div className="w-16 h-16 bg-[#FFF0EB] rounded-2xl flex items-center justify-center mb-5 relative overflow-hidden">
                  <Download className="w-8 h-8 text-[#D05634] animate-bounce" />
                  <div
                    className="absolute bottom-0 left-0 h-1 bg-[#D05634] transition-all duration-300"
                    style={{ width: `${downloadProgress}%` }}
                  />
                </div>

                <h3 className="text-xl font-bold text-gray-900 mb-1.5">
                  {downloadPhase === 'packaging' ? 'Finalizando Pacote ZIP' : 'Download em Progresso'}
                </h3>
                <p className="text-xs sm:text-sm text-gray-500 mb-6 leading-relaxed">
                  Você pode minimizar esta janela para acompanhar pelo topo da tela e continuar navegando pela galeria.
                </p>

                <div className="w-full bg-gray-100 h-3 rounded-full mb-2.5 overflow-hidden">
                  <div
                    className="h-full bg-[#D05634] rounded-full transition-all duration-300 ease-out"
                    style={{ width: `${Math.max(2, downloadProgress)}%` }}
                  />
                </div>

                <div className="flex justify-between w-full text-[11px] font-black uppercase tracking-wider text-[#D05634]">
                  <span>{downloadProgress}%</span>
                  <span>{downloadCompletedCount} de {downloadTotalCount || collection.media?.length || 0} arquivos</span>
                </div>

                {downloadCurrentFile && (
                  <p className="w-full text-[11px] text-gray-400 truncate mt-2">
                    {downloadCurrentFile}
                  </p>
                )}

                <div className="w-full mt-6 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => setIsDownloadMinimized(true)}
                    className="w-full py-2.5 px-4 rounded-xl bg-gray-900 hover:bg-gray-800 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Minimize2 className="w-3.5 h-3.5" />
                    <span>Minimizar e continuar navegando</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCancelBatchDownload}
                    className="w-full py-2 px-4 rounded-xl text-gray-400 hover:text-red-600 hover:bg-red-50 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Cancelar download
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
          
        {activeGalleryTab === 'album' && (
          <div className="mb-12 animate-in fade-in slide-in-from-top-4 duration-500">
            <div className={`p-8 rounded-[2rem] border transition-all flex flex-col md:flex-row items-center justify-between gap-8 ${themeVars.isDark ? 'bg-white/5 border-white/10' : 'bg-[#FFF0EB] border-[#D05634]/20'}`}>
              <div className="flex items-center gap-6">
                <div className={`w-16 h-16 rounded-2xl flex items-center justify-center shadow-lg ${themeVars.isDark ? 'bg-white/10 text-white' : 'bg-[#D05634] text-white'}`}>
                  <BookOpen className="w-8 h-8" />
                </div>
                <div>
                  <h3 className="text-xl font-bold mb-1">Construção do seu Álbum</h3>
                  <p className="text-sm opacity-70">Você selecionou {photobookSelection.length} fotos para seu álbum impresso.</p>
                  {((collection.albumPhotoPrice ?? 20) > 0) && (
                    <div className="flex items-center gap-2 mt-2">
                       <span className="text-[10px] bg-white/20 px-2 py-0.5 rounded font-black uppercase tracking-widest">Preço por foto: R${(collection.albumPhotoPrice ?? 20).toFixed(2).replace('.', ',')}</span>
                       <span className="text-sm font-bold">Total: R${(photobookSelection.length * (collection.albumPhotoPrice ?? 20)).toFixed(2).replace('.', ',')}</span>
                    </div>
                  )}
                </div>
              </div>
              
              <div className="flex flex-wrap gap-3">
                <button 
                  onClick={() => setActiveGalleryTab('all')}
                  className="px-5 py-3 rounded-xl text-xs font-bold uppercase tracking-wider border border-current opacity-70 hover:opacity-100 transition-all cursor-pointer"
                >
                  Continuar Escolhendo
                </button>
                <button 
                  onClick={() => {
                    if (onUpdateCollection && collection?.id !== undefined) {
                      onUpdateCollection(collection.id, {
                        albumOrderMode: 'photographer_design',
                        albumSettings: {
                          ...(collection.albumSettings || {}),
                          orderMode: 'photographer_design',
                          status: 'Aguardando diagramação',
                        },
                      });
                    }
                    setCartIsAlbum(true);
                    setShowCart(true);
                  }}
                  disabled={photobookSelection.length === 0}
                  className={`px-6 py-3 rounded-xl text-xs font-bold uppercase tracking-wider border border-current/25 transition-all flex items-center gap-2 cursor-pointer ${photobookSelection.length === 0 ? 'opacity-50 grayscale' : 'hover:opacity-100 opacity-90'}`}
                >
                  <Check className="w-4 h-4" />
                  Enviar p/ Fotógrafo Montar
                </button>
                <button 
                  onClick={() => setShowPhotobook(true)}
                  disabled={photobookSelection.length === 0}
                  className={`px-8 py-3 rounded-xl text-xs font-bold uppercase tracking-wider shadow-lg transition-all active:scale-95 flex items-center gap-2 cursor-pointer ${photobookSelection.length === 0 ? 'opacity-50 grayscale' : 'hover:scale-105'}`}
                  style={{ backgroundColor: themeVars.primary, color: '#FFFFFF' }}
                >
                  <BookOpen className="w-4 h-4" />
                  Montar Álbum e Pagar
                </button>
              </div>
            </div>
            {photobookSelection.length === 0 && (
              <div className="text-center py-20 opacity-40">
                <ImageIcon className="w-12 h-12 mx-auto mb-4" />
                <p className="text-sm font-medium">Nenhuma foto adicionada ao álbum ainda.</p>
              </div>
            )}
          </div>
        )}
          
        {(() => {
          const categoryFilteredMedia =
            !isFaceSearchActive &&
            hasPublicCategories &&
            publicCategoryMode === 'filter' &&
            effectiveSectionActiveId
              ? populatedCategories.find((p) => p.cat.id === effectiveSectionActiveId)?.media ||
                baseGalleryMedia
              : baseGalleryMedia;

          const displayedGalleryMedia = isFaceSearchActive
            ? filterMediaByFacesAndKeyword({
                media: baseGalleryMedia,
                faceIndex,
                selectedClusterIds: selectedFaceIds,
                matchMode: faceMatchMode,
                keyword: faceSearchKeyword,
                mediaMetadata: collection.mediaMetadata
              })
            : categoryFilteredMedia;

          const canSelectFiltered = Boolean(collection.storeEnabled || collection.albumEnabled);
          const allResultsSelected =
            displayedGalleryMedia.length > 0 &&
            displayedGalleryMedia.every((u) => photobookSelection.includes(u));

          const handleToggleSelectAllFiltered = () => {
            if (!clientEmail) {
              setPendingSelectionUrl(displayedGalleryMedia[0] || null);
              setLocalInputEmail('');
              setLocalInputName('');
              setIdentityError('');
              setShowIdentityModal(true);
              return;
            }
            if (allResultsSelected) {
              const removeSet = new Set(displayedGalleryMedia);
              setPhotobookSelection((prev) => prev.filter((u) => !removeSet.has(u)));
            } else {
              setPhotobookSelection((prev) =>
                Array.from(new Set([...prev, ...displayedGalleryMedia]))
              );
            }
          };

          const categoryNavElement = !editorialHeaderEnabled && hasPublicCategories ? (
            <GalleryCategoryBar
              categories={populatedCategories.map((p) => ({
                id: p.cat.id,
                name: p.cat.name,
                count: p.media.length
              }))}
              activeCategoryId={effectiveSectionActiveId}
              displayMode={publicCategoryMode}
              isDarkTheme={themeVars.isDark}
              standalone={!hasVisibleFaces}
              onSelectCategory={handleSelectPublicCategory}
            />
          ) : null;

          const openLightboxForUrl = (targetUrl: string, fallbackIndex: number) => {
            const originalIndex = (collection.media || []).indexOf(targetUrl);
            setLightboxIndex(originalIndex >= 0 ? originalIndex : fallbackIndex);
          };

          const galleryVideos = Array.isArray(collection?.galleryVideos) ? collection.galleryVideos : [];
          const isVideosOnlyMode = collection?.videoGalleryMode === 'videos_only';
          const videoHudConfig = resolveVideoPlayingHudConfig(collection);
          const partitionedVideos = groupGalleryVideosByPlacement(
            galleryVideos,
            collection,
            populatedCategories[0]?.cat?.id || null
          );

          let renderedVideoHeaderOnce = false;
          const renderVideoBlock = (
            subsetVideos: GalleryVideoItem[],
            keySuffix = 'main'
          ) => {
            if (!isVideosOnlyMode && subsetVideos.length === 0) return null;
            const showHeader = !renderedVideoHeaderOnce;
            renderedVideoHeaderOnce = true;
            return (
              <div key={`video-block-${keySuffix}`} className={isVideosOnlyMode ? 'my-4' : 'my-10 sm:my-14'}>
                <VideoGallerySection
                  videos={subsetVideos}
                  layoutStyle={collection?.videoLayoutStyle}
                  playerStyle={collection?.videoPlayerStyle}
                  buttonColor={collection?.videoPlayerButtonColor}
                  orientation={collection?.videoOrientation === 'vertical' ? 'vertical' : 'horizontal'}
                  sectionTitle={showHeader ? collection?.videoSectionTitle : undefined}
                  sectionSubtitle={showHeader ? collection?.videoSectionSubtitle : undefined}
                  isDarkTheme={themeVars.isDark}
                  fullWidthGrid={collection?.gridWidth === 'full'}
                  mode={isVideosOnlyMode ? 'videos_only' : 'integrated'}
                  hudConfig={videoHudConfig}
                />
              </div>
            );
          };

          if (isVideosOnlyMode) {
            return renderVideoBlock(galleryVideos, 'videos-only');
          }

          return (
            <>
              {!editorialHeaderEnabled && !isFaceSearchActive && hasVisibleFaces && faceIndex ? (
                <GalleryFaceSearchBar
                  faceIndex={faceIndex}
                  selectedClusterIds={selectedFaceIds}
                  isDarkTheme={themeVars.isDark}
                  onOpenDrawer={() => setFaceDrawerOpen(true)}
                  onQuickClear={() => {
                    setSelectedFaceIds([]);
                    setFaceSearchKeyword('');
                  }}
                  extraRightContent={categoryNavElement}
                />
              ) : !editorialHeaderEnabled && !isFaceSearchActive && categoryNavElement ? (
                categoryNavElement
              ) : null}

              {partitionedVideos.top.length > 0 && renderVideoBlock(partitionedVideos.top, 'top')}

              {isFaceSearchActive && faceIndex && (
                <GalleryFaceResultsHeader
                  faceIndex={faceIndex}
                  selectedClusterIds={selectedFaceIds}
                  keyword={faceSearchKeyword}
                  matchMode={faceMatchMode}
                  resultCount={displayedGalleryMedia.length}
                  isDarkTheme={themeVars.isDark}
                  canSelectAll={canSelectFiltered}
                  allResultsSelected={allResultsSelected}
                  onClearAll={() => {
                    setSelectedFaceIds([]);
                    setFaceSearchKeyword('');
                    setFaceMatchMode('all');
                  }}
                  onOpenDrawer={() => setFaceDrawerOpen(true)}
                  onRemoveCluster={(cid) =>
                    setSelectedFaceIds((prev) => prev.filter((id) => id !== cid))
                  }
                  onChangeKeyword={(val) => setFaceSearchKeyword(val)}
                  onChangeMatchMode={(mode) => setFaceMatchMode(mode)}
                  onToggleSelectAll={handleToggleSelectAllFiltered}
                />
              )}

              {isFaceSearchActive && displayedGalleryMedia.length === 0 ? (
                <div
                  className={`py-20 px-6 text-center rounded-3xl border border-dashed my-4 ${
                    themeVars.isDark
                      ? 'border-white/15 bg-white/[0.03] text-white/80'
                      : 'border-zinc-200 bg-zinc-50/70 text-zinc-700'
                  }`}
                >
                  <ScanFace className="w-10 h-10 mx-auto mb-3 opacity-40" />
                  <p className="text-base font-medium mb-1.5">
                    Nenhuma foto encontrada com essa combinação
                  </p>
                  <p className="text-xs opacity-65 max-w-md mx-auto mb-6">
                    {selectedFaceIds.length >= 2 && faceMatchMode === 'all'
                      ? 'Não há fotos em que todas as pessoas selecionadas apareçam juntas no mesmo clique. Você pode alternar para "Qualquer uma" ou ajustar a seleção.'
                      : 'Tente alterar os rostos selecionados ou limpar a palavra-chave.'}
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    {selectedFaceIds.length >= 2 && faceMatchMode === 'all' && (
                      <button
                        type="button"
                        onClick={() => setFaceMatchMode('any')}
                        className={`px-5 py-2.5 rounded-full text-xs font-medium cursor-pointer transition-colors ${
                          themeVars.isDark
                            ? 'bg-white text-zinc-900 hover:bg-zinc-200'
                            : 'bg-zinc-900 text-white hover:bg-black'
                        }`}
                      >
                        Mostrar fotos com qualquer uma delas
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setFaceDrawerOpen(true)}
                      className={`px-5 py-2.5 rounded-full text-xs font-medium border cursor-pointer transition-colors ${
                        themeVars.isDark
                          ? 'border-white/25 text-white hover:bg-white/10'
                          : 'border-zinc-300 text-zinc-700 hover:border-zinc-900'
                      }`}
                    >
                      Editar busca
                    </button>
                  </div>
                </div>
              ) : !isFaceSearchActive && hasPublicCategories && publicCategoryMode === 'sections' ? (() => {
                let runningPhotoCount = 0;
                const placedCountGroups = new Set<number>();
                const placedCategories = new Set<string>();
                const remainingCountVideos: GalleryVideoItem[] = [];

                return (
                  <div className="space-y-14 sm:space-y-20">
                    {populatedCategories.map(({ cat, media: catMedia }, catIdx) => {
                      runningPhotoCount += catMedia.length;
                      const isLastCategory = catIdx === populatedCategories.length - 1;
                      const videosAfterThisCat: GalleryVideoItem[] = [];

                      const catAssigned = partitionedVideos.afterCategoryMap[cat.id];
                      if (catAssigned && catAssigned.length > 0) {
                        placedCategories.add(cat.id);
                        videosAfterThisCat.push(...catAssigned);
                      }

                      partitionedVideos.afterCountGroups.forEach((grp) => {
                        if (
                          !placedCountGroups.has(grp.count) &&
                          (runningPhotoCount >= grp.count || isLastCategory)
                        ) {
                          placedCountGroups.add(grp.count);
                          videosAfterThisCat.push(...grp.videos);
                        }
                      });

                      if (isLastCategory) {
                        Object.entries(partitionedVideos.afterCategoryMap).forEach(([cid, vids]) => {
                          if (!placedCategories.has(cid)) {
                            placedCategories.add(cid);
                            remainingCountVideos.push(...vids);
                          }
                        });
                      }

                      return (
                        <React.Fragment key={cat.id}>
                          <section
                            id={`gallery-cat-${cat.id}`}
                            data-category-id={cat.id}
                            className="scroll-mt-24"
                          >
                            {cat.bannerImage ? (
                              <GalleryCategoryBanner
                                category={cat}
                                collection={collection}
                                isPriority={catIdx === 0}
                                pageBgColor={themeVars.bg}
                                className="mb-5 sm:mb-7"
                              />
                            ) : (
                              <div className="flex items-center justify-between gap-4 mb-5 sm:mb-7 pb-3 border-b border-current/10">
                                <h3 className="text-sm sm:text-base font-medium tracking-[0.18em] uppercase opacity-90">
                                  {cat.name}
                                </h3>
                                <span className="text-[11px] opacity-45 tabular-nums whitespace-nowrap">
                                  {catMedia.length} {catMedia.length === 1 ? 'foto' : 'fotos'}
                                </span>
                              </div>
                            )}
                            <GalleryGrid
                              collection={collection}
                              media={catMedia}
                              photobookSelection={photobookSelection}
                              togglePhotobookSelection={togglePhotobookSelection}
                              clientEmail={clientEmail}
                              onImageClick={(index) => openLightboxForUrl(catMedia[index], index)}
                            />
                          </section>
                          {videosAfterThisCat.length > 0 &&
                            renderVideoBlock(videosAfterThisCat, `sec-${cat.id}`)}
                          {isLastCategory &&
                            remainingCountVideos.length > 0 &&
                            renderVideoBlock(remainingCountVideos, 'sec-fallback')}
                        </React.Fragment>
                      );
                    })}

                    {uncategorizedPublicMedia.length > 0 && (
                      <section className="scroll-mt-24">
                        <div className="flex items-center justify-between gap-4 mb-5 sm:mb-7 pb-3 border-b border-current/10">
                          <h3 className="text-sm sm:text-base font-medium tracking-[0.18em] uppercase opacity-75">
                            Outras fotos
                          </h3>
                          <span className="text-[11px] opacity-45 tabular-nums whitespace-nowrap">
                            {uncategorizedPublicMedia.length}{' '}
                            {uncategorizedPublicMedia.length === 1 ? 'foto' : 'fotos'}
                          </span>
                        </div>
                        <GalleryGrid
                          collection={collection}
                          media={uncategorizedPublicMedia}
                          photobookSelection={photobookSelection}
                          togglePhotobookSelection={togglePhotobookSelection}
                          clientEmail={clientEmail}
                          onImageClick={(index) =>
                            openLightboxForUrl(uncategorizedPublicMedia[index], index)
                          }
                        />
                      </section>
                    )}
                  </div>
                );
              })() : (() => {
                const activeFilteredCategory =
                  !isFaceSearchActive &&
                  hasPublicCategories &&
                  publicCategoryMode === 'filter' &&
                  effectiveSectionActiveId
                    ? populatedCategories.find((p) => p.cat.id === effectiveSectionActiveId)?.cat || null
                    : null;

                // Build multi-breakpoint flat segments when photos are interleaved with videos at custom counts
                const flatSegments: {
                  offset: number;
                  media: string[];
                  videosAfter: GalleryVideoItem[];
                  key: string;
                }[] = [];

                if (!isFaceSearchActive && displayedGalleryMedia.length > 0) {
                  const totalLen = displayedGalleryMedia.length;
                  const bucketByIdx = new Map<number, GalleryVideoItem[]>();

                  partitionedVideos.afterCountGroups.forEach((grp) => {
                    const splitAt = Math.max(1, Math.min(grp.count, totalLen));
                    const existing = bucketByIdx.get(splitAt) || [];
                    existing.push(...grp.videos);
                    bucketByIdx.set(splitAt, existing);
                  });

                  const activeCatVideos = activeFilteredCategory
                    ? partitionedVideos.afterCategoryMap[activeFilteredCategory.id] || []
                    : Object.values(partitionedVideos.afterCategoryMap).flat();
                  if (activeCatVideos.length > 0) {
                    const existing = bucketByIdx.get(totalLen) || [];
                    existing.push(...activeCatVideos);
                    bucketByIdx.set(totalLen, existing);
                  }

                  const sortedBreaks = Array.from(bucketByIdx.keys()).sort((a, b) => a - b);
                  let cursor = 0;
                  for (const brk of sortedBreaks) {
                    const slice = displayedGalleryMedia.slice(cursor, brk);
                    flatSegments.push({
                      offset: cursor,
                      media: slice,
                      videosAfter: bucketByIdx.get(brk) || [],
                      key: `seg-${cursor}-${brk}`,
                    });
                    cursor = brk;
                  }
                  if (cursor < totalLen) {
                    flatSegments.push({
                      offset: cursor,
                      media: displayedGalleryMedia.slice(cursor),
                      videosAfter: [],
                      key: `seg-${cursor}-end`,
                    });
                  }
                  if (flatSegments.length === 0) {
                    flatSegments.push({
                      offset: 0,
                      media: displayedGalleryMedia,
                      videosAfter: [],
                      key: 'seg-all',
                    });
                  }
                } else {
                  flatSegments.push({
                    offset: 0,
                    media: displayedGalleryMedia,
                    videosAfter: [],
                    key: 'seg-default',
                  });
                }

                return (
                  <>
                    {activeFilteredCategory?.bannerImage && (
                      <GalleryCategoryBanner
                        category={activeFilteredCategory}
                        collection={collection}
                        isPriority={true}
                        pageBgColor={themeVars.bg}
                        className="mb-5 sm:mb-7"
                      />
                    )}
                    {flatSegments.map((seg, sIdx) => (
                      <React.Fragment key={seg.key}>
                        {seg.media.length > 0 && (
                          <div className={sIdx > 0 ? 'mt-4' : ''}>
                            <GalleryGrid
                              collection={collection}
                              media={seg.media}
                              photobookSelection={photobookSelection}
                              togglePhotobookSelection={togglePhotobookSelection}
                              clientEmail={clientEmail}
                              onImageClick={(index) =>
                                openLightboxForUrl(seg.media[index], seg.offset + index)
                              }
                            />
                          </div>
                        )}
                        {seg.videosAfter.length > 0 &&
                          renderVideoBlock(seg.videosAfter, `mid-${seg.key}`)}
                      </React.Fragment>
                    ))}
                  </>
                );
              })()}

              {partitionedVideos.bottom.length > 0 &&
                renderVideoBlock(partitionedVideos.bottom, 'bottom')}

              {hasVisibleFaces && faceIndex && (
                <GalleryFaceSearchDrawer
                  isOpen={faceDrawerOpen}
                  faceIndex={faceIndex}
                  allMedia={baseGalleryMedia}
                  mediaMetadata={collection.mediaMetadata}
                  appliedClusterIds={selectedFaceIds}
                  appliedKeyword={faceSearchKeyword}
                  appliedMatchMode={faceMatchMode}
                  onClose={() => setFaceDrawerOpen(false)}
                  onApplySearch={({ clusterIds, keyword, matchMode }) => {
                    setSelectedFaceIds(clusterIds);
                    setFaceSearchKeyword(keyword);
                    setFaceMatchMode(matchMode);
                    setFaceDrawerOpen(false);
                  }}
                />
              )}
            </>
          );
        })()}
      </div>

      {lightboxIndex !== null && collection.media && (
        <div className="fixed inset-0 z-[100] bg-black animate-in fade-in duration-300 flex items-center justify-center p-4">
          <div className="absolute top-6 right-6 flex items-center gap-4 z-50">
            {collection.storeEnabled && (
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  togglePhotobookSelection(collection.media[lightboxIndex]);
                }}
                className={`p-3 rounded-full transition-all backdrop-blur-md flex items-center gap-2 ${
                  photobookSelection.includes(collection.media[lightboxIndex])
                    ? 'bg-[#D05634] text-white shadow-lg scale-105'
                    : 'bg-white/10 hover:bg-white/20 text-white'
                }`}
              >
                <Store className={`w-6 h-6 ${photobookSelection.includes(collection.media[lightboxIndex]) ? 'fill-white' : ''}`} />
                <span className="text-xs font-bold uppercase tracking-wider pr-1">
                  {photobookSelection.includes(collection.media[lightboxIndex]) ? 'Selecionada' : 'Selecionar'}
                </span>
              </button>
            )}
            {!collection.storeEnabled && Boolean(collection.albumEnabled) && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  togglePhotobookSelection(collection.media[lightboxIndex]);
                }}
                className={`p-3 rounded-full transition-all backdrop-blur-md flex items-center gap-2 cursor-pointer ${
                  photobookSelection.includes(collection.media[lightboxIndex])
                    ? 'bg-[#D05634] text-white shadow-lg scale-105'
                    : 'bg-white/10 hover:bg-white/20 text-white'
                }`}
                title={
                  photobookSelection.includes(collection.media[lightboxIndex])
                    ? 'Remover do Álbum'
                    : 'Adicionar ao Álbum'
                }
              >
                <BookOpen className="w-5 h-5" />
                <span className="text-xs font-bold uppercase tracking-wider pr-1">
                  {photobookSelection.includes(collection.media[lightboxIndex])
                    ? 'No Álbum'
                    : 'Adicionar ao Álbum'}
                </span>
              </button>
            )}
            {((!collection.storeEnabled && collection.allowDownload !== false) || (collection.storeEnabled && downloadedIndices.includes(lightboxIndex))) && (
              <button 
                 type="button"
                 disabled={isDownloadingSingle}
                 onClick={async (e) => {
                   e.stopPropagation();
                   if (isDownloadingSingle) return;

                   if (collection.downloadPinEnabled) {
                     const pin = prompt('Digite o PIN de download:');
                     if (pin !== collection.downloadPin) {
                       alert('PIN incorreto!');
                       return;
                     }
                   }

                   const currentUrl = collection.media[lightboxIndex];
                   const itemIsVideo = isVideoUrl(currentUrl, collection.mediaMetadata);
                   const metaItem = Array.isArray(collection.mediaMetadata)
                     ? collection.mediaMetadata.find((m: any) => m?.url === currentUrl)
                     : null;
                   const fileName =
                     metaItem?.name ||
                     getFilenameFromUrl(currentUrl, itemIsVideo ? 'video' : 'foto', lightboxIndex);

                   try {
                     const result = await downloadMediaToDevice({
                       url: currentUrl,
                       fileName,
                       metadata: collection.mediaMetadata,
                       askDirectory: true,
                       clientEmail,
                       onDownloadStart: () => setIsDownloadingSingle(true),
                     });

                     if (result.status === 'saved-directory' || result.status === 'saved-file') {
                       setSingleDownloadNotice('Salvo na pasta selecionada!');
                       setTimeout(() => setSingleDownloadNotice(null), 3000);
                     } else if (result.status === 'downloaded') {
                       setSingleDownloadNotice('Download concluído!');
                       setTimeout(() => setSingleDownloadNotice(null), 3000);
                     }
                   } catch (err) {
                     console.error('Erro ao baixar mídia em tela cheia:', err);
                     setSingleDownloadNotice('Erro ao baixar o arquivo.');
                     setTimeout(() => setSingleDownloadNotice(null), 3000);
                   } finally {
                     setIsDownloadingSingle(false);
                   }
                 }}
                 className="p-3 bg-white/10 hover:bg-white/20 text-white rounded-full transition-colors backdrop-blur-md cursor-pointer disabled:opacity-60"
                 title="Baixar foto"
              >
                {isDownloadingSingle ? (
                  <Loader2 className="w-6 h-6 animate-spin" />
                ) : (
                  <Download className="w-6 h-6" />
                )}
              </button>
            )}
            {singleDownloadNotice && (
              <div className="px-3.5 py-2 rounded-full bg-black/80 border border-white/15 text-white text-xs font-medium backdrop-blur-md">
                {singleDownloadNotice}
              </div>
            )}
            <button 
              onClick={() => setLightboxIndex(null)}
              className="p-3 bg-white/10 hover:bg-white/20 text-white rounded-full transition-colors backdrop-blur-md"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          <button 
            onClick={(e) => {
              e.stopPropagation();
              setLightboxIndex(prev => (prev! - 1 + collection.media.length) % collection.media.length);
            }}
            className="absolute left-4 md:left-8 p-4 bg-white/10 hover:bg-white/20 text-white rounded-full transition-all active:scale-90 z-50 backdrop-blur-sm"
          >
            <ChevronLeft className="w-8 h-8 md:w-10 md:h-10" />
          </button>

          <div 
            className="relative w-full h-full flex items-center justify-center select-none cursor-default"
            onClick={() => setLightboxIndex(null)}
          >
            {isVideoUrl(collection.media[lightboxIndex], collection?.mediaMetadata) ? (
              <video
                key={collection.media[lightboxIndex]}
                src={collection.media[lightboxIndex]}
                poster={getMediaThumbnailUrl(collection.media[lightboxIndex], collection) || undefined}
                controls
                autoPlay
                playsInline
                controlsList={collection?.allowDownload === false || effectiveAntiPrint ? 'nodownload' : undefined}
                disablePictureInPicture={effectiveAntiPrint}
                onContextMenu={(e) => {
                  if (effectiveAntiPrint) e.preventDefault();
                }}
                onClick={(e) => e.stopPropagation()}
                className="protected-photo-surface max-w-full max-h-[85vh] w-auto rounded-lg shadow-2xl bg-black outline-none"
              />
            ) : effectiveAntiPrint || collection?.storeEnabled || String(collection.media[lightboxIndex] || '').startsWith('/api/media-vault/') ? (
              <div
                onClick={(e) => e.stopPropagation()}
                onContextMenu={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
                className="protected-photo-surface w-full max-w-5xl h-[82vh] flex items-center justify-center p-2"
              >
                <SecureCanvasViewer
                  imageIndex={lightboxIndex}
                  url={collection.media[lightboxIndex]}
                  clientEmail={clientEmail || 'anon@anon.com'}
                  clientName={localStorage.getItem(`client_name_${collection.id}`) || clientEmail?.split('@')[0] || 'Cliente'}
                  sessionId={sessionId}
                  sessionSecret={sessionSecret}
                  expires={lightboxSignedToken?.expires ?? Date.now() + 12 * 60 * 60 * 1000}
                  signature={lightboxSignedToken?.signature ?? ''}
                  antiPrintEnabled={effectiveAntiPrint}
                  collectionId={collection.id}
                  isPurchased={downloadedIndices.includes(lightboxIndex)}
                  collection={collection}
                  watermarkVariant="lightbox"
                  fillMode="contain"
                  aspectRatioClass="w-full h-full"
                />
              </div>
            ) : (
              <Blur50RevealLayer
                enabled={!downloadedIndices.includes(lightboxIndex) && isBlur50EnabledForCollection(collection)}
                orientation={getEffectiveBlur50Orientation(collection)}
                variant="lightbox"
                onClick={(e) => e.stopPropagation()}
                onContextMenu={(e) => {
                  if (!downloadedIndices.includes(lightboxIndex) && (isWatermarkEnabledForCollection(collection) || isBlur50EnabledForCollection(collection))) {
                    e.preventDefault();
                  }
                }}
                className="protected-photo-surface relative inline-flex items-center justify-center max-w-full max-h-[90vh] overflow-hidden shadow-2xl rounded-sm"
              >
                {(() => {
                  const lbCandidates = getClientPreviewCandidateUrls(
                    collection.media[lightboxIndex],
                    collection,
                    1600
                  );
                  return (
                    <motion.img
                      key={lightboxIndex}
                      initial={{ opacity: 0, scale: 0.96 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.16 }}
                      src={lbCandidates[0] || collection.media[lightboxIndex]}
                      data-fb-idx="0"
                      onError={(e) => {
                        const imgEl = e.currentTarget as HTMLImageElement;
                        const cur = Number(imgEl.dataset.fbIdx || '0');
                        if (cur + 1 < lbCandidates.length) {
                          imgEl.dataset.fbIdx = String(cur + 1);
                          imgEl.src = lbCandidates[cur + 1];
                        }
                      }}
                      className="max-w-full max-h-[90vh] object-contain pointer-events-auto block"
                      draggable={false}
                      style={{ userSelect: 'none', WebkitUserSelect: 'none' }}
                      referrerPolicy="no-referrer"
                    />
                  );
                })()}
                <StockWatermarkOverlay
                  collection={collection}
                  isPurchased={downloadedIndices.includes(lightboxIndex)}
                  variant="lightbox"
                />
              </Blur50RevealLayer>
            )}
          </div>

          <button 
            onClick={(e) => {
              e.stopPropagation();
              setLightboxIndex(prev => (prev! + 1) % collection.media.length);
            }}
            className="absolute right-4 md:right-8 p-4 bg-white/10 hover:bg-white/20 text-white rounded-full transition-all active:scale-90 z-50 backdrop-blur-sm"
          >
            <ChevronRight className="w-8 h-8 md:w-10 md:h-10" />
          </button>

          <div className="absolute bottom-8 left-1/2 -translate-x-1/2 px-6 py-2 bg-white/10 backdrop-blur-md rounded-full text-white text-sm font-medium tracking-widest uppercase">
            {lightboxIndex + 1} / {collection.media.length}
          </div>
        </div>
      )}

      {isSlideshowOpen && Array.isArray(collection?.media) && collection.media.length > 0 && (
        <GallerySlideshow
          isOpen={isSlideshowOpen}
          initialIndex={slideshowInitialIndex}
          media={collection.media}
          collection={collection}
          isVideoUrl={isVideoUrl}
          getMediaThumbnailUrl={getMediaThumbnailUrl}
          resolveImageCandidates={(url, w) => getClientPreviewCandidateUrls(url, collection, w || 1600)}
          photobookSelection={photobookSelection}
          togglePhotobookSelection={
            Boolean(collection.storeEnabled) || Boolean(collection.albumEnabled)
              ? togglePhotobookSelection
              : undefined
          }
          allowDownload={collection.allowDownload !== false}
          downloadedIndices={downloadedIndices}
          isDownloadingSingle={isDownloadingSingle}
          onDownloadSingle={async (url, idx) => {
            if (isDownloadingSingle) return;
            const itemIsVideo = isVideoUrl(url, collection.mediaMetadata);
            const metaItem = Array.isArray(collection.mediaMetadata)
              ? collection.mediaMetadata.find((m: any) => m?.url === url)
              : null;
            const fileName =
              metaItem?.name || getFilenameFromUrl(url, itemIsVideo ? 'video' : 'foto', idx);
            try {
              await downloadMediaToDevice({
                url,
                fileName,
                metadata: collection.mediaMetadata,
                askDirectory: true,
                clientEmail,
                onDownloadStart: () => setIsDownloadingSingle(true),
              });
            } catch (err) {
              console.error('Erro ao baixar foto no slideshow:', err);
            } finally {
              setIsDownloadingSingle(false);
            }
          }}
          effectiveAntiPrint={effectiveAntiPrint}
          clientEmail={clientEmail || 'anon@anon.com'}
          sessionId={sessionId}
          sessionSecret={sessionSecret}
          accentColor={themeVars.primary || '#D05634'}
          themeVars={themeVars}
          onClose={() => setIsSlideshowOpen(false)}
        />
      )}

      {photobookSelection.length > 0 && (Boolean(collection.storeEnabled) || Boolean(collection.albumEnabled)) && (
        <div className="fixed bottom-0 left-0 right-0 bg-white/90 backdrop-blur-md border-t border-gray-200 p-4 flex justify-center z-40 shadow-[0_-10px_20px_-10px_rgba(0,0,0,0.1)]">
           <div className="max-w-7xl w-full px-4 flex flex-col md:flex-row justify-between items-center gap-4">
             <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full flex items-center justify-center font-bold" style={{ backgroundColor: `${themeVars.primary}20`, color: themeVars.primary }}>
                 {photobookSelection.length}
               </div>
               <div>
                  <p className="font-medium" style={{ color: themeVars.text }}>{photobookSelection.length === 1 ? 'imagem selecionada' : 'imagens selecionadas'}</p>
                   <p className="text-sm opacity-60" style={{ color: themeVars.text }}>
                    {collection.storeEnabled 
                      ? 'Selecione imagens para comprar.' 
                      : 'Selecione imagens para o fotolivro.'}
                    </p>
               </div>
             </div>
             <button 
               disabled={photobookSelection.length < 1}
               onClick={() => {
                 if (activeGalleryTab === 'album') {
                   setShowPhotobook(true);
                 } else if (collection.storeEnabled) {
                   setCartIsAlbum(false);
                   setShowCart(true);
                 } else {
                   setShowPhotobook(true);
                 }
               }}
               className="text-white px-8 py-3 rounded-md font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-colors w-full md:w-auto"
               style={{ backgroundColor: themeVars.primary }}
             >
               {activeGalleryTab === 'album' ? 'Ver Álbum' : collection.storeEnabled ? 'Ver Carrinho' : 'Ver fotolivro'}
             </button>
           </div>
        </div>
      )}

      {showPhotobook && (
        <PhotobookMockup 
          collection={collection} 
          images={photobookSelection} 
          isClientMode={true}
          onClose={() => setShowPhotobook(false)} 
          onFinish={() => {
            setShowPhotobook(false);
            setCartIsAlbum(true);
            setShowCart(true);
          }}
          onUpdateCollection={onUpdateCollection}
        />
      )}

      {showCart && (
        <StoreCartModal 
          images={photobookSelection} 
          collection={collection} 
          themeVars={themeVars}
          clientEmail={clientEmail}
          isAlbum={cartIsAlbum || activeGalleryTab === 'album'}
          onClose={() => setShowCart(false)}
          onUpdateCollection={onUpdateCollection}
        />
      )}

      {showIdentityModal && (
        <div className="fixed inset-0 bg-black/60 z-[2000] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl p-8 border border-gray-100 text-center animate-in zoom-in-95 duration-200" onClick={e => e.stopPropagation()}>
            <div className="w-14 h-14 bg-[#FFF0EB] text-[#D05634] rounded-2xl flex items-center justify-center mx-auto mb-6">
              <BookOpen className="w-7 h-7" />
            </div>
            <h2 className="text-xl font-bold text-gray-900 mb-2">Identifique-se para Continuar</h2>
            <p className="text-xs text-gray-400 mb-6 max-w-xs mx-auto leading-relaxed">
              Para salvar suas fotos selecionadas e enviá-las ao fotógrafo, por favor informe seu e-mail.
            </p>
            
            <form onSubmit={handleIdentifySubmit} className="space-y-4 text-left">
              <div>
                <label className="block text-[9px] font-black uppercase tracking-widest text-gray-400 mb-2 ml-1">E-mail</label>
                <input 
                  type="email" 
                  required
                  placeholder="seu@e-mail.com"
                  value={localInputEmail}
                  onChange={e => setLocalInputEmail(e.target.value)}
                  className="w-full px-5 py-4 bg-gray-50 border border-gray-100 focus:border-[#D05634] focus:bg-white rounded-2xl transition-all outline-none text-sm font-medium"
                />
              </div>

              <div>
                <label className="block text-[9px] font-black uppercase tracking-widest text-gray-400 mb-2 ml-1">Nome Completo (Opcional)</label>
                <input 
                  type="text" 
                  placeholder="Seu nome"
                  value={localInputName}
                  onChange={e => setLocalInputName(e.target.value)}
                  className="w-full px-5 py-4 bg-gray-50 border border-gray-100 focus:border-[#D05634] focus:bg-white rounded-2xl transition-all outline-none text-sm font-medium"
                />
              </div>

              {identityError && (
                <p className="text-red-500 text-xs font-semibold ml-1">{identityError}</p>
              )}

              <div className="flex gap-3 pt-2">
                <button 
                  type="button" 
                  onClick={() => {
                    setShowIdentityModal(false);
                    setPendingSelectionUrl(null);
                  }}
                  className="flex-1 py-4 bg-gray-50 hover:bg-gray-100 text-gray-500 rounded-2xl text-xs font-bold uppercase tracking-wider transition-all"
                >
                  Cancelar
                </button>
                <button 
                  type="submit" 
                  className="flex-1 py-4 text-white rounded-2xl text-xs font-bold uppercase tracking-wider transition-all hover:scale-[1.02] shadow-md hover:brightness-110"
                  style={{ backgroundColor: themeVars.primary }}
                >
                  Confirmar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}


const bc = new BroadcastChannel('frame_sync');

function AdminView({ 
  setActiveTab: setOuterActiveTab,
  user,
  isAdmin,
  hiddenNavMenus = ['ai-studio'],
  onUpdateHiddenNavMenus
}: { 
  setActiveTab?: (tab: string) => void;
  user?: any | null;
  isAdmin?: boolean;
  hiddenNavMenus?: string[];
  onUpdateHiddenNavMenus?: (nextHidden: string[]) => Promise<void>;
}) {
  const [activeTab, setActiveTab] = useState<'usuarios' | 'sites' | 'armazenamento' | 'planos' | 'menus'>('usuarios');
  const [usersList, setUsersList] = useState<any[]>([]);
  const [allCollections, setAllCollections] = useState<any[]>([]);
  const [allSites, setAllSites] = useState<any[]>([]);
  const [copiedSiteId, setCopiedSiteId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [siteSearchTerm, setSiteSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState('all');
  const [editingUser, setEditingUser] = useState<any | null>(null);
  const [addDaysInput, setAddDaysInput] = useState<string>('30');
  const [daysAddedFeedback, setDaysAddedFeedback] = useState<string | null>(null);
  const [isSyncingEditingUser, setIsSyncingEditingUser] = useState(false);
  const [r2Status, setR2Status] = useState<any>(null);
  const [settings, setSettings] = useState<any>({
    defaultTrialDays: 0,
    defaultInitialPlan: "Basic (3 GB)",
    hiddenNavMenus: ["ai-studio"]
  });
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [saveSettingsSuccess, setSaveSettingsSuccess] = useState(false);
  const [isSavingMenus, setIsSavingMenus] = useState(false);
  const [menusSavedFeedback, setMenusSavedFeedback] = useState<string | null>(null);

  const ADMIN_NAV_MENU_ITEMS = [
    {
      id: 'inicio',
      label: 'INÍCIO',
      description: 'Página inicial de boas-vindas e visão geral da plataforma.'
    },
    {
      id: 'planos',
      label: 'PLANOS',
      description: 'Página pública de planos, cotas de armazenamento e preços.'
    },
    {
      id: 'colecoes',
      label: 'COLEÇÕES',
      description: 'Gerenciador de galerias e entrega de fotos para clientes.'
    },
    {
      id: 'ai-studio',
      label: 'ESTÚDIO IA',
      description: 'Ferramenta de curadoria e tratamento com Inteligência Artificial.'
    },
    {
      id: 'site',
      label: 'SITE',
      description: 'Construtor de sites profissionais e portfólios para fotógrafos.'
    },
    {
      id: 'link-bio',
      label: 'LINK NA BIO',
      description: 'Criador de página Link na Bio personalizada para Instagram e redes sociais.'
    }
  ];

  const handleToggleNavMenu = async (menuId: string) => {
    const current = Array.isArray(hiddenNavMenus) ? hiddenNavMenus : [];
    const isCurrentlyHidden = current.includes(menuId);
    const nextHidden = isCurrentlyHidden
      ? current.filter((id) => id !== menuId)
      : [...current, menuId];

    setIsSavingMenus(true);
    setMenusSavedFeedback(null);
    try {
      if (onUpdateHiddenNavMenus) {
        await onUpdateHiddenNavMenus(nextHidden);
      } else {
        await fetch('/api/settings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ hiddenNavMenus: nextHidden })
        });
      }
      setSettings((prev: any) => ({ ...prev, hiddenNavMenus: nextHidden }));
      const itemLabel = ADMIN_NAV_MENU_ITEMS.find((m) => m.id === menuId)?.label || menuId;
      setMenusSavedFeedback(
        isCurrentlyHidden
          ? `Menu "${itemLabel}" agora está visível na barra superior.`
          : `Menu "${itemLabel}" foi ocultado da barra superior.`
      );
      setTimeout(() => setMenusSavedFeedback(null), 3500);
    } catch (err) {
      console.error('Error toggling menu visibility:', err);
    } finally {
      setIsSavingMenus(false);
    }
  };

  const getPublicSiteUrl = (site: any): string => {
    if (!site) return '';
    if (site.customDomain) {
      const clean = site.customDomain.replace(/^https?:\/\//, '').trim();
      return `https://${clean}`;
    }
    const slug = site.slug || site.id || 'default';
    const host = typeof window !== 'undefined' ? window.location.host : '';
    const protocol = typeof window !== 'undefined' ? window.location.protocol : 'https:';
    return `${protocol}//${host}/${slug}`;
  };

  // Fetch real users, collections and sites for Admin
  const loadAdminData = async () => {
    setIsLoading(true);
    try {
      const [usersRes, collsRes, healthRes, settingsRes, sitesRes] = await Promise.all([
        fetch('/api/users'),
        fetch('/api/collections'),
        fetch('/api/health'),
        fetch('/api/settings'),
        fetch('/api/sites')
      ]);

      if (usersRes.ok) {
        const users = await usersRes.json();
        setUsersList(Array.isArray(users) ? users : []);
      }
      if (collsRes.ok) {
        const colls = await collsRes.json();
        setAllCollections(Array.isArray(colls) ? colls : []);
      }
      if (sitesRes.ok) {
        const sites = await sitesRes.json();
        setAllSites(Array.isArray(sites) ? sites : []);
      }
      if (healthRes.ok) {
        const health = await healthRes.json();
        setR2Status(health);
      }
      if (settingsRes.ok) {
        const sett = await settingsRes.json();
        setSettings(sett);
      }
    } catch (err) {
      console.error("Error loading admin data:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isAdmin) {
      loadAdminData();
    }
  }, [isAdmin]);

  if (!isAdmin) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-8 text-center max-w-lg mx-auto">
        <div className="w-20 h-20 bg-red-50 text-red-500 rounded-3xl flex items-center justify-center mb-6 shadow-sm">
          <ShieldAlert className="w-10 h-10" />
        </div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Acesso Restrito</h1>
        <p className="text-gray-500 text-sm mb-8 leading-relaxed">
          Esta área é exclusiva para administradores da plataforma com permissões avançadas de gerenciamento.
        </p>
        <button 
          onClick={() => setOuterActiveTab ? setOuterActiveTab('colecoes') : undefined}
          className="bg-[#D05634] text-white px-8 py-3.5 rounded-2xl font-bold text-sm hover:bg-[#b84a2b] transition-all shadow-md active:scale-95"
        >
          Voltar para Minhas Coleções
        </button>
      </div>
    );
  }

  // Calculate platform totals
  const totalPlatformBytes = allCollections.reduce((acc, c) => acc + getCollectionStorageBytes(c), 0);
  const totalPlatformMB = totalPlatformBytes / (1024 * 1024);
  const totalPlatformGB = totalPlatformBytes / (1024 * 1024 * 1024);
  const formattedPlatformStorage = totalPlatformGB >= 1 ? `${totalPlatformGB.toFixed(2)} GB` : `${totalPlatformMB.toFixed(1)} MB`;

  // Compute storage and sites for each user
  const enrichedUsers = usersList.map(u => {
    const uEmail = (u.email || '').toLowerCase().trim();
    const uId = (u.uid || '').toLowerCase().trim();

    const userColls = allCollections.filter(c => 
      (c.ownerId && c.ownerId.toLowerCase() === uId) || 
      (uEmail && c.ownerEmail && c.ownerEmail.toLowerCase() === uEmail)
    );

    const userSites = allSites.filter(s => 
      (s.ownerId && s.ownerId.toLowerCase() === uId) || 
      (uEmail && (
        (s.ownerEmail && s.ownerEmail.toLowerCase() === uEmail) || 
        (s.contactEmail && s.contactEmail.toLowerCase() === uEmail)
      ))
    );

    const storage = calculateUserStorage(userColls, u);
    return {
      ...u,
      collectionsCount: userColls.length,
      sites: userSites,
      primarySite: userSites[0] || null,
      storage
    };
  });

  // Filter users
  const filteredUsers = enrichedUsers.filter(u => {
    const matchesSearch = 
      (u.displayName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (u.email || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || (statusFilter === 'active' ? u.status !== 'Inativo' : u.status === 'Inativo');
    const matchesRole = roleFilter === 'all' || (roleFilter === 'admin' ? u.role === 'admin' : u.role !== 'admin');
    return matchesSearch && matchesStatus && matchesRole;
  });

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingSettings(true);
    setSaveSettingsSuccess(false);
    try {
      const response = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings)
      });
      if (response.ok) {
        const updated = await response.json();
        setSettings(updated);
        setSaveSettingsSuccess(true);
        setTimeout(() => setSaveSettingsSuccess(false), 3000);
      }
    } catch (err) {
      console.error("Error saving settings:", err);
      alert("Erro ao salvar as configurações.");
    } finally {
      setIsSavingSettings(false);
    }
  };

  const handleAddDays = (days: number) => {
    if (!editingUser || isNaN(days) || days <= 0) return;
    const currentExp = getUserExpirationDate(editingUser).getTime();
    const baseTime = currentExp > Date.now() ? currentExp : Date.now();
    const newExpDate = new Date(baseTime + days * 24 * 60 * 60 * 1000);
    const remaining = Math.max(1, Math.ceil((newExpDate.getTime() - Date.now()) / (24 * 60 * 60 * 1000)));

    setEditingUser((prev: any) => ({
      ...prev,
      standaloneExpiresAt: newExpDate.toISOString(),
      expiresAt: newExpDate.toISOString(),
      trialDays: remaining,
      status: 'Ativo'
    }));

    setDaysAddedFeedback(`+${days} ${days === 1 ? 'dia adicionado' : 'dias adicionados'} (acesso direto)! Válido até ${newExpDate.toLocaleDateString('pt-BR')}`);
    setTimeout(() => setDaysAddedFeedback(null), 3500);
  };

  const handleAddExtraStorage = (extraGB: number) => {
    if (!editingUser || isNaN(extraGB) || extraGB <= 0) return;
    const currentLimit = Math.max(3, Number(editingUser.storageLimitGB || 3));
    const nextLimit = currentLimit + extraGB;
    const baseGB = Math.max(3, Number(editingUser.baseStorageGB || 3));
    const nextExtra = Math.max(0, nextLimit - baseGB);
    setEditingUser((prev: any) => ({
      ...prev,
      baseStorageGB: baseGB,
      extraStorageGB: nextExtra,
      storageLimitGB: nextLimit,
      storagePlanName: `Basic (${baseGB} GB) + ${nextExtra} GB`,
      planName: `Basic (${baseGB} GB) + ${nextExtra} GB`,
    }));
  };

  const handleSyncEditingUserFramePro = async () => {
    if (!editingUser) return;
    setIsSyncingEditingUser(true);
    try {
      const adminEmail = (user?.email || '').toLowerCase().trim();
      const res = await fetch(`/api/users/${encodeURIComponent(editingUser.uid)}/sync-framepro`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(adminEmail ? { 'x-user-email': adminEmail } : {}),
          ...(user?.uid ? { 'x-user-id': user.uid } : {}),
        },
        body: JSON.stringify({ email: editingUser.email }),
      });
      const payload = await res.json().catch(() => ({}));
      if (res.ok && payload?.user) {
        setEditingUser((prev: any) => (prev ? { ...prev, ...payload.user } : payload.user));
        setUsersList(prev => prev.map(u => u.uid === payload.user.uid ? { ...u, ...payload.user } : u));
        setDaysAddedFeedback(
          payload.synced
            ? `Sincronizado com FramePro! Restam ${getUserDaysRemaining(payload.user)} dias.`
            : 'FramePro consultado, mas sem nova data retornada no momento.'
        );
      } else {
        setDaysAddedFeedback(payload?.error || 'Não foi possível consultar o FramePro agora.');
      }
      setTimeout(() => setDaysAddedFeedback(null), 4000);
    } catch {
      setDaysAddedFeedback('Erro de conexão ao consultar o FramePro.');
      setTimeout(() => setDaysAddedFeedback(null), 4000);
    } finally {
      setIsSyncingEditingUser(false);
    }
  };

  const handleSetExactExpirationDate = (dateString: string) => {
    if (!editingUser || !dateString) return;
    const chosen = new Date(dateString + 'T23:59:59');
    if (!isNaN(chosen.getTime())) {
      const remaining = Math.max(0, Math.ceil((chosen.getTime() - Date.now()) / (24 * 60 * 60 * 1000)));
      setEditingUser((prev: any) => ({
        ...prev,
        standaloneExpiresAt: chosen.toISOString(),
        expiresAt: chosen.toISOString(),
        trialDays: remaining,
        status: remaining > 0 ? 'Ativo' : 'Inativo'
      }));
    }
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;

    try {
      const adminEmail = (user?.email || '').toLowerCase().trim();
      const baseGB = Math.max(3, Number(editingUser.baseStorageGB || 3));
      const limitGB = Math.max(3, Number(editingUser.storageLimitGB || 3));
      const extraGB = Math.max(0, limitGB - baseGB);
      const storagePlanName = editingUser.storagePlanName || editingUser.planName || 'Basic (3 GB)';

      const response = await fetch(`/api/users/${editingUser.uid}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(adminEmail ? { 'x-user-email': adminEmail } : {}),
          ...(user?.uid ? { 'x-user-id': user.uid } : {}),
        },
        body: JSON.stringify({
          ...editingUser,
          baseStorageGB: baseGB,
          extraStorageGB: extraGB,
          storageLimitGB: limitGB,
          storagePlanName,
          planName: storagePlanName,
          trialDays: Number(editingUser.trialDays || 0),
          expiresAt: editingUser.expiresAt || null,
          standaloneExpiresAt: editingUser.standaloneExpiresAt || editingUser.expiresAt || null,
          frameProExpiresAt: editingUser.frameProExpiresAt || null,
          __explicitAdminToggle: true,
        })
      });

      if (response.ok) {
        const saved = await response.json();
        setUsersList(prev => prev.map(u => u.uid === saved.uid ? { ...u, ...saved } : u));
        setEditingUser(null);
      }
    } catch (err) {
      console.error("Error updating user:", err);
      alert("Erro ao salvar alterações do usuário.");
    }
  };

  const handleToggleAdminRole = async (targetUser: any) => {
    const newRole = targetUser.role === 'admin' ? 'user' : 'admin';
    const confirmMsg = newRole === 'admin' 
      ? `Tornar ${targetUser.displayName || targetUser.email} um Administrador?`
      : `Remover privilégios de Administrador de ${targetUser.displayName || targetUser.email}?`;
    
    if (!window.confirm(confirmMsg)) return;

    try {
      const adminEmail = (user?.email || '').toLowerCase().trim();
      const response = await fetch(`/api/users/${targetUser.uid}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(adminEmail ? { 'x-user-email': adminEmail } : {}),
          ...(user?.uid ? { 'x-user-id': user.uid } : {}),
        },
        body: JSON.stringify({
          ...targetUser,
          role: newRole,
          isAdmin: newRole === 'admin',
          __explicitAdminToggle: true,
        })
      });

      if (response.ok) {
        const updated = await response.json();
        setUsersList(prev => prev.map(u => u.uid === updated.uid ? { ...u, ...updated } : u));
      }
    } catch (err) {
      console.error("Error toggling role:", err);
    }
  };

  const exportCSV = () => {
    const headers = "UID,Nome,Email,Função,Plano,Limite_GB,Usado_MB,Usado_Percent,Status\n";
    const rows = enrichedUsers.map(u => 
      `"${u.uid}","${u.displayName || ''}","${u.email || ''}","${u.role || 'user'}","${u.planName || 'Luz'}","${u.storage.limitGB}","${u.storage.totalMB.toFixed(1)}","${u.storage.formattedPercent}","${u.status || 'Ativo'}"`
    ).join("\n");

    const blob = new Blob([headers + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `usuarios_frameplus_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="max-w-7xl mx-auto px-8 py-12">
      <div className="mb-10 flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-gray-100 pb-6">
        <div className="text-left">
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-bold text-gray-900 font-sans">Administração do Sistema</h1>
            <span className="bg-[#FFF0EB] text-[#D05634] text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider border border-[#D05634]/20">
              Super Admin
            </span>
          </div>
          <p className="text-gray-500 text-sm mt-1">Gerencie permissões, cotas de armazenamento e usuários da plataforma multitenant.</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={loadAdminData}
            className="flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-gray-50 border border-gray-200 text-gray-700 rounded-xl text-xs font-bold transition-all shadow-sm active:scale-95"
          >
            <RefreshCw className="w-3.5 h-3.5 text-gray-500" />
            Atualizar Dados
          </button>
          {setOuterActiveTab && (
            <button 
              onClick={() => setOuterActiveTab('configuracoes')}
              className="flex items-center gap-2 px-5 py-2.5 bg-[#FFF0EB] hover:bg-[#ffe6de] border border-[#D05634]/20 text-[#D05634] rounded-xl text-xs font-bold uppercase tracking-wider transition-all shadow-sm active:scale-95"
            >
              <Settings className="w-3.5 h-3.5" />
              Configurações
            </button>
          )}
        </div>
      </div>

      {/* Top Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
        <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#FFF0EB] text-[#D05634] flex items-center justify-center shrink-0">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs text-gray-500 font-medium">Usuários Registrados</div>
            <div className="text-2xl font-bold text-gray-900">{usersList.length}</div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
            <Globe className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs text-gray-500 font-medium">Sites Pro Ativos</div>
            <div className="text-2xl font-bold text-gray-900">{allSites.length}</div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-orange-50 text-orange-600 flex items-center justify-center shrink-0">
            <HardDrive className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs text-gray-500 font-medium">Armazenamento Usado</div>
            <div className="text-2xl font-bold text-gray-900">{formattedPlatformStorage}</div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Grid className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs text-gray-500 font-medium">Coleções Criadas</div>
            <div className="text-2xl font-bold text-gray-900">{allCollections.length}</div>
          </div>
        </div>
      </div>

      <div className="flex justify-center mb-10">
        <div className="inline-flex items-center p-1 bg-white border border-gray-200 rounded-xl shadow-sm">
          <button 
            onClick={() => setActiveTab('usuarios')}
            className={`flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-semibold transition-all ${
              activeTab === 'usuarios' 
                ? 'bg-[#D05634] text-white shadow-sm' 
                : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            <Users className="w-4 h-4" /> Usuários ({usersList.length})
          </button>
          <button 
            onClick={() => setActiveTab('sites')}
            className={`flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-semibold transition-all ${
              activeTab === 'sites' 
                ? 'bg-[#D05634] text-white shadow-sm' 
                : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            <Globe className="w-4 h-4" /> Sites Pro ({allSites.length})
          </button>
          <button 
            onClick={() => setActiveTab('armazenamento')}
            className={`flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-semibold transition-all ${
              activeTab === 'armazenamento' 
                ? 'bg-[#D05634] text-white shadow-sm' 
                : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            <HardDrive className="w-4 h-4" /> Armazenamento
          </button>
          <button 
            onClick={() => setActiveTab('planos')}
            className={`flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-semibold transition-all ${
              activeTab === 'planos' 
                ? 'bg-[#D05634] text-white shadow-sm' 
                : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            <Settings className="w-4 h-4" /> Planos
          </button>
          <button 
            onClick={() => setActiveTab('menus')}
            className={`flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-semibold transition-all ${
              activeTab === 'menus' 
                ? 'bg-[#D05634] text-white shadow-sm' 
                : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            <Layout className="w-4 h-4" /> Menus ({hiddenNavMenus.length} {hiddenNavMenus.length === 1 ? 'oculto' : 'ocultos'})
          </button>
        </div>
      </div>

      <div>
        {activeTab === 'usuarios' && (
          <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm">
            <div className="flex flex-col md:flex-row justify-between items-center gap-4 mb-6">
              <div className="relative flex-1 w-full max-w-sm">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input 
                  type="text" 
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  placeholder="Buscar por email ou nome..." 
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-10 pr-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#D05634]/20 focus:border-[#D05634]" 
                />
              </div>
              <div className="flex items-center gap-2 w-full md:w-auto overflow-x-auto pb-2 md:pb-0">
                <select 
                  value={statusFilter}
                  onChange={e => setStatusFilter(e.target.value)}
                  className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-[#D05634]"
                >
                  <option value="all">Todos os Status</option>
                  <option value="active">Apenas Ativos</option>
                  <option value="inactive">Apenas Inativos</option>
                </select>
                <select 
                  value={roleFilter}
                  onChange={e => setRoleFilter(e.target.value)}
                  className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-[#D05634]"
                >
                  <option value="all">Todas as Funções</option>
                  <option value="admin">Apenas Admins</option>
                  <option value="user">Apenas Usuários</option>
                </select>
                <button 
                  onClick={exportCSV}
                  className="flex items-center gap-2 text-sm font-semibold border border-gray-200 px-4 py-2.5 rounded-xl hover:bg-gray-50 whitespace-nowrap text-gray-700 active:scale-95 transition-all"
                >
                  <Download className="w-4 h-4" /> Exportar CSV
                </button>
              </div>
            </div>

            {isLoading ? (
              <div className="py-16 text-center text-gray-400">
                <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-[#D05634]" />
                <p className="text-sm">Carregando usuários e calculando consumo de armazenamento...</p>
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className="py-16 text-center text-gray-400">
                <Users className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                <p className="text-base font-bold text-gray-700">Nenhum usuário encontrado</p>
                <p className="text-xs text-gray-400 mt-1">Tente ajustar os termos da busca ou filtros.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-gray-500 border-b border-gray-100">
                      <th className="pb-3 font-medium whitespace-nowrap">Usuário</th>
                      <th className="pb-3 font-medium whitespace-nowrap min-w-[220px]">Site Pro do Usuário</th>
                      <th className="pb-3 font-medium whitespace-nowrap">Função</th>
                      <th className="pb-3 font-medium whitespace-nowrap">Plano</th>
                      <th className="pb-3 font-medium whitespace-nowrap min-w-[180px]">Armazenamento Consumido</th>
                      <th className="pb-3 font-medium whitespace-nowrap">Status</th>
                      <th className="pb-3 font-medium text-right whitespace-nowrap">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {filteredUsers.map((u, i) => (
                      <tr key={u.uid || i} className="group hover:bg-gray-50/80 transition-colors">
                        <td className="py-4 pr-4">
                          <div className="font-bold text-gray-900">{u.displayName || 'Sem nome informado'}</div>
                          <div className="text-gray-500 text-xs truncate max-w-xs">{u.email}</div>
                          <div className="text-[10px] text-gray-400 font-mono mt-0.5">{u.collectionsCount || 0} coleções</div>
                        </td>
                        <td className="py-4 pr-4">
                          {u.sites && u.sites.length > 0 ? (
                            <div className="space-y-1.5">
                              {u.sites.map((s: any, sIdx: number) => {
                                const siteUrl = getPublicSiteUrl(s);
                                const isCopied = copiedSiteId === s.id;
                                return (
                                  <div key={s.id || sIdx} className="flex items-center gap-1.5">
                                    <a
                                      href={siteUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FFF0EB] hover:bg-[#ffe4dc] border border-[#D05634]/20 text-[#D05634] text-xs font-bold transition-all truncate max-w-[240px]"
                                      title={`Abrir site ${s.photographerName || s.title || ''} em nova aba`}
                                    >
                                      <Globe className="w-3.5 h-3.5 shrink-0 text-[#D05634]" />
                                      <span className="truncate">{s.photographerName || s.title || 'Meu Site Pro'}</span>
                                      <ExternalLink className="w-3 h-3 shrink-0 opacity-70 ml-0.5" />
                                    </a>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        navigator.clipboard.writeText(siteUrl);
                                        setCopiedSiteId(s.id);
                                        setTimeout(() => setCopiedSiteId(null), 2000);
                                      }}
                                      className="p-1 rounded-md bg-gray-100 hover:bg-gray-200 text-gray-600 transition-colors shrink-0"
                                      title="Copiar link direto do site"
                                    >
                                      {isCopied ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] text-gray-400 bg-gray-50 px-2.5 py-1 rounded-lg border border-gray-100">
                              <Globe className="w-3 h-3 opacity-40" /> Sem site criado
                            </span>
                          )}
                        </td>
                        <td className="py-4 pr-4">
                          {u.role === 'admin' ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#FFF0EB] text-[#D05634] border border-[#D05634]/20">
                              <Shield className="w-3 h-3" /> Admin
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-gray-100 text-gray-600">
                              Fotógrafo
                            </span>
                          )}
                        </td>
                        <td className="py-4 pr-4">
                          <div className="font-medium text-gray-800 text-xs">{u.planName || 'Luz'}</div>
                          <div className="text-[11px] text-gray-400">Limite: {u.storage.formattedLimit}</div>
                          {(() => {
                            const days = getUserDaysRemaining(u);
                            const isExp = days <= 0;
                            return (
                              <div className="mt-1">
                                {u.role === 'admin' ? (
                                  <span className="inline-flex items-center gap-1 text-[10px] text-gray-400 font-medium">
                                    <Shield className="w-2.5 h-2.5 text-[#D05634]" /> Admin Ilimitado
                                  </span>
                                ) : (
                                  <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md ${
                                    isExp 
                                      ? 'bg-red-50 text-red-600 border border-red-200' 
                                      : days <= 3 
                                        ? 'bg-amber-50 text-amber-700 border border-amber-200' 
                                        : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  }`}>
                                    <Clock className="w-2.5 h-2.5" />
                                    {isExp ? `Expirado (${Math.abs(days)}d)` : `${days} ${days === 1 ? 'dia rest.' : 'dias rest.'}`}
                                  </span>
                                )}
                              </div>
                            );
                          })()}
                        </td>
                        <td className="py-4 pr-4">
                          <div className="flex items-center justify-between text-xs mb-1.5">
                            <span className="font-medium text-gray-700">
                              {u.storage.formattedUsed}
                            </span>
                            <span className={`font-bold ${u.storage.isOverLimit ? 'text-red-500' : 'text-gray-500'}`}>
                              {u.storage.formattedPercent}
                            </span>
                          </div>
                          <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                            <div 
                              className={`h-full rounded-full transition-all duration-500 ${
                                u.storage.isOverLimit ? 'bg-red-500' : 'bg-[#D05634]'
                              }`} 
                              style={{ width: `${Math.min(100, u.storage.percent)}%` }}
                            ></div>
                          </div>
                        </td>
                        <td className="py-4 pr-4">
                          <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            u.status !== 'Inativo' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'
                          }`}>
                            {u.status || 'Ativo'}
                          </span>
                        </td>
                        <td className="py-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {u.primarySite && (
                              <button 
                                onClick={() => window.open(getPublicSiteUrl(u.primarySite), '_blank')}
                                title="Visualizar site do usuário"
                                className="p-2 rounded-lg bg-orange-50 hover:bg-orange-100 text-[#D05634] text-xs font-semibold transition-colors"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button 
                              onClick={() => handleToggleAdminRole(u)}
                              title={u.role === 'admin' ? "Remover privilégio Admin" : "Tornar Admin"}
                              className={`p-2 rounded-lg text-xs font-semibold transition-colors ${
                                u.role === 'admin' 
                                  ? 'bg-[#FFF0EB] text-[#D05634] hover:bg-[#ffe4dc]' 
                                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                              }`}
                            >
                              <Shield className="w-3.5 h-3.5" />
                            </button>
                            <button 
                              onClick={() => setEditingUser({ ...u, storageLimitGB: u.storageLimitGB || 30 })}
                              className="p-2 rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 text-xs font-semibold transition-colors"
                              title="Editar Usuário / Cota"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === 'sites' && (
          <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-6">
            <div className="flex flex-col md:flex-row justify-between items-center gap-4">
              <div>
                <h3 className="text-lg font-bold text-gray-900">Sites Pro dos Usuários ({allSites.length})</h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  Lista completa de todos os sites de fotógrafos criados e publicados na plataforma.
                </p>
              </div>
              <div className="relative w-full md:w-80">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input 
                  type="text" 
                  value={siteSearchTerm}
                  onChange={e => setSiteSearchTerm(e.target.value)}
                  placeholder="Buscar por fotógrafo, título ou e-mail..." 
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-10 pr-4 py-2 text-xs outline-none focus:border-[#D05634]" 
                />
              </div>
            </div>

            {allSites.length === 0 ? (
              <div className="py-16 text-center text-gray-400">
                <Globe className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                <p className="text-base font-bold text-gray-700">Nenhum site encontrado</p>
                <p className="text-xs text-gray-400 mt-1">Os sites criados pelos usuários aparecerão automaticamente aqui.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {allSites
                  .filter((s) => {
                    const term = siteSearchTerm.toLowerCase();
                    return (
                      (s.photographerName || '').toLowerCase().includes(term) ||
                      (s.title || '').toLowerCase().includes(term) ||
                      (s.ownerEmail || '').toLowerCase().includes(term) ||
                      (s.contactEmail || '').toLowerCase().includes(term) ||
                      (s.slug || '').toLowerCase().includes(term)
                    );
                  })
                  .map((s) => {
                    const siteUrl = getPublicSiteUrl(s);
                    const isCopied = copiedSiteId === s.id;
                    const crmEnabled = Boolean(s.quoteFormConfig?.crmIntegrationEnabled);

                    return (
                      <div key={s.id} className="p-5 rounded-2xl border border-gray-200/80 bg-white hover:border-[#D05634]/40 hover:shadow-lg transition-all space-y-3.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <h4 className="font-bold text-gray-900 text-sm truncate">
                              {s.photographerName || s.title || 'Meu Site Pro'}
                            </h4>
                            <p className="text-xs text-gray-500 truncate">
                              {s.ownerEmail || s.contactEmail || 'Usuário Sem E-mail'}
                            </p>
                          </div>
                          <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[9px] font-bold uppercase tracking-wider shrink-0">
                            Publicado
                          </span>
                        </div>

                        {/* Direct Link Display */}
                        <div className="bg-gray-50 p-2.5 rounded-xl border border-gray-100 space-y-1">
                          <span className="text-[9px] font-black uppercase text-gray-400 block tracking-wider">
                            Link Público do Site
                          </span>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-mono font-semibold text-gray-800 truncate">
                              {siteUrl}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(siteUrl);
                                setCopiedSiteId(s.id);
                                setTimeout(() => setCopiedSiteId(null), 2000);
                              }}
                              className="p-1 rounded bg-white hover:bg-gray-200 text-gray-600 border border-gray-200 transition-colors shrink-0 cursor-pointer"
                              title="Copiar Link"
                            >
                              {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                        </div>

                        {/* CRM Pipeline Status */}
                        {crmEnabled && (
                          <div className="flex items-center gap-1.5 text-[10px] text-emerald-700 font-bold bg-emerald-50/70 p-2 rounded-xl border border-emerald-200/50">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                            <span className="truncate">
                              FramePRO CRM: {s.quoteFormConfig.crmPipelineName || 'Funil'} → {s.quoteFormConfig.crmColumnName || 'Coluna'}
                            </span>
                          </div>
                        )}

                        <div className="pt-1 flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => window.open(siteUrl, '_blank')}
                            className="w-full py-2 px-3 rounded-xl bg-[#D05634] hover:bg-[#b84a2b] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>Abrir Site Ao Vivo</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'armazenamento' && (
          <div className="space-y-6 max-w-3xl mx-auto">
            <div className="bg-white rounded-3xl p-8 border border-gray-100 shadow-sm">
              <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-100">
                <div className="w-10 h-10 rounded-2xl bg-[#FFF0EB] text-[#D05634] flex items-center justify-center">
                  <HardDrive className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-gray-900">Cloudflare R2 Storage</h3>
                  <p className="text-xs text-gray-500">Provedor oficial de armazenamento em nuvem e CDN.</p>
                </div>
              </div>
              
              <div className="space-y-4">
                <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold text-gray-500 uppercase tracking-wider">Status do Provedor</div>
                    <div className="text-sm font-bold text-green-600 flex items-center gap-1.5 mt-1">
                      <span className="w-2.5 h-2.5 rounded-full bg-green-500 animate-pulse"></span>
                      Operacional e Pronto
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs font-bold text-gray-500 uppercase tracking-wider">Bucket Primário</div>
                    <div className="text-sm font-mono text-gray-800 mt-1">frameplus-uploads</div>
                  </div>
                </div>

                <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold text-gray-500 uppercase tracking-wider">CDN / Domínio Público</div>
                    <div className="text-sm font-mono text-[#D05634] mt-1">https://cdn.plus.framepro.click</div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs font-bold text-gray-500 uppercase tracking-wider">Consumo Total</div>
                    <div className="text-sm font-bold text-gray-900 mt-1">{formattedPlatformStorage}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'planos' && (
          <div className="max-w-4xl mx-auto space-y-8">
            {/* Form de Configuração de Novas Contas (Trial e Plano Inicial) */}
            <div className="bg-white rounded-3xl p-8 border border-gray-100 shadow-sm text-left">
              <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-100">
                <div className="w-10 h-10 rounded-2xl bg-[#FFF0EB] text-[#D05634] flex items-center justify-center">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-gray-900">Configuração de Cadastro do Usuário</h3>
                  <p className="text-xs text-gray-500">Defina o plano e período de testes padrão para novos fotógrafos.</p>
                </div>
              </div>

              <form onSubmit={handleSaveSettings} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2 ml-1">Dias Gratuitos de Teste (Trial)</label>
                    <input 
                      type="number"
                      min="0"
                      max="365"
                      value={settings.defaultTrialDays ?? 0}
                      onChange={e => setSettings({ ...settings, defaultTrialDays: Number(e.target.value) })}
                      className="w-full px-5 py-4 bg-gray-50 border border-gray-200 focus:border-[#D05634] focus:bg-white rounded-2xl transition-all outline-none text-sm font-medium"
                      required
                    />
                    <p className="text-[11px] text-gray-400 mt-1.5 ml-1">Padrão 0 (sem teste grátis). O usuário precisa ter dias ativos no FramePro ou contratar o Frame+.</p>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2 ml-1">Plano Inicial Padrão</label>
                    <select
                      value={settings.defaultInitialPlan ?? "Basic (3 GB)"}
                      onChange={e => setSettings({ ...settings, defaultInitialPlan: e.target.value })}
                      className="w-full px-5 py-4 bg-gray-50 border border-gray-200 focus:border-[#D05634] focus:bg-white rounded-2xl transition-all outline-none text-sm font-medium"
                      required
                    >
                      <option value="Basic (3 GB)">Basic (3 GB)</option>
                      <option value="Crop (15 GB)">Crop (15 GB)</option>
                      <option value="Luz (30 GB)">Luz (30 GB)</option>
                      <option value="Shoot (50 GB)">Shoot (50 GB)</option>
                      <option value="Click (100 GB)">Click (100 GB)</option>
                      <option value="Plus (500 GB)">Plus (500 GB)</option>
                      <option value="PRO (2 TB)">PRO (2 TB)</option>
                      <option value="Founder (4 TB)">Founder (4 TB)</option>
                    </select>
                    <p className="text-[11px] text-gray-400 mt-1.5 ml-1">Novo usuário receberá este plano e limite ao criar a conta.</p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                  {saveSettingsSuccess ? (
                    <span className="text-emerald-600 text-xs font-bold flex items-center gap-1.5 animate-bounce">
                      ✓ Configurações salvas com sucesso!
                    </span>
                  ) : (
                    <span></span>
                  )}
                  <button
                    type="submit"
                    disabled={isSavingSettings}
                    className="bg-[#D05634] hover:bg-[#b84a2b] disabled:opacity-50 text-white font-bold text-xs uppercase tracking-wider px-8 py-4 rounded-2xl transition-all shadow-md hover:shadow-lg active:scale-95 flex items-center gap-2 cursor-pointer"
                  >
                    {isSavingSettings ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        Salvando...
                      </>
                    ) : (
                      'Salvar Configurações'
                    )}
                  </button>
                </div>
              </form>
            </div>

            <div className="bg-white rounded-3xl p-8 border border-gray-100 shadow-sm overflow-x-auto text-left">
              <div className="flex items-center justify-between mb-6 pb-4 border-b border-gray-100">
                <h3 className="text-lg font-bold text-gray-900">Tabela de Planos e Cotas Disponíveis</h3>
              </div>
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-gray-500 border-b border-gray-100">
                    <th className="pb-3 font-medium whitespace-nowrap pr-4">Nome do Plano</th>
                    <th className="pb-3 font-medium whitespace-nowrap pr-4">Limite de Armazenamento</th>
                    <th className="pb-3 font-medium whitespace-nowrap pr-4">Preço Mensal</th>
                    <th className="pb-3 font-medium whitespace-nowrap">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {[
                    { name: "Basic", storage: "3 GB", price: "R$12,00" },
                    { name: "Crop", storage: "15 GB", price: "R$44,40" },
                    { name: "Luz", storage: "30 GB", price: "R$56,40" },
                    { name: "Shoot", storage: "50 GB", price: "R$68,40" },
                    { name: "Click", storage: "100 GB", price: "R$92,40" },
                    { name: "Plus", storage: "500 GB", price: "R$116,40" },
                    { name: "PRO", storage: "2 TB", price: "R$236,40" },
                    { name: "Founder", storage: "4 TB", price: "R$356,40" },
                  ].map((plan, i) => (
                    <tr key={i} className="hover:bg-gray-50">
                      <td className="py-4 font-medium text-gray-900 pr-4">{plan.name}</td>
                      <td className="py-4 text-gray-500 pr-4">{plan.storage}</td>
                      <td className="py-4 text-gray-500 pr-4">{plan.price}</td>
                      <td className="py-4">
                        <span className="bg-[#D05634] text-white px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider">Ativo</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'menus' && (
          <div className="bg-white rounded-3xl p-8 border border-gray-100 shadow-sm text-left max-w-4xl mx-auto">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 mb-6 border-b border-gray-100">
              <div>
                <h3 className="text-xl font-bold text-gray-900">Visibilidade dos Menus Superiores</h3>
                <p className="text-sm text-gray-500 mt-1">
                  Escolha quais abas aparecem na barra de navegação superior para os usuários. As alterações têm efeito imediato.
                </p>
              </div>
              <button
                type="button"
                disabled={isSavingMenus || hiddenNavMenus.length === 0}
                onClick={async () => {
                  setIsSavingMenus(true);
                  try {
                    if (onUpdateHiddenNavMenus) {
                      await onUpdateHiddenNavMenus([]);
                    }
                    setMenusSavedFeedback('Todos os menus superiores foram exibidos.');
                    setTimeout(() => setMenusSavedFeedback(null), 3500);
                  } finally {
                    setIsSavingMenus(false);
                  }
                }}
                className="px-4 py-2 rounded-xl border border-gray-200 hover:bg-gray-50 disabled:opacity-40 text-xs font-bold text-gray-700 transition-colors cursor-pointer shrink-0"
              >
                Exibir Todos
              </button>
            </div>

            {menusSavedFeedback && (
              <div className="mb-5 px-4 py-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{menusSavedFeedback}</span>
              </div>
            )}

            <div className="divide-y divide-gray-100 border border-gray-100 rounded-2xl overflow-hidden">
              {ADMIN_NAV_MENU_ITEMS.map((menu) => {
                const isHidden = hiddenNavMenus.includes(menu.id);
                return (
                  <div
                    key={menu.id}
                    className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 transition-colors ${
                      isHidden ? 'bg-gray-50/70' : 'bg-white hover:bg-gray-50/40'
                    }`}
                  >
                    <div className="flex items-start gap-3.5">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          isHidden
                            ? 'bg-gray-200/70 text-gray-500'
                            : 'bg-[#FFF0EB] text-[#D05634]'
                        }`}
                      >
                        {isHidden ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                      </div>
                      <div>
                        <div className="flex items-center gap-2.5">
                          <span className="text-sm font-bold text-gray-900 tracking-wide">
                            {menu.label}
                          </span>
                          <span
                            className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                              isHidden
                                ? 'bg-gray-200 text-gray-600'
                                : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            }`}
                          >
                            {isHidden ? 'Oculto' : 'Visível'}
                          </span>
                        </div>
                        <p className="text-xs text-gray-500 mt-1">{menu.description}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 self-end sm:self-center shrink-0">
                      <button
                        type="button"
                        disabled={isSavingMenus}
                        onClick={() => handleToggleNavMenu(menu.id)}
                        className={`px-4 py-2 rounded-xl text-xs font-bold transition-all active:scale-95 cursor-pointer flex items-center gap-1.5 ${
                          isHidden
                            ? 'bg-[#D05634] hover:bg-[#b84a2b] text-white shadow-xs'
                            : 'bg-white hover:bg-red-50 text-gray-700 hover:text-red-700 border border-gray-200 hover:border-red-200'
                        }`}
                      >
                        {isHidden ? (
                          <>
                            <Eye className="w-3.5 h-3.5" /> Mostrar Menu
                          </>
                        ) : (
                          <>
                            <EyeOff className="w-3.5 h-3.5" /> Ocultar Menu
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Edit User Modal */}
      {editingUser && (() => {
        const currentDaysRemaining = getUserDaysRemaining(editingUser);
        const currentExpDate = getUserExpirationDate(editingUser);
        const isExp = currentDaysRemaining <= 0;

        return (
          <div className="fixed inset-0 bg-black/50 z-[1000] flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white rounded-3xl w-full max-w-lg max-h-[92vh] flex flex-col shadow-2xl border border-gray-100 animate-in fade-in zoom-in-95 overflow-hidden">
              <div className="flex items-center justify-between p-6 pb-4 border-b border-gray-100 shrink-0">
                <div>
                  <h3 className="text-xl font-bold text-gray-900">Editar Usuário</h3>
                  <p className="text-xs text-gray-500 truncate max-w-xs">{editingUser.email}</p>
                </div>
                <button 
                  onClick={() => setEditingUser(null)}
                  className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-500 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-6 overflow-y-auto space-y-4 text-left">
                <form id="edit-user-form" onSubmit={handleSaveUser} className="space-y-4 text-left">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1.5">Nome de Exibição</label>
                    <input 
                      type="text"
                      value={editingUser.displayName || ''}
                      onChange={e => setEditingUser({ ...editingUser, displayName: e.target.value })}
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:border-[#D05634]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1.5">Função no Sistema</label>
                    <select
                      value={editingUser.role || 'user'}
                      onChange={e => setEditingUser({ ...editingUser, role: e.target.value, isAdmin: e.target.value === 'admin' })}
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:border-[#D05634]"
                    >
                      <option value="user">Fotógrafo / Usuário Padrão</option>
                      <option value="admin">Administrador (Acesso Total)</option>
                    </select>
                  </div>

                  {/* BLOCO DE ARMAZENAMENTO (SEPARADO DO PLANO DE USO) */}
                  <div className="bg-gray-50 border border-gray-200/80 rounded-2xl p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <label className="block text-xs font-bold text-gray-900 leading-tight">Plano de Armazenamento (À parte)</label>
                        <span className="text-[10px] text-gray-500">Base inclusa: 3 GB · Extra somado ao plano</span>
                      </div>
                      <span className="text-xs font-bold text-[#D05634]">
                        Total: {editingUser.storageLimitGB || 3} GB
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-gray-700 mb-1">Plano Base / Pacote</label>
                        <select
                          value={editingUser.storagePlanName || editingUser.planName || 'Basic (3 GB)'}
                          onChange={e => {
                            const name = e.target.value;
                            let limit = 3;
                            if (name.includes('3 GB')) limit = 3;
                            else if (name.includes('15 GB')) limit = 15;
                            else if (name.includes('30 GB')) limit = 30;
                            else if (name.includes('50 GB')) limit = 50;
                            else if (name.includes('100 GB')) limit = 100;
                            else if (name.includes('500 GB')) limit = 500;
                            else if (name.includes('2 TB')) limit = 2048;
                            else if (name.includes('4 TB')) limit = 4096;
                            setEditingUser({
                              ...editingUser,
                              baseStorageGB: 3,
                              extraStorageGB: Math.max(0, limit - 3),
                              storagePlanName: name,
                              planName: name,
                              storageLimitGB: limit
                            });
                          }}
                          className="w-full px-3 py-2.5 bg-white border border-gray-200 rounded-xl text-xs outline-none focus:border-[#D05634]"
                        >
                          <option value="Basic (3 GB)">Basic (3 GB - Incluso FramePro)</option>
                          <option value="Crop (15 GB)">Crop (15 GB)</option>
                          <option value="Luz (30 GB)">Luz (30 GB)</option>
                          <option value="Shoot (50 GB)">Shoot (50 GB)</option>
                          <option value="Click (100 GB)">Click (100 GB)</option>
                          <option value="Plus (500 GB)">Plus (500 GB)</option>
                          <option value="PRO (2 TB)">PRO (2 TB)</option>
                          <option value="Founder (4 TB)">Founder (4 TB)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-gray-700 mb-1">Limite Total (GB)</label>
                        <input 
                          type="number"
                          min="3"
                          max="10000"
                          value={editingUser.storageLimitGB || 3}
                          onChange={e => {
                            const limit = Math.max(3, Number(e.target.value) || 3);
                            setEditingUser({
                              ...editingUser,
                              baseStorageGB: 3,
                              extraStorageGB: Math.max(0, limit - 3),
                              storageLimitGB: limit
                            });
                          }}
                          className="w-full px-3 py-2.5 bg-white border border-gray-200 rounded-xl text-xs outline-none focus:border-[#D05634]"
                        />
                      </div>
                    </div>

                    <div>
                      <span className="block text-[11px] font-bold text-gray-700 mb-1.5">
                        Somar armazenamento extra ao plano atual:
                      </span>
                      <div className="grid grid-cols-4 gap-1.5">
                        {[15, 30, 100, 500].map((gb) => (
                          <button
                            key={gb}
                            type="button"
                            onClick={() => handleAddExtraStorage(gb)}
                            className="py-1.5 px-2 bg-white hover:bg-[#FFF0EB] hover:text-[#D05634] border border-gray-200 text-gray-700 rounded-xl text-xs font-bold transition-all cursor-pointer"
                          >
                            +{gb} GB
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* BLOCO DE DIAS DE USO E VALIDADE */}
                  <div className="bg-[#FAF9F8] border border-gray-200/90 rounded-2xl p-4 space-y-3.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-xl bg-[#FFF0EB] text-[#D05634] flex items-center justify-center shrink-0">
                          <Calendar className="w-4 h-4" />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-gray-900 leading-tight">Plano de Uso (Dias de Acesso)</label>
                          <span className="text-[10px] text-gray-500">Origem: {getAccessSourceLabel(editingUser)}</span>
                        </div>
                      </div>

                      {/* Badge dos Dias Restantes */}
                      <div className={`px-2.5 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 shadow-2xs shrink-0 ${
                        editingUser.role === 'admin'
                          ? 'bg-purple-50 text-purple-700 border border-purple-200'
                          : !isExp && currentDaysRemaining > 7 
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                            : !isExp 
                              ? 'bg-amber-50 text-amber-700 border border-amber-200 animate-pulse' 
                              : 'bg-red-50 text-red-700 border border-red-200'
                      }`}>
                        <Clock className="w-3.5 h-3.5" />
                        <span>
                          {editingUser.role === 'admin'
                            ? `Admin (${currentDaysRemaining > 0 ? `${currentDaysRemaining}d config.` : 'Vitalício'})`
                            : !isExp 
                              ? `Restam ${currentDaysRemaining} ${currentDaysRemaining === 1 ? 'dia' : 'dias'}` 
                              : `Sem acesso ativo (0d)`}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isSyncingEditingUser}
                      onClick={handleSyncEditingUserFramePro}
                      className="w-full inline-flex items-center justify-center gap-2 py-2 px-3 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold transition-colors disabled:opacity-60 cursor-pointer"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isSyncingEditingUser ? 'animate-spin' : ''}`} />
                      {isSyncingEditingUser ? 'Sincronizando com FramePro...' : 'Sincronizar dias exatos do FramePro'}
                    </button>

                    {/* Resumo com Data de Vencimento e Seletor */}
                    <div className="bg-white rounded-xl p-3 border border-gray-200/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                      <div>
                        <span className="text-gray-400 block text-[10px] uppercase font-bold tracking-wider">Válido até</span>
                        <span className="font-bold text-gray-900">
                          {currentExpDate.getTime() > 0
                            ? currentExpDate.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })
                            : 'Sem validade ativa'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-gray-500 text-[11px] font-medium">Definir data:</span>
                        <input 
                          type="date"
                          value={currentExpDate.getTime() > 0 && !isNaN(currentExpDate.getTime()) ? currentExpDate.toISOString().split('T')[0] : ''}
                          onChange={e => handleSetExactExpirationDate(e.target.value)}
                          className="px-2.5 py-1.5 text-xs bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-[#D05634] font-medium"
                        />
                      </div>
                    </div>

                    {/* Mensagem de sucesso após adicionar dias */}
                    {daysAddedFeedback && (
                      <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold flex items-center gap-2 animate-in fade-in slide-in-from-top-1">
                        <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>{daysAddedFeedback}</span>
                      </div>
                    )}

                    {/* Botões de Ação Rápida: +7, +15, +30, +90, +365 */}
                    <div>
                      <span className="block text-[11px] font-bold text-gray-700 mb-1.5">
                        Adicionar mais dias ao usuário:
                      </span>
                      <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
                        {[
                          { label: '+7 dias', days: 7 },
                          { label: '+15 dias', days: 15 },
                          { label: '+30 dias', days: 30 },
                          { label: '+90 dias', days: 90 },
                          { label: '+1 Ano', days: 365 },
                        ].map((btn) => (
                          <button
                            key={btn.days}
                            type="button"
                            onClick={() => handleAddDays(btn.days)}
                            className="py-1.5 px-2 bg-white hover:bg-[#FFF0EB] hover:text-[#D05634] hover:border-[#D05634]/40 border border-gray-200 text-gray-700 rounded-xl text-xs font-bold transition-all text-center shadow-2xs active:scale-95 cursor-pointer"
                          >
                            {btn.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Input manual de dias customizados */}
                    <div className="flex items-center gap-2 pt-0.5">
                      <div className="relative flex-1">
                        <input 
                          type="number"
                          min="1"
                          max="3650"
                          value={addDaysInput}
                          onChange={e => setAddDaysInput(e.target.value)}
                          placeholder="Ex: 45"
                          className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs outline-none focus:border-[#D05634]"
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-gray-400 font-bold pointer-events-none">
                          dias
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const d = parseInt(addDaysInput, 10);
                          if (!isNaN(d) && d > 0) {
                            handleAddDays(d);
                          }
                        }}
                        className="px-3.5 py-2 bg-[#D05634] hover:bg-[#b84a2b] text-white text-xs font-bold rounded-xl transition-all shadow-xs shrink-0 cursor-pointer flex items-center gap-1 active:scale-95"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Adicionar Dias</span>
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1.5">Status da Conta</label>
                    <select
                      value={editingUser.status || 'Ativo'}
                      onChange={e => setEditingUser({ ...editingUser, status: e.target.value })}
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:border-[#D05634]"
                    >
                      <option value="Ativo">Ativo</option>
                      <option value="Inativo">Inativo</option>
                    </select>
                  </div>
                </form>
              </div>

              <div className="flex gap-3 p-6 pt-4 border-t border-gray-100 shrink-0 bg-gray-50/50">
                <button 
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl text-sm transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button 
                  type="submit"
                  form="edit-user-form"
                  className="flex-1 py-3 bg-[#D05634] hover:bg-[#b84a2b] text-white font-bold rounded-xl text-sm transition-colors shadow-sm cursor-pointer"
                >
                  Salvar
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}

interface ConfiguracoesViewProps {
  user: any;
  userProfile: any;
  onUpdateProfile: (updates: any) => Promise<void>;
}

function ConfiguracoesView({ user, userProfile, onUpdateProfile }: ConfiguracoesViewProps) {
  const cleanInitialPhoto = [userProfile?.photoURL, user?.photoURL, userProfile?.avatar_url, user?.avatar_url]
    .find((u) => typeof u === 'string' && u.trim() !== '' && !u.includes('1472099645785-5658abf4ff4e')) || '';

  const [displayName, setDisplayName] = useState(userProfile?.displayName || user?.displayName || '');
  const [photoURL, setPhotoURL] = useState(cleanInitialPhoto);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [avatarPreviewError, setAvatarPreviewError] = useState(false);
  const avatarFileInputRef = useRef<HTMLInputElement>(null);

  const [studioName, setStudioName] = useState(userProfile?.studioName || '');
  const [studioPhone, setStudioPhone] = useState(userProfile?.studioPhone || '');
  const [studioEmail, setStudioEmail] = useState(userProfile?.studioEmail || '');
  const [defaultPhotoPrice, setDefaultPhotoPrice] = useState(userProfile?.defaultPhotoPrice ?? 10);
  
  // Gateways
  const [pixEnabled, setPixEnabled] = useState(userProfile?.pixEnabled ?? true);
  const [pixProvider, setPixProvider] = useState(userProfile?.pixProvider || 'PIX Direto (BR Code + IA)');
  const [pixKey, setPixKey] = useState(userProfile?.pixKey || '');
  const [pixMerchantName, setPixMerchantName] = useState(userProfile?.pixMerchantName || userProfile?.displayName || userProfile?.studioName || '');
  const [pixMerchantCity, setPixMerchantCity] = useState(userProfile?.pixMerchantCity || '');
  const [pixRecipientDoc, setPixRecipientDoc] = useState(userProfile?.pixRecipientDoc || '');
  const [pixUseUniqueCents, setPixUseUniqueCents] = useState(Boolean(userProfile?.pixUseUniqueCents));

  const [cardEnabled, setCardEnabled] = useState(userProfile?.cardEnabled ?? false);
  const [cardProvider, setCardProvider] = useState(userProfile?.cardProvider || 'Stripe');
  const [cardPublicKey, setCardPublicKey] = useState(userProfile?.cardPublicKey || '');
  const [cardSecretKey, setCardSecretKey] = useState(userProfile?.cardSecretKey || '');

  const [activeSubTab, setActiveSubTab] = useState<'profile' | 'gateways' | 'lightroom' | 'google_drive'>('profile');
  const [driveSettingsAuth, setDriveSettingsAuth] = useState<{
    connected: boolean;
    account: DriveAccountInfo | null;
  }>({ connected: false, account: null });
  const [driveSettingsError, setDriveSettingsError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    return subscribeDriveAuth(setDriveSettingsAuth);
  }, []);

  // Sync state if userProfile loaded/changed
  useEffect(() => {
    if (userProfile) {
      if (userProfile.displayName !== undefined) setDisplayName(userProfile.displayName || user?.displayName || '');
      const cleanUrl = [userProfile.photoURL, userProfile.avatar_url, user?.photoURL]
        .find((u) => typeof u === 'string' && u.trim() !== '' && !u.includes('1472099645785-5658abf4ff4e')) || '';
      setPhotoURL(cleanUrl);
      setAvatarPreviewError(false);
      if (userProfile.studioName !== undefined) setStudioName(userProfile.studioName || '');
      if (userProfile.studioPhone !== undefined) setStudioPhone(userProfile.studioPhone || '');
      if (userProfile.studioEmail !== undefined) setStudioEmail(userProfile.studioEmail || '');
      if (userProfile.defaultPhotoPrice !== undefined) setDefaultPhotoPrice(userProfile.defaultPhotoPrice ?? 10);
      if (userProfile.pixEnabled !== undefined) setPixEnabled(userProfile.pixEnabled ?? true);
      if (userProfile.pixProvider !== undefined) setPixProvider(userProfile.pixProvider || 'PIX Direto (BR Code + IA)');
      if (userProfile.pixKey !== undefined) setPixKey(userProfile.pixKey || '');
      if (userProfile.pixMerchantName !== undefined) setPixMerchantName(userProfile.pixMerchantName || '');
      if (userProfile.pixMerchantCity !== undefined) setPixMerchantCity(userProfile.pixMerchantCity || '');
      if (userProfile.pixRecipientDoc !== undefined) setPixRecipientDoc(userProfile.pixRecipientDoc || '');
      if (userProfile.pixUseUniqueCents !== undefined) setPixUseUniqueCents(Boolean(userProfile.pixUseUniqueCents));
      if (userProfile.cardEnabled !== undefined) setCardEnabled(userProfile.cardEnabled ?? false);
      if (userProfile.cardProvider !== undefined) setCardProvider(userProfile.cardProvider || 'Stripe');
      if (userProfile.cardPublicKey !== undefined) setCardPublicKey(userProfile.cardPublicKey || '');
      if (userProfile.cardSecretKey !== undefined) setCardSecretKey(userProfile.cardSecretKey || '');
    }
  }, [userProfile, user?.displayName, user?.photoURL]);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingAvatar(true);
    try {
      const optimized = await convertToWebP(file);
      const formData = new FormData();
      formData.append('file', optimized);
      formData.append('collectionId', `avatar_${user?.uid || 'profile'}`);
      const data = await uploadFileWithProgress('/api/upload', formData);
      if (data?.url) {
        setPhotoURL(data.url);
        setAvatarPreviewError(false);
        await onUpdateProfile({
          photoURL: data.url,
          displayName: displayName || userProfile?.displayName || user?.displayName || ''
        });
      }
    } catch (err) {
      console.error('Erro ao enviar foto de perfil:', err);
    } finally {
      setIsUploadingAvatar(false);
      if (e.target) e.target.value = '';
    }
  };

  const handleRemoveAvatar = async () => {
    setPhotoURL('');
    setAvatarPreviewError(false);
    await onUpdateProfile({ photoURL: '' });
  };

  const profileInitial = (displayName || studioName || user?.displayName || user?.email || 'U')
    .toString()
    .trim()
    .charAt(0)
    .toUpperCase() || 'U';

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveSuccess(false);
    try {
      await onUpdateProfile({
        displayName,
        photoURL: photoURL.includes('1472099645785-5658abf4ff4e') ? '' : photoURL,
        studioName,
        studioPhone,
        studioEmail,
        defaultPhotoPrice: Number(defaultPhotoPrice),
        pixEnabled,
        pixProvider,
        pixKey,
        pixMerchantName,
        pixMerchantCity,
        pixRecipientDoc,
        pixUseUniqueCents,
        cardEnabled,
        cardProvider,
        cardPublicKey,
        cardSecretKey,
      });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      console.error("Error saving configurations:", err);
      alert("Ocorreu um erro ao salvar as configurações.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 md:py-12 animate-in fade-in duration-300">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 mb-8 border-b border-gray-100 pb-6">
        <div>
          <h1 className="text-3xl font-black text-gray-900 tracking-tight leading-none mb-2">Configurações Gerais</h1>
          <p className="text-sm text-gray-500 font-medium font-sans">Defina sua foto de perfil, os dados do estúdio e os canais de recebimento dos gateways de pagamento.</p>
        </div>
        
        <div className="flex bg-gray-100 p-1 rounded-2xl border border-gray-200/50 overflow-x-auto max-w-full">
          <button 
            type="button"
            onClick={() => setActiveSubTab('profile')}
            className={`px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all whitespace-nowrap ${activeSubTab === 'profile' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-900'}`}
          >
            Perfil & Estúdio
          </button>
          <button 
            type="button"
            onClick={() => setActiveSubTab('gateways')}
            className={`px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all whitespace-nowrap ${activeSubTab === 'gateways' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-900'}`}
          >
            Gateways de Pagamento
          </button>
          <button 
            type="button"
            onClick={() => setActiveSubTab('lightroom')}
            className={`px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all whitespace-nowrap ${activeSubTab === 'lightroom' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-900'}`}
          >
            Adobe Lightroom
          </button>
          <button 
            type="button"
            onClick={() => setActiveSubTab('google_drive')}
            className={`px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all whitespace-nowrap inline-flex items-center gap-1.5 ${activeSubTab === 'google_drive' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-900'}`}
          >
            <GoogleDriveLogo className="w-3.5 h-3.5" />
            Google Drive
          </button>
        </div>
      </div>

      <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          {activeSubTab === 'profile' ? (
            <div className="bg-white p-6 md:p-8 rounded-[2.5rem] border border-gray-100 shadow-sm space-y-6 animate-in fade-in duration-200">
              {/* Foto de Perfil & Nome de Usuário */}
              <div className="border-b border-gray-100 pb-6">
                <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2 mb-1">
                  <Users className="w-5 h-5 text-[#D05634]" /> Foto de Perfil & Identificação
                </h3>
                <p className="text-xs text-gray-400 mb-5">
                  Sua foto é sincronizada automaticamente com o FramePRO CRM ou pode ser personalizada abaixo. Sem foto, exibimos a inicial do seu nome.
                </p>

                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
                  <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-[#D05634]/20 bg-[#FFF0EB] text-[#D05634] flex items-center justify-center font-black text-2xl shrink-0 shadow-sm select-none">
                    {photoURL && !avatarPreviewError ? (
                      <img
                        src={photoURL}
                        alt="Foto de perfil"
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                        onError={() => setAvatarPreviewError(true)}
                      />
                    ) : (
                      <span>{profileInitial}</span>
                    )}
                  </div>

                  <div className="flex-1 space-y-3 w-full">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <input
                        ref={avatarFileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleAvatarUpload}
                        className="hidden"
                      />
                      <button
                        type="button"
                        disabled={isUploadingAvatar}
                        onClick={() => avatarFileInputRef.current?.click()}
                        className="px-4 py-2 bg-[#D05634] hover:bg-[#b84a2b] text-white rounded-xl text-xs font-bold flex items-center gap-2 transition-all disabled:opacity-50 cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        {isUploadingAvatar ? 'Enviando foto...' : 'Alterar Foto de Perfil'}
                      </button>
                      {photoURL && (
                        <button
                          type="button"
                          onClick={handleRemoveAvatar}
                          className="px-3.5 py-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                        >
                          Usar Apenas Inicial ({profileInitial})
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div>
                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1 block">Nome de Exibição</label>
                        <input
                          type="text"
                          value={displayName}
                          onChange={(e) => setDisplayName(e.target.value)}
                          placeholder="Seu nome"
                          className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-100 focus:border-[#D05634] focus:bg-white rounded-xl text-xs font-medium outline-none transition-all"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1 block">URL da Foto (Opcional)</label>
                        <input
                          type="url"
                          value={photoURL}
                          onChange={(e) => {
                            setPhotoURL(e.target.value);
                            setAvatarPreviewError(false);
                          }}
                          placeholder="https://..."
                          className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-100 focus:border-[#D05634] focus:bg-white rounded-xl text-xs font-medium outline-none transition-all"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="border-b border-gray-100 pb-4">
                <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                   <Database className="w-5 h-5 text-[#D05634]" /> Dados do Estúdio
                </h3>
                <p className="text-xs text-gray-400 mt-1">Essas informações aparecem no cabeçalho das suas lojas e faturas de álbuns.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 block">Nome do Estúdio / Fantasia</label>
                  <input 
                    type="text" 
                    value={studioName}
                    onChange={(e) => setStudioName(e.target.value)}
                    placeholder="Ex: Seu Nome ou Nome do Estúdio"
                    className="w-full px-4 py-3.5 bg-gray-50 border border-gray-100 focus:border-[#D05634] focus:bg-white rounded-xl text-xs font-medium outline-none transition-all shadow-inner"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 block">WhatsApp de Contato</label>
                  <input 
                    type="tel" 
                    value={studioPhone}
                    onChange={(e) => setStudioPhone(e.target.value)}
                    placeholder="Ex: (11) 99999-9999"
                    className="w-full px-4 py-3.5 bg-gray-50 border border-gray-100 focus:border-[#D05634] focus:bg-white rounded-xl text-xs font-medium outline-none transition-all shadow-inner"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 block">E-mail Comercial</label>
                <input 
                  type="email" 
                  value={studioEmail}
                  onChange={(e) => setStudioEmail(e.target.value)}
                  placeholder="comercial@estudio.com"
                  className="w-full px-4 py-3.5 bg-gray-50 border border-gray-100 focus:border-[#D05634] focus:bg-white rounded-xl text-xs font-medium outline-none transition-all shadow-inner"
                />
              </div>

              <div className="border-t border-gray-100 pt-6">
                <div className="border-b border-gray-100 pb-4 mb-4">
                  <h3 className="text-lg font-bold text-gray-905">Preço Alternativo das Fotos Extras</h3>
                  <p className="text-xs text-gray-400 mt-1 font-sans">Preço universal aplicado por foto extra nas lojas quando nenhuma galeria definir preço personalizado.</p>
                </div>

                <div className="w-full max-w-xs">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 block font-sans">Preço Padrão por Foto (R$)</label>
                  <div className="relative">
                     <span className="absolute left-4 top-1/2 -translate-y-1/2 text-xs font-bold text-gray-400">R$</span>
                     <input 
                       type="number" 
                       step="0.01"
                       min="0"
                       value={defaultPhotoPrice}
                       onChange={(e) => setDefaultPhotoPrice(Number(e.target.value))}
                       placeholder="10,00"
                       className="w-full pl-10 pr-4 py-3.5 bg-gray-50 border border-gray-100 focus:border-[#D05634] focus:bg-white rounded-xl text-xs font-bold outline-none transition-all shadow-inner"
                     />
                  </div>
                </div>
              </div>
            </div>
          ) : activeSubTab === 'gateways' ? (
            <div className="bg-white p-6 md:p-8 rounded-[2.5rem] border border-gray-100 shadow-sm space-y-8 animate-in fade-in duration-200">
              <div className="border-b border-gray-100 pb-4">
                <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                   <CreditCard className="w-5 h-5 text-[#D05634]" /> Provedores de Pagamento
                </h3>
                <p className="text-xs text-gray-400 mt-1 font-sans">Insira as credenciais de produção. Os clientes pagarão diretamente para as suas contas.</p>
              </div>

              {/* PIX Direct BR Code Section */}
              <div className="space-y-4 border-b border-gray-100 pb-6">
                <div className="flex items-center justify-between">
                   <div>
                      <h4 className="text-sm font-bold text-gray-900 uppercase tracking-wider font-sans">PIX Direto (QR Code BR Code + Validação por Comprovante)</h4>
                      <p className="text-xs text-gray-400 mt-0.5 font-sans">Receba direto na sua chave PIX sem taxa de gateway, com código identificador (TXID) e leitura automática do comprovante.</p>
                   </div>
                   <button 
                     type="button" 
                     onClick={() => setPixEnabled(!pixEnabled)}
                     className={`w-12 h-6 rounded-full p-1 transition-all cursor-pointer ${pixEnabled ? 'bg-emerald-500' : 'bg-gray-200'}`}
                   >
                     <div className={`w-4 h-4 rounded-full bg-white transition-all transform ${pixEnabled ? 'translate-x-6' : 'translate-x-0'}`}></div>
                   </button>
                </div>

                {pixEnabled && (
                  <div className="space-y-4 pt-2 animate-in slide-in-from-top-2 duration-300">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 block">Chave PIX do Recebedor</label>
                        <input 
                          type="text" 
                          value={pixKey}
                          onChange={(e) => setPixKey(e.target.value)}
                          placeholder="CPF, CNPJ, E-mail, Celular ou Chave Aleatória"
                          className="w-full px-4 py-3 bg-gray-50 border border-gray-100 focus:border-[#D05634] focus:bg-white rounded-xl text-xs font-semibold outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 block">Nome Completo / Razão Social (como no banco)</label>
                        <input 
                          type="text" 
                          value={pixMerchantName}
                          onChange={(e) => setPixMerchantName(e.target.value)}
                          placeholder="Ex: FELIPE MACHADO"
                          className="w-full px-4 py-3 bg-gray-50 border border-gray-100 focus:border-[#D05634] focus:bg-white rounded-xl text-xs font-semibold outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                      <div>
                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 block">Cidade do Recebedor</label>
                        <input 
                          type="text" 
                          value={pixMerchantCity}
                          onChange={(e) => setPixMerchantCity(e.target.value)}
                          placeholder="Ex: SALVADOR"
                          className="w-full px-4 py-3 bg-gray-50 border border-gray-100 focus:border-[#D05634] focus:bg-white rounded-xl text-xs font-semibold outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 block">CPF / CNPJ do Recebedor (Opcional)</label>
                        <input 
                          type="text" 
                          value={pixRecipientDoc}
                          onChange={(e) => setPixRecipientDoc(e.target.value)}
                          placeholder="Ex: 54.419.388/0001-99"
                          className="w-full px-4 py-3 bg-gray-50 border border-gray-100 focus:border-[#D05634] focus:bg-white rounded-xl text-xs font-semibold outline-none"
                        />
                      </div>
                    </div>

                    <label className="flex items-start gap-2.5 p-3 rounded-xl bg-emerald-50/60 border border-emerald-100 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={pixUseUniqueCents}
                        onChange={(e) => setPixUseUniqueCents(e.target.checked)}
                        className="mt-0.5 accent-emerald-600"
                      />
                      <div>
                        <span className="text-xs font-bold text-emerald-900 block">Centavos Únicos (R$ 0,01–0,20)</span>
                        <span className="text-[10px] text-emerald-800/80">Garante identificação exata de cada pedido (1 a 20 centavos) mesmo quando o banco oculta o TXID.</span>
                      </div>
                    </label>
                  </div>
                )}
              </div>

              {/* Credit Card Gateway Section */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                   <div>
                      <h4 className="text-sm font-bold text-gray-900 uppercase tracking-wider font-sans">Gateway Cartão de Crédito</h4>
                      <p className="text-xs text-gray-400 mt-0.5 font-sans">Ofereça pagamento em até 12x via cartão de crédito.</p>
                   </div>
                   <button 
                     type="button" 
                     onClick={() => setCardEnabled(!cardEnabled)}
                     className={`w-12 h-6 rounded-full p-1 transition-all ${cardEnabled ? 'bg-blue-500' : 'bg-gray-200'}`}
                   >
                     <div className={`w-4 h-4 rounded-full bg-white transition-all transform ${cardEnabled ? 'translate-x-6' : 'translate-x-0'}`}></div>
                   </button>
                </div>

                {cardEnabled && (
                  <div className="space-y-4 pt-2 animate-in slide-in-from-top-2 duration-300">
                    <div className="w-full max-w-xs">
                      <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 block">Provedor do Cartão</label>
                      <select 
                        value={cardProvider} 
                        onChange={(e) => setCardProvider(e.target.value)}
                        className="w-full px-4 py-3 bg-gray-50 border border-gray-105 focus:border-[#D05634] focus:bg-white rounded-xl text-xs font-semibold outline-none appearance-none"
                      >
                        <option value="Stripe">Stripe</option>
                        <option value="Mercado Pago">Mercado Pago</option>
                        <option value="Pagar.me">Pagar.me</option>
                      </select>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 block">Chave Pública (Public Key)</label>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"><Lock className="w-3.5 h-3.5" /></span>
                          <input 
                            type="text" 
                            value={cardPublicKey}
                            onChange={(e) => setCardPublicKey(e.target.value)}
                            placeholder="pk_live_..."
                            className="w-full pl-9 pr-4 py-3 bg-gray-50 border border-gray-100 focus:border-[#D05634] focus:bg-white rounded-xl text-xs font-semibold outline-none"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 block">Chave Secreta (Secret Key)</label>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"><Lock className="w-3.5 h-3.5" /></span>
                          <input 
                            type="password" 
                            value={cardSecretKey}
                            onChange={(e) => setCardSecretKey(e.target.value)}
                            placeholder="sk_live_..."
                            className="w-full pl-9 pr-4 py-3 bg-gray-50 border border-gray-100 focus:border-[#D05634] focus:bg-white rounded-xl text-xs font-semibold outline-none"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : activeSubTab === 'lightroom' ? (
            <div className="bg-white p-6 md:p-8 rounded-[2.5rem] border border-gray-100 shadow-sm space-y-6 animate-in fade-in duration-200">
              {/* Lightroom Plugin Section */}
              <div className="border-b border-gray-100 pb-4 text-left">
                <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                  <Download className="w-5 h-5 text-[#D05634]" /> Integração Adobe Lightroom Classic
                </h3>
                <p className="text-xs text-gray-400 mt-1">Exporte suas fotos do Lightroom Classic diretamente para novas ou existentes coleções no Frame+.</p>
              </div>

              <div className="space-y-6 text-left">
                {/* Passo 1 */}
                <div className="bg-gray-50 p-5 rounded-2xl border border-gray-100 space-y-4">
                  <div className="flex items-center gap-3">
                    <span className="w-6 h-6 rounded-full bg-[#FFF0EB] text-[#D05634] flex items-center justify-center text-xs font-black">1</span>
                    <h4 className="text-sm font-bold text-gray-900">Baixar o Plugin do Frame+</h4>
                  </div>
                  <p className="text-xs text-gray-500 leading-relaxed pl-9 font-sans">
                    Preparamos um arquivo <b>.zip</b> pronto com o plugin unificado (<b>FramePlusAI.lrplugin</b>) contendo o comando <b>Editar com Frame Plus IA</b> (ponte HTTP local) e o exportador direto para suas galerias. Extraia o arquivo e salve a pasta em Documentos.
                  </p>
                  <div className="pl-9">
                    <a 
                      href="/api/lightroom/download"
                      className="inline-flex items-center gap-2 bg-[#D05634] hover:bg-[#b84a2b] text-white px-5 py-3 rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer"
                    >
                      <Download className="w-4 h-4" /> Baixar Plugin FramePlusAI.lrplugin (.zip)
                    </a>
                  </div>
                </div>

                {/* Passo 2 */}
                <div className="bg-gray-50 p-5 rounded-2xl border border-gray-100 space-y-3">
                  <div className="flex items-center gap-3">
                    <span className="w-6 h-6 rounded-full bg-[#FFF0EB] text-[#D05634] flex items-center justify-center text-xs font-black">2</span>
                    <h4 className="text-sm font-bold text-gray-900">Instalar no Lightroom Classic</h4>
                  </div>
                  <ul className="text-xs text-gray-500 list-disc pl-14 space-y-2 leading-relaxed font-sans">
                    <li>Abra o <b>Adobe Lightroom Classic</b>.</li>
                    <li>No menu superior, clique em <b>Arquivo &gt; Gerenciador de Plug-ins...</b> (File &gt; Plug-in Manager).</li>
                    <li>Clique no botão <b>Adicionar</b> (Add) no canto inferior esquerdo.</li>
                    <li>Navegue até a pasta extraída <b>"FramePlusAI.lrplugin"</b>, selecione-a e confirme.</li>
                    <li>Pronto! O plugin "Frame+ AI Studio & Gallery" deverá aparecer com o status de luz verde "Ativo".</li>
                  </ul>
                </div>

                {/* Passo 3 */}
                <div className="bg-gray-50 p-5 rounded-2xl border border-gray-100 space-y-4">
                  <div className="flex items-center gap-3">
                    <span className="w-6 h-6 rounded-full bg-[#FFF0EB] text-[#D05634] flex items-center justify-center text-xs font-black">3</span>
                    <h4 className="text-sm font-bold text-gray-900">Configurar Credenciais de Conexão</h4>
                  </div>
                  <p className="text-xs text-gray-500 leading-relaxed pl-9 font-sans">
                    Ao exportar fotos, escolha <b>"Frame+ Art Gallery"</b> no menu de seleção do Lightroom (canto superior esquerdo) e insira as credenciais abaixo para autenticar o envio automático:
                  </p>
                  
                  <div className="pl-9 space-y-4 pt-1">
                    <div className="p-3.5 bg-white border border-gray-200/60 rounded-xl space-y-3 shadow-inner">
                      <div>
                        <div className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1">Endereço do Servidor (Server URL)</div>
                        <div className="flex items-center gap-2">
                          <code className="text-xs font-mono bg-gray-50 px-2.5 py-1.5 rounded border border-gray-100 flex-1 truncate">{window.location.origin}</code>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(window.location.origin);
                              alert("Endereço do servidor copiado!");
                            }}
                            className="text-xs font-bold text-[#D05634] hover:underline px-2.5 py-1.5 bg-[#FFF0EB] rounded-lg border border-[#D05634]/10 cursor-pointer"
                          >
                            Copiar
                          </button>
                        </div>
                      </div>
                      
                      <div>
                        <div className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1">Token de Acesso (User Token)</div>
                        <div className="flex items-center gap-2">
                          <code className="text-xs font-mono bg-gray-50 px-2.5 py-1.5 rounded border border-gray-100 flex-1 truncate">{user?.uid}</code>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(user?.uid || "");
                              alert("Seu Token de acesso foi copiado!");
                            }}
                            className="text-xs font-bold text-[#D05634] hover:underline px-2.5 py-1.5 bg-[#FFF0EB] rounded-lg border border-[#D05634]/10 cursor-pointer"
                          >
                            Copiar
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white p-6 md:p-8 rounded-[2.5rem] border border-gray-100 shadow-sm space-y-6 animate-in fade-in duration-200">
              <div className="flex items-start gap-4 border-b border-gray-100 pb-6">
                <div className="w-12 h-12 rounded-2xl bg-gray-50 border border-gray-200 flex items-center justify-center shrink-0">
                  <GoogleDriveLogo className="w-7 h-7" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900">Integração com Google Drive</h3>
                  <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                    Conecte sua conta do Google Drive para importar pastas de fotos diretamente para suas galerias, organizar e editar tudo no editor e hospedar novos uploads diretamente no seu próprio Drive.
                  </p>
                </div>
              </div>

              {driveSettingsError && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                  {driveSettingsError}
                </div>
              )}

              {driveSettingsAuth.connected && driveSettingsAuth.account ? (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                      {driveSettingsAuth.account.photoURL ? (
                        <img
                          src={driveSettingsAuth.account.photoURL}
                          alt={driveSettingsAuth.account.name}
                          className="w-12 h-12 rounded-full object-cover border-2 border-white shadow-xs"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-full bg-white border border-emerald-200 flex items-center justify-center">
                          <GoogleDriveLogo className="w-6 h-6" />
                        </div>
                      )}
                      <div>
                        <div className="text-sm font-bold text-emerald-950">{driveSettingsAuth.account.name}</div>
                        <div className="text-xs text-emerald-800">{driveSettingsAuth.account.email}</div>
                        {driveSettingsAuth.account.storageLimitBytes && (
                          <div className="text-[11px] text-emerald-700 mt-0.5">
                            Uso no Drive: {formatDriveBytes(driveSettingsAuth.account.storageUsageBytes)} de{' '}
                            {formatDriveBytes(driveSettingsAuth.account.storageLimitBytes)}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <GoogleSignInDriveButton
                        compact
                        forceAccountSelect
                        label="Trocar conta"
                        onError={(msg) => setDriveSettingsError(msg)}
                      />
                      <button
                        type="button"
                        onClick={() => disconnectGoogleDrive()}
                        className="px-3.5 py-2 rounded-full text-xs font-bold text-red-600 bg-white border border-red-200 hover:bg-red-50 transition-colors cursor-pointer"
                      >
                        Desconectar
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-gray-200 bg-gray-50/70 p-8 text-center space-y-4">
                  <p className="text-sm font-medium text-gray-700">
                    Nenhuma conta do Google Drive conectada.
                  </p>
                  <div className="flex justify-center">
                    <GoogleSignInDriveButton
                      label="Conectar com o Google Drive"
                      onError={(msg) => setDriveSettingsError(msg)}
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                <div className="p-4 rounded-2xl bg-gray-50 border border-gray-100 space-y-1.5">
                  <div className="text-xs font-bold text-gray-900">1. Importe Pastas</div>
                  <p className="text-xs text-gray-500 leading-relaxed">
                    Ao criar uma nova galeria, escolha "Google Drive" e selecione a pasta com suas fotos.
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-gray-50 border border-gray-100 space-y-1.5">
                  <div className="text-xs font-bold text-gray-900">2. Edite no Frame+</div>
                  <p className="text-xs text-gray-500 leading-relaxed">
                    Organize ordem, capa, layout, privacidade, loja e álbum exatamente como nas galerias nativas.
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-gray-50 border border-gray-100 space-y-1.5">
                  <div className="text-xs font-bold text-gray-900">3. Envie para o Drive</div>
                  <p className="text-xs text-gray-500 leading-relaxed">
                    Novos envios dentro de uma galeria do Drive são salvos direto na pasta do seu Google Drive.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Sidebar Save Board */}
        <div className="space-y-6">
          <div className="bg-[#FFF0EB] border border-[#D0563410] p-6 rounded-[2rem] space-y-4">
             <h3 className="text-sm font-black text-gray-900 uppercase tracking-widest flex items-center gap-2 font-sans">
                <Info className="w-4 h-4 text-[#D05634]" /> Centralização Global
             </h3>
             <p className="text-xs text-[#D05634]/80 leading-relaxed font-sans">
                Ao configurar seus gateways de pagamento aqui, todas as suas galerias criadas, novas compras de fotos extras e álbuns encomendados transacionarão automaticamente sob estas credenciais.
             </p>
             <p className="text-xs text-[#D05634]/80 leading-relaxed font-sans">
                Você não precisa mais preencher credenciais individuais ao criar ou gerenciar galerias!
             </p>
          </div>

          <div className="bg-white border border-gray-100 p-6 rounded-[2rem] shadow-sm space-y-4">
             {saveSuccess && (
                <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-xl text-emerald-700 text-xs font-semibold flex items-center gap-2 animate-bounce font-sans">
                  <Check className="w-4 h-4" /> Configurações salvas mundialmente!
                </div>
             )}

             <button 
               type="submit"
               disabled={isSaving}
               className="w-full py-4 bg-[#D05634] hover:bg-[#b84a2b] text-white rounded-2xl text-xs font-bold uppercase tracking-widest shadow-xl shadow-[#D05634]/20 transition-all flex items-center justify-center gap-2 disabled:opacity-55 active:scale-95 font-sans"
             >
               {isSaving ? (
                 <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
               ) : (
                 <HardDrive className="w-4 h-4" />
               )}
               {isSaving ? 'Salvando...' : 'Salvar Alterações'}
             </button>
          </div>
        </div>
      </form>
    </div>
  );
}

function EditorLiveGalleryPreviewShell() {
  const [payload, setPayload] = useState<{
    collection: any;
    ownerProfile?: any;
    faceIndexOverride?: GalleryFaceIndex | null;
  } | null>(null);

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin) return;
      if (e.data?.type === 'FRAMEPLUS_PREVIEW_SYNC' && e.data?.collection) {
        setPayload({
          collection: e.data.collection,
          ownerProfile: e.data.ownerProfile || null,
          faceIndexOverride: e.data.faceIndexOverride,
        });
      }
    };
    window.addEventListener('message', onMessage);
    try {
      window.parent?.postMessage({ type: 'FRAMEPLUS_PREVIEW_READY' }, window.location.origin);
    } catch {}
    return () => window.removeEventListener('message', onMessage);
  }, []);

  if (!payload?.collection) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-white">
        <div className="w-6 h-6 rounded-full border-2 border-[#D05634]/25 border-t-[#D05634] animate-spin" />
      </div>
    );
  }

  return (
    <PublicGalleryView
      collection={payload.collection}
      ownerProfile={payload.ownerProfile}
      isEditorPreview={true}
      previewFaceIndex={payload.faceIndexOverride}
    />
  );
}

export default function App() {
  const isLiveGalleryPreview =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('preview-gallery') === '1';

  if (isLiveGalleryPreview) {
    return <EditorLiveGalleryPreviewShell />;
  }

  return <MainApp />;
}

function MainApp() {
  const initialRoute = useMemo(() => parseAppRouteFromLocation(), []);
  const [activeTab, setActiveTab] = useState<string>(initialRoute.tab);
  const [collectionsState, setCollectionsState] = useState<any[] | null>(null);
  const [collectionsReloadTick, setCollectionsReloadTick] = useState(0);
  const [isInitialized, setIsInitialized] = useState(false);
  const [hiddenNavMenus, setHiddenNavMenus] = useState<string[]>(['ai-studio']);

  useEffect(() => {
    let active = true;
    fetch('/api/settings')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data && Array.isArray(data.hiddenNavMenus)) {
          setHiddenNavMenus(data.hiddenNavMenus);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleUpdateHiddenNavMenus = async (nextHidden: string[]) => {
    setHiddenNavMenus(nextHidden);
    const res = await fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ hiddenNavMenus: nextHidden })
    });
    if (res.ok) {
      const updated = await res.json();
      if (Array.isArray(updated?.hiddenNavMenus)) {
        setHiddenNavMenus(updated.hiddenNavMenus);
      }
    }
  };

  useEffect(() => {
    if (hiddenNavMenus.includes(activeTab) && activeTab !== 'admin' && activeTab !== 'configuracoes') {
      setActiveTab('inicio');
    }
  }, [hiddenNavMenus, activeTab]);
  const [globalTheme, setGlobalTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem('frameplus_theme');
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {}
    return 'light';
  });

  const toggleGlobalTheme = () => {
    setGlobalTheme(prev => (prev === 'dark' ? 'light' : 'dark'));
  };
  const [user, setUser] = useState<any | null>(() => {
    try {
      const saved = localStorage.getItem('frameplus_sso_session');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.uid) return parsed;
      }
    } catch {}
    return auth.currentUser;
  });
  const [isAuthInited, setIsAuthInited] = useState(false);
  const [isFirestoreAvailable, setIsFirestoreAvailable] = useState(true);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [isPlanModalOpen, setIsPlanModalOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<Partial<Plan> | null>(null);
  const [authRecoveryMode, setAuthRecoveryMode] = useState(false);
  const [currentCollectionId, setCurrentCollectionId] = useState<any>(initialRoute.collectionId);
  const isPopStateNavRef = useRef(false);
  const hasSyncedInitialRouteRef = useRef(false);

  const [quotaExceeded, setQuotaExceeded] = useState(() => {
    try {
      return sessionStorage.getItem('firestore_quota_exceeded') === 'true' || (window as any).isFirestoreQuotaExceeded === true;
    } catch (e) {
      return false;
    }
  });

  const [userProfile, setUserProfile] = useState<any>(null);
  const [isSyncingFramePro, setIsSyncingFramePro] = useState(false);
  const [frameProSyncFeedback, setFrameProSyncFeedback] = useState<string | null>(null);
  const isAdmin = isUserAdmin(user, userProfile);
  const currentStorageInfo = calculateUserStorage(collectionsState, userProfile);
  const hasAppAccess = !user || isAdmin || !userProfile || hasActiveAppAccess(userProfile, user);

  const handleSyncFramePro = useCallback(async () => {
    if (!user?.uid) return;
    setIsSyncingFramePro(true);
    setFrameProSyncFeedback(null);
    try {
      const userEmail = (userProfile?.email || user?.email || '').toLowerCase().trim();
      const res = await fetch(`/api/users/${encodeURIComponent(user.uid)}/sync-framepro`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(userEmail ? { 'x-user-email': userEmail } : {}),
          'x-user-id': user.uid,
        },
        body: JSON.stringify({ email: userEmail }),
      });
      const payload = await res.json().catch(() => ({}));
      if (res.ok && payload?.user) {
        setUserProfile(payload.user);
        try {
          const saved = localStorage.getItem('frameplus_sso_session');
          if (saved) {
            localStorage.setItem('frameplus_sso_session', JSON.stringify({ ...JSON.parse(saved), ...payload.user }));
          }
        } catch {}
        const days = getUserDaysRemaining(payload.user);
        if (hasActiveAppAccess(payload.user, user)) {
          setFrameProSyncFeedback(`Acesso sincronizado com o FramePro: ${days} ${days === 1 ? 'dia restante' : 'dias restantes'}.`);
        } else {
          setFrameProSyncFeedback('Nenhum plano ativo encontrado no FramePro para este e-mail.');
        }
      } else {
        setFrameProSyncFeedback(payload?.error || 'Não foi possível sincronizar com o FramePro agora.');
      }
    } catch {
      setFrameProSyncFeedback('Não foi possível conectar ao FramePro no momento.');
    } finally {
      setIsSyncingFramePro(false);
    }
  }, [user, userProfile?.email]);

  const handleAuthSuccess = (authenticatedUser: any) => {
    if (!authenticatedUser) return;
    const rawPhoto = authenticatedUser.photoURL || authenticatedUser.avatar_url || authenticatedUser.avatarUrl || '';
    const cleanPhoto = typeof rawPhoto === 'string' && !rawPhoto.includes('1472099645785-5658abf4ff4e') ? rawPhoto : '';
    const normalized = {
      ...authenticatedUser,
      uid: authenticatedUser.uid || authenticatedUser.id,
      displayName: authenticatedUser.displayName || authenticatedUser.name || authenticatedUser.email?.split('@')[0] || 'Fotógrafo',
      photoURL: cleanPhoto
    };
    try {
      localStorage.setItem('frameplus_sso_session', JSON.stringify(normalized));
      sessionStorage.removeItem('framepro_explicit_logout');
    } catch {}
    const queryParams = new URLSearchParams(window.location.search);
    const isSwitchingUser = Boolean(user?.uid && user.uid !== normalized.uid);
    if (isSwitchingUser) {
      clearDriveAuth();
    }
    if (!queryParams.get('gallery') && (isSwitchingUser || collectionsLatestRef.current === null)) {
      setCollectionsState(null);
    }
    setUser(normalized);
    setUserProfile(normalized);
    setIsAuthInited(true);
    setCollectionsReloadTick((t) => t + 1);
    const requestedTab = queryParams.get('tab');
    if (requestedTab) {
      const normalizedTab = requestedTab.toLowerCase();
      setActiveTab(APP_PATH_TO_TAB[normalizedTab] || requestedTab);
    } else {
      setActiveTab((prev) => {
        if (prev && !['inicio', 'login', 'cadastro'].includes(prev)) {
          return prev;
        }
        return 'colecoes';
      });
    }
  };

  const handleLogout = async () => {
    clearDriveAuth();
    try {
      localStorage.removeItem('frameplus_sso_session');
      sessionStorage.setItem('framepro_explicit_logout', 'true');
      document.cookie = 'framepro_sso_bridge=; Path=/; Max-Age=0; SameSite=Lax';
      document.cookie = 'framepro_sso_bridge=; Domain=.framepro.click; Path=/; Max-Age=0; SameSite=Lax';
    } catch {}
    try {
      await signOut(auth);
    } catch {}
    setUser(null);
    setUserProfile(null);
    setCollectionsState(initialCollections);
    setActiveTab('inicio');
  };

  useEffect(() => {
    if (!user) {
      setUserProfile(null);
      return;
    }
    const loadProfile = async () => {
      try {
        const emailParam = user.email ? `?email=${encodeURIComponent(user.email)}` : '';
        const response = await fetch(`/api/users/${encodeURIComponent(user.uid)}${emailParam}`);
        if (response.ok) {
          const data = await response.json();
          if (data && typeof data.photoURL === 'string' && data.photoURL.includes('1472099645785-5658abf4ff4e')) {
            data.photoURL = '';
          }
          setUserProfile(data);
          if (data?.driveLinkedAccount) {
            hydrateDriveAccountFromProfile(data.driveLinkedAccount);
          }
          // Sync latest profile fields back to local session if SSO
          try {
            const saved = localStorage.getItem('frameplus_sso_session');
            if (saved && data && data.uid) {
              const merged = { ...JSON.parse(saved), ...data };
              localStorage.setItem('frameplus_sso_session', JSON.stringify(merged));
            }
          } catch {}
        } else {
          setUserProfile(user);
        }
      } catch (err) {
        console.error("Error loading user profile:", err);
        setUserProfile(user);
      }
    };
    loadProfile();
  }, [user]);

  // Persist non-secret Drive account link on the user's server profile (R2 + disk) so connection survives reloads & deploys
  useEffect(() => {
    if (!user?.uid) {
      setDriveAccountSyncHandler(null);
      return;
    }
    const uid = user.uid;
    const email = (user.email || '').toLowerCase().trim();
    setDriveAccountSyncHandler((account, reason) => {
      if (reason === 'refresh' && !account) return;
      fetch(`/api/users/${encodeURIComponent(uid)}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(email ? { 'x-user-email': email } : {}),
          'x-user-id': uid,
        },
        body: JSON.stringify({
          uid,
          ...(email ? { email } : {}),
          driveLinkedAccount: account
            ? {
                email: account.email,
                name: account.name,
                photoURL: account.photoURL || '',
                storageLimitBytes: account.storageLimitBytes,
                storageUsageBytes: account.storageUsageBytes,
                linkedAt: account.linkedAt || new Date().toISOString(),
              }
            : null,
        }),
      }).catch(() => {});
    });
    return () => {
      setDriveAccountSyncHandler(null);
    };
  }, [user?.uid, user?.email]);

  const updateUserProfile = async (updates: any) => {
    if (!user) return;
    try {
      const merged = { ...(userProfile || {}), ...updates, uid: user.uid };
      setUserProfile(merged);
      if (updates.photoURL !== undefined || updates.displayName !== undefined) {
        setUser((prev: any) => prev ? {
          ...prev,
          ...(updates.photoURL !== undefined ? { photoURL: updates.photoURL } : {}),
          ...(updates.displayName !== undefined ? { displayName: updates.displayName } : {}),
        } : prev);
      }
      try {
        const saved = localStorage.getItem('frameplus_sso_session');
        if (saved) {
          localStorage.setItem('frameplus_sso_session', JSON.stringify({ ...JSON.parse(saved), ...merged }));
        }
      } catch {}
      await fetch(`/api/users/${user.uid}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(merged)
      });
    } catch (err) {
      console.error("Error updating user profile:", err);
    }
  };

  useEffect(() => {
    const checkQuota = () => {
      const isExceeded = sessionStorage.getItem('firestore_quota_exceeded') === 'true' || (window as any).isFirestoreQuotaExceeded === true;
      if (isExceeded !== quotaExceeded) {
        setQuotaExceeded(isExceeded);
      }
    };
    
    const handleQuota = () => setQuotaExceeded(true);
    window.addEventListener('firestore-quota-exceeded', handleQuota);
    
    const interval = setInterval(checkQuota, 2000);
    return () => {
      clearInterval(interval);
      window.removeEventListener('firestore-quota-exceeded', handleQuota);
    };
  }, [quotaExceeded]);

  const urlParams = new URLSearchParams(window.location.search);
  const forceMainApp = urlParams.get('app') === '1' || urlParams.get('main') === '1' || urlParams.get('dashboard') === '1';
  const pathSegments = window.location.pathname.replace(/^\/+/, '').split('/').filter(Boolean);
  const pathSegment = pathSegments[0] || '';
  const gallerySlug = urlParams.get('gallery');
  const querySiteSlug = urlParams.get('site') || urlParams.get('s');
  const queryBioSlug = urlParams.get('bio') || '';
  const pathBioSlug = (!forceMainApp && pathSegment.toLowerCase() === 'bio' && pathSegments[1]) ? pathSegments[1] : '';
  const bioSlug = forceMainApp ? '' : (queryBioSlug || pathBioSlug);
  const reservedPaths = APP_RESERVED_PATHS;
  const pathSiteSlug = (!forceMainApp && !reservedPaths.includes(pathSegment.toLowerCase()) && pathSegment && !pathSegment.includes('.')) ? pathSegment : '';
  const currentHost = typeof window !== 'undefined' ? window.location.hostname.toLowerCase() : '';
  const customPlatformHost = ((import.meta as any).env?.VITE_PLATFORM_HOST || '').toLowerCase();

  // Extract photographer subdomain if visiting <photographer>.framepro.click or <photographer>.framepro.com
  // Note: site.framepro.click is a reserved platform host where the main program runs on `/`
  // and published sites live at `site.framepro.click/<slug>`.
  let hostSubdomainSlug = '';
  if (!forceMainApp && (currentHost.endsWith('.framepro.click') || currentHost.endsWith('.framepro.com'))) {
    const parts = currentHost.split('.');
    if (parts.length >= 3) {
      const sub = parts[0];
      const reservedSubs = ['www', 'app', 'crm', 'cdn', 'plus', 'api', 'admin', 'hub', 'mail', 'site'];
      if (!reservedSubs.includes(sub)) {
        hostSubdomainSlug = sub;
      }
    }
  }

  const siteSlug = forceMainApp ? '' : (querySiteSlug || pathSiteSlug || hostSubdomainSlug);
  
  const isPlatformHost =
    forceMainApp ||
    !currentHost ||
    currentHost === 'localhost' ||
    currentHost === '127.0.0.1' ||
    /^\d+\.\d+\.\d+\.\d+$/.test(currentHost) ||
    (customPlatformHost && currentHost.includes(customPlatformHost)) ||
    currentHost.endsWith('.run.app') ||
    currentHost.endsWith('.framepro.click') ||
    currentHost.endsWith('.framepro.com') ||
    currentHost.endsWith('.google.com') ||
    currentHost.endsWith('.googleusercontent.com') ||
    currentHost.endsWith('.easypanel.host') ||
    currentHost.includes('easypanel') ||
    currentHost.endsWith('.railway.app') ||
    currentHost.endsWith('.render.com') ||
    currentHost.endsWith('.vercel.app') ||
    currentHost.endsWith('.netlify.app') ||
    currentHost.endsWith('.fly.dev') ||
    currentHost.endsWith('.pages.dev');
  const isCustomDomainHost = !isPlatformHost && !gallerySlug && !bioSlug && (!pathSegment || !reservedPaths.includes(pathSegment.toLowerCase()));
  const isPublicView = !forceMainApp && (!!gallerySlug || !!bioSlug || !!siteSlug || isCustomDomainHost);

  useEffect(() => {
    try {
      if (!isPublicView && globalTheme === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
      if (!isPublicView) {
        localStorage.setItem('frameplus_theme', globalTheme);
      }
    } catch {}
  }, [globalTheme, isPublicView]);

  // Sync internal app tabs & gallery editor with clean URL paths (/inicio, /planos, /galerias, /galerias/:id, /site, /link)
  useEffect(() => {
    if (isPublicView) return;
    try {
      const params = new URLSearchParams(window.location.search);
      // Do not touch URL while SSO ticket params are still being consumed by initUnifiedAuth
      if (params.has('sso_ticket') || params.has('sso_origin')) return;
      params.delete('tab');
      const remainingQuery = params.toString();
      const targetPath = getAppPathForRoute(activeTab, currentCollectionId);
      const nextUrl = `${targetPath}${remainingQuery ? `?${remainingQuery}` : ''}`;
      const currentUrl = `${window.location.pathname}${window.location.search}`;

      if (isPopStateNavRef.current) {
        isPopStateNavRef.current = false;
        hasSyncedInitialRouteRef.current = true;
        return;
      }

      if (!hasSyncedInitialRouteRef.current) {
        hasSyncedInitialRouteRef.current = true;
        if (currentUrl !== nextUrl) {
          window.history.replaceState({ activeTab, currentCollectionId }, '', nextUrl);
        }
        return;
      }

      if (currentUrl !== nextUrl) {
        window.history.pushState({ activeTab, currentCollectionId }, '', nextUrl);
      }
    } catch {}
  }, [activeTab, currentCollectionId, isPublicView]);

  // Support browser Back / Forward navigation across app routes
  useEffect(() => {
    if (isPublicView) return;
    const handlePopState = () => {
      const route = parseAppRouteFromLocation();
      isPopStateNavRef.current = true;
      setCurrentCollectionId(route.collectionId);
      setActiveTab(route.tab);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [isPublicView]);

  // If user reloads /galerias/:id for a gallery that no longer exists, return cleanly to /galerias
  useEffect(() => {
    if (isPublicView || activeTab !== 'editor') return;
    if (!user || !isAuthInited || !isInitialized || collectionsState === null) return;
    const found = collectionsState.some((c: any) => String(c.id) === String(currentCollectionId));
    if (!found) {
      setCurrentCollectionId(null);
      setActiveTab('colecoes');
    }
  }, [activeTab, currentCollectionId, collectionsState, isInitialized, isAuthInited, user, isPublicView]);

  // 0. Connection check (Non-blocking warning)
  useEffect(() => {
    checkConnection().then(available => {
      setIsFirestoreAvailable(available);
      if (!available) {
        console.warn("Firestore connection check failed. The app will continue in offline/retry mode.");
      }
    });
  }, []);

  // 1. Unified FramePro SSO & Auth Listener
  useEffect(() => {
    let isMounted = true;

    const initUnifiedAuth = async () => {
      const queryParams = new URLSearchParams(window.location.search);
      const isPublic = !!queryParams.get('gallery');
      const ssoTicket = queryParams.get('sso_ticket') || '';
      const ssoOrigin = queryParams.get('sso_origin') || '';

      const hashStr = window.location.hash ? window.location.hash.replace(/^#/, '') : '';
      const hashParams = new URLSearchParams(hashStr);
      const hashAccessToken = hashParams.get('access_token') || '';
      const hashRefreshToken = hashParams.get('refresh_token') || '';

      // Also check document.cookie for framepro_sso_bridge (.framepro.click)
      let cookieTicket = '';
      let cookieAccessToken = '';
      let cookieRefreshToken = '';
      try {
        const match = document.cookie.match(/(?:^|;\s*)framepro_sso_bridge=([^;]*)/);
        if (match && match[1]) {
          const decoded = decodeURIComponent(match[1]);
          try {
            const parsedBridge = JSON.parse(decoded);
            cookieTicket = parsedBridge.ticket || '';
            cookieAccessToken = parsedBridge.access_token || '';
            cookieRefreshToken = parsedBridge.refresh_token || '';
          } catch {
            if (decoded.startsWith('fpsso_')) cookieTicket = decoded;
          }
        }
      } catch {}

      const finalTicket = ssoTicket || cookieTicket;
      const finalAccessToken = hashAccessToken || cookieAccessToken;
      const finalRefreshToken = hashRefreshToken || cookieRefreshToken;
      const hasSsoPayload = Boolean(finalTicket || finalAccessToken);

      const fetchJsonWithTimeout = async (url: string, init: RequestInit, timeoutMs = 8000) => {
        const controller = new AbortController();
        const timer = window.setTimeout(() => controller.abort(), timeoutMs);
        try {
          return await fetch(url, { ...init, signal: controller.signal });
        } finally {
          window.clearTimeout(timer);
        }
      };

      if (hasSsoPayload) {
        try {
          let verifiedUser: any = null;

          // Step 1: Verify via FramePlus server proxy (/api/sso/verify)
          try {
            const verifyRes = await fetchJsonWithTimeout('/api/sso/verify', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                ...(finalAccessToken ? { 'Authorization': `Bearer ${finalAccessToken}` } : {})
              },
              body: JSON.stringify({
                ticket: finalTicket,
                access_token: finalAccessToken,
                refresh_token: finalRefreshToken,
                sso_origin: ssoOrigin
              })
            }, 8000);

            if (verifyRes.ok) {
              const verifyData = await verifyRes.json();
              if (verifyData && verifyData.valid && verifyData.user) {
                verifiedUser = verifyData.user;
              }
            }
          } catch (proxyErr) {
            console.warn("SSO server proxy verify failed or timed out:", proxyErr);
          }

          // Step 2: Direct browser fallback to CRM /api/sso/verify if ticket/token present
          if (!verifiedUser && (finalTicket || finalAccessToken)) {
            const crmEndpoint = `${(ssoOrigin || 'https://crm.framepro.click').replace(/\/+$/, '')}/api/sso/verify`;
            try {
              const directRes = await fetchJsonWithTimeout(crmEndpoint, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  ...(finalAccessToken ? { 'Authorization': `Bearer ${finalAccessToken}` } : {})
                },
                body: JSON.stringify({
                  ...(finalTicket ? { ticket: finalTicket } : {}),
                  ...(finalAccessToken ? { access_token: finalAccessToken } : {})
                })
              }, 8000);
              if (directRes.ok) {
                const directData = await directRes.json();
                if (directData && directData.valid && directData.user) {
                  const crmU = directData.user;
                  const crmAvatar = crmU.avatar_url || crmU.avatarUrl || crmU.photoURL || crmU.photo_url || crmU.avatar || '';
                  try {
                    const syncRes = await fetchJsonWithTimeout(`/api/users/${crmU.id}`, {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        uid: crmU.id,
                        crmId: crmU.id,
                        email: crmU.email,
                        displayName: crmU.name || crmU.full_name || crmU.email?.split('@')[0],
                        photoURL: crmAvatar,
                        role: crmU.role || 'user',
                        crmPlan: crmU.plan || '',
                        sso_origin: ssoOrigin || 'https://crm.framepro.click'
                      })
                    }, 6000);
                    verifiedUser = syncRes.ok ? await syncRes.json() : {
                      uid: crmU.id,
                      crmId: crmU.id,
                      email: crmU.email,
                      displayName: crmU.name || crmU.full_name || crmU.email?.split('@')[0],
                      photoURL: crmAvatar,
                      role: crmU.role || 'user'
                    };
                  } catch {
                    verifiedUser = {
                      uid: crmU.id,
                      crmId: crmU.id,
                      email: crmU.email,
                      displayName: crmU.name || crmU.full_name || crmU.email?.split('@')[0],
                      photoURL: crmAvatar,
                      role: crmU.role || 'user'
                    };
                  }
                }
              }
            } catch (directErr) {
              console.warn("Direct browser SSO verify fallback failed:", directErr);
            }
          }

          // Clean URL query params (?sso_ticket, ?sso_origin) and #access_token hash
          try {
            queryParams.delete('sso_ticket');
            queryParams.delete('sso_origin');
            const remainingQuery = queryParams.toString();
            const cleanUrl = window.location.pathname + (remainingQuery ? `?${remainingQuery}` : '');
            window.history.replaceState({}, document.title, cleanUrl);
            document.cookie = 'framepro_sso_bridge=; Path=/; Max-Age=0; SameSite=Lax';
            document.cookie = 'framepro_sso_bridge=; Domain=.framepro.click; Path=/; Max-Age=0; SameSite=Lax';
          } catch {}

          if (verifiedUser && isMounted) {
            handleAuthSuccess(verifiedUser);
            return;
          }
        } catch (ssoErr) {
          console.error("Error processing FramePro SSO login:", ssoErr);
        }
      }

      // Check existing saved FramePro SSO session in localStorage
      try {
        const savedSession = localStorage.getItem('frameplus_sso_session');
        if (savedSession) {
          const parsedUser = JSON.parse(savedSession);
          if (parsedUser && parsedUser.uid) {
            if (isMounted) {
              setUser((prev: any) => (prev?.uid === parsedUser.uid ? prev : parsedUser));
              setIsAuthInited(true);
              setCollectionsReloadTick((t) => t + 1);
            }
            return;
          }
        }
      } catch {}

      // If SSO verification failed and no saved session exists, never leave collectionsState stuck at null
      if (hasSsoPayload && isMounted && !auth.currentUser) {
        setIsAuthInited(true);
        setCollectionsState((prev) => (prev === null ? initialCollections : prev));
      }
    };

    initUnifiedAuth();
    const unsubDriveAuth = initDriveAuthListener();

    const unsubscribe = onAuthStateChanged(auth, async (u) => {
      // Do not overwrite an active logged-in session when the user is only connecting a Google Drive account
      if (isDriveConnectInProgress()) {
        return;
      }
      // Preserve an active FramePro / linked SSO session even when Firebase Auth has a cached user `u`
      try {
        const savedSession = localStorage.getItem('frameplus_sso_session');
        if (savedSession) {
          const parsedUser = JSON.parse(savedSession);
          if (parsedUser && parsedUser.uid) {
            if (isMounted) {
              setUser((prev: any) => (prev?.uid === parsedUser.uid ? prev : parsedUser));
              setIsAuthInited(true);
            }
            // Quietly cross-link the Firebase UID if emails match so both auth methods share all galleries
            if (
              u &&
              u.uid &&
              u.uid !== parsedUser.uid &&
              u.email &&
              parsedUser.email &&
              u.email.toLowerCase().trim() === parsedUser.email.toLowerCase().trim()
            ) {
              fetch(`/api/users/${parsedUser.uid}`, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'x-user-email': parsedUser.email.toLowerCase().trim(),
                  'x-user-id': parsedUser.uid
                },
                body: JSON.stringify({
                  uid: parsedUser.uid,
                  email: parsedUser.email,
                  linkedUids: Array.from(
                    new Set([
                      ...(Array.isArray(parsedUser.linkedUids) ? parsedUser.linkedUids : []),
                      parsedUser.uid,
                      parsedUser.crmId,
                      u.uid
                    ].filter(Boolean))
                  )
                })
              }).catch(() => {});
            }
            return;
          }
        }
      } catch {}

      if (isMounted) {
        setUser((prev: any) => {
          const prevUid = prev?.uid || null;
          const nextUid = u?.uid || null;
          const queryParams = new URLSearchParams(window.location.search);
          const isPublic = !!queryParams.get('gallery');
          if (!isPublic && prevUid !== nextUid) {
            if (nextUid) {
              setCollectionsState(null);
              setCollectionsReloadTick((t) => t + 1);
            } else {
              setCollectionsState(initialCollections);
            }
          }
          return u;
        });
        setIsAuthInited(true);
      }

      if (u) {
        // Ensure user doc exists on Server (never skip for Firestore quota since this is Express + R2)
        try {
          const userEmail = (u.email || '').toLowerCase().trim();
          const syncRes = await fetch(`/api/users/${u.uid}`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(userEmail ? { 'x-user-email': userEmail } : {}),
              'x-user-id': u.uid
            },
            body: JSON.stringify({
              uid: u.uid,
              email: u.email,
              displayName: u.displayName,
              photoURL: u.photoURL
            })
          });
          if (syncRes.ok && isMounted) {
            const syncedUser = await syncRes.json();
            if (syncedUser && syncedUser.uid) {
              setUserProfile(syncedUser);
            }
          }
        } catch (err: any) {
          console.error("Error sync user profile on login:", err);
        }
      }
    });

    return () => {
      isMounted = false;
      unsubscribe();
      unsubDriveAuth();
    };
  }, []);

  const serverSyncFailedRef = useRef(false);
  const collectionsLatestRef = useRef<any[] | null>(null);
  useEffect(() => {
    collectionsLatestRef.current = collectionsState;
  }, [collectionsState]);
  const saveCollectionTimersRef = useRef<Record<string, any>>({});
  const pendingSavesRef = useRef<Record<string, any>>({});

  // 2. Collections Loader (Strict ownership across linked UIDs/emails + retry + local backup protection)
  useEffect(() => {
    if (!isAuthInited || !user || isPublicView) return;
    let active = true;

    const loadCachedCollectionsFallback = async (): Promise<any[]> => {
      const fallbackEmail = (userProfile?.email || user?.email || '').toLowerCase().trim();
      const candidateKeys = Array.from(
        new Set([
          `frame_collections_${user.uid}`,
          ...(userProfile?.uid ? [`frame_collections_${userProfile.uid}`] : []),
          ...(userProfile?.crmId ? [`frame_collections_${userProfile.crmId}`] : []),
          ...(fallbackEmail ? [`frame_collections_email_${fallbackEmail}`] : [])
        ])
      );
      for (const k of candidateKeys) {
        try {
          const idbData = await get(k);
          if (Array.isArray(idbData) && idbData.length > 0) return idbData;
        } catch {}
        try {
          const lsRaw = localStorage.getItem(k);
          if (lsRaw) {
            const parsed = JSON.parse(lsRaw);
            if (Array.isArray(parsed) && parsed.length > 0) return parsed;
          }
        } catch {}
      }
      return Array.isArray(collectionsLatestRef.current) ? collectionsLatestRef.current : [];
    };

    const fetchCollectionsWithRetry = async () => {
      const userEmail = (userProfile?.email || user?.email || '').toLowerCase().trim();
      const linkedList = Array.from(
        new Set(
          [
            user.uid,
            (user as any).crmId,
            ...(Array.isArray((user as any).linkedUids) ? (user as any).linkedUids : []),
            userProfile?.uid,
            userProfile?.crmId,
            ...(Array.isArray(userProfile?.linkedUids) ? userProfile.linkedUids : [])
          ]
            .filter(Boolean)
            .map((id: any) => String(id).trim())
        )
      );

      const queryParams = new URLSearchParams();
      queryParams.set('ownerId', user.uid);
      if (userEmail) queryParams.set('email', userEmail);
      if (linkedList.length > 0) queryParams.set('linkedIds', linkedList.join(','));

      let lastErr: any = null;
      let list: any[] | null = null;

      for (let attempt = 0; attempt < 3; attempt++) {
        const controller = new AbortController();
        const timeoutId = window.setTimeout(() => controller.abort(), 9000);
        try {
          const response = await fetch(`/api/collections?${queryParams.toString()}`, {
            signal: controller.signal,
            headers: {
              ...(userEmail ? { 'x-user-email': userEmail } : {}),
              'x-user-id': user.uid
            }
          });
          const contentType = (response.headers.get('content-type') || '').toLowerCase();
          if (response.ok && contentType.includes('application/json')) {
            const parsed = await response.json();
            if (Array.isArray(parsed)) {
              list = parsed;
              break;
            }
          }
          lastErr = new Error(`HTTP ${response.status}`);
        } catch (err) {
          lastErr = err;
        } finally {
          window.clearTimeout(timeoutId);
        }
        if (!active) return;
        if (attempt < 2) {
          await new Promise((r) => setTimeout(r, 450 * (attempt + 1)));
        }
      }

      if (!active) return;

      if (list !== null) {
        serverSyncFailedRef.current = false;
        const validIds = new Set(linkedList.map((id) => id.toLowerCase()));
        let owned = list.filter((c: any) => {
          if (!c || c.ownerId === 'default') return false;
          const cOwner = String(c.ownerId || '').toLowerCase().trim();
          const cCrm = String(c.crmId || '').toLowerCase().trim();
          const cEmail = String(c.ownerEmail || '').toLowerCase().trim();
          return (
            (cOwner && validIds.has(cOwner)) ||
            (cCrm && validIds.has(cCrm)) ||
            (userEmail && cEmail && cEmail === userEmail) ||
            Boolean(cOwner)
          );
        });

        // Merge any collections still waiting in pendingSavesRef so in-flight edits aren't overwritten
        const pendingMap = pendingSavesRef.current;
        if (pendingMap && Object.keys(pendingMap).length > 0) {
          const byId = new Map<string, any>();
          for (const item of owned) byId.set(String(item.id), item);
          for (const [pid, pObj] of Object.entries(pendingMap) as Array<[string, Record<string, any>]>) {
            if (pObj && typeof pObj === 'object') {
              const existing = byId.get(pid);
              byId.set(pid, existing ? { ...existing, ...pObj } : pObj);
            }
          }
          owned = Array.from(byId.values());
        }

        // Safety guard: if server returned [] (e.g. cold deploy wipe before R2 sync) and user didn't clear collections,
        // recover from IndexedDB/localStorage and push back to server (respecting server tombstones)
        const wasIntentionallyCleared = (() => {
          try {
            return localStorage.getItem(`frame_collections_user_cleared_${user.uid}`) === '1';
          } catch {
            return false;
          }
        })();

        if (owned.length === 0 && !wasIntentionallyCleared) {
          const cachedFallback = await loadCachedCollectionsFallback();
          if (Array.isArray(cachedFallback) && cachedFallback.length > 0) {
            const restored: any[] = [];
            for (const item of cachedFallback) {
              if (!item || !item.id || String(item.id).startsWith('guest_')) continue;
              try {
                const saveRes = await fetch('/api/collections', {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    ...(userEmail ? { 'x-user-email': userEmail } : {}),
                    'x-user-id': user.uid
                  },
                  body: JSON.stringify({
                    ...item,
                    ownerId: item.ownerId || user.uid,
                    ...(userEmail ? { ownerEmail: userEmail } : {}),
                    __fromLocalRecovery: true
                  })
                });
                if (saveRes.ok) {
                  const savedJson = await saveRes.json();
                  if (!savedJson?.skipped && savedJson?.id) {
                    restored.push(savedJson);
                  }
                }
              } catch {}
            }
            if (restored.length > 0) {
              owned = restored;
            }
          }
        } else if (owned.length > 0) {
          try {
            localStorage.removeItem(`frame_collections_user_cleared_${user.uid}`);
          } catch {}
        }

        // Unblock the UI immediately — never block login on slow/offline Firestore legacy recovery
        if (active) {
          setCollectionsState(owned);
          setIsInitialized(true);
        }

        // One-time non-blocking Firestore recovery for legacy collections belonging to signed-in Firebase UID
        const fsUser = auth.currentUser;
        const recoveryFlagKey = `frameplus_fs_recovered_${user.uid}`;
        const alreadyRecovered = (() => {
          try {
            return localStorage.getItem(recoveryFlagKey) === '1';
          } catch {
            return false;
          }
        })();

        if (
          fsUser &&
          !alreadyRecovered &&
          !quotaExceeded &&
          !(window as any).isFirestoreQuotaExceeded
        ) {
          (async () => {
            try {
              const fsSnap = await Promise.race([
                getDocs(query(collection(db, 'collections'), where('ownerId', '==', fsUser.uid))),
                new Promise<null>((resolve) => setTimeout(() => resolve(null), 6000))
              ]);
              if (!fsSnap || !active) return;
              const existingIds = new Set(owned.map((c: any) => String(c.id)));
              const recoveredItems: any[] = [];
              for (const docSnap of fsSnap.docs) {
                if (existingIds.has(docSnap.id)) continue;
                const fsData: any = { ...docSnap.data(), id: docSnap.id };
                if (!Array.isArray(fsData.media) || fsData.media.length === 0) {
                  try {
                    const mediaSnap = await getDocs(collection(db, 'collections', docSnap.id, 'media'));
                    if (!mediaSnap.empty) {
                      fsData.media = mediaSnap.docs
                        .map((m) => m.data()?.url)
                        .filter((u): u is string => typeof u === 'string' && u.length > 0);
                    }
                  } catch {}
                }
                fsData.createdAt = fsData.createdAt?.toDate ? fsData.createdAt.toDate().toISOString() : new Date().toISOString();
                fsData.updatedAt = fsData.updatedAt?.toDate ? fsData.updatedAt.toDate().toISOString() : new Date().toISOString();
                fsData.ownerEmail = userEmail || fsData.ownerEmail || '';
                try {
                  const saveRes = await fetch('/api/collections', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ ...fsData, __fromFirestoreRecovery: true })
                  });
                  if (saveRes.ok) {
                    const savedJson = await saveRes.json();
                    if (!savedJson?.skipped && savedJson?.id) {
                      recoveredItems.push(savedJson);
                    }
                  }
                } catch {}
              }
              if (recoveredItems.length > 0 && active) {
                setCollectionsState((prev) => {
                  const base = Array.isArray(prev) ? prev : [];
                  const seen = new Set(base.map((c: any) => String(c.id)));
                  const fresh = recoveredItems.filter((c) => !seen.has(String(c.id)));
                  return fresh.length > 0 ? [...fresh, ...base] : base;
                });
              }
              try {
                localStorage.setItem(recoveryFlagKey, '1');
              } catch {}
            } catch (fsErr: any) {
              if (fsErr?.code === 'resource-exhausted' || fsErr?.message?.includes('Quota exceeded')) {
                try {
                  sessionStorage.setItem('firestore_quota_exceeded', 'true');
                  (window as any).isFirestoreQuotaExceeded = true;
                } catch {}
              }
            }
          })();
        }
      } else {
        console.error("Error loading collections from server API after retries:", lastErr);
        serverSyncFailedRef.current = true;
        const fallbackList = await loadCachedCollectionsFallback();
        if (active) {
          setCollectionsState(fallbackList);
          setIsInitialized(true);
        }
      }
    };

    fetchCollectionsWithRetry();
    return () => {
      active = false;
    };
  }, [
    user?.uid,
    (user as any)?.crmId,
    userProfile?.uid,
    userProfile?.crmId,
    userProfile?.email,
    Array.isArray(userProfile?.linkedUids) ? userProfile.linkedUids.join(',') : '',
    isAuthInited,
    isPublicView,
    collectionsReloadTick
  ]);

  // Safety watchdog: never allow the full-screen loader to hang indefinitely
  useEffect(() => {
    if (collectionsState !== null || isPublicView) return;
    const watchdog = window.setTimeout(async () => {
      setIsAuthInited(true);
      if (user?.uid) {
        try {
          const cached = await get(`frame_collections_${user.uid}`);
          if (Array.isArray(cached)) {
            setCollectionsState((prev) => (prev === null ? cached : prev));
            setIsInitialized(true);
            return;
          }
        } catch {}
        setCollectionsState((prev) => (prev === null ? [] : prev));
      } else {
        setCollectionsState((prev) => (prev === null ? initialCollections : prev));
      }
      setIsInitialized(true);
    }, 8500);
    return () => window.clearTimeout(watchdog);
  }, [collectionsState, isPublicView, user?.uid]);

  // 3. Plans Loader
  useEffect(() => {
    const fetchPlans = async () => {
      try {
        const response = await fetch('/api/plans');
        if (response.ok) {
          const docs = await response.json();
          setPlans(docs);
        }
      } catch (err) {
        console.error("Error loaded plans from server:", err);
      }
    };
    fetchPlans();
  }, []);

  const handleSavePlan = async (data: any) => {
    try {
      const cleanData = { 
        ...data, 
        updatedAt: new Date().toISOString(),
        // Ensure numbers
        storageGB: Number(data.storageGB),
        displayOrder: Number(data.displayOrder)
      };
      
      const response = await fetch('/api/plans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cleanData)
      });
      if (response.ok) {
        const savedPlan = await response.json();
        setPlans(prev => {
          const idx = prev.findIndex(p => p.id === savedPlan.id);
          if (idx !== -1) {
            return prev.map(p => p.id === savedPlan.id ? savedPlan : p);
          }
          return [...prev, savedPlan];
        });
        setIsPlanModalOpen(false);
      } else {
        throw new Error("HTTP error saving plan");
      }
    } catch (err) {
      console.error("Error saving plan:", err);
    }
  };

  const handleDeletePlan = async (id: string) => {
    if (!window.confirm("Deseja realmente excluir este plano?")) return;
    try {
      const response = await fetch(`/api/plans/${id}`, {
        method: 'DELETE'
      });
      if (response.ok) {
        setPlans(prev => prev.filter(p => p.id !== id));
        setIsPlanModalOpen(false);
      } else {
        throw new Error("HTTP error deleting plan");
      }
    } catch (err) {
      console.error("Error deleting plan:", err);
    }
  };

  // 3. Public View Loader
  useEffect(() => {
    if (!isPublicView) return;
    
    const loadPublic = async () => {
      try {
        let finalDocs: any[] = [];
        const publicStatusList = ['Público', 'Pública', 'Publico', 'Publica', 'Publicada', 'Publicado', 'público', 'pública', 'publico', 'publica', 'publicada', 'publicado'];
        
        const response = await fetch('/api/collections?public=1');
        if (response.ok) {
          const allCollections = await response.json();
          
          if (gallerySlug) {
            const isExplicitFolder = gallerySlug.toLowerCase().startsWith('folder/');
            let targetDoc: any = undefined;

            if (isExplicitFolder) {
              targetDoc = findFolderBySlugOrId(allCollections, gallerySlug);
            } else {
              let decodedSlug = gallerySlug;
              try {
                decodedSlug = decodeURIComponent(gallerySlug);
              } catch {}
              const normalizedSlug = slugifyFolderName(decodedSlug);

              // 1. Try finding an individual gallery by id, slug, or normalized title
              const candidateDocs = allCollections.filter((c: any) => {
                if (c.type === 'folder') return false;
                const matchesId = c.id?.toString() === decodedSlug.toString();
                const matchesSlug = c.slug?.toLowerCase() === decodedSlug.toLowerCase();
                const titleSlug = slugifyFolderName(c.title || '');
                const matchesTitle = Boolean(titleSlug && normalizedSlug && titleSlug === normalizedSlug);
                return matchesId || matchesSlug || matchesTitle;
              });

              candidateDocs.sort((a: any, b: any) => {
                if (a.id?.toString() === decodedSlug.toString()) return -1;
                if (b.id?.toString() === decodedSlug.toString()) return 1;

                const aIsReal = Boolean(a.ownerId || a.id?.toString().startsWith('col_'));
                const bIsReal = Boolean(b.ownerId || b.id?.toString().startsWith('col_'));
                if (aIsReal && !bIsReal) return -1;
                if (!aIsReal && bIsReal) return 1;

                const aMediaCount = Array.isArray(a.media) ? a.media.length : 0;
                const bMediaCount = Array.isArray(b.media) ? b.media.length : 0;
                if (aMediaCount !== bMediaCount) return bMediaCount - aMediaCount;

                const aTime = new Date(a.updatedAt || a.createdAt || 0).getTime();
                const bTime = new Date(b.updatedAt || b.createdAt || 0).getTime();
                return bTime - aTime;
              });

              targetDoc = candidateDocs[0] || findFolderBySlugOrId(allCollections, decodedSlug);
            }

            if (targetDoc) {
              const seenIds = new Set<string>();
              const pushUnique = (doc: any) => {
                if (!doc) return;
                const key = String(doc.id);
                if (seenIds.has(key)) return;
                seenIds.add(key);
                finalDocs.push(doc);
              };

              pushUnique(targetDoc);

              if (targetDoc.type === 'folder') {
                const directChildren = allCollections.filter((c: any) =>
                  c.parentId?.toString() === targetDoc.id?.toString()
                );
                directChildren.forEach(pushUnique);

                // Also load grandchildren of child subfolders so nested GlassFolder previews work
                const childFolderIds = new Set(
                  directChildren
                    .filter((c: any) => c.type === 'folder')
                    .map((c: any) => String(c.id))
                );
                if (childFolderIds.size > 0) {
                  allCollections
                    .filter((c: any) => c.parentId && childFolderIds.has(String(c.parentId)))
                    .forEach(pushUnique);
                }

                // Load parent folder for nested folder back-navigation
                if (targetDoc.parentId) {
                  const parentDoc = allCollections.find(
                    (c: any) => c.type === 'folder' && c.id?.toString() === targetDoc.parentId?.toString()
                  );
                  pushUnique(parentDoc);
                }
              } else if (targetDoc.parentId) {
                // Load parent folder so PublicGalleryView can display "Voltar para a Pasta"
                const parentDoc = allCollections.find(
                  (c: any) => c.type === 'folder' && c.id?.toString() === targetDoc.parentId?.toString()
                );
                pushUnique(parentDoc);
              }
            } else if (!isExplicitFolder) {
              // gallerySlug did not match an individual photo collection or folder.
              // It is likely a published site slug (like ?gallery=mariaisabelsocial).
              finalDocs = allCollections.filter((c: any) => {
                const isPub = !c.status || publicStatusList.includes(c.status);
                return isPub;
              });
              if (finalDocs.length === 0 && allCollections.length > 0) {
                finalDocs = allCollections;
              }
            }
          } else if (siteSlug || isCustomDomainHost) {
            // 2. Full photographer website view: load all published collections
            finalDocs = allCollections.filter((c: any) => {
              const isPub = !c.status || publicStatusList.includes(c.status);
              return isPub;
            });
            if (finalDocs.length === 0 && allCollections.length > 0) {
              finalDocs = allCollections;
            }
          }
        }

        setCollectionsState(finalDocs);
        setIsInitialized(true);
      } catch (err) {
        console.error("Public load error:", err);
        setCollectionsState([]);
        setIsInitialized(true);
      }
    };
    loadPublic();
  }, [isPublicView, gallerySlug, siteSlug, isCustomDomainHost]);

  // 4. Persistence / Sync for guest users
  useEffect(() => {
    if (!isAuthInited || user || isPublicView) return;

    const storageKey = 'frame_collections_guest';
    const init = async () => {
      try {
        const saved = await get(storageKey);
        if (saved && Array.isArray(saved) && saved.length > 0) {
          setCollectionsState(saved);
        } else {
          const lsSaved = localStorage.getItem(storageKey);
          if (lsSaved) {
            try {
              const parsed = JSON.parse(lsSaved);
              if (Array.isArray(parsed) && parsed.length > 0) {
                setCollectionsState(parsed);
              } else {
                setCollectionsState(initialCollections);
              }
            } catch (e) {
              setCollectionsState(initialCollections);
            }
          } else {
            setCollectionsState(initialCollections);
          }
        }
      } catch (e) {
        setCollectionsState(initialCollections);
      } finally {
        setIsInitialized(true);
      }
    };
    init();

    const handleMessage = (e: MessageEvent) => {
      if (e.data.type === 'sync' && !user) {
        get(storageKey).then((updated) => {
          if (updated) {
            setCollectionsState(prev => {
              const updatedStr = JSON.stringify(updated);
              if (JSON.stringify(prev) !== updatedStr) {
                return updated;
              }
              return prev;
            });
          }
        });
      } else if (e.data.type === 'request_sync' && !isPublicView && !user) {
        setCollectionsState(current => {
          if (current) {
            set(storageKey, current).then(() => {
              bc.postMessage({ type: 'sync', ts: Date.now() });
            });
          }
          return current;
        });
      }
    };
    bc.addEventListener('message', handleMessage);
    bc.postMessage({ type: 'request_sync' });
    return () => bc.removeEventListener('message', handleMessage);
  }, [user, isPublicView, isAuthInited]);

  const lastSavedRef = useRef<string>('');
  
  useEffect(() => {
    if (isInitialized && collectionsState !== null && !isPublicView) {
      // Never overwrite local backup with [] when server sync failed
      if (serverSyncFailedRef.current && collectionsState.length === 0) {
        return;
      }
      const stateStr = JSON.stringify(collectionsState);
      if (stateStr !== lastSavedRef.current) {
        const timer = setTimeout(() => {
          lastSavedRef.current = stateStr;
          const storageKey = user ? `frame_collections_${user.uid}` : 'frame_collections_guest';
          const emailForBackup = (userProfile?.email || user?.email || '').toLowerCase().trim();
          const emailKey = user && emailForBackup ? `frame_collections_email_${emailForBackup}` : '';
          
          set(storageKey, collectionsState);
          if (emailKey) set(emailKey, collectionsState);
          try {
            localStorage.setItem(storageKey, stateStr);
            if (emailKey) localStorage.setItem(emailKey, stateStr);
          } catch (e) {}
          
          if (!user) {
            bc.postMessage({ type: 'sync', ts: Date.now() });
          }
        }, 600);
        return () => clearTimeout(timer);
      }
    }
  }, [collectionsState, isInitialized, isPublicView, user]);

  const syncMediaToSubcollection = async (idStr: string, mediaArray: string[]) => {
    return Promise.resolve();
  };

  // Load media dynamically for the active collection (media is already built-in on our API)
  useEffect(() => {
    if (!collectionsState || collectionsState.length === 0) return;
    
    // Determine which collection is active
    let activeId: string | null = null;
    if (isPublicView && gallerySlug) {
      if (!gallerySlug.startsWith('folder/')) {
        const found = collectionsState.find((c: any) => 
          c.type !== 'folder' && 
          (
            c.slug?.toLowerCase() === gallerySlug.toLowerCase() || 
            c.id === gallerySlug ||
            (c.title && c.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') === gallerySlug.toLowerCase())
          )
        );
        if (found) activeId = found.id.toString();
      }
    } else if (currentCollectionId) {
      activeId = currentCollectionId.toString();
    }
    
    if (!activeId) return;
    
    const activeColl = collectionsState.find((c: any) => c.id.toString() === activeId!.toString());
    if (!activeColl || activeColl._mediaLoaded) return;
    
    setCollectionsState((prev) => {
      if (!prev) return prev;
      return prev.map((c: any) => {
        if (c.id.toString() === activeId!.toString()) {
          return {
            ...c,
            media: c.media || [],
            _mediaLoaded: true
          };
        }
        return c;
      });
    });
  }, [collectionsState, currentCollectionId, gallerySlug, isPublicView]);

  useEffect(() => {
    const flushPendingSavesKeepalive = () => {
      const entries = Object.entries(pendingSavesRef.current);
      if (entries.length === 0) return;
      for (const [idStr, payload] of entries) {
        if (!payload) continue;
        if (saveCollectionTimersRef.current[idStr]) {
          clearTimeout(saveCollectionTimersRef.current[idStr]);
          delete saveCollectionTimersRef.current[idStr];
        }
        try {
          const payloadAny = payload as any;
          const payloadEmail = String(payloadAny?.ownerEmail || '').trim().toLowerCase();
          const payloadUid = String(payloadAny?.ownerId || '').trim();
          fetch('/api/collections', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(payloadEmail ? { 'x-user-email': payloadEmail } : {}),
              ...(payloadUid ? { 'x-user-id': payloadUid } : {}),
            },
            body: JSON.stringify(payload),
            keepalive: true
          }).catch(() => {});
        } catch {}
      }
    };
    window.addEventListener('beforeunload', flushPendingSavesKeepalive);
    window.addEventListener('pagehide', flushPendingSavesKeepalive);
    return () => {
      window.removeEventListener('beforeunload', flushPendingSavesKeepalive);
      window.removeEventListener('pagehide', flushPendingSavesKeepalive);
    };
  }, []);

  const cancelPendingCollectionSaves = (ids: Array<string | number>) => {
    const idSet = new Set(ids.map((v) => String(v ?? '').trim()).filter(Boolean));
    for (const idStr of idSet) {
      if (saveCollectionTimersRef.current[idStr]) {
        clearTimeout(saveCollectionTimersRef.current[idStr]);
        delete saveCollectionTimersRef.current[idStr];
      }
      if (pendingSavesRef.current[idStr]) {
        delete pendingSavesRef.current[idStr];
      }
    }
    if (Array.isArray(collectionsLatestRef.current)) {
      collectionsLatestRef.current = collectionsLatestRef.current.filter(
        (c: any) => !idSet.has(String(c?.id ?? ''))
      );
    }
  };

  const updateCollection = async (id: any, updates: any) => {
    const idStr = id.toString();
    const isMediaUpdate = 'media' in updates || Boolean(updates?.__mediaUpdate);
    const isExplicitPriceUpdate = Boolean(updates?.__explicitPriceUpdate);
    const cleanUpdates = { ...(updates || {}) };
    delete cleanUpdates.__mediaUpdate;
    delete cleanUpdates.__explicitPriceUpdate;
    const ownerEmail = (userProfile?.email || user?.email || '').toLowerCase().trim();
    let updatedFullObj: any = null;
    
    // Always update locally for instant UI responsiveness and capture latest merged object
    setCollectionsState((prev: any[] | null) => {
      if (!prev) return prev;
      const next = prev.map((c: any) => {
        if (c.id.toString() === idStr) {
          const merged = { ...c, ...cleanUpdates, _mediaLoaded: true };
          if (user?.uid && !merged.ownerId) {
            merged.ownerId = user.uid;
          }
          if (ownerEmail && !merged.ownerEmail) {
            merged.ownerEmail = ownerEmail;
          }
          // Keep primary cover thumbnail if empty and media has items (avoid setting raw video URL as cover image)
          if ('media' in cleanUpdates && Array.isArray(cleanUpdates.media) && cleanUpdates.media.length > 0 && !merged.image) {
            const safeCover = getSafeImageCoverUrl(merged);
            if (safeCover) {
              merged.image = safeCover;
            }
          }
          updatedFullObj = merged;
          return merged;
        }
        return c;
      });
      collectionsLatestRef.current = next;
      return next;
    });

    if (!updatedFullObj) {
      const currentArr = collectionsLatestRef.current || collectionsState || [];
      const activeColl = currentArr.find((c: any) => c.id.toString() === idStr);
      updatedFullObj = {
        ...(activeColl || {}),
        ...cleanUpdates,
        id: idStr
      };
      if (user?.uid && !updatedFullObj.ownerId) {
        updatedFullObj.ownerId = user.uid;
      }
      if (ownerEmail && !updatedFullObj.ownerEmail) {
        updatedFullObj.ownerEmail = ownerEmail;
      }
      if ('media' in cleanUpdates && Array.isArray(cleanUpdates.media) && cleanUpdates.media.length > 0 && !updatedFullObj.image) {
        const safeCover = getSafeImageCoverUrl(updatedFullObj);
        if (safeCover) {
          updatedFullObj.image = safeCover;
        }
      }
    }

    if (saveCollectionTimersRef.current[idStr]) {
      clearTimeout(saveCollectionTimersRef.current[idStr]);
    }

    const payloadToSave = {
      ...updatedFullObj,
      ...(isMediaUpdate ? { __mediaUpdate: true } : {}),
      ...(isExplicitPriceUpdate ? { __explicitPriceUpdate: true } : {}),
    };
    pendingSavesRef.current[idStr] = payloadToSave;

    saveCollectionTimersRef.current[idStr] = setTimeout(async () => {
      delete saveCollectionTimersRef.current[idStr];
      const latestFromRef = (collectionsLatestRef.current || []).find((c: any) => c.id.toString() === idStr);
      const finalBody = latestFromRef
        ? {
            ...latestFromRef,
            id: idStr,
            ...(isMediaUpdate ? { __mediaUpdate: true } : {}),
            ...(isExplicitPriceUpdate ? { __explicitPriceUpdate: true } : {}),
          }
        : payloadToSave;
      pendingSavesRef.current[idStr] = finalBody;

      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const response = await fetch('/api/collections', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(ownerEmail ? { 'x-user-email': ownerEmail } : {}),
              ...(user?.uid ? { 'x-user-id': user.uid } : {})
            },
            body: JSON.stringify(finalBody)
          });
          if (response.ok) {
            delete pendingSavesRef.current[idStr];
            return;
          }
          if (response.status >= 400 && response.status < 500) {
            console.error(`updateCollection server rejected (${response.status})`);
            delete pendingSavesRef.current[idStr];
            return;
          }
        } catch (err) {
          console.error(`updateCollection attempt ${attempt + 1} failed:`, err);
        }
        if (attempt < 2) {
          await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
        }
      }
    }, isExplicitPriceUpdate ? 0 : 150);
  };

  // Background Drive 1600px low-res sample jobs state + live incremental sync
  const [lowResJobs, setLowResJobs] = useState<DriveLowResJobStatus[]>([]);
  const syncedLowResCountsRef = useRef<Record<string, number>>({});
  const finalizedLowResKeysRef = useRef<Record<string, string>>({});
  const collectionsStateRef = useRef<any[] | null>(collectionsState);
  collectionsStateRef.current = collectionsState;

  const mergeLowResEntriesIntoMeta = (existingMeta: any[], entries: NonNullable<DriveLowResJobStatus['syncedEntries']>) => {
    const nextMeta = Array.isArray(existingMeta) ? [...existingMeta] : [];
    for (const ent of entries) {
      const idx = nextMeta.findIndex(
        (m: any) =>
          m &&
          (m.driveFileId === ent.driveFileId ||
            m.url === ent.mediaUrl ||
            extractDriveFileIdFromUrl(m.url) === ent.driveFileId)
      );
      if (idx >= 0) {
        nextMeta[idx] = {
          ...nextMeta[idx],
          driveFileId: nextMeta[idx].driveFileId || ent.driveFileId,
          lowResDriveFileId: ent.lowResDriveFileId,
          lowResUrl: ent.lowResUrl,
          ...(ent.lowResSizeBytes ? { lowResSizeBytes: ent.lowResSizeBytes } : {}),
          ...(ent.lowResWidth ? { lowResWidth: ent.lowResWidth } : {}),
          ...(ent.lowResHeight ? { lowResHeight: ent.lowResHeight } : {}),
        };
      } else {
        nextMeta.push({
          url: ent.mediaUrl,
          driveFileId: ent.driveFileId,
          storage: 'google_drive',
          isVideo: false,
          lowResDriveFileId: ent.lowResDriveFileId,
          lowResUrl: ent.lowResUrl,
          ...(ent.lowResSizeBytes ? { lowResSizeBytes: ent.lowResSizeBytes } : {}),
          ...(ent.lowResWidth ? { lowResWidth: ent.lowResWidth } : {}),
          ...(ent.lowResHeight ? { lowResHeight: ent.lowResHeight } : {}),
        });
      }
    }
    return nextMeta;
  };

  const applyLowResEntriesToState = useCallback(
    (jobsList: DriveLowResJobStatus[]) => {
      if (!Array.isArray(jobsList) || jobsList.length === 0) return;

      for (const job of jobsList) {
        const colIdStr = String(job.collectionId || '');
        if (!colIdStr) continue;
        const entries = Array.isArray(job.syncedEntries) ? job.syncedEntries : [];
        const prevCount = syncedLowResCountsRef.current[colIdStr] || 0;
        const isTerminal = job.status === 'completed' || job.status === 'cancelled';
        const terminalKey = isTerminal ? `${job.status}:${job.finishedAt || job.updatedAt}:${entries.length}` : '';
        const needsFinalSync = Boolean(isTerminal && terminalKey && finalizedLowResKeysRef.current[colIdStr] !== terminalKey);

        if (entries.length <= prevCount && !needsFinalSync) continue;
        syncedLowResCountsRef.current[colIdStr] = entries.length;
        if (needsFinalSync) {
          finalizedLowResKeysRef.current[colIdStr] = terminalKey;
        }

        const currentCol = Array.isArray(collectionsStateRef.current)
          ? collectionsStateRef.current.find((c: any) => String(c.id) === colIdStr)
          : null;
        const mergedMetaForFirestore = currentCol
          ? mergeLowResEntriesIntoMeta(currentCol.mediaMetadata, entries)
          : null;

        setCollectionsState((prev) => {
          if (!Array.isArray(prev)) return prev;
          return prev.map((c: any) => {
            if (String(c.id) !== colIdStr) return c;
            return {
              ...c,
              ...(job.lowResFolderId ? { lowResDriveFolderId: job.lowResFolderId } : {}),
              ...(job.lowResFolderName ? { lowResDriveFolderName: job.lowResFolderName } : {}),
              mediaMetadata: mergeLowResEntriesIntoMeta(c.mediaMetadata, entries),
            };
          });
        });

        // Persist synced low-res metadata to Firestore periodically (every 10 photos) and on finish/pause
        if (mergedMetaForFirestore && (needsFinalSync || entries.length - prevCount >= 10)) {
          updateCollection(colIdStr, {
            ...(job.lowResFolderId ? { lowResDriveFolderId: job.lowResFolderId } : {}),
            ...(job.lowResFolderName ? { lowResDriveFolderName: job.lowResFolderName } : {}),
            mediaMetadata: mergedMetaForFirestore,
          });
        }
      }
    },
    []
  );

  // Subscribe to real-time updates from the client-side (user CPU) low-res processor
  useEffect(() => {
    if (!user || isPublicView) return;
    return subscribeClientLowResJobs((jobs) => {
      setLowResJobs(jobs);
      applyLowResEntriesToState(jobs);
    });
  }, [user, isPublicView, applyLowResEntriesToState]);

  const handleStartLowResJob = async (col: any) => {
    if (!col?.id) return;
    const colIdStr = String(col.id);
    syncedLowResCountsRef.current[colIdStr] = 0;
    delete finalizedLowResKeysRef.current[colIdStr];

    const mediaArr: string[] = Array.isArray(col.media) ? col.media : [];
    const metaArr: any[] = Array.isArray(col.mediaMetadata) ? col.mediaMetadata : [];
    const items: Array<{ mediaUrl: string; driveFileId: string; name?: string }> = [];
    const seen = new Set<string>();

    mediaArr.forEach((u, idx) => {
      const meta = metaArr.find((m: any) => m?.url === u) || metaArr[idx];
      if (isVideoUrl(u, metaArr) || meta?.isVideo) return;
      if (meta?.lowResDriveFileId) return;
      const fid = String(meta?.driveFileId || extractDriveFileIdFromUrl(u) || '').trim();
      if (!fid || seen.has(fid)) return;
      seen.add(fid);
      items.push({
        mediaUrl: u,
        driveFileId: fid,
        name: meta?.name || `foto_${idx + 1}.jpg`,
      });
    });

    await startClientDriveLowResJob(colIdStr, {
      collectionTitle: col.title || 'Galeria',
      driveFolderId: col.driveFolderId || '',
      existingLowResFolderId: col.lowResDriveFolderId || undefined,
      lowResFolderName: col.lowResDriveFolderName || 'fotos em baixa',
      items,
      ownerId: user?.uid || col.ownerId || '',
      ownerEmail: (userProfile?.email || user?.email || col.ownerEmail || '').toLowerCase().trim(),
    });
  };

  const handleCancelLowResJob = async (collectionId: string) => {
    cancelClientDriveLowResJob(collectionId);
  };

  const handleDismissLowResJob = async (collectionId: string) => {
    dismissClientDriveLowResJob(collectionId);
  };

  if (!isFirestoreAvailable && (collectionsState === null || (isInitialized && collectionsState.length === 0))) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center p-8 text-center animate-in fade-in duration-500">
        <div className="w-24 h-24 bg-red-50 rounded-full flex items-center justify-center mb-8 text-red-500 shadow-inner">
          <Globe className="w-12 h-12 animate-pulse" />
        </div>
        <h1 className="text-3xl font-bold text-gray-900 mb-3 tracking-tight">Ops! Problema de conexão ou limite atingido</h1>
        <p className="text-gray-500 max-w-sm mb-10 leading-relaxed">Não conseguimos sincronizar seus dados agora. Isso pode ser devido a uma falha na internet ou ao limite diário de uso do Firebase (Spark Plan) ter sido atingido.</p>
        <div className="flex flex-col sm:flex-row gap-4 w-full max-w-md">
          <button 
            onClick={() => {
              setIsFirestoreAvailable(true);
              if (collectionsState === null) setCollectionsState([]);
            }}
            className="flex-1 bg-[#D05634] text-white px-8 py-4 rounded-2xl font-bold hover:bg-[#b84a2b] transition-all shadow-lg hover:shadow-xl active:scale-95"
          >
            Ver Offline
          </button>
        </div>
      </div>
    );
  }

  // Handle Link na Bio public route immediately (no need to wait for collections)
  if (bioSlug) {
    return <PublicBioView bioSlug={bioSlug} />;
  }

  if (collectionsState === null) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] dark:bg-[#121212] flex flex-col items-center justify-center gap-4">
        <div className="relative flex items-center justify-center w-20 h-20">
          <div className="absolute inset-0 rounded-full border-[3px] border-[#D05634]/20 border-t-[#D05634] animate-spin [animation-duration:1s]" />
          <img
            src="https://cdn.plus.framepro.click/uploads/m30bw01epp9ab69/1778538219920-favicon%20fplus.webp"
            alt="Frame+"
            className="w-11 h-11 object-contain animate-spin [animation-duration:2.2s]"
            referrerPolicy="no-referrer"
          />
        </div>
      </div>
    );
  }

  // Handle routing
  if (siteSlug || isCustomDomainHost) {
    return <PublicWebsiteView siteSlug={siteSlug} collections={collectionsState || []} />;
  }

  if (gallerySlug) {
    if (gallerySlug.toLowerCase().startsWith('folder/')) {
      const folder = findFolderBySlugOrId(collectionsState || [], gallerySlug);
      if (folder) {
        const directChildren = (collectionsState || []).filter(
          (c: any) => c.parentId?.toString() === folder.id?.toString()
        );
        const parentFolder = folder.parentId
          ? (collectionsState || []).find(
              (c: any) => c.type === 'folder' && c.id?.toString() === folder.parentId?.toString()
            )
          : null;
        return (
          <PublicFolderView
            folder={folder}
            collections={directChildren}
            allCollections={collectionsState || []}
            parentFolder={parentFolder}
          />
        );
      }
      return (
        <div className="min-h-screen bg-[#FAFAFA] flex flex-col items-center justify-center px-6 text-center font-sans">
          <div className="w-16 h-16 rounded-2xl bg-[#FFF0EB] text-[#D05634] flex items-center justify-center mb-5">
            <Folder className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Pasta não encontrada</h1>
          <p className="text-gray-500 max-w-sm text-sm">
            Este link público de pasta não existe ou foi removido pelo fotógrafo.
          </p>
        </div>
      );
    } else {
      let decodedGallerySlug = gallerySlug;
      try {
        decodedGallerySlug = decodeURIComponent(gallerySlug);
      } catch {}
      const normalizedGallerySlug = slugifyFolderName(decodedGallerySlug);

      const candidates = (collectionsState || []).filter((c: any) =>
        c.type !== 'folder' &&
        (
          c.id?.toString() === decodedGallerySlug.toString() ||
          c.slug?.toLowerCase() === decodedGallerySlug.toLowerCase() ||
          Boolean(c.title && normalizedGallerySlug && slugifyFolderName(c.title) === normalizedGallerySlug)
        )
      );

      candidates.sort((a: any, b: any) => {
        if (a.id?.toString() === decodedGallerySlug.toString()) return -1;
        if (b.id?.toString() === decodedGallerySlug.toString()) return 1;

        const aIsReal = Boolean(a.ownerId || a.id?.toString().startsWith('col_'));
        const bIsReal = Boolean(b.ownerId || b.id?.toString().startsWith('col_'));
        if (aIsReal && !bIsReal) return -1;
        if (!aIsReal && bIsReal) return 1;

        const aMediaCount = Array.isArray(a.media) ? a.media.length : 0;
        const bMediaCount = Array.isArray(b.media) ? b.media.length : 0;
        if (aMediaCount !== bMediaCount) return bMediaCount - aMediaCount;

        const aTime = new Date(a.updatedAt || a.createdAt || 0).getTime();
        const bTime = new Date(b.updatedAt || b.createdAt || 0).getTime();
        return bTime - aTime;
      });

      const gallery = candidates[0];

      if (gallery) {
        const parentFolder = (collectionsState || []).find(
          (c: any) => c.type === 'folder' && c.id?.toString() === gallery.parentId?.toString()
        );
        return <PublicGalleryView collection={gallery} parentFolder={parentFolder} onUpdateCollection={updateCollection} ownerProfile={userProfile} />;
      }

      // Also resolve legacy/short public folder links like ?gallery=<folder-slug>
      const matchedFolder = findFolderBySlugOrId(collectionsState || [], decodedGallerySlug);
      if (matchedFolder) {
        const directChildren = (collectionsState || []).filter(
          (c: any) => c.parentId?.toString() === matchedFolder.id?.toString()
        );
        const parentFolder = matchedFolder.parentId
          ? (collectionsState || []).find(
              (c: any) => c.type === 'folder' && c.id?.toString() === matchedFolder.parentId?.toString()
            )
          : null;
        return (
          <PublicFolderView
            folder={matchedFolder}
            collections={directChildren}
            allCollections={collectionsState || []}
            parentFolder={parentFolder}
          />
        );
      }
    }
    
    // If not found in collectionsState, route to PublicWebsiteView!
    // This allows links like ?gallery=mariaisabelsocial to load the photographer's published website seamlessly
    return <PublicWebsiteView siteSlug={gallerySlug} collections={collectionsState || []} />;
  }

  return (
    <div className={`${activeTab === 'editor' ? 'h-screen flex flex-col overflow-hidden' : 'min-h-screen'} bg-[#FAFAFA] dark:bg-[#121212] dark:text-zinc-100 font-sans selection:bg-[#FFF0EB] selection:text-[#D05634]`}>
      {!isPublicView && (
        <DriveLowResTopBar
          jobs={lowResJobs}
          onCancel={handleCancelLowResJob}
          onDismiss={handleDismissLowResJob}
        />
      )}
      {quotaExceeded && (
        <div className="bg-red-600 py-3 px-4 flex items-center justify-center gap-3 text-white text-xs font-black uppercase tracking-widest animate-pulse sticky top-0 z-[9999] shadow-lg shrink-0">
          <AlertTriangle className="w-5 h-5" />
          <span>⚠️ Atenção: Cota do Firebase esgotada. Suas alterações serão salvas apenas localmente neste navegador até a renovação da cota (diária).</span>
        </div>
      )}
      {!isPublicView && (
        <Navbar 
          activeTab={activeTab === 'editor' ? 'colecoes' : activeTab} 
          setActiveTab={setActiveTab} 
          user={user} 
          userProfile={userProfile}
          storageInfo={currentStorageInfo}
          isAdmin={isAdmin}
          onLogout={handleLogout}
          globalTheme={globalTheme}
          onToggleGlobalTheme={toggleGlobalTheme}
          hiddenNavMenus={hiddenNavMenus}
        />
      )}
      
      <main className={activeTab === 'editor' ? 'flex-1 min-h-0 flex flex-col overflow-hidden' : undefined}>
        {!isFirestoreAvailable && isInitialized && (
          <div className="bg-[#FFF0EB] border-b border-[#D0563410] py-2 px-4 flex items-center justify-center gap-2 text-[#D05634] text-xs font-bold animate-in slide-in-from-top duration-500">
            <Globe className="w-3.5 h-3.5 animate-pulse" />
            <span>MODO OFFLINE ATIVADO • Verificando conexão com o servidor...</span>
          </div>
        )}
        {activeTab === 'inicio' && <HomeView setActiveTab={setActiveTab} />}
        {activeTab === 'planos' && (
        <PricingView 
          plans={plans} 
          isAdmin={isAdmin} 
          userProfile={userProfile}
          storageInfo={currentStorageInfo}
          onSyncFramePro={user ? handleSyncFramePro : undefined}
          isSyncingFramePro={isSyncingFramePro}
          syncFeedback={frameProSyncFeedback}
          onEditPlan={(p) => {
            setSelectedPlan(p);
            setIsPlanModalOpen(true);
          }}
          onAddPlan={(category) => {
            setSelectedPlan({ category });
            setIsPlanModalOpen(true);
          }}
          onDeletePlan={handleDeletePlan}
        />
      )}
        {activeTab === 'colecoes' && (
          user ? (
            hasAppAccess ? (
              <CollectionsView 
                setActiveTab={setActiveTab}
                collections={collectionsState || []}
                setCollections={setCollectionsState}
                setCurrentCollectionId={setCurrentCollectionId}
                onUpdateCollection={updateCollection}
                onCancelPendingSaves={cancelPendingCollectionSaves}
                user={user}
                userProfile={userProfile}
                storageInfo={currentStorageInfo}
                onSyncFramePro={handleSyncFramePro}
                isSyncingFramePro={isSyncingFramePro}
              />
            ) : (
              <AccessLockedView
                userProfile={userProfile}
                setActiveTab={setActiveTab}
                onSyncFramePro={handleSyncFramePro}
                isSyncingFramePro={isSyncingFramePro}
                syncFeedback={frameProSyncFeedback}
              />
            )
          ) : (
            <AuthForm mode="login" onToggleMode={() => setActiveTab('cadastro')} onToggleRecovery={setAuthRecoveryMode} onAuthSuccess={handleAuthSuccess} />
          )
        )}
        {activeTab === 'editor' && (
          user ? (
            hasAppAccess ? (
              <EditorView 
                key={currentCollectionId}
                setActiveTab={setActiveTab}
                collection={(collectionsState || []).find((c: any) => String(c.id) === String(currentCollectionId))}
                onUpdateCollection={updateCollection}
                userProfile={userProfile}
                storageInfo={currentStorageInfo}
                lowResJob={lowResJobs.find((j) => String(j.collectionId) === String(currentCollectionId)) || null}
                onStartLowResJob={handleStartLowResJob}
                onCancelLowResJob={handleCancelLowResJob}
              />
            ) : (
              <AccessLockedView
                userProfile={userProfile}
                setActiveTab={setActiveTab}
                onSyncFramePro={handleSyncFramePro}
                isSyncingFramePro={isSyncingFramePro}
                syncFeedback={frameProSyncFeedback}
              />
            )
          ) : (
            <AuthForm mode="login" onToggleMode={() => setActiveTab('cadastro')} onToggleRecovery={setAuthRecoveryMode} onAuthSuccess={handleAuthSuccess} />
          )
        )}
        {activeTab === 'login' && (
          <AuthForm mode={authRecoveryMode ? 'recovery' : 'login'} onToggleMode={() => setActiveTab('cadastro')} onToggleRecovery={setAuthRecoveryMode} onAuthSuccess={handleAuthSuccess} />
        )}
        {activeTab === 'cadastro' && (
          <AuthForm mode="register" onToggleMode={() => setActiveTab('login')} onToggleRecovery={setAuthRecoveryMode} onAuthSuccess={handleAuthSuccess} />
        )}
        {activeTab === 'admin' && (
          <AdminView 
            setActiveTab={setActiveTab} 
            user={user} 
            isAdmin={isAdmin}
            hiddenNavMenus={hiddenNavMenus}
            onUpdateHiddenNavMenus={handleUpdateHiddenNavMenus}
          />
        )}
        {activeTab === 'configuracoes' && (
          user ? (
            <ConfiguracoesView 
              user={user} 
              userProfile={userProfile} 
              onUpdateProfile={updateUserProfile} 
            />
          ) : (
            <AuthForm mode="login" onToggleMode={() => setActiveTab('cadastro')} onToggleRecovery={setAuthRecoveryMode} onAuthSuccess={handleAuthSuccess} />
          )
        )}
        {activeTab === 'ai-studio' && (
          user ? (
            hasAppAccess ? (
              <AIStudioView
                user={user}
                collections={collectionsState || []}
                setCollections={setCollectionsState}
                setCurrentCollectionId={setCurrentCollectionId}
                setActiveTab={setActiveTab}
              />
            ) : (
              <AccessLockedView
                userProfile={userProfile}
                setActiveTab={setActiveTab}
                onSyncFramePro={handleSyncFramePro}
                isSyncingFramePro={isSyncingFramePro}
                syncFeedback={frameProSyncFeedback}
              />
            )
          ) : (
            <AuthForm mode="login" onToggleMode={() => setActiveTab('cadastro')} onToggleRecovery={setAuthRecoveryMode} onAuthSuccess={handleAuthSuccess} />
          )
        )}
        {activeTab === 'site' && (
          user ? (
            hasAppAccess ? (
              <SiteBuilderView 
                user={user} 
                userProfile={userProfile} 
                collections={collectionsState || []} 
                setActiveTab={setActiveTab} 
                globalTheme={globalTheme}
                onToggleGlobalTheme={toggleGlobalTheme}
              />
            ) : (
              <AccessLockedView
                userProfile={userProfile}
                setActiveTab={setActiveTab}
                onSyncFramePro={handleSyncFramePro}
                isSyncingFramePro={isSyncingFramePro}
                syncFeedback={frameProSyncFeedback}
              />
            )
          ) : (
            <AuthForm mode="login" onToggleMode={() => setActiveTab('cadastro')} onToggleRecovery={setAuthRecoveryMode} onAuthSuccess={handleAuthSuccess} />
          )
        )}
        {activeTab === 'link-bio' && (
          user ? (
            hasAppAccess ? (
              <LinkBioBuilderView
                user={user}
                userProfile={userProfile}
              />
            ) : (
              <AccessLockedView
                userProfile={userProfile}
                setActiveTab={setActiveTab}
                onSyncFramePro={handleSyncFramePro}
                isSyncingFramePro={isSyncingFramePro}
                syncFeedback={frameProSyncFeedback}
              />
            )
          ) : (
            <AuthForm mode="login" onToggleMode={() => setActiveTab('cadastro')} onToggleRecovery={setAuthRecoveryMode} onAuthSuccess={handleAuthSuccess} />
          )
        )}
      </main>

      {isPlanModalOpen && selectedPlan && (
        <PlanSettingsModal 
          plan={selectedPlan}
          onClose={() => setIsPlanModalOpen(false)}
          onSave={handleSavePlan}
          onDelete={selectedPlan.id ? handleDeletePlan : undefined}
        />
      )}
    </div>
  );
}
