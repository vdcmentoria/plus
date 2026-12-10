import React, { useState, useEffect } from 'react';
import {
  Folder,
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
} from 'lucide-react';
import {
  DriveAccountInfo,
  DriveFolderItem,
  DriveMediaItem,
  connectGoogleDrive,
  disconnectGoogleDrive,
  subscribeDriveAuth,
  openDriveMediaPicker,
  openDriveFolderPicker,
  formatDriveBytes,
  sortDriveMediaItems,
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
  className = '',
}: {
  onConnected?: (account: DriveAccountInfo) => void;
  onError?: (message: string) => void;
  label?: string;
  compact?: boolean;
  forceAccountSelect?: boolean;
  className?: string;
}) {
  const [loading, setLoading] = useState(false);

  const handleClick = async () => {
    setLoading(true);
    try {
      const res = await connectGoogleDrive({ forceAccountSelect });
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
  selectedItems,
  onChangeItems,
  selectedFolder,
  onSelectFolder,
  folderMode,
  onChangeFolderMode,
  galleryName,
  onSuggestedGalleryName,
}: {
  selectedItems: DriveMediaItem[];
  onChangeItems: (items: DriveMediaItem[]) => void;
  selectedFolder: DriveFolderItem | null;
  onSelectFolder: (folder: DriveFolderItem | null) => void;
  folderMode: 'auto' | 'existing';
  onChangeFolderMode: (mode: 'auto' | 'existing') => void;
  galleryName: string;
  onSuggestedGalleryName?: (name: string) => void;
}) {
  const [driveState, setDriveState] = useState<{
    connected: boolean;
    account: DriveAccountInfo | null;
  }>({ connected: false, account: null });

  const [pickingMedia, setPickingMedia] = useState(false);
  const [pickingFolder, setPickingFolder] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    return subscribeDriveAuth(setDriveState);
  }, []);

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
      if (err?.message === 'DRIVE_AUTH_REQUIRED' || err?.message === 'DRIVE_AUTH_EXPIRED') {
        setErrorMsg('Sua sessão do Google Drive expirou. Clique em reconectar e tente novamente.');
      } else {
        setErrorMsg(err?.message || 'Não foi possível abrir o seletor do Google Drive.');
      }
    } finally {
      setPickingMedia(false);
    }
  };

  const handleOpenFolderPicker = async () => {
    setErrorMsg(null);
    setPickingFolder(true);
    try {
      const folder = await openDriveFolderPicker();
      if (folder) {
        onSelectFolder(folder);
        onChangeFolderMode('existing');
        if (!galleryName.trim()) {
          onSuggestedGalleryName?.(folder.name);
        }
      }
    } catch (err: any) {
      if (err?.message === 'DRIVE_AUTH_REQUIRED' || err?.message === 'DRIVE_AUTH_EXPIRED') {
        setErrorMsg('Sua sessão do Google Drive expirou. Clique em reconectar e tente novamente.');
      } else {
        setErrorMsg(err?.message || 'Não foi possível escolher uma pasta no Google Drive.');
      }
    } finally {
      setPickingFolder(false);
    }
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
            Conecte sua conta Google para selecionar fotos e vídeos diretamente do seu Drive. Novas imagens enviadas dentro desta galeria também serão salvas no seu Google Drive.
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

  const photoCount = selectedItems.filter((i) => !i.isVideo).length;
  const videoCount = selectedItems.filter((i) => i.isVideo).length;
  const previewThumbs = selectedItems.slice(0, 6);

  return (
    <div className="space-y-2.5">
      {/* Connected Account Strip (clean, no green background) */}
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
                onSelectFolder(null);
                onChangeItems([]);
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
              onSelectFolder(null);
              onChangeItems([]);
            }}
            className="text-xs font-semibold text-gray-500 hover:text-red-600 px-2 py-1 rounded-lg hover:bg-red-50 transition-colors flex items-center gap-1 cursor-pointer"
            title="Encerrar sessão do Google Drive"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sair
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2 flex items-center justify-between gap-2">
          <span>{errorMsg}</span>
          <GoogleSignInDriveButton compact label="Reconectar" onError={(m) => setErrorMsg(m)} />
        </div>
      )}

      {/* Unified Drive Setup Card */}
      <div className="rounded-xl border border-gray-200 bg-white p-3.5 space-y-3">
        {/* Step 1: Import media (optional) */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-bold text-gray-900">
              Fotos e vídeos <span className="font-normal text-gray-400">(opcional)</span>
            </div>
            {selectedItems.length > 0 && (
              <button
                type="button"
                onClick={() => onChangeItems([])}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-gray-500 hover:text-red-600 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
                Limpar ({selectedItems.length})
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={pickingMedia}
              onClick={handleOpenMediaPicker}
              className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg bg-[#D05634] hover:bg-[#b84a2b] text-white text-xs font-semibold shadow-2xs transition-all disabled:opacity-60 cursor-pointer"
            >
              {pickingMedia ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : selectedItems.length > 0 ? (
                <Plus className="w-3.5 h-3.5" />
              ) : (
                <GoogleDriveLogo className="w-3.5 h-3.5" />
              )}
              {pickingMedia
                ? 'Abrindo Drive...'
                : selectedItems.length > 0
                  ? 'Adicionar mais fotos'
                  : 'Escolher fotos no Drive'}
            </button>
            {selectedItems.length === 0 && (
              <span className="text-[11px] text-gray-400">
                Ou envie depois dentro do editor.
              </span>
            )}
          </div>

          {selectedItems.length > 0 && (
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
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                {previewThumbs.map((item) => (
                  <div
                    key={item.fileId}
                    className="relative w-10 h-10 rounded-md overflow-hidden border border-gray-200 bg-gray-100 shrink-0"
                    title={item.name}
                  >
                    <img
                      src={item.thumbnailLink || item.posterUrl || item.mediaUrl}
                      alt={item.name}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                    {item.isVideo && (
                      <span className="absolute bottom-0.5 right-0.5 bg-black/70 text-white rounded px-1 text-[8px] font-bold">
                        MP4
                      </span>
                    )}
                  </div>
                ))}
                {selectedItems.length > previewThumbs.length && (
                  <div className="w-10 h-10 rounded-md border border-[#D05634]/25 bg-white text-[#D05634] font-bold text-[11px] flex items-center justify-center shrink-0">
                    +{selectedItems.length - previewThumbs.length}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Step 2: Destination folder */}
        <div className="border-t border-gray-100 pt-3 space-y-2">
          <div className="text-xs font-bold text-gray-900">Pasta de destino no Drive</div>

          <div className="grid grid-cols-2 gap-2">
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
                  <span className="truncate">Pasta existente</span>
                </div>
                {folderMode === 'existing' && (
                  <span className="w-3.5 h-3.5 rounded-full bg-[#D05634] text-white flex items-center justify-center shrink-0">
                    <Check className="w-2.5 h-2.5" strokeWidth={3} />
                  </span>
                )}
              </div>
              <div className="text-[11px] text-gray-500 truncate mt-0.5">
                {selectedFolder ? selectedFolder.name : 'Vincular pasta do Drive'}
              </div>
            </button>
          </div>

          {folderMode === 'existing' && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gray-200 bg-gray-50/70 px-3 py-2">
              {selectedFolder ? (
                <>
                  <div className="flex items-center gap-2 min-w-0">
                    <HardDrive className="w-3.5 h-3.5 text-[#D05634] shrink-0" />
                    <span className="text-xs font-semibold text-gray-900 truncate">{selectedFolder.name}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <a
                      href={`https://drive.google.com/drive/folders/${encodeURIComponent(selectedFolder.id)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[11px] font-semibold text-[#D05634] hover:underline inline-flex items-center gap-1"
                    >
                      Abrir
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    <button
                      type="button"
                      disabled={pickingFolder}
                      onClick={handleOpenFolderPicker}
                      className="text-[11px] font-semibold text-gray-700 hover:text-gray-900 bg-white border border-gray-200 px-2 py-0.5 rounded-md cursor-pointer"
                    >
                      {pickingFolder ? 'Abrindo...' : 'Trocar'}
                    </button>
                  </div>
                </>
              ) : (
                <div className="flex items-center justify-between gap-2 w-full">
                  <span className="text-[11px] text-gray-500">Nenhuma pasta escolhida.</span>
                  <button
                    type="button"
                    disabled={pickingFolder}
                    onClick={handleOpenFolderPicker}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white border border-gray-300 hover:border-[#D05634] text-xs font-semibold text-gray-800 transition-colors cursor-pointer"
                  >
                    {pickingFolder ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#D05634]" />
                    ) : (
                      <Folder className="w-3.5 h-3.5 text-amber-500" />
                    )}
                    {pickingFolder ? 'Abrindo...' : 'Escolher pasta'}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
