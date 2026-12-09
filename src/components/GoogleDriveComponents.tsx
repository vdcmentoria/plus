import React, { useState, useEffect, useCallback } from 'react';
import {
  Folder,
  FolderPlus,
  Search,
  ChevronRight,
  RefreshCw,
  Check,
  Loader2,
  Image as ImageIcon,
  Film,
  LogOut,
  AlertTriangle,
  X,
  HardDrive,
  ExternalLink,
  ShieldCheck,
} from 'lucide-react';
import {
  DriveAccountInfo,
  DriveFolderItem,
  DriveMediaItem,
  connectGoogleDrive,
  clearDriveAuth,
  subscribeDriveAuth,
  listDriveFolders,
  listDriveFolderMedia,
  createDriveFolder,
  formatDriveBytes,
} from '../lib/googleDrive';

export function GoogleDriveLogo({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 87.3 78" className={className} aria-hidden="true">
      <path
        d="M6.6 66.85l3.85 6.65c.8 1.4 1.95 2.5 3.3 3.3l13.75-23.8H0c0 1.55.4 3.1 1.2 4.5l5.4 9.35z"
        fill="#0066da"
      />
      <path
        d="M43.65 25L29.9 1.2c-1.35.8-2.5 1.9-3.3 3.3L1.2 48.5A9.06 9.06 0 000 53h27.5L43.65 25z"
        fill="#00ac47"
      />
      <path
        d="M73.55 76.8c1.35-.8 2.5-1.9 3.3-3.3l1.6-2.75 7.65-13.25c.8-1.4 1.2-2.95 1.2-4.5H59.8l5.85 11.5 7.9 12.3z"
        fill="#ea4335"
      />
      <path
        d="M43.65 25L57.4 1.2C56.05.4 54.5 0 52.9 0H34.4c-1.6 0-3.15.45-4.5 1.2L43.65 25z"
        fill="#00832d"
      />
      <path
        d="M59.8 53H27.5L13.75 76.8c1.35.8 2.9 1.2 4.5 1.2h50.8c1.6 0 3.15-.45 4.5-1.2L59.8 53z"
        fill="#2684fc"
      />
      <path
        d="M73.4 26.5l-12.7-22c-.8-1.4-1.95-2.5-3.3-3.3L43.65 25 59.8 53h27.45c0-1.55-.4-3.1-1.2-4.5l-12.65-22z"
        fill="#ffba00"
      />
    </svg>
  );
}

export function GoogleSignInDriveButton({
  onConnected,
  onError,
  label = 'Conectar com o Google Drive',
  compact = false,
  className = '',
}: {
  onConnected?: (account: DriveAccountInfo) => void;
  onError?: (message: string) => void;
  label?: string;
  compact?: boolean;
  className?: string;
}) {
  const [loading, setLoading] = useState(false);

  const handleClick = async () => {
    setLoading(true);
    try {
      const res = await connectGoogleDrive();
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
  selectedFolder,
  onSelectFolder,
  onMediaPreviewLoaded,
}: {
  selectedFolder: DriveFolderItem | null;
  onSelectFolder: (folder: DriveFolderItem | null) => void;
  onMediaPreviewLoaded?: (items: DriveMediaItem[], folderId: string) => void;
}) {
  const [driveState, setDriveState] = useState<{
    connected: boolean;
    account: DriveAccountInfo | null;
  }>({ connected: false, account: null });

  const [breadcrumbs, setBreadcrumbs] = useState<Array<{ id: string; name: string }>>([
    { id: 'root', name: 'Meu Drive' },
  ]);
  const [folders, setFolders] = useState<DriveFolderItem[]>([]);
  const [loadingFolders, setLoadingFolders] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [loadingPreview, setLoadingPreview] = useState(false);
  const [previewItems, setPreviewItems] = useState<DriveMediaItem[]>([]);

  const [showNewFolderInput, setShowNewFolderInput] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState<DriveConfirmDialogState | null>(null);

  useEffect(() => {
    return subscribeDriveAuth(setDriveState);
  }, []);

  const currentParent = breadcrumbs[breadcrumbs.length - 1] || { id: 'root', name: 'Meu Drive' };

  const loadFolders = useCallback(async (parentId: string, query: string) => {
    setLoadingFolders(true);
    setErrorMsg(null);
    try {
      const list = await listDriveFolders(parentId, query);
      setFolders(list);
    } catch (err: any) {
      if (err?.message === 'DRIVE_AUTH_REQUIRED' || err?.message === 'DRIVE_AUTH_EXPIRED') {
        setErrorMsg('Sua sessão do Google Drive expirou. Clique em conectar novamente.');
      } else {
        setErrorMsg(err?.message || 'Erro ao carregar pastas do Google Drive.');
      }
      setFolders([]);
    } finally {
      setLoadingFolders(false);
    }
  }, []);

  useEffect(() => {
    if (!driveState.connected) return;
    const timer = setTimeout(() => {
      loadFolders(currentParent.id, searchQuery);
    }, searchQuery ? 300 : 0);
    return () => clearTimeout(timer);
  }, [driveState.connected, currentParent.id, searchQuery, loadFolders]);

  useEffect(() => {
    if (!driveState.connected || !selectedFolder?.id) {
      setPreviewItems([]);
      return;
    }
    let cancelled = false;
    setLoadingPreview(true);
    listDriveFolderMedia(selectedFolder.id)
      .then((items) => {
        if (cancelled) return;
        setPreviewItems(items);
        onMediaPreviewLoaded?.(items, selectedFolder.id);
      })
      .catch((err) => {
        if (cancelled) return;
        console.warn('[DrivePreview] Erro ao listar mídia da pasta:', err);
        setPreviewItems([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingPreview(false);
      });
    return () => {
      cancelled = true;
    };
  }, [driveState.connected, selectedFolder?.id]);

  const handleOpenFolder = (folder: DriveFolderItem) => {
    setSearchQuery('');
    setBreadcrumbs((prev) => [...prev, { id: folder.id, name: folder.name }]);
    onSelectFolder(folder);
  };

  const handleBreadcrumbClick = (index: number) => {
    const next = breadcrumbs.slice(0, index + 1);
    setBreadcrumbs(next);
    setSearchQuery('');
    const target = next[next.length - 1];
    if (target.id === 'root') {
      onSelectFolder(null);
    } else {
      onSelectFolder({ id: target.id, name: target.name });
    }
  };

  const requestCreateDriveFolder = () => {
    const clean = newFolderName.trim();
    if (!clean) return;
    setConfirmDialog({
      title: 'Criar pasta no Google Drive?',
      description: `Uma nova pasta chamada "${clean}" será criada dentro de "${currentParent.name}" no seu Google Drive.`,
      confirmLabel: 'Criar Pasta no Drive',
      onConfirm: async () => {
        setCreatingFolder(true);
        try {
          const created = await createDriveFolder(clean, currentParent.id);
          setNewFolderName('');
          setShowNewFolderInput(false);
          setFolders((prev) => [created, ...prev]);
          onSelectFolder(created);
        } catch (err: any) {
          setErrorMsg(err?.message || 'Não foi possível criar a pasta no Google Drive.');
        } finally {
          setCreatingFolder(false);
        }
      },
    });
  };

  if (!driveState.connected) {
    return (
      <div className="rounded-xl border border-gray-200 bg-gray-50/70 p-6 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-white border border-gray-200 shadow-xs flex items-center justify-center mx-auto">
          <GoogleDriveLogo className="w-6 h-6" />
        </div>
        <div className="space-y-1">
          <h4 className="font-bold text-gray-900 text-base">Conecte seu Google Drive</h4>
          <p className="text-xs text-gray-500 max-w-sm mx-auto leading-relaxed">
            Conecte sua conta Google para escolher uma pasta com suas fotos e vídeos. Novas imagens enviadas dentro desta galeria também serão salvas diretamente no seu Google Drive.
          </p>
        </div>
        {errorMsg && (
          <div className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
            {errorMsg}
          </div>
        )}
        <div className="flex justify-center pt-1">
          <GoogleSignInDriveButton
            onError={(msg) => setErrorMsg(msg)}
            label="Conectar Google Drive"
          />
        </div>
      </div>
    );
  }

  const photoCount = previewItems.filter((i) => !i.isVideo).length;
  const videoCount = previewItems.filter((i) => i.isVideo).length;

  return (
    <div className="space-y-3">
      {/* Connected Account Strip */}
      <div className="flex items-center justify-between gap-2 bg-emerald-50/80 border border-emerald-200/80 rounded-xl px-3.5 py-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          {driveState.account?.photoURL ? (
            <img
              src={driveState.account.photoURL}
              alt={driveState.account.name}
              className="w-7 h-7 rounded-full object-cover shrink-0 border border-emerald-200"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="w-7 h-7 rounded-full bg-white flex items-center justify-center shrink-0 border border-emerald-200">
              <GoogleDriveLogo className="w-4 h-4" />
            </div>
          )}
          <div className="min-w-0">
            <div className="text-xs font-bold text-emerald-950 truncate">
              {driveState.account?.email || 'Google Drive conectado'}
            </div>
            {driveState.account?.storageLimitBytes ? (
              <div className="text-[11px] text-emerald-700">
                Drive: {formatDriveBytes(driveState.account.storageUsageBytes)} de{' '}
                {formatDriveBytes(driveState.account.storageLimitBytes)} usados
              </div>
            ) : (
              <div className="text-[11px] text-emerald-700">Conectado ao seu Google Drive</div>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            clearDriveAuth();
            onSelectFolder(null);
            setBreadcrumbs([{ id: 'root', name: 'Meu Drive' }]);
          }}
          className="text-xs font-semibold text-emerald-800 hover:text-red-600 px-2.5 py-1 rounded-lg hover:bg-white/80 transition-colors flex items-center gap-1 shrink-0 cursor-pointer"
          title="Desconectar ou trocar conta do Google Drive"
        >
          <LogOut className="w-3.5 h-3.5" />
          Trocar
        </button>
      </div>

      {/* Search + New Drive Folder */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar pasta no Google Drive..."
            className="w-full pl-9 pr-3 py-2 text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#D05634]/20 focus:border-[#D05634] bg-white"
          />
        </div>
        <button
          type="button"
          onClick={() => setShowNewFolderInput((v) => !v)}
          className="px-3 py-2 text-xs font-semibold border border-gray-200 text-gray-700 hover:bg-gray-50 rounded-lg flex items-center gap-1.5 shrink-0 cursor-pointer"
          title="Criar nova pasta dentro do Google Drive"
        >
          <FolderPlus className="w-3.5 h-3.5 text-[#D05634]" />
          Nova pasta
        </button>
        <button
          type="button"
          onClick={() => loadFolders(currentParent.id, searchQuery)}
          className="p-2 border border-gray-200 text-gray-500 hover:text-gray-800 hover:bg-gray-50 rounded-lg shrink-0 cursor-pointer"
          title="Atualizar pastas"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loadingFolders ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {showNewFolderInput && (
        <div className="flex items-center gap-2 bg-[#FFF8F5] border border-[#D05634]/20 rounded-xl p-2.5">
          <input
            type="text"
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                requestCreateDriveFolder();
              }
            }}
            placeholder={`Nome da pasta em "${currentParent.name}"`}
            className="flex-1 text-xs px-3 py-1.5 bg-white border border-gray-200 rounded-lg focus:outline-none focus:border-[#D05634]"
          />
          <button
            type="button"
            disabled={!newFolderName.trim() || creatingFolder}
            onClick={requestCreateDriveFolder}
            className="px-3 py-1.5 bg-[#D05634] text-white text-xs font-semibold rounded-lg hover:bg-[#b84a2b] disabled:opacity-50 cursor-pointer"
          >
            {creatingFolder ? 'Criando...' : 'Criar'}
          </button>
        </div>
      )}

      {/* Breadcrumbs */}
      <div className="flex items-center gap-1 text-xs text-gray-500 overflow-x-auto py-0.5">
        {breadcrumbs.map((crumb, idx) => (
          <React.Fragment key={crumb.id}>
            {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-gray-300 shrink-0" />}
            <button
              type="button"
              onClick={() => handleBreadcrumbClick(idx)}
              className={`px-1.5 py-0.5 rounded hover:bg-gray-100 whitespace-nowrap cursor-pointer ${
                idx === breadcrumbs.length - 1 ? 'font-bold text-gray-900' : 'text-gray-500'
              }`}
            >
              {crumb.name}
            </button>
          </React.Fragment>
        ))}
      </div>

      {errorMsg && (
        <div className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2 flex items-center justify-between gap-2">
          <span>{errorMsg}</span>
          <GoogleSignInDriveButton compact label="Reconectar" onError={(m) => setErrorMsg(m)} />
        </div>
      )}

      {/* Folder List */}
      <div className="border border-gray-200 rounded-xl bg-white max-h-48 overflow-y-auto divide-y divide-gray-100">
        {loadingFolders ? (
          <div className="py-8 flex items-center justify-center gap-2 text-xs text-gray-500">
            <Loader2 className="w-4 h-4 animate-spin text-[#D05634]" />
            Carregando pastas do Google Drive...
          </div>
        ) : folders.length === 0 ? (
          <div className="py-8 px-4 text-center text-xs text-gray-400">
            {searchQuery
              ? 'Nenhuma pasta encontrada para essa busca.'
              : 'Nenhuma subpasta aqui. Você pode usar esta pasta atual ou criar uma nova pasta acima.'}
          </div>
        ) : (
          folders.map((folder) => {
            const isSelected = selectedFolder?.id === folder.id;
            return (
              <div
                key={folder.id}
                className={`flex items-center justify-between gap-2 px-3 py-2.5 transition-colors ${
                  isSelected ? 'bg-[#FFF0EB]' : 'hover:bg-gray-50'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectFolder(folder)}
                  onDoubleClick={() => handleOpenFolder(folder)}
                  className="flex items-center gap-2.5 flex-1 min-w-0 text-left cursor-pointer"
                >
                  <Folder
                    className={`w-4 h-4 shrink-0 ${
                      isSelected ? 'text-[#D05634] fill-[#D05634]/15' : 'text-amber-500 fill-amber-500/15'
                    }`}
                  />
                  <span
                    className={`text-xs truncate ${
                      isSelected ? 'font-bold text-[#D05634]' : 'font-medium text-gray-800'
                    }`}
                  >
                    {folder.name}
                  </span>
                </button>
                <div className="flex items-center gap-1.5 shrink-0">
                  {isSelected && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#D05634] bg-white border border-[#D05634]/20 px-2 py-0.5 rounded-full">
                      <Check className="w-3 h-3" />
                      Selecionada
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => handleOpenFolder(folder)}
                    className="text-[11px] font-medium text-gray-500 hover:text-gray-900 px-2 py-1 rounded hover:bg-white border border-transparent hover:border-gray-200 cursor-pointer"
                    title="Abrir subpastas"
                  >
                    Abrir
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Selected Folder Summary */}
      {selectedFolder && (
        <div className="rounded-xl border border-[#D05634]/25 bg-[#FFF8F5] p-3.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <HardDrive className="w-4 h-4 text-[#D05634] shrink-0" />
              <span className="text-xs font-bold text-gray-900 truncate">
                Pasta escolhida: {selectedFolder.name}
              </span>
            </div>
            <a
              href={`https://drive.google.com/drive/folders/${encodeURIComponent(selectedFolder.id)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] font-semibold text-[#D05634] hover:underline flex items-center gap-1 shrink-0"
            >
              Abrir no Drive
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          {loadingPreview ? (
            <div className="flex items-center gap-2 text-xs text-gray-500">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#D05634]" />
              Verificando fotos e vídeos na pasta...
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-3 text-xs text-gray-700">
              <span className="inline-flex items-center gap-1 font-semibold">
                <ImageIcon className="w-3.5 h-3.5 text-[#D05634]" />
                {photoCount} {photoCount === 1 ? 'foto' : 'fotos'}
              </span>
              {videoCount > 0 && (
                <span className="inline-flex items-center gap-1 font-semibold">
                  <Film className="w-3.5 h-3.5 text-[#D05634]" />
                  {videoCount} {videoCount === 1 ? 'vídeo' : 'vídeos'}
                </span>
              )}
              {photoCount === 0 && videoCount === 0 && (
                <span className="text-gray-500">
                  Pasta vazia — você poderá enviar fotos e vídeos para ela dentro do editor.
                </span>
              )}
            </div>
          )}

          <div className="flex items-start gap-2 pt-1 text-[11px] text-gray-600 leading-relaxed">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
            <span>
              As mídias ficam hospedadas no seu Google Drive (não consomem sua cota do Frame+). Ao importar, pediremos sua confirmação para ativar visualização por link na pasta.
            </span>
          </div>
        </div>
      )}

      <DriveActionConfirmModal dialog={confirmDialog} onClose={() => setConfirmDialog(null)} />
    </div>
  );
}
