"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateWebhookSignature = validateWebhookSignature;
exports.validateWebhookIp = validateWebhookIp;
exports.createPixCharge = createPixCharge;
exports.processPixTransfer = processPixTransfer;
exports.getPixupBalance = getPixupBalance;
const crypto_1 = __importDefault(require("crypto"));
const env_1 = require("../config/env");
let cachedToken = null;
async function getPixupToken() {
    if (cachedToken && Date.now() < cachedToken.expiresAt) {
        return cachedToken.token;
    }
    const { clientId, clientSecret, baseUrl } = env_1.env.payment.pixup;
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
    const data = await response.json();
    cachedToken = {
        token: data.access_token,
        expiresAt: Date.now() + (data.expires_in ? data.expires_in * 1000 - 60000 : 3500000),
    };
    return cachedToken.token;
}
function pixupHeaders(token) {
    return {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
    };
}
function validateWebhookSignature(payload, signature) {
    if (!env_1.env.payment.webhookSecret) {
        console.warn('Webhook secret not configured — skipping validation in sandbox mode');
        return env_1.env.payment.provider === 'sandbox';
    }
    const expectedSignature = crypto_1.default
        .createHmac('sha256', env_1.env.payment.webhookSecret)
        .update(payload)
        .digest('hex');
    return crypto_1.default.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSignature));
}
function validateWebhookIp(ip) {
    if (env_1.env.payment.provider === 'sandbox')
        return true;
    const allowedIp = env_1.env.payment.pixup.webhookIp;
    const cleanIp = ip.replace('::ffff:', '');
    return cleanIp === allowedIp;
}
async function createPixCharge(amount, description, externalRef) {
    if (env_1.env.payment.provider === 'sandbox') {
        const externalId = `sandbox_${Date.now()}_${Math.random().toString(36).substring(7)}`;
        return {
            externalId,
            qrCode: `00020101021226580014br.gov.bcb.pix0136sandbox-${externalId}5204000053039865802BR5913Sandbox Test6008Brasilia62070503***6304ABCD`,
            copyPaste: `00020101021226580014br.gov.bcb.pix0136sandbox-${externalId}5204000053039865802BR5913Sandbox Test6008Brasilia62070503***6304ABCD`,
            expiresAt: new Date(Date.now() + 30 * 60 * 1000),
        };
    }
    console.log('[PixUp] Provider:', env_1.env.payment.provider);
    console.log('[PixUp] ClientID:', env_1.env.payment.pixup.clientId ? env_1.env.payment.pixup.clientId.substring(0, 10) + '...' : 'NOT SET');
    console.log('[PixUp] BaseURL:', env_1.env.payment.pixup.baseUrl);
    const token = await getPixupToken();
    console.log('[PixUp] Token obtained:', token ? token.substring(0, 15) + '...' : 'EMPTY');
    const { baseUrl } = env_1.env.payment.pixup;
    const appUrl = env_1.env.frontendUrl.replace('http://', 'https://');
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
    let responseData;
    try {
        responseData = JSON.parse(responseText);
    }
    catch {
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
async function processPixTransfer(amount, pixKey, pixKeyType, description) {
    if (env_1.env.payment.provider === 'sandbox') {
        return {
            externalId: `sandbox_transfer_${Date.now()}`,
            status: 'processing',
        };
    }
    const token = await getPixupToken();
    const { baseUrl } = env_1.env.payment.pixup;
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
    const responseData = await response.json();
    const txData = responseData.data || responseData;
    return {
        externalId: txData.transaction_id || txData.id,
        status: 'processing',
    };
}
async function getPixupBalance() {
    const token = await getPixupToken();
    const { baseUrl } = env_1.env.payment.pixup;
    const response = await fetch(`${baseUrl}/v2/account/balance`, {
        headers: pixupHeaders(token),
    });
    if (!response.ok) {
        throw new Error(`PixUp balance check failed: ${response.status}`);
    }
    return response.json();
}
//# sourceMappingURL=paymentService.js.map