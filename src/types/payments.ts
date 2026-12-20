export type PaymentMethodId =
  | 'pix_manual'
  | 'whatsapp_credit'
  | 'asaas'
  | 'mercadopago'
  | 'pagarme'
  | 'stripe'
  | 'infinitepay';

export type GatewayEnvironment = 'sandbox' | 'production';

export interface MaskedSecretField {
  configured: boolean;
  hint: string;
}

export interface WhatsappCreditConfigView {
  enabled: boolean;
  phone: string;
  messageTemplate: string;
  maxInstallments: number;
}

export interface AsaasConfigView {
  enabled: boolean;
  environment: GatewayEnvironment;
  apiKey: MaskedSecretField;
  webhookToken: MaskedSecretField;
  walletId: string;
  maxInstallments: number;
  interestFreeInstallments: number;
  minInstallmentValue: number;
  allowCreditCard: boolean;
  allowPix: boolean;
  allowBoleto: boolean;
}

export interface MercadoPagoConfigView {
  enabled: boolean;
  environment: GatewayEnvironment;
  accessToken: MaskedSecretField;
  publicKey: string;
  maxInstallments: number;
  allowCreditCard: boolean;
  allowPix: boolean;
}

export interface PagarmeConfigView {
  enabled: boolean;
  environment: GatewayEnvironment;
  secretKey: MaskedSecretField;
  maxInstallments: number;
  allowCreditCard: boolean;
  allowPix: boolean;
}

export interface StripeConfigView {
  enabled: boolean;
  environment: GatewayEnvironment;
  secretKey: MaskedSecretField;
  webhookSecret: MaskedSecretField;
  currency: 'brl' | 'usd' | 'eur';
}

export interface InfinitePayConfigView {
  enabled: boolean;
  handle: string;
  customLinkBase: string;
  note: string;
}

export interface OwnerPaymentConfigView {
  preferredMethod: PaymentMethodId;
  whatsappCredit: WhatsappCreditConfigView;
  asaas: AsaasConfigView;
  mercadopago: MercadoPagoConfigView;
  pagarme: PagarmeConfigView;
  stripe: StripeConfigView;
  infinitepay: InfinitePayConfigView;
  webhookUrls: {
    asaas: string;
    mercadopago: string;
    pagarme: string;
    stripe: string;
  };
  updatedAt?: string | null;
}

export interface PublicPaymentOption {
  id: PaymentMethodId;
  label: string;
  subtitle: string;
  preferred: boolean;
  supportsInstallments: boolean;
  maxInstallments: number;
  interestFreeInstallments: number;
  minInstallmentValue: number;
  environment?: GatewayEnvironment;
  billingTypes?: {
    creditCard?: boolean;
    pix?: boolean;
    boleto?: boolean;
  };
  currency?: 'brl' | 'usd' | 'eur';
  handle?: string;
  note?: string;
  whatsappPhoneConfigured?: boolean;
}

export interface PublicPaymentOptionsResponse {
  collectionId: string;
  preferredMethod: PaymentMethodId;
  hasAnyMethod: boolean;
  methods: PublicPaymentOption[];
}

export const PAYMENT_METHOD_LABELS: Record<PaymentMethodId, string> = {
  pix_manual: 'PIX Direto',
  whatsapp_credit: 'WhatsApp (Crédito)',
  asaas: 'Asaas',
  mercadopago: 'Mercado Pago',
  pagarme: 'Pagar.me',
  stripe: 'Stripe',
  infinitepay: 'InfinitePay',
};

export const DEFAULT_WHATSAPP_CREDIT_TEMPLATE =
  'Olá! Gostaria de solicitar um link de pagamento no cartão de crédito para o pedido {pedido} da galeria "{galeria}" ({qtd_fotos} fotos) no valor de {valor}, em até {parcelas}x.';
