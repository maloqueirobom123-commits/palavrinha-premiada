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

export async function createPixCharge(amount: number, description: string, externalRef: string): Promise<PixCharge> {
  if (env.payment.provider === 'sandbox') {
    const externalId = `sandbox_${Date.now()}_${Math.random().toString(36).substring(7)}`;
    return {
      externalId,
      qrCode: `sandbox-qr-${externalId}`,
      copyPaste: `sandbox-pix-${externalId}`,
      expiresAt: new Date(Date.now() + 30 * 60 * 1000),
    };
  }

  // Production: integrate with real payment provider here
  // Example for a typical Brazilian PSP:
  // const response = await fetch(`${env.payment.apiUrl}/charges`, {
  //   method: 'POST',
  //   headers: {
  //     'Authorization': `Bearer ${env.payment.apiKey}`,
  //     'Content-Type': 'application/json',
  //   },
  //   body: JSON.stringify({
  //     amount: Math.round(amount * 100),
  //     description,
  //     external_reference: externalRef,
  //     payment_method: 'pix',
  //   }),
  // });
  // const data = await response.json();
  // return { externalId: data.id, qrCode: data.qr_code, copyPaste: data.copy_paste, expiresAt: new Date(data.expires_at) };

  throw new Error('Payment provider not configured for production');
}

export async function processPixTransfer(amount: number, pixKey: string, pixKeyType: string, description: string): Promise<{ externalId: string; status: string }> {
  if (env.payment.provider === 'sandbox') {
    return {
      externalId: `sandbox_transfer_${Date.now()}`,
      status: 'processing',
    };
  }

  // Production: integrate with real payment provider for outgoing transfers
  throw new Error('Payment provider not configured for production');
}
