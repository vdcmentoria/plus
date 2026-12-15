import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Folder,
  FolderOpen,
  FolderPlus,
  Check,
  Loader2,
  Image as ImageIcon,
  Film,
  LogOut,
  AlertTriangle,
  X,
  HardDrive,
  ExternalLink,
  Plus,
  Trash2,
  Link2,
  RefreshCw,
  HelpCircle,
  LockOpen,
  ChevronRight,
  Zap,
  Pause,
  CheckCircle2,
} from 'lucide-react';
import {
  DriveAccountInfo,
  DriveFolderItem,
  DriveMediaItem,
  DriveLowResJobStatus,
  DrivePublicFolderError,
  connectGoogleDrive,
  disconnectGoogleDrive,
  subscribeDriveAuth,
  openDriveMediaPicker,
  openDriveFolderPicker,
  ensureDrivePublicRead,
  readPublicDriveFolder,
  listDriveFolderMedia,
  extractDriveFolderIdFromInput,
  extractDriveFileIdFromUrl,
  buildDriveFolderUrl,
  formatDriveBytes,
  sortDriveMediaItems,
  getDriveAccessToken,
} from '../lib/googleDrive';

export function GoogleDriveLogo({
  className = 'w-5 h-5',
  monochrome = false,
}: {
  className?: string;
  monochrome?: boolean;
}) {
  return (
    <svg viewBox="0 0 87.3 78" className={className} aria-hidden="true">
      <path
        d="M6.6 66.85l3.85 6.65c.8 1.4 1.95 2.5 3.3 3.3l13.75-23.8H0c0 1.55.4 3.1 1.2 4.5l5.4 9.35z"
        fill={monochrome ? 'currentColor' : '#0066da'}
        fillOpacity={monochrome ? 0.85 : 1}
      />
      <path
        d="M43.65 25L29.9 1.2c-1.35.8-2.5 1.9-3.3 3.3L1.2 48.5A9.06 9.06 0 000 53h27.5L43.65 25z"
        fill={monochrome ? 'currentColor' : '#00ac47'}
        fillOpacity={monochrome ? 1 : 1}
      />
      <path
        d="M73.55 76.8c1.35-.8 2.5-1.9 3.3-3.3l1.6-2.75 7.65-13.25c.8-1.4 1.2-2.95 1.2-4.5H59.8l5.85 11.5 7.9 12.3z"
        fill={monochrome ? 'currentColor' : '#ea4335'}
        fillOpacity={monochrome ? 0.72 : 1}
      />
      <path
        d="M43.65 25L57.4 1.2C56.05.4 54.5 0 52.9 0H34.4c-1.6 0-3.15.45-4.5 1.2L43.65 25z"
        fill={monochrome ? 'currentColor' : '#00832d'}
        fillOpacity={monochrome ? 0.92 : 1}
      />
      <path
        d="M59.8 53H27.5L13.75 76.8c1.35.8 2.9 1.2 4.5 1.2h50.8c1.6 0 3.15-.45 4.5-1.2L59.8 53z"
        fill={monochrome ? 'currentColor' : '#2684fc'}
        fillOpacity={monochrome ? 0.82 : 1}
      />
      <path
        d="M73.4 26.5l-12.7-22c-.8-1.4-1.95-2.5-3.3-3.3L43.65 25 59.8 53h27.45c0-1.55-.4-3.1-1.2-4.5l-12.65-22z"
        fill={monochrome ? 'currentColor' : '#ffba00'}
        fillOpacity={monochrome ? 0.95 : 1}
      />
    </svg>
  );
}

export function GoogleSignInDriveButton({
  onConnected,
  onError,
  label = 'Conectar com o Google Drive',
  compact = false,
  forceAccountSelect = false,
  forceConsent = false,
  className = '',
}: {
  onConnected?: (account: DriveAccountInfo) => void;
  onError?: (message: string) => void;
  label?: string;
  compact?: boolean;
  forceAccountSelect?: boolean;
  forceConsent?: boolean;
  className?: string;
}) {
  const [loading, setLoading] = useState(false);

  const handleClick = async () => {
    setLoading(true);
    try {
      const res = await connectGoogleDrive({ forceAccountSelect, forceConsent });
      onConnected?.(res.account);
    } catch (err: any) {
      const msg = err?.message || 'Não foi possível conectar ao Google Drive.';
      onError?.(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={loading}
      className={`inline-flex items-center justify-center gap-2.5 bg-white hover:bg-gray-50 active:bg-gray-100 text-[#1f1f1f] border border-[#747775]/40 rounded-full font-medium shadow-xs transition-all disabled:opacity-60 cursor-pointer ${
        compact ? 'px-3.5 py-1.5 text-xs' : 'px-5 py-2.5 text-sm'
      } ${className}`}
    >
      {loading ? (
        <Loader2 className={compact ? 'w-3.5 h-3.5 animate-spin text-[#4285F4]' : 'w-4 h-4 animate-spin text-[#4285F4]'} />
      ) : (
        <svg viewBox="0 0 48 48" className={compact ? 'w-4 h-4 shrink-0' : 'w-5 h-5 shrink-0'} aria-hidden="true">
          <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
          <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
          <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
          <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
        </svg>
      )}
      <span>{loading ? 'Conectando...' : label}</span>
    </button>
  );
}

export interface DrivePermissionModalState {
  folderId?: string | null;
  folderName?: string | null;
  folderUrl?: string | null;
  reason?: 'not_public' | 'guide';
  onRetry?: () => void | Promise<void>;
}

export function DriveFolderPermissionModal({
  modal,
  onClose,
}: {
  modal: DrivePermissionModalState | null;
  onClose: () => void;
}) {
  const [retrying, setRetrying] = useState(false);

  if (!modal) return null;

  const targetUrl = modal.folderUrl || buildDriveFolderUrl(modal.folderId);
  const hasSpecificFolder = Boolean(modal.folderId);

  const handleRetry = async () => {
    if (!modal.onRetry) {
      onClose();
      return;
    }
    setRetrying(true);
    try {
      await modal.onRetry();
    } finally {
      setRetrying(false);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[2600] flex items-center justify-center p-4"
      onClick={() => {
        if (!retrying) onClose();
      }}
    >
      <div
        className="bg-white rounded-2xl w-full max-w-lg shadow-2xl border border-gray-100 overflow-hidden animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-[#FFF0EB] text-[#D05634] flex items-center justify-center shrink-0">
                <LockOpen className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-bold text-gray-900 leading-snug">
                  Libere a pasta como Leitor no Google Drive
                </h3>
                {modal.folderName && (
                  <p className="text-xs text-gray-500 mt-0.5 truncate max-w-[300px]">
                    Pasta: <strong className="text-gray-700">{modal.folderName}</strong>
                  </p>
                )}
              </div>
            </div>
            {!retrying && (
              <button
                type="button"
                onClick={onClose}
                className="text-gray-400 hover:text-gray-600 p-1 rounded-full hover:bg-gray-100 cursor-pointer"
                aria-label="Fechar"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {modal.reason === 'not_public' && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-amber-900 leading-relaxed">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                Esta pasta ainda está <strong>Restrita</strong> no Google Drive e o Frame+ não conseguiu listar as fotos. Libere como <strong>Qualquer pessoa com o link (Leitor)</strong> abaixo.
              </span>
            </div>
          )}

          <p className="text-sm text-gray-600 leading-relaxed">
            Coloque a pasta (ou a <strong>pasta pai</strong>) como{' '}
            <strong className="text-gray-900">Qualquer pessoa com o link → Leitor</strong> para que o{' '}
            <strong className="text-gray-900">Frame+</strong> possa ler automaticamente a pasta pai, todas as subpastas e importar suas fotos e vídeos.
          </p>

          <div className="rounded-xl bg-gray-50 border border-gray-200 p-4 space-y-2.5 text-xs text-gray-700">
            <div className="flex items-start gap-2.5">
              <span className="w-5 h-5 rounded-full bg-[#D05634] text-white font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                1
              </span>
              <span className="leading-relaxed">
                Clique em <strong>{hasSpecificFolder ? 'Abrir esta pasta no Google Drive' : 'Abrir meu Google Drive'}</strong> abaixo.
              </span>
            </div>
            <div className="flex items-start gap-2.5">
              <span className="w-5 h-5 rounded-full bg-[#D05634] text-white font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                2
              </span>
              <span className="leading-relaxed">
                Clique no nome da pasta (ou nos 3 pontinhos) → <strong>Compartilhar</strong> → em{' '}
                <strong>Acesso geral</strong>, mude de <em>Restrito</em> para{' '}
                <strong>Qualquer pessoa com o link</strong> e mantenha o papel como <strong>Leitor</strong>.
              </span>
            </div>
            <div className="flex items-start gap-2.5">
              <span className="w-5 h-5 rounded-full bg-[#D05634] text-white font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                3
              </span>
              <span className="leading-relaxed">
                {modal.onRetry
                  ? 'Volte aqui e clique em "Já liberei — Ler fotos da pasta" para importar na hora.'
                  : 'Clique em "Copiar link" no Google Drive e cole no campo de link aqui no Frame+.'}
              </span>
            </div>
          </div>

          <div className="rounded-xl bg-[#FFF8F5] border border-[#D05634]/20 px-3.5 py-2.5 text-xs text-gray-700 leading-relaxed">
            <strong className="text-[#D05634]">Dica da pasta pai:</strong> Se você liberar a{' '}
            <strong>pasta pai</strong> (ex: <em>"Ensaios 2026"</em>) como <em>Qualquer pessoa com o link → Leitor</em>, todas as subpastas criadas dentro dela já ficam liberadas automaticamente para o Frame+!
          </div>
        </div>

        <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex flex-col gap-2">
          <a
            href={targetUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full px-4 py-2.5 rounded-xl font-semibold text-sm text-white bg-[#D05634] hover:bg-[#b84a2b] transition-colors flex items-center justify-center gap-2 shadow-xs"
          >
            <GoogleDriveLogo className="w-4 h-4" />
            <span>{hasSpecificFolder ? 'Abrir esta pasta no Google Drive' : 'Abrir meu Google Drive'}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>

          {modal.onRetry && (
            <button
              type="button"
              disabled={retrying}
              onClick={handleRetry}
              className="w-full px-4 py-2.5 rounded-xl font-semibold text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 transition-colors flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              {retrying ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <RefreshCw className="w-4 h-4" />
              )}
              <span>{retrying ? 'Lendo fotos da pasta...' : 'Já liberei — Ler fotos da pasta agora'}</span>
            </button>
          )}

          <button
            type="button"
            disabled={retrying}
            onClick={onClose}
            className="w-full px-4 py-2 rounded-xl font-medium text-sm text-gray-500 hover:text-gray-800 hover:bg-gray-100 transition-colors cursor-pointer"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}

export interface DriveConfirmDialogState {
  title: string;
  description: string;
  details?: string[];
  confirmLabel: string;
  secondaryLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void | Promise<void>;
  onSecondary?: () => void | Promise<void>;
}

export function DriveActionConfirmModal({
  dialog,
  onClose,
}: {
  dialog: DriveConfirmDialogState | null;
  onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);

  if (!dialog) return null;

  const runAction = async (fn?: () => void | Promise<void>) => {
    if (!fn) {
      onClose();
      return;
    }
    setBusy(true);
    try {
      await fn();
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[2500] flex items-center justify-center p-4"
      onClick={() => {
        if (!busy) onClose();
      }}
    >
      <div
        className="bg-white rounded-2xl w-full max-w-md shadow-2xl border border-gray-100 overflow-hidden animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6">
          <div className="flex items-start justify-between gap-3 mb-3">
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  dialog.danger ? 'bg-red-50 text-red-600' : 'bg-[#FFF0EB] text-[#D05634]'
                }`}
              >
                {dialog.danger ? <AlertTriangle className="w-5 h-5" /> : <GoogleDriveLogo className="w-5 h-5" />}
              </div>
              <h3 className="text-lg font-bold text-gray-900 leading-snug">{dialog.title}</h3>
            </div>
            {!busy && (
              <button
                type="button"
                onClick={onClose}
                className="text-gray-400 hover:text-gray-600 p-1 rounded-full hover:bg-gray-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <p className="text-sm text-gray-600 leading-relaxed">{dialog.description}</p>

          {dialog.details && dialog.details.length > 0 && (
            <div className="mt-4 bg-gray-50 border border-gray-200 rounded-xl p-3 max-h-36 overflow-y-auto space-y-1">
              {dialog.details.slice(0, 8).map((line, i) => (
                <div key={i} className="text-xs text-gray-700 truncate font-medium">
                  • {line}
                </div>
              ))}
              {dialog.details.length > 8 && (
                <div className="text-xs text-gray-500 pt-1">
                  ... e mais {dialog.details.length - 8} item(ns)
                </div>
              )}
            </div>
          )}
        </div>

        <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex flex-col gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => runAction(dialog.onConfirm)}
            className={`w-full px-4 py-2.5 rounded-xl font-semibold text-sm text-white transition-all flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer ${
              dialog.danger
                ? 'bg-red-600 hover:bg-red-700'
                : 'bg-[#D05634] hover:bg-[#b84a2b]'
            }`}
          >
            {busy && <Loader2 className="w-4 h-4 animate-spin" />}
            {dialog.confirmLabel}
          </button>

          {dialog.secondaryLabel && dialog.onSecondary && (
            <button
              type="button"
              disabled={busy}
              onClick={() => runAction(dialog.onSecondary)}
              className="w-full px-4 py-2.5 rounded-xl font-semibold text-sm text-gray-800 bg-white border border-gray-300 hover:bg-gray-100 transition-all disabled:opacity-60 cursor-pointer"
            >
              {dialog.secondaryLabel}
            </button>
          )}

          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="w-full px-4 py-2 rounded-xl font-medium text-sm text-gray-500 hover:text-gray-800 hover:bg-gray-100 transition-colors cursor-pointer"
          >
            {dialog.cancelLabel || 'Cancelar'}
          </button>
        </div>
      </div>
    </div>
  );
}

export function GoogleDriveFolderBrowser({
  selectedItems,
  onChangeItems,
  selectedFolder,
  onSelectFolder,
  folderMode,
  onChangeFolderMode,
  galleryName,
  onSuggestedGalleryName,
  includeSubfolders = true,
  onChangeIncludeSubfolders,
}: {
  selectedItems: DriveMediaItem[];
  onChangeItems: (items: DriveMediaItem[]) => void;
  selectedFolder: DriveFolderItem | null;
  onSelectFolder: (folder: DriveFolderItem | null) => void;
  folderMode: 'auto' | 'existing';
  onChangeFolderMode: (mode: 'auto' | 'existing') => void;
  galleryName: string;
  onSuggestedGalleryName?: (name: string) => void;
  includeSubfolders?: boolean;
  onChangeIncludeSubfolders?: (val: boolean) => void;
}) {
  const [driveState, setDriveState] = useState<{
    connected: boolean;
    hasActiveToken: boolean;
    account: DriveAccountInfo | null;
  }>({ connected: false, hasActiveToken: false, account: null });

  const [folderLinkInput, setFolderLinkInput] = useState('');
  const [discoveredSubfolders, setDiscoveredSubfolders] = useState<DriveFolderItem[]>([]);
  const [scannedFolderCount, setScannedFolderCount] = useState(0);
  const [scanningFolder, setScanningFolder] = useState(false);
  const [pickingMedia, setPickingMedia] = useState(false);
  const [pickingFolder, setPickingFolder] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [permissionModal, setPermissionModal] = useState<DrivePermissionModalState | null>(null);

  const scanRequestIdRef = useRef(0);

  useEffect(() => {
    return subscribeDriveAuth(setDriveState);
  }, []);

  const loadFolderByLinkOrId = useCallback(
    async (
      folderUrlOrId: string,
      opts: {
        knownName?: string;
        withSubfolders?: boolean;
        tryAutoShareWithToken?: boolean;
      } = {}
    ) => {
      const raw = String(folderUrlOrId || '').trim();
      const folderId = extractDriveFolderIdFromInput(raw);
      if (!folderId) {
        setErrorMsg('Cole um link válido de pasta do Google Drive (ex: https://drive.google.com/drive/folders/...).');
        return;
      }

      const scanId = ++scanRequestIdRef.current;
      setScanningFolder(true);
      setErrorMsg(null);
      const withSubs = opts.withSubfolders ?? includeSubfolders;

      try {
        // If user just picked this folder via Google Picker (drive.file), silently try setting public reader first
        if (opts.tryAutoShareWithToken && getDriveAccessToken()) {
          await ensureDrivePublicRead(folderId).catch(() => false);
        }

        const result = await readPublicDriveFolder(raw, { includeSubfolders: withSubs });
        if (scanId !== scanRequestIdRef.current) return;

        // Also merge any files owned/opened by Frame+ via drive.file if an active token exists
        let finalItems = result.items;
        if (getDriveAccessToken()) {
          const ownItems = await listDriveFolderMedia(result.folder.id, {
            includeSubfolders: withSubs,
          }).catch(() => [] as DriveMediaItem[]);
          if (scanId !== scanRequestIdRef.current) return;
          if (ownItems.length > 0) {
            const merged = new Map<string, DriveMediaItem>();
            result.items.forEach((it) => merged.set(it.fileId, it));
            ownItems.forEach((it) => {
              if (!merged.has(it.fileId)) merged.set(it.fileId, it);
            });
            finalItems = sortDriveMediaItems(Array.from(merged.values()));
          }
        }

        const resolvedName =
          result.folder.name && result.folder.name !== 'Pasta do Google Drive'
            ? result.folder.name
            : opts.knownName || result.folder.name || 'Pasta do Google Drive';

        const resolvedFolder: DriveFolderItem = {
          id: result.folder.id,
          name: resolvedName,
          shared: true,
        };

        onSelectFolder(resolvedFolder);
        onChangeFolderMode('existing');
        onChangeItems(finalItems);
        setDiscoveredSubfolders(result.subfolders);
        setScannedFolderCount(result.scannedFolderCount);
        setPermissionModal(null);

        if (!galleryName.trim() && resolvedName && resolvedName !== 'Pasta do Google Drive') {
          onSuggestedGalleryName?.(resolvedName);
        }
      } catch (err: any) {
        if (scanId !== scanRequestIdRef.current) return;
        const isNotPublic =
          err instanceof DrivePublicFolderError
            ? err.code === 'FOLDER_NOT_PUBLIC'
            : String(err?.message || '').includes('FOLDER_NOT_PUBLIC');

        if (isNotPublic) {
          const fallbackFolder: DriveFolderItem = {
            id: folderId,
            name: opts.knownName || selectedFolder?.name || 'Pasta do Google Drive',
          };
          onSelectFolder(fallbackFolder);
          onChangeFolderMode('existing');
          onChangeItems([]);
          setDiscoveredSubfolders([]);
          setScannedFolderCount(0);
          setPermissionModal({
            folderId,
            folderName: opts.knownName || undefined,
            folderUrl: buildDriveFolderUrl(folderId),
            reason: 'not_public',
            onRetry: () =>
              loadFolderByLinkOrId(raw, {
                knownName: opts.knownName,
                withSubfolders: withSubs,
                tryAutoShareWithToken: false,
              }),
          });
        } else {
          setErrorMsg(err?.message || 'Não foi possível ler esta pasta do Google Drive.');
        }
      } finally {
        if (scanId === scanRequestIdRef.current) {
          setScanningFolder(false);
        }
      }
    },
    [galleryName, includeSubfolders, onChangeFolderMode, onChangeItems, onSelectFolder, onSuggestedGalleryName, selectedFolder?.name]
  );

  const handleOpenFolderPicker = async () => {
    setErrorMsg(null);
    setPickingFolder(true);
    try {
      const folder = await openDriveFolderPicker();
      if (folder) {
        setFolderLinkInput(buildDriveFolderUrl(folder.id));
        await loadFolderByLinkOrId(folder.id, {
          knownName: folder.name,
          withSubfolders: includeSubfolders,
          tryAutoShareWithToken: true,
        });
      }
    } catch (err: any) {
      const msg = String(err?.message || '');
      if (msg === 'DRIVE_AUTH_REQUIRED' || msg === 'DRIVE_AUTH_EXPIRED') {
        setErrorMsg('Sua sessão do Google Drive expirou. Clique em reconectar ou cole o link público da pasta acima.');
      } else if (!msg.includes('cancelada')) {
        setErrorMsg(msg || 'Não foi possível abrir o seletor de pastas do Google Drive.');
      }
    } finally {
      setPickingFolder(false);
    }
  };

  const handleOpenMediaPicker = async () => {
    setErrorMsg(null);
    setPickingMedia(true);
    try {
      const { items, detectedFolder } = await openDriveMediaPicker();
      if (items.length > 0) {
        const mergedMap = new Map<string, DriveMediaItem>();
        selectedItems.forEach((it) => mergedMap.set(it.fileId, it));
        items.forEach((it) => mergedMap.set(it.fileId, it));
        onChangeItems(sortDriveMediaItems(Array.from(mergedMap.values())));

        if (detectedFolder?.name && !galleryName.trim()) {
          onSuggestedGalleryName?.(detectedFolder.name);
        }
        if (detectedFolder && folderMode === 'existing' && !selectedFolder) {
          onSelectFolder(detectedFolder);
        }
      }
    } catch (err: any) {
      const msg = String(err?.message || '');
      if (msg === 'DRIVE_AUTH_REQUIRED' || msg === 'DRIVE_AUTH_EXPIRED') {
        setErrorMsg('Sua sessão do Google Drive expirou. Clique em reconectar e tente novamente.');
      } else if (!msg.includes('cancelada')) {
        setErrorMsg(msg || 'Não foi possível abrir o seletor do Google Drive.');
      }
    } finally {
      setPickingMedia(false);
    }
  };

  const handleToggleSubfolders = async (nextVal: boolean) => {
    onChangeIncludeSubfolders?.(nextVal);
    if (selectedFolder) {
      await loadFolderByLinkOrId(selectedFolder.id, {
        knownName: selectedFolder.name,
        withSubfolders: nextVal,
      });
    }
  };

  const handleReadLinkSubmit = async () => {
    await loadFolderByLinkOrId(folderLinkInput, { withSubfolders: includeSubfolders });
  };

  const handlePasteLink = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData('text');
    if (pasted && extractDriveFolderIdFromInput(pasted)) {
      window.setTimeout(() => {
        loadFolderByLinkOrId(pasted, { withSubfolders: includeSubfolders });
      }, 60);
    }
  };

  const photoCount = selectedItems.filter((i) => !i.isVideo).length;
  const videoCount = selectedItems.filter((i) => i.isVideo).length;
  const previewThumbs = selectedItems.slice(0, 6);

  return (
    <div className="space-y-2.5">
      {/* Account Strip (Connected or Optional Connect) */}
      {driveState.connected ? (
        <div className="flex items-center justify-between gap-2 px-1 py-1">
          <div className="flex items-center gap-2 min-w-0">
            {driveState.account?.photoURL ? (
              <img
                src={driveState.account.photoURL}
                alt={driveState.account.name}
                className="w-7 h-7 rounded-full object-cover shrink-0 border border-gray-200"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center shrink-0 border border-gray-200">
                <GoogleDriveLogo className="w-3.5 h-3.5" />
              </div>
            )}
            <div className="min-w-0">
              <div className="text-xs font-bold text-gray-900 truncate">
                {driveState.account?.email || 'Google Drive conectado'}
              </div>
              {driveState.account?.storageLimitBytes ? (
                <div className="text-[11px] text-gray-500">
                  Drive: {formatDriveBytes(driveState.account.storageUsageBytes)} de{' '}
                  {formatDriveBytes(driveState.account.storageLimitBytes)} usados
                </div>
              ) : (
                <div className="text-[11px] text-gray-500">Conectado ao Google Drive</div>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={async () => {
                setErrorMsg(null);
                try {
                  await connectGoogleDrive({ forceAccountSelect: true });
                } catch (err: any) {
                  if (!String(err?.message || '').includes('cancelada')) {
                    setErrorMsg(err?.message || 'Não foi possível trocar a conta do Google Drive.');
                  }
                }
              }}
              className="text-xs font-semibold text-gray-600 hover:text-gray-900 px-2 py-1 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer"
              title="Trocar conta do Google Drive"
            >
              Trocar
            </button>
            <button
              type="button"
              onClick={() => {
                disconnectGoogleDrive();
              }}
              className="text-xs font-semibold text-gray-500 hover:text-red-600 px-2 py-1 rounded-lg hover:bg-red-50 transition-colors flex items-center gap-1 cursor-pointer"
              title="Encerrar sessão do Google Drive"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sair
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gray-200 bg-gray-50/70 px-3 py-2">
          <div className="flex items-center gap-2 min-w-0">
            <GoogleDriveLogo className="w-4 h-4 shrink-0" />
            <span className="text-xs text-gray-600">
              Cole o link de uma pasta liberada ou conecte sua conta Google:
            </span>
          </div>
          <GoogleSignInDriveButton
            compact
            label="Conectar Drive"
            onConnected={() => setErrorMsg(null)}
            onError={(msg) => setErrorMsg(msg)}
          />
        </div>
      )}

      {errorMsg && (
        <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span className="leading-relaxed">{errorMsg}</span>
          <button
            type="button"
            onClick={() =>
              setPermissionModal({
                folderId: selectedFolder?.id || extractDriveFolderIdFromInput(folderLinkInput),
                folderName: selectedFolder?.name,
                reason: 'guide',
                onRetry: selectedFolder
                  ? () => loadFolderByLinkOrId(selectedFolder.id, { knownName: selectedFolder.name })
                  : folderLinkInput.trim()
                    ? () => loadFolderByLinkOrId(folderLinkInput)
                    : undefined,
              })
            }
            className="shrink-0 text-xs font-semibold text-[#D05634] hover:underline cursor-pointer"
          >
            Como liberar acesso?
          </button>
        </div>
      )}

      {/* Unified Drive Setup Card */}
      <div className="rounded-xl border border-gray-200 bg-white p-3.5 space-y-3">
        {/* Mode Switcher */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onChangeFolderMode('existing')}
            className={`text-left px-3 py-2 rounded-lg border transition-all cursor-pointer ${
              folderMode === 'existing'
                ? 'border-[#D05634] bg-[#FFF8F5]'
                : 'border-gray-200 hover:border-gray-300 bg-white'
            }`}
          >
            <div className="flex items-center justify-between gap-1.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-900 truncate">
                <Folder className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span className="truncate">Usar pasta existente</span>
              </div>
              {folderMode === 'existing' && (
                <span className="w-3.5 h-3.5 rounded-full bg-[#D05634] text-white flex items-center justify-center shrink-0">
                  <Check className="w-2.5 h-2.5" strokeWidth={3} />
                </span>
              )}
            </div>
            <div className="text-[11px] text-gray-500 truncate mt-0.5">
              {selectedFolder ? selectedFolder.name : 'Colar link ou escolher pasta'}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onChangeFolderMode('auto')}
            className={`text-left px-3 py-2 rounded-lg border transition-all cursor-pointer ${
              folderMode === 'auto'
                ? 'border-[#D05634] bg-[#FFF8F5]'
                : 'border-gray-200 hover:border-gray-300 bg-white'
            }`}
          >
            <div className="flex items-center justify-between gap-1.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-900 truncate">
                <FolderPlus className="w-3.5 h-3.5 text-[#D05634] shrink-0" />
                <span className="truncate">Criar pasta nova</span>
              </div>
              {folderMode === 'auto' && (
                <span className="w-3.5 h-3.5 rounded-full bg-[#D05634] text-white flex items-center justify-center shrink-0">
                  <Check className="w-2.5 h-2.5" strokeWidth={3} />
                </span>
              )}
            </div>
            <div className="text-[11px] text-gray-500 truncate mt-0.5">
              "{galleryName.trim() || 'Nome da Galeria'}"
            </div>
          </button>
        </div>

        {/* Existing Folder Flow (Paste Link + Picker + Guided Permission Popup) */}
        {folderMode === 'existing' && (
          <div className="space-y-2.5 pt-0.5">
            {/* Instruction Notice */}
            <div className="rounded-lg bg-amber-50/70 border border-amber-200/80 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-amber-950">
              <span className="leading-snug">
                Coloque a pasta (ou a <strong>pasta pai</strong>) como{' '}
                <strong>Qualquer pessoa com o link → Leitor</strong> para ler todas as fotos e subpastas.
              </span>
              <button
                type="button"
                onClick={() =>
                  setPermissionModal({
                    folderId: selectedFolder?.id || extractDriveFolderIdFromInput(folderLinkInput),
                    folderName: selectedFolder?.name,
                    reason: 'guide',
                    onRetry: selectedFolder
                      ? () => loadFolderByLinkOrId(selectedFolder.id, { knownName: selectedFolder.name })
                      : folderLinkInput.trim()
                        ? () => loadFolderByLinkOrId(folderLinkInput)
                        : undefined,
                  })
                }
                className="inline-flex items-center gap-1 font-bold text-[#D05634] hover:underline shrink-0 cursor-pointer"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                Abrir pasta e instrução
              </button>
            </div>

            {/* Direct Link Input */}
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Link2 className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={folderLinkInput}
                  onChange={(e) => setFolderLinkInput(e.target.value)}
                  onPaste={handlePasteLink}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleReadLinkSubmit();
                    }
                  }}
                  placeholder="Cole o link da pasta ou subpasta do Google Drive..."
                  className="w-full pl-8 pr-3 py-2 text-xs bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:bg-white focus:border-[#D05634]"
                />
              </div>
              <button
                type="button"
                disabled={scanningFolder || !folderLinkInput.trim()}
                onClick={handleReadLinkSubmit}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#D05634] hover:bg-[#b84a2b] text-white text-xs font-semibold transition-colors disabled:opacity-50 shrink-0 cursor-pointer"
              >
                {scanningFolder ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <FolderOpen className="w-3.5 h-3.5" />
                )}
                <span>{scanningFolder ? 'Lendo...' : 'Ler pasta'}</span>
              </button>
            </div>

            {/* Picker & Open Drive Row */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                disabled={pickingFolder || scanningFolder}
                onClick={handleOpenFolderPicker}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 bg-white hover:border-[#D05634] text-xs font-semibold text-gray-700 transition-colors disabled:opacity-60 cursor-pointer"
              >
                {pickingFolder ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#D05634]" />
                ) : (
                  <GoogleDriveLogo className="w-3.5 h-3.5" />
                )}
                <span>{pickingFolder ? 'Abrindo seletor...' : 'Escolher pasta no Drive'}</span>
              </button>

              {selectedFolder && (
                <button
                  type="button"
                  onClick={() =>
                    setPermissionModal({
                      folderId: selectedFolder.id,
                      folderName: selectedFolder.name,
                      reason: 'guide',
                      onRetry: () =>
                        loadFolderByLinkOrId(selectedFolder.id, { knownName: selectedFolder.name }),
                    })
                  }
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#D05634] hover:underline cursor-pointer"
                >
                  <LockOpen className="w-3 h-3" />
                  Liberar acesso desta pasta
                </button>
              )}
            </div>

            {/* Selected Folder Summary Strip */}
            {selectedFolder && (
              <div className="rounded-lg border border-[#D05634]/25 bg-[#FFF8F5] px-3 py-2 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <HardDrive className="w-3.5 h-3.5 text-[#D05634] shrink-0" />
                    <span className="text-xs font-bold text-gray-900 truncate">
                      {selectedFolder.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-gray-700 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={includeSubfolders}
                        onChange={(e) => handleToggleSubfolders(e.target.checked)}
                        className="rounded border-gray-300 text-[#D05634] focus:ring-[#D05634] accent-[#D05634]"
                      />
                      Incluir subpastas
                    </label>
                    <a
                      href={buildDriveFolderUrl(selectedFolder.id)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[11px] font-semibold text-[#D05634] hover:underline inline-flex items-center gap-1"
                    >
                      Abrir
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>

                {/* Clickable Subfolders when reading a Parent Folder (Pasta Pai) */}
                {discoveredSubfolders.length > 0 && (
                  <div className="pt-1.5 border-t border-[#D05634]/15 space-y-1.5">
                    <div className="text-[11px] font-medium text-gray-600">
                      Subpastas encontradas ({discoveredSubfolders.length}) — clique em uma para selecionar apenas ela:
                    </div>
                    <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                      {discoveredSubfolders.map((sub) => (
                        <button
                          key={sub.id}
                          type="button"
                          disabled={scanningFolder}
                          onClick={() => {
                            setFolderLinkInput(buildDriveFolderUrl(sub.id));
                            loadFolderByLinkOrId(sub.id, {
                              knownName: sub.name,
                              withSubfolders: includeSubfolders,
                            });
                          }}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white border border-gray-200 hover:border-[#D05634] text-[11px] font-medium text-gray-800 transition-colors cursor-pointer"
                        >
                          <Folder className="w-3 h-3 text-amber-500 shrink-0" />
                          <span className="truncate max-w-[160px]">{sub.name}</span>
                          <ChevronRight className="w-3 h-3 text-gray-400 shrink-0" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Create New Folder Flow */}
        {folderMode === 'auto' && !driveState.connected && (
          <div className="rounded-lg border border-dashed border-gray-300 bg-gray-50/70 p-4 text-center space-y-2.5">
            <p className="text-xs text-gray-600">
              Para criar uma pasta automaticamente no seu Google Drive, conecte sua conta Google abaixo.
            </p>
            <div className="flex justify-center">
              <GoogleSignInDriveButton
                compact
                label="Conectar Google Drive"
                onConnected={() => setErrorMsg(null)}
                onError={(msg) => setErrorMsg(msg)}
              />
            </div>
          </div>
        )}

        {/* Media Preview & Manual Picker */}
        <div className="border-t border-gray-100 pt-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-bold text-gray-900">
              Fotos e vídeos para importar
            </div>
            <div className="flex items-center gap-2">
              {selectedItems.length > 0 && !scanningFolder && (
                <button
                  type="button"
                  onClick={() => onChangeItems([])}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-gray-500 hover:text-red-600 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  Limpar ({selectedItems.length})
                </button>
              )}
              <button
                type="button"
                disabled={pickingMedia || scanningFolder}
                onClick={handleOpenMediaPicker}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-gray-200 bg-white hover:border-[#D05634] text-[11px] font-semibold text-gray-700 transition-colors disabled:opacity-60 cursor-pointer"
              >
                {pickingMedia ? (
                  <Loader2 className="w-3 h-3 animate-spin text-[#D05634]" />
                ) : (
                  <Plus className="w-3 h-3 text-[#D05634]" />
                )}
                {pickingMedia ? 'Abrindo...' : 'Escolher fotos no Drive'}
              </button>
            </div>
          </div>

          {scanningFolder ? (
            <div className="rounded-lg bg-[#FFF8F5] border border-[#D05634]/20 p-3 flex items-center gap-2 text-xs text-gray-700">
              <Loader2 className="w-4 h-4 animate-spin text-[#D05634] shrink-0" />
              <span>
                Lendo fotos e vídeos da pasta{includeSubfolders ? ' e subpastas' : ''}...
              </span>
            </div>
          ) : selectedItems.length > 0 ? (
            <div className="rounded-lg bg-[#FFF8F5] border border-[#D05634]/20 p-2.5 space-y-2">
              <div className="flex flex-wrap items-center gap-3 text-[11px] text-gray-800">
                {photoCount > 0 && (
                  <span className="inline-flex items-center gap-1 font-semibold">
                    <ImageIcon className="w-3.5 h-3.5 text-[#D05634]" />
                    {photoCount} {photoCount === 1 ? 'foto' : 'fotos'}
                  </span>
                )}
                {videoCount > 0 && (
                  <span className="inline-flex items-center gap-1 font-semibold">
                    <Film className="w-3.5 h-3.5 text-[#D05634]" />
                    {videoCount} {videoCount === 1 ? 'vídeo' : 'vídeos'}
                  </span>
                )}
                {scannedFolderCount > 1 && (
                  <span className="text-gray-500">
                    ({scannedFolderCount} pastas lidas)
                  </span>
                )}
              </div>

              <div className="grid grid-cols-6 gap-1.5">
                {previewThumbs.map((item) => (
                  <div
                    key={item.fileId}
                    className="relative aspect-square rounded-md overflow-hidden bg-gray-200 border border-gray-200/70"
                    title={item.name}
                  >
                    <img
                      src={item.posterUrl || item.thumbnailLink || item.mediaUrl}
                      alt={item.name}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                      loading="lazy"
                    />
                    {item.isVideo && (
                      <div className="absolute bottom-1 right-1 bg-black/70 text-white rounded px-1 py-0.5 text-[9px] font-bold">
                        VÍDEO
                      </div>
                    )}
                  </div>
                ))}
                {selectedItems.length > previewThumbs.length && (
                  <div className="col-span-6 text-[11px] text-gray-500 font-medium pt-0.5">
                    +{selectedItems.length - previewThumbs.length} arquivo(s) prontos para importação
                  </div>
                )}
              </div>
            </div>
          ) : (
            <p className="text-[11px] text-gray-500 leading-relaxed">
              {folderMode === 'existing'
                ? selectedFolder
                  ? 'Nenhuma foto encontrada ainda. Verifique se a pasta está liberada como Leitor ou clique em "Escolher fotos no Drive".'
                  : 'Cole o link de uma pasta do Google Drive ou clique em "Escolher pasta no Drive" acima.'
                : 'A nova pasta será criada automaticamente no seu Google Drive. Você também pode escolher fotos já existentes ou enviar depois no editor.'}
            </p>
          )}
        </div>
      </div>

      {/* Guided Permission Popup Modal */}
      <DriveFolderPermissionModal
        modal={permissionModal}
        onClose={() => setPermissionModal(null)}
      />
    </div>
  );
}

export function DriveLowResTopBar({
  jobs,
  onCancel,
  onDismiss,
}: {
  jobs: DriveLowResJobStatus[];
  onCancel: (collectionId: string) => void;
  onDismiss: (collectionId: string) => void;
}) {
  if (!jobs || jobs.length === 0) return null;

  // Prefer actively running/queued job first, else most recently updated finished/cancelled/error job
  const activeJob =
    jobs.find((j) => j.status === 'running' || j.status === 'queued') ||
    [...jobs].sort((a, b) => Date.parse(b.updatedAt || '') - Date.parse(a.updatedAt || ''))[0];

  if (!activeJob) return null;

  const isWorking = activeJob.status === 'running' || activeJob.status === 'queued';
  const isCompleted = activeJob.status === 'completed';
  const isError = activeJob.status === 'error';
  const pct =
    activeJob.total > 0
      ? Math.min(100, Math.round((activeJob.completed / activeJob.total) * 100))
      : isCompleted
        ? 100
        : 0;

  return (
    <div className="sticky top-0 z-[140] w-full bg-[#18181b] text-white border-b border-white/10 shadow-md">
      <div className="max-w-7xl mx-auto px-3 sm:px-5 py-1.5 flex items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          {isWorking ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#FF8A65] shrink-0" />
          ) : isCompleted ? (
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          ) : (
            <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          )}

          <span className="font-semibold truncate">
            {isWorking ? (
              <>
                Amostras leves (1600px) · <span className="text-white/90">{activeJob.collectionTitle}</span>:{' '}
                <span className="text-[#FF8A65] font-bold">
                  {activeJob.completed}/{activeJob.total}
                </span>{' '}
                ({pct}%)
              </>
            ) : (
              activeJob.message || `${activeJob.collectionTitle}: ${activeJob.completed}/${activeJob.total}`
            )}
          </span>

          {isWorking && activeJob.currentFileName && (
            <span className="hidden md:inline text-[11px] text-white/55 truncate max-w-[200px]">
              · {activeJob.currentFileName}
            </span>
          )}

          {isWorking && (
            <span className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded bg-white/10 text-[10px] font-medium text-white/75 shrink-0">
              10% CPU
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {activeJob.lowResFolderId && !isError && (
            <a
              href={buildDriveFolderUrl(activeJob.lowResFolderId)}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold text-[#FF8A65] hover:underline"
            >
              <span>fotos em baixa</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}

          {isWorking ? (
            <button
              type="button"
              onClick={() => onCancel(activeJob.collectionId)}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 text-[11px] font-semibold text-white transition-colors cursor-pointer"
              title="Pausar geração em segundo plano (as fotos já criadas ficam salvas)"
            >
              <Pause className="w-3 h-3" />
              <span>Pausar</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onDismiss(activeJob.collectionId)}
              className="p-0.5 rounded hover:bg-white/15 text-white/70 hover:text-white transition-colors cursor-pointer"
              title="Fechar barra de status"
              aria-label="Fechar"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Thin progress line along bottom edge */}
      <div className="w-full h-[2.5px] bg-white/10 overflow-hidden">
        <div
          className={`h-full transition-all duration-500 ${
            isCompleted ? 'bg-emerald-400' : isError ? 'bg-amber-400' : 'bg-[#D05634]'
          }`}
          style={{ width: `${Math.max(isWorking ? 4 : pct, pct)}%` }}
        />
      </div>
    </div>
  );
}

export function DriveLowResGeneratorCard({
  collection,
  activeJob,
  onStartJob,
  onCancelJob,
}: {
  collection: any;
  activeJob: DriveLowResJobStatus | null;
  onStartJob: () => Promise<void>;
  onCancelJob: () => Promise<void>;
}) {
  const [starting, setStarting] = useState(false);
  const [errText, setErrText] = useState<string | null>(null);

  const mediaArr: string[] = Array.isArray(collection?.media) ? collection.media : [];
  const metaArr: any[] = Array.isArray(collection?.mediaMetadata) ? collection.mediaMetadata : [];

  const drivePhotos = mediaArr.filter((u, idx) => {
    const meta = metaArr.find((m: any) => m?.url === u) || metaArr[idx];
    if (meta?.isVideo || meta?.type === 'video' || String(meta?.mimeType || '').startsWith('video/')) {
      return false;
    }
    const clean = String(u || '').split('?')[0].toLowerCase();
    if (/\.(mp4|mov|webm|m4v|avi|mkv)$/.test(clean)) return false;
    return Boolean(meta?.driveFileId || extractDriveFileIdFromUrl(u));
  });

  if (drivePhotos.length === 0 && collection?.storageProvider !== 'google_drive') {
    return null;
  }

  const optimizedCount = drivePhotos.filter((u, idx) => {
    const meta = metaArr.find((m: any) => m?.url === u) || metaArr[idx];
    return Boolean(meta?.lowResDriveFileId);
  }).length;

  const totalCount = drivePhotos.length;
  const remainingCount = Math.max(0, totalCount - optimizedCount);
  const isWorking = activeJob?.status === 'running' || activeJob?.status === 'queued';
  const lowResFolderId = activeJob?.lowResFolderId || collection?.lowResDriveFolderId;
  const lowResFolderName = activeJob?.lowResFolderName || collection?.lowResDriveFolderName || 'fotos em baixa';
  const progressPct =
    isWorking && activeJob && activeJob.total > 0
      ? Math.min(100, Math.round((activeJob.completed / activeJob.total) * 100))
      : totalCount > 0
        ? Math.min(100, Math.round((optimizedCount / totalCount) * 100))
        : 0;

  const handleStart = async () => {
    setErrText(null);
    setStarting(true);
    try {
      await onStartJob();
    } catch (err: any) {
      setErrText(err?.message || 'Não foi possível iniciar a criação das amostras leves.');
    } finally {
      setStarting(false);
    }
  };

  return (
    <div className="border border-gray-200 rounded-xl p-4 shadow-sm bg-white space-y-3.5">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-full bg-[#FFF0EB] flex items-center justify-center text-[#D05634] shrink-0">
          <Zap className="w-5 h-5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-sm font-semibold text-gray-900">
              Amostras Leves para Visualização (1600px)
            </h4>
            <GoogleDriveLogo className="w-4 h-4 shrink-0" />
          </div>
          <p className="text-xs text-gray-500 mt-1 leading-relaxed">
            Cria cópias leves (1600px na aresta maior, qualidade visual 1:1) em segundo plano usando apenas 10% do servidor, salvas na subpasta{' '}
            <strong className="text-gray-700">fotos em baixa</strong> no Drive. O cliente navega super rápido e{' '}
            <strong className="text-gray-700">sempre baixa as fotos originais em alta</strong>.
          </p>
        </div>
      </div>

      {/* Progress summary */}
      {totalCount > 0 && (
        <div className="rounded-lg bg-gray-50 border border-gray-200/80 p-3 space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-gray-800">
              {isWorking && activeJob
                ? `Sincronizando: ${activeJob.completed} de ${activeJob.total} (${progressPct}%)`
                : `${optimizedCount} de ${totalCount} ${totalCount === 1 ? 'foto otimizada' : 'fotos otimizadas'}`}
            </span>
            {lowResFolderId && (
              <a
                href={buildDriveFolderUrl(lowResFolderId)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#D05634] hover:underline shrink-0"
              >
                <span>{lowResFolderName}</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
          <div className="w-full h-1.5 rounded-full bg-gray-200 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                remainingCount === 0 && !isWorking ? 'bg-emerald-500' : 'bg-[#D05634]'
              }`}
              style={{ width: `${progressPct}%` }}
            />
          </div>
          {isWorking && activeJob?.currentFileName && (
            <div className="text-[11px] text-gray-500 truncate">
              Processando em segundo plano (10% CPU): {activeJob.currentFileName}
            </div>
          )}
        </div>
      )}

      {errText && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700 leading-relaxed">
          {errText}
        </div>
      )}

      {activeJob?.status === 'error' && activeJob.error && !errText && (
        <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-900 leading-relaxed">
          {activeJob.error}
        </div>
      )}

      {isWorking ? (
        <button
          type="button"
          onClick={() => onCancelJob()}
          className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 bg-white hover:bg-gray-50 text-gray-800 text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <Pause className="w-3.5 h-3.5 text-[#D05634]" />
          <span>Pausar geração em segundo plano</span>
        </button>
      ) : remainingCount > 0 ? (
        <button
          type="button"
          disabled={starting}
          onClick={handleStart}
          className="w-full px-3.5 py-2.5 rounded-xl bg-[#D05634] hover:bg-[#b84a2b] text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-xs transition-colors disabled:opacity-60 cursor-pointer"
        >
          {starting ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Zap className="w-3.5 h-3.5" />
          )}
          <span>
            {starting
              ? 'Iniciando em segundo plano...'
              : optimizedCount > 0
                ? `Gerar amostras das ${remainingCount} fotos restantes`
                : `Criar amostras leves (1600px) · ${totalCount} fotos`}
          </span>
        </button>
      ) : totalCount > 0 ? (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 flex items-center justify-center gap-2 text-xs font-semibold text-emerald-800">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>Todas as {totalCount} fotos estão com visualização leve (1600px) ativa</span>
        </div>
      ) : (
        <div className="text-xs text-gray-500 text-center py-1">
          Adicione fotos do Google Drive nesta galeria para gerar amostras leves.
        </div>
      )}
    </div>
  );
}

