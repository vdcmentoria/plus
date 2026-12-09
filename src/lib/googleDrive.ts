import { GoogleAuthProvider, signInWithPopup, onAuthStateChanged } from 'firebase/auth';
import { auth } from './firebase';
import firebaseConfig from '../../firebase-applet-config.json';

// Non-sensitive Google Drive per-file scope (works with official Google Picker without CASA / restricted-scope verification)
export const SCOPES = ['https://www.googleapis.com/auth/drive.file'];

export interface DriveAccountInfo {
  email: string;
  name: string;
  photoURL?: string;
  storageLimitBytes?: number;
  storageUsageBytes?: number;
}

export interface DriveFolderItem {
  id: string;
  name: string;
  modifiedTime?: string;
  parents?: string[];
  shared?: boolean;
}

export interface DriveMediaItem {
  fileId: string;
  name: string;
  mimeType: string;
  size: number;
  isVideo: boolean;
  parentId?: string;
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

// Access token is cached STRICTLY in memory (never in localStorage or sessionStorage)
let cachedDriveAccessToken: string | null = null;
let cachedDriveAccount: DriveAccountInfo | null = null;
let driveConnectInProgress = false;
let authListenerInitialized = false;
let pickerApiLoadPromise: Promise<void> | null = null;

type DriveAuthListener = (state: {
  connected: boolean;
  account: DriveAccountInfo | null;
}) => void;

const listeners = new Set<DriveAuthListener>();

function notifyDriveListeners() {
  const snapshot = {
    connected: Boolean(cachedDriveAccessToken),
    account: cachedDriveAccount,
  };
  listeners.forEach((fn) => {
    try {
      fn(snapshot);
    } catch {}
  });
}

export function subscribeDriveAuth(listener: DriveAuthListener): () => void {
  listeners.add(listener);
  listener({
    connected: Boolean(cachedDriveAccessToken),
    account: cachedDriveAccount,
  });
  return () => {
    listeners.delete(listener);
  };
}

export function initDriveAuthListener(): () => void {
  if (authListenerInitialized) return () => {};
  authListenerInitialized = true;
  return onAuthStateChanged(auth, (user) => {
    if (!user && !driveConnectInProgress) {
      if (cachedDriveAccessToken || cachedDriveAccount) {
        cachedDriveAccessToken = null;
        cachedDriveAccount = null;
        notifyDriveListeners();
      }
    }
  });
}

export function isDriveConnectInProgress(): boolean {
  return driveConnectInProgress;
}

export function getDriveAccessToken(): string | null {
  return cachedDriveAccessToken;
}

export function getDriveAccount(): DriveAccountInfo | null {
  return cachedDriveAccount;
}

export function isDriveConnected(): boolean {
  return Boolean(cachedDriveAccessToken);
}

export function clearDriveAuth(): void {
  cachedDriveAccessToken = null;
  cachedDriveAccount = null;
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
    };
  } catch {
    return null;
  }
}

export async function connectGoogleDrive(): Promise<{
  accessToken: string;
  account: DriveAccountInfo;
}> {
  const provider = new GoogleAuthProvider();
  SCOPES.forEach((scope) => provider.addScope(scope));
  provider.setCustomParameters({
    prompt: 'select_account',
  });

  driveConnectInProgress = true;
  try {
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Não foi possível obter a autorização de acesso ao Google Drive.');
    }

    const token = credential.accessToken;
    const about = await fetchDriveAbout(token);
    const account: DriveAccountInfo = about || {
      email: result.user.email || '',
      name: result.user.displayName || result.user.email || 'Conta Google',
      photoURL: result.user.photoURL || undefined,
    };

    cachedDriveAccessToken = token;
    cachedDriveAccount = account;
    notifyDriveListeners();

    return { accessToken: token, account };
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

async function driveFetchJson(url: string, init: RequestInit = {}): Promise<any> {
  const token = getDriveAccessToken();
  if (!token) {
    throw new Error('DRIVE_AUTH_REQUIRED');
  }

  const res = await fetch(url, {
    ...init,
    headers: {
      ...(init.headers || {}),
      Authorization: `Bearer ${token}`,
    },
  });

  if (res.status === 401) {
    cachedDriveAccessToken = null;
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
    const msg = parsed?.error?.message || `Erro no Google Drive (${res.status})`;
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
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?supportsAllDrives=true&fields=id,name,mimeType,size,parents,createdTime,modifiedTime,thumbnailLink,webViewLink,imageMediaMetadata(width,height),videoMediaMetadata(width,height,durationMillis)`
    );
  } catch {
    return null;
  }
}

export async function openDriveMediaPicker(): Promise<{
  items: DriveMediaItem[];
  detectedFolder: DriveFolderItem | null;
}> {
  let token = getDriveAccessToken();
  if (!token) {
    const authRes = await connectGoogleDrive();
    token = authRes.accessToken;
  }

  await loadGooglePickerApi();
  const win = window as any;
  const googlePicker = win.google?.picker;
  if (!googlePicker?.PickerBuilder) {
    throw new Error('Seletor do Google Drive indisponível no momento.');
  }

  const rawDocs: any[] = await new Promise((resolve, reject) => {
    try {
      const pickerOrigin = getPickerOrigin();

      // View 1: Visual grid with navigable folders + images & videos
      const mediaGridView = new googlePicker.DocsView(googlePicker.ViewId.DOCS_IMAGES_AND_VIDEOS)
        .setIncludeFolders(true)
        .setMode(googlePicker.DocsViewMode.GRID);

      // View 2: General Drive files filtered to common photo/video types (also navigable by folder)
      const allMediaView = new googlePicker.DocsView(googlePicker.ViewId.DOCS)
        .setIncludeFolders(true)
        .setMimeTypes(
          'image/jpeg,image/png,image/webp,image/gif,image/heic,image/heif,image/bmp,image/tiff,video/mp4,video/quicktime,video/webm,video/x-msvideo,video/x-matroska,video/mpeg'
        );

      const builder = new googlePicker.PickerBuilder()
        .addView(mediaGridView)
        .addView(allMediaView)
        .enableFeature(googlePicker.Feature.MULTISELECT_ENABLED)
        .enableFeature(googlePicker.Feature.SUPPORT_DRIVES)
        .setOAuthToken(token)
        .setOrigin(pickerOrigin)
        .setLocale('pt-BR')
        .setTitle('Escolha as fotos e vídeos do seu Google Drive (você pode selecionar vários de uma vez)')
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

  // Enrich picked files with exact size/dimensions/duration via Drive API v3 (batched for speed)
  const items: DriveMediaItem[] = [];
  const parentCounts = new Map<string, number>();
  const batchSize = 8;

  for (let i = 0; i < rawDocs.length; i += batchSize) {
    const chunk = rawDocs.slice(i, i + batchSize);
    const enriched = await Promise.all(
      chunk.map(async (doc: any) => {
        const fileId = String(doc.id || '').trim();
        if (!fileId) return null;
        const details = await fetchDriveFileDetails(fileId);
        const mime = String(details?.mimeType || doc.mimeType || '').toLowerCase();
        if (mime === 'application/vnd.google-apps.folder') return null;

        const isVideo = mime.startsWith('video/');
        const sizeNum = Number(details?.size || doc.sizeBytes) || 0;
        const width =
          Number(details?.imageMediaMetadata?.width || details?.videoMediaMetadata?.width) || undefined;
        const height =
          Number(details?.imageMediaMetadata?.height || details?.videoMediaMetadata?.height) || undefined;
        const durationMillis = Number(details?.videoMediaMetadata?.durationMillis) || 0;
        const parentId = Array.isArray(details?.parents) && details.parents[0]
          ? String(details.parents[0])
          : doc.parentId
            ? String(doc.parentId)
            : undefined;

        if (parentId) {
          parentCounts.set(parentId, (parentCounts.get(parentId) || 0) + 1);
        }

        return {
          fileId,
          name: String(details?.name || doc.name || (isVideo ? 'video.mp4' : 'foto.jpg')),
          mimeType: String(details?.mimeType || doc.mimeType || (isVideo ? 'video/mp4' : 'image/jpeg')),
          size: sizeNum,
          isVideo,
          parentId,
          createdTime: details?.createdTime || new Date().toISOString(),
          modifiedTime: details?.modifiedTime,
          width,
          height,
          durationSec: durationMillis > 0 ? Math.round(durationMillis / 1000) : undefined,
          mediaUrl: isVideo ? buildDriveVideoUrl(fileId) : buildDriveImageUrl(fileId, 2048),
          posterUrl: isVideo ? buildDriveImageUrl(fileId, 1200) : undefined,
          thumbnailLink: details?.thumbnailLink || doc.iconUrl || undefined,
          webViewLink: details?.webViewLink || doc.url || undefined,
        } as DriveMediaItem;
      })
    );
    enriched.forEach((item) => {
      if (item) items.push(item);
    });
  }

  let detectedFolder: DriveFolderItem | null = null;
  if (parentCounts.size > 0) {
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

  return { items, detectedFolder };
}

export async function openDriveFolderPicker(): Promise<DriveFolderItem | null> {
  let token = getDriveAccessToken();
  if (!token) {
    const authRes = await connectGoogleDrive();
    token = authRes.accessToken;
  }

  await loadGooglePickerApi();
  const win = window as any;
  const googlePicker = win.google?.picker;
  if (!googlePicker?.PickerBuilder) {
    throw new Error('Seletor do Google Drive indisponível no momento.');
  }

  return new Promise<DriveFolderItem | null>((resolve, reject) => {
    try {
      const pickerOrigin = getPickerOrigin();
      const folderView = new googlePicker.DocsView(googlePicker.ViewId.FOLDERS)
        .setIncludeFolders(true)
        .setSelectFolderEnabled(true)
        .setMimeTypes('application/vnd.google-apps.folder');

      const builder = new googlePicker.PickerBuilder()
        .addView(folderView)
        .enableFeature(googlePicker.Feature.SUPPORT_DRIVES)
        .setOAuthToken(token)
        .setOrigin(pickerOrigin)
        .setLocale('pt-BR')
        .setTitle('Escolha uma pasta no Google Drive para salvar novos envios')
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

export async function listDriveFolders(
  parentId?: string | null,
  searchQuery?: string
): Promise<DriveFolderItem[]> {
  const trimmedSearch = (searchQuery || '').trim();
  const clauses: string[] = [
    "mimeType = 'application/vnd.google-apps.folder'",
    'trashed = false',
  ];

  if (trimmedSearch) {
    clauses.push(`name contains '${escapeDriveQueryValue(trimmedSearch)}'`);
  } else if (parentId && parentId !== 'root') {
    clauses.push(`'${escapeDriveQueryValue(parentId)}' in parents`);
  }

  const params = new URLSearchParams({
    q: clauses.join(' and '),
    fields: 'files(id,name,modifiedTime,parents,shared)',
    orderBy: 'modifiedTime desc,name',
    pageSize: '100',
    includeItemsFromAllDrives: 'true',
    supportsAllDrives: 'true',
  });

  const data = await driveFetchJson(`https://www.googleapis.com/drive/v3/files?${params.toString()}`);
  const files: any[] = Array.isArray(data?.files) ? data.files : [];
  return files.map((f) => ({
    id: String(f.id),
    name: String(f.name || 'Pasta sem nome'),
    modifiedTime: f.modifiedTime,
    parents: Array.isArray(f.parents) ? f.parents : undefined,
    shared: Boolean(f.shared),
  }));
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

export async function ensureDrivePublicRead(fileOrFolderId: string): Promise<boolean> {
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
    console.warn('[GoogleDrive] Não foi possível ajustar permissão pública:', err?.message || err);
    return false;
  }
}

export async function ensureDriveItemsPublicRead(fileIds: string[]): Promise<void> {
  const uniqueIds = Array.from(new Set(fileIds.filter(Boolean)));
  const batchSize = 6;
  for (let i = 0; i < uniqueIds.length; i += batchSize) {
    const batch = uniqueIds.slice(i, i + batchSize);
    await Promise.all(batch.map((id) => ensureDrivePublicRead(id)));
  }
}

export async function listDriveFolderMedia(folderId: string): Promise<DriveMediaItem[]> {
  if (!folderId) return [];
  const q = `'${escapeDriveQueryValue(folderId)}' in parents and trashed = false and (mimeType contains 'image/' or mimeType contains 'video/')`;
  const allItems: DriveMediaItem[] = [];
  let pageToken: string | undefined = undefined;
  let safetyPages = 0;

  while (safetyPages < 15) {
    safetyPages += 1;
    const params = new URLSearchParams({
      q,
      fields:
        'nextPageToken,files(id,name,mimeType,size,createdTime,modifiedTime,thumbnailLink,webViewLink,imageMediaMetadata(width,height),videoMediaMetadata(width,height,durationMillis))',
      orderBy: 'name',
      pageSize: '200',
      includeItemsFromAllDrives: 'true',
      supportsAllDrives: 'true',
    });
    if (pageToken) params.set('pageToken', pageToken);

    const data = await driveFetchJson(`https://www.googleapis.com/drive/v3/files?${params.toString()}`);
    const files: any[] = Array.isArray(data?.files) ? data.files : [];

    for (const f of files) {
      if (!f?.id) continue;
      const mime = String(f.mimeType || '').toLowerCase();
      const isVideo = mime.startsWith('video/');
      const fileId = String(f.id);
      const sizeNum = Number(f.size) || 0;
      const width = Number(f.imageMediaMetadata?.width || f.videoMediaMetadata?.width) || undefined;
      const height = Number(f.imageMediaMetadata?.height || f.videoMediaMetadata?.height) || undefined;
      const durationMillis = Number(f.videoMediaMetadata?.durationMillis) || 0;

      allItems.push({
        fileId,
        name: String(f.name || (isVideo ? 'video.mp4' : 'foto.jpg')),
        mimeType: String(f.mimeType || (isVideo ? 'video/mp4' : 'image/jpeg')),
        size: sizeNum,
        isVideo,
        parentId: folderId,
        createdTime: f.createdTime,
        modifiedTime: f.modifiedTime,
        width,
        height,
        durationSec: durationMillis > 0 ? Math.round(durationMillis / 1000) : undefined,
        mediaUrl: isVideo ? buildDriveVideoUrl(fileId) : buildDriveImageUrl(fileId, 2048),
        posterUrl: isVideo ? buildDriveImageUrl(fileId, 1200) : undefined,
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

  return allItems;
}

export async function uploadFileToDriveFolder(
  file: File,
  folderId: string,
  onProgress?: (pct: number) => void,
  onAbortReady?: (abortFn: () => void) => void
): Promise<DriveMediaItem> {
  const token = getDriveAccessToken();
  if (!token) {
    throw new Error('DRIVE_AUTH_REQUIRED');
  }
  if (!folderId) {
    throw new Error('Nenhuma pasta do Google Drive vinculada a esta galeria.');
  }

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
  const gb = bytes / (1024 * 1024 * 1024);
  if (gb >= 1) return `${gb.toFixed(2)} GB`;
  const mb = bytes / (1024 * 1024);
  if (mb >= 0.1) return `${mb.toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
