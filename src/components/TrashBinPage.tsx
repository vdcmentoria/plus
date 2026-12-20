import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  ArrowLeft,
  Trash2,
  RotateCcw,
  Folder,
  Image as ImageIcon,
  Video,
  Clock,
  AlertTriangle,
  Loader2,
  HardDrive,
  RefreshCw,
  Layers,
  Check,
} from 'lucide-react';
import { MacTrashIcon } from './MacTrashIcon';

export interface TrashItemSummary {
  id: string;
  type: 'collection' | 'folder' | 'media';
  title: string;
  originalId?: string | null;
  parentId?: string | null;
  coverImage?: string | null;
  collectionId?: string | null;
  collectionTitle?: string | null;
  url?: string | null;
  thumbnailUrl?: string | null;
  isDrive?: boolean;
  isVideo?: boolean;
  driveFolderName?: string | null;
  itemCount?: number;
  mediaCount?: number;
  sizeBytes?: number;
  deletedAt: string;
  expiresAt: string;
  daysRemaining: number;
}

interface TrashBinPageProps {
  onBack: () => void;
  userId?: string;
  userEmail?: string;
  onItemsChanged?: (count: number) => void;
  onRestoredCollection?: (restoredItems: any[], parentResetToRoot?: boolean) => void;
  onRestoredMedia?: (updatedCollection: any) => void;
}

type TrashFilter = 'all' | 'collection' | 'folder' | 'media';

function formatBytes(bytes?: number): string {
  if (!bytes || !Number.isFinite(bytes) || bytes <= 0) return '';
  if (bytes >= 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${bytes} B`;
}

function formatDatePtBr(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function getSafePreviewUrl(raw?: string | null): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/uploads/') || trimmed.startsWith('/api/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return trimmed;
  } catch {}
  return null;
}

export function TrashBinPage({
  onBack,
  userId,
  userEmail,
  onItemsChanged,
  onRestoredCollection,
  onRestoredMedia,
}: TrashBinPageProps) {
  const [items, setItems] = useState<TrashItemSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [filter, setFilter] = useState<TrashFilter>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmEmptyAll, setConfirmEmptyAll] = useState(false);
  const [isEmptying, setIsEmptying] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const authHeaders = useMemo(() => {
    const headers: Record<string, string> = {};
    if (userId) headers['x-user-id'] = userId;
    if (userEmail) headers['x-user-email'] = userEmail.toLowerCase().trim();
    return headers;
  }, [userId, userEmail]);

  const showSuccess = useCallback((msg: string) => {
    setSuccessMsg(msg);
    setErrorMsg(null);
    window.setTimeout(() => {
      setSuccessMsg((prev) => (prev === msg ? null : prev));
    }, 4500);
  }, []);

  const fetchTrash = useCallback(async () => {
    if (!userId && !userEmail) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/trash', {
        method: 'GET',
        headers: authHeaders,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || 'Não foi possível carregar a lixeira.');
      }
      const list: TrashItemSummary[] = Array.isArray(data?.items) ? data.items : [];
      setItems(list);
      onItemsChanged?.(list.length);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Erro ao carregar a lixeira.');
    } finally {
      setIsLoading(false);
    }
  }, [userId, userEmail, authHeaders, onItemsChanged]);

  useEffect(() => {
    void fetchTrash();
  }, [fetchTrash]);

  const counts = useMemo(() => {
    const c = { all: items.length, collection: 0, folder: 0, media: 0 };
    for (const item of items) {
      if (item.type === 'collection') c.collection++;
      else if (item.type === 'folder') c.folder++;
      else c.media++;
    }
    return c;
  }, [items]);

  const filteredItems = useMemo(() => {
    if (filter === 'all') return items;
    return items.filter((it) => it.type === filter);
  }, [items, filter]);

  const handleRestore = async (item: TrashItemSummary) => {
    setBusyId(item.id);
    setErrorMsg(null);
    setConfirmDeleteId(null);
    try {
      const res = await fetch(`/api/trash/${encodeURIComponent(item.id)}/restore`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders,
        },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || 'Não foi possível restaurar este item.');
      }

      setItems((prev) => {
        const next = prev.filter((t) => t.id !== item.id);
        onItemsChanged?.(next.length);
        return next;
      });

      if (data.restoredType === 'media' && data.collection) {
        onRestoredMedia?.(data.collection);
        showSuccess(`"${item.title}" restaurado para "${item.collectionTitle || 'Coleção'}".`);
      } else if (Array.isArray(data.restoredItems) && data.restoredItems.length > 0) {
        onRestoredCollection?.(data.restoredItems, Boolean(data.parentResetToRoot));
        showSuccess(
          data.parentResetToRoot
            ? `"${item.title}" restaurado na raiz das suas coleções.`
            : `"${item.title}" restaurado com sucesso.`
        );
      } else {
        showSuccess(`"${item.title}" restaurado.`);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Erro ao restaurar item.');
    } finally {
      setBusyId(null);
    }
  };

  const handlePermanentDelete = async (item: TrashItemSummary) => {
    setBusyId(item.id);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/trash/${encodeURIComponent(item.id)}`, {
        method: 'DELETE',
        headers: authHeaders,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || 'Não foi possível excluir permanentemente.');
      }
      setConfirmDeleteId(null);
      setItems((prev) => {
        const next = prev.filter((t) => t.id !== item.id);
        onItemsChanged?.(next.length);
        return next;
      });
      showSuccess(`"${item.title}" foi excluído definitivamente.`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Erro ao excluir permanentemente.');
    } finally {
      setBusyId(null);
    }
  };

  const handleEmptyTrash = async () => {
    setIsEmptying(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/trash', {
        method: 'DELETE',
        headers: authHeaders,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || 'Não foi possível esvaziar a lixeira.');
      }
      setItems([]);
      setConfirmEmptyAll(false);
      onItemsChanged?.(0);
      showSuccess('Lixeira esvaziada definitivamente.');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Erro ao esvaziar a lixeira.');
    } finally {
      setIsEmptying(false);
    }
  };

  const tabs: Array<{ key: TrashFilter; label: string; count: number }> = [
    { key: 'all', label: 'Todos', count: counts.all },
    { key: 'collection', label: 'Coleções', count: counts.collection },
    { key: 'folder', label: 'Pastas', count: counts.folder },
    { key: 'media', label: 'Arquivos', count: counts.media },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8 pt-4 sm:pt-6 pb-20">
      {/* Top back navigation */}
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-gray-500 dark:text-zinc-400 hover:text-gray-900 dark:hover:text-white transition-colors mb-5 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Voltar para Coleções</span>
      </button>

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 pb-6 border-b border-gray-200/80 dark:border-zinc-800">
        <div className="flex items-center gap-4 min-w-0">
          <MacTrashIcon full={items.length > 0} className="w-16 h-16 sm:w-[74px] sm:h-[74px] shrink-0" />
          <div className="min-w-0">
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white tracking-tight">
              Lixeira
            </h1>
            <p className="text-sm text-gray-500 dark:text-zinc-400 mt-1 max-w-xl leading-snug">
              Coleções, pastas e arquivos excluídos permanecem salvos por 30 dias antes da exclusão definitiva.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={() => void fetchTrash()}
            disabled={isLoading}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border border-gray-200 dark:border-zinc-700 text-gray-700 dark:text-zinc-200 hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Atualizar</span>
          </button>

          {items.length > 0 && (
            confirmEmptyAll ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setConfirmEmptyAll(false)}
                  disabled={isEmptying}
                  className="px-3 py-2 rounded-xl text-xs font-medium text-gray-600 dark:text-zinc-300 border border-gray-200 dark:border-zinc-700 hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => void handleEmptyTrash()}
                  disabled={isEmptying}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-red-600 hover:bg-red-700 text-white transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  {isEmptying ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                  <span>Confirmar exclusão</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmEmptyAll(true)}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold text-red-600 dark:text-red-400 border border-red-200/80 dark:border-red-900/60 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Esvaziar lixeira</span>
              </button>
            )
          )}
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="py-4 flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar max-w-full">
          {tabs.map((tab) => {
            const active = filter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                  active
                    ? 'bg-gray-900 text-white dark:bg-white dark:text-zinc-900'
                    : 'text-gray-600 dark:text-zinc-400 hover:bg-gray-100 dark:hover:bg-zinc-800'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`text-[11px] tabular-nums ${
                    active ? 'text-white/75 dark:text-zinc-600' : 'text-gray-400 dark:text-zinc-500'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <span className="text-xs text-gray-400 dark:text-zinc-500">
          Arquivos do Google Drive permanecem salvos no seu Drive
        </span>
      </div>

      {/* Feedback Banner */}
      {(errorMsg || successMsg) && (
        <div className="mb-4 space-y-2">
          {errorMsg && (
            <div className="rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-red-700 dark:text-red-300 px-4 py-3 text-sm flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span className="flex-1">{errorMsg}</span>
            </div>
          )}
          {successMsg && (
            <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 text-emerald-700 dark:text-emerald-300 px-4 py-3 text-sm flex items-start gap-2.5">
              <Check className="w-4 h-4 shrink-0 mt-0.5" />
              <span className="flex-1">{successMsg}</span>
            </div>
          )}
        </div>
      )}

      {/* Main Content */}
      {isLoading && items.length === 0 ? (
        <div className="py-24 flex flex-col items-center justify-center text-gray-400 dark:text-zinc-500 gap-3">
          <Loader2 className="w-7 h-7 animate-spin" />
          <span className="text-sm">Carregando itens excluídos...</span>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="py-20 px-4 flex flex-col items-center justify-center text-center">
          <MacTrashIcon full={items.length > 0} className="w-24 h-24 sm:w-28 sm:h-28 mb-5 opacity-95" />
          <h2 className="text-xl font-bold text-gray-900 dark:text-zinc-100">
            {items.length === 0 ? 'Sua lixeira está vazia' : 'Nenhum item nesta categoria'}
          </h2>
          <p className="text-sm text-gray-500 dark:text-zinc-400 mt-2 max-w-md leading-relaxed">
            {items.length === 0
              ? 'Quando você excluir uma coleção, pasta ou arquivo, ele aparecerá aqui por 30 dias para que você possa restaurá-lo facilmente.'
              : 'Mude o filtro acima para visualizar outros itens que estão na lixeira.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filteredItems.map((item) => {
            const previewUrl = failedImages[item.id] ? null : getSafePreviewUrl(item.coverImage || item.thumbnailUrl || item.url);
            const isBusy = busyId === item.id;
            const isConfirmingDelete = confirmDeleteId === item.id;
            const sizeText = formatBytes(item.sizeBytes);
            const urgencyClass =
              item.daysRemaining <= 3
                ? 'text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40'
                : item.daysRemaining <= 7
                  ? 'text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40'
                  : 'text-gray-600 dark:text-zinc-300 bg-gray-100 dark:bg-zinc-800';
            const countdownText =
              item.daysRemaining <= 0
                ? 'Expira hoje'
                : item.daysRemaining === 1
                  ? 'Resta 1 dia'
                  : `Restam ${item.daysRemaining} dias`;

            const typeLabel =
              item.type === 'folder'
                ? 'Pasta'
                : item.type === 'media'
                  ? item.isVideo
                    ? 'Vídeo'
                    : 'Foto'
                  : 'Coleção';

            const detailParts: string[] = [typeLabel];
            if (item.type === 'folder' && typeof item.itemCount === 'number') {
              detailParts.push(
                item.itemCount === 0
                  ? 'Vazia'
                  : item.itemCount === 1
                    ? '1 item'
                    : `${item.itemCount} itens`
              );
            } else if (item.type === 'collection' && typeof item.mediaCount === 'number' && item.mediaCount > 0) {
              detailParts.push(item.mediaCount === 1 ? '1 arquivo' : `${item.mediaCount} arquivos`);
            } else if (item.type === 'media' && item.collectionTitle) {
              detailParts.push(item.collectionTitle);
            }
            if (sizeText) detailParts.push(sizeText);

            return (
              <div
                key={item.id}
                className="rounded-2xl border border-gray-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 flex flex-col gap-3.5 transition-colors hover:border-gray-300 dark:hover:border-zinc-700 shadow-xs"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  {/* Preview Thumbnail */}
                  <div className="w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-xl overflow-hidden bg-gray-100 dark:bg-zinc-800 shrink-0 flex items-center justify-center relative">
                    {previewUrl ? (
                      <img
                        src={previewUrl}
                        alt={item.title}
                        className="w-full h-full object-cover"
                        loading="lazy"
                        onError={() => setFailedImages((prev) => ({ ...prev, [item.id]: true }))}
                      />
                    ) : item.type === 'folder' ? (
                      <Folder className="w-7 h-7 text-gray-400 dark:text-zinc-500" />
                    ) : item.isVideo ? (
                      <Video className="w-7 h-7 text-gray-400 dark:text-zinc-500" />
                    ) : item.type === 'collection' ? (
                      <Layers className="w-7 h-7 text-gray-400 dark:text-zinc-500" />
                    ) : (
                      <ImageIcon className="w-7 h-7 text-gray-400 dark:text-zinc-500" />
                    )}
                    {item.isVideo && previewUrl && (
                      <span className="absolute bottom-1 right-1 w-5 h-5 rounded-full bg-black/65 text-white flex items-center justify-center">
                        <Video className="w-2.5 h-2.5" />
                      </span>
                    )}
                  </div>

                  {/* Metadata */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <h3 className="text-sm sm:text-base font-semibold text-gray-900 dark:text-white truncate">
                        {item.title}
                      </h3>
                      {item.isDrive && (
                        <span
                          className="inline-flex items-center gap-0.5 text-[10px] font-medium text-emerald-700 dark:text-emerald-400 shrink-0"
                          title="Arquivo do Google Drive"
                        >
                          <HardDrive className="w-3 h-3" />
                          Drive
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-500 dark:text-zinc-400 truncate mt-0.5">
                      {detailParts.join(' · ')}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 mt-2">
                      <span className="text-[11px] text-gray-400 dark:text-zinc-500">
                        Excluído em {formatDatePtBr(item.deletedAt)}
                      </span>
                      <span className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full ${urgencyClass}`}>
                        <Clock className="w-3 h-3" />
                        {countdownText}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100 dark:border-zinc-800/80">
                  {isConfirmingDelete ? (
                    <>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        disabled={isBusy}
                        className="px-3.5 min-h-[38px] rounded-xl text-xs font-medium text-gray-600 dark:text-zinc-300 border border-gray-200 dark:border-zinc-700 hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        onClick={() => void handlePermanentDelete(item)}
                        disabled={isBusy}
                        className="px-4 min-h-[38px] rounded-xl text-xs font-semibold bg-red-600 hover:bg-red-700 text-white transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                      >
                        {isBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                        <span>Excluir de vez</span>
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => void handleRestore(item)}
                        disabled={isBusy}
                        className="flex-1 sm:flex-none px-4 min-h-[38px] rounded-xl text-xs font-semibold bg-[#D05634] hover:bg-[#b84a2b] text-white transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                      >
                        {isBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RotateCcw className="w-3.5 h-3.5" />}
                        <span>Restaurar</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(item.id)}
                        disabled={isBusy}
                        className="px-3.5 min-h-[38px] rounded-xl text-xs font-medium text-gray-600 dark:text-zinc-300 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 border border-gray-200/80 dark:border-zinc-700/80 transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                        title="Excluir permanentemente"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Excluir</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
