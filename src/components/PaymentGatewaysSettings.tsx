import React, { useState, useEffect, useCallback } from 'react';
import {
  ChevronDown,
  Check,
  Copy,
  CreditCard,
  Loader2,
  MessageCircle,
  Globe,
  Link2,
  ShieldCheck,
  Trash2,
  AlertCircle,
  CheckCircle2,
  Zap,
} from 'lucide-react';
import {
  OwnerPaymentConfigView,
  PaymentMethodId,
  GatewayEnvironment,
  PAYMENT_METHOD_LABELS,
  DEFAULT_WHATSAPP_CREDIT_TEMPLATE,
} from '../types/payments';

interface PaymentGatewaysSettingsProps {
  ownerId?: string;
  userEmail?: string;
  fallbackPhone?: string;
  onConfigSummaryChange?: (activeLabels: string[]) => void;
}

type ProviderKey = 'whatsapp_credit' | 'asaas' | 'mercadopago' | 'pagarme' | 'stripe' | 'infinitepay';

const Toggle = ({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label?: string;
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label || 'Ativar método'}
    onClick={(e) => {
      e.stopPropagation();
      onChange(!checked);
    }}
    className={`w-9 h-5 flex items-center rounded-full p-0.5 cursor-pointer transition-colors shrink-0 ${
      checked ? 'bg-emerald-500' : 'bg-gray-200'
    }`}
  >
    <div
      className={`bg-white w-4 h-4 rounded-full shadow-xs transform transition-transform ${
        checked ? 'translate-x-4' : ''
      }`}
    />
  </button>
);

export function PaymentGatewaysSettings({
  ownerId,
  userEmail,
  fallbackPhone = '',
  onConfigSummaryChange,
}: PaymentGatewaysSettingsProps) {
  const [config, setConfig] = useState<OwnerPaymentConfigView | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedOk, setSavedOk] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [openProvider, setOpenProvider] = useState<ProviderKey | null>(null);
  const [copiedWebhook, setCopiedWebhook] = useState<string | null>(null);

  // Ephemeral secret key drafts (never persisted to localStorage)
  const [asaasApiKeyDraft, setAsaasApiKeyDraft] = useState('');
  const [asaasWebhookDraft, setAsaasWebhookDraft] = useState('');
  const [mpTokenDraft, setMpTokenDraft] = useState('');
  const [pgKeyDraft, setPgKeyDraft] = useState('');
  const [stripeKeyDraft, setStripeKeyDraft] = useState('');
  const [stripeWebhookDraft, setStripeWebhookDraft] = useState('');

  // Clear flags
  const [clearFlags, setClearFlags] = useState<Record<string, boolean>>({});

  // Connection test status per provider
  const [testingProvider, setTestingProvider] = useState<ProviderKey | null>(null);
  const [testResults, setTestResults] = useState<Record<string, { ok: boolean; message: string }>>({});

  const buildHeaders = useCallback((): Record<string, string> => {
    const h: Record<string, string> = {};
    if (ownerId) h['x-user-id'] = String(ownerId);
    if (userEmail) h['x-user-email'] = String(userEmail);
    return h;
  }, [ownerId, userEmail]);

  const emitSummary = useCallback(
    (cfg: OwnerPaymentConfigView | null) => {
      if (!onConfigSummaryChange || !cfg) return;
      const active: string[] = [];
      if (cfg.asaas.enabled && cfg.asaas.apiKey.configured) active.push('Asaas');
      if (cfg.mercadopago.enabled && cfg.mercadopago.accessToken.configured) active.push('Mercado Pago');
      if (cfg.pagarme.enabled && cfg.pagarme.secretKey.configured) active.push('Pagar.me');
      if (cfg.stripe.enabled && cfg.stripe.secretKey.configured) active.push('Stripe');
      if (cfg.infinitepay.enabled && (cfg.infinitepay.handle || cfg.infinitepay.customLinkBase)) active.push('InfinitePay');
      if (cfg.whatsappCredit.enabled && cfg.whatsappCredit.phone.replace(/\D/g, '').length >= 8) active.push('WhatsApp');
      onConfigSummaryChange(active);
    },
    [onConfigSummaryChange]
  );

  const loadConfig = useCallback(async () => {
    if (!ownerId && !userEmail) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const qs = ownerId ? `?ownerId=${encodeURIComponent(ownerId)}` : '';
      const res = await fetch(`/api/payments/config${qs}`, {
        headers: buildHeaders(),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Não foi possível carregar os gateways.');
      }
      const data: OwnerPaymentConfigView = await res.json();
      if (!data.whatsappCredit.phone && fallbackPhone) {
        data.whatsappCredit.phone = fallbackPhone;
      }
      setConfig(data);
      emitSummary(data);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Erro ao carregar gateways de pagamento.');
    } finally {
      setLoading(false);
    }
  }, [ownerId, userEmail, fallbackPhone, buildHeaders, emitSummary]);

  useEffect(() => {
    loadConfig();
  }, [loadConfig]);

  const handleSave = async () => {
    if (!config) return;
    setSaving(true);
    setErrorMsg(null);
    setSavedOk(false);
    try {
      const payload = {
        ownerId,
        preferredMethod: config.preferredMethod,
        whatsappCredit: config.whatsappCredit,
        asaas: {
          enabled: config.asaas.enabled,
          environment: config.asaas.environment,
          apiKey: asaasApiKeyDraft.trim() || undefined,
          clearApiKey: Boolean(clearFlags.asaasApiKey),
          webhookToken: asaasWebhookDraft.trim() || undefined,
          clearWebhookToken: Boolean(clearFlags.asaasWebhookToken),
          walletId: config.asaas.walletId,
          maxInstallments: config.asaas.maxInstallments,
          interestFreeInstallments: config.asaas.interestFreeInstallments,
          minInstallmentValue: config.asaas.minInstallmentValue,
          allowCreditCard: config.asaas.allowCreditCard,
          allowPix: config.asaas.allowPix,
          allowBoleto: config.asaas.allowBoleto,
        },
        mercadopago: {
          enabled: config.mercadopago.enabled,
          environment: config.mercadopago.environment,
          accessToken: mpTokenDraft.trim() || undefined,
          clearAccessToken: Boolean(clearFlags.mpToken),
          publicKey: config.mercadopago.publicKey,
          maxInstallments: config.mercadopago.maxInstallments,
          allowCreditCard: config.mercadopago.allowCreditCard,
          allowPix: config.mercadopago.allowPix,
        },
        pagarme: {
          enabled: config.pagarme.enabled,
          environment: config.pagarme.environment,
          secretKey: pgKeyDraft.trim() || undefined,
          clearSecretKey: Boolean(clearFlags.pgKey),
          maxInstallments: config.pagarme.maxInstallments,
          allowCreditCard: config.pagarme.allowCreditCard,
          allowPix: config.pagarme.allowPix,
        },
        stripe: {
          enabled: config.stripe.enabled,
          environment: config.stripe.environment,
          secretKey: stripeKeyDraft.trim() || undefined,
          clearSecretKey: Boolean(clearFlags.stripeKey),
          webhookSecret: stripeWebhookDraft.trim() || undefined,
          clearWebhookSecret: Boolean(clearFlags.stripeWebhook),
          currency: config.stripe.currency,
        },
        infinitepay: config.infinitepay,
      };

      const res = await fetch('/api/payments/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...buildHeaders() },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Erro ao salvar gateways.');
      }
      setConfig(data);
      emitSummary(data);
      setAsaasApiKeyDraft('');
      setAsaasWebhookDraft('');
      setMpTokenDraft('');
      setPgKeyDraft('');
      setStripeKeyDraft('');
      setStripeWebhookDraft('');
      setClearFlags({});
      setSavedOk(true);
      setTimeout(() => setSavedOk(false), 3000);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Erro ao salvar configurações.');
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async (provider: ProviderKey) => {
    setTestingProvider(provider);
    setTestResults((prev) => ({ ...prev, [provider]: undefined as any }));
    try {
      const res = await fetch('/api/payments/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...buildHeaders() },
        body: JSON.stringify({ ownerId, provider }),
      });
      const data = await res.json().catch(() => ({ ok: false, message: 'Resposta inválida.' }));
      setTestResults((prev) => ({
        ...prev,
        [provider]: { ok: Boolean(data.ok), message: String(data.message || '') },
      }));
    } catch {
      setTestResults((prev) => ({
        ...prev,
        [provider]: { ok: false, message: 'Erro de conexão ao testar gateway.' },
      }));
    } finally {
      setTestingProvider(null);
    }
  };

  const copyWebhook = (key: string, url: string) => {
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedWebhook(key);
    setTimeout(() => setCopiedWebhook(null), 2000);
  };

  if (loading && !config) {
    return (
      <div className="py-4 flex items-center gap-2 text-xs text-gray-400">
        <Loader2 className="w-3.5 h-3.5 animate-spin" /> Carregando gateways...
      </div>
    );
  }

  if (!config) return null;

  const renderWebhookRow = (providerKey: 'asaas' | 'mercadopago' | 'pagarme' | 'stripe', url: string) => (
    <div className="pt-2 border-t border-gray-100">
      <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block mb-1">
        URL de Webhook
      </label>
      <div className="flex items-center gap-1.5">
        <input
          type="text"
          readOnly
          value={url}
          className="flex-1 min-w-0 text-[10px] font-mono px-2 py-1.5 border border-gray-200 rounded-lg bg-gray-50 text-gray-600"
        />
        <button
          type="button"
          onClick={() => copyWebhook(providerKey, url)}
          className="px-2 py-1.5 border border-gray-200 rounded-lg text-[10px] font-semibold text-gray-600 hover:text-gray-900 cursor-pointer shrink-0 flex items-center gap-1"
          title="Copiar URL de Webhook"
        >
          {copiedWebhook === providerKey ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
        </button>
      </div>
    </div>
  );

  const renderEnvSelector = (
    env: GatewayEnvironment,
    onChange: (next: GatewayEnvironment) => void
  ) => (
    <div>
      <label className="text-[10px] font-bold text-gray-600 uppercase tracking-wider block mb-1">
        Ambiente
      </label>
      <div className="grid grid-cols-2 gap-1.5">
        {(['sandbox', 'production'] as GatewayEnvironment[]).map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => onChange(opt)}
            className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors ${
              env === opt
                ? opt === 'production'
                  ? 'border-emerald-500 text-emerald-700 bg-emerald-50/40'
                  : 'border-amber-500 text-amber-700 bg-amber-50/40'
                : 'border-gray-200 text-gray-500 hover:border-gray-300'
            }`}
          >
            {opt === 'sandbox' ? 'Sandbox (Teste)' : 'Produção'}
          </button>
        ))}
      </div>
    </div>
  );

  const renderSecretInput = (
    label: string,
    draftValue: string,
    onDraftChange: (v: string) => void,
    masked: { configured: boolean; hint: string },
    clearKey: string,
    placeholder: string
  ) => {
    const markedClear = Boolean(clearFlags[clearKey]);
    return (
      <div>
        <div className="flex items-center justify-between gap-2 mb-1">
          <label className="text-[10px] font-bold text-gray-600 uppercase tracking-wider">
            {label}
          </label>
          {masked.configured && !markedClear && (
            <span className="inline-flex items-center gap-1 text-[10px] text-emerald-600 font-semibold">
              Salva ({masked.hint})
              <button
                type="button"
                onClick={() => setClearFlags((prev) => ({ ...prev, [clearKey]: true }))}
                className="text-gray-400 hover:text-red-500 cursor-pointer"
                title="Remover chave salva"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </span>
          )}
          {markedClear && (
            <span className="text-[10px] text-red-500 font-semibold">Será removida ao salvar</span>
          )}
        </div>
        <input
          type="password"
          autoComplete="new-password"
          value={draftValue}
          onChange={(e) => {
            onDraftChange(e.target.value);
            if (markedClear) {
              setClearFlags((prev) => ({ ...prev, [clearKey]: false }));
            }
          }}
          placeholder={masked.configured && !markedClear ? 'Deixe vazio para manter a chave salva' : placeholder}
          className="w-full text-xs px-2.5 py-2 border border-gray-200 rounded-lg bg-white focus:outline-none focus:border-[#D05634] font-mono"
        />
      </div>
    );
  };

  const renderTestButton = (provider: ProviderKey) => {
    const isBusy = testingProvider === provider;
    const res = testResults[provider];
    return (
      <div className="space-y-1.5 pt-1">
        <button
          type="button"
          disabled={isBusy}
          onClick={() => handleTest(provider)}
          className="w-full py-1.5 px-3 border border-gray-200 hover:border-[#D05634] text-gray-700 hover:text-[#D05634] rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          {isBusy ? <Loader2 className="w-3 h-3 animate-spin" /> : <Zap className="w-3 h-3" />}
          Testar conexão (salve antes)
        </button>
        {res?.message && (
          <p
            className={`text-[10.5px] leading-snug flex items-start gap-1.5 ${
              res.ok ? 'text-emerald-700' : 'text-red-600'
            }`}
          >
            {res.ok ? (
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            )}
            <span>{res.message}</span>
          </p>
        )}
      </div>
    );
  };

  const toggleRow = (key: ProviderKey) =>
    setOpenProvider((prev) => (prev === key ? null : key));

  const renderAccordionRow = (
    key: ProviderKey,
    icon: React.ReactNode,
    title: string,
    subtitle: string,
    enabled: boolean,
    onToggleEnabled: (next: boolean) => void,
    configured: boolean,
    children: React.ReactNode
  ) => {
    const isOpen = openProvider === key;
    return (
      <div className="border-b border-gray-100 last:border-b-0">
        <div
          onClick={() => toggleRow(key)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              toggleRow(key);
            }
          }}
          className="py-3 flex items-center justify-between gap-2 cursor-pointer select-none"
        >
          <div className="flex items-start gap-2 min-w-0">
            <span className="mt-0.5 text-gray-500 shrink-0">{icon}</span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-xs font-bold text-gray-900 truncate">{title}</span>
                {enabled && configured && (
                  <span className="text-[9px] font-bold uppercase text-emerald-600">Ativo</span>
                )}
                {enabled && !configured && (
                  <span className="text-[9px] font-bold uppercase text-amber-600">Pendente</span>
                )}
              </div>
              <p className="text-[10.5px] text-gray-500 truncate">{subtitle}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Toggle
              checked={enabled}
              onChange={(next) => {
                onToggleEnabled(next);
                if (next && !isOpen) setOpenProvider(key);
              }}
              label={`Ativar ${title}`}
            />
            <ChevronDown
              className={`w-3.5 h-3.5 text-gray-400 transition-transform ${
                isOpen ? 'rotate-180' : ''
              }`}
            />
          </div>
        </div>
        {isOpen && <div className="pb-4 space-y-3 pl-5">{children}</div>}
      </div>
    );
  };

  return (
    <div className="space-y-3 pt-3 border-t border-gray-100">
      {/* Preferred method selector */}
      <div className="space-y-1.5">
        <label className="text-[10px] font-bold text-gray-600 uppercase tracking-wider block">
          Método Preferencial no Checkout
        </label>
        <select
          value={config.preferredMethod}
          onChange={(e) =>
            setConfig((prev) =>
              prev ? { ...prev, preferredMethod: e.target.value as PaymentMethodId } : prev
            )
          }
          className="w-full text-xs px-2.5 py-2 border border-gray-200 rounded-lg bg-white focus:outline-none focus:border-[#D05634]"
        >
          {(Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethodId[]).map((id) => (
            <option key={id} value={id}>
              {PAYMENT_METHOD_LABELS[id]}
              {id === 'pix_manual' ? ' (Recomendado · Zero taxa)' : ''}
            </option>
          ))}
        </select>
        <p className="text-[10px] text-gray-400 leading-snug">
          A chave PIX própria com envio de comprovante permanece recomendada e aparece primeiro por padrão.
        </p>
      </div>

      {/* Expandable payment alternatives */}
      <div className="border-t border-gray-100">
        {/* 1. WhatsApp Credit Link */}
        {renderAccordionRow(
          'whatsapp_credit',
          <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />,
          'WhatsApp (Link de Crédito)',
          'Alternativa sem gateway · Envia valor exato',
          config.whatsappCredit.enabled,
          (next) =>
            setConfig((p) =>
              p ? { ...p, whatsappCredit: { ...p.whatsappCredit, enabled: next } } : p
            ),
          config.whatsappCredit.phone.replace(/\D/g, '').length >= 10,
          <>
            <div>
              <label className="text-[10px] font-bold text-gray-600 uppercase tracking-wider block mb-1">
                Número do WhatsApp (com DDD) *
              </label>
              <input
                type="tel"
                value={config.whatsappCredit.phone}
                onChange={(e) =>
                  setConfig((p) =>
                    p ? { ...p, whatsappCredit: { ...p.whatsappCredit, phone: e.target.value } } : p
                  )
                }
                placeholder="Ex: 5571999999999"
                className="w-full text-xs px-2.5 py-2 border border-gray-200 rounded-lg bg-white focus:outline-none focus:border-[#D05634]"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold text-gray-600 uppercase tracking-wider block mb-1">
                Máximo de parcelas sugeridas
              </label>
              <select
                value={config.whatsappCredit.maxInstallments}
                onChange={(e) =>
                  setConfig((p) =>
                    p
                      ? {
                          ...p,
                          whatsappCredit: {
                            ...p.whatsappCredit,
                            maxInstallments: Number(e.target.value),
                          },
                        }
                      : p
                  )
                }
                className="w-full text-xs px-2.5 py-2 border border-gray-200 rounded-lg bg-white focus:outline-none focus:border-[#D05634]"
              >
                {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>
                    Até {n}x no cartão
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[10px] font-bold text-gray-600 uppercase tracking-wider block mb-1">
                Mensagem automática
              </label>
              <textarea
                rows={3}
                value={config.whatsappCredit.messageTemplate}
                onChange={(e) =>
                  setConfig((p) =>
                    p
                      ? {
                          ...p,
                          whatsappCredit: {
                            ...p.whatsappCredit,
                            messageTemplate: e.target.value,
                          },
                        }
                      : p
                  )
                }
                placeholder={DEFAULT_WHATSAPP_CREDIT_TEMPLATE}
                className="w-full text-[11px] px-2.5 py-2 border border-gray-200 rounded-lg bg-white focus:outline-none focus:border-[#D05634] resize-none"
              />
              <p className="text-[9.5px] text-gray-400 mt-1">
                Variáveis: {'{pedido}'}, {'{galeria}'}, {'{qtd_fotos}'}, {'{valor}'}, {'{parcelas}'}, {'{cliente}'}
              </p>
            </div>
            {renderTestButton('whatsapp_credit')}
          </>
        )}

        {/* 2. Asaas */}
        {renderAccordionRow(
          'asaas',
          <CreditCard className="w-3.5 h-3.5 text-blue-600" />,
          'Asaas',
          config.asaas.maxInstallments > 1
            ? `Parcelamento até ${config.asaas.maxInstallments}x · Pix / Cartão / Boleto`
            : 'Checkout transparente · Split / Subcontas',
          config.asaas.enabled,
          (next) =>
            setConfig((p) => (p ? { ...p, asaas: { ...p.asaas, enabled: next } } : p)),
          config.asaas.apiKey.configured,
          <>
            {renderEnvSelector(config.asaas.environment, (env) =>
              setConfig((p) => (p ? { ...p, asaas: { ...p.asaas, environment: env } } : p))
            )}
            {renderSecretInput(
              'Chave de API Asaas *',
              asaasApiKeyDraft,
              setAsaasApiKeyDraft,
              config.asaas.apiKey,
              'asaasApiKey',
              '$aact_...'
            )}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] font-bold text-gray-600 uppercase tracking-wider block mb-1">
                  Máx. Parcelas
                </label>
                <select
                  value={config.asaas.maxInstallments}
                  onChange={(e) =>
                    setConfig((p) =>
                      p ? { ...p, asaas: { ...p.asaas, maxInstallments: Number(e.target.value) } } : p
                    )
                  }
                  className="w-full text-xs px-2 py-2 border border-gray-200 rounded-lg bg-white focus:outline-none focus:border-[#D05634]"
                >
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
                    <option key={n} value={n}>
                      {n === 1 ? 'À vista (1x)' : `Até ${n}x`}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-bold text-gray-600 uppercase tracking-wider block mb-1">
                  Sem Juros
                </label>
                <select
                  value={config.asaas.interestFreeInstallments}
                  onChange={(e) =>
                    setConfig((p) =>
                      p
                        ? {
                            ...p,
                            asaas: {
                              ...p.asaas,
                              interestFreeInstallments: Number(e.target.value),
                            },
                          }
                        : p
                    )
                  }
                  className="w-full text-xs px-2 py-2 border border-gray-200 rounded-lg bg-white focus:outline-none focus:border-[#D05634]"
                >
                  <option value={0}>Nenhuma</option>
                  {Array.from({ length: config.asaas.maxInstallments }, (_, i) => i + 1).map((n) => (
                    <option key={n} value={n}>
                      Até {n}x
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="text-[10px] font-bold text-gray-600 uppercase tracking-wider block mb-1">
                Valor mínimo da parcela (R$)
              </label>
              <input
                type="number"
                min={0}
                step={1}
                value={config.asaas.minInstallmentValue}
                onChange={(e) =>
                  setConfig((p) =>
                    p
                      ? {
                          ...p,
                          asaas: { ...p.asaas, minInstallmentValue: Number(e.target.value) || 0 },
                        }
                      : p
                  )
                }
                className="w-full text-xs px-2.5 py-2 border border-gray-200 rounded-lg bg-white focus:outline-none focus:border-[#D05634]"
              />
            </div>
            <div className="space-y-1.5">
              <span className="text-[10px] font-bold text-gray-600 uppercase tracking-wider block">
                Formas aceitas no Asaas
              </span>
              <div className="flex flex-wrap gap-3 text-[11px] text-gray-700">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.asaas.allowCreditCard}
                    onChange={(e) =>
                      setConfig((p) =>
                        p ? { ...p, asaas: { ...p.asaas, allowCreditCard: e.target.checked } } : p
                      )
                    }
                    className="accent-[#D05634]"
                  />
                  Cartão
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.asaas.allowPix}
                    onChange={(e) =>
                      setConfig((p) =>
                        p ? { ...p, asaas: { ...p.asaas, allowPix: e.target.checked } } : p
                      )
                    }
                    className="accent-[#D05634]"
                  />
                  Pix
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.asaas.allowBoleto}
                    onChange={(e) =>
                      setConfig((p) =>
                        p ? { ...p, asaas: { ...p.asaas, allowBoleto: e.target.checked } } : p
                      )
                    }
                    className="accent-[#D05634]"
                  />
                  Boleto
                </label>
              </div>
            </div>
            <div>
              <label className="text-[10px] font-bold text-gray-600 uppercase tracking-wider block mb-1">
                Wallet ID (Split / Subconta — opcional)
              </label>
              <input
                type="text"
                value={config.asaas.walletId}
                onChange={(e) =>
                  setConfig((p) =>
                    p ? { ...p, asaas: { ...p.asaas, walletId: e.target.value } } : p
                  )
                }
                placeholder="UUID da subconta Asaas"
                className="w-full text-xs px-2.5 py-2 border border-gray-200 rounded-lg bg-white focus:outline-none focus:border-[#D05634] font-mono"
              />
            </div>
            {renderSecretInput(
              'Token do Webhook (opcional)',
              asaasWebhookDraft,
              setAsaasWebhookDraft,
              config.asaas.webhookToken,
              'asaasWebhookToken',
              'Header asaas-access-token'
            )}
            {renderWebhookRow('asaas', config.webhookUrls.asaas)}
            {renderTestButton('asaas')}
          </>
        )}

        {/* 3. Mercado Pago */}
        {renderAccordionRow(
          'mercadopago',
          <CreditCard className="w-3.5 h-3.5 text-sky-500" />,
          'Mercado Pago',
          'Checkout Pro · Cartão parcelado e Pix',
          config.mercadopago.enabled,
          (next) =>
            setConfig((p) => (p ? { ...p, mercadopago: { ...p.mercadopago, enabled: next } } : p)),
          config.mercadopago.accessToken.configured,
          <>
            {renderEnvSelector(config.mercadopago.environment, (env) =>
              setConfig((p) => (p ? { ...p, mercadopago: { ...p.mercadopago, environment: env } } : p))
            )}
            {renderSecretInput(
              'Access Token *',
              mpTokenDraft,
              setMpTokenDraft,
              config.mercadopago.accessToken,
              'mpToken',
              'APP_USR-...'
            )}
            <div>
              <label className="text-[10px] font-bold text-gray-600 uppercase tracking-wider block mb-1">
                Public Key (opcional)
              </label>
              <input
                type="text"
                value={config.mercadopago.publicKey}
                onChange={(e) =>
                  setConfig((p) =>
                    p ? { ...p, mercadopago: { ...p.mercadopago, publicKey: e.target.value } } : p
                  )
                }
                placeholder="APP_USR-..."
                className="w-full text-xs px-2.5 py-2 border border-gray-200 rounded-lg bg-white focus:outline-none focus:border-[#D05634] font-mono"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold text-gray-600 uppercase tracking-wider block mb-1">
                Máx. Parcelas
              </label>
              <select
                value={config.mercadopago.maxInstallments}
                onChange={(e) =>
                  setConfig((p) =>
                    p
                      ? { ...p, mercadopago: { ...p.mercadopago, maxInstallments: Number(e.target.value) } }
                      : p
                  )
                }
                className="w-full text-xs px-2.5 py-2 border border-gray-200 rounded-lg bg-white focus:outline-none focus:border-[#D05634]"
              >
                {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>
                    {n === 1 ? 'À vista (1x)' : `Até ${n}x`}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-wrap gap-3 text-[11px] text-gray-700">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.mercadopago.allowCreditCard}
                  onChange={(e) =>
                    setConfig((p) =>
                      p
                        ? { ...p, mercadopago: { ...p.mercadopago, allowCreditCard: e.target.checked } }
                        : p
                    )
                  }
                  className="accent-[#D05634]"
                />
                Cartão
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.mercadopago.allowPix}
                  onChange={(e) =>
                    setConfig((p) =>
                      p ? { ...p, mercadopago: { ...p.mercadopago, allowPix: e.target.checked } } : p
                    )
                  }
                  className="accent-[#D05634]"
                />
                Pix
              </label>
            </div>
            {renderWebhookRow('mercadopago', config.webhookUrls.mercadopago)}
            {renderTestButton('mercadopago')}
          </>
        )}

        {/* 4. Pagar.me */}
        {renderAccordionRow(
          'pagarme',
          <CreditCard className="w-3.5 h-3.5 text-emerald-700" />,
          'Pagar.me',
          'Alta conversão no crédito parcelado (v5)',
          config.pagarme.enabled,
          (next) =>
            setConfig((p) => (p ? { ...p, pagarme: { ...p.pagarme, enabled: next } } : p)),
          config.pagarme.secretKey.configured,
          <>
            {renderEnvSelector(config.pagarme.environment, (env) =>
              setConfig((p) => (p ? { ...p, pagarme: { ...p.pagarme, environment: env } } : p))
            )}
            {renderSecretInput(
              'Secret Key (sk_...) *',
              pgKeyDraft,
              setPgKeyDraft,
              config.pagarme.secretKey,
              'pgKey',
              'sk_test_... ou sk_...'
            )}
            <div>
              <label className="text-[10px] font-bold text-gray-600 uppercase tracking-wider block mb-1">
                Máx. Parcelas
              </label>
              <select
                value={config.pagarme.maxInstallments}
                onChange={(e) =>
                  setConfig((p) =>
                    p ? { ...p, pagarme: { ...p.pagarme, maxInstallments: Number(e.target.value) } } : p
                  )
                }
                className="w-full text-xs px-2.5 py-2 border border-gray-200 rounded-lg bg-white focus:outline-none focus:border-[#D05634]"
              >
                {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>
                    {n === 1 ? 'À vista (1x)' : `Até ${n}x`}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-wrap gap-3 text-[11px] text-gray-700">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.pagarme.allowCreditCard}
                  onChange={(e) =>
                    setConfig((p) =>
                      p ? { ...p, pagarme: { ...p.pagarme, allowCreditCard: e.target.checked } } : p
                    )
                  }
                  className="accent-[#D05634]"
                />
                Cartão
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.pagarme.allowPix}
                  onChange={(e) =>
                    setConfig((p) =>
                      p ? { ...p, pagarme: { ...p.pagarme, allowPix: e.target.checked } } : p
                    )
                  }
                  className="accent-[#D05634]"
                />
                Pix
              </label>
            </div>
            {renderWebhookRow('pagarme', config.webhookUrls.pagarme)}
            {renderTestButton('pagarme')}
          </>
        )}

        {/* 5. Stripe */}
        {renderAccordionRow(
          'stripe',
          <Globe className="w-3.5 h-3.5 text-indigo-600" />,
          'Stripe',
          `Cobrança internacional (${config.stripe.currency.toUpperCase()})`,
          config.stripe.enabled,
          (next) =>
            setConfig((p) => (p ? { ...p, stripe: { ...p.stripe, enabled: next } } : p)),
          config.stripe.secretKey.configured,
          <>
            {renderSecretInput(
              'Secret Key (sk_test_ / sk_live_) *',
              stripeKeyDraft,
              setStripeKeyDraft,
              config.stripe.secretKey,
              'stripeKey',
              'sk_live_...'
            )}
            <div>
              <label className="text-[10px] font-bold text-gray-600 uppercase tracking-wider block mb-1">
                Moeda
              </label>
              <select
                value={config.stripe.currency}
                onChange={(e) =>
                  setConfig((p) =>
                    p
                      ? {
                          ...p,
                          stripe: { ...p.stripe, currency: e.target.value as 'brl' | 'usd' | 'eur' },
                        }
                      : p
                  )
                }
                className="w-full text-xs px-2.5 py-2 border border-gray-200 rounded-lg bg-white focus:outline-none focus:border-[#D05634]"
              >
                <option value="brl">BRL — Real (R$)</option>
                <option value="usd">USD — Dólar ($)</option>
                <option value="eur">EUR — Euro (€)</option>
              </select>
            </div>
            {renderSecretInput(
              'Webhook Secret (whsec_ — opcional)',
              stripeWebhookDraft,
              setStripeWebhookDraft,
              config.stripe.webhookSecret,
              'stripeWebhook',
              'whsec_...'
            )}
            {renderWebhookRow('stripe', config.webhookUrls.stripe)}
            {renderTestButton('stripe')}
          </>
        )}

        {/* 6. InfinitePay */}
        {renderAccordionRow(
          'infinitepay',
          <Link2 className="w-3.5 h-3.5 text-lime-700" />,
          'InfinitePay',
          'Link externo rápido · Pix taxa zero',
          config.infinitepay.enabled,
          (next) =>
            setConfig((p) => (p ? { ...p, infinitepay: { ...p.infinitepay, enabled: next } } : p)),
          Boolean(config.infinitepay.handle || config.infinitepay.customLinkBase),
          <>
            <div>
              <label className="text-[10px] font-bold text-gray-600 uppercase tracking-wider block mb-1">
                InfiniteTag (sem @) *
              </label>
              <input
                type="text"
                value={config.infinitepay.handle}
                onChange={(e) =>
                  setConfig((p) =>
                    p ? { ...p, infinitepay: { ...p.infinitepay, handle: e.target.value } } : p
                  )
                }
                placeholder="ex: seu-estudio"
                className="w-full text-xs px-2.5 py-2 border border-gray-200 rounded-lg bg-white focus:outline-none focus:border-[#D05634]"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold text-gray-600 uppercase tracking-wider block mb-1">
                Link HTTPS personalizado (opcional)
              </label>
              <input
                type="url"
                value={config.infinitepay.customLinkBase}
                onChange={(e) =>
                  setConfig((p) =>
                    p
                      ? { ...p, infinitepay: { ...p.infinitepay, customLinkBase: e.target.value } }
                      : p
                  )
                }
                placeholder="https://checkout.infinitepay.io/..."
                className="w-full text-xs px-2.5 py-2 border border-gray-200 rounded-lg bg-white focus:outline-none focus:border-[#D05634]"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold text-gray-600 uppercase tracking-wider block mb-1">
                Observação exibida ao cliente
              </label>
              <input
                type="text"
                value={config.infinitepay.note}
                onChange={(e) =>
                  setConfig((p) =>
                    p ? { ...p, infinitepay: { ...p.infinitepay, note: e.target.value } } : p
                  )
                }
                placeholder="Ex: Aceita Pix taxa zero e cartão"
                className="w-full text-xs px-2.5 py-2 border border-gray-200 rounded-lg bg-white focus:outline-none focus:border-[#D05634]"
              />
            </div>
            {renderTestButton('infinitepay')}
          </>
        )}
      </div>

      {errorMsg && (
        <p className="text-[11px] text-red-600 flex items-start gap-1.5">
          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </p>
      )}

      <button
        type="button"
        disabled={saving}
        onClick={handleSave}
        className="w-full bg-gray-900 hover:bg-black text-white py-2.5 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50"
      >
        {saving ? (
          <>
            <Loader2 className="w-3.5 h-3.5 animate-spin" /> Salvando gateways...
          </>
        ) : savedOk ? (
          <>
            <Check className="w-3.5 h-3.5 text-emerald-400" /> Gateways Salvos!
          </>
        ) : (
          'Salvar Gateways de Pagamento'
        )}
      </button>

      <p className="flex items-start gap-1.5 text-[10px] text-gray-400 leading-snug">
        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
        <span>
          Suas chaves de API ficam guardadas apenas no servidor e nunca são enviadas ao navegador dos clientes.
        </span>
      </p>
    </div>
  );
}
