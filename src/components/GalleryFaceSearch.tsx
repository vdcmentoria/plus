import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  ChevronLeft,
  Loader2,
  Search,
  Upload,
  Users,
  X
} from 'lucide-react';
import {
  FaceCluster,
  FaceMatchMode,
  GalleryFaceIndex,
  filterMediaByFacesAndKeyword,
  getSuggestedCoOccurringClusters,
  matchSelfieToClusters
} from '../lib/faceRecognition';

// ============================================================================
// 1. Gallery Search Trigger Bar (Pic-Time Style: "Buscar na galeria" + 3 faces)
// ============================================================================

export function GalleryFaceSearchBar({
  faceIndex,
  selectedClusterIds,
  isDarkTheme,
  onOpenDrawer,
  onQuickClear,
  extraRightContent
}: {
  faceIndex: GalleryFaceIndex;
  selectedClusterIds: string[];
  isDarkTheme?: boolean;
  onOpenDrawer: () => void;
  onQuickClear?: () => void;
  extraRightContent?: React.ReactNode;
}) {
  const topFaces = useMemo(() => {
    const visible = (faceIndex.clusters || []).filter((c) => !c.hidden && c.avatarDataUrl);
    if (selectedClusterIds.length > 0) {
      const selected = visible.filter((c) => selectedClusterIds.includes(c.id));
      if (selected.length > 0) return selected.slice(0, 3);
    }
    return visible.slice(0, 3);
  }, [faceIndex.clusters, selectedClusterIds]);

  if (topFaces.length === 0) return null;

  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-3.5 sm:gap-5 mb-6 sm:mb-8 w-full min-w-0">
      <div className="inline-flex items-center gap-1.5 self-start sm:self-auto shrink-0">
        <button
          type="button"
          onClick={onOpenDrawer}
          className={`group inline-flex items-center justify-between gap-4 pl-4 pr-2 py-1.5 rounded-full transition-all duration-200 cursor-pointer border shrink-0 ${
            selectedClusterIds.length > 0
              ? isDarkTheme
                ? 'bg-white text-zinc-900 border-white shadow-xs'
                : 'bg-[#222222] text-white border-[#222222] shadow-xs'
              : isDarkTheme
                ? 'bg-white/10 hover:bg-white/15 border-white/15 text-white/90'
                : 'bg-[#F5F5F5] hover:bg-[#ECECEC] border-black/[0.06] text-zinc-700'
          }`}
          aria-label="Buscar fotos por rosto na galeria"
        >
          <span className="inline-flex items-center gap-2.5 text-[13px] font-normal tracking-tight whitespace-nowrap">
            <Search className="w-4 h-4 opacity-70 group-hover:opacity-100 transition-opacity" />
            <span>
              {selectedClusterIds.length > 0
                ? `${selectedClusterIds.length} ${selectedClusterIds.length === 1 ? 'rosto selecionado' : 'rostos selecionados'}`
                : 'Buscar na galeria'}
            </span>
          </span>

          <span className="flex items-center -space-x-2 pl-2">
            {topFaces.map((face) => (
              <img
                key={face.id}
                src={face.avatarDataUrl}
                alt={face.name || 'Pessoa detectada'}
                className={`w-7 h-7 rounded-full object-cover ring-2 transition-transform duration-200 group-hover:scale-105 ${
                  selectedClusterIds.length > 0
                    ? isDarkTheme
                      ? 'ring-white'
                      : 'ring-[#222222]'
                    : isDarkTheme
                      ? 'ring-zinc-900'
                      : 'ring-white'
                }`}
              />
            ))}
          </span>
        </button>

        {selectedClusterIds.length > 0 && onQuickClear && (
          <button
            type="button"
            onClick={onQuickClear}
            title="Limpar filtro de rostos"
            aria-label="Limpar filtro de rostos"
            className={`p-1.5 rounded-full border transition-colors cursor-pointer ${
              isDarkTheme
                ? 'border-white/15 text-white/70 hover:text-white hover:bg-white/10'
                : 'border-zinc-200 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100'
            }`}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {extraRightContent && (
        <>
          <div
            className={`hidden sm:block h-5 w-px shrink-0 ${
              isDarkTheme ? 'bg-white/15' : 'bg-zinc-200'
            }`}
            aria-hidden="true"
          />
          <div className="min-w-0 flex-1">{extraRightContent}</div>
        </>
      )}
    </div>
  );
}

// ============================================================================
// 2. Selfie / Camera Local Face Matcher Modal
// ============================================================================

function SelfieSearchModal({
  faceIndex,
  onClose,
  onMatchFound
}: {
  faceIndex: GalleryFaceIndex;
  onClose: () => void;
  onMatchFound: (clusterId: string) => void;
}) {
  const [mode, setMode] = useState<'choose' | 'camera'>('choose');
  const [analyzing, setAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [matches, setMatches] = useState<{ cluster: FaceCluster; similarity: number }[]>([]);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  const startCamera = async () => {
    setErrorMsg(null);
    setMatches([]);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 640 } },
        audio: false
      });
      streamRef.current = stream;
      setMode('camera');
      window.setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 60);
    } catch {
      setErrorMsg('Não foi possível acessar a câmera. Você pode enviar uma selfie da sua galeria.');
    }
  };

  const runMatchOnElement = async (el: HTMLImageElement | HTMLCanvasElement) => {
    setAnalyzing(true);
    setErrorMsg(null);
    setMatches([]);
    try {
      const res = await matchSelfieToClusters(el, faceIndex);
      if (res.length === 0) {
        setErrorMsg('Nenhum rosto correspondente encontrado. Tente uma foto frontal com boa iluminação.');
        return;
      }
      const mapped = res
        .map((r) => {
          const cluster = faceIndex.clusters.find((c) => c.id === r.clusterId);
          return cluster ? { cluster, similarity: r.similarity } : null;
        })
        .filter((x): x is { cluster: FaceCluster; similarity: number } => Boolean(x));

      if (mapped.length === 1) {
        onMatchFound(mapped[0].cluster.id);
        stopCamera();
        onClose();
      } else {
        setMatches(mapped);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Erro ao analisar o rosto. Tente outra foto.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const objUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = async () => {
      try {
        await runMatchOnElement(img);
      } finally {
        URL.revokeObjectURL(objUrl);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objUrl);
      setErrorMsg('Não foi possível ler o arquivo selecionado.');
    };
    img.src = objUrl;
  };

  const handleCaptureFrame = async () => {
    const vid = videoRef.current;
    if (!vid || vid.videoWidth === 0) return;
    const canvas = document.createElement('canvas');
    canvas.width = vid.videoWidth;
    canvas.height = vid.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(vid, 0, 0);
    stopCamera();
    setMode('choose');
    await runMatchOnElement(canvas);
  };

  return (
    <div
      className="fixed inset-0 z-[160] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={() => {
        stopCamera();
        onClose();
      }}
    >
      <div
        className="w-full max-w-sm bg-white text-zinc-900 rounded-2xl shadow-2xl overflow-hidden border border-zinc-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-100">
          <h3 className="text-sm font-semibold text-zinc-900">Encontre-se nas fotos</h3>
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="p-1 text-zinc-400 hover:text-zinc-700 cursor-pointer"
            aria-label="Fechar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {mode === 'camera' ? (
            <div className="space-y-3">
              <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-black">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover scale-x-[-1]"
                />
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div className="w-48 h-48 rounded-full border-2 border-white/60 border-dashed" />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    stopCamera();
                    setMode('choose');
                  }}
                  className="flex-1 py-2.5 rounded-full border border-zinc-200 text-xs font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleCaptureFrame}
                  disabled={analyzing}
                  className="flex-1 py-2.5 rounded-full bg-zinc-900 text-white text-xs font-semibold hover:bg-zinc-800 cursor-pointer disabled:opacity-50"
                >
                  Capturar rosto
                </button>
              </div>
            </div>
          ) : (
            <>
              <p className="text-xs text-zinc-500 leading-relaxed">
                Envie uma selfie ou tire uma foto rápida. A análise acontece 100% no seu navegador e sua imagem não é enviada nem armazenada.
              </p>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFileChange}
              />

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={analyzing}
                  onClick={() => fileInputRef.current?.click()}
                  className="flex flex-col items-center justify-center gap-2 py-5 px-3 rounded-xl border border-zinc-200 hover:border-zinc-900 hover:bg-zinc-50 transition-all cursor-pointer disabled:opacity-50"
                >
                  <Upload className="w-5 h-5 text-zinc-700" />
                  <span className="text-xs font-medium text-zinc-800">Enviar selfie</span>
                </button>

                <button
                  type="button"
                  disabled={analyzing}
                  onClick={startCamera}
                  className="flex flex-col items-center justify-center gap-2 py-5 px-3 rounded-xl border border-zinc-200 hover:border-zinc-900 hover:bg-zinc-50 transition-all cursor-pointer disabled:opacity-50"
                >
                  <Camera className="w-5 h-5 text-zinc-700" />
                  <span className="text-xs font-medium text-zinc-800">Usar câmera</span>
                </button>
              </div>
            </>
          )}

          {analyzing && (
            <div className="flex items-center justify-center gap-2.5 py-3 text-xs text-zinc-600">
              <Loader2 className="w-4 h-4 animate-spin text-zinc-900" />
              <span>Comparando rosto na galeria...</span>
            </div>
          )}

          {errorMsg && (
            <p className="text-xs text-red-600 bg-red-50 border border-red-100 rounded-xl px-3.5 py-2.5">
              {errorMsg}
            </p>
          )}

          {matches.length > 0 && (
            <div className="space-y-2.5 pt-2 border-t border-zinc-100">
              <p className="text-xs font-medium text-zinc-700">
                Rostos compatíveis encontrados — selecione o seu:
              </p>
              <div className="flex items-center gap-3">
                {matches.map(({ cluster, similarity }) => (
                  <button
                    key={cluster.id}
                    type="button"
                    onClick={() => {
                      onMatchFound(cluster.id);
                      onClose();
                    }}
                    className="flex flex-col items-center gap-1.5 group cursor-pointer"
                  >
                    <img
                      src={cluster.avatarDataUrl}
                      alt={cluster.name || 'Pessoa'}
                      className="w-16 h-16 rounded-full object-cover ring-2 ring-[#9E8058] ring-offset-2 group-hover:scale-105 transition-transform"
                    />
                    <span className="text-[11px] font-medium text-zinc-700">
                      {cluster.name || `${similarity}%`}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 3. Slide-Over Left Search Drawer (Pic-Time Style: 4-col grid + Suggested)
// ============================================================================

export function GalleryFaceSearchDrawer({
  isOpen,
  faceIndex,
  allMedia,
  mediaMetadata,
  appliedClusterIds,
  appliedKeyword,
  appliedMatchMode,
  onClose,
  onApplySearch
}: {
  isOpen: boolean;
  faceIndex: GalleryFaceIndex;
  allMedia: string[];
  mediaMetadata?: any[];
  appliedClusterIds: string[];
  appliedKeyword: string;
  appliedMatchMode: FaceMatchMode;
  onClose: () => void;
  onApplySearch: (payload: {
    clusterIds: string[];
    keyword: string;
    matchMode: FaceMatchMode;
  }) => void;
}) {
  const [draftIds, setDraftIds] = useState<string[]>(appliedClusterIds);
  const [draftKeyword, setDraftKeyword] = useState<string>(appliedKeyword);
  const [draftMode, setDraftMode] = useState<FaceMatchMode>(appliedMatchMode);
  const [showSelfieModal, setShowSelfieModal] = useState(false);

  // Sync draft with applied state whenever drawer opens
  useEffect(() => {
    if (isOpen) {
      setDraftIds(appliedClusterIds);
      setDraftKeyword(appliedKeyword);
      setDraftMode(appliedMatchMode);
    }
  }, [isOpen, appliedClusterIds, appliedKeyword, appliedMatchMode]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !showSelfieModal) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, showSelfieModal, onClose]);

  const visibleClusters = useMemo(
    () => (faceIndex.clusters || []).filter((c) => !c.hidden && c.avatarDataUrl),
    [faceIndex.clusters]
  );

  const namedSuggestions = useMemo(
    () => visibleClusters.filter((c) => c.name?.trim()).slice(0, 4),
    [visibleClusters]
  );

  const suggestedFaces = useMemo(
    () => getSuggestedCoOccurringClusters(faceIndex, draftIds, 4),
    [faceIndex, draftIds]
  );

  const liveMatchCount = useMemo(() => {
    if (draftIds.length === 0 && !draftKeyword.trim()) return allMedia.length;
    return filterMediaByFacesAndKeyword({
      media: allMedia,
      faceIndex,
      selectedClusterIds: draftIds,
      matchMode: draftMode,
      keyword: draftKeyword,
      mediaMetadata
    }).length;
  }, [allMedia, faceIndex, draftIds, draftMode, draftKeyword, mediaMetadata]);

  if (!isOpen) return null;

  const toggleFace = (id: string) => {
    setDraftIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const hasSelection = draftIds.length > 0 || draftKeyword.trim().length > 0;

  const handleSubmit = () => {
    onApplySearch({
      clusterIds: draftIds,
      keyword: draftKeyword.trim(),
      matchMode: draftMode
    });
    onClose();
  };

  const handleClear = () => {
    setDraftIds([]);
    setDraftKeyword('');
    setDraftMode('all');
  };

  return (
    <>
      <div
        className="fixed inset-0 z-[130] bg-black/45 transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Buscar por reconhecimento facial"
        className="fixed inset-y-0 left-0 z-[140] w-full max-w-[380px] bg-white text-zinc-900 shadow-2xl flex flex-col animate-in slide-in-from-left duration-200"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-5 pb-4 shrink-0">
          <h2 className="text-[20px] font-normal tracking-tight text-zinc-900">Buscar</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 -mr-1.5 text-zinc-500 hover:text-zinc-900 transition-colors cursor-pointer"
            aria-label="Fechar busca"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-6 pb-6 space-y-5">
          {/* Keyword Search */}
          <div className="space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={draftKeyword}
                onChange={(e) => setDraftKeyword(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && hasSelection) {
                    e.preventDefault();
                    handleSubmit();
                  }
                }}
                placeholder="Buscar por nome ou palavra-chave"
                className="w-full pl-10 pr-3.5 py-2.5 text-[13px] rounded-md border border-zinc-300 bg-white text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-900 transition-colors"
              />
            </div>

            {namedSuggestions.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[11px] text-zinc-400">Experimente buscar:</p>
                <div className="flex flex-wrap gap-1.5">
                  {namedSuggestions.map((person) => (
                    <button
                      key={person.id}
                      type="button"
                      onClick={() => toggleFace(person.id)}
                      className={`px-3 py-1 rounded-full text-[11.5px] transition-colors cursor-pointer ${
                        draftIds.includes(person.id)
                          ? 'bg-zinc-900 text-white'
                          : 'bg-zinc-100 hover:bg-zinc-200 text-zinc-700'
                      }`}
                    >
                      {person.name}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="border-t border-zinc-200/80" />

          {/* Faces Grid */}
          <div className="space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[15px] font-normal text-zinc-800">
                Encontre você e outras pessoas
              </h3>
              <span className="text-[11px] text-zinc-400 tabular-nums">
                {visibleClusters.length} {visibleClusters.length === 1 ? 'pessoa' : 'pessoas'}
              </span>
            </div>

            <div className="grid grid-cols-4 gap-3.5">
              {/* Slot 1: Camera / Selfie Match */}
              <div className="flex flex-col items-center gap-1">
                <button
                  type="button"
                  onClick={() => setShowSelfieModal(true)}
                  className="w-full aspect-square rounded-full bg-zinc-900 hover:bg-zinc-800 text-white flex flex-col items-center justify-center gap-0.5 transition-transform duration-200 hover:scale-105 cursor-pointer shadow-xs"
                  title="Encontre-se enviando uma selfie ou usando a câmera"
                  aria-label="Buscar por selfie"
                >
                  <Camera className="w-5 h-5 stroke-[1.7]" />
                  <span className="text-[9px] font-medium tracking-tight opacity-85">Selfie</span>
                </button>
              </div>

              {/* Detected People */}
              {visibleClusters.map((face) => {
                const isSelected = draftIds.includes(face.id);
                return (
                  <div key={face.id} className="flex flex-col items-center gap-1 min-w-0">
                    <button
                      type="button"
                      onClick={() => toggleFace(face.id)}
                      onDoubleClick={() => {
                        onApplySearch({
                          clusterIds: [face.id],
                          keyword: draftKeyword.trim(),
                          matchMode: draftMode
                        });
                        onClose();
                      }}
                      title={`${face.name ? `${face.name} • ` : ''}${face.photoCount} ${face.photoCount === 1 ? 'foto' : 'fotos'} (duplo clique filtra na hora)`}
                      className="group relative w-full aspect-square rounded-full focus:outline-none cursor-pointer"
                    >
                      <div
                        className={`w-full h-full rounded-full overflow-hidden transition-all duration-150 ${
                          isSelected
                            ? 'ring-2 ring-[#9E8058] ring-offset-2'
                            : 'ring-1 ring-black/10 group-hover:ring-zinc-400'
                        }`}
                      >
                        <img
                          src={face.avatarDataUrl}
                          alt={face.name || 'Pessoa'}
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      </div>
                      {isSelected ? (
                        <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-[#9E8058] text-white flex items-center justify-center ring-2 ring-white shadow-xs">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </span>
                      ) : face.photoCount > 1 ? (
                        <span className="absolute -bottom-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-white/95 border border-zinc-200 text-zinc-700 text-[9px] font-semibold tabular-nums flex items-center justify-center shadow-2xs opacity-90 group-hover:opacity-100">
                          {face.photoCount}
                        </span>
                      ) : null}
                    </button>
                    {face.name && (
                      <span className="text-[10px] text-zinc-600 truncate max-w-full px-0.5 leading-tight">
                        {face.name}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Sticky Bottom Zone: Multi-face match mode + Suggested for you + Action Footer */}
        <div className="shrink-0 border-t border-zinc-200 bg-white">
          {/* Co-occurrence Suggestions ("Suggested for you:") */}
          {suggestedFaces.length > 0 && (
            <div className="px-6 pt-3.5 pb-3 border-b border-zinc-100">
              <p className="text-[12px] text-zinc-500 mb-2.5">Sugeridos para você:</p>
              <div className="grid grid-cols-4 gap-3.5">
                {suggestedFaces.map((face) => {
                  const isSelected = draftIds.includes(face.id);
                  return (
                    <button
                      key={face.id}
                      type="button"
                      onClick={() => toggleFace(face.id)}
                      title={`${face.name ? `${face.name} • ` : ''}Aparece junto nas fotos`}
                      className="group relative aspect-square rounded-full focus:outline-none cursor-pointer"
                    >
                      <div
                        className={`w-full h-full rounded-full overflow-hidden transition-all ${
                          isSelected
                            ? 'ring-2 ring-[#9E8058] ring-offset-2'
                            : 'ring-1 ring-black/10 group-hover:ring-[#9E8058]'
                        }`}
                      >
                        <img
                          src={face.avatarDataUrl}
                          alt={face.name || 'Sugerido'}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      {isSelected && (
                        <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-[#9E8058] text-white flex items-center justify-center ring-2 ring-white">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Match Mode Switch when 2+ faces selected */}
          {draftIds.length >= 2 && (
            <div className="px-6 pt-3 pb-1">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-[11px] font-medium text-zinc-500 flex items-center gap-1">
                  <Users className="w-3.5 h-3.5" />
                  Filtro para {draftIds.length} pessoas:
                </span>
                <span className="text-[11px] font-semibold text-zinc-700 tabular-nums">
                  {liveMatchCount} {liveMatchCount === 1 ? 'foto' : 'fotos'}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-zinc-100">
                <button
                  type="button"
                  onClick={() => setDraftMode('all')}
                  className={`py-1.5 px-2 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                    draftMode === 'all'
                      ? 'bg-white text-zinc-900 shadow-xs'
                      : 'text-zinc-500 hover:text-zinc-800'
                  }`}
                >
                  Todas juntas
                </button>
                <button
                  type="button"
                  onClick={() => setDraftMode('any')}
                  className={`py-1.5 px-2 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                    draftMode === 'any'
                      ? 'bg-white text-zinc-900 shadow-xs'
                      : 'text-zinc-500 hover:text-zinc-800'
                  }`}
                >
                  Qualquer uma
                </button>
              </div>
            </div>
          )}

          {/* Footer Buttons */}
          <div className="px-6 py-3.5 flex items-center justify-between gap-4">
            {hasSelection ? (
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={handleClear}
                  className="text-[13px] text-zinc-600 hover:text-zinc-900 underline underline-offset-2 cursor-pointer shrink-0"
                >
                  Limpar
                </button>
                <span className="text-[11px] text-zinc-500 tabular-nums truncate">
                  {liveMatchCount} {liveMatchCount === 1 ? 'foto' : 'fotos'}
                </span>
              </div>
            ) : (
              <span className="text-[11px] text-zinc-400">Toque para selecionar rostos</span>
            )}

            <button
              type="button"
              disabled={!hasSelection}
              onClick={handleSubmit}
              className={`px-6 py-2.5 rounded-full text-[13px] font-medium transition-all whitespace-nowrap ${
                hasSelection
                  ? 'bg-[#222222] hover:bg-black text-white cursor-pointer shadow-xs'
                  : 'bg-zinc-200 text-zinc-400 cursor-not-allowed'
              }`}
            >
              {hasSelection ? `Ver ${liveMatchCount} ${liveMatchCount === 1 ? 'foto' : 'fotos'}` : 'Buscar'}
            </button>
          </div>
        </div>
      </aside>

      {showSelfieModal && (
        <SelfieSearchModal
          faceIndex={faceIndex}
          onClose={() => setShowSelfieModal(false)}
          onMatchFound={(matchedClusterId) => {
            setDraftIds((prev) =>
              prev.includes(matchedClusterId) ? prev : [...prev, matchedClusterId]
            );
          }}
        />
      )}
    </>
  );
}

// ============================================================================
// 4. Filtered Search Results Header (Pic-Time Style: Chips + Edit + Select all)
// ============================================================================

export function GalleryFaceResultsHeader({
  faceIndex,
  selectedClusterIds,
  keyword,
  matchMode,
  resultCount,
  isDarkTheme,
  canSelectAll,
  allResultsSelected,
  onClearAll,
  onOpenDrawer,
  onRemoveCluster,
  onChangeKeyword,
  onChangeMatchMode,
  onToggleSelectAll
}: {
  faceIndex: GalleryFaceIndex;
  selectedClusterIds: string[];
  keyword: string;
  matchMode: FaceMatchMode;
  resultCount: number;
  isDarkTheme?: boolean;
  canSelectAll?: boolean;
  allResultsSelected?: boolean;
  onClearAll: () => void;
  onOpenDrawer: () => void;
  onRemoveCluster: (clusterId: string) => void;
  onChangeKeyword: (value: string) => void;
  onChangeMatchMode: (mode: FaceMatchMode) => void;
  onToggleSelectAll?: () => void;
}) {
  const selectedClusters = useMemo(() => {
    const map = new Map(faceIndex.clusters.map((c) => [c.id, c]));
    return selectedClusterIds.map((id) => map.get(id)).filter((c): c is FaceCluster => Boolean(c));
  }, [faceIndex.clusters, selectedClusterIds]);

  return (
    <div className="mb-8 space-y-5">
      {/* Top Row: "< Resultados da busca  Editar" */}
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-3.5">
          <button
            type="button"
            onClick={onClearAll}
            className={`inline-flex items-center gap-2 text-2xl sm:text-[28px] font-light tracking-tight transition-opacity hover:opacity-75 cursor-pointer ${
              isDarkTheme ? 'text-white' : 'text-zinc-900'
            }`}
          >
            <ChevronLeft className="w-5 h-5 stroke-[1.75]" />
            <span>Resultados da busca</span>
          </button>

          <button
            type="button"
            onClick={onOpenDrawer}
            className={`text-xs underline underline-offset-4 transition-opacity hover:opacity-75 cursor-pointer mt-1 ${
              isDarkTheme ? 'text-white/70' : 'text-zinc-500'
            }`}
          >
            Editar
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 pl-7 text-xs">
          <span className={`tabular-nums ${isDarkTheme ? 'text-white/60' : 'text-zinc-500'}`}>
            {resultCount} {resultCount === 1 ? 'foto encontrada' : 'fotos encontradas'}
          </span>
          {canSelectAll && onToggleSelectAll && resultCount > 0 && (
            <button
              type="button"
              onClick={onToggleSelectAll}
              className={`underline underline-offset-2 cursor-pointer transition-opacity hover:opacity-75 ${
                isDarkTheme ? 'text-white/80' : 'text-zinc-600'
              }`}
            >
              {allResultsSelected ? 'Desmarcar todas' : 'Selecionar todas'}
            </button>
          )}
        </div>
      </div>

      {/* Filter Row: Keyword Input + Removable Dark Face Chips + Match Mode Toggle */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative w-full sm:w-56">
          <Search
            className={`w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${
              isDarkTheme ? 'text-white/40' : 'text-zinc-400'
            }`}
          />
          <input
            type="text"
            value={keyword}
            onChange={(e) => onChangeKeyword(e.target.value)}
            placeholder="Buscar por palavras-chave"
            className={`w-full pl-9 pr-3 py-1.5 text-xs rounded-md border focus:outline-none transition-colors ${
              isDarkTheme
                ? 'bg-white/5 border-white/15 text-white placeholder:text-white/40 focus:border-white/40'
                : 'bg-white border-zinc-300 text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900'
            }`}
          />
        </div>

        {selectedClusters.map((face) => (
          <span
            key={face.id}
            className={`inline-flex items-center gap-1.5 pl-1 pr-2.5 py-1 rounded-full text-xs font-medium shadow-xs ${
              isDarkTheme ? 'bg-white text-zinc-900' : 'bg-[#222222] text-white'
            }`}
          >
            <img
              src={face.avatarDataUrl}
              alt={face.name || 'Pessoa'}
              className="w-6 h-6 rounded-full object-cover shrink-0"
            />
            {face.name && <span className="max-w-[96px] truncate pl-0.5">{face.name}</span>}
            <button
              type="button"
              onClick={() => onRemoveCluster(face.id)}
              className={`p-0.5 rounded-full transition-colors cursor-pointer ${
                isDarkTheme ? 'hover:bg-black/10' : 'hover:bg-white/20'
              }`}
              aria-label={`Remover ${face.name || 'pessoa'} do filtro`}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </span>
        ))}

        {/* Add more faces button */}
        <button
          type="button"
          onClick={onOpenDrawer}
          className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
            isDarkTheme
              ? 'border-white/20 text-white/80 hover:bg-white/10'
              : 'border-zinc-300 text-zinc-600 hover:border-zinc-900 hover:text-zinc-900'
          }`}
        >
          + Pessoas
        </button>

        {/* AND / OR toggle when 2+ faces selected */}
        {selectedClusters.length >= 2 && (
          <div
            className={`inline-flex items-center p-0.5 rounded-full border ml-auto ${
              isDarkTheme ? 'bg-white/5 border-white/15' : 'bg-zinc-100 border-zinc-200'
            }`}
          >
            <button
              type="button"
              onClick={() => onChangeMatchMode('all')}
              className={`px-3 py-1 rounded-full text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                matchMode === 'all'
                  ? isDarkTheme
                    ? 'bg-white text-zinc-900'
                    : 'bg-zinc-900 text-white'
                  : isDarkTheme
                    ? 'text-white/60 hover:text-white'
                    : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              Todas juntas ({selectedClusters.length})
            </button>
            <button
              type="button"
              onClick={() => onChangeMatchMode('any')}
              className={`px-3 py-1 rounded-full text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                matchMode === 'any'
                  ? isDarkTheme
                    ? 'bg-white text-zinc-900'
                    : 'bg-zinc-900 text-white'
                  : isDarkTheme
                    ? 'text-white/60 hover:text-white'
                    : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              Qualquer uma
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
