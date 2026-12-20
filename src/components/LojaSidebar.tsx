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
  Tag,
  Users,
  ReceiptText,
} from 'lucide-react';
import { VaultSafeThumb } from './SecurePhotoProtection';
import { EditorAccordionSection } from './EditorAccordionSection';
import { PaymentGatewaysSettings } from './PaymentGatewaysSettings';
import { PAYMENT_METHOD_LABELS, PaymentMethodId } from '../types/payments';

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
  paymentProvider?: PaymentMethodId | string;
  installmentCount?: number;
  installmentValue?: number;
  checkoutUrl?: string | null;
  whatsappUrl?: string | null;
  environment?: 'sandbox' | 'production' | null;
  createdAt: string;
  paidAt?: string | null;
}

const mapRequestedTabToSection = (tab?: string): string | null => {
  if (tab === 'geral') return 'prices';
  if (tab === 'marca') return 'watermark';
  if (tab === 'escolhas') return 'choices';
  if (tab === 'historico') return 'history';
  if (tab === 'config') return 'pix';
  return null;
};

export function LojaSidebar({ collection, onUpdateCollection, userProfile, requestedTab }: any) {
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({});
  const toggleSection = (key: string) =>
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));

  useEffect(() => {
    const mapped = mapRequestedTabToSection(requestedTab);
    if (mapped) {
      setOpenSections((prev) => ({ ...prev, [mapped]: true }));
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
  const [activeGatewayLabels, setActiveGatewayLabels] = useState<string[]>([]);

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
    if (openSections.history) {
      fetchOrders();
    }
  }, [openSections.history, fetchOrders]);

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

  const clientSelectionsCount = collection?.clientSelections
    ? Object.keys(collection.clientSelections).length
    : 0;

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
  const wmPatternLabel =
    wmPattern === 'cross_mosaic'
      ? 'Mosaico Cruzado'
      : wmPattern === 'single'
      ? 'Marca Única'
      : 'Diagonal';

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
    <div className="space-y-3">
      {/* Clean Header matching Configurações da Galeria */}
      <div className="pb-2 border-b border-gray-100 dark:border-zinc-800">
        <h3 className="text-base font-bold text-gray-900 dark:text-zinc-100 flex items-center gap-2">
          <Store className="w-4 h-4 text-[#D05634]" />
          Loja
        </h3>
        <p className="text-xs text-gray-500 dark:text-zinc-400 mt-1 leading-relaxed">
          Configure preços, marca d&apos;água, pedidos e recebimento via PIX.
        </p>
      </div>

      {/* Store Activation Switch */}
      <div className="py-2.5 border-b border-gray-100 dark:border-zinc-800">
        <div className="flex justify-between items-center gap-3">
          <div className="min-w-0 flex-1">
            <div className="text-xs font-bold uppercase tracking-wider text-gray-800 dark:text-zinc-200">
              Venda de Fotos
            </div>
            <p className="text-[11px] text-gray-500 mt-0.5 leading-snug">
              Permita que clientes comprem suas fotos via PIX.
            </p>
          </div>
          <div className="flex flex-col items-end shrink-0">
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
              className={`w-10 h-5 rounded-full flex items-center px-0.5 cursor-pointer transition-colors ${collection.storeEnabled ? 'bg-emerald-500' : 'bg-gray-200'}`}
            >
              <div className={`w-4 h-4 bg-white rounded-full shadow-sm transition-transform ${collection.storeEnabled ? 'translate-x-5' : 'translate-x-0'}`}></div>
            </div>
            <span className={`text-[9px] mt-1 font-bold uppercase ${collection.storeEnabled ? 'text-emerald-600' : 'text-gray-400'}`}>
              {collection.storeEnabled ? 'Ativa' : 'Inativa'}
            </span>
          </div>
        </div>
      </div>

      {collection?.storeEnabled && !isPaymentReady && (
        <div className="py-2.5 border-b border-red-200 space-y-1.5">
          <div className="flex items-start gap-2 text-red-700">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-red-600" />
            <div className="text-[11px] leading-snug">
              <span className="font-bold">Configure o pagamento: </span>
              galeria bloqueada enquanto nenhuma chave PIX estiver salva.
            </div>
          </div>
          <button
            type="button"
            onClick={() => setOpenSections((prev) => ({ ...prev, pix: true }))}
            className="text-[11px] font-bold text-red-600 hover:underline cursor-pointer"
          >
            Configurar Pagamento Agora →
          </button>
        </div>
      )}

      {/* Closed-by-default cascade accordions */}
      <div>
        <EditorAccordionSection
          title="Preços e Limites"
          icon={<Tag className="w-4 h-4" />}
          summary={`R$ ${formatBRL(photoPriceInput)}/foto · ${freePhotosInput} grátis`}
          isOpen={Boolean(openSections.prices)}
          onToggle={() => toggleSection('prices')}
        >
          <p className="text-[11px] text-gray-500 leading-snug">
            Defina a quantidade de fotos gratuitas e o valor adicional.
          </p>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-gray-700 mb-1">Fotos Gratuitas</label>
              <input
                type="number"
                min="0"
                value={freePhotosInput}
                onChange={(e) => setFreePhotosInput(Number(e.target.value))}
                className="w-full border border-gray-200 rounded-lg px-2.5 py-2 text-xs bg-white focus:outline-none focus:border-[#D05634]"
              />
              <p className="text-[10px] text-gray-400 mt-1 leading-tight">Limite gratuito por cliente.</p>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-gray-700 mb-1">Preço por Foto</label>
              <div className="relative">
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 text-xs">R$</span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={photoPriceInput}
                  onChange={(e) => setPhotoPriceInput(Number(e.target.value))}
                  className="w-full border border-gray-200 rounded-lg pl-8 pr-2 py-2 text-xs bg-white focus:outline-none focus:border-[#D05634]"
                />
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSavePrices}
            className="w-full bg-[#D05634] text-white py-2 rounded-lg text-xs font-semibold hover:bg-[#b84a2b] transition-colors cursor-pointer flex items-center justify-center gap-1.5"
          >
            {savedPricesMsg ? (
              <>
                <Check className="w-3.5 h-3.5" /> Preços Salvos!
              </>
            ) : (
              'Salvar Preços'
            )}
          </button>

          <div className="pt-3 border-t border-gray-100 flex items-start gap-2">
            <QrCode className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${hasPixKeyConfigured ? 'text-emerald-600' : 'text-amber-600'}`} />
            <div className="flex-1 min-w-0">
              <div className="text-[11px] font-semibold text-gray-800">
                {hasPixKeyConfigured ? 'PIX configurado' : 'Chave PIX pendente'}
              </div>
              <p className="text-[10.5px] text-gray-500 mt-0.5 leading-snug">
                {hasPixKeyConfigured
                  ? `Chave: ${pixKey}`
                  : 'Cadastre sua chave PIX para receber e liberar fotos automaticamente.'}
              </p>
              <button
                type="button"
                onClick={() => setOpenSections((prev) => ({ ...prev, pix: true }))}
                className="mt-1 text-[11px] font-semibold text-[#D05634] hover:underline cursor-pointer"
              >
                {hasPixKeyConfigured ? 'Editar dados do PIX →' : 'Configurar Chave PIX →'}
              </button>
            </div>
          </div>
        </EditorAccordionSection>

        <EditorAccordionSection
          title="Marca D'água"
          icon={<ShieldCheck className="w-4 h-4" />}
          summary={`${isWmOn ? 'Ativa' : 'Inativa'} · ${wmPatternLabel}`}
          isOpen={Boolean(openSections.watermark)}
          onToggle={() => toggleSection('watermark')}
        >
          <div className="flex items-start justify-between gap-2 pb-3 border-b border-gray-100">
            <p className="text-[11px] text-gray-500 leading-snug">
              Protege fotos antes da compra e remove automaticamente após aprovação do PIX.
            </p>
            <button
              type="button"
              onClick={handleToggleWatermark}
              className="flex flex-col items-end shrink-0 cursor-pointer"
              title={isWmOn ? 'Desativar marca d’água' : 'Ativar marca d’água'}
            >
              <div className={`w-9 h-5 flex items-center rounded-full p-0.5 transition-colors ${isWmOn ? 'bg-[#D05634]' : 'bg-gray-200'}`}>
                <div className={`bg-white w-4 h-4 rounded-full shadow-xs transform transition-transform ${isWmOn ? 'translate-x-4' : ''}`} />
              </div>
            </button>
          </div>

          {!collection?.storeEnabled && isWmOn && (
            <p className="text-[10.5px] text-amber-700 leading-snug pb-2 border-b border-amber-100">
              Ative também <strong>Venda de Fotos</strong> acima para aplicar a proteção na galeria pública.
            </p>
          )}

          <div className={`space-y-4 transition-opacity ${isWmOn ? 'opacity-100' : 'opacity-45 pointer-events-none select-none'}`}>
            <div>
              <label className="block text-[11px] font-semibold text-gray-700 mb-1">Padrão Anti-Print</label>
              <div className="divide-y divide-gray-100">
                {[
                  {
                    id: 'diagonal_stock',
                    title: 'Diagonal Repetida',
                    subtitle: 'Grade diagonal contínua (padrão).',
                  },
                  {
                    id: 'cross_mosaic',
                    title: 'Mosaico Cruzado',
                    subtitle: 'Trama dupla de máxima proteção.',
                  },
                  {
                    id: 'single',
                    title: 'Marca Única (3×3)',
                    subtitle: 'Apenas uma marca posicionável.',
                  },
                ].map((opt) => {
                  const active = wmPattern === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onUpdateCollection(collection.id, { watermarkEnabled: true, watermarkPattern: opt.id })}
                      className="w-full py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer group"
                    >
                      <div className="min-w-0">
                        <div className={`text-xs font-semibold transition-colors ${active ? 'text-[#D05634]' : 'text-gray-800 group-hover:text-[#D05634]'}`}>
                          {opt.title}
                        </div>
                        <div className="text-[10.5px] text-gray-400 mt-0.5">{opt.subtitle}</div>
                      </div>
                      <Check className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-[#D05634] opacity-100' : 'opacity-0'}`} />
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-gray-700 mb-1.5">Tipo de Marca D&apos;água</label>
              <div className="grid grid-cols-2 border-b border-gray-200">
                <button
                  type="button"
                  className={`pb-2 text-xs font-semibold border-b-2 -mb-px transition-colors cursor-pointer ${
                    (!collection.watermarkType || collection.watermarkType === 'text')
                      ? 'border-[#D05634] text-[#D05634]'
                      : 'border-transparent text-gray-500 hover:text-gray-800'
                  }`}
                  onClick={() => onUpdateCollection(collection.id, { watermarkEnabled: true, watermarkType: 'text' })}
                >
                  Texto
                </button>
                <button
                  type="button"
                  className={`pb-2 text-xs font-semibold border-b-2 -mb-px transition-colors cursor-pointer ${
                    collection.watermarkType === 'image'
                      ? 'border-[#D05634] text-[#D05634]'
                      : 'border-transparent text-gray-500 hover:text-gray-800'
                  }`}
                  onClick={() => onUpdateCollection(collection.id, { watermarkEnabled: true, watermarkType: 'image' })}
                >
                  Imagem/Logo
                </button>
              </div>
            </div>

            {(!collection.watermarkType || collection.watermarkType === 'text') ? (
              <div>
                <label className="block text-[11px] font-semibold text-gray-700 mb-1">Texto da Marca</label>
                <input
                  type="text"
                  value={collection.watermarkText ?? 'CÓPIA NÃO AUTORIZADA'}
                  onChange={(e) => onUpdateCollection(collection.id, { watermarkText: e.target.value })}
                  placeholder="CÓPIA NÃO AUTORIZADA"
                  className="w-full border border-gray-200 rounded-lg px-2.5 py-2 text-xs focus:outline-none focus:border-[#D05634]"
                />
              </div>
            ) : (
              <div>
                <label className="block text-[11px] font-semibold text-gray-700 mb-1">URL da Imagem</label>
                <input
                  type="text"
                  value={collection.watermarkImage ?? ''}
                  onChange={(e) => onUpdateCollection(collection.id, { watermarkImage: e.target.value })}
                  className="w-full border border-gray-200 rounded-lg px-2.5 py-2 text-xs focus:outline-none focus:border-[#D05634]"
                  placeholder="https://..."
                />
              </div>
            )}

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-semibold text-gray-700">Opacidade</label>
                <span className="text-[11px] text-gray-400 tabular-nums">{collection.watermarkOpacity ?? 50}%</span>
              </div>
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
                <label className="block text-[11px] font-semibold text-gray-700 mb-2">Posição</label>
                <div className="grid grid-cols-3 gap-2 w-32 mx-auto">
                  {['top-left', 'top-center', 'top-right', 'center-left', 'center', 'center-right', 'bottom-left', 'bottom-center', 'bottom-right'].map((pos) => (
                    <button
                      type="button"
                      key={pos}
                      onClick={() => onUpdateCollection(collection.id, { watermarkPosition: pos })}
                      className={`w-9 h-7 border-b-2 flex justify-center items-center cursor-pointer transition-colors ${
                        (collection.watermarkPosition || 'center') === pos ? 'border-[#D05634]' : 'border-gray-200 hover:border-gray-400'
                      }`}
                    >
                      <div className={`w-2 h-2 rounded-full ${(collection.watermarkPosition || 'center') === pos ? 'bg-[#D05634]' : 'bg-gray-300'}`} />
                    </button>
                  ))}
                </div>
              </div>
            )}

            <p className="text-[10.5px] text-gray-400 leading-snug pt-2 border-t border-gray-100">
              Fotos pagas ficam automaticamente sem marca d&apos;água e em alta resolução.
            </p>
          </div>
        </EditorAccordionSection>

        <EditorAccordionSection
          title="Escolhas dos Clientes"
          icon={<Users className="w-4 h-4" />}
          summary={`${clientSelectionsCount} ${clientSelectionsCount === 1 ? 'cliente' : 'clientes'}`}
          isOpen={Boolean(openSections.choices)}
          onToggle={() => toggleSection('choices')}
        >
          <p className="text-[11px] text-gray-500 leading-snug">
            Fotos selecionadas e liberadas por cada cliente.
          </p>

          <div className="divide-y divide-gray-100">
            {collection.clientSelections && Object.keys(collection.clientSelections).length > 0 ? (
              Object.entries(collection.clientSelections).map(([email, data]: [string, any]) => (
                <div key={email} className="py-3 first:pt-1">
                  <div className="flex justify-between items-center mb-2 gap-2">
                    <span className="text-xs font-semibold text-gray-800 truncate">{data.email || email.replace(/_/g, '.')}</span>
                    <div className="flex gap-2 shrink-0 text-[10px] font-semibold">
                      <span className="text-gray-500">
                        {data.selection?.length || 0} sel.
                      </span>
                      <span className="text-emerald-600">
                        {data.downloadedIndices?.length || 0} lib.
                      </span>
                    </div>
                  </div>
                  <div className="grid grid-cols-5 gap-1">
                    {(data.selection || data.downloadedIndices || []).slice(0, 10).map((idx: number) => (
                      <div key={idx} className="aspect-square bg-gray-100 rounded overflow-hidden">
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
              <div className="text-center py-6">
                <ImageIcon className="w-7 h-7 text-gray-200 mx-auto mb-1.5" />
                <p className="text-xs text-gray-400">Nenhuma escolha registrada ainda.</p>
              </div>
            )}
          </div>
        </EditorAccordionSection>

        <EditorAccordionSection
          title="Histórico de Pedidos"
          icon={<ReceiptText className="w-4 h-4" />}
          summary={
            manualReviewCount > 0
              ? `${manualReviewCount} em análise · ${orders.length} ${orders.length === 1 ? 'pedido' : 'pedidos'}`
              : `${orders.length} ${orders.length === 1 ? 'pedido' : 'pedidos'}`
          }
          isOpen={Boolean(openSections.history)}
          onToggle={() => toggleSection('history')}
        >
          <div className="flex justify-between items-center gap-2">
            <p className="text-[11px] text-gray-500">Aprovações automáticas e comprovantes PIX.</p>
            <button
              type="button"
              onClick={fetchOrders}
              disabled={loadingOrders}
              className="text-[11px] text-[#D05634] hover:underline font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50 shrink-0"
            >
              <RefreshCw className={`w-3 h-3 ${loadingOrders ? 'animate-spin' : ''}`} />
              Atualizar
            </button>
          </div>

          {/* Flat Hairline KPI Summary */}
          <div className="grid grid-cols-3 gap-2 py-2.5 border-y border-gray-100">
            <div>
              <div className="text-[9px] uppercase font-bold text-emerald-700">Aprovados</div>
              <div className="text-sm font-black text-emerald-800 tabular-nums">{paidOrders.length}</div>
            </div>
            <div>
              <div className="text-[9px] uppercase font-bold text-amber-700">Em Análise</div>
              <div className="text-sm font-black text-amber-800 tabular-nums">{manualReviewCount}</div>
            </div>
            <div>
              <div className="text-[9px] uppercase font-bold text-gray-400">Recebido</div>
              <div className="text-xs font-black text-gray-900 mt-0.5 tabular-nums">R$ {formatBRL(totalRevenue)}</div>
            </div>
          </div>

          {ordersError && (
            <p className="text-[11px] text-red-600">{ordersError}</p>
          )}

          {loadingOrders && orders.length === 0 ? (
            <div className="py-6 text-center text-xs text-gray-400">Carregando pedidos...</div>
          ) : orders.length === 0 ? (
            <div className="py-6 text-center">
              <QrCode className="w-7 h-7 text-gray-200 mx-auto mb-1.5" />
              <p className="text-xs text-gray-400">Nenhum pedido PIX gerado ainda.</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100 max-h-[460px] overflow-y-auto pr-0.5">
              {orders.map((order) => {
                const isReview = order.status === 'manual_review';
                const isPaid = order.status === 'paid';
                const isRejected = order.status === 'rejected';
                const isFraudAlert = !isPaid && (order.fraudFlag === 'high_risk' || order.fraudFlag === 'suspicious');
                const isBusy = actionOrderCode === order.orderCode;

                return (
                  <div
                    key={order.id}
                    className={`py-3 first:pt-1 space-y-2 ${isFraudAlert ? 'border-l-2 border-red-500 pl-2.5' : ''}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-mono text-[11px] font-bold text-gray-900">
                            {order.orderCode}
                          </span>
                          <span
                            className={`text-[9px] font-bold uppercase inline-flex items-center gap-1 ${
                              isPaid
                                ? 'text-emerald-700'
                                : isFraudAlert
                                ? 'text-red-700'
                                : isReview
                                ? 'text-amber-700'
                                : isRejected
                                ? 'text-red-600'
                                : 'text-gray-500'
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
                                {order.fraudFlag === 'high_risk' ? 'Alerta Antifraude' : 'Suspeita'}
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
                        <div className="text-xs font-semibold text-gray-800 truncate mt-0.5">
                          {order.clientName || order.clientEmail}
                        </div>
                        {order.clientName && (
                          <div className="text-[10px] text-gray-400 truncate">{order.clientEmail}</div>
                        )}
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-xs font-black text-[#D05634] tabular-nums">R$ {formatBRL(order.expectedAmount)}</div>
                        <div className="text-[10px] text-gray-400">
                          {order.photoCount || order.photoIndices?.length || 0} fotos
                        </div>
                        {order.paymentProvider && (
                          <div className="text-[9px] font-semibold text-gray-500">
                            {PAYMENT_METHOD_LABELS[order.paymentProvider as PaymentMethodId] || order.paymentProvider}
                            {order.installmentCount && order.installmentCount > 1 ? ` · ${order.installmentCount}x` : ''}
                          </div>
                        )}
                        <div className="text-[9px] text-gray-400">
                          {new Date(order.createdAt).toLocaleDateString('pt-BR')} {new Date(order.createdAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                    </div>

                    {order.endToEndId && (
                      <div className="text-[9px] font-mono text-gray-400 truncate" title={order.endToEndId}>
                        E2E: {order.endToEndId}
                      </div>
                    )}

                    {isFraudAlert && (
                      <div className="text-[10px] text-red-700 space-y-1">
                        <div className="font-bold uppercase tracking-wider flex items-center justify-between gap-1">
                          <span className="inline-flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3 text-red-600" /> Auditoria Antifraude
                          </span>
                          {typeof order.fraudScore === 'number' && order.fraudScore > 0 && (
                            <span className="font-mono text-[9px]">
                              Risco {order.fraudScore}/100
                            </span>
                          )}
                        </div>
                        {Array.isArray(order.fraudSignals) && order.fraudSignals.length > 0 && (
                          <ul className="list-disc pl-4 space-y-0.5 text-[9.5px] text-red-700 leading-tight">
                            {order.fraudSignals.map((sig, i) => (
                              <li key={i}>{sig}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}

                    {order.validationNotes && (
                      <p className="text-[10.5px] text-gray-500 leading-snug">
                        {order.validationNotes}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {order.hasReceipt && (
                        <button
                          type="button"
                          onClick={() => handleOpenReceipt(order)}
                          className="text-[11px] font-semibold text-gray-700 hover:text-[#D05634] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Eye className="w-3 h-3" /> Ver Comprovante
                        </button>
                      )}
                      {order.hasReceipt && !isPaid && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleReanalyzeOrder(order)}
                          className="text-[11px] font-semibold text-blue-600 hover:underline inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                        >
                          <RefreshCw className={`w-3 h-3 ${isBusy ? 'animate-spin' : ''}`} /> Reanalisar IA
                        </button>
                      )}
                      {!isPaid && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleApproveOrder(order)}
                          className="px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                        >
                          <Check className="w-3 h-3" /> {isBusy ? 'Liberando...' : 'Aprovar'}
                        </button>
                      )}
                      {(order.status === 'manual_review' || order.status === 'pending') && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleRejectOrder(order)}
                          className="text-[11px] font-semibold text-red-600 hover:underline inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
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
        </EditorAccordionSection>

        <EditorAccordionSection
          title="Pagamentos e Acesso"
          icon={<QrCode className="w-4 h-4" />}
          summary={`${hasPixKeyConfigured ? 'PIX' : 'Pendente'}${activeGatewayLabels.length > 0 ? ` + ${activeGatewayLabels.length}` : ''}`}
          isOpen={Boolean(openSections.pix)}
          onToggle={() => toggleSection('pix')}
        >
          {/* PIX Direto (Preferencial) */}
          <div className="space-y-3.5 pb-4 border-b border-gray-100">
            <div className="flex justify-between items-start gap-2">
              <div>
                <div className="text-xs font-bold text-gray-900 flex items-center gap-1.5 flex-wrap">
                  <span>PIX Direto (Chave + Comprovante)</span>
                  <span className="text-[9px] font-bold uppercase text-emerald-700">Preferencial</span>
                </div>
                <div className="text-[11px] text-gray-500">Zero taxa de gateway · TXID no BR Code</div>
              </div>
              <button
                type="button"
                onClick={() => setPixEnabled(!pixEnabled)}
                className={`w-9 h-5 flex items-center rounded-full p-0.5 cursor-pointer transition-colors shrink-0 ${pixEnabled ? 'bg-emerald-500' : 'bg-gray-200'}`}
              >
                <div className={`bg-white w-4 h-4 rounded-full shadow-xs transform transition-transform ${pixEnabled ? 'translate-x-4' : ''}`}></div>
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
                    className="w-full text-xs px-2.5 py-2 border border-gray-200 rounded-lg bg-white focus:outline-none focus:border-[#D05634]"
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
                    placeholder="Ex: STUDIO LTDA (como aparece no banco)"
                    className="w-full text-xs px-2.5 py-2 border border-gray-200 rounded-lg bg-white focus:outline-none focus:border-[#D05634]"
                  />
                  <p className="text-[10px] text-gray-400 mt-1">Nome exatamente como aparece ao receber um PIX.</p>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-gray-600 uppercase tracking-wider block mb-1">
                    CPF / CNPJ do Recebedor
                  </label>
                  <input
                    type="text"
                    value={pixRecipientDoc}
                    onChange={(e) => setPixRecipientDoc(e.target.value)}
                    placeholder="Ex: 54.419.388/0001-99 ou CPF"
                    className="w-full text-xs px-2.5 py-2 border border-gray-200 rounded-lg bg-white focus:outline-none focus:border-[#D05634]"
                  />
                  <p className="text-[10px] text-gray-400 mt-1">Recomendado para chave e-mail/celular.</p>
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
                      placeholder="SALVADOR"
                      className="w-full text-xs px-2.5 py-2 border border-gray-200 rounded-lg bg-white focus:outline-none focus:border-[#D05634]"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-gray-600 uppercase tracking-wider block mb-1">
                      WhatsApp
                    </label>
                    <input
                      type="tel"
                      value={pixWhatsapp}
                      onChange={(e) => setPixWhatsapp(e.target.value)}
                      placeholder="71999999999"
                      className="w-full text-xs px-2.5 py-2 border border-gray-200 rounded-lg bg-white focus:outline-none focus:border-[#D05634]"
                    />
                  </div>
                </div>

                <label className="flex items-start gap-2.5 pt-2 border-t border-gray-100 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pixUseUniqueCents}
                    onChange={(e) => setPixUseUniqueCents(e.target.checked)}
                    className="mt-0.5 accent-[#D05634]"
                  />
                  <div>
                    <div className="text-[11px] font-semibold text-gray-800 flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-[#D05634]" />
                      Centavos Únicos (R$ 0,01 a R$ 0,20)
                    </div>
                    <p className="text-[10px] text-gray-500 leading-tight mt-0.5">
                      Garante identificação exata mesmo em bancos que ocultam o TXID.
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
                  <span>Usar como padrão nas outras galerias</span>
                </label>

                <p className="flex items-start gap-2 text-[10px] text-gray-400 leading-snug pt-2 border-t border-gray-100">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    Proteção anti-fraude ativa: trava contra reuso, perícia contra edição e conferência de TXID, valor, recebedor e data.
                  </span>
                </p>
              </div>
            )}
          </div>

          {/* Acesso à Loja */}
          <div className="space-y-3">
            <div className="flex justify-between items-start gap-2">
              <div className="flex items-start gap-2">
                <Lock className="w-3.5 h-3.5 text-[#D05634] shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-bold text-gray-900">Acesso à Loja</div>
                  <div className="text-[11px] text-gray-500">Login e senha para o cliente entrar</div>
                </div>
              </div>
              <span className="text-[9px] font-bold uppercase text-emerald-600">Ativo</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-gray-500 block mb-1">Login</label>
                <input
                  type="text"
                  value={collection.storeLogin || ''}
                  onChange={(e) => onUpdateCollection(collection.id, { storeLogin: e.target.value })}
                  placeholder="cliente01"
                  className="w-full text-xs px-2.5 py-2 border border-gray-200 rounded-lg bg-white focus:outline-none focus:border-[#D05634]"
                />
              </div>
              <div>
                <label className="text-[10px] text-gray-500 block mb-1">Senha</label>
                <input
                  type="text"
                  value={collection.storePassword || ''}
                  onChange={(e) => onUpdateCollection(collection.id, { storePassword: e.target.value })}
                  placeholder="Defina uma senha"
                  className="w-full text-xs px-2.5 py-2 border border-gray-200 rounded-lg bg-white focus:outline-none focus:border-[#D05634]"
                />
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={isSavingConfig}
            onClick={handleSaveStoreConfig}
            className="w-full bg-[#D05634] text-white py-2.5 rounded-lg text-xs font-bold hover:bg-[#b84a2b] transition-colors cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            {savedConfigMsg ? (
              <>
                <Check className="w-4 h-4" /> Configurações PIX e Acesso Salvas!
              </>
            ) : isSavingConfig ? (
              'Salvando...'
            ) : (
              'Salvar PIX e Acesso'
            )}
          </button>

          {/* Gateways alternativos: WhatsApp crédito, Asaas, Mercado Pago, Pagar.me, Stripe, InfinitePay */}
          <PaymentGatewaysSettings
            ownerId={userProfile?.uid || collection?.ownerId}
            userEmail={userProfile?.email}
            fallbackPhone={pixWhatsapp || userProfile?.studioPhone || ''}
            onConfigSummaryChange={setActiveGatewayLabels}
          />
        </EditorAccordionSection>
      </div>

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
