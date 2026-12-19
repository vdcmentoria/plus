import { GoogleAuthProvider, signInWithPopup, onAuthStateChanged } from 'firebase/auth';
import { auth } from './firebase';
import firebaseConfig from '../../firebase-applet-config.json';

// Lightweight per-file OAuth scope only (non-sensitive — zero Google CASA approval needed).
// Existing folders & subfolders are read via the public link reader ("Qualquer pessoa com o link -> Leitor").
export const SCOPES = ['https://www.googleapis.com/auth/drive.file'];

// Non-secret account metadata only (NEVER store OAuth access tokens in localStorage or sessionStorage)
const DRIVE_LINKED_ACCOUNT_STORAGE_KEY = 'frameplus_drive_linked_account_v1';

const IMAGE_EXTENSIONS = new Set([
  'jpg',
  'jpeg',
  'png',
  'webp',
  'gif',
  'bmp',
  'tif',
  'tiff',
  'heic',
  'heif',
  'avif',
  'jfif',
]);

const VIDEO_EXTENSIONS = new Set([
  'mp4',
  'mov',
  'webm',
  'm4v',
  'avi',
  'mkv',
  'mpeg',
  'mpg',
  '3gp',
]);

export interface DriveAccountInfo {
  email: string;
  name: string;
  photoURL?: string;
  storageLimitBytes?: number;
  storageUsageBytes?: number;
  linkedAt?: string;
}

export type DriveBrowseScope = 'root' | 'shared' | 'all';

export interface DriveFolderItem {
  id: string;
  name: string;
  modifiedTime?: string;
  parents?: string[];
  shared?: boolean;
  isSharedDrive?: boolean;
  isShortcut?: boolean;
  shortcutId?: string;
}

export interface DriveMediaItem {
  fileId: string;
  name: string;
  mimeType: string;
  size: number;
  isVideo: boolean;
  parentId?: string;
  subfolderName?: string;
  isPublicReadable?: boolean;
  createdTime?: string;
  modifiedTime?: string;
  width?: number;
  height?: number;
  durationSec?: number;
  mediaUrl: string;
  posterUrl?: string;
  thumbnailLink?: string;
  webViewLink?: string;
}

export interface DriveFolderScanResult {
  items: DriveMediaItem[];
  subfolderIds: string[];
  scannedFolderCount: number;
  truncatedBySafetyLimit: boolean;
}

export interface DrivePublicFolderReadResult {
  folder: DriveFolderItem & { resourceKey?: string };
  items: DriveMediaItem[];
  subfolders: DriveFolderItem[];
  scannedFolderCount: number;
  source?: string;
}

export class DrivePublicFolderError extends Error {
  code: 'FOLDER_NOT_PUBLIC' | 'DRIVE_READ_ERROR';
  folderId?: string;
  folderUrl?: string;

  constructor(
    message: string,
    code: 'FOLDER_NOT_PUBLIC' | 'DRIVE_READ_ERROR',
    folderId?: string,
    folderUrl?: string
  ) {
    super(message);
    this.name = 'DrivePublicFolderError';
    this.code = code;
    this.folderId = folderId;
    this.folderUrl = folderUrl;
  }
}

export function buildDriveFolderUrl(folderId?: string | null): string {
  const clean = String(folderId || '').trim();
  if (!clean) return 'https://drive.google.com/drive/my-drive';
  return `https://drive.google.com/drive/folders/${encodeURIComponent(clean)}`;
}

export function extractDriveFolderIdFromInput(input?: string | null): string | null {
  const raw = String(input || '').trim();
  if (!raw) return null;
  if (/^[a-zA-Z0-9_-]{10,120}$/.test(raw)) return raw;
  try {
    const parsed = new URL(raw);
    const pathMatch = parsed.pathname.match(/\/folders\/([a-zA-Z0-9_-]{10,120})/);
    if (pathMatch?.[1]) return pathMatch[1];
    const qId = parsed.searchParams.get('id');
    if (qId && /^[a-zA-Z0-9_-]{10,120}$/.test(qId)) return qId;
  } catch {}
  const fallback =
    raw.match(/\/folders\/([a-zA-Z0-9_-]{10,120})/) ||
    raw.match(/[?&]id=([a-zA-Z0-9_-]{10,120})/);
  return fallback?.[1] || null;
}

export async function readPublicDriveFolder(
  folderUrlOrId: string,
  options: { includeSubfolders?: boolean } = {}
): Promise<DrivePublicFolderReadResult> {
  const raw = String(folderUrlOrId || '').trim();
  const extractedId = extractDriveFolderIdFromInput(raw) || undefined;
  const fallbackUrl = buildDriveFolderUrl(extractedId);

  const res = await fetch('/api/drive/read-public-folder', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      folderUrlOrId: raw,
      includeSubfolders: options.includeSubfolders !== false,
    }),
  });

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    if (res.status === 403 || data?.error === 'FOLDER_NOT_PUBLIC') {
      throw new DrivePublicFolderError(
        data?.message ||
          'Esta pasta ainda está restrita no Google Drive. Libere o acesso para "Qualquer pessoa com o link (Leitor)".',
        'FOLDER_NOT_PUBLIC',
        data?.folderId || extractedId,
        data?.folderUrl || fallbackUrl
      );
    }
    throw new DrivePublicFolderError(
      data?.message || 'Não foi possível ler esta pasta do Google Drive.',
      'DRIVE_READ_ERROR',
      data?.folderId || extractedId,
      data?.folderUrl || fallbackUrl
    );
  }

  const rawItems: any[] = Array.isArray(data?.items) ? data.items : [];
  const items: DriveMediaItem[] = sortDriveMediaItems(
    rawItems.map((it) => ({
      fileId: String(it.fileId),
      name: String(it.name || (it.isVideo ? 'video.mp4' : 'foto.jpg')),
      mimeType: String(it.mimeType || (it.isVideo ? 'video/mp4' : 'image/jpeg')),
      size: Number(it.size) || 0,
      isVideo: Boolean(it.isVideo),
      parentId: it.parentId ? String(it.parentId) : undefined,
      subfolderName: it.subfolderName ? String(it.subfolderName) : undefined,
      isPublicReadable: true,
      createdTime: it.createdTime || undefined,
      modifiedTime: it.modifiedTime || undefined,
      width: it.width ? Number(it.width) : undefined,
      height: it.height ? Number(it.height) : undefined,
      durationSec: it.durationSec ? Number(it.durationSec) : undefined,
      mediaUrl: String(
        it.mediaUrl ||
          (it.isVideo ? buildDriveVideoUrl(String(it.fileId)) : buildDriveImageUrl(String(it.fileId), 2048))
      ),
      posterUrl: it.posterUrl ? String(it.posterUrl) : undefined,
      thumbnailLink: it.thumbnailLink ? String(it.thumbnailLink) : undefined,
      webViewLink: it.webViewLink ? String(it.webViewLink) : undefined,
    }))
  );

  const subfolders: DriveFolderItem[] = Array.isArray(data?.subfolders)
    ? data.subfolders.map((sf: any) => ({
        id: String(sf.id),
        name: String(sf.name || 'Subpasta'),
        shared: true,
      }))
    : [];

  return {
    folder: {
      id: String(data?.folder?.id || extractedId || ''),
      name: String(data?.folder?.name || 'Pasta do Google Drive'),
      resourceKey: data?.folder?.resourceKey ? String(data.folder.resourceKey) : undefined,
      shared: true,
    },
    items,
    subfolders,
    scannedFolderCount: Number(data?.scannedFolderCount) || 1,
    source: data?.source ? String(data.source) : undefined,
  };
}

const driveNameCollator = new Intl.Collator('pt-BR', {
  numeric: true,
  sensitivity: 'base',
});

function stripFileExtension(filename: string): string {
  const trimmed = (filename || '').trim();
  const lastDot = trimmed.lastIndexOf('.');
  if (lastDot <= 0) return trimmed;
  return trimmed.slice(0, lastDot);
}

function getFileExtension(filename: string): string {
  const trimmed = (filename || '').trim();
  const lastDot = trimmed.lastIndexOf('.');
  if (lastDot < 0 || lastDot === trimmed.length - 1) return '';
  return trimmed.slice(lastDot + 1).toLowerCase();
}

function classifyMediaFile(
  mimeType?: string | null,
  filename?: string | null
): { isMedia: boolean; isVideo: boolean; resolvedMime: string } {
  const mime = String(mimeType || '').toLowerCase().trim();
  if (mime === 'application/vnd.google-apps.folder') {
    return { isMedia: false, isVideo: false, resolvedMime: mime };
  }
  if (mime.startsWith('image/')) {
    return { isMedia: true, isVideo: false, resolvedMime: mime };
  }
  if (mime.startsWith('video/')) {
    return { isMedia: true, isVideo: true, resolvedMime: mime };
  }
  // Fallback by file extension (handles Lightroom/Mac/HEIC uploads stored as application/octet-stream)
  const ext = getFileExtension(filename || '');
  if (ext && IMAGE_EXTENSIONS.has(ext)) {
    const extMime =
      ext === 'png'
        ? 'image/png'
        : ext === 'webp'
          ? 'image/webp'
          : ext === 'gif'
            ? 'image/gif'
            : ext === 'heic' || ext === 'heif'
              ? `image/${ext}`
              : 'image/jpeg';
    return { isMedia: true, isVideo: false, resolvedMime: extMime };
  }
  if (ext && VIDEO_EXTENSIONS.has(ext)) {
    const extMime =
      ext === 'mov'
        ? 'video/quicktime'
        : ext === 'webm'
          ? 'video/webm'
          : 'video/mp4';
    return { isMedia: true, isVideo: true, resolvedMime: extMime };
  }
  return { isMedia: false, isVideo: false, resolvedMime: mime };
}

function hasAnyoneReaderPermission(permissions?: any[]): boolean {
  if (!Array.isArray(permissions)) return false;
  return permissions.some(
    (p) => p && String(p.type || '').toLowerCase() === 'anyone'
  );
}

export function compareFileNamesNatural(nameA: string, nameB: string): number {
  const a = (nameA || '').trim();
  const b = (nameB || '').trim();
  if (a === b) return 0;

  const stemA = stripFileExtension(a);
  const stemB = stripFileExtension(b);
  const byStem = driveNameCollator.compare(stemA, stemB);
  if (byStem !== 0) return byStem;

  const byFull = driveNameCollator.compare(a, b);
  if (byFull !== 0) return byFull;

  return a.localeCompare(b, 'pt-BR', { numeric: true });
}

export function sortDriveMediaItems(items: DriveMediaItem[]): DriveMediaItem[] {
  return [...items].sort((a, b) => {
    const byName = compareFileNamesNatural(a.name || '', b.name || '');
    if (byName !== 0) return byName;
    const timeA = a.createdTime ? Date.parse(a.createdTime) : 0;
    const timeB = b.createdTime ? Date.parse(b.createdTime) : 0;
    return timeA - timeB;
  });
}

// Access token is cached STRICTLY in memory (never in localStorage, sessionStorage, or DB)
let cachedDriveAccessToken: string | null = null;
let cachedDriveTokenExpiresAt = 0;
let cachedDriveAccount: DriveAccountInfo | null = loadLinkedAccountFromStorage();
let driveConnectInProgress = false;
let authListenerInitialized = false;
let hadFirebaseUser = false;
let pickerApiLoadPromise: Promise<void> | null = null;
let gisScriptLoadPromise: Promise<void> | null = null;
let inFlightTokenRefreshPromise: Promise<string> | null = null;

type DriveAuthSnapshot = {
  connected: boolean;
  hasActiveToken: boolean;
  account: DriveAccountInfo | null;
};

type DriveAuthListener = (state: DriveAuthSnapshot) => void;
type DriveAccountSyncHandler = (account: DriveAccountInfo | null, reason: 'connect' | 'disconnect' | 'refresh') => void;

const listeners = new Set<DriveAuthListener>();
let accountSyncHandler: DriveAccountSyncHandler | null = null;

function sanitizeAccountInfo(raw: any): DriveAccountInfo | null {
  if (!raw || typeof raw !== 'object') return null;
  const email = typeof raw.email === 'string' ? raw.email.trim() : '';
  if (!email) return null;
  return {
    email,
    name: typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim() : email.split('@')[0],
    photoURL: typeof raw.photoURL === 'string' && raw.photoURL.trim() ? raw.photoURL.trim() : undefined,
    storageLimitBytes:
      typeof raw.storageLimitBytes === 'number' && Number.isFinite(raw.storageLimitBytes)
        ? raw.storageLimitBytes
        : undefined,
    storageUsageBytes:
      typeof raw.storageUsageBytes === 'number' && Number.isFinite(raw.storageUsageBytes)
        ? raw.storageUsageBytes
        : undefined,
    linkedAt: typeof raw.linkedAt === 'string' ? raw.linkedAt : undefined,
  };
}

function loadLinkedAccountFromStorage(): DriveAccountInfo | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(DRIVE_LINKED_ACCOUNT_STORAGE_KEY);
    if (!raw) return null;
    return sanitizeAccountInfo(JSON.parse(raw));
  } catch {
    return null;
  }
}

function saveLinkedAccountToStorage(account: DriveAccountInfo | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (!account) {
      window.localStorage.removeItem(DRIVE_LINKED_ACCOUNT_STORAGE_KEY);
    } else {
      window.localStorage.setItem(DRIVE_LINKED_ACCOUNT_STORAGE_KEY, JSON.stringify(account));
    }
  } catch {}
}

function hasValidInMemoryToken(): boolean {
  return Boolean(cachedDriveAccessToken && Date.now() < cachedDriveTokenExpiresAt - 30_000);
}

function getSnapshot(): DriveAuthSnapshot {
  return {
    connected: Boolean(cachedDriveAccount || hasValidInMemoryToken()),
    hasActiveToken: hasValidInMemoryToken(),
    account: cachedDriveAccount,
  };
}

function notifyDriveListeners() {
  const snapshot = getSnapshot();
  listeners.forEach((fn) => {
    try {
      fn(snapshot);
    } catch {}
  });
}

export function setDriveAccountSyncHandler(handler: DriveAccountSyncHandler | null): void {
  accountSyncHandler = handler;
}

export function subscribeDriveAuth(listener: DriveAuthListener): () => void {
  listeners.add(listener);
  listener(getSnapshot());
  return () => {
    listeners.delete(listener);
  };
}

// Hydrate non-secret Drive linked account from user server/R2 profile (survives deploys and new browsers)
export function hydrateDriveAccountFromProfile(rawAccount: any): void {
  const clean = sanitizeAccountInfo(rawAccount);
  if (!clean) return;

  // Keep existing fresher storage stats if same email
  if (cachedDriveAccount && cachedDriveAccount.email.toLowerCase() === clean.email.toLowerCase()) {
    cachedDriveAccount = {
      ...clean,
      storageLimitBytes: cachedDriveAccount.storageLimitBytes ?? clean.storageLimitBytes,
      storageUsageBytes: cachedDriveAccount.storageUsageBytes ?? clean.storageUsageBytes,
      photoURL: cachedDriveAccount.photoURL || clean.photoURL,
    };
  } else {
    // Switching to another linked Drive account — drop any stale in-memory token from a different user
    cachedDriveAccessToken = null;
    cachedDriveTokenExpiresAt = 0;
    cachedDriveAccount = clean;
  }
  saveLinkedAccountToStorage(cachedDriveAccount);
  notifyDriveListeners();

  // Quietly preload GIS script so token renewal is instantaneous on first click
  loadGisClientApi().catch(() => {});
}

export function initDriveAuthListener(): () => void {
  if (authListenerInitialized) return () => {};
  authListenerInitialized = true;

  // Preload GIS script quietly if user already has a linked Drive account
  if (cachedDriveAccount) {
    loadGisClientApi().catch(() => {});
  }

  return onAuthStateChanged(auth, (user) => {
    if (user) {
      hadFirebaseUser = true;
      return;
    }

    // Only clear in-memory Drive token when a previously signed-in Firebase user actively signs out
    // AND there is no active FramePro SSO session (prevents dropping Drive on reload for SSO users!)
    let hasSsoSession = false;
    try {
      hasSsoSession = Boolean(typeof window !== 'undefined' && window.localStorage.getItem('frameplus_sso_session'));
    } catch {}

    if (hadFirebaseUser && !driveConnectInProgress && !hasSsoSession) {
      hadFirebaseUser = false;
      if (cachedDriveAccessToken) {
        cachedDriveAccessToken = null;
        cachedDriveTokenExpiresAt = 0;
        notifyDriveListeners();
      }
    }
  });
}

export function isDriveConnectInProgress(): boolean {
  return driveConnectInProgress;
}

export function getDriveAccessToken(): string | null {
  return hasValidInMemoryToken() ? cachedDriveAccessToken : null;
}

export function getDriveAccount(): DriveAccountInfo | null {
  return cachedDriveAccount;
}

export function isDriveConnected(): boolean {
  return Boolean(cachedDriveAccount || hasValidInMemoryToken());
}

// Called on explicit "Desconectar" (clears local link, in-memory token, AND server profile link)
export function disconnectGoogleDrive(): void {
  cachedDriveAccessToken = null;
  cachedDriveTokenExpiresAt = 0;
  cachedDriveAccount = null;
  saveLinkedAccountToStorage(null);
  notifyDriveListeners();
  try {
    accountSyncHandler?.(null, 'disconnect');
  } catch {}
}

// Called on FramePlus logout or user switch (clears local cache & in-memory token without wiping server profile)
export function clearDriveAuth(options: { clearServerLink?: boolean } = {}): void {
  if (options.clearServerLink) {
    disconnectGoogleDrive();
    return;
  }
  cachedDriveAccessToken = null;
  cachedDriveTokenExpiresAt = 0;
  cachedDriveAccount = null;
  saveLinkedAccountToStorage(null);
  notifyDriveListeners();
}

export function buildDriveImageUrl(fileId: string, width = 2048): string {
  return `https://drive.google.com/thumbnail?id=${encodeURIComponent(fileId)}&sz=w${width}`;
}

export function buildDriveVideoUrl(fileId: string): string {
  return `/api/drive-media/${encodeURIComponent(fileId)}`;
}

export function buildDriveDownloadUrl(fileId: string, filename?: string): string {
  const base = `/api/drive-media/${encodeURIComponent(fileId)}?download=1`;
  return filename ? `${base}&name=${encodeURIComponent(filename)}` : base;
}

export function extractDriveFileIdFromUrl(url?: string | null): string | null {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  const proxyMatch = trimmed.match(/\/api\/drive-media\/([a-zA-Z0-9_-]{10,120})/);
  if (proxyMatch?.[1]) return proxyMatch[1];

  const queryMatch = trimmed.match(/drive\.google\.com\/(?:thumbnail|uc)\?[^#]*\bid=([a-zA-Z0-9_-]{10,120})/);
  if (queryMatch?.[1]) return queryMatch[1];

  const fileMatch = trimmed.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]{10,120})/);
  if (fileMatch?.[1]) return fileMatch[1];

  const lh3Match = trimmed.match(/lh3\.googleusercontent\.com\/d\/([a-zA-Z0-9_-]{10,120})/);
  if (lh3Match?.[1]) return lh3Match[1];

  return null;
}

export function isGoogleDriveUrl(url?: string | null): boolean {
  return Boolean(extractDriveFileIdFromUrl(url));
}

async function fetchDriveAbout(accessToken: string): Promise<DriveAccountInfo | null> {
  try {
    const res = await fetch(
      'https://www.googleapis.com/drive/v3/about?fields=user(displayName,emailAddress,photoLink),storageQuota(limit,usage)',
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const u = data?.user;
    if (!u?.emailAddress) return null;
    return {
      email: u.emailAddress,
      name: u.displayName || u.emailAddress.split('@')[0],
      photoURL: u.photoLink || undefined,
      storageLimitBytes: data?.storageQuota?.limit ? Number(data.storageQuota.limit) : undefined,
      storageUsageBytes: data?.storageQuota?.usage ? Number(data.storageQuota.usage) : undefined,
      linkedAt: new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

// Dynamically load Google Identity Services (GIS) script for frictionless in-memory token renewal
function loadGisClientApi(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Google Identity Services disponível apenas no navegador.'));
  }
  const win = window as any;
  if (win.google?.accounts?.oauth2?.initTokenClient) {
    return Promise.resolve();
  }
  if (gisScriptLoadPromise) return gisScriptLoadPromise;

  gisScriptLoadPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector('script[data-google-gis-client="1"]') as HTMLScriptElement | null;
    if (existing) {
      if (win.google?.accounts?.oauth2?.initTokenClient) {
        resolve();
        return;
      }
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener(
        'error',
        () => {
          gisScriptLoadPromise = null;
          reject(new Error('Falha ao carregar Google Identity Services.'));
        },
        { once: true }
      );
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.dataset.googleGisClient = '1';
    script.onload = () => resolve();
    script.onerror = () => {
      gisScriptLoadPromise = null;
      reject(new Error('Erro de rede ao carregar Google Identity Services.'));
    };
    document.head.appendChild(script);
  });

  return gisScriptLoadPromise;
}

async function requestGisAccessToken(options: {
  hintEmail?: string;
  prompt?: '' | 'select_account' | 'consent' | 'select_account consent';
}): Promise<{ accessToken: string; expiresInSec: number; scope: string }> {
  const clientId = (firebaseConfig as { oAuthClientId?: string }).oAuthClientId;
  if (!clientId) {
    throw new Error('GIS_CLIENT_ID_MISSING');
  }
  await loadGisClientApi();
  const win = window as any;
  const oauth2 = win.google?.accounts?.oauth2;
  if (!oauth2?.initTokenClient) {
    throw new Error('GIS_UNAVAILABLE');
  }

  return new Promise((resolve, reject) => {
    let settled = false;
    const finish = (fn: () => void) => {
      if (settled) return;
      settled = true;
      fn();
    };

    try {
      const tokenClient = oauth2.initTokenClient({
        client_id: clientId,
        scope: SCOPES.join(' '),
        include_granted_scopes: true,
        ...(options.hintEmail ? { hint: options.hintEmail } : {}),
        callback: (resp: any) => {
          if (resp?.error) {
            const errCode = String(resp.error || '').toLowerCase();
            if (errCode === 'access_denied') {
              finish(() =>
                reject(
                  new Error(
                    'Acesso ao Google Drive não autorizado. Autorize o acesso na janela do Google ou cole o link público da pasta diretamente no Frame+.'
                  )
                )
              );
              return;
            }
            finish(() => reject(new Error(resp.error_description || resp.error || 'GIS_TOKEN_ERROR')));
            return;
          }
          if (!resp?.access_token) {
            finish(() => reject(new Error('GIS_EMPTY_TOKEN')));
            return;
          }
          finish(() =>
            resolve({
              accessToken: String(resp.access_token),
              expiresInSec: Number(resp.expires_in) || 3500,
              scope: typeof resp.scope === 'string' ? resp.scope : '',
            })
          );
        },
        error_callback: (err: any) => {
          const type = err?.type || 'unknown';
          if (type === 'popup_closed') {
            finish(() => reject(new Error('Conexão com o Google Drive cancelada.')));
          } else if (type === 'popup_failed_to_open') {
            finish(() =>
              reject(new Error('O navegador bloqueou a janela do Google. Permita pop-ups e tente novamente.'))
            );
          } else {
            finish(() => reject(new Error(`GIS_ERROR_${type}`)));
          }
        },
      });

      const reqConfig: Record<string, string> = {
        prompt: options.prompt ?? '',
      };
      if (options.hintEmail) {
        reqConfig.hint = options.hintEmail;
      }
      tokenClient.requestAccessToken(reqConfig);
    } catch (err) {
      finish(() => reject(err));
    }
  });
}

async function applyFreshDriveToken(
  token: string,
  expiresInSec: number,
  fallbackAccount?: DriveAccountInfo | null,
  reason: 'connect' | 'refresh' = 'connect'
): Promise<DriveAccountInfo> {
  cachedDriveAccessToken = token;
  cachedDriveTokenExpiresAt = Date.now() + Math.max(300, expiresInSec) * 1000;

  const about = await fetchDriveAbout(token);
  const resolvedAccount: DriveAccountInfo =
    about ||
    fallbackAccount ||
    cachedDriveAccount || {
      email: '',
      name: 'Conta Google',
      linkedAt: new Date().toISOString(),
    };

  if (resolvedAccount.email) {
    cachedDriveAccount = {
      ...resolvedAccount,
      linkedAt: cachedDriveAccount?.linkedAt || resolvedAccount.linkedAt || new Date().toISOString(),
    };
    saveLinkedAccountToStorage(cachedDriveAccount);
  }

  notifyDriveListeners();
  if (cachedDriveAccount) {
    try {
      accountSyncHandler?.(cachedDriveAccount, reason);
    } catch {}
  }

  return cachedDriveAccount || resolvedAccount;
}

export async function connectGoogleDrive(options: {
  forceAccountSelect?: boolean;
  forceConsent?: boolean;
  hintEmail?: string;
} = {}): Promise<{
  accessToken: string;
  account: DriveAccountInfo;
}> {
  const isFirstConnect = !cachedDriveAccount;
  const hintEmail =
    options.hintEmail || (!options.forceAccountSelect ? cachedDriveAccount?.email : undefined);

  const desiredGisPrompt: '' | 'select_account' | 'consent' | 'select_account consent' =
    options.forceAccountSelect || isFirstConnect
      ? 'select_account'
      : options.forceConsent
        ? 'consent'
        : '';

  const clientId = (firebaseConfig as { oAuthClientId?: string }).oAuthClientId;
  if (clientId) {
    driveConnectInProgress = true;
    try {
      let gisRes: { accessToken: string; expiresInSec: number; scope: string };
      try {
        gisRes = await requestGisAccessToken({
          hintEmail,
          prompt: desiredGisPrompt,
        });
      } catch (firstErr: any) {
        const firstMsg = String(firstErr?.message || '').toLowerCase();
        if (
          desiredGisPrompt === '' &&
          (firstMsg.includes('consent') ||
            firstMsg.includes('interaction') ||
            firstMsg.includes('login_required'))
        ) {
          gisRes = await requestGisAccessToken({
            hintEmail,
            prompt: 'consent',
          });
        } else {
          throw firstErr;
        }
      }

      const account = await applyFreshDriveToken(
        gisRes.accessToken,
        gisRes.expiresInSec,
        cachedDriveAccount,
        options.forceAccountSelect || isFirstConnect ? 'connect' : 'refresh'
      );
      return {
        accessToken: gisRes.accessToken,
        account,
      };
    } catch (gisErr: any) {
      const msg = String(gisErr?.message || '');
      if (
        msg.includes('cancelada') ||
        msg.includes('bloqueou') ||
        msg.includes('não autorizado')
      ) {
        throw gisErr;
      }
    } finally {
      driveConnectInProgress = false;
    }
  }

  // Fallback: Firebase Auth GoogleAuthProvider popup
  const provider = new GoogleAuthProvider();
  SCOPES.forEach((scope) => provider.addScope(scope));
  const customParams: Record<string, string> = {};
  if (options.forceAccountSelect || isFirstConnect) {
    customParams.prompt = 'select_account';
  } else if (options.forceConsent) {
    customParams.prompt = 'consent';
  }
  if (hintEmail) {
    customParams.login_hint = hintEmail;
  }
  if (Object.keys(customParams).length > 0) {
    provider.setCustomParameters(customParams);
  }

  driveConnectInProgress = true;
  try {
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Não foi possível obter a autorização de acesso ao Google Drive.');
    }

    const fallback: DriveAccountInfo = {
      email: result.user.email || '',
      name: result.user.displayName || result.user.email || 'Conta Google',
      photoURL: result.user.photoURL || undefined,
      linkedAt: new Date().toISOString(),
    };
    const account = await applyFreshDriveToken(
      credential.accessToken,
      3300,
      fallback,
      'connect'
    );
    return {
      accessToken: credential.accessToken,
      account,
    };
  } catch (err: any) {
    if (err?.code === 'auth/popup-closed-by-user' || err?.code === 'auth/cancelled-popup-request') {
      throw new Error('Conexão com o Google Drive cancelada.');
    }
    if (err?.code === 'auth/popup-blocked') {
      throw new Error('O navegador bloqueou a janela de login do Google. Permita pop-ups e tente novamente.');
    }
    if (err?.code === 'auth/unauthorized-domain') {
      const host = typeof window !== 'undefined' ? window.location.hostname : '';
      throw new Error(
        `O domínio "${host}" precisa estar na lista de Domínios Autorizados do Firebase Authentication.`
      );
    }
    throw err;
  } finally {
    driveConnectInProgress = false;
  }
}

// Ensures a valid in-memory access token exists before any Drive operation.
// After reload, deploy, or 1h expiry, seamlessly renews using the persisted account hint without dropping the Drive link.
export async function ensureDriveAccessToken(
  forceRefresh = false,
  options: { forceConsent?: boolean } = {}
): Promise<string> {
  if (!forceRefresh && !options.forceConsent && hasValidInMemoryToken() && cachedDriveAccessToken) {
    return cachedDriveAccessToken;
  }

  if (inFlightTokenRefreshPromise) {
    return inFlightTokenRefreshPromise;
  }

  inFlightTokenRefreshPromise = (async () => {
    try {
      const res = await connectGoogleDrive({
        forceAccountSelect: false,
        forceConsent: Boolean(options.forceConsent),
        hintEmail: cachedDriveAccount?.email,
      });
      return res.accessToken;
    } finally {
      inFlightTokenRefreshPromise = null;
    }
  })();

  return inFlightTokenRefreshPromise;
}

async function driveFetchJson(url: string, init: RequestInit = {}, retried = false): Promise<any> {
  let token = getDriveAccessToken();
  if (!token) {
    token = await ensureDriveAccessToken();
  }

  const res = await fetch(url, {
    ...init,
    headers: {
      ...(init.headers || {}),
      Authorization: `Bearer ${token}`,
    },
  });

  if (res.status === 401) {
    // Only invalidate the expired in-memory token — NEVER drop cachedDriveAccount!
    cachedDriveAccessToken = null;
    cachedDriveTokenExpiresAt = 0;
    if (!retried) {
      try {
        await ensureDriveAccessToken(true);
        return driveFetchJson(url, init, true);
      } catch {
        notifyDriveListeners();
        throw new Error('DRIVE_AUTH_EXPIRED');
      }
    }
    notifyDriveListeners();
    throw new Error('DRIVE_AUTH_EXPIRED');
  }

  if (res.status === 204) return null;

  const text = await res.text();
  let parsed: any = null;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    parsed = null;
  }

  if (!res.ok) {
    const msg = String(parsed?.error?.message || '') || `Erro no Google Drive (${res.status})`;
    throw new Error(msg);
  }
  return parsed;
}

function escapeDriveQueryValue(val: string): string {
  return val.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

// Dynamically load the official Google Picker widget script (no developer key required)
export function loadGooglePickerApi(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Google Picker disponível apenas no navegador.'));
  }
  const win = window as any;
  if (win.google?.picker?.PickerBuilder) {
    return Promise.resolve();
  }
  if (pickerApiLoadPromise) return pickerApiLoadPromise;

  pickerApiLoadPromise = new Promise<void>((resolve, reject) => {
    const onGapiReady = () => {
      if (!win.gapi?.load) {
        pickerApiLoadPromise = null;
        reject(new Error('Não foi possível carregar o seletor do Google Drive.'));
        return;
      }
      win.gapi.load('picker', {
        callback: () => {
          if (win.google?.picker?.PickerBuilder) {
            resolve();
          } else {
            pickerApiLoadPromise = null;
            reject(new Error('O seletor do Google Drive não inicializou corretamente.'));
          }
        },
        onerror: () => {
          pickerApiLoadPromise = null;
          reject(new Error('Falha ao carregar o seletor oficial do Google Drive.'));
        },
      });
    };

    if (win.gapi?.load) {
      onGapiReady();
      return;
    }

    const existing = document.querySelector('script[data-google-picker-api="1"]') as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener('load', onGapiReady, { once: true });
      existing.addEventListener(
        'error',
        () => {
          pickerApiLoadPromise = null;
          reject(new Error('Erro de rede ao carregar o seletor do Google Drive.'));
        },
        { once: true }
      );
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://apis.google.com/js/api.js';
    script.async = true;
    script.defer = true;
    script.dataset.googlePickerApi = '1';
    script.onload = onGapiReady;
    script.onerror = () => {
      pickerApiLoadPromise = null;
      reject(new Error('Erro de rede ao carregar o seletor do Google Drive.'));
    };
    document.head.appendChild(script);
  });

  return pickerApiLoadPromise;
}

function getPickerOrigin(): string {
  if (typeof window === 'undefined') return '';
  try {
    if (window.location.ancestorOrigins && window.location.ancestorOrigins.length > 0) {
      return window.location.ancestorOrigins[window.location.ancestorOrigins.length - 1];
    }
  } catch {}
  return window.location.origin;
}

async function fetchDriveFileDetails(fileId: string): Promise<any | null> {
  try {
    return await driveFetchJson(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?supportsAllDrives=true&fields=id,name,mimeType,size,parents,shared,createdTime,modifiedTime,thumbnailLink,webViewLink,shortcutDetails(targetId,targetMimeType),permissions(type,role),imageMediaMetadata(width,height),videoMediaMetadata(width,height,durationMillis)`
    );
  } catch {
    return null;
  }
}

export async function fetchDriveFilesMetadataByIds(
  fileIds: string[]
): Promise<Record<string, { name: string; createdTime?: string; modifiedTime?: string; mimeType?: string; size?: number }>> {
  const uniqueIds = Array.from(new Set(fileIds.filter(Boolean)));
  const result: Record<string, { name: string; createdTime?: string; modifiedTime?: string; mimeType?: string; size?: number }> = {};
  if (uniqueIds.length === 0) return result;

  const batchSize = 8;
  for (let i = 0; i < uniqueIds.length; i += batchSize) {
    const chunk = uniqueIds.slice(i, i + batchSize);
    const detailsList = await Promise.all(chunk.map((id) => fetchDriveFileDetails(id)));
    detailsList.forEach((details, idx) => {
      const id = chunk[idx];
      if (details?.name) {
        result[id] = {
          name: String(details.name),
          createdTime: details.createdTime || undefined,
          modifiedTime: details.modifiedTime || undefined,
          mimeType: details.mimeType || undefined,
          size: Number(details.size) || undefined,
        };
      }
    });
  }
  return result;
}

export async function openDriveMediaPicker(): Promise<{
  items: DriveMediaItem[];
  detectedFolder: DriveFolderItem | null;
}> {
  const token = await ensureDriveAccessToken();

  await loadGooglePickerApi();
  const win = window as any;
  const googlePicker = win.google?.picker;
  if (!googlePicker?.PickerBuilder) {
    throw new Error('Seletor do Google Drive indisponível no momento.');
  }

  const rawDocs: any[] = await new Promise((resolve, reject) => {
    try {
      const pickerOrigin = getPickerOrigin();

      // View 1: Visual grid with navigable folders + images & videos (Meu Drive)
      const mediaGridView = new googlePicker.DocsView(googlePicker.ViewId.DOCS_IMAGES_AND_VIDEOS)
        .setIncludeFolders(true)
        .setSelectFolderEnabled(true)
        .setMode(googlePicker.DocsViewMode.GRID);

      // View 2: Shared With Me folders + media
      const sharedMediaView = new googlePicker.DocsView(googlePicker.ViewId.DOCS_IMAGES_AND_VIDEOS)
        .setIncludeFolders(true)
        .setSelectFolderEnabled(true)
        .setOwnedByMe(false)
        .setMode(googlePicker.DocsViewMode.GRID);

      // View 3: General Drive files (supports searching & uncommon image/video formats)
      const allMediaView = new googlePicker.DocsView(googlePicker.ViewId.DOCS)
        .setIncludeFolders(true)
        .setSelectFolderEnabled(true);

      const builder = new googlePicker.PickerBuilder()
        .addView(mediaGridView)
        .addView(sharedMediaView)
        .addView(allMediaView)
        .enableFeature(googlePicker.Feature.MULTISELECT_ENABLED)
        .enableFeature(googlePicker.Feature.SUPPORT_DRIVES)
        .setOAuthToken(token)
        .setOrigin(pickerOrigin)
        .setLocale('pt-BR')
        .setTitle('Escolha fotos, vídeos ou pastas inteiras do seu Google Drive')
        .setCallback((data: any) => {
          if (data.action === googlePicker.Action.PICKED) {
            resolve(Array.isArray(data.docs) ? data.docs : []);
          } else if (data.action === googlePicker.Action.CANCEL) {
            resolve([]);
          }
        });

      const appId = (firebaseConfig as { messagingSenderId?: string }).messagingSenderId;
      if (appId) {
        builder.setAppId(appId);
      }

      const picker = builder.build();
      picker.setVisible(true);
    } catch (err) {
      reject(err);
    }
  });

  if (rawDocs.length === 0) {
    return { items: [], detectedFolder: null };
  }

  // Enrich picked files (and automatically expand any picked folders!)
  const itemsById = new Map<string, DriveMediaItem>();
  const parentCounts = new Map<string, number>();
  let explicitPickedFolder: DriveFolderItem | null = null;
  const batchSize = 8;

  for (let i = 0; i < rawDocs.length; i += batchSize) {
    const chunk = rawDocs.slice(i, i + batchSize);
    await Promise.all(
      chunk.map(async (doc: any) => {
        const rawFileId = String(doc.id || '').trim();
        if (!rawFileId) return;
        const details = await fetchDriveFileDetails(rawFileId);
        const rawMime = String(details?.mimeType || doc.mimeType || '').toLowerCase();

        // Handle shortcuts cleanly
        const isShortcut = rawMime === 'application/vnd.google-apps.shortcut';
        const effectiveId =
          isShortcut && details?.shortcutDetails?.targetId
            ? String(details.shortcutDetails.targetId)
            : rawFileId;
        const effectiveMime =
          isShortcut && details?.shortcutDetails?.targetMimeType
            ? String(details.shortcutDetails.targetMimeType).toLowerCase()
            : rawMime;

        // If user selected a whole folder inside the Picker, expand all media inside it!
        if (effectiveMime === 'application/vnd.google-apps.folder') {
          if (!explicitPickedFolder) {
            explicitPickedFolder = {
              id: effectiveId,
              name: String(details?.name || doc.name || 'Pasta do Google Drive'),
              modifiedTime: details?.modifiedTime,
            };
          }
          // Try public folder reader first (works for all public folders & subfolders with drive.file),
          // then merge with drive.file listing for any files already owned/opened by this app
          const [publicScan, apiScan] = await Promise.all([
            readPublicDriveFolder(effectiveId, { includeSubfolders: true }).catch(() => null),
            listDriveFolderMedia(effectiveId, { includeSubfolders: true }).catch(
              () => [] as DriveMediaItem[]
            ),
          ]);
          for (const fm of publicScan?.items || []) {
            itemsById.set(fm.fileId, fm);
          }
          for (const fm of apiScan) {
            if (!itemsById.has(fm.fileId)) itemsById.set(fm.fileId, fm);
          }
          return;
        }

        const effectiveName = String(details?.name || doc.name || 'foto.jpg');
        const classified = classifyMediaFile(effectiveMime, effectiveName);
        if (!classified.isMedia) return;

        const isVideo = classified.isVideo;
        const sizeNum = Number(details?.size || doc.sizeBytes) || 0;
        const width =
          Number(details?.imageMediaMetadata?.width || details?.videoMediaMetadata?.width) || undefined;
        const height =
          Number(details?.imageMediaMetadata?.height || details?.videoMediaMetadata?.height) || undefined;
        const durationMillis = Number(details?.videoMediaMetadata?.durationMillis) || 0;
        const parentId =
          Array.isArray(details?.parents) && details.parents[0]
            ? String(details.parents[0])
            : doc.parentId
              ? String(doc.parentId)
              : undefined;

        if (parentId) {
          parentCounts.set(parentId, (parentCounts.get(parentId) || 0) + 1);
        }

        itemsById.set(effectiveId, {
          fileId: effectiveId,
          name: effectiveName || (isVideo ? 'video.mp4' : 'foto.jpg'),
          mimeType: classified.resolvedMime || (isVideo ? 'video/mp4' : 'image/jpeg'),
          size: sizeNum,
          isVideo,
          parentId,
          isPublicReadable: hasAnyoneReaderPermission(details?.permissions),
          createdTime: details?.createdTime || new Date().toISOString(),
          modifiedTime: details?.modifiedTime,
          width,
          height,
          durationSec: durationMillis > 0 ? Math.round(durationMillis / 1000) : undefined,
          mediaUrl: isVideo ? buildDriveVideoUrl(effectiveId) : buildDriveImageUrl(effectiveId, 2048),
          posterUrl: isVideo ? buildDriveImageUrl(effectiveId, 1200) : undefined,
          thumbnailLink: details?.thumbnailLink || doc.iconUrl || undefined,
          webViewLink: details?.webViewLink || doc.url || undefined,
        });
      })
    );
  }

  let detectedFolder: DriveFolderItem | null = explicitPickedFolder;
  if (!detectedFolder && parentCounts.size > 0) {
    const topParentId = Array.from(parentCounts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0];
    if (topParentId) {
      const folderMeta = await fetchDriveFileDetails(topParentId);
      if (folderMeta?.id && folderMeta?.name) {
        detectedFolder = {
          id: String(folderMeta.id),
          name: String(folderMeta.name),
          modifiedTime: folderMeta.modifiedTime,
        };
      }
    }
  }

  return { items: sortDriveMediaItems(Array.from(itemsById.values())), detectedFolder };
}

export async function openDriveFolderPicker(): Promise<DriveFolderItem | null> {
  const token = await ensureDriveAccessToken();

  await loadGooglePickerApi();
  const win = window as any;
  const googlePicker = win.google?.picker;
  if (!googlePicker?.PickerBuilder) {
    throw new Error('Seletor do Google Drive indisponível no momento.');
  }

  return new Promise<DriveFolderItem | null>((resolve, reject) => {
    try {
      const pickerOrigin = getPickerOrigin();
      const myFoldersView = new googlePicker.DocsView(googlePicker.ViewId.FOLDERS)
        .setIncludeFolders(true)
        .setSelectFolderEnabled(true)
        .setMimeTypes('application/vnd.google-apps.folder');

      const sharedFoldersView = new googlePicker.DocsView(googlePicker.ViewId.FOLDERS)
        .setIncludeFolders(true)
        .setSelectFolderEnabled(true)
        .setOwnedByMe(false)
        .setMimeTypes('application/vnd.google-apps.folder');

      const builder = new googlePicker.PickerBuilder()
        .addView(myFoldersView)
        .addView(sharedFoldersView)
        .enableFeature(googlePicker.Feature.SUPPORT_DRIVES)
        .setOAuthToken(token)
        .setOrigin(pickerOrigin)
        .setLocale('pt-BR')
        .setTitle('Escolha uma pasta no seu Google Drive')
        .setCallback((data: any) => {
          if (data.action === googlePicker.Action.PICKED && Array.isArray(data.docs) && data.docs[0]) {
            const doc = data.docs[0];
            resolve({
              id: String(doc.id),
              name: String(doc.name || 'Pasta do Google Drive'),
            });
          } else if (data.action === googlePicker.Action.CANCEL) {
            resolve(null);
          }
        });

      const appId = (firebaseConfig as { messagingSenderId?: string }).messagingSenderId;
      if (appId) {
        builder.setAppId(appId);
      }

      const picker = builder.build();
      picker.setVisible(true);
    } catch (err) {
      reject(err);
    }
  });
}

async function listSharedDrives(): Promise<DriveFolderItem[]> {
  try {
    const data = await driveFetchJson(
      'https://www.googleapis.com/drive/v3/drives?pageSize=100&fields=drives(id,name,createdTime)'
    );
    const drives: any[] = Array.isArray(data?.drives) ? data.drives : [];
    return drives
      .filter((d) => d?.id)
      .map((d) => ({
        id: String(d.id),
        name: String(d.name || 'Drive Compartilhado'),
        modifiedTime: d.createdTime,
        shared: true,
        isSharedDrive: true,
      }));
  } catch {
    return [];
  }
}

export async function listDriveFolders(
  options: {
    parentId?: string | null;
    scope?: DriveBrowseScope;
    searchQuery?: string;
    maxPages?: number;
  } = {}
): Promise<DriveFolderItem[]> {
  const { parentId = null, scope = 'root', searchQuery = '', maxPages = 5 } = options;
  const trimmedSearch = searchQuery.trim();
  const folderOrShortcutClause =
    "(mimeType = 'application/vnd.google-apps.folder' or mimeType = 'application/vnd.google-apps.shortcut')";
  const clauses: string[] = [folderOrShortcutClause, 'trashed = false'];

  if (trimmedSearch) {
    clauses.push(`name contains '${escapeDriveQueryValue(trimmedSearch)}'`);
  } else if (parentId && parentId !== 'root') {
    clauses.push(`'${escapeDriveQueryValue(parentId)}' in parents`);
  } else if (scope === 'shared') {
    clauses.push('sharedWithMe = true');
  } else if (scope === 'root') {
    clauses.push("'root' in parents");
  }

  const foldersById = new Map<string, DriveFolderItem>();

  // Include Shared Drives at the top of 'shared' or 'all' root views
  if (!parentId && !trimmedSearch && (scope === 'shared' || scope === 'all')) {
    const sharedDrives = await listSharedDrives();
    for (const sd of sharedDrives) {
      foldersById.set(sd.id, sd);
    }
  }

  let pageToken: string | undefined = undefined;
  let pageCount = 0;

  while (pageCount < maxPages) {
    pageCount += 1;
    const params = new URLSearchParams({
      q: clauses.join(' and '),
      fields:
        'nextPageToken,files(id,name,mimeType,modifiedTime,parents,shared,shortcutDetails(targetId,targetMimeType))',
      pageSize: '200',
      includeItemsFromAllDrives: 'true',
      supportsAllDrives: 'true',
    });
    if (scope === 'all' || trimmedSearch) {
      params.set('corpora', 'allDrives');
    }
    if (pageToken) {
      params.set('pageToken', pageToken);
    }

    let data: any;
    try {
      data = await driveFetchJson(`https://www.googleapis.com/drive/v3/files?${params.toString()}`);
    } catch (err) {
      // Some personal accounts reject corpora=allDrives with specific queries; retry cleanly without corpora
      if (params.has('corpora')) {
        params.delete('corpora');
        data = await driveFetchJson(`https://www.googleapis.com/drive/v3/files?${params.toString()}`);
      } else {
        throw err;
      }
    }

    const files: any[] = Array.isArray(data?.files) ? data.files : [];
    for (const f of files) {
      if (!f?.id) continue;
      const mime = String(f.mimeType || '').toLowerCase();
      if (mime === 'application/vnd.google-apps.shortcut') {
        const targetMime = String(f.shortcutDetails?.targetMimeType || '').toLowerCase();
        const targetId = String(f.shortcutDetails?.targetId || '').trim();
        if (targetMime !== 'application/vnd.google-apps.folder' || !targetId) {
          continue;
        }
        if (!foldersById.has(targetId)) {
          foldersById.set(targetId, {
            id: targetId,
            shortcutId: String(f.id),
            isShortcut: true,
            name: String(f.name || 'Atalho de pasta'),
            modifiedTime: f.modifiedTime,
            parents: Array.isArray(f.parents) ? f.parents : undefined,
            shared: Boolean(f.shared),
          });
        }
      } else {
        const id = String(f.id);
        if (!foldersById.has(id)) {
          foldersById.set(id, {
            id,
            name: String(f.name || 'Pasta sem nome'),
            modifiedTime: f.modifiedTime,
            parents: Array.isArray(f.parents) ? f.parents : undefined,
            shared: Boolean(f.shared),
          });
        }
      }
    }

    if (data?.nextPageToken) {
      pageToken = String(data.nextPageToken);
    } else {
      break;
    }
  }

  const list = Array.from(foldersById.values());
  if (trimmedSearch || scope === 'all') {
    // Most recently modified folders first when searching or viewing all folders
    list.sort((a, b) => {
      if (a.isSharedDrive && !b.isSharedDrive) return -1;
      if (!a.isSharedDrive && b.isSharedDrive) return 1;
      const timeA = a.modifiedTime ? Date.parse(a.modifiedTime) : 0;
      const timeB = b.modifiedTime ? Date.parse(b.modifiedTime) : 0;
      if (timeB !== timeA) return timeB - timeA;
      return compareFileNamesNatural(a.name, b.name);
    });
  } else {
    // Shared drives first, then natural alphabetical order
    list.sort((a, b) => {
      if (a.isSharedDrive && !b.isSharedDrive) return -1;
      if (!a.isSharedDrive && b.isSharedDrive) return 1;
      return compareFileNamesNatural(a.name, b.name);
    });
  }
  return list;
}

export async function createDriveFolder(
  name: string,
  parentId?: string | null
): Promise<DriveFolderItem> {
  const cleanName = name.trim();
  if (!cleanName) {
    throw new Error('Informe um nome para a pasta.');
  }

  const body: any = {
    name: cleanName,
    mimeType: 'application/vnd.google-apps.folder',
  };
  if (parentId && parentId !== 'root') {
    body.parents = [parentId];
  }

  const data = await driveFetchJson(
    'https://www.googleapis.com/drive/v3/files?fields=id,name,modifiedTime,parents,shared&supportsAllDrives=true',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    }
  );

  return {
    id: String(data.id),
    name: String(data.name || cleanName),
    modifiedTime: data.modifiedTime,
    parents: Array.isArray(data.parents) ? data.parents : undefined,
    shared: Boolean(data.shared),
  };
}

export async function ensureDriveVideoUploadFolder(
  folderName = 'Frame+ Vídeos',
  parentId?: string | null
): Promise<string> {
  const cleanName = folderName.trim() || 'Frame+ Vídeos';
  const parentClause = parentId && parentId !== 'root' ? `'${escapeDriveQueryValue(parentId)}' in parents` : "'root' in parents";
  try {
    const q = `mimeType = 'application/vnd.google-apps.folder' and trashed = false and name = '${escapeDriveQueryValue(cleanName)}' and ${parentClause}`;
    const params = new URLSearchParams({
      q,
      fields: 'files(id,name)',
      pageSize: '5',
      includeItemsFromAllDrives: 'true',
      supportsAllDrives: 'true',
    });
    const existing = await driveFetchJson(`https://www.googleapis.com/drive/v3/files?${params.toString()}`);
    const foundId = existing?.files?.[0]?.id ? String(existing.files[0].id) : '';
    if (foundId) {
      await ensureDrivePublicRead(foundId);
      return foundId;
    }
  } catch {}
  const created = await createDriveFolder(cleanName, parentId || 'root');
  await ensureDrivePublicRead(created.id);
  return created.id;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function ensureDrivePublicRead(fileOrFolderId: string, retryOnRateLimit = true): Promise<boolean> {
  if (!fileOrFolderId) return false;
  try {
    await driveFetchJson(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileOrFolderId)}/permissions?supportsAllDrives=true`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          role: 'reader',
          type: 'anyone',
        }),
      }
    );
    return true;
  } catch (err: any) {
    const msg = String(err?.message || '').toLowerCase();
    if (
      retryOnRateLimit &&
      (msg.includes('rate limit') || msg.includes('429') || msg.includes('quota'))
    ) {
      await sleep(750);
      return ensureDrivePublicRead(fileOrFolderId, false);
    }
    console.warn('[GoogleDrive] Não foi possível ajustar permissão pública:', err?.message || err);
    return false;
  }
}

export async function ensureDriveItemsPublicRead(fileIds: string[]): Promise<void> {
  const uniqueIds = Array.from(new Set(fileIds.filter(Boolean)));
  const batchSize = 5;
  for (let i = 0; i < uniqueIds.length; i += batchSize) {
    const batch = uniqueIds.slice(i, i + batchSize);
    await Promise.all(batch.map((id) => ensureDrivePublicRead(id)));
    if (i + batchSize < uniqueIds.length) {
      await sleep(120);
    }
  }
}

// Fast & rate-limit-safe public sharing: shares the folder + any subfolders first (inheriting to all
// children in Google Drive), then only shares individual files that weren't already covered.
export async function ensureDriveFolderAndItemsPublicRead(
  rootFolderId: string | null | undefined,
  items: DriveMediaItem[],
  extraFolderIds: string[] = []
): Promise<void> {
  const folderIds = Array.from(
    new Set(
      [
        ...(rootFolderId ? [rootFolderId] : []),
        ...extraFolderIds,
        ...items.map((it) => it.parentId || '').filter(Boolean),
      ].filter(Boolean)
    )
  );

  const sharedFolderIds = new Set<string>();
  const folderBatchSize = 4;
  for (let i = 0; i < folderIds.length; i += folderBatchSize) {
    const batch = folderIds.slice(i, i + folderBatchSize);
    const results = await Promise.all(
      batch.map(async (fid) => ({ fid, ok: await ensureDrivePublicRead(fid) }))
    );
    results.forEach(({ fid, ok }) => {
      if (ok) sharedFolderIds.add(fid);
    });
  }

  // Only share individual files if they are NOT already publicly readable AND either:
  // - their parent folder could not be shared (or they have no parent folder), OR
  // - it's a small selection (<= 30 files) where explicit file permissions add extra safety
  const filesNeedingPermission = items
    .filter((item) => {
      if (item.isPublicReadable) return false;
      const parentCovered = Boolean(item.parentId && sharedFolderIds.has(item.parentId));
      if (!parentCovered) return true;
      return items.length <= 30;
    })
    .map((item) => item.fileId);

  if (filesNeedingPermission.length > 0) {
    await ensureDriveItemsPublicRead(filesNeedingPermission);
  }
}

export async function listDriveFolderMediaDetailed(
  folderId: string,
  options: {
    includeSubfolders?: boolean;
    maxDepth?: number;
    maxSubfolders?: number;
  } = {}
): Promise<DriveFolderScanResult> {
  if (!folderId) {
    return {
      items: [],
      subfolderIds: [],
      scannedFolderCount: 0,
      truncatedBySafetyLimit: false,
    };
  }

  const {
    includeSubfolders = true,
    maxDepth = 4,
    maxSubfolders = 60,
  } = options;

  const itemsById = new Map<string, DriveMediaItem>();
  const subfolderIds: string[] = [];
  const visitedFolders = new Set<string>([folderId]);
  const queue: Array<{ id: string; depth: number; label: string }> = [
    { id: folderId, depth: 0, label: '' },
  ];
  let scannedFolderCount = 0;
  let truncatedBySafetyLimit = false;

  while (queue.length > 0) {
    const current = queue.shift()!;
    scannedFolderCount += 1;

    const q = `'${escapeDriveQueryValue(current.id)}' in parents and trashed = false`;
    let pageToken: string | undefined = undefined;
    let safetyPages = 0;

    while (safetyPages < 15) {
      safetyPages += 1;
      const params = new URLSearchParams({
        q,
        fields:
          'nextPageToken,files(id,name,mimeType,size,parents,shared,createdTime,modifiedTime,thumbnailLink,webViewLink,shortcutDetails(targetId,targetMimeType),permissions(type,role),imageMediaMetadata(width,height),videoMediaMetadata(width,height,durationMillis))',
        pageSize: '1000',
        includeItemsFromAllDrives: 'true',
        supportsAllDrives: 'true',
      });
      if (pageToken) params.set('pageToken', pageToken);

      const data = await driveFetchJson(`https://www.googleapis.com/drive/v3/files?${params.toString()}`);
      const files: any[] = Array.isArray(data?.files) ? data.files : [];

      for (const f of files) {
        if (!f?.id) continue;
        const rawMime = String(f.mimeType || '').toLowerCase();
        const isShortcut = rawMime === 'application/vnd.google-apps.shortcut';
        const effectiveId =
          isShortcut && f.shortcutDetails?.targetId
            ? String(f.shortcutDetails.targetId)
            : String(f.id);
        const effectiveMime =
          isShortcut && f.shortcutDetails?.targetMimeType
            ? String(f.shortcutDetails.targetMimeType).toLowerCase()
            : rawMime;

        // Queue subfolders for recursive scan if enabled (skip generated "fotos em baixa" preview subfolder)
        if (effectiveMime === 'application/vnd.google-apps.folder') {
          const subName = String(f.name || 'Subpasta').trim();
          const normalizedSub = subName.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
          if (normalizedSub === 'fotos em baixa' || normalizedSub.startsWith('fotos em baixa -')) {
            continue;
          }
          if (includeSubfolders && current.depth < maxDepth && !visitedFolders.has(effectiveId)) {
            if (subfolderIds.length < maxSubfolders) {
              visitedFolders.add(effectiveId);
              subfolderIds.push(effectiveId);
              queue.push({
                id: effectiveId,
                depth: current.depth + 1,
                label: current.label ? `${current.label} / ${subName}` : subName,
              });
            } else {
              truncatedBySafetyLimit = true;
            }
          }
          continue;
        }

        const fileName = String(f.name || '');
        const classified = classifyMediaFile(effectiveMime, fileName);
        if (!classified.isMedia) continue;

        if (itemsById.has(effectiveId)) continue;

        const isVideo = classified.isVideo;
        const sizeNum = Number(f.size) || 0;
        const width = Number(f.imageMediaMetadata?.width || f.videoMediaMetadata?.width) || undefined;
        const height = Number(f.imageMediaMetadata?.height || f.videoMediaMetadata?.height) || undefined;
        const durationMillis = Number(f.videoMediaMetadata?.durationMillis) || 0;

        itemsById.set(effectiveId, {
          fileId: effectiveId,
          name: fileName || (isVideo ? 'video.mp4' : 'foto.jpg'),
          mimeType: classified.resolvedMime || (isVideo ? 'video/mp4' : 'image/jpeg'),
          size: sizeNum,
          isVideo,
          parentId: current.id,
          subfolderName: current.label || undefined,
          isPublicReadable: hasAnyoneReaderPermission(f.permissions),
          createdTime: f.createdTime,
          modifiedTime: f.modifiedTime,
          width,
          height,
          durationSec: durationMillis > 0 ? Math.round(durationMillis / 1000) : undefined,
          mediaUrl: isVideo ? buildDriveVideoUrl(effectiveId) : buildDriveImageUrl(effectiveId, 2048),
          posterUrl: isVideo ? buildDriveImageUrl(effectiveId, 1200) : undefined,
          thumbnailLink: f.thumbnailLink || undefined,
          webViewLink: f.webViewLink || undefined,
        });
      }

      if (data?.nextPageToken) {
        pageToken = String(data.nextPageToken);
      } else {
        break;
      }
    }
  }

  return {
    items: sortDriveMediaItems(Array.from(itemsById.values())),
    subfolderIds,
    scannedFolderCount,
    truncatedBySafetyLimit,
  };
}

export async function listDriveFolderMedia(
  folderId: string,
  options: { includeSubfolders?: boolean } = {}
): Promise<DriveMediaItem[]> {
  const result = await listDriveFolderMediaDetailed(folderId, {
    includeSubfolders: options.includeSubfolders ?? true,
  });
  return result.items;
}

export async function uploadFileToDriveFolder(
  file: File,
  folderId: string,
  onProgress?: (pct: number) => void,
  onAbortReady?: (abortFn: () => void) => void,
  retried = false
): Promise<DriveMediaItem> {
  if (!folderId) {
    throw new Error('Nenhuma pasta do Google Drive vinculada a esta galeria.');
  }

  const token = await ensureDriveAccessToken(retried);

  const contentType = file.type || 'application/octet-stream';
  const metadata = {
    name: file.name,
    parents: [folderId],
    mimeType: contentType,
  };

  const initRes = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&supportsAllDrives=true&fields=id,name,mimeType,size,createdTime,modifiedTime,thumbnailLink,webViewLink,imageMediaMetadata(width,height),videoMediaMetadata(width,height,durationMillis)',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json; charset=UTF-8',
        'X-Upload-Content-Type': contentType,
        'X-Upload-Content-Length': String(file.size),
      },
      body: JSON.stringify(metadata),
    }
  );

  if (initRes.status === 401) {
    cachedDriveAccessToken = null;
    cachedDriveTokenExpiresAt = 0;
    if (!retried) {
      return uploadFileToDriveFolder(file, folderId, onProgress, onAbortReady, true);
    }
    notifyDriveListeners();
    throw new Error('DRIVE_AUTH_EXPIRED');
  }

  if (!initRes.ok) {
    const errText = await initRes.text().catch(() => '');
    throw new Error(`Falha ao iniciar envio para o Google Drive (${initRes.status}): ${errText.slice(0, 140)}`);
  }

  const uploadUrl = initRes.headers.get('Location');
  if (!uploadUrl) {
    throw new Error('O Google Drive não retornou a URL da sessão de envio.');
  }

  const uploadedFile: any = await new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', uploadUrl, true);
    xhr.setRequestHeader('Content-Type', contentType);

    if (onAbortReady) {
      onAbortReady(() => {
        try {
          xhr.abort();
        } catch {}
      });
    }

    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable && ev.total > 0 && onProgress) {
        const pct = Math.min(98, Math.max(2, Math.round((ev.loaded / ev.total) * 98)));
        onProgress(pct);
      }
    };

    xhr.onerror = () => reject(new Error('Erro de rede ao enviar arquivo para o Google Drive.'));
    xhr.onabort = () => reject(new Error('UPLOAD_CANCELLED'));
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const parsed = JSON.parse(xhr.responseText);
          resolve(parsed);
        } catch {
          reject(new Error('Resposta inválida do Google Drive após o upload.'));
        }
      } else if (xhr.status === 401) {
        cachedDriveAccessToken = null;
        cachedDriveTokenExpiresAt = 0;
        notifyDriveListeners();
        reject(new Error('DRIVE_AUTH_EXPIRED'));
      } else {
        reject(new Error(`Google Drive recusou o envio (HTTP ${xhr.status}).`));
      }
    };

    xhr.send(file);
  });

  const fileId = String(uploadedFile.id);
  await ensureDrivePublicRead(fileId);
  if (onProgress) onProgress(100);

  const mime = String(uploadedFile.mimeType || contentType).toLowerCase();
  const isVideo = mime.startsWith('video/');
  const width =
    Number(uploadedFile.imageMediaMetadata?.width || uploadedFile.videoMediaMetadata?.width) || undefined;
  const height =
    Number(uploadedFile.imageMediaMetadata?.height || uploadedFile.videoMediaMetadata?.height) || undefined;
  const durationMillis = Number(uploadedFile.videoMediaMetadata?.durationMillis) || 0;

  return {
    fileId,
    name: String(uploadedFile.name || file.name),
    mimeType: String(uploadedFile.mimeType || contentType),
    size: Number(uploadedFile.size) || file.size,
    isVideo,
    parentId: folderId,
    isPublicReadable: true,
    createdTime: uploadedFile.createdTime || new Date().toISOString(),
    modifiedTime: uploadedFile.modifiedTime,
    width,
    height,
    durationSec: durationMillis > 0 ? Math.round(durationMillis / 1000) : undefined,
    mediaUrl: isVideo ? buildDriveVideoUrl(fileId) : buildDriveImageUrl(fileId, 2048),
    posterUrl: isVideo ? buildDriveImageUrl(fileId, 1200) : undefined,
    thumbnailLink: uploadedFile.thumbnailLink || undefined,
    webViewLink: uploadedFile.webViewLink || undefined,
  };
}

export async function trashDriveFiles(fileIds: string[]): Promise<{
  trashed: string[];
  failed: string[];
}> {
  const trashed: string[] = [];
  const failed: string[] = [];
  for (const fileId of fileIds) {
    if (!fileId) continue;
    try {
      await driveFetchJson(
        `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?supportsAllDrives=true`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ trashed: true }),
        }
      );
      trashed.push(fileId);
    } catch (err) {
      console.warn(`[GoogleDrive] Falha ao mover arquivo ${fileId} para a lixeira:`, err);
      failed.push(fileId);
    }
  }
  return { trashed, failed };
}

export function formatDriveBytes(bytes?: number): string {
  if (!bytes || !Number.isFinite(bytes) || bytes <= 0) return '0 MB';
  const tb = bytes / (1024 * 1024 * 1024 * 1024);
  if (tb >= 1) {
    return Math.abs(tb - Math.round(tb)) < 0.01
      ? `${Math.round(tb)} TB`
      : `${tb.toFixed(2)} TB`;
  }
  const gb = bytes / (1024 * 1024 * 1024);
  if (gb >= 1) return `${gb.toFixed(gb >= 100 ? 1 : 2)} GB`;
  const mb = bytes / (1024 * 1024);
  if (mb >= 0.1) return `${mb.toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export interface DriveLowResJobStatus {
  collectionId: string;
  collectionTitle: string;
  status: 'queued' | 'running' | 'completed' | 'cancelled' | 'error';
  total: number;
  completed: number;
  skipped: number;
  failed: number;
  currentFileName?: string;
  lowResFolderId?: string;
  lowResFolderName?: string;
  usedFallbackFolder?: boolean;
  message?: string;
  error?: string;
  startedAt: string;
  updatedAt: string;
  finishedAt?: string;
  syncedEntries?: Array<{
    mediaUrl: string;
    driveFileId: string;
    lowResDriveFileId: string;
    lowResUrl: string;
    lowResSizeBytes?: number;
    lowResWidth?: number;
    lowResHeight?: number;
  }>;
}

export async function startDriveLowResJob(
  collectionId: string,
  options: {
    collectionTitle?: string;
    driveFolderId?: string;
    items?: Array<{ mediaUrl: string; driveFileId: string; name?: string }>;
  } = {}
): Promise<DriveLowResJobStatus> {
  const token = await ensureDriveAccessToken();
  const res = await fetch('/api/drive/low-res-jobs/start', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      collectionId,
      collectionTitle: options.collectionTitle,
      driveFolderId: options.driveFolderId,
      items: options.items,
    }),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(data?.error || data?.message || 'Não foi possível iniciar a criação das amostras leves.');
  }
  return data.job as DriveLowResJobStatus;
}

export async function getDriveLowResJobsStatus(collectionId?: string): Promise<DriveLowResJobStatus[]> {
  const qs = collectionId ? `?collectionId=${encodeURIComponent(collectionId)}` : '';
  const res = await fetch(`/api/drive/low-res-jobs/status${qs}`);
  if (!res.ok) return [];
  const data = await res.json().catch(() => null);
  return Array.isArray(data?.jobs) ? (data.jobs as DriveLowResJobStatus[]) : [];
}

export async function cancelDriveLowResJob(collectionId: string): Promise<void> {
  await fetch('/api/drive/low-res-jobs/cancel', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ collectionId }),
  });
}

export async function dismissDriveLowResJob(collectionId: string): Promise<void> {
  await fetch('/api/drive/low-res-jobs/dismiss', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ collectionId }),
  });
}

