import React, { useMemo, useState, useCallback, useEffect } from 'react';
import JSZip from 'jszip';
import {
  Heart,
  Download,
  Copy,
  Check,
  X,
  FileText,
  FileSpreadsheet,
  FolderDown,
  Trash2,
  Maximize2,
  Search,
  Users,
  Loader2,
  SlidersHorizontal,
  Monitor,
  Layers,
  ExternalLink,
  AlertCircle,
  UserPlus,
  KeyRound,
  RefreshCw,
  Pencil,
  Link2,
  ShieldCheck,
  Eye,
  EyeOff,
} from 'lucide-react';
import { fetchMediaResponseFast } from '../lib/clientDownloadEngine';
import { EditorMediaThumb } from './EditorThumbTile';

export interface ClientFavoriteEntry {
  userId?: string;
  urls?: string[];
  indices?: number[];
  email?: string;
  name?: string;
  updatedAt?: string;
}

export interface SelectionUserPublic {
  id: string;
  name: string;
  login: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ClientSelectionTabProps {
  collection: any;
  onUpdateCollection: (id: any, updates: any) => void;
  getThumbnailUrl: (url: string, col: any) => string;
  isVideoUrl: (url: string, meta?: any[]) => boolean;
  onOpenLightbox: (mediaIndex: number) => void;
  ownerId?: string;
  ownerEmail?: string;
}

interface ResolvedFavoritePhoto {
  url: string;
  mediaIndex: number;
  fileName: string;
  baseName: string;
  isVideo: boolean;
  driveFileId: string | null;
  clients: { key: string; label: string; updatedAt?: string }[];
  latestUpdatedAt?: string;
}

function sanitizeFileName(raw: string, fallback: string): string {
  const cleaned = String(raw || '')
    .trim()
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_');
  return cleaned || fallback;
}

function stripExtension(fileName: string): string {
  const idx = fileName.lastIndexOf('.');
  return idx > 0 ? fileName.slice(0, idx) : fileName;
}

function resolveFileName(url: string, mediaIndex: number, metaList: any[]): { fileName: string; baseName: string; driveFileId: string | null } {
  const meta =
    metaList.find((m: any) => m && m.url === url) ||
    (mediaIndex >= 0 && metaList[mediaIndex]?.url === url ? metaList[mediaIndex] : null);
  const driveFileId = meta?.driveFileId ? String(meta.driveFileId) : null;

  if (meta?.name && String(meta.name).trim()) {
    const fileName = sanitizeFileName(String(meta.name).trim(), `foto_${String(mediaIndex + 1).padStart(4, '0')}.jpg`);
    return { fileName, baseName: stripExtension(fileName), driveFileId };
  }

  try {
    const parsed = new URL(url, window.location.origin);
    const tail = decodeURIComponent(parsed.pathname.split('/').pop() || '');
    if (tail && tail.includes('.') && tail.length < 180) {
      const fileName = sanitizeFileName(tail, `foto_${String(mediaIndex + 1).padStart(4, '0')}.jpg`);
      return { fileName, baseName: stripExtension(fileName), driveFileId };
    }
  } catch {
    const tail = url.split('?')[0].split('/').pop() || '';
    if (tail && tail.includes('.')) {
      const fileName = sanitizeFileName(decodeURIComponent(tail), `foto_${String(mediaIndex + 1).padStart(4, '0')}.jpg`);
      return { fileName, baseName: stripExtension(fileName), driveFileId };
    }
  }

  const fileName = `foto_${String(Math.max(1, mediaIndex + 1)).padStart(4, '0')}.jpg`;
  return { fileName, baseName: stripExtension(fileName), driveFileId };
}

function buildLightroomXmp(fileName: string): string {
  const escaped = fileName
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
  return `<?xml version="1.0" encoding="UTF-8"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/" x:xmptk="Frame+ Gallery">
 <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
  <rdf:Description rdf:about=""
    xmlns:xmp="http://ns.adobe.com/xap/1.0/"
    xmlns:crs="http://ns.adobe.com/camera-raw-settings/1.0/"
    xmp:Rating="5"
    xmp:Label="Green"
    crs:RawFileName="${escaped}">
  </rdf:Description>
 </rdf:RDF>
</x:xmpmeta>
`;
}

function triggerDownload(blob: Blob, fileName: string) {
  const objUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = objUrl;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(objUrl), 2500);
}

function makeUniqueName(desired: string, used: Set<string>): string {
  if (!used.has(desired.toLowerCase())) {
    used.add(desired.toLowerCase());
    return desired;
  }
  const dot = desired.lastIndexOf('.');
  const stem = dot > 0 ? desired.slice(0, dot) : desired;
  const ext = dot > 0 ? desired.slice(dot) : '';
  let n = 2;
  while (used.has(`${stem}_${n}${ext}`.toLowerCase())) n++;
  const candidate = `${stem}_${n}${ext}`;
  used.add(candidate.toLowerCase());
  return candidate;
}

function formatClientLabel(key: string, entry?: ClientFavoriteEntry, users?: SelectionUserPublic[]): string {
  const matchedUser = users?.find((u) => u.id === key || u.id === entry?.userId);
  if (matchedUser) return matchedUser.name || matchedUser.login;
  if (entry?.name && entry.name.trim()) return entry.name.trim();
  if (entry?.email && entry.email.trim()) return entry.email.trim();
  if (key === '__local__') return 'Prévia neste navegador';
  if (key.startsWith('visitante')) return 'Visitante (sem usuário)';
  return key.replace(/_/g, '.');
}

function readLocalFavoriteUrls(collectionId?: string | number): string[] {
  if (!collectionId) return [];
  try {
    const raw = localStorage.getItem(`favorites_${collectionId}`);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((u) => typeof u === 'string' && u.trim()) : [];
  } catch {
    return [];
  }
}

export function countUniqueClientFavorites(collection: any): number {
  if (!collection?.id) return 0;
  const media: string[] = Array.isArray(collection.media) ? collection.media : [];
  const mediaSet = new Set(media);
  const seen = new Set<string>();
  const serverFavs = collection.clientFavorites;
  if (serverFavs && typeof serverFavs === 'object' && !Array.isArray(serverFavs)) {
    for (const entry of Object.values(serverFavs) as ClientFavoriteEntry[]) {
      if (Array.isArray(entry?.urls)) {
        entry.urls.forEach((u) => {
          if (typeof u === 'string' && u.trim() && (mediaSet.size === 0 || mediaSet.has(u))) {
            seen.add(u);
          }
        });
      }
      if (Array.isArray(entry?.indices) && media.length > 0) {
        entry.indices.forEach((idx) => {
          if (Number.isInteger(idx) && idx >= 0 && idx < media.length) {
            seen.add(media[idx]);
          }
        });
      }
    }
  }
  const serverSelections = collection.clientSelections;
  if (serverSelections && typeof serverSelections === 'object' && !Array.isArray(serverSelections) && media.length > 0) {
    for (const entry of Object.values(serverSelections) as any[]) {
      if (Array.isArray(entry?.selection)) {
        entry.selection.forEach((idx: any) => {
          const n = Number(idx);
          if (Number.isInteger(n) && n >= 0 && n < media.length) {
            seen.add(media[n]);
          }
        });
      }
    }
  }
  readLocalFavoriteUrls(collection.id).forEach((u) => {
    if (mediaSet.size === 0 || mediaSet.has(u)) seen.add(u);
  });
  return seen.size;
}

export const ClientSelectionTab: React.FC<ClientSelectionTabProps> = ({
  collection,
  onUpdateCollection,
  getThumbnailUrl,
  isVideoUrl,
  onOpenLightbox,
  ownerId,
  ownerEmail,
}) => {
  const media: string[] = Array.isArray(collection?.media) ? collection.media : [];
  const metaList: any[] = Array.isArray(collection?.mediaMetadata) ? collection.mediaMetadata : [];
  const favoritesEnabled = collection?.showFavoriteIcon !== false;

  const [serverFavsState, setServerFavsState] = useState<Record<string, ClientFavoriteEntry>>(() =>
    collection?.clientFavorites && typeof collection.clientFavorites === 'object' && !Array.isArray(collection.clientFavorites)
      ? collection.clientFavorites
      : {}
  );
  const [serverSelectionsState, setServerSelectionsState] = useState<Record<string, any>>(() =>
    collection?.clientSelections && typeof collection.clientSelections === 'object' && !Array.isArray(collection.clientSelections)
      ? collection.clientSelections
      : {}
  );
  const [selectionUsers, setSelectionUsers] = useState<SelectionUserPublic[]>(() =>
    Array.isArray(collection?.selectionUsers)
      ? collection.selectionUsers.map((u: any) => ({
          id: String(u.id),
          name: String(u.name || u.login),
          login: String(u.login),
          createdAt: u.createdAt,
          updatedAt: u.updatedAt,
        }))
      : []
  );
  const [requireSelectionUser, setRequireSelectionUser] = useState<boolean>(() => {
    if (collection?.requireSelectionUser === true) return true;
    if (Array.isArray(collection?.selectionUsers) && collection.selectionUsers.length > 0 && collection.requireSelectionUser !== false) {
      return true;
    }
    return false;
  });

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [localRefreshTick, setLocalRefreshTick] = useState(0);
  const [clientFilter, setClientFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUrls, setSelectedUrls] = useState<Set<string>>(new Set());
  const [copiedFileUrl, setCopiedFileUrl] = useState<string | null>(null);

  // User Manager State
  const [showUserForm, setShowUserForm] = useState(false);
  const [editingUser, setEditingUser] = useState<SelectionUserPublic | null>(null);
  const [userNameInput, setUserNameInput] = useState('');
  const [userLoginInput, setUserLoginInput] = useState('');
  const [userPassInput, setUserPassInput] = useState('');
  const [showUserPass, setShowUserPass] = useState(false);
  const [userFormError, setUserFormError] = useState<string | null>(null);
  const [savingUser, setSavingUser] = useState(false);

  // Export Modal State
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportDestination, setExportDestination] = useState<'computer' | 'lightroom'>('computer');
  const [includeXmpInZip, setIncludeXmpInZip] = useState(true);
  const [lrIncludeExtension, setLrIncludeExtension] = useState(false);
  const [lrSeparator, setLrSeparator] = useState<'space' | 'comma'>('space');
  const [lrCopied, setLrCopied] = useState(false);
  const [lrBridgeStatus, setLrBridgeStatus] = useState<'idle' | 'sending' | 'sent' | 'unavailable'>('idle');
  const [exportBusy, setExportBusy] = useState<null | 'photos_zip' | 'lr_xmp_zip'>(null);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportStatusText, setExportStatusText] = useState('');
  const [exportError, setExportError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3000);
  }, []);

  const authHeaders = useMemo(() => {
    const h: Record<string, string> = { 'Content-Type': 'application/json' };
    const uid = String(ownerId || collection?.ownerId || '').trim();
    const em = String(ownerEmail || collection?.ownerEmail || '').trim();
    if (uid) h['x-user-id'] = uid;
    if (em) h['x-user-email'] = em;
    return h;
  }, [ownerId, ownerEmail, collection?.ownerId, collection?.ownerEmail]);

  const fetchFreshSelectionData = useCallback(async (silent = false) => {
    if (!collection?.id) return;
    if (!silent) setIsRefreshing(true);
    try {
      const resp = await fetch(`/api/collections/${encodeURIComponent(String(collection.id))}/favorites`, {
        headers: authHeaders,
      });
      if (!resp.ok) return;
      const data = await resp.json();
      if (data?.clientFavorites && typeof data.clientFavorites === 'object') {
        setServerFavsState(data.clientFavorites);
      }
      if (data?.clientSelections && typeof data.clientSelections === 'object') {
        setServerSelectionsState(data.clientSelections);
      }
      if (Array.isArray(data?.users)) {
        setSelectionUsers(data.users);
      }
      if (typeof data?.requireSelectionUser === 'boolean') {
        setRequireSelectionUser(data.requireSelectionUser);
      }
    } catch {
      // ignore transient network failure
    } finally {
      if (!silent) setIsRefreshing(false);
    }
  }, [collection?.id, authHeaders]);

  // Always fetch fresh selections from server when opening tab & on window focus
  useEffect(() => {
    fetchFreshSelectionData(false);
    const onFocus = () => fetchFreshSelectionData(true);
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [fetchFreshSelectionData]);

  // Aggregate server clientFavorites (unwrapped URLs + indices) + local preview favorites
  const { allPhotos, clientGroups, legacyGroups } = useMemo(() => {
    const mediaIndexMap = new Map<string, number>();
    media.forEach((u, idx) => mediaIndexMap.set(u, idx));

    const urlToClients = new Map<string, { key: string; label: string; updatedAt?: string }[]>();
    const groupCounts = new Map<string, { key: string; label: string; count: number; updatedAt?: string; isUser: boolean }>();

    const serverUrlsSet = new Set<string>();
    const userIdSet = new Set(selectionUsers.map((u) => u.id));

    for (const [key, entry] of Object.entries(serverFavsState || {}) as [string, ClientFavoriteEntry][]) {
      const resolvedUrls = new Set<string>();
      if (Array.isArray(entry?.urls)) {
        entry.urls.forEach((u) => {
          if (typeof u === 'string' && mediaIndexMap.has(u)) {
            resolvedUrls.add(u);
          }
        });
      }
      if (Array.isArray(entry?.indices)) {
        entry.indices.forEach((idx) => {
          if (Number.isInteger(idx) && idx >= 0 && idx < media.length) {
            resolvedUrls.add(media[idx]);
          }
        });
      }
      if (resolvedUrls.size === 0) continue;

      const isUser = userIdSet.has(key) || (entry?.userId ? userIdSet.has(entry.userId) : false);
      const label = formatClientLabel(key, entry, selectionUsers);
      groupCounts.set(key, { key, label, count: resolvedUrls.size, updatedAt: entry?.updatedAt, isUser });
      resolvedUrls.forEach((u) => {
        serverUrlsSet.add(u);
        const list = urlToClients.get(u) || [];
        list.push({ key, label, updatedAt: entry?.updatedAt });
        urlToClients.set(u, list);
      });
    }

    // Merge store/album clientSelections (e.g. galleries where clients selected photos by login)
    for (const [key, entry] of Object.entries(serverSelectionsState || {}) as [string, any][]) {
      if (!entry || typeof entry !== 'object' || !Array.isArray(entry.selection)) continue;
      const resolvedUrls = new Set<string>();
      entry.selection.forEach((idxVal: any) => {
        const idx = Number(idxVal);
        if (Number.isInteger(idx) && idx >= 0 && idx < media.length) {
          resolvedUrls.add(media[idx]);
        }
      });
      if (resolvedUrls.size === 0) continue;
      const selKey = `sel:${key}`;
      const baseLabel = entry.name?.trim() || entry.email?.trim() || key.replace(/_/g, '.');
      const label = `${baseLabel} (Seleção)`;
      groupCounts.set(selKey, { key: selKey, label, count: resolvedUrls.size, updatedAt: entry.updatedAt, isUser: true });
      resolvedUrls.forEach((u) => {
        serverUrlsSet.add(u);
        const list = urlToClients.get(u) || [];
        if (!list.some((c) => c.key === selKey)) {
          list.push({ key: selKey, label, updatedAt: entry.updatedAt });
          urlToClients.set(u, list);
        }
      });
    }

    // Merge local favorites (only ones not already on server)
    const localOnly = readLocalFavoriteUrls(collection?.id).filter(
      (u) => mediaIndexMap.has(u) && !serverUrlsSet.has(u)
    );
    if (localOnly.length > 0) {
      const key = '__local__';
      const label = formatClientLabel(key);
      groupCounts.set(key, { key, label, count: localOnly.length, isUser: false });
      localOnly.forEach((u) => {
        const list = urlToClients.get(u) || [];
        list.push({ key, label });
        urlToClients.set(u, list);
      });
    }

    const photos: ResolvedFavoritePhoto[] = Array.from(urlToClients.entries())
      .map(([url, clients]) => {
        const mediaIndex = mediaIndexMap.get(url) ?? -1;
        const { fileName, baseName, driveFileId } = resolveFileName(url, mediaIndex, metaList);
        const latestUpdatedAt = clients
          .map((c) => c.updatedAt)
          .filter(Boolean)
          .sort()
          .pop();
        return {
          url,
          mediaIndex,
          fileName,
          baseName,
          isVideo: isVideoUrl(url, metaList),
          driveFileId,
          clients,
          latestUpdatedAt,
        };
      })
      .sort((a, b) => a.mediaIndex - b.mediaIndex);

    const groups = Array.from(groupCounts.values());
    return {
      allPhotos: photos,
      clientGroups: groups,
      legacyGroups: groups.filter((g) => !g.isUser && g.key !== '__local__'),
    };
  }, [collection?.id, serverFavsState, serverSelectionsState, selectionUsers, media, metaList, isVideoUrl, localRefreshTick]);

  // Reset invalid client filter
  useEffect(() => {
    if (clientFilter !== 'all' && !clientGroups.some((g) => g.key === clientFilter)) {
      setClientFilter('all');
    }
  }, [clientFilter, clientGroups]);

  const filteredPhotos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allPhotos.filter((p) => {
      if (clientFilter !== 'all' && !p.clients.some((c) => c.key === clientFilter)) {
        return false;
      }
      if (q && !p.fileName.toLowerCase().includes(q) && !p.clients.some((c) => c.label.toLowerCase().includes(q))) {
        return false;
      }
      return true;
    });
  }, [allPhotos, clientFilter, searchQuery]);

  // Clean up selected URLs if items were removed
  useEffect(() => {
    const valid = new Set(allPhotos.map((p) => p.url));
    setSelectedUrls((prev) => {
      let changed = false;
      const next = new Set<string>();
      prev.forEach((u) => {
        if (valid.has(u)) next.add(u);
        else changed = true;
      });
      return changed ? next : prev;
    });
  }, [allPhotos]);

  const activeExportList = useMemo(() => {
    if (selectedUrls.size > 0) {
      return filteredPhotos.filter((p) => selectedUrls.has(p.url));
    }
    return filteredPhotos;
  }, [filteredPhotos, selectedUrls]);

  const allFilteredSelected =
    filteredPhotos.length > 0 && filteredPhotos.every((p) => selectedUrls.has(p.url));

  const toggleSelectAllFiltered = () => {
    setSelectedUrls((prev) => {
      const next = new Set(prev);
      if (allFilteredSelected) {
        filteredPhotos.forEach((p) => next.delete(p.url));
      } else {
        filteredPhotos.forEach((p) => next.add(p.url));
      }
      return next;
    });
  };

  const toggleSelectUrl = (url: string) => {
    setSelectedUrls((prev) => {
      const next = new Set(prev);
      if (next.has(url)) next.delete(url);
      else next.add(url);
      return next;
    });
  };

  const handleToggleHeartFeature = () => {
    onUpdateCollection(collection.id, { showFavoriteIcon: !favoritesEnabled });
    showToast(!favoritesEnabled ? 'Coração de seleção ativado na galeria.' : 'Coração de seleção desativado na galeria.');
  };

  const handleToggleRequireUser = async () => {
    const nextVal = !requireSelectionUser;
    if (nextVal && selectionUsers.length === 0) {
      setShowUserForm(true);
      setEditingUser(null);
      setUserFormError('Crie pelo menos um usuário abaixo para ativar a exigência de login.');
      return;
    }
    setRequireSelectionUser(nextVal);
    try {
      const resp = await fetch(`/api/collections/${encodeURIComponent(String(collection.id))}/selection-settings`, {
        method: 'PATCH',
        headers: authHeaders,
        body: JSON.stringify({ requireSelectionUser: nextVal }),
      });
      if (resp.ok) {
        showToast(nextVal ? 'Login obrigatório ativado para salvar seleção.' : 'Login obrigatório desativado.');
      } else {
        setRequireSelectionUser(!nextVal);
        showToast('Erro ao atualizar configuração.');
      }
    } catch {
      setRequireSelectionUser(!nextVal);
      showToast('Erro de conexão ao salvar.');
    }
  };

  const openCreateUserForm = () => {
    setEditingUser(null);
    setUserNameInput('');
    setUserLoginInput('');
    setUserPassInput('');
    setShowUserPass(false);
    setUserFormError(null);
    setShowUserForm(true);
  };

  const openEditUserForm = (user: SelectionUserPublic) => {
    setEditingUser(user);
    setUserNameInput(user.name);
    setUserLoginInput(user.login);
    setUserPassInput('');
    setShowUserPass(false);
    setUserFormError(null);
    setShowUserForm(true);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setUserFormError(null);
    const name = userNameInput.trim();
    const login = userLoginInput.trim();
    const password = userPassInput;

    if (!login) {
      setUserFormError('Informe o e-mail ou login do cliente.');
      return;
    }
    if (!editingUser && password.length < 3) {
      setUserFormError('A senha deve ter pelo menos 3 caracteres.');
      return;
    }
    if (editingUser && password.length > 0 && password.length < 3) {
      setUserFormError('A nova senha deve ter pelo menos 3 caracteres.');
      return;
    }

    setSavingUser(true);
    try {
      const url = editingUser
        ? `/api/collections/${encodeURIComponent(String(collection.id))}/selection-users/${encodeURIComponent(editingUser.id)}`
        : `/api/collections/${encodeURIComponent(String(collection.id))}/selection-users`;
      const method = editingUser ? 'PUT' : 'POST';
      const payload: any = { name: name || login, login };
      if (password.length >= 3) payload.password = password;

      const resp = await fetch(url, {
        method,
        headers: authHeaders,
        body: JSON.stringify(payload),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        setUserFormError(data?.error || 'Não foi possível salvar o usuário.');
        return;
      }
      if (Array.isArray(data?.users)) setSelectionUsers(data.users);
      if (typeof data?.requireSelectionUser === 'boolean') setRequireSelectionUser(data.requireSelectionUser);
      if (data?.clientFavorites) setServerFavsState(data.clientFavorites);
      setShowUserForm(false);
      setEditingUser(null);
      setUserNameInput('');
      setUserLoginInput('');
      setUserPassInput('');
      showToast(editingUser ? 'Usuário atualizado!' : 'Usuário criado! Compartilhe o login e a senha com seu cliente.');
    } catch {
      setUserFormError('Erro de conexão ao salvar usuário.');
    } finally {
      setSavingUser(false);
    }
  };

  const handleDeleteUser = async (user: SelectionUserPublic) => {
    try {
      const resp = await fetch(
        `/api/collections/${encodeURIComponent(String(collection.id))}/selection-users/${encodeURIComponent(user.id)}`,
        {
          method: 'DELETE',
          headers: authHeaders,
        }
      );
      const data = await resp.json().catch(() => ({}));
      if (resp.ok) {
        if (Array.isArray(data?.users)) setSelectionUsers(data.users);
        if (typeof data?.requireSelectionUser === 'boolean') setRequireSelectionUser(data.requireSelectionUser);
        if (data?.clientFavorites) setServerFavsState(data.clientFavorites);
        showToast('Usuário removido (as fotos já escolhidas foram mantidas).');
      }
    } catch {
      showToast('Erro ao remover usuário.');
    }
  };

  const handleCopyUserAccess = (user: SelectionUserPublic) => {
    const galleryUrl = collection?.slug
      ? `${window.location.origin}/?gallery=${encodeURIComponent(String(collection.slug))}`
      : window.location.origin;
    const text =
      `Olá ${user.name}! Para escolher suas fotos favoritas em "${collection?.title || 'sua galeria'}", acesse:\n` +
      `${galleryUrl}\n` +
      `Login: ${user.login}\n` +
      `(Use a senha enviada pelo fotógrafo)`;
    try {
      navigator.clipboard.writeText(text);
      showToast('Dados de acesso copiados!');
    } catch {}
  };

  const handleAssignLegacyToUser = async (sourceKey: string, targetUserId: string) => {
    if (!targetUserId) return;
    try {
      const resp = await fetch(`/api/collections/${encodeURIComponent(String(collection.id))}/favorites/assign`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ sourceKey, targetUserId }),
      });
      const data = await resp.json().catch(() => ({}));
      if (resp.ok && data?.clientFavorites) {
        setServerFavsState(data.clientFavorites);
        setClientFilter(targetUserId);
        showToast('Seleção vinculada ao usuário!');
      } else {
        showToast(data?.error || 'Não foi possível vincular a seleção.');
      }
    } catch {
      showToast('Erro de conexão ao vincular.');
    }
  };

  const handleRemoveFavorite = async (photo: ResolvedFavoritePhoto) => {
    // Optimistically update UI
    setServerFavsState((prev) => {
      const next: Record<string, ClientFavoriteEntry> = {};
      for (const [k, entry] of Object.entries(prev) as [string, ClientFavoriteEntry][]) {
        const nextUrls = (entry.urls || []).filter((u) => u !== photo.url);
        const nextIndices = (entry.indices || []).filter((i) => i !== photo.mediaIndex);
        if (nextUrls.length > 0) {
          next[k] = { ...entry, urls: nextUrls, indices: nextIndices };
        }
      }
      return next;
    });

    try {
      const resp = await fetch(`/api/collections/${encodeURIComponent(String(collection.id))}/favorites/remove`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ url: photo.url, mediaIndex: photo.mediaIndex }),
      });
      const data = await resp.json().catch(() => ({}));
      if (resp.ok && data?.clientFavorites) {
        setServerFavsState(data.clientFavorites);
      }
    } catch {}

    try {
      const localList = readLocalFavoriteUrls(collection?.id);
      if (localList.includes(photo.url)) {
        localStorage.setItem(
          `favorites_${collection.id}`,
          JSON.stringify(localList.filter((u) => u !== photo.url))
        );
        setLocalRefreshTick((t) => t + 1);
      }
    } catch {}

    setSelectedUrls((prev) => {
      if (!prev.has(photo.url)) return prev;
      const next = new Set(prev);
      next.delete(photo.url);
      return next;
    });
    showToast('Foto removida da seleção.');
  };

  const handleCopyFileName = (photo: ResolvedFavoritePhoto) => {
    try {
      navigator.clipboard.writeText(photo.fileName);
      setCopiedFileUrl(photo.url);
      window.setTimeout(() => {
        setCopiedFileUrl((prev) => (prev === photo.url ? null : prev));
      }, 1800);
    } catch {}
  };

  const handleDownloadSingle = async (photo: ResolvedFavoritePhoto) => {
    try {
      const resp = await fetchMediaResponseFast({
        url: photo.url,
        fileName: photo.fileName,
        driveFileId: photo.driveFileId,
        isVideo: photo.isVideo,
      });
      const blob = await resp.blob();
      triggerDownload(blob, photo.fileName);
    } catch {
      const a = document.createElement('a');
      a.href = photo.url;
      a.download = photo.fileName;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
  };

  const lightroomFilterString = useMemo(() => {
    const tokens = activeExportList.map((p) => (lrIncludeExtension ? p.fileName : p.baseName));
    return tokens.join(lrSeparator === 'comma' ? ', ' : ' ');
  }, [activeExportList, lrIncludeExtension, lrSeparator]);

  const safeGallerySlug = useMemo(() => {
    const base = String(collection?.title || 'selecao-cliente')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    return base || 'selecao-cliente';
  }, [collection?.title]);

  const handleCopyForLightroom = () => {
    if (!lightroomFilterString) return;
    try {
      navigator.clipboard.writeText(lightroomFilterString);
      setLrCopied(true);
      showToast('Nomes copiados para o filtro do Lightroom!');
      window.setTimeout(() => setLrCopied(false), 2400);
    } catch {
      setExportError('Não foi possível copiar automaticamente. Selecione e copie o texto acima.');
    }
  };

  const handleExportTxt = () => {
    const lines = activeExportList.map((p) => p.fileName).join('\n');
    const blob = new Blob([lines], { type: 'text/plain;charset=utf-8' });
    triggerDownload(blob, `${safeGallerySlug}-selecao.txt`);
    showToast('Lista .TXT baixada!');
  };

  const handleExportCsv = () => {
    const escapeCsv = (val: string) => `"${String(val || '').replace(/"/g, '""')}"`;
    const header = ['Arquivo', 'Nome sem extensao', 'Clientes', 'URL'].join(',');
    const rows = activeExportList.map((p) =>
      [
        escapeCsv(p.fileName),
        escapeCsv(p.baseName),
        escapeCsv(p.clients.map((c) => c.label).join(' | ')),
        escapeCsv(p.url),
      ].join(',')
    );
    const csv = '\uFEFF' + [header, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    triggerDownload(blob, `${safeGallerySlug}-selecao.csv`);
    showToast('Planilha .CSV baixada!');
  };

  const handleExportComputerZip = async () => {
    if (activeExportList.length === 0 || exportBusy) return;
    setExportError(null);
    setExportBusy('photos_zip');
    setExportProgress(3);
    setExportStatusText('Preparando arquivos...');
    try {
      const zip = new JSZip();
      const usedNames = new Set<string>();
      const total = activeExportList.length;
      let done = 0;

      for (let i = 0; i < total; i++) {
        const photo = activeExportList[i];
        const safeName = makeUniqueName(photo.fileName, usedNames);
        setExportStatusText(`Baixando ${i + 1} de ${total}: ${safeName}`);
        try {
          const resp = await fetchMediaResponseFast({
            url: photo.url,
            fileName: safeName,
            driveFileId: photo.driveFileId,
            isVideo: photo.isVideo,
          });
          const buf = await resp.arrayBuffer();
          zip.file(safeName, buf, { compression: 'STORE', binary: true });
          if (includeXmpInZip) {
            zip.file(`${stripExtension(safeName)}.xmp`, buildLightroomXmp(safeName));
          }
        } catch (err) {
          console.warn(`[ClientSelection] Falha ao baixar ${safeName}:`, err);
        }
        done++;
        setExportProgress(Math.min(90, Math.round((done / total) * 86) + 4));
      }

      zip.file('lista_selecao.txt', activeExportList.map((p) => p.fileName).join('\n'));

      setExportStatusText('Compactando arquivo ZIP...');
      const blob = await zip.generateAsync(
        { type: 'blob', compression: 'STORE' },
        (meta) => setExportProgress(Math.min(99, Math.round(90 + meta.percent * 0.09)))
      );
      triggerDownload(blob, `${safeGallerySlug}-selecao-cliente.zip`);
      setExportProgress(100);
      setExportStatusText('Download concluído!');
      showToast(`${activeExportList.length} foto(s) exportadas em ZIP!`);
    } catch (err: any) {
      setExportError(err?.message || 'Erro ao gerar o arquivo ZIP.');
    } finally {
      window.setTimeout(() => {
        setExportBusy(null);
        setExportProgress(0);
        setExportStatusText('');
      }, 900);
    }
  };

  const handleExportLightroomXmpZip = async () => {
    if (activeExportList.length === 0 || exportBusy) return;
    setExportError(null);
    setExportBusy('lr_xmp_zip');
    setExportProgress(15);
    setExportStatusText('Gerando arquivos .XMP para o Lightroom...');
    try {
      const zip = new JSZip();
      const usedBase = new Set<string>();

      activeExportList.forEach((p) => {
        let stem = p.baseName;
        let n = 2;
        while (usedBase.has(stem.toLowerCase())) {
          stem = `${p.baseName}_${n++}`;
        }
        usedBase.add(stem.toLowerCase());
        zip.file(`${stem}.xmp`, buildLightroomXmp(p.fileName));
      });

      const filterText = activeExportList.map((p) => p.baseName).join(' ');
      zip.file('filtro_lightroom.txt', filterText);
      zip.file('lista_arquivos.txt', activeExportList.map((p) => p.fileName).join('\n'));
      zip.file(
        'LEIA-ME_LIGHTROOM.txt',
        `SELEÇÃO DO CLIENTE — ${collection?.title || 'Galeria'}\n` +
          `Total de fotos: ${activeExportList.length}\n\n` +
          `OPÇÃO 1 — FILTRO RÁPIDO (Lightroom Classic):\n` +
          `1. Abra a pasta da galeria no módulo Biblioteca (Library).\n` +
          `2. Pressione "\\" para abrir a Barra de Filtro.\n` +
          `3. Clique em Texto > Nome do arquivo > Contém Qualquer Um.\n` +
          `4. Cole todo o conteúdo do arquivo "filtro_lightroom.txt".\n` +
          `5. Pressione Ctrl+A (Cmd+A no Mac) e marque como 5 estrelas ou Bandeira.\n\n` +
          `OPÇÃO 2 — ARQUIVOS .XMP (5 Estrelas + Etiqueta Verde):\n` +
          `1. Extraia os arquivos .xmp na mesma pasta das suas fotos originais (RAW/JPG).\n` +
          `2. No Lightroom Classic, selecione todas as fotos da pasta.\n` +
          `3. Clique em Metadados > Ler Metadados dos Arquivos.\n` +
          `4. As fotos escolhidas pelo cliente ficarão marcadas com 5 estrelas e etiqueta verde.\n`
      );

      setExportProgress(75);
      const blob = await zip.generateAsync({ type: 'blob' });
      triggerDownload(blob, `${safeGallerySlug}-lightroom-xmp.zip`);
      setExportProgress(100);
      showToast('Pacote Lightroom (.ZIP com .XMP) baixado!');
    } catch (err: any) {
      setExportError(err?.message || 'Erro ao gerar pacote Lightroom.');
    } finally {
      window.setTimeout(() => {
        setExportBusy(null);
        setExportProgress(0);
        setExportStatusText('');
      }, 800);
    }
  };

  const handleSendToLightroomBridge = async () => {
    if (activeExportList.length === 0) return;
    setExportError(null);
    setLrBridgeStatus('sending');
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 3000);
    try {
      const resp = await fetch('http://localhost:54321/api/lr-bridge/select', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'select_favorites',
          collectionTitle: collection?.title || 'Galeria Frame+',
          fileNames: activeExportList.map((p) => p.fileName),
          baseNames: activeExportList.map((p) => p.baseName),
          rating: 5,
          label: 'Green',
        }),
        signal: controller.signal,
      });
      if (resp.ok) {
        setLrBridgeStatus('sent');
        showToast('Seleção enviada para o Lightroom!');
      } else {
        setLrBridgeStatus('unavailable');
      }
    } catch {
      setLrBridgeStatus('unavailable');
    } finally {
      window.clearTimeout(timer);
    }
  };

  const openExportModal = (dest?: 'computer' | 'lightroom') => {
    if (dest) setExportDestination(dest);
    setExportError(null);
    setLrBridgeStatus('idle');
    setShowExportModal(true);
  };

  return (
    <div className="flex-1 bg-[#fcfcfc] dark:bg-[#121212] flex flex-col p-3 sm:p-6 lg:p-8 min-w-0 min-h-0 overflow-y-auto relative">
      {/* Header & Controls */}
      <div className="flex flex-col gap-4 mb-5 pb-4 border-b border-gray-200 dark:border-zinc-800 shrink-0">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <Heart className="w-5 h-5 text-[#D05634] fill-[#D05634]/15 shrink-0" />
              <span>Seleção do Cliente</span>
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-gray-900 dark:bg-zinc-100 text-white dark:text-zinc-900 tabular-nums">
                {allPhotos.length}
              </span>
            </h2>
            <p className="text-xs text-gray-500 dark:text-zinc-400 mt-1">
              Todas as fotos favoritadas pelo cliente vinculadas ao usuário criado por você.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => fetchFreshSelectionData(false)}
              disabled={isRefreshing}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-gray-50 dark:hover:bg-zinc-800 text-gray-700 dark:text-zinc-200 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
              title="Atualizar seleção do cliente"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span>Atualizar</span>
            </button>

            <button
              type="button"
              disabled={activeExportList.length === 0}
              onClick={() => openExportModal('computer')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#D05634] hover:bg-[#b84a2b] disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold transition-colors cursor-pointer shadow-xs"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>
                Exportar{selectedUrls.size > 0 ? ` (${selectedUrls.size})` : allPhotos.length > 0 ? ` (${allPhotos.length})` : ''}
              </span>
            </button>
          </div>
        </div>

        {/* Settings Row: Heart Toggle + Mandatory Selection User Toggle */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
          <div className="flex items-center justify-between gap-4 px-4 py-3 rounded-xl bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800">
            <div className="min-w-0 flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-[#FFF0EB] dark:bg-[#D05634]/20 flex items-center justify-center shrink-0 mt-0.5">
                <Heart className={`w-4 h-4 text-[#D05634] ${favoritesEnabled ? 'fill-[#D05634]' : ''}`} />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-gray-900 dark:text-white">
                  Coração de seleção nas fotos
                </div>
                <p className="text-xs text-gray-500 dark:text-zinc-400 leading-snug mt-0.5">
                  Exibe o coração nas fotos e o filtro Favoritos no topo da galeria.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleToggleHeartFeature}
              aria-pressed={favoritesEnabled}
              aria-label="Ativar ou desativar coração de seleção"
              className={`w-11 h-6 rounded-full transition-colors p-0.5 cursor-pointer flex items-center shrink-0 ${
                favoritesEnabled ? 'bg-[#D05634] justify-end' : 'bg-gray-200 dark:bg-zinc-700 justify-start'
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-white shadow-xs block" />
            </button>
          </div>

          <div className="flex items-center justify-between gap-4 px-4 py-3 rounded-xl bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800">
            <div className="min-w-0 flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-gray-100 dark:bg-zinc-800 flex items-center justify-center shrink-0 mt-0.5">
                <ShieldCheck className="w-4 h-4 text-[#D05634]" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-gray-900 dark:text-white">
                  Exigir usuário para salvar seleção
                </div>
                <p className="text-xs text-gray-500 dark:text-zinc-400 leading-snug mt-0.5">
                  Cliente entra com login e senha criados por você antes de favoritar.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleToggleRequireUser}
              aria-pressed={requireSelectionUser}
              aria-label="Exigir usuário para salvar seleção"
              className={`w-11 h-6 rounded-full transition-colors p-0.5 cursor-pointer flex items-center shrink-0 ${
                requireSelectionUser ? 'bg-[#D05634] justify-end' : 'bg-gray-200 dark:bg-zinc-700 justify-start'
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-white shadow-xs block" />
            </button>
          </div>
        </div>

        {/* Selection Users Panel */}
        <div className="rounded-xl bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-[#D05634]" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-800 dark:text-zinc-100">
                Usuários de Seleção ({selectionUsers.length})
              </h3>
            </div>
            <button
              type="button"
              onClick={openCreateUserForm}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FFF0EB] hover:bg-[#ffe1d7] dark:bg-[#D05634]/20 text-[#D05634] text-xs font-bold transition-colors cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Criar usuário</span>
            </button>
          </div>

          {selectionUsers.length === 0 && !showUserForm && (
            <p className="text-xs text-gray-500 dark:text-zinc-400">
              Crie um usuário (nome, login e senha) para enviar ao cliente. Assim, toda foto favoritada fica salva com segurança nessa conta em qualquer celular ou computador.
            </p>
          )}

          {selectionUsers.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
              {selectionUsers.map((user) => {
                const count = clientGroups.find((g) => g.key === user.id)?.count || 0;
                const active = clientFilter === user.id;
                return (
                  <div
                    key={user.id}
                    className={`flex items-center justify-between gap-2 p-3 rounded-lg border transition-colors ${
                      active
                        ? 'border-[#D05634] bg-[#FFF0EB]/50 dark:bg-[#D05634]/15'
                        : 'border-gray-200 dark:border-zinc-700 bg-gray-50/60 dark:bg-zinc-800/40'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setClientFilter(active ? 'all' : user.id)}
                      className="min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <div className="text-xs font-bold text-gray-900 dark:text-white truncate">
                        {user.name}
                      </div>
                      <div className="text-[11px] text-gray-500 dark:text-zinc-400 truncate">
                        {user.login} · <span className="font-semibold text-[#D05634]">{count} {count === 1 ? 'foto' : 'fotos'}</span>
                      </div>
                    </button>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleCopyUserAccess(user)}
                        title="Copiar link e login"
                        className="p-1.5 rounded-md text-gray-500 hover:text-gray-900 hover:bg-white dark:hover:bg-zinc-700 cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditUserForm(user)}
                        title="Editar usuário / senha"
                        className="p-1.5 rounded-md text-gray-500 hover:text-gray-900 hover:bg-white dark:hover:bg-zinc-700 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteUser(user)}
                        title="Remover usuário"
                        className="p-1.5 rounded-md text-gray-500 hover:text-red-600 hover:bg-white dark:hover:bg-zinc-700 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Create / Edit User Inline Form */}
          {showUserForm && (
            <form onSubmit={handleSaveUser} className="pt-3 border-t border-gray-100 dark:border-zinc-800 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input
                  type="text"
                  value={userNameInput}
                  onChange={(e) => setUserNameInput(e.target.value)}
                  placeholder="Nome (ex: Rafaela)"
                  className="px-3 py-2 rounded-lg border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs text-gray-900 dark:text-white focus:outline-none focus:border-[#D05634]"
                />
                <input
                  type="text"
                  value={userLoginInput}
                  onChange={(e) => setUserLoginInput(e.target.value)}
                  placeholder="Login ou e-mail"
                  autoComplete="off"
                  className="px-3 py-2 rounded-lg border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs text-gray-900 dark:text-white focus:outline-none focus:border-[#D05634]"
                />
                <div className="relative">
                  <input
                    type={showUserPass ? 'text' : 'password'}
                    value={userPassInput}
                    onChange={(e) => setUserPassInput(e.target.value)}
                    placeholder={editingUser ? 'Nova senha (opcional)' : 'Senha (mín. 3 caract.)'}
                    autoComplete="new-password"
                    className="w-full pl-3 pr-9 py-2 rounded-lg border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs text-gray-900 dark:text-white focus:outline-none focus:border-[#D05634]"
                  />
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => setShowUserPass((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                  >
                    {showUserPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {userFormError && (
                <div className="text-[11px] text-red-600 dark:text-red-400 flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{userFormError}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowUserForm(false);
                    setEditingUser(null);
                    setUserFormError(null);
                  }}
                  className="px-3 py-1.5 rounded-lg border border-gray-200 dark:border-zinc-700 text-xs font-semibold text-gray-600 dark:text-zinc-300 hover:bg-gray-50 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingUser}
                  className="px-4 py-1.5 rounded-lg bg-[#D05634] hover:bg-[#b84a2b] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  {savingUser && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{editingUser ? 'Salvar alterações' : 'Salvar usuário'}</span>
                </button>
              </div>
            </form>
          )}

          {/* Legacy anonymous selections link helper */}
          {legacyGroups.length > 0 && selectionUsers.length > 0 && (
            <div className="pt-2.5 border-t border-gray-100 dark:border-zinc-800 flex flex-wrap items-center gap-2 text-[11px] text-amber-800 dark:text-amber-300">
              <Link2 className="w-3.5 h-3.5 shrink-0" />
              <span>Há seleção salva anteriormente sem usuário vinculado:</span>
              {legacyGroups.map((lg) => (
                <div key={lg.key} className="inline-flex items-center gap-1.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/50 rounded-md px-2 py-1">
                  <span className="font-semibold">{lg.label} ({lg.count})</span>
                  <select
                    defaultValue=""
                    onChange={(e) => {
                      if (e.target.value) handleAssignLegacyToUser(lg.key, e.target.value);
                    }}
                    className="bg-white dark:bg-zinc-900 border border-amber-300 dark:border-amber-700 rounded px-1.5 py-0.5 text-[11px] text-gray-800 dark:text-zinc-100 cursor-pointer"
                  >
                    <option value="">Vincular a...</option>
                    {selectionUsers.map((u) => (
                      <option key={u.id} value={u.id}>{u.name}</option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Selection Toolbar */}
        {allPhotos.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={toggleSelectAllFiltered}
                className="flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-zinc-300 hover:text-[#D05634] cursor-pointer pr-2"
              >
                <span
                  className={`w-4 h-4 rounded-full border flex items-center justify-center transition-colors ${
                    allFilteredSelected
                      ? 'border-[#D05634] bg-white'
                      : 'border-gray-300 dark:border-zinc-600'
                  }`}
                >
                  {allFilteredSelected && <span className="w-2 h-2 rounded-full bg-[#D05634]" />}
                </span>
                <span>
                  {selectedUrls.size > 0
                    ? `${selectedUrls.size} selecionadas`
                    : 'Selecionar tudo'}
                </span>
              </button>

              {clientGroups.length > 1 && (
                <div className="flex flex-wrap items-center gap-1.5 pl-2 border-l border-gray-200 dark:border-zinc-700">
                  <Users className="w-3.5 h-3.5 text-gray-400 mr-0.5" />
                  <button
                    type="button"
                    onClick={() => setClientFilter('all')}
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                      clientFilter === 'all'
                        ? 'bg-gray-900 dark:bg-white text-white dark:text-zinc-900'
                        : 'bg-white dark:bg-zinc-800 text-gray-600 dark:text-zinc-300 border border-gray-200 dark:border-zinc-700 hover:border-gray-300'
                    }`}
                  >
                    Todas ({allPhotos.length})
                  </button>
                  {clientGroups.map((g) => (
                    <button
                      key={g.key}
                      type="button"
                      onClick={() => setClientFilter(g.key)}
                      className={`px-2.5 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                        clientFilter === g.key
                          ? 'bg-[#D05634] text-white'
                          : 'bg-white dark:bg-zinc-800 text-gray-600 dark:text-zinc-300 border border-gray-200 dark:border-zinc-700 hover:border-gray-300'
                      }`}
                    >
                      {g.label} ({g.count})
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="relative w-full sm:w-60">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar pelo nome da foto..."
                className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs text-gray-900 dark:text-white focus:outline-none focus:border-[#D05634]"
              />
            </div>
          </div>
        )}
      </div>

      {/* Content Grid or Empty State */}
      {allPhotos.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center py-16 px-4">
          <div className="w-16 h-16 rounded-2xl bg-[#FFF0EB] dark:bg-[#D05634]/15 flex items-center justify-center mb-4">
            <Heart className="w-7 h-7 text-[#D05634]" />
          </div>
          <h3 className="text-base font-bold text-gray-900 dark:text-white mb-1">
            Nenhuma foto curtida ainda
          </h3>
          <p className="text-xs text-gray-500 dark:text-zinc-400 max-w-sm leading-relaxed">
            {favoritesEnabled
              ? selectionUsers.length === 0
                ? 'Crie um usuário de seleção acima e envie para o cliente. Se o cliente já marcou fotos antes neste link, peça para ele reabrir a galeria no mesmo aparelho para enviar as curtidas automaticamente.'
                : 'Assim que o cliente entrar com o usuário criado por você e clicar no coração nas fotos, elas aparecerão automaticamente aqui (inclusive curtidas já salvas no aparelho dele).'
              : 'O coração de seleção está desativado. Ative o botão acima para que seus clientes possam escolher as fotos favoritas.'}
          </p>
        </div>
      ) : filteredPhotos.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center py-16 px-4">
          <p className="text-sm font-medium text-gray-500 dark:text-zinc-400">
            Nenhuma foto encontrada com esse filtro.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 gap-3.5 pb-12">
          {filteredPhotos.map((photo) => {
            const isSelected = selectedUrls.has(photo.url);
            return (
              <div
                key={photo.url}
                className={`group flex flex-col bg-white dark:bg-zinc-900 border rounded-lg overflow-hidden transition-all ${
                  isSelected
                    ? 'border-[#D05634] ring-2 ring-[#D05634]/20 shadow-sm'
                    : 'border-gray-200 dark:border-zinc-800 hover:border-gray-300 dark:hover:border-zinc-700 hover:shadow-sm'
                }`}
              >
                <div
                  className="relative aspect-[4/5] bg-gray-100 dark:bg-zinc-800 overflow-hidden cursor-pointer"
                  onClick={() => toggleSelectUrl(photo.url)}
                >
                  <EditorMediaThumb
                    originalUrl={photo.url}
                    driveFileId={photo.driveFileId}
                    className="w-full h-full object-cover pointer-events-none transition-transform duration-300 group-hover:scale-[1.02]"
                  />

                  {/* Select checkbox */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleSelectUrl(photo.url);
                    }}
                    aria-label={isSelected ? 'Desmarcar foto' : 'Selecionar foto'}
                    className={`absolute top-2 left-2 w-6 h-6 rounded-full flex items-center justify-center border transition-all cursor-pointer shadow-xs ${
                      isSelected
                        ? 'bg-[#D05634] border-[#D05634] text-white'
                        : 'bg-white/90 border-gray-300 text-transparent hover:border-[#D05634]'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>

                  {/* Heart indicator */}
                  <div
                    className="absolute top-2 right-2 w-6 h-6 rounded-full bg-white/90 backdrop-blur-xs flex items-center justify-center shadow-xs pointer-events-none"
                    title="Curtida pelo cliente"
                  >
                    <Heart className="w-3.5 h-3.5 text-[#D05634] fill-[#D05634]" />
                  </div>

                  {/* Quick hover actions */}
                  <div className="absolute inset-x-0 bottom-0 p-2 bg-gradient-to-t from-black/65 via-black/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5">
                    {photo.mediaIndex >= 0 && (
                      <button
                        type="button"
                        onClick={() => onOpenLightbox(photo.mediaIndex)}
                        title="Ampliar foto"
                        className="p-1.5 rounded-md bg-white/90 hover:bg-white text-gray-800 transition-colors cursor-pointer"
                      >
                        <Maximize2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleCopyFileName(photo)}
                      title="Copiar nome do arquivo"
                      className="p-1.5 rounded-md bg-white/90 hover:bg-white text-gray-800 transition-colors cursor-pointer"
                    >
                      {copiedFileUrl === photo.url ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadSingle(photo)}
                      title="Baixar foto"
                      className="p-1.5 rounded-md bg-white/90 hover:bg-white text-gray-800 transition-colors cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveFavorite(photo)}
                      title="Remover da seleção"
                      className="p-1.5 rounded-md bg-white/90 hover:bg-red-600 hover:text-white text-gray-800 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="px-2.5 py-2 min-w-0">
                  <div
                    className="text-[11px] font-semibold text-gray-800 dark:text-zinc-200 truncate"
                    title={photo.fileName}
                  >
                    {photo.fileName}
                  </div>
                  {photo.clients.length > 0 && (
                    <div
                      className="text-[10px] text-gray-400 dark:text-zinc-500 truncate mt-0.5"
                      title={photo.clients.map((c) => c.label).join(', ')}
                    >
                      {photo.clients.map((c) => c.label).join(', ')}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Export Modal: Computer or Lightroom */}
      {showExportModal && (
        <div
          className="fixed inset-0 z-[200] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => !exportBusy && setShowExportModal(false)}
        >
          <div
            className="bg-white dark:bg-zinc-900 rounded-2xl w-full max-w-xl shadow-2xl border border-gray-200 dark:border-zinc-800 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-gray-100 dark:border-zinc-800 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-gray-900 dark:text-white">
                  Exportar Seleção do Cliente
                </h3>
                <p className="text-xs text-gray-500 dark:text-zinc-400 mt-0.5">
                  {activeExportList.length} foto(s) pronta(s) para exportação.
                </p>
              </div>
              <button
                type="button"
                disabled={Boolean(exportBusy)}
                onClick={() => setShowExportModal(false)}
                className="p-2 rounded-full text-gray-400 hover:text-gray-700 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-zinc-800 cursor-pointer disabled:opacity-40"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* Destination Choice */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setExportDestination('computer');
                    setExportError(null);
                  }}
                  className={`p-4 rounded-xl border text-left transition-all cursor-pointer flex flex-col gap-2 ${
                    exportDestination === 'computer'
                      ? 'border-[#D05634] bg-[#FFF0EB]/60 dark:bg-[#D05634]/15 ring-1 ring-[#D05634]'
                      : 'border-gray-200 dark:border-zinc-700 hover:border-gray-300 dark:hover:border-zinc-600'
                  }`}
                >
                  <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${
                    exportDestination === 'computer'
                      ? 'bg-[#D05634] text-white'
                      : 'bg-gray-100 dark:bg-zinc-800 text-gray-600 dark:text-zinc-300'
                  }`}>
                    <Monitor className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-gray-900 dark:text-white">
                      Computador
                    </div>
                    <div className="text-[11px] text-gray-500 dark:text-zinc-400 leading-snug">
                      Baixar fotos em .ZIP, lista .TXT ou planilha .CSV
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setExportDestination('lightroom');
                    setExportError(null);
                  }}
                  className={`p-4 rounded-xl border text-left transition-all cursor-pointer flex flex-col gap-2 ${
                    exportDestination === 'lightroom'
                      ? 'border-[#D05634] bg-[#FFF0EB]/60 dark:bg-[#D05634]/15 ring-1 ring-[#D05634]'
                      : 'border-gray-200 dark:border-zinc-700 hover:border-gray-300 dark:hover:border-zinc-600'
                  }`}
                >
                  <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${
                    exportDestination === 'lightroom'
                      ? 'bg-[#D05634] text-white'
                      : 'bg-[#001E36] text-[#31A8FF]'
                  }`}>
                    <Layers className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-gray-900 dark:text-white">
                      Adobe Lightroom
                    </div>
                    <div className="text-[11px] text-gray-500 dark:text-zinc-400 leading-snug">
                      Filtro rápido, arquivos .XMP ou plugin Frame+
                    </div>
                  </div>
                </button>
              </div>

              {/* Computer Options */}
              {exportDestination === 'computer' ? (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-gray-50 dark:bg-zinc-800/60 border border-gray-200 dark:border-zinc-700 space-y-3">
                    <label className="flex items-center justify-between gap-3 cursor-pointer">
                      <span className="text-xs font-medium text-gray-700 dark:text-zinc-200">
                        Incluir arquivos <b>.XMP</b> (5 estrelas + etiqueta verde)
                      </span>
                      <input
                        type="checkbox"
                        checked={includeXmpInZip}
                        onChange={(e) => setIncludeXmpInZip(e.target.checked)}
                        className="accent-[#D05634] w-4 h-4 cursor-pointer"
                      />
                    </label>

                    <button
                      type="button"
                      disabled={Boolean(exportBusy)}
                      onClick={handleExportComputerZip}
                      className="w-full py-2.5 px-4 rounded-lg bg-[#D05634] hover:bg-[#b84a2b] disabled:opacity-60 text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      {exportBusy === 'photos_zip' ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <FolderDown className="w-4 h-4" />
                      )}
                      <span>
                        {exportBusy === 'photos_zip'
                          ? `${exportStatusText} (${exportProgress}%)`
                          : `Baixar ${activeExportList.length} foto(s) em .ZIP`}
                      </span>
                    </button>

                    {exportBusy === 'photos_zip' && (
                      <div className="w-full h-1.5 rounded-full bg-gray-200 dark:bg-zinc-700 overflow-hidden">
                        <div
                          className="h-full bg-[#D05634] transition-all duration-200"
                          style={{ width: `${exportProgress}%` }}
                        />
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      disabled={Boolean(exportBusy)}
                      onClick={handleExportTxt}
                      className="py-2.5 px-3 rounded-lg border border-gray-200 dark:border-zinc-700 hover:bg-gray-50 dark:hover:bg-zinc-800 text-xs font-semibold text-gray-800 dark:text-zinc-200 flex items-center justify-center gap-2 cursor-pointer transition-colors"
                    >
                      <FileText className="w-4 h-4 text-gray-500" />
                      <span>Baixar lista (.TXT)</span>
                    </button>
                    <button
                      type="button"
                      disabled={Boolean(exportBusy)}
                      onClick={handleExportCsv}
                      className="py-2.5 px-3 rounded-lg border border-gray-200 dark:border-zinc-700 hover:bg-gray-50 dark:hover:bg-zinc-800 text-xs font-semibold text-gray-800 dark:text-zinc-200 flex items-center justify-center gap-2 cursor-pointer transition-colors"
                    >
                      <FileSpreadsheet className="w-4 h-4 text-gray-500" />
                      <span>Baixar planilha (.CSV)</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Lightroom Filter Copy */}
                  <div className="p-4 rounded-xl bg-gray-50 dark:bg-zinc-800/60 border border-gray-200 dark:border-zinc-700 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
                        <SlidersHorizontal className="w-3.5 h-3.5 text-[#D05634]" />
                        Filtro rápido do Lightroom Classic
                      </span>
                      <div className="flex items-center gap-3 text-[11px] text-gray-600 dark:text-zinc-300">
                        <label className="flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={lrIncludeExtension}
                            onChange={(e) => setLrIncludeExtension(e.target.checked)}
                            className="accent-[#D05634]"
                          />
                          <span>Extensão</span>
                        </label>
                        <select
                          value={lrSeparator}
                          onChange={(e) => setLrSeparator(e.target.value as 'space' | 'comma')}
                          className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 rounded px-1.5 py-0.5 text-[11px]"
                        >
                          <option value="space">Espaço</option>
                          <option value="comma">Vírgula</option>
                        </select>
                      </div>
                    </div>

                    <textarea
                      readOnly
                      value={lightroomFilterString}
                      rows={3}
                      className="w-full p-2.5 rounded-lg bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 text-xs font-mono text-gray-800 dark:text-zinc-200 resize-none focus:outline-none"
                    />

                    <p className="text-[11px] text-gray-500 dark:text-zinc-400 leading-snug">
                      No Lightroom Classic: <b>Biblioteca → Filtro de Texto → Nome do arquivo → Contém Qualquer Um</b> e cole acima.
                    </p>

                    <button
                      type="button"
                      onClick={handleCopyForLightroom}
                      className="w-full py-2.5 px-4 rounded-lg bg-[#D05634] hover:bg-[#b84a2b] text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      {lrCopied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                      <span>{lrCopied ? 'Copiado para o Lightroom!' : 'Copiar nomes para o Lightroom'}</span>
                    </button>
                  </div>

                  {/* XMP Pack & Direct Plugin Bridge */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      disabled={Boolean(exportBusy)}
                      onClick={handleExportLightroomXmpZip}
                      className="py-2.5 px-3 rounded-lg border border-gray-200 dark:border-zinc-700 hover:bg-gray-50 dark:hover:bg-zinc-800 text-xs font-semibold text-gray-800 dark:text-zinc-200 flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-60"
                    >
                      {exportBusy === 'lr_xmp_zip' ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <FolderDown className="w-4 h-4 text-[#D05634]" />
                      )}
                      <span>Baixar .XMP (5★ Verde)</span>
                    </button>

                    <button
                      type="button"
                      disabled={lrBridgeStatus === 'sending'}
                      onClick={handleSendToLightroomBridge}
                      className="py-2.5 px-3 rounded-lg bg-[#001E36] hover:bg-[#00294a] text-[#31A8FF] text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-60"
                    >
                      {lrBridgeStatus === 'sending' ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : lrBridgeStatus === 'sent' ? (
                        <Check className="w-4 h-4" />
                      ) : (
                        <Layers className="w-4 h-4" />
                      )}
                      <span>
                        {lrBridgeStatus === 'sending'
                          ? 'Conectando...'
                          : lrBridgeStatus === 'sent'
                            ? 'Enviado ao Lightroom!'
                            : 'Enviar via Plugin Frame+'}
                      </span>
                    </button>
                  </div>

                  {lrBridgeStatus === 'unavailable' && (
                    <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 text-[11px] text-amber-800 dark:text-amber-200 flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>
                          Ponte local do Lightroom não detectada. Use o botão <b>Copiar nomes</b> ou baixe os arquivos <b>.XMP</b> e clique em <b>Metadados → Ler Metadados dos Arquivos</b>.
                        </span>
                      </div>
                      <a
                        href="/api/lightroom/download"
                        className="shrink-0 font-bold text-[#D05634] hover:underline flex items-center gap-1"
                      >
                        Plugin <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  )}
                </div>
              )}

              {exportError && (
                <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{exportError}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Lightweight Toast */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[260] px-4 py-2.5 rounded-full bg-gray-900 text-white text-xs font-semibold shadow-xl flex items-center gap-2 pointer-events-none">
          <Check className="w-3.5 h-3.5 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
};
