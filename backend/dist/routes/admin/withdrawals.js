"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../../middleware/auth");
const database_1 = __importDefault(require("../../config/database"));
const errors_1 = require("../../utils/errors");
const walletService_1 = require("../../services/walletService");
const paymentService_1 = require("../../services/paymentService");
const auditService_1 = require("../../services/auditService");
const router = (0, express_1.Router)();
router.get('/', auth_1.authenticateAdmin, async (req, res, next) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = Math.min(parseInt(req.query.limit) || 20, 100);
        const offset = (page - 1) * limit;
        const status = req.query.status;
        const search = req.query.search;
        let query = `
      SELECT w.*, u.name as user_name, u.email as user_email
      FROM withdrawals w JOIN users u ON w.user_id = u.id WHERE 1=1`;
        let countQuery = 'SELECT COUNT(*) FROM withdrawals w JOIN users u ON w.user_id = u.id WHERE 1=1';
        const params = [];
        const countParams = [];
        if (status) {
            params.push(status);
            countParams.push(status);
            query += ` AND w.status = $${params.length}`;
            countQuery += ` AND w.status = $${countParams.length}`;
        }
        if (search) {
            params.push(`%${search}%`);
            countParams.push(`%${search}%`);
            query += ` AND (u.name ILIKE $${params.length} OR u.email ILIKE $${params.length} OR w.pix_key ILIKE $${params.length} OR w.holder_name ILIKE $${params.length})`;
            countQuery += ` AND (u.name ILIKE $${countParams.length} OR u.email ILIKE $${countParams.length} OR w.pix_key ILIKE $${countParams.length})`;
        }
        query += ` ORDER BY w.created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
        params.push(limit, offset);
        const [{ rows }, { rows: countRows }] = await Promise.all([
            database_1.default.query(query, params),
            database_1.default.query(countQuery, countParams),
        ]);
        res.json({
            withdrawals: rows,
            total: parseInt(countRows[0].count),
            page,
            limit,
            totalPages: Math.ceil(parseInt(countRows[0].count) / limit),
        });
    }
    catch (error) {
        next(error);
    }
});
router.get('/:id', auth_1.authenticateAdmin, async (req, res, next) => {
    try {
        const { rows: [withdrawal] } = await database_1.default.query(`SELECT w.*, u.name as user_name, u.email as user_email, u.cpf as user_cpf,
              a.name as approved_by_name
       FROM withdrawals w
       JOIN users u ON w.user_id = u.id
       LEFT JOIN admins a ON w.approved_by = a.id
       WHERE w.id = $1`, [req.params.id]);
        if (!withdrawal)
            throw new errors_1.NotFoundError('Saque não encontrado');
        res.json({ withdrawal });
    }
    catch (error) {
        next(error);
    }
});
router.post('/:id/approve', auth_1.authenticateAdmin, (0, auth_1.requireRole)('super_admin', 'manager', 'financial_operator'), async (req, res, next) => {
    try {
        return await database_1.default.transaction(async (client) => {
            const { rows: [withdrawal] } = await client.query("SELECT * FROM withdrawals WHERE id = $1 AND status = 'pending' FOR UPDATE", [req.params.id]);
            if (!withdrawal)
                throw new errors_1.NotFoundError('Saque não encontrado ou já processado');
            await client.query("UPDATE withdrawals SET status = 'processing', approved_at = NOW(), approved_by = $1 WHERE id = $2", [req.admin.id, withdrawal.id]);
            try {
                const transfer = await (0, paymentService_1.processPixTransfer)(parseFloat(withdrawal.amount), withdrawal.pix_key, withdrawal.pix_key_type, `Saque Palavrinha Premiada - ${withdrawal.holder_name}`);
                await client.query("UPDATE withdrawals SET status = 'completed', external_id = $1, completed_at = NOW() WHERE id = $2", [transfer.externalId, withdrawal.id]);
                await client.query(`UPDATE transactions SET status = 'completed' WHERE reference_type = 'withdrawal' AND reference_id = $1`, [withdrawal.id]);
            }
            catch {
                await client.query("UPDATE withdrawals SET status = 'approved', approved_at = NOW(), approved_by = $1 WHERE id = $2", [req.admin.id, withdrawal.id]);
            }
            await client.query(`INSERT INTO notifications (user_id, title, message, type)
         VALUES ($1, 'Saque aprovado', $2, 'withdrawal')`, [withdrawal.user_id, `Seu saque de R$ ${parseFloat(withdrawal.amount).toFixed(2)} foi aprovado e está sendo processado.`]);
            await (0, auditService_1.logAudit)({
                actorType: 'admin',
                actorId: req.admin.id,
                action: 'withdrawal.approved',
                entityType: 'withdrawal',
                entityId: withdrawal.id,
                details: { amount: withdrawal.amount, userId: withdrawal.user_id },
                ipAddress: req.ip,
            });
            res.json({ message: 'Saque aprovado' });
        });
    }
    catch (error) {
        next(error);
    }
});
router.post('/:id/reject', auth_1.authenticateAdmin, (0, auth_1.requireRole)('super_admin', 'manager', 'financial_operator'), async (req, res, next) => {
    try {
        const { reason } = req.body;
        if (!reason)
            throw new errors_1.ValidationError('Motivo da rejeição é obrigatório');
        return await database_1.default.transaction(async (client) => {
            const { rows: [withdrawal] } = await client.query("SELECT * FROM withdrawals WHERE id = $1 AND status = 'pending' FOR UPDATE", [req.params.id]);
            if (!withdrawal)
                throw new errors_1.NotFoundError('Saque não encontrado ou já processado');
            // Refund to wallet
            await (0, walletService_1.creditWallet)({
                userId: withdrawal.user_id,
                type: 'refund',
                amount: parseFloat(withdrawal.amount),
                referenceType: 'withdrawal',
                referenceId: withdrawal.id,
                description: `Estorno de saque rejeitado: ${reason}`,
            });
            await client.query("UPDATE withdrawals SET status = 'rejected', rejected_at = NOW(), rejected_by = $1, rejection_reason = $2 WHERE id = $3", [req.admin.id, reason, withdrawal.id]);
            await client.query(`UPDATE transactions SET status = 'cancelled' WHERE reference_type = 'withdrawal' AND reference_id = $1`, [withdrawal.id]);
            await client.query(`INSERT INTO notifications (user_id, title, message, type)
         VALUES ($1, 'Saque rejeitado', $2, 'withdrawal')`, [withdrawal.user_id, `Seu saque de R$ ${parseFloat(withdrawal.amount).toFixed(2)} foi rejeitado. Motivo: ${reason}. O valor foi estornado para sua carteira.`]);
            await (0, auditService_1.logAudit)({
                actorType: 'admin',
                actorId: req.admin.id,
                action: 'withdrawal.rejected',
                entityType: 'withdrawal',
                entityId: withdrawal.id,
                details: { amount: withdrawal.amount, reason },
                ipAddress: req.ip,
            });
            res.json({ message: 'Saque rejeitado e valor estornado' });
        });
    }
    catch (error) {
        next(error);
    }
});
exports.default = router;
//# sourceMappingURL=withdrawals.js.map