import crypto from 'crypto';
import { env } from '../config/env';

export interface PixCharge {
  externalId: string;
  qrCode: string;
  copyPaste: string;
  expiresAt: Date;
}

export interface PaymentWebhookData {
  externalId: string;
  status: string;
  amount: number;
  paidAt?: string;
}

let cachedToken: { token: string; expiresAt: number } | null = null;

async function getPixupToken(): Promise<string> {
  if (cachedToken && Date.now() < cachedToken.expiresAt) {
    return cachedToken.token;
  }

  const { clientId, clientSecret, baseUrl } = env.payment.pixup;
  const creds = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');

  console.log('[PixUp Auth] Requesting token from:', `${baseUrl}/v2/oauth/token`);

  const response = await fetch(`${baseUrl}/v2/oauth/token`, {
    method: 'POST',
    headers: {
      'Authorization': `Basic ${creds}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ grant_type: 'client_credentials' }),
  });

  if (!response.ok) {
    const error = await response.text();
    console.error('[PixUp Auth] Failed:', response.status, error);
    throw new Error(`PixUp auth failed: ${response.status} ${error}`);
  }

  const data = await response.json() as { access_token: string; expires_in?: number };
  cachedToken = {
    token: data.access_token,
    expiresAt: Date.now() + (data.expires_in ? data.expires_in * 1000 - 60000 : 3500000),
  };

  return cachedToken.token;
}

function pixupHeaders(token: string) {
  return {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json',
  };
}

export function validateWebhookSignature(payload: string, signature: string): boolean {
  if (!env.payment.webhookSecret) {
    console.warn('Webhook secret not configured — skipping validation in sandbox mode');
    return env.payment.provider === 'sandbox';
  }

  const expectedSignature = crypto
    .createHmac('sha256', env.payment.webhookSecret)
    .update(payload)
    .digest('hex');

  return crypto.timingSafeEqual(
    Buffer.from(signature),
    Buffer.from(expectedSignature)
  );
}

export function validateWebhookIp(ip: string): boolean {
  if (env.payment.provider === 'sandbox') return true;
  const allowedIp = env.payment.pixup.webhookIp;
  const cleanIp = ip.replace('::ffff:', '');
  return cleanIp === allowedIp;
}

export async function createPixCharge(amount: number, description: string, externalRef: string): Promise<PixCharge> {
  if (env.payment.provider === 'sandbox') {
    const externalId = `sandbox_${Date.now()}_${Math.random().toString(36).substring(7)}`;
    return {
      externalId,
      qrCode: `00020101021226580014br.gov.bcb.pix0136sandbox-${externalId}5204000053039865802BR5913Sandbox Test6008Brasilia62070503***6304ABCD`,
      copyPaste: `00020101021226580014br.gov.bcb.pix0136sandbox-${externalId}5204000053039865802BR5913Sandbox Test6008Brasilia62070503***6304ABCD`,
      expiresAt: new Date(Date.now() + 30 * 60 * 1000),
    };
  }

  console.log('[PixUp] Provider:', env.payment.provider);
  console.log('[PixUp] ClientID:', env.payment.pixup.clientId ? env.payment.pixup.clientId.substring(0, 10) + '...' : 'NOT SET');
  console.log('[PixUp] BaseURL:', env.payment.pixup.baseUrl);

  const token = await getPixupToken();
  console.log('[PixUp] Token obtained:', token ? token.substring(0, 15) + '...' : 'EMPTY');

  const { baseUrl } = env.payment.pixup;
  const appUrl = env.frontendUrl.replace('http://', 'https://');
  const webhookUrl = `${appUrl}/api/webhooks/pixup`;
  console.log('[PixUp] Webhook URL:', webhookUrl);

  const cashinBody = {
    amount: amount,
    currency: 'BRL',
    external_id: externalRef,
    postback_url: webhookUrl,
    description: description,
  };
  console.log('[PixUp] Cashin request:', JSON.stringify(cashinBody));

  const response = await fetch(`${baseUrl}/v2/transactions/cashin`, {
    method: 'POST',
    headers: pixupHeaders(token),
    body: JSON.stringify(cashinBody),
  });

  const responseText = await response.text();
  console.log('[PixUp] Cashin response status:', response.status);
  console.log('[PixUp] Cashin response body:', responseText);

  if (!response.ok) {
    throw new Error(`PixUp cashin failed: ${response.status} ${responseText}`);
  }

  let responseData: Record<string, any>;
  try {
    responseData = JSON.parse(responseText);
  } catch {
    throw new Error(`PixUp cashin: invalid JSON response: ${responseText}`);
  }

  const txData = responseData.data || responseData;
  const paymentInfo = txData.payment_info || {};
  const pixPayload = paymentInfo.qrcode || txData.qrcode || txData.qr_code || '';

  return {
    externalId: txData.transaction_id || txData.id || externalRef,
    qrCode: pixPayload,
    copyPaste: pixPayload,
    expiresAt: new Date(paymentInfo.expires_at || txData.expires_at || Date.now() + 60 * 60 * 1000),
  };
}

export async function processPixTransfer(
  amount: number,
  pixKey: string,
  pixKeyType: string,
  description: string
): Promise<{ externalId: string; status: string }> {
  if (env.payment.provider === 'sandbox') {
    return {
      externalId: `sandbox_transfer_${Date.now()}`,
      status: 'processing',
    };
  }

  const token = await getPixupToken();
  const { baseUrl } = env.payment.pixup;

  const response = await fetch(`${baseUrl}/v2/transactions/cashout`, {
    method: 'POST',
    headers: pixupHeaders(token),
    body: JSON.stringify({
      external_id: `cashout_${Date.now()}`,
      amount: amount,
      currency: 'BRL',
      key: pixKey,
      key_type: pixKeyType,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`PixUp cashout failed: ${response.status} ${error}`);
  }

  const responseData = await response.json() as Record<string, any>;
  const txData = responseData.data || responseData;

  return {
    externalId: txData.transaction_id || txData.id,
    status: 'processing',
  };
}

export async function getPixupBalance(): Promise<{ balance: number; currency: string }> {
  const token = await getPixupToken();
  const { baseUrl } = env.payment.pixup;

  const response = await fetch(`${baseUrl}/v2/account/balance`, {
    headers: pixupHeaders(token),
  });

  if (!response.ok) {
    throw new Error(`PixUp balance check failed: ${response.status}`);
  }

  return response.json() as Promise<{ balance: number; currency: string }>;
}
