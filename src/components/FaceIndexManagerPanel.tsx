import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Eye,
  EyeOff,
  GitMerge,
  Images,
  Loader2,
  Pin,
  RefreshCw,
  ScanFace,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Users,
  X
} from 'lucide-react';
import {
  FACE_INDEX_VERSION,
  FaceCluster,
  FaceClusteringSensitivity,
  FaceScanProgress,
  GalleryFaceIndex,
  PhotoFaceRecord,
  hideSinglePhotoClusters,
  mergeFaceClusters,
  mergeMultipleFaceClusters,
  normalizePhotoKey,
  reassignPhotoCluster,
  removePhotoFromFaceCluster,
  renameFaceCluster,
  scanCollectionFaces,
  toggleHideFaceCluster,
  togglePinFaceCluster
} from '../lib/faceRecognition';
import { EditorMediaThumb } from './EditorThumbTile';
import { EditorAccordionSection } from './EditorAccordionSection';

interface FaceIndexManagerPanelProps {
  collection: any;
  onFaceIndexUpdated?: (index: GalleryFaceIndex | null) => void;
}

export function FaceIndexManagerPanel({
  collection,
  onFaceIndexUpdated
}: FaceIndexManagerPanelProps) {
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({});
  const toggleSection = (key: string) =>
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));

  const [faceIndex, setFaceIndex] = useState<GalleryFaceIndex | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Scanning state
  const [scanning, setScanning] = useState(false);
  const [progress, setProgress] = useState<FaceScanProgress | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  // People editing & merge state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [nameDraft, setNameDraft] = useState('');
  const [mergeSourceId, setMergeSourceId] = useState<string | null>(null);
  const [bulkSelectMode, setBulkSelectMode] = useState(false);
  const [bulkSelectedIds, setBulkSelectedIds] = useState<string[]>([]);
  const [inspectClusterId, setInspectClusterId] = useState<string | null>(null);
  const [showHidden, setShowHidden] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [sensitivity, setSensitivity] = useState<FaceClusteringSensitivity>('balanced');

  const collectionId = String(collection?.id || '');
  const mediaUrls: string[] = Array.isArray(collection?.media) ? collection.media : [];
  const mediaMetadata: any[] = Array.isArray(collection?.mediaMetadata)
    ? collection.mediaMetadata
    : [];

  const showToast = (msg: string) => {
    setSavedToast(msg);
    setTimeout(() => {
      setSavedToast((prev) => (prev === msg ? null : prev));
    }, 2600);
  };

  // Load existing face index from backend
  useEffect(() => {
    if (!collectionId) return;
    let active = true;
    setLoading(true);
    setErrorMsg(null);
    setMergeSourceId(null);
    setEditingId(null);
    setConfirmClear(false);

    fetch(`/api/collections/${encodeURIComponent(collectionId)}/face-index`)
      .then((res) => (res.ok ? res.json() : { faceIndex: null }))
      .then((data) => {
        if (!active) return;
        const idx: GalleryFaceIndex | null = data?.faceIndex || null;
        setFaceIndex(idx);
        if (idx?.sensitivity) setSensitivity(idx.sensitivity);
        onFaceIndexUpdated?.(idx);
      })
      .catch((err) => {
        console.error('[FaceIndexManager] Erro ao carregar índice facial:', err);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [collectionId]);

  // Abort ongoing scan if component unmounts
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const persistFaceIndex = async (nextIndex: GalleryFaceIndex, toastText?: string) => {
    setSaving(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/collections/${encodeURIComponent(collectionId)}/face-index`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ faceIndex: nextIndex })
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData?.error || 'Falha ao salvar índice facial');
      }
      const data = await res.json();
      const saved: GalleryFaceIndex = data?.faceIndex || nextIndex;
      setFaceIndex(saved);
      onFaceIndexUpdated?.(saved);
      if (toastText) showToast(toastText);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Erro ao salvar alterações.');
    } finally {
      setSaving(false);
    }
  };

  // Count how many photo items are not yet in the index (for incremental scan UX)
  const { totalPhotoCount, unscannedPhotoCount } = useMemo(() => {
    const videoUrlSet = new Set<string>();
    for (const m of mediaMetadata) {
      if (m?.url && (m.isVideo || m.type === 'video')) videoUrlSet.add(m.url);
    }
    const keys = mediaUrls
      .filter((u) => {
        if (!u || videoUrlSet.has(u)) return false;
        const lower = u.toLowerCase().split('?')[0];
        return !/\.(mp4|mov|webm|m4v|mkv|avi)$/.test(lower);
      })
      .map((u) => normalizePhotoKey(u))
      .filter(Boolean);

    const uniqueKeys = Array.from(new Set(keys));
    const scannedKeys = new Set(Object.keys(faceIndex?.photos || {}));
    const unscanned = uniqueKeys.filter((k) => !scannedKeys.has(k)).length;
    return { totalPhotoCount: uniqueKeys.length, unscannedPhotoCount: unscanned };
  }, [mediaUrls, mediaMetadata, faceIndex?.photos]);

  const handleStartScan = async (forceFullRescan: boolean) => {
    if (scanning || totalPhotoCount === 0) return;

    setScanning(true);
    setErrorMsg(null);
    setMergeSourceId(null);
    setConfirmClear(false);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const nextIndex = await scanCollectionFaces({
        collectionId,
        mediaUrls,
        mediaMetadata,
        existingIndex: faceIndex,
        forceFullRescan,
        sensitivity,
        signal: controller.signal,
        onProgress: (p) => setProgress(p)
      });

      setProgress({
        phase: 'saving',
        current: totalPhotoCount,
        total: totalPhotoCount,
        detectedFaces: nextIndex.totalFaceCount,
        message: 'Salvando índice facial na galeria...'
      });

      await persistFaceIndex(
        nextIndex,
        `${nextIndex.clusters.length} ${nextIndex.clusters.length === 1 ? 'pessoa identificada' : 'pessoas identificadas'}`
      );
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        showToast('Análise cancelada');
      } else {
        console.error('[FaceIndexManager] Erro na análise facial:', err);
        setErrorMsg(err?.message || 'Erro ao analisar rostos da galeria.');
      }
    } finally {
      setScanning(false);
      setProgress(null);
      abortRef.current = null;
    }
  };

  const handleToggleEnabled = async () => {
    if (!faceIndex || saving) return;
    const next: GalleryFaceIndex = {
      ...faceIndex,
      enabled: !faceIndex.enabled,
      updatedAt: new Date().toISOString()
    };
    await persistFaceIndex(
      next,
      next.enabled ? 'Busca por rostos ativada na galeria' : 'Busca por rostos ocultada na galeria'
    );
  };

  const handleRenameCommit = async (clusterId: string) => {
    if (!faceIndex) return;
    const next = renameFaceCluster(faceIndex, clusterId, nameDraft);
    setEditingId(null);
    await persistFaceIndex(next, 'Nome salvo');
  };

  const handleToggleHide = async (clusterId: string) => {
    if (!faceIndex) return;
    const next = toggleHideFaceCluster(faceIndex, clusterId);
    await persistFaceIndex(next);
  };

  const handleMergeClick = async (targetClusterId: string) => {
    if (!faceIndex) return;
    if (!mergeSourceId) {
      setMergeSourceId(targetClusterId);
      return;
    }
    if (mergeSourceId === targetClusterId) {
      setMergeSourceId(null);
      return;
    }
    const next = mergeFaceClusters(faceIndex, mergeSourceId, targetClusterId);
    setMergeSourceId(null);
    await persistFaceIndex(next, 'Pessoas mescladas com sucesso');
  };

  const handleRemovePhotoFromPerson = async (photoUrl: string, clusterId: string) => {
    if (!faceIndex || saving) return;
    const next = removePhotoFromFaceCluster(faceIndex, photoUrl, clusterId);
    await persistFaceIndex(next, 'Foto removida desta pessoa');
  };

  const handleReassignPhoto = async (photoUrl: string, fromId: string, toId: string) => {
    if (!faceIndex || saving || !toId || fromId === toId) return;
    const next = reassignPhotoCluster(faceIndex, photoUrl, fromId, toId);
    await persistFaceIndex(next, 'Foto movida para outra pessoa');
  };

  const handleTogglePin = async (clusterId: string) => {
    if (!faceIndex || saving) return;
    const next = togglePinFaceCluster(faceIndex, clusterId);
    await persistFaceIndex(next);
  };

  const handleBulkMerge = async () => {
    if (!faceIndex || saving || bulkSelectedIds.length < 2) return;
    const next = mergeMultipleFaceClusters(faceIndex, bulkSelectedIds);
    setBulkSelectedIds([]);
    setBulkSelectMode(false);
    await persistFaceIndex(next, `${bulkSelectedIds.length} perfis mesclados em uma única pessoa`);
  };

  const handleHideSinglePhotoClusters = async () => {
    if (!faceIndex || saving) return;
    const next = hideSinglePhotoClusters(faceIndex);
    await persistFaceIndex(next, 'Figurantes com apenas 1 foto ocultados');
  };

  const handleClearIndex = async () => {
    if (!collectionId) return;
    setSaving(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/collections/${encodeURIComponent(collectionId)}/face-index`, {
        method: 'DELETE'
      });
      if (!res.ok) throw new Error('Falha ao limpar índice facial');
      setFaceIndex(null);
      onFaceIndexUpdated?.(null);
      setConfirmClear(false);
      setMergeSourceId(null);
      showToast('Índice facial removido');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Erro ao limpar índice.');
    } finally {
      setSaving(false);
    }
  };

  const allClusters = faceIndex?.clusters || [];
  const visibleClusters = useMemo(
    () => allClusters.filter((c) => !c.hidden),
    [allClusters]
  );
  const hiddenClusters = useMemo(
    () => allClusters.filter((c) => c.hidden),
    [allClusters]
  );
  const displayedClusters = showHidden ? allClusters : visibleClusters;

  const progressPercent = useMemo(() => {
    if (!progress) return 0;
    if (progress.phase === 'loading_models') return 8;
    if (progress.phase === 'clustering') return 92;
    if (progress.phase === 'saving') return 97;
    if (progress.phase === 'done') return 100;
    if (!progress.total) return 15;
    return Math.min(90, Math.max(10, Math.round((progress.current / progress.total) * 85) + 5));
  }, [progress]);

  const mergeSourceCluster: FaceCluster | undefined = mergeSourceId
    ? allClusters.find((c) => c.id === mergeSourceId)
    : undefined;

  const isLegacyIndexVersion = Boolean(faceIndex && (faceIndex.version || 1) < FACE_INDEX_VERSION);

  // Map normalized photoKey -> original media URL + optional driveFileId for inspecting cluster photos
  const mediaByPhotoKey = useMemo(() => {
    const map = new Map<string, { url: string; driveFileId?: string }>();
    const metaByUrl = new Map<string, any>();
    for (const m of mediaMetadata) {
      if (m?.url) metaByUrl.set(m.url, m);
    }
    for (const url of mediaUrls) {
      const pk = normalizePhotoKey(url);
      if (pk && !map.has(pk)) {
        map.set(pk, { url, driveFileId: metaByUrl.get(url)?.driveFileId });
      }
    }
    return map;
  }, [mediaUrls, mediaMetadata]);

  const indexSummary = scanning
    ? `${progressPercent}% analisando`
    : faceIndex
      ? unscannedPhotoCount > 0
        ? `${unscannedPhotoCount} novas fotos`
        : `${faceIndex.scannedPhotoCount} fotos analisadas`
      : `${totalPhotoCount} fotos`;

  return (
    <div className="space-y-3">
      {/* Clean Header matching Configurações da Galeria */}
      <div className="pb-2 border-b border-gray-100 dark:border-zinc-800">
        <h3 className="text-base font-bold text-gray-900 dark:text-zinc-100 flex items-center gap-2">
          <ScanFace className="w-4 h-4 text-[#D05634]" />
          Reconhecimento Facial (IA)
        </h3>
        <p className="text-xs text-gray-500 dark:text-zinc-400 mt-1 leading-relaxed">
          Agrupe rostos automaticamente para busca por pessoa ou selfie.
        </p>
      </div>

      {/* Feedback messages */}
      {savedToast && (
        <div className="flex items-center gap-2 py-2 border-b border-emerald-200 text-emerald-700 text-xs font-medium">
          <Check className="w-3.5 h-3.5 shrink-0" />
          <span>{savedToast}</span>
        </div>
      )}

      {errorMsg && (
        <div className="flex items-start justify-between gap-2 py-2 border-b border-red-200 text-red-600 text-xs">
          <span>{errorMsg}</span>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            className="text-red-500 hover:text-red-700 cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Closed-by-default cascade accordions */}
      <div>
        {faceIndex && (
          <EditorAccordionSection
            title="Busca na Galeria"
            icon={<ScanFace className="w-4 h-4" />}
            summary={`${faceIndex.enabled ? 'Ativo' : 'Oculto'} · ${visibleClusters.length} pessoas`}
            isOpen={Boolean(openSections.search)}
            onToggle={() => toggleSection('search')}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-gray-900">Busca Facial na Galeria</div>
                <p className="text-[11px] text-gray-500 mt-0.5 leading-snug">
                  Exibe a barra “Buscar na galeria” com os rostos para clientes.
                </p>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={handleToggleEnabled}
                className={`w-10 h-5 rounded-full flex items-center px-0.5 shrink-0 cursor-pointer transition-colors ${
                  faceIndex.enabled ? 'bg-[#D05634]' : 'bg-gray-200'
                }`}
                title={faceIndex.enabled ? 'Desativar busca facial' : 'Ativar busca facial'}
              >
                <div
                  className={`w-4 h-4 bg-white rounded-full shadow-xs transition-transform ${
                    faceIndex.enabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <span
                className={`inline-flex items-center gap-1.5 font-semibold ${
                  faceIndex.enabled ? 'text-emerald-700' : 'text-gray-500'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    faceIndex.enabled ? 'bg-emerald-500' : 'bg-gray-400'
                  }`}
                />
                {faceIndex.enabled ? 'Ativo para clientes' : 'Oculto para clientes'}
              </span>
              <span className="text-gray-400 tabular-nums">
                · {faceIndex.scannedPhotoCount} fotos · {visibleClusters.length} pessoas
              </span>
            </div>
          </EditorAccordionSection>
        )}

        <EditorAccordionSection
          title="Indexação Inteligente"
          icon={<Sparkles className="w-4 h-4" />}
          summary={indexSummary}
          isOpen={Boolean(openSections.indexing)}
          onToggle={() => toggleSection('indexing')}
        >
          {/* Sensitivity Selector */}
          {!scanning && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px] gap-2">
                <span className="font-semibold text-gray-700 flex items-center gap-1">
                  <SlidersHorizontal className="w-3 h-3 text-[#D05634]" />
                  Precisão
                </span>
                <span className="text-[10px] text-gray-400 truncate">
                  {sensitivity === 'strict'
                    ? 'Evita misturar parecidas'
                    : sensitivity === 'broad'
                      ? 'Une mais ângulos / luzes'
                      : 'Equilíbrio ideal'}
                </span>
              </div>
              <div className="grid grid-cols-3 border-b border-gray-200">
                {(
                  [
                    { id: 'strict', label: 'Estrito' },
                    { id: 'balanced', label: 'Balanceado' },
                    { id: 'broad', label: 'Amplo' }
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSensitivity(opt.id)}
                    className={`pb-2 border-b-2 -mb-px text-xs font-semibold transition-colors cursor-pointer ${
                      sensitivity === opt.id
                        ? 'border-[#D05634] text-[#D05634]'
                        : 'border-transparent text-gray-500 hover:text-gray-800'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Active Scan Progress */}
          {scanning && progress ? (
            <div className="space-y-2.5 pt-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-gray-800 flex items-center gap-2 truncate pr-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#D05634] shrink-0" />
                  <span className="truncate">{progress.message}</span>
                </span>
                <span className="text-[11px] font-bold text-[#D05634] tabular-nums shrink-0">
                  {progressPercent}%
                </span>
              </div>
              <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#D05634] rounded-full transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-gray-500">
                <span className="tabular-nums truncate pr-2">
                  {progress.detectedFaces} {progress.detectedFaces === 1 ? 'rosto detectado' : 'rostos detectados'}
                  {progress.coresUsed ? ` · ${progress.coresUsed} núcleos` : ''}
                </span>
                <button
                  type="button"
                  onClick={() => abortRef.current?.abort()}
                  className="text-red-600 hover:underline font-medium cursor-pointer shrink-0"
                >
                  Cancelar
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {totalPhotoCount === 0 ? (
                <p className="text-xs text-gray-500 py-1">
                  Adicione fotos na aba <strong>Fotos</strong> antes de executar o reconhecimento facial.
                </p>
              ) : !faceIndex ? (
                <button
                  type="button"
                  onClick={() => handleStartScan(true)}
                  disabled={loading || saving}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#D05634] hover:bg-[#b84a2b] text-white text-xs font-bold uppercase tracking-wider transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  <ScanFace className="w-4 h-4" />
                  <span>Indexar Rostos ({totalPhotoCount} fotos)</span>
                </button>
              ) : (
                <div className="flex flex-col gap-2">
                  {unscannedPhotoCount > 0 && (
                    <button
                      type="button"
                      onClick={() => handleStartScan(false)}
                      disabled={saving}
                      className="w-full py-2.5 px-4 rounded-lg bg-[#D05634] hover:bg-[#b84a2b] text-white text-xs font-bold uppercase tracking-wider transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                    >
                      <ScanFace className="w-4 h-4" />
                      <span>Analisar {unscannedPhotoCount} novas fotos</span>
                    </button>
                  )}

                  <div className="flex items-center justify-between pt-1">
                    <button
                      type="button"
                      onClick={() => handleStartScan(true)}
                      disabled={saving}
                      className="text-xs font-semibold text-gray-700 hover:text-[#D05634] flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Reindexar tudo</span>
                    </button>

                    {!confirmClear ? (
                      <button
                        type="button"
                        onClick={() => setConfirmClear(true)}
                        disabled={saving}
                        className="text-xs font-medium text-gray-400 hover:text-red-600 flex items-center gap-1 cursor-pointer"
                        title="Remover índice facial"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Limpar</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleClearIndex}
                        disabled={saving}
                        className="text-xs font-bold text-red-600 hover:underline cursor-pointer whitespace-nowrap"
                      >
                        Confirmar exclusão
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Legacy Index Upgrade Notice */}
          {isLegacyIndexVersion && !scanning && (
            <div className="pt-3 border-t border-amber-200 space-y-2">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                <div className="text-[11px] text-amber-800 leading-relaxed">
                  <strong className="block">Motor facial v3 disponível</strong>
                  Reindexe para separar cada rosto com verificação rigorosa.
                </div>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleStartScan(true)}
                className="text-xs font-bold text-amber-700 hover:underline inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Reindexar agora (v3)</span>
              </button>
            </div>
          )}
        </EditorAccordionSection>

        {loading ? (
          <div className="py-8 flex items-center justify-center gap-2 text-xs text-gray-400">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Carregando rostos indexados...</span>
          </div>
        ) : faceIndex && allClusters.length > 0 ? (
          <EditorAccordionSection
            title="Pessoas Identificadas"
            icon={<Users className="w-4 h-4" />}
            summary={`${visibleClusters.length} ${visibleClusters.length === 1 ? 'pessoa' : 'pessoas'}${hiddenClusters.length > 0 ? ` · ${hiddenClusters.length} ocultas` : ''}`}
            isOpen={Boolean(openSections.people)}
            onToggle={() => toggleSection('people')}
          >
            {mergeSourceCluster && (
              <div className="pb-2.5 border-b border-amber-200 flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2 min-w-0">
                  <img
                    src={mergeSourceCluster.avatarDataUrl}
                    alt="Rosto selecionado"
                    className="w-8 h-8 rounded-full object-cover ring-2 ring-amber-500 shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-amber-900 truncate">Modo Mesclar ativo</p>
                    <p className="text-[10px] text-amber-700 leading-tight">
                      Clique em outra pessoa para unir.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMergeSourceId(null)}
                  className="text-[11px] font-semibold text-amber-900 hover:underline shrink-0 cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
              {visibleClusters.some((c) => (c.photoCount || 0) <= 1 && !c.pinned && !c.name?.trim()) && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleHideSinglePhotoClusters}
                  className="font-medium text-gray-500 hover:text-gray-800 hover:underline cursor-pointer"
                  title="Ocultar pessoas sem nome que aparecem em apenas 1 foto"
                >
                  Ocultar 1 foto
                </button>
              )}
              {visibleClusters.length >= 2 && (
                <button
                  type="button"
                  onClick={() => {
                    setBulkSelectMode((v) => !v);
                    setBulkSelectedIds([]);
                    setMergeSourceId(null);
                  }}
                  className={`font-semibold cursor-pointer ${
                    bulkSelectMode ? 'text-[#D05634] underline' : 'text-gray-600 hover:text-[#D05634]'
                  }`}
                >
                  {bulkSelectMode ? 'Cancelar seleção' : 'Selecionar vários'}
                </button>
              )}
              {hiddenClusters.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowHidden((v) => !v)}
                  className="font-medium text-[#D05634] hover:underline cursor-pointer"
                >
                  {showHidden
                    ? 'Ocultar escondidas'
                    : `Mostrar ocultas (${hiddenClusters.length})`}
                </button>
              )}
            </div>

            {bulkSelectMode && (
              <div className="pb-2 border-b border-amber-200 flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-amber-800">
                  {bulkSelectedIds.length < 2
                    ? 'Marque 2 ou mais perfis'
                    : `${bulkSelectedIds.length} marcados`}
                </span>
                <button
                  type="button"
                  disabled={saving || bulkSelectedIds.length < 2}
                  onClick={handleBulkMerge}
                  className="px-2.5 py-1 rounded-md bg-[#D05634] hover:bg-[#b84a2b] disabled:opacity-40 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                >
                  <GitMerge className="w-3 h-3" />
                  <span>Mesclar ({bulkSelectedIds.length})</span>
                </button>
              </div>
            )}

            <p className="text-[10.5px] text-gray-400">
              Nomeie pessoas para busca por texto, fixe VIPs ou revise fotos individuais.
            </p>

            <div className="divide-y divide-gray-100">
              {displayedClusters.map((cluster) => {
                const isEditing = editingId === cluster.id;
                const isMergeSource = mergeSourceId === cluster.id;
                const isMergeCandidate = Boolean(mergeSourceId && mergeSourceId !== cluster.id);
                const isBulkChecked = bulkSelectedIds.includes(cluster.id);

                const isInspecting = inspectClusterId === cluster.id;
                const clusterPhotos =
                  isInspecting && faceIndex
                    ? (Object.values(faceIndex.photos || {}) as PhotoFaceRecord[])
                        .filter((rec) => (rec.clusterIds || []).includes(cluster.id))
                        .map((rec) => mediaByPhotoKey.get(rec.photoKey))
                        .filter((x): x is { url: string; driveFileId?: string } => Boolean(x))
                    : [];

                const otherClusters = isInspecting
                  ? allClusters.filter((other) => other.id !== cluster.id && !other.hidden)
                  : [];

                return (
                  <div
                    key={cluster.id}
                    onClick={() => {
                      if (bulkSelectMode) {
                        setBulkSelectedIds((prev) =>
                          prev.includes(cluster.id)
                            ? prev.filter((x) => x !== cluster.id)
                            : [...prev, cluster.id]
                        );
                        return;
                      }
                      if (isMergeCandidate) {
                        handleMergeClick(cluster.id);
                      }
                    }}
                    className={`transition-colors ${
                      bulkSelectMode && isBulkChecked
                        ? 'border-l-2 border-l-[#D05634] pl-2 cursor-pointer'
                        : bulkSelectMode
                          ? 'cursor-pointer'
                          : isMergeSource
                            ? 'border-l-2 border-l-amber-500 pl-2'
                            : isMergeCandidate
                              ? 'border-l-2 border-l-dashed border-l-amber-400 pl-2 cursor-pointer'
                              : cluster.hidden
                                ? 'opacity-55'
                                : isInspecting
                                  ? 'border-l-2 border-l-[#D05634] pl-2'
                                  : ''
                    }`}
                  >
                    <div className="flex items-center gap-2.5 py-2.5">
                      {bulkSelectMode && (
                        <span
                          className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                            isBulkChecked
                              ? 'bg-[#D05634] border-[#D05634] text-white'
                              : 'border-gray-300 bg-white'
                          }`}
                        >
                          {isBulkChecked && <Check className="w-3 h-3 stroke-[3]" />}
                        </span>
                      )}

                      <img
                        src={cluster.avatarDataUrl}
                        alt={cluster.name || 'Pessoa'}
                        className="w-10 h-10 rounded-full object-cover shrink-0 bg-gray-100"
                      />

                      <div className="flex-1 min-w-0">
                        {isEditing ? (
                          <div
                            className="flex items-center gap-1.5"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <input
                              type="text"
                              autoFocus
                              value={nameDraft}
                              onChange={(e) => setNameDraft(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  handleRenameCommit(cluster.id);
                                } else if (e.key === 'Escape') {
                                  setEditingId(null);
                                }
                              }}
                              placeholder="Nome (ex: Laura)"
                              className="w-full px-2 py-1 text-xs border-b border-[#D05634] focus:outline-none bg-transparent text-gray-900"
                            />
                            <button
                              type="button"
                              onClick={() => handleRenameCommit(cluster.id)}
                              className="p-1 text-[#D05634] hover:opacity-80 cursor-pointer shrink-0"
                              title="Salvar nome"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => {
                              if (isMergeCandidate || bulkSelectMode) return;
                              e.stopPropagation();
                              setEditingId(cluster.id);
                              setNameDraft(cluster.name || '');
                            }}
                            className="text-left w-full group cursor-pointer"
                            title="Clique para nomear"
                          >
                            <div className="text-xs font-semibold text-gray-900 truncate group-hover:text-[#D05634] transition-colors flex items-center gap-1">
                              <span className="truncate">{cluster.name?.trim() || 'Adicionar nome...'}</span>
                              {cluster.pinned && (
                                <span className="text-[#D05634] text-[9px] font-bold uppercase shrink-0">
                                  VIP
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-gray-400 tabular-nums">
                              {cluster.photoCount} {cluster.photoCount === 1 ? 'foto' : 'fotos'}
                              {cluster.hidden ? ' · Oculta' : ''}
                            </div>
                          </button>
                        )}
                      </div>

                      {!isEditing && !bulkSelectMode && (
                        <div
                          className="flex items-center gap-0.5 shrink-0"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {isMergeCandidate ? (
                            <span className="text-amber-600 text-[10px] font-bold uppercase tracking-wider">
                              Unir aqui
                            </span>
                          ) : (
                            <>
                              <button
                                type="button"
                                disabled={saving}
                                onClick={() => handleTogglePin(cluster.id)}
                                className={`p-1.5 transition-colors cursor-pointer ${
                                  cluster.pinned
                                    ? 'text-[#D05634]'
                                    : 'text-gray-400 hover:text-gray-800'
                                }`}
                                title={cluster.pinned ? 'Remover destaque VIP' : 'Fixar como destaque VIP'}
                              >
                                <Pin className="w-3.5 h-3.5" />
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  setInspectClusterId((prev) => (prev === cluster.id ? null : cluster.id))
                                }
                                className={`p-1.5 transition-colors cursor-pointer ${
                                  isInspecting
                                    ? 'text-[#D05634]'
                                    : 'text-gray-400 hover:text-gray-800'
                                }`}
                                title="Ver fotos atribuídas a esta pessoa"
                              >
                                <Images className="w-3.5 h-3.5" />
                              </button>

                              <button
                                type="button"
                                disabled={saving}
                                onClick={() => handleMergeClick(cluster.id)}
                                className={`p-1.5 transition-colors cursor-pointer ${
                                  isMergeSource
                                    ? 'text-amber-600'
                                    : 'text-gray-400 hover:text-gray-800'
                                }`}
                                title={
                                  isMergeSource
                                    ? 'Cancelar mesclagem'
                                    : 'Mesclar com outro rosto igual'
                                }
                              >
                                <GitMerge className="w-3.5 h-3.5" />
                              </button>

                              <button
                                type="button"
                                disabled={saving}
                                onClick={() => handleToggleHide(cluster.id)}
                                className="p-1.5 text-gray-400 hover:text-gray-800 transition-colors cursor-pointer"
                                title={cluster.hidden ? 'Mostrar na galeria' : 'Ocultar na galeria'}
                              >
                                {cluster.hidden ? (
                                  <Eye className="w-3.5 h-3.5" />
                                ) : (
                                  <EyeOff className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </div>

                    {isInspecting && (
                      <div
                        className="pb-3 pt-2 border-t border-gray-100 space-y-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-center justify-between text-[10px] text-gray-400">
                          <span>Fotos desta pessoa ({clusterPhotos.length})</span>
                          <span>× remove</span>
                        </div>
                        <div className="grid grid-cols-3 gap-1.5 max-h-60 overflow-y-auto pr-0.5">
                          {clusterPhotos.map((item) => (
                            <div
                              key={item.url}
                              className="relative flex flex-col rounded overflow-hidden bg-gray-100 group"
                            >
                              <div className="relative aspect-square overflow-hidden">
                                <EditorMediaThumb
                                  originalUrl={item.url}
                                  driveFileId={item.driveFileId}
                                  className="w-full h-full object-cover pointer-events-none"
                                />
                                <button
                                  type="button"
                                  disabled={saving}
                                  onClick={() => handleRemovePhotoFromPerson(item.url, cluster.id)}
                                  title="Remover foto desta pessoa"
                                  className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/70 hover:bg-red-600 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                              {otherClusters.length > 0 && (
                                <select
                                  value=""
                                  disabled={saving}
                                  onChange={(e) => {
                                    const toId = e.target.value;
                                    if (toId) handleReassignPhoto(item.url, cluster.id, toId);
                                  }}
                                  title="Mover esta foto para outra pessoa"
                                  className="w-full px-1 py-0.5 text-[9.5px] bg-white border-t border-gray-100 text-gray-600 focus:outline-none cursor-pointer truncate"
                                >
                                  <option value="">Mover...</option>
                                  {otherClusters.map((target) => (
                                    <option key={target.id} value={target.id}>
                                      {target.name?.trim() || `${target.id} (${target.photoCount})`}
                                    </option>
                                  ))}
                                </select>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </EditorAccordionSection>
        ) : faceIndex && allClusters.length === 0 ? (
          <div className="py-6 text-center space-y-1">
            <ScanFace className="w-6 h-6 text-gray-300 mx-auto" />
            <p className="text-xs font-semibold text-gray-700">Nenhum rosto detectado</p>
            <p className="text-[11px] text-gray-500">
              As fotos analisadas não apresentaram rostos nítidos o suficiente.
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
