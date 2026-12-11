// Official Banco Central PIX BR Code (EMV) payload generator with CRC16-CCITT,
// custom TXID (field 62 -> 05) and payment description (field 26 -> 02).

function formatField(id: string, value: string): string {
  const length = value.length.toString().padStart(2, '0');
  return `${id}${length}${value}`;
}

export function normalizePixText(text: string, maxLength: number): string {
  return (text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Remove accents
    .replace(/[^a-zA-Z0-9 ]/g, '')   // Remove special characters
    .replace(/\s+/g, ' ')
    .trim()
    .substring(0, maxLength);
}

export function calculatePixCRC16(payload: string): string {
  let crc = 0xffff;
  const polynomial = 0x1021;

  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = (crc << 1) ^ polynomial;
      } else {
        crc <<= 1;
      }
      crc &= 0xffff;
    }
  }

  return crc.toString(16).toUpperCase().padStart(4, '0');
}

export interface PixPayloadParams {
  pixKey: string;
  merchantName: string;
  merchantCity: string;
  amount: number;
  txid: string; // Ex: "FP8492A1" (max 25 alphanumeric chars)
  description?: string;
}

export function sanitizePixKey(rawKey: string): string {
  const trimmed = (rawKey || '').trim();
  if (!trimmed) return '';
  // Email or EVP random key (UUID with hyphens) keep as-is
  if (trimmed.includes('@') || /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(trimmed)) {
    return trimmed;
  }
  // Phone starting with + keeps + and digits
  if (trimmed.startsWith('+')) {
    return '+' + trimmed.replace(/\D/g, '');
  }
  // Formatted CPF/CNPJ or Brazilian phone: strip punctuation
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length === 11 || digits.length === 14) {
    // Check if looks like formatted phone e.g. (11) 99999-9999 -> convert to +55
    if (/[()]/.test(trimmed) && digits.length === 11) {
      return `+55${digits}`;
    }
    return digits;
  }
  if (digits.length === 10 && /[()]/.test(trimmed)) {
    return `+55${digits}`;
  }
  return trimmed;
}

export function generatePixOrderCode(prefix = 'FP'): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return `${prefix}${suffix}`;
}

export function generatePixCopiaECola({
  pixKey,
  merchantName,
  merchantCity,
  amount,
  txid,
  description,
}: PixPayloadParams): string {
  const cleanKey = sanitizePixKey(pixKey);
  const cleanTxid = (txid || '').replace(/[^a-zA-Z0-9]/g, '').substring(0, 25) || '***';
  const cleanName = normalizePixText(merchantName, 25) || 'FOTOGRAFO';
  const cleanCity = normalizePixText(merchantCity, 15) || 'BRASIL';
  const safeAmount = Number.isFinite(amount) && amount > 0 ? amount : 0;
  const formattedAmount = safeAmount.toFixed(2);

  // Merchant Account Information (ID 26)
  // Keep total ID 26 length within EMV 99-char limit
  let merchantAccountInfo =
    formatField('00', 'br.gov.bcb.pix') +
    formatField('01', cleanKey);

  if (description) {
    const maxDescLen = Math.max(0, 99 - merchantAccountInfo.length - 4);
    const cleanDesc = normalizePixText(description, Math.min(30, maxDescLen));
    if (cleanDesc) {
      merchantAccountInfo += formatField('02', cleanDesc);
    }
  }

  // Additional Data Field Template (ID 62 -> 05 = TXID)
  const additionalDataField = formatField('05', cleanTxid);

  // Build payload without CRC
  const rawPayload =
    formatField('00', '01') + // Payload Format Indicator
    formatField('26', merchantAccountInfo) + // PIX Key + Description
    formatField('52', '0000') + // Merchant Category Code
    formatField('53', '986') + // Currency BRL (986)
    (safeAmount > 0 ? formatField('54', formattedAmount) : '') + // Exact Amount
    formatField('58', 'BR') + // Country Code
    formatField('59', cleanName) + // Merchant Name
    formatField('60', cleanCity) + // Merchant City
    formatField('62', additionalDataField) + // TXID Order Identifier
    '6304'; // CRC16 ID & Length

  const crc = calculatePixCRC16(rawPayload);
  return `${rawPayload}${crc}`;
}
