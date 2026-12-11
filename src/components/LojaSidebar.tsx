import React, { useState, useEffect, useCallback } from 'react';
import {
  Store,
  Image as ImageIcon,
  Check,
  Lock,
  QrCode,
  RefreshCw,
  FileText,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  Eye,
  X,
  Sparkles,
  ShieldCheck,
} from 'lucide-react';
import { VaultSafeThumb } from './SecurePhotoProtection';

interface StoreOrderItem {
  id: string;
  orderCode: string;
  collectionId: string;
  collectionTitle?: string;
  clientEmail: string;
  clientName?: string;
  clientWhatsapp?: string;
  isAlbum?: boolean;
  photoIndices?: number[];
  photoCount?: number;
  billableCount?: number;
  expectedAmount: number;
  baseAmount?: number;
  uniqueCentsAdded?: number;
  expectedReceiver?: string;
  status: 'pending' | 'paid' | 'manual_review' | 'rejected';
  approvalMode?: 'automatic' | 'manual' | null;
  endToEndId?: string | null;
  hasReceipt?: boolean;
  receiptMimeType?: string | null;
  extractedData?: {
    amount?: number | null;
    receiverName?: string | null;
    payerName?: string | null;
    foundOrderCode?: string | null;
    paymentDate?: string | null;
    endToEndId?: string | null;
    forensicSummary?: string | null;
  } | null;
  validationNotes?: string | null;
  fraudFlag?: 'clean' | 'suspicious' | 'high_risk' | null;
  fraudScore?: number | null;
  fraudSignals?: string[];
  createdAt: string;
  paidAt?: string | null;
}

export function LojaSidebar({ collection, onUpdateCollection, userProfile, requestedTab }: any) {
  const [activeTab, setActiveTab] = useState<'geral' | 'marca' | 'escolhas' | 'historico' | 'config'>(requestedTab || 'geral');

  useEffect(() => {
    if (requestedTab) {
      setActiveTab(requestedTab);
    }
  }, [requestedTab]);

  // Local controlled state for PIX & Prices with clear Save feedback
  const [freePhotosInput, setFreePhotosInput] = useState<number>(collection?.freePhotos || 0);
  const [photoPriceInput, setPhotoPriceInput] = useState<number>(collection?.photoPrice || 0);
  const [savedPricesMsg, setSavedPricesMsg] = useState(false);

  const [pixEnabled, setPixEnabled] = useState<boolean>(
    collection?.pixEnabled !== undefined ? Boolean(collection.pixEnabled) : userProfile?.pixEnabled !== false
  );
  const [pixKey, setPixKey] = useState<string>(collection?.pixKey || userProfile?.pixKey || '');
  const [pixMerchantName, setPixMerchantName] = useState<string>(
    collection?.pixMerchantName || userProfile?.pixMerchantName || userProfile?.displayName || userProfile?.studioName || ''
  );
  const [pixMerchantCity, setPixMerchantCity] = useState<string>(
    collection?.pixMerchantCity || userProfile?.pixMerchantCity || ''
  );
  const [pixRecipientDoc, setPixRecipientDoc] = useState<string>(
    collection?.pixRecipientDoc || userProfile?.pixRecipientDoc || ''
  );
  const [pixWhatsapp, setPixWhatsapp] = useState<string>(
    collection?.pixWhatsapp || userProfile?.studioPhone || ''
  );
  const [pixUseUniqueCents, setPixUseUniqueCents] = useState<boolean>(
    collection?.pixUseUniqueCents !== undefined
      ? Boolean(collection.pixUseUniqueCents)
      : Boolean(userProfile?.pixUseUniqueCents)
  );
  const [syncGlobalPix, setSyncGlobalPix] = useState<boolean>(true);
  const [isSavingConfig, setIsSavingConfig] = useState(false);
  const [savedConfigMsg, setSavedConfigMsg] = useState(false);

  // Real PIX orders history
  const [orders, setOrders] = useState<StoreOrderItem[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [ordersError, setOrdersError] = useState<string | null>(null);
  const [actionOrderCode, setActionOrderCode] = useState<string | null>(null);

  // Receipt preview modal state
  const [receiptModalOrder, setReceiptModalOrder] = useState<StoreOrderItem | null>(null);
  const [receiptBlobUrl, setReceiptBlobUrl] = useState<string | null>(null);
  const [loadingReceipt, setLoadingReceipt] = useState(false);
  const [receiptError, setReceiptError] = useState<string | null>(null);

  useEffect(() => {
    setFreePhotosInput(collection?.freePhotos || 0);
    setPhotoPriceInput(collection?.photoPrice || 0);
    setPixEnabled(
      collection?.pixEnabled !== undefined ? Boolean(collection.pixEnabled) : userProfile?.pixEnabled !== false
    );
    setPixKey(collection?.pixKey || userProfile?.pixKey || '');
    setPixMerchantName(
      collection?.pixMerchantName || userProfile?.pixMerchantName || userProfile?.displayName || userProfile?.studioName || ''
    );
    setPixMerchantCity(collection?.pixMerchantCity || userProfile?.pixMerchantCity || '');
    setPixRecipientDoc(collection?.pixRecipientDoc || userProfile?.pixRecipientDoc || '');
    setPixWhatsapp(collection?.pixWhatsapp || userProfile?.studioPhone || '');
    setPixUseUniqueCents(
      collection?.pixUseUniqueCents !== undefined
        ? Boolean(collection.pixUseUniqueCents)
        : Boolean(userProfile?.pixUseUniqueCents)
    );
  }, [
    collection?.id,
    collection?.photoPrice,
    collection?.freePhotos,
    userProfile?.pixKey,
    userProfile?.pixMerchantName,
    userProfile?.pixMerchantCity,
    userProfile?.pixRecipientDoc,
  ]);

  const buildOwnerHeaders = useCallback((): Record<string, string> => {
    const headers: Record<string, string> = {};
    const uid = userProfile?.uid || collection?.ownerId;
    const email = userProfile?.email;
    if (uid) headers['x-user-id'] = String(uid);
    if (email) headers['x-user-email'] = String(email);
    return headers;
  }, [userProfile?.uid, userProfile?.email, collection?.ownerId]);

  const fetchOrders = useCallback(async () => {
    if (!collection?.id) return;
    setLoadingOrders(true);
    setOrdersError(null);
    try {
      const res = await fetch(`/api/store/orders?collectionId=${encodeURIComponent(collection.id)}`, {
        headers: buildOwnerHeaders(),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Não foi possível carregar o histórico de pedidos.');
      }
      const data = await res.json();
      setOrders(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setOrdersError(err?.message || 'Erro ao carregar pedidos.');
    } finally {
      setLoadingOrders(false);
    }
  }, [collection?.id, collection?.ownerId, buildOwnerHeaders]);

  useEffect(() => {
    if (activeTab === 'historico') {
      fetchOrders();
    }
  }, [activeTab, fetchOrders]);

  // Also load badge count once on mount
  useEffect(() => {
    if (collection?.id && collection?.storeEnabled) {
      fetchOrders();
    }
  }, [collection?.id, collection?.storeEnabled, fetchOrders]);

  // Cleanup ObjectURL when closing receipt preview modal
  useEffect(() => {
    return () => {
      if (receiptBlobUrl) URL.revokeObjectURL(receiptBlobUrl);
    };
  }, [receiptBlobUrl]);

  const handleOpenReceipt = async (order: StoreOrderItem) => {
    if (receiptBlobUrl) {
      URL.revokeObjectURL(receiptBlobUrl);
      setReceiptBlobUrl(null);
    }
    setReceiptModalOrder(order);
    setLoadingReceipt(true);
    setReceiptError(null);
    try {
      const res = await fetch(`/api/store/orders/${encodeURIComponent(order.orderCode)}/receipt`, {
        headers: buildOwnerHeaders(),
      });
      if (!res.ok) {
        throw new Error('Comprovante indisponível.');
      }
      const blob = await res.blob();
      const objUrl = URL.createObjectURL(blob);
      setReceiptBlobUrl(objUrl);
    } catch (err: any) {
      setReceiptError(err?.message || 'Erro ao abrir comprovante.');
    } finally {
      setLoadingReceipt(false);
    }
  };

  const handleCloseReceiptModal = () => {
    if (receiptBlobUrl) {
      URL.revokeObjectURL(receiptBlobUrl);
      setReceiptBlobUrl(null);
    }
    setReceiptModalOrder(null);
    setReceiptError(null);
  };

  const handleApproveOrder = async (order: StoreOrderItem) => {
    setActionOrderCode(order.orderCode);
    try {
      const res = await fetch(`/api/store/orders/${encodeURIComponent(order.orderCode)}/approve`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...buildOwnerHeaders(),
        },
        body: JSON.stringify({ ownerId: collection?.ownerId }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Falha ao aprovar pedido.');
      }
      const data = await res.json();
      await fetchOrders();
      // Sync unlocked indices into collection state in memory
      if (Array.isArray(data?.unlockedIndices) && order.clientEmail) {
        const sanitizedKey = order.clientEmail.replace(/\./g, '_');
        const prevSelections = collection.clientSelections || {};
        const prevClient = prevSelections[sanitizedKey] || {};
        onUpdateCollection(collection.id, {
          clientSelections: {
            ...prevSelections,
            [sanitizedKey]: {
              ...prevClient,
              downloadedIndices: data.unlockedIndices,
              email: order.clientEmail,
              updatedAt: new Date().toISOString(),
            },
          },
        });
      }
      if (receiptModalOrder?.orderCode === order.orderCode) {
        handleCloseReceiptModal();
      }
    } catch (err: any) {
      setOrdersError(err?.message || 'Erro ao aprovar pedido.');
    } finally {
      setActionOrderCode(null);
    }
  };

  const handleRejectOrder = async (order: StoreOrderItem) => {
    setActionOrderCode(order.orderCode);
    try {
      const res = await fetch(`/api/store/orders/${encodeURIComponent(order.orderCode)}/reject`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...buildOwnerHeaders(),
        },
        body: JSON.stringify({
          ownerId: collection?.ownerId,
          reason: 'Comprovante não confirmado no extrato pelo fotógrafo.',
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Falha ao recusar pedido.');
      }
      await fetchOrders();
      if (receiptModalOrder?.orderCode === order.orderCode) {
        handleCloseReceiptModal();
      }
    } catch (err: any) {
      setOrdersError(err?.message || 'Erro ao recusar pedido.');
    } finally {
      setActionOrderCode(null);
    }
  };

  const handleReanalyzeOrder = async (order: StoreOrderItem) => {
    setActionOrderCode(order.orderCode);
    setOrdersError(null);
    try {
      const res = await fetch(`/api/store/orders/${encodeURIComponent(order.orderCode)}/reanalyze`, {
        method: 'POST',
        headers: buildOwnerHeaders(),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok && !data?.manualReview) {
        throw new Error(data.error || data.message || 'Falha ao reanalisar comprovante.');
      }
      await fetchOrders();
      if (data?.approved && Array.isArray(data?.unlockedIndices) && order.clientEmail) {
        const sanitizedKey = order.clientEmail.replace(/\./g, '_');
        const prevSelections = collection.clientSelections || {};
        const prevClient = prevSelections[sanitizedKey] || {};
        onUpdateCollection(collection.id, {
          clientSelections: {
            ...prevSelections,
            [sanitizedKey]: {
              ...prevClient,
              downloadedIndices: data.unlockedIndices,
              email: order.clientEmail,
              updatedAt: new Date().toISOString(),
            },
          },
        });
      }
    } catch (err: any) {
      setOrdersError(err?.message || 'Erro ao reanalisar pedido.');
    } finally {
      setActionOrderCode(null);
    }
  };

  const handleSavePrices = () => {
    onUpdateCollection(collection.id, {
      freePhotos: Math.max(0, Number(freePhotosInput) || 0),
      photoPrice: Math.max(0, Number(photoPriceInput) || 0),
      priceUpdatedAt: new Date().toISOString(),
      __explicitPriceUpdate: true,
    });
    setSavedPricesMsg(true);
    setTimeout(() => setSavedPricesMsg(false), 2500);
  };

  const handleSaveStoreConfig = async () => {
    setIsSavingConfig(true);
    try {
      const cardOn =
        collection?.cardEnabled !== undefined
          ? Boolean(collection.cardEnabled)
          : Boolean(userProfile?.cardEnabled);
      const cardKeysOk =
        Boolean(String(collection?.cardPublicKey || userProfile?.cardPublicKey || '').trim()) &&
        Boolean(String(collection?.cardSecretKey || userProfile?.cardSecretKey || '').trim());
      const paymentConfigured = Boolean((pixEnabled && pixKey.trim()) || (cardOn && cardKeysOk));

      const cleanUpdates = {
        pixEnabled,
        pixKey: pixKey.trim(),
        pixMerchantName: pixMerchantName.trim(),
        pixMerchantCity: pixMerchantCity.trim(),
        pixRecipientDoc: pixRecipientDoc.trim(),
        pixWhatsapp: pixWhatsapp.trim(),
        pixUseUniqueCents,
        paymentConfigured,
      };
      onUpdateCollection(collection.id, cleanUpdates);

      if (syncGlobalPix && (userProfile?.uid || collection?.ownerId)) {
        const targetUid = userProfile?.uid || collection.ownerId;
        await fetch(`/api/users/${encodeURIComponent(targetUid)}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...buildOwnerHeaders(),
          },
          body: JSON.stringify({
            email: userProfile?.email || undefined,
            pixEnabled,
            pixKey: pixKey.trim(),
            pixMerchantName: pixMerchantName.trim(),
            pixMerchantCity: pixMerchantCity.trim(),
            pixRecipientDoc: pixRecipientDoc.trim(),
            pixUseUniqueCents,
            ...(pixWhatsapp.trim() ? { studioPhone: pixWhatsapp.trim() } : {}),
          }),
        }).catch(() => {});
      }

      setSavedConfigMsg(true);
      setTimeout(() => setSavedConfigMsg(false), 2800);
    } finally {
      setIsSavingConfig(false);
    }
  };

  const manualReviewCount = orders.filter((o) => o.status === 'manual_review').length;
  const paidOrders = orders.filter((o) => o.status === 'paid');
  const totalRevenue = paidOrders.reduce((acc, o) => acc + Number(o.expectedAmount || 0), 0);
  const hasPixKeyConfigured = Boolean((pixKey || collection?.pixKey || userProfile?.pixKey || '').trim());
  const isCardConfigured =
    Boolean(collection?.cardEnabled ?? userProfile?.cardEnabled) &&
    Boolean(String(collection?.cardPublicKey || userProfile?.cardPublicKey || '').trim()) &&
    Boolean(String(collection?.cardSecretKey || userProfile?.cardSecretKey || '').trim());
  const isPaymentReady = (pixEnabled && hasPixKeyConfigured) || isCardConfigured;

  const formatBRL = (val: number) =>
    Number(val || 0)
      .toFixed(2)
      .replace('.', ',');

  return (
    <div className="space-y-5">
      {/* Store Activation Card */}
      <div className="border border-gray-200 rounded-xl p-4 shadow-sm bg-[#F8FAFC]">
        <div className="flex justify-between items-start">
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-full bg-[#E0F2FE] flex items-center justify-center text-[#0284C7] shrink-0 mt-0.5">
              <Store className="w-4 h-4" />
            </div>
            <div>
              <div className="text-sm font-bold text-gray-900">Venda de Fotos</div>
              <p className="text-xs text-gray-500 max-w-[150px]">Permita que clientes comprem suas fotos via PIX.</p>
            </div>
          </div>
          <div className="flex flex-col items-end">
            <div
              onClick={() => {
                const newStoreEnabled = !collection.storeEnabled;
                onUpdateCollection(collection.id, {
                  storeEnabled: newStoreEnabled,
                  allowDownload: newStoreEnabled ? false : collection.allowDownload,
                  ...(newStoreEnabled
                    ? {
                        antiPrintEnabled: true,
                        watermarkEnabled: true,
                        watermarkType: collection.watermarkType || 'text',
                        watermarkPattern: collection.watermarkPattern || 'diagonal_stock',
                        watermarkText: collection.watermarkText || 'CÓPIA NÃO AUTORIZADA',
                        watermarkOpacity: typeof collection.watermarkOpacity === 'number' ? collection.watermarkOpacity : 50,
                        paymentConfigured: isPaymentReady,
                        ...(collection.pixEnabled === undefined ? { pixEnabled: true } : {}),
                      }
                    : {}),
                });
              }}
              className={`w-11 h-6 rounded-full flex items-center px-0.5 cursor-pointer transition-colors ${collection.storeEnabled ? 'bg-emerald-500' : 'bg-gray-200'}`}
            >
              <div className={`w-5 h-5 bg-white rounded-full shadow-sm transition-transform ${collection.storeEnabled ? 'translate-x-5' : 'translate-x-0'}`}></div>
            </div>
            <span className={`text-[10px] mt-1 font-bold ${collection.storeEnabled ? 'text-emerald-600' : 'text-gray-400'}`}>
              {collection.storeEnabled ? 'LOJA ATIVA' : 'INATIVA'}
            </span>
          </div>
        </div>
      </div>

      {collection?.storeEnabled && !isPaymentReady && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 space-y-2">
          <div className="flex items-start gap-2 text-red-800">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
            <div className="text-xs leading-snug">
              <p className="font-bold">Configure a parte de pagamento</p>
              <p className="text-[11px] text-red-700 mt-0.5">
                A galeria fica bloqueada para visualização enquanto nenhuma chave PIX ou forma de pagamento estiver salva.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('config')}
            className="w-full py-2 px-3 bg-red-600 hover:bg-red-700 text-white rounded-lg text-[11px] font-bold transition-colors cursor-pointer"
          >
            Configurar Pagamento Agora →
          </button>
        </div>
      )}

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap gap-1 border-b border-gray-200 pb-2">
        <button
          onClick={() => setActiveTab('geral')}
          className={`px-3 py-1.5 text-xs font-semibold rounded-full transition-colors cursor-pointer ${activeTab === 'geral' ? 'bg-[#D05634] text-white' : 'text-gray-600 hover:bg-gray-100'}`}
        >
          Geral
        </button>
        <button
          onClick={() => setActiveTab('marca')}
          className={`px-3 py-1.5 text-xs font-semibold rounded-full transition-colors cursor-pointer ${activeTab === 'marca' ? 'bg-[#D05634] text-white' : 'text-gray-600 hover:bg-gray-100'}`}
        >
          Marca D&apos;água
        </button>
        <button
          onClick={() => setActiveTab('escolhas')}
          className={`px-3 py-1.5 text-xs font-semibold rounded-full transition-colors cursor-pointer ${activeTab === 'escolhas' ? 'bg-[#D05634] text-white' : 'text-gray-600 hover:bg-gray-100'}`}
        >
          Escolhas
        </button>
        <button
          onClick={() => setActiveTab('historico')}
          className={`px-3 py-1.5 text-xs font-semibold rounded-full transition-colors cursor-pointer inline-flex items-center gap-1 ${activeTab === 'historico' ? 'bg-[#D05634] text-white' : 'text-gray-600 hover:bg-gray-100'}`}
        >
          <span>Histórico</span>
          {manualReviewCount > 0 && (
            <span className={`text-[9px] font-black px-1.5 py-0.2 rounded-full ${activeTab === 'historico' ? 'bg-white text-[#D05634]' : 'bg-amber-500 text-white'}`}>
              {manualReviewCount}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveTab('config')}
          className={`px-3 py-1.5 text-xs font-semibold rounded-full transition-colors cursor-pointer inline-flex items-center gap-1 ${activeTab === 'config' ? 'bg-[#D05634] text-white' : 'text-gray-600 hover:bg-gray-100'}`}
        >
          <span>PIX &amp; Config</span>
          {!hasPixKeyConfigured && (
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" title="Chave PIX não configurada" />
          )}
        </button>
      </div>

      {/* TAB: ESCOLHAS */}
      {activeTab === 'escolhas' && (
        <div className="space-y-4">
          <div className="border border-gray-200 rounded-xl p-4 bg-white shadow-sm">
            <h4 className="text-sm font-semibold text-gray-900 mb-1">Escolhas dos Clientes</h4>
            <p className="text-[10px] text-gray-500 mb-4 leading-tight">Visualize as fotos selecionadas e já liberadas por cada cliente.</p>

            <div className="space-y-3">
              {collection.clientSelections && Object.keys(collection.clientSelections).length > 0 ? (
                Object.entries(collection.clientSelections).map(([email, data]: [string, any]) => (
                  <div key={email} className="p-3 border border-gray-100 rounded-lg bg-gray-50/50">
                    <div className="flex justify-between items-center mb-2 gap-2">
                      <span className="text-xs font-bold text-gray-800 truncate">{data.email || email.replace(/_/g, '.')}</span>
                      <div className="flex gap-1 shrink-0">
                        <span className="text-[9px] bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full font-bold">
                          {data.selection?.length || 0} sel.
                        </span>
                        <span className="text-[9px] bg-emerald-50 text-emerald-600 px-2 py-0.5 rounded-full font-bold">
                          {data.downloadedIndices?.length || 0} lib.
                        </span>
                      </div>
                    </div>
                    <div className="grid grid-cols-5 gap-1">
                      {(data.selection || data.downloadedIndices || []).slice(0, 10).map((idx: number) => (
                        <div key={idx} className="aspect-square bg-gray-200 rounded overflow-hidden">
                          {collection.media?.[idx] && (
                            <VaultSafeThumb
                              url={collection.media[idx]}
                              collection={collection}
                              className="w-full h-full object-cover"
                            />
                          )}
                        </div>
                      ))}
                      {(data.selection?.length || 0) > 10 && (
                        <div className="aspect-square bg-gray-100 rounded flex items-center justify-center text-[10px] text-gray-400 font-bold">
                          +{data.selection.length - 10}
                        </div>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8">
                  <ImageIcon className="w-8 h-8 text-gray-200 mx-auto mb-2" />
                  <p className="text-xs text-gray-400">Nenhuma escolha registrada ainda.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB: GERAL */}
      {activeTab === 'geral' && (
        <div className="space-y-4">
          <div className="border border-gray-200 rounded-xl p-4 bg-white shadow-sm">
            <h4 className="text-sm font-semibold text-gray-900 mb-1">Preços e Limites</h4>
            <p className="text-xs text-gray-500 mb-4">Defina a quantidade de fotos gratuitas e o valor adicional.</p>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Fotos Gratuitas</label>
                <input
                  type="number"
                  min="0"
                  value={freePhotosInput}
                  onChange={(e) => setFreePhotosInput(Number(e.target.value))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#D05634]/50 focus:border-[#D05634]"
                />
                <p className="text-[10px] text-gray-400 mt-2 leading-tight">O cliente não pagará por fotos selecionadas até este limite.</p>
              </div>

              <div className="bg-[#FFF0EB] rounded-lg p-3 border border-[#D05634]/20">
                <label className="block text-xs font-semibold text-[#D05634] mb-1">Preço por Foto (R$)</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">R$</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={photoPriceInput}
                    onChange={(e) => setPhotoPriceInput(Number(e.target.value))}
                    className="w-full border border-white rounded-lg pl-8 pr-2 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#D05634]/50 focus:border-[#D05634]"
                  />
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleSavePrices}
              className="mt-4 w-full bg-[#D05634] text-white py-2.5 rounded-lg text-xs font-semibold hover:bg-[#b84a2b] transition-colors cursor-pointer flex items-center justify-center gap-1.5"
            >
              {savedPricesMsg ? (
                <>
                  <Check className="w-3.5 h-3.5" /> Preços Salvos!
                </>
              ) : (
                'Salvar Preços'
              )}
            </button>
          </div>

          {/* PIX Quick Status Box */}
          <div className={`border rounded-xl p-4 shadow-sm ${hasPixKeyConfigured ? 'border-emerald-200 bg-emerald-50/40' : 'border-amber-200 bg-amber-50/50'}`}>
            <div className="flex items-start gap-2.5">
              <div className={`p-1.5 rounded-lg shrink-0 ${hasPixKeyConfigured ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                <QrCode className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-xs font-bold text-gray-900">
                  {hasPixKeyConfigured ? 'PIX Automático Configurado' : 'Configure sua Chave PIX'}
                </div>
                <p className="text-[11px] text-gray-600 mt-0.5 leading-snug">
                  {hasPixKeyConfigured
                    ? `Chave: ${pixKey} · Comprovantes validados automaticamente com liberação imediata das fotos.`
                    : 'Cadastre sua chave PIX (sem taxas de gateway) para gerar QR Code com código identificador e liberar fotos automaticamente.'}
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('config')}
                  className="mt-2.5 text-[11px] font-bold text-[#D05634] hover:underline cursor-pointer"
                >
                  {hasPixKeyConfigured ? 'Editar dados do PIX →' : 'Configurar Chave PIX agora →'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: MARCA D'ÁGUA */}
      {activeTab === 'marca' && (() => {
        const isWmOn =
          collection?.watermarkEnabled !== undefined
            ? Boolean(collection.watermarkEnabled)
            : Boolean(collection?.storeEnabled || collection?.watermarkType);
        const wmPattern =
          collection?.watermarkPattern === 'single' ||
          collection?.watermarkPattern === 'cross_mosaic' ||
          collection?.watermarkPattern === 'diagonal_stock'
            ? collection.watermarkPattern
            : 'diagonal_stock';

        const handleToggleWatermark = () => {
          const nextState = !isWmOn;
          onUpdateCollection(collection.id, {
            watermarkEnabled: nextState,
            ...(nextState
              ? {
                  watermarkType: collection?.watermarkType || 'text',
                  watermarkPattern: collection?.watermarkPattern || 'diagonal_stock',
                  watermarkText: collection?.watermarkText || 'CÓPIA NÃO AUTORIZADA',
                  watermarkOpacity: typeof collection?.watermarkOpacity === 'number' ? collection.watermarkOpacity : 50,
                }
              : {}),
          });
        };

        return (
          <div className="border border-gray-200 rounded-xl p-4 bg-white shadow-sm space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h4 className="text-sm font-semibold text-gray-900">Marca D&apos;água</h4>
                <p className="text-[10px] text-gray-500 mt-0.5 leading-tight">
                  Proteja suas fotos contra prints antes da compra. Após a aprovação do PIX, ela é removida automaticamente.
                </p>
              </div>
              <button
                type="button"
                onClick={handleToggleWatermark}
                className="flex flex-col items-end shrink-0 cursor-pointer"
                title={isWmOn ? 'Desativar marca d’água' : 'Ativar marca d’água'}
              >
                <div className={`w-10 h-5 flex items-center rounded-full p-0.5 transition-colors ${isWmOn ? 'bg-[#D05634]' : 'bg-gray-300'}`}>
                  <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${isWmOn ? 'translate-x-5' : ''}`} />
                </div>
                <span className={`text-[9px] font-bold mt-1 ${isWmOn ? 'text-[#D05634]' : 'text-gray-400'}`}>
                  {isWmOn ? 'ATIVA' : 'INATIVA'}
                </span>
              </button>
            </div>

            {!collection?.storeEnabled && isWmOn && (
              <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-[10px] text-amber-800 leading-snug">
                Ative também <strong>Venda de Fotos</strong> acima para aplicar a proteção comercial na galeria pública.
              </div>
            )}

            <div className={`space-y-4 transition-opacity ${isWmOn ? 'opacity-100' : 'opacity-45 pointer-events-none select-none'}`}>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">Padrão Anti-Print</label>
                <div className="grid grid-cols-1 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onUpdateCollection(collection.id, { watermarkEnabled: true, watermarkPattern: 'diagonal_stock' })}
                    className={`w-full text-left px-3 py-2 rounded-lg border text-xs transition-colors cursor-pointer ${
                      wmPattern === 'diagonal_stock'
                        ? 'bg-[#FFF0EB] border-[#D05634] text-[#D05634]'
                        : 'bg-white border-gray-200 text-gray-700 hover:border-gray-300'
                    }`}
                  >
                    <div className="font-bold flex items-center justify-between">
                      <span>Diagonal Repetida (Banco de Imagens)</span>
                      <span className="text-[9px] uppercase font-black tracking-wider opacity-80">Padrão</span>
                    </div>
                    <div className="text-[10px] opacity-80 mt-0.5">
                      Grade diagonal contínua com contorno duplo e linhas de segurança.
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onUpdateCollection(collection.id, { watermarkEnabled: true, watermarkPattern: 'cross_mosaic' })}
                    className={`w-full text-left px-3 py-2 rounded-lg border text-xs transition-colors cursor-pointer ${
                      wmPattern === 'cross_mosaic'
                        ? 'bg-[#FFF0EB] border-[#D05634] text-[#D05634]'
                        : 'bg-white border-gray-200 text-gray-700 hover:border-gray-300'
                    }`}
                  >
                    <div className="font-bold">Mosaico Cruzado (Máxima Proteção)</div>
                    <div className="text-[10px] opacity-80 mt-0.5">
                      Trama dupla em duas diagonais para dificultar remoção por IA ou edição.
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onUpdateCollection(collection.id, { watermarkEnabled: true, watermarkPattern: 'single' })}
                    className={`w-full text-left px-3 py-2 rounded-lg border text-xs transition-colors cursor-pointer ${
                      wmPattern === 'single'
                        ? 'bg-[#FFF0EB] border-[#D05634] text-[#D05634]'
                        : 'bg-white border-gray-200 text-gray-700 hover:border-gray-300'
                    }`}
                  >
                    <div className="font-bold">Marca Única (Posição 3×3)</div>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-2">Tipo de Marca D&apos;água</label>
                <div className="flex rounded-lg overflow-hidden border border-gray-200 p-1">
                  <button
                    type="button"
                    className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${(!collection.watermarkType || collection.watermarkType === 'text') ? 'bg-[#FFF0EB] text-[#D05634]' : 'text-gray-500 hover:bg-gray-50'}`}
                    onClick={() => onUpdateCollection(collection.id, { watermarkEnabled: true, watermarkType: 'text' })}
                  >
                    Texto
                  </button>
                  <button
                    type="button"
                    className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${collection.watermarkType === 'image' ? 'bg-[#FFF0EB] text-[#D05634]' : 'text-gray-500 hover:bg-gray-50'}`}
                    onClick={() => onUpdateCollection(collection.id, { watermarkEnabled: true, watermarkType: 'image' })}
                  >
                    Imagem/Logo
                  </button>
                </div>
              </div>

              {(!collection.watermarkType || collection.watermarkType === 'text') ? (
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Texto da Marca</label>
                  <input
                    type="text"
                    value={collection.watermarkText ?? 'CÓPIA NÃO AUTORIZADA'}
                    onChange={(e) => onUpdateCollection(collection.id, { watermarkText: e.target.value })}
                    placeholder="CÓPIA NÃO AUTORIZADA"
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#D05634]/50 focus:border-[#D05634]"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">URL da Imagem</label>
                  <input
                    type="text"
                    value={collection.watermarkImage ?? ''}
                    onChange={(e) => onUpdateCollection(collection.id, { watermarkImage: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#D05634]/50 focus:border-[#D05634]"
                    placeholder="https://..."
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Opacidade ({collection.watermarkOpacity ?? 50}%)</label>
                <input
                  type="range"
                  min="10"
                  max="100"
                  value={collection.watermarkOpacity ?? 50}
                  onChange={(e) => onUpdateCollection(collection.id, { watermarkOpacity: Number(e.target.value) })}
                  className="w-full accent-[#D05634] h-1.5 bg-gray-200 rounded-lg appearance-none"
                />
              </div>

              {wmPattern === 'single' && (
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-2">Posição</label>
                  <div className="grid grid-cols-3 gap-2 w-32 mx-auto">
                    {['top-left', 'top-center', 'top-right', 'center-left', 'center', 'center-right', 'bottom-left', 'bottom-center', 'bottom-right'].map((pos) => (
                      <div
                        key={pos}
                        onClick={() => onUpdateCollection(collection.id, { watermarkPosition: pos })}
                        className={`w-10 h-8 border rounded flex flex-col justify-center items-center cursor-pointer transition-colors ${
                          (collection.watermarkPosition || 'center') === pos ? 'bg-[#FFF0EB] border-[#D05634]' : 'bg-white border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <div className={`w-2 h-2 rounded-full ${(collection.watermarkPosition || 'center') === pos ? 'bg-[#D05634]' : 'bg-gray-300'}`} />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="bg-gray-50 border border-gray-100 rounded-lg p-3 text-center">
                <span className="text-[10px] text-gray-500">
                  Aplicada na galeria e na visualização ampliada. As fotos pagas pelo cliente ficam automaticamente sem marca d&apos;água e em alta resolução.
                </span>
              </div>
            </div>
          </div>
        );
      })()}

      {/* TAB: HISTÓRICO DE PEDIDOS PIX (REAL) */}
      {activeTab === 'historico' && (
        <div className="border border-gray-200 rounded-xl p-4 bg-white shadow-sm space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h4 className="text-sm font-semibold text-gray-900">Pedidos &amp; Comprovantes PIX</h4>
              <p className="text-[10px] text-gray-500">Acompanhe aprovações automáticas e revise comprovantes.</p>
            </div>
            <button
              type="button"
              onClick={fetchOrders}
              disabled={loadingOrders}
              className="text-[10px] bg-gray-100 hover:bg-gray-200 text-gray-700 px-2.5 py-1.5 rounded-lg font-semibold transition-colors inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3 h-3 ${loadingOrders ? 'animate-spin' : ''}`} />
              Atualizar
            </button>
          </div>

          {/* KPI Summary */}
          <div className="grid grid-cols-3 gap-2">
            <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-100">
              <div className="text-[9px] uppercase font-bold text-emerald-700">Aprovados</div>
              <div className="text-sm font-black text-emerald-800">{paidOrders.length}</div>
            </div>
            <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-100">
              <div className="text-[9px] uppercase font-bold text-amber-700">Em Análise</div>
              <div className="text-sm font-black text-amber-800">{manualReviewCount}</div>
            </div>
            <div className="p-2.5 rounded-lg bg-gray-50 border border-gray-200">
              <div className="text-[9px] uppercase font-bold text-gray-500">Recebido</div>
              <div className="text-xs font-black text-gray-900 mt-0.5">R$ {formatBRL(totalRevenue)}</div>
            </div>
          </div>

          {ordersError && (
            <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-[11px] text-red-700">
              {ordersError}
            </div>
          )}

          {loadingOrders && orders.length === 0 ? (
            <div className="py-8 text-center text-xs text-gray-400">Carregando pedidos...</div>
          ) : orders.length === 0 ? (
            <div className="py-8 text-center">
              <QrCode className="w-8 h-8 text-gray-200 mx-auto mb-2" />
              <p className="text-xs text-gray-400">Nenhum pedido PIX gerado nesta galeria ainda.</p>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-0.5">
              {orders.map((order) => {
                const isReview = order.status === 'manual_review';
                const isPaid = order.status === 'paid';
                const isRejected = order.status === 'rejected';
                const isFraudAlert = !isPaid && (order.fraudFlag === 'high_risk' || order.fraudFlag === 'suspicious');
                const isBusy = actionOrderCode === order.orderCode;

                return (
                  <div
                    key={order.id}
                    className={`p-3 rounded-xl border transition-all space-y-2 ${
                      isFraudAlert
                        ? 'border-red-400 bg-red-50/60'
                        : isReview
                        ? 'border-amber-300 bg-amber-50/40'
                        : isPaid
                        ? 'border-emerald-200 bg-emerald-50/20'
                        : isRejected
                        ? 'border-red-200 bg-red-50/20'
                        : 'border-gray-200 bg-gray-50/40'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-mono text-[11px] font-black text-gray-900 bg-white px-1.5 py-0.5 rounded border border-gray-200">
                            {order.orderCode}
                          </span>
                          <span
                            className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded-full inline-flex items-center gap-1 ${
                              isPaid
                                ? 'bg-emerald-100 text-emerald-700'
                                : isFraudAlert
                                ? 'bg-red-100 text-red-700'
                                : isReview
                                ? 'bg-amber-100 text-amber-800'
                                : isRejected
                                ? 'bg-red-100 text-red-700'
                                : 'bg-gray-200 text-gray-600'
                            }`}
                          >
                            {isPaid ? (
                              <>
                                <CheckCircle2 className="w-2.5 h-2.5" />
                                {order.approvalMode === 'manual' ? 'Aprovado Manual' : 'Aprovado Auto'}
                              </>
                            ) : isFraudAlert ? (
                              <>
                                <AlertTriangle className="w-2.5 h-2.5" />
                                {order.fraudFlag === 'high_risk' ? 'Alerta Antifraude' : 'Suspeita / Revisar'}
                              </>
                            ) : isReview ? (
                              <>
                                <AlertTriangle className="w-2.5 h-2.5" /> Em Análise
                              </>
                            ) : isRejected ? (
                              <>
                                <XCircle className="w-2.5 h-2.5" /> Recusado
                              </>
                            ) : (
                              <>
                                <Clock className="w-2.5 h-2.5" /> Pendente
                              </>
                            )}
                          </span>
                        </div>
                        <div className="text-xs font-semibold text-gray-800 truncate mt-1">
                          {order.clientName || order.clientEmail}
                        </div>
                        {order.clientName && (
                          <div className="text-[10px] text-gray-400 truncate">{order.clientEmail}</div>
                        )}
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-xs font-black text-[#D05634]">R$ {formatBRL(order.expectedAmount)}</div>
                        <div className="text-[10px] text-gray-400">
                          {order.photoCount || order.photoIndices?.length || 0} fotos
                        </div>
                        <div className="text-[9px] text-gray-400">
                          {new Date(order.createdAt).toLocaleDateString('pt-BR')} {new Date(order.createdAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                    </div>

                    {order.endToEndId && (
                      <div className="text-[9px] font-mono text-gray-500 bg-white/80 border border-gray-100 rounded px-2 py-1 truncate" title={order.endToEndId}>
                        E2E: {order.endToEndId}
                      </div>
                    )}

                    {isFraudAlert && (
                      <div className="p-2 rounded-lg bg-red-100/80 border border-red-200 text-[10px] text-red-900 space-y-1">
                        <div className="font-black uppercase tracking-wider flex items-center justify-between gap-1">
                          <span className="inline-flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3 text-red-600" /> Auditoria Antifraude (IA / Edição)
                          </span>
                          {typeof order.fraudScore === 'number' && order.fraudScore > 0 && (
                            <span className="font-mono text-[9px] bg-red-200/80 px-1.5 py-0.5 rounded">
                              Risco {order.fraudScore}/100
                            </span>
                          )}
                        </div>
                        {Array.isArray(order.fraudSignals) && order.fraudSignals.length > 0 && (
                          <ul className="list-disc pl-4 space-y-0.5 text-[9px] text-red-800 leading-tight">
                            {order.fraudSignals.map((sig, i) => (
                              <li key={i}>{sig}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}

                    {order.validationNotes && (
                      <p className="text-[10px] text-gray-600 leading-snug bg-white/70 rounded p-1.5 border border-gray-100">
                        {order.validationNotes}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      {order.hasReceipt && (
                        <button
                          type="button"
                          onClick={() => handleOpenReceipt(order)}
                          className="px-2.5 py-1.5 rounded-lg bg-white border border-gray-200 hover:border-gray-300 text-gray-700 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Eye className="w-3 h-3" /> Ver Comprovante
                        </button>
                      )}
                      {order.hasReceipt && !isPaid && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleReanalyzeOrder(order)}
                          className="px-2.5 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                        >
                          <RefreshCw className={`w-3 h-3 ${isBusy ? 'animate-spin' : ''}`} /> Reanalisar IA
                        </button>
                      )}
                      {!isPaid && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleApproveOrder(order)}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                        >
                          <Check className="w-3 h-3" /> {isBusy ? 'Liberando...' : 'Aprovar e Liberar'}
                        </button>
                      )}
                      {(order.status === 'manual_review' || order.status === 'pending') && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleRejectOrder(order)}
                          className="px-2 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                        >
                          <XCircle className="w-3 h-3" /> Recusar
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB: CONFIGURAÇÕES PIX & ACESSO */}
      {activeTab === 'config' && (
        <div className="space-y-4">
          {/* PIX Direto (BR Code + Validação Automática) */}
          <div className="border border-emerald-200 rounded-xl p-4 bg-white shadow-sm space-y-3.5">
            <div className="flex justify-between items-start gap-2">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700">
                  <QrCode className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-gray-900">PIX Direto (QR Code + IA)</div>
                  <div className="text-[10px] text-gray-500">Zero taxa de gateway · TXID no BR Code</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPixEnabled(!pixEnabled)}
                className={`w-9 h-5 flex items-center rounded-full p-0.5 cursor-pointer transition-colors ${pixEnabled ? 'bg-emerald-500' : 'bg-gray-300'}`}
              >
                <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${pixEnabled ? 'translate-x-4' : ''}`}></div>
              </button>
            </div>

            {pixEnabled && (
              <div className="space-y-3 pt-1">
                <div>
                  <label className="text-[10px] font-bold text-gray-600 uppercase tracking-wider block mb-1">
                    Chave PIX do Recebedor *
                  </label>
                  <input
                    type="text"
                    value={pixKey}
                    onChange={(e) => setPixKey(e.target.value)}
                    placeholder="CPF, CNPJ, E-mail, Celular ou Chave Aleatória"
                    className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg bg-gray-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold text-gray-600 uppercase tracking-wider block mb-1">
                    Nome Completo / Razão Social *
                  </label>
                  <input
                    type="text"
                    value={pixMerchantName}
                    onChange={(e) => setPixMerchantName(e.target.value)}
                    placeholder="Ex: VIVER DE CASAMENTO LTDA (como aparece no banco)"
                    className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg bg-gray-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                  />
                  <p className="text-[9px] text-gray-400 mt-1">Coloque exatamente o nome/razão social que aparece no banco ao receber um PIX.</p>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-gray-600 uppercase tracking-wider block mb-1">
                    CPF / CNPJ do Recebedor (Recomendado p/ Chave E-mail/Celular)
                  </label>
                  <input
                    type="text"
                    value={pixRecipientDoc}
                    onChange={(e) => setPixRecipientDoc(e.target.value)}
                    placeholder="Ex: 54.419.388/0001-99 ou seu CPF"
                    className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg bg-gray-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                  />
                  <p className="text-[9px] text-gray-400 mt-1">Bancos como Neon e Nubank exibem o CPF/CNPJ no comprovante no lugar da chave PIX.</p>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] font-bold text-gray-600 uppercase tracking-wider block mb-1">
                      Cidade *
                    </label>
                    <input
                      type="text"
                      value={pixMerchantCity}
                      onChange={(e) => setPixMerchantCity(e.target.value)}
                      placeholder="Ex: SALVADOR"
                      className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg bg-gray-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-gray-600 uppercase tracking-wider block mb-1">
                      WhatsApp (Opcional)
                    </label>
                    <input
                      type="tel"
                      value={pixWhatsapp}
                      onChange={(e) => setPixWhatsapp(e.target.value)}
                      placeholder="71999999999"
                      className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg bg-gray-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                    />
                  </div>
                </div>

                {/* Unique Cents Toggle */}
                <label className="flex items-start gap-2.5 p-2.5 rounded-lg bg-emerald-50/60 border border-emerald-100 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pixUseUniqueCents}
                    onChange={(e) => setPixUseUniqueCents(e.target.checked)}
                    className="mt-0.5 accent-emerald-600"
                  />
                  <div>
                    <div className="text-[11px] font-bold text-emerald-900 flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-emerald-600" />
                      Centavos Únicos (R$ 0,01 a R$ 0,20)
                    </div>
                    <p className="text-[10px] text-emerald-800/80 leading-tight mt-0.5">
                      Adiciona centavos únicos por pedido (de R$ 0,01 a R$ 0,20, ex: R$ 60,14) para garantir identificação exata mesmo em bancos que ocultam o TXID.
                    </p>
                  </div>
                </label>

                <label className="flex items-center gap-2 text-[11px] text-gray-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={syncGlobalPix}
                    onChange={(e) => setSyncGlobalPix(e.target.checked)}
                    className="accent-[#D05634]"
                  />
                  <span>Usar estes dados PIX como padrão nas minhas outras galerias</span>
                </label>

                <div className="p-2.5 rounded-lg bg-gray-50 border border-gray-100 flex items-start gap-2 text-[10px] text-gray-500 leading-snug">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    Proteção anti-fraude ativa: trava contra reuso de comprovante (End-to-End ID + hash), perícia contra edição ou comprovantes gerados por IA, validação do padrão Banco Central e conferência de TXID, valor, recebedor e data.
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Acesso à Loja */}
          <div className="border border-gray-200 rounded-xl p-4 bg-white shadow-sm space-y-3">
            <div className="flex justify-between items-start">
              <div className="flex items-center gap-2">
                <div className="p-1 rounded bg-[#FFF0EB] text-[#D05634]">
                  <Lock className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-gray-900">Acesso à Loja</div>
                  <div className="text-[10px] text-gray-500">Login e senha para o cliente entrar</div>
                </div>
              </div>
              <div className="text-[10px] font-bold text-emerald-600">ATIVO</div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-gray-500 block mb-1">Identificação (Login)</label>
                <input
                  type="text"
                  value={collection.storeLogin || ''}
                  onChange={(e) => onUpdateCollection(collection.id, { storeLogin: e.target.value })}
                  placeholder="Ex: cliente01"
                  className="w-full text-xs p-2 border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-[#D05634]"
                />
              </div>
              <div>
                <label className="text-[10px] text-gray-500 block mb-1">Senha de Acesso</label>
                <input
                  type="text"
                  value={collection.storePassword || ''}
                  onChange={(e) => onUpdateCollection(collection.id, { storePassword: e.target.value })}
                  placeholder="Defina uma senha"
                  className="w-full text-xs p-2 border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-[#D05634]"
                />
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={isSavingConfig}
            onClick={handleSaveStoreConfig}
            className="w-full bg-[#D05634] text-white py-2.5 rounded-xl text-xs font-bold hover:bg-[#b84a2b] transition-colors cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50 shadow-sm"
          >
            {savedConfigMsg ? (
              <>
                <Check className="w-4 h-4" /> Configurações PIX Salvas!
              </>
            ) : isSavingConfig ? (
              'Salvando...'
            ) : (
              'Salvar Configurações da Loja'
            )}
          </button>
        </div>
      )}

      {/* Receipt Preview Modal for Photographer */}
      {receiptModalOrder && (
        <div
          className="fixed inset-0 z-[2000] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={handleCloseReceiptModal}
        >
          <div
            className="bg-white rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-hidden shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 border-b border-gray-100 flex items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[#D05634]" />
                  <h3 className="text-base font-bold text-gray-900">
                    Comprovante · Pedido {receiptModalOrder.orderCode}
                  </h3>
                </div>
                <p className="text-xs text-gray-500 mt-0.5">
                  {receiptModalOrder.clientName || receiptModalOrder.clientEmail} · Esperado: <strong>R$ {formatBRL(receiptModalOrder.expectedAmount)}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={handleCloseReceiptModal}
                className="p-2 rounded-full hover:bg-gray-100 text-gray-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 bg-gray-50 flex flex-col items-center gap-4">
              {receiptModalOrder.extractedData && (
                <div className="w-full bg-white border border-gray-200 rounded-2xl p-3.5 grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                  <div>
                    <span className="text-[10px] text-gray-400 uppercase font-bold block">Valor Lido</span>
                    <span className="font-bold text-gray-900">
                      {receiptModalOrder.extractedData.amount != null
                        ? `R$ ${formatBRL(receiptModalOrder.extractedData.amount)}`
                        : 'Não identificado'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-gray-400 uppercase font-bold block">Recebedor Lido</span>
                    <span className="font-semibold text-gray-800 truncate block">
                      {receiptModalOrder.extractedData.receiverName || '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-gray-400 uppercase font-bold block">TXID Encontrado</span>
                    <span className="font-mono font-bold text-gray-800">
                      {receiptModalOrder.extractedData.foundOrderCode || 'Não visível'}
                    </span>
                  </div>
                  {receiptModalOrder.extractedData.endToEndId && (
                    <div className="col-span-2 sm:col-span-3">
                      <span className="text-[10px] text-gray-400 uppercase font-bold block">ID End-to-End</span>
                      <span className="font-mono text-[11px] text-gray-700 break-all">
                        {receiptModalOrder.extractedData.endToEndId}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {loadingReceipt ? (
                <div className="py-16 text-xs text-gray-500">Carregando comprovante...</div>
              ) : receiptError ? (
                <div className="py-16 text-xs text-red-600">{receiptError}</div>
              ) : receiptBlobUrl ? (
                receiptModalOrder.receiptMimeType === 'application/pdf' ? (
                  <iframe
                    src={receiptBlobUrl}
                    title={`Comprovante ${receiptModalOrder.orderCode}`}
                    className="w-full h-[50vh] rounded-xl border border-gray-200 bg-white"
                  />
                ) : (
                  <img
                    src={receiptBlobUrl}
                    alt={`Comprovante ${receiptModalOrder.orderCode}`}
                    className="max-w-full max-h-[55vh] rounded-xl border border-gray-200 shadow-sm object-contain bg-white"
                  />
                )
              ) : null}
            </div>

            {receiptModalOrder.status !== 'paid' && (
              <div className="p-4 border-t border-gray-100 bg-white flex items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={actionOrderCode === receiptModalOrder.orderCode}
                  onClick={() => handleRejectOrder(receiptModalOrder)}
                  className="px-4 py-2.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  Recusar
                </button>
                <button
                  type="button"
                  disabled={actionOrderCode === receiptModalOrder.orderCode}
                  onClick={() => handleApproveOrder(receiptModalOrder)}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shadow-sm"
                >
                  <Check className="w-4 h-4" />
                  Aprovar Manualmente e Liberar Fotos
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
