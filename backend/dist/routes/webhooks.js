"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const database_1 = __importDefault(require("../config/database"));
const paymentService_1 = require("../services/paymentService");
const walletService_1 = require("../services/walletService");
const auditService_1 = require("../services/auditService");
const rateLimiter_1 = require("../middleware/rateLimiter");
const router = (0, express_1.Router)();
// Legacy webhook route (generic)
router.post('/payment', rateLimiter_1.webhookLimiter, async (req, res, next) => {
    try {
        const signature = req.headers['x-webhook-signature'] || '';
        const rawBody = JSON.stringify(req.body);
        if (!(0, paymentService_1.validateWebhookSignature)(rawBody, signature)) {
            return res.status(401).json({ error: 'Invalid webhook signature' });
        }
        const { external_id, status, amount, paid_at } = req.body;
        if (!external_id || !status) {
            return res.status(400).json({ error: 'Missing required fields' });
        }
        await processDepositWebhook(external_id, status, req.body, paid_at);
        res.status(200).json({ received: true });
    }
    catch (error) {
        next(error);
    }
});
// PixUp webhook route
router.post('/pixup', rateLimiter_1.webhookLimiter, async (req, res, next) => {
    try {
        const clientIp = (req.headers['x-forwarded-for'] || req.ip || '').split(',')[0].trim();
        if (!(0, paymentService_1.validateWebhookIp)(clientIp)) {
            console.warn(`Webhook rejected: unauthorized IP ${clientIp}`);
            return res.status(403).json({ error: 'Unauthorized IP' });
        }
        const webhookId = req.headers['x-webhook-id'] || '';
        const webhookEvent = req.headers['x-webhook-event'] || '';
        const rawBody = JSON.stringify(req.body);
        // Validate HMAC signature if webhook secret is configured
        const signature = req.headers['x-webhook-signature'] ||
            req.headers['x-card-signature'] || '';
        if (signature && !(0, paymentService_1.validateWebhookSignature)(rawBody, signature)) {
            return res.status(401).json({ error: 'Invalid webhook signature' });
        }
        // Idempotency: skip if already processed
        if (webhookId) {
            const { rows: [existing] } = await database_1.default.query('SELECT 1 FROM audit_logs WHERE details->>\'webhook_id\' = $1 LIMIT 1', [webhookId]);
            if (existing) {
                return res.status(200).json({ message: 'Already processed' });
            }
        }
        const data = req.body;
        const transactionId = data.transaction_id || data.external_id || data.id;
        const eventType = webhookEvent || data.event || data.type || '';
        await (0, auditService_1.logAudit)({
            actorType: 'system',
            action: 'pixup.webhook_received',
            entityType: 'webhook',
            entityId: transactionId,
            details: { webhook_id: webhookId, event: eventType, ip: clientIp },
        });
        // cashin.confirmed - deposit paid
        if (eventType.includes('cashin.confirmed') || data.status === 'confirmed' || data.status === 'paid') {
            await processDepositWebhook(transactionId, 'confirmed', data, data.confirmed_at || data.paid_at);
        }
        // cashin.expired
        else if (eventType.includes('cashin.expired') || data.status === 'expired') {
            await processDepositWebhook(transactionId, 'expired', data);
        }
        // cashin.refunded
        else if (eventType.includes('cashin.refunded') || data.status === 'refunded') {
            await processDepositWebhook(transactionId, 'refunded', data);
        }
        // cashout.confirmed - withdrawal completed
        else if (eventType.includes('cashout.confirmed')) {
            await processWithdrawalWebhook(transactionId, 'completed', data);
        }
        // cashout.failed
        else if (eventType.includes('cashout.failed')) {
            await processWithdrawalWebhook(transactionId, 'failed', data);
        }
        // cashout.refunded
        else if (eventType.includes('cashout.refunded')) {
            await processWithdrawalWebhook(transactionId, 'refunded', data);
        }
        res.status(200).json({ received: true });
    }
    catch (error) {
        next(error);
    }
});
async function processDepositWebhook(externalId, status, payload, paidAt) {
    const { rows: [deposit] } = await database_1.default.query('SELECT * FROM deposits WHERE external_id = $1', [externalId]);
    if (!deposit) {
        console.warn(`Webhook: deposit not found for external_id ${externalId}`);
        return;
    }
    if (deposit.status === 'approved' || deposit.status === 'confirmed') {
        return;
    }
    if (status === 'confirmed' || status === 'paid') {
        await database_1.default.query("UPDATE deposits SET status = 'confirmed', confirmed_at = $1, webhook_payload = $2 WHERE id = $3", [paidAt || new Date(), JSON.stringify(payload), deposit.id]);
        await (0, walletService_1.creditWallet)({
            userId: deposit.user_id,
            type: 'deposit',
            amount: parseFloat(deposit.amount),
            referenceType: 'deposit',
            referenceId: deposit.id,
            description: 'Deposito via PIX confirmado',
        });
        await database_1.default.query("UPDATE deposits SET status = 'approved', approved_at = NOW() WHERE id = $1", [deposit.id]);
        await database_1.default.query(`INSERT INTO transactions (user_id, type, amount, status, reference_type, reference_id, description)
       VALUES ($1, 'deposit', $2, 'completed', 'deposit', $3, 'Deposito via PIX')`, [deposit.user_id, parseFloat(deposit.amount), deposit.id]);
        await database_1.default.query(`INSERT INTO notifications (user_id, title, message, type)
       VALUES ($1, 'Deposito confirmado', $2, 'deposit')`, [deposit.user_id, `Seu deposito de R$ ${parseFloat(deposit.amount).toFixed(2)} foi confirmado e creditado.`]);
        await (0, auditService_1.logAudit)({
            actorType: 'system',
            action: 'deposit.confirmed_by_pixup',
            entityType: 'deposit',
            entityId: deposit.id,
            details: { amount: deposit.amount, external_id: externalId },
        });
    }
    else if (status === 'expired' || status === 'failed' || status === 'refunded') {
        await database_1.default.query("UPDATE deposits SET status = $1, webhook_payload = $2 WHERE id = $3", [status === 'failed' ? 'rejected' : status, JSON.stringify(payload), deposit.id]);
    }
}
async function processWithdrawalWebhook(externalId, status, payload) {
    const { rows: [withdrawal] } = await database_1.default.query('SELECT * FROM withdrawals WHERE external_id = $1', [externalId]);
    if (!withdrawal) {
        console.warn(`Webhook: withdrawal not found for external_id ${externalId}`);
        return;
    }
    if (withdrawal.status === 'completed')
        return;
    if (status === 'completed') {
        await database_1.default.query("UPDATE withdrawals SET status = 'completed', completed_at = NOW(), webhook_payload = $1 WHERE id = $2", [JSON.stringify(payload), withdrawal.id]);
        await database_1.default.query(`INSERT INTO notifications (user_id, title, message, type)
       VALUES ($1, 'Saque concluido', $2, 'withdrawal')`, [withdrawal.user_id, `Seu saque de R$ ${parseFloat(withdrawal.amount).toFixed(2)} foi enviado para sua chave PIX.`]);
        await (0, auditService_1.logAudit)({
            actorType: 'system',
            action: 'withdrawal.completed_by_pixup',
            entityType: 'withdrawal',
            entityId: withdrawal.id,
            details: { amount: withdrawal.amount, external_id: externalId },
        });
    }
    else if (status === 'failed' || status === 'refunded') {
        await (0, walletService_1.creditWallet)({
            userId: withdrawal.user_id,
            type: 'refund',
            amount: parseFloat(withdrawal.amount),
            referenceType: 'withdrawal',
            referenceId: withdrawal.id,
            description: `Saque devolvido - ${status}`,
        });
        await database_1.default.query("UPDATE withdrawals SET status = 'rejected', webhook_payload = $1 WHERE id = $2", [JSON.stringify(payload), withdrawal.id]);
        await database_1.default.query(`INSERT INTO notifications (user_id, title, message, type)
       VALUES ($1, 'Saque devolvido', $2, 'withdrawal')`, [withdrawal.user_id, `Seu saque de R$ ${parseFloat(withdrawal.amount).toFixed(2)} foi devolvido ao saldo.`]);
    }
}
exports.default = router;
//# sourceMappingURL=webhooks.js.map