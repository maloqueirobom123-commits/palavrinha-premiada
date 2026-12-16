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
      SELECT d.*, u.name as user_name, u.email as user_email
      FROM deposits d JOIN users u ON d.user_id = u.id WHERE 1=1`;
        let countQuery = 'SELECT COUNT(*) FROM deposits d JOIN users u ON d.user_id = u.id WHERE 1=1';
        const params = [];
        const countParams = [];
        if (status) {
            params.push(status);
            countParams.push(status);
            query += ` AND d.status = $${params.length}`;
            countQuery += ` AND d.status = $${countParams.length}`;
        }
        if (search) {
            params.push(`%${search}%`);
            countParams.push(`%${search}%`);
            query += ` AND (u.name ILIKE $${params.length} OR u.email ILIKE $${params.length} OR d.id::text ILIKE $${params.length} OR d.external_id ILIKE $${params.length})`;
            countQuery += ` AND (u.name ILIKE $${countParams.length} OR u.email ILIKE $${countParams.length} OR d.id::text ILIKE $${countParams.length})`;
        }
        query += ` ORDER BY d.created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
        params.push(limit, offset);
        const [{ rows }, { rows: countRows }] = await Promise.all([
            database_1.default.query(query, params),
            database_1.default.query(countQuery, countParams),
        ]);
        res.json({
            deposits: rows,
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
        const { rows: [deposit] } = await database_1.default.query(`SELECT d.*, u.name as user_name, u.email as user_email, u.cpf as user_cpf,
              a.name as approved_by_name
       FROM deposits d
       JOIN users u ON d.user_id = u.id
       LEFT JOIN admins a ON d.approved_by = a.id
       WHERE d.id = $1`, [req.params.id]);
        if (!deposit)
            throw new errors_1.NotFoundError('Depósito não encontrado');
        res.json({ deposit });
    }
    catch (error) {
        next(error);
    }
});
router.post('/:id/approve', auth_1.authenticateAdmin, (0, auth_1.requireRole)('super_admin', 'manager', 'financial_operator'), async (req, res, next) => {
    try {
        const { rows: [deposit] } = await database_1.default.query("SELECT * FROM deposits WHERE id = $1 AND status IN ('pending', 'confirmed')", [req.params.id]);
        if (!deposit)
            throw new errors_1.NotFoundError('Depósito não encontrado ou já processado');
        if (deposit.status === 'pending' && !deposit.confirmed_at) {
            throw new errors_1.AppError('Este depósito ainda não foi confirmado pelo provedor de pagamento. ' +
                'A aprovação manual só deve ser usada após confirmação real do pagamento.', 400);
        }
        await (0, walletService_1.creditWallet)({
            userId: deposit.user_id,
            type: 'deposit',
            amount: parseFloat(deposit.amount),
            referenceType: 'deposit',
            referenceId: deposit.id,
            description: 'Depósito aprovado manualmente',
        });
        await database_1.default.query("UPDATE deposits SET status = 'approved', approved_at = NOW(), approved_by = $1 WHERE id = $2", [req.admin.id, deposit.id]);
        await database_1.default.query(`INSERT INTO transactions (user_id, type, amount, status, reference_type, reference_id, description)
       VALUES ($1, 'deposit', $2, 'completed', 'deposit', $3, 'Depósito aprovado manualmente')`, [deposit.user_id, parseFloat(deposit.amount), deposit.id]);
        await database_1.default.query(`INSERT INTO notifications (user_id, title, message, type)
       VALUES ($1, 'Depósito aprovado', $2, 'deposit')`, [deposit.user_id, `Seu depósito de R$ ${parseFloat(deposit.amount).toFixed(2)} foi aprovado.`]);
        await (0, auditService_1.logAudit)({
            actorType: 'admin',
            actorId: req.admin.id,
            action: 'deposit.approved',
            entityType: 'deposit',
            entityId: deposit.id,
            details: { amount: deposit.amount, userId: deposit.user_id },
            ipAddress: req.ip,
        });
        res.json({ message: 'Depósito aprovado com sucesso' });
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
        const { rows: [deposit] } = await database_1.default.query("SELECT * FROM deposits WHERE id = $1 AND status IN ('pending', 'confirmed')", [req.params.id]);
        if (!deposit)
            throw new errors_1.NotFoundError('Depósito não encontrado ou já processado');
        await database_1.default.query("UPDATE deposits SET status = 'rejected', rejected_at = NOW(), rejected_by = $1, rejection_reason = $2 WHERE id = $3", [req.admin.id, reason, deposit.id]);
        await database_1.default.query(`INSERT INTO notifications (user_id, title, message, type)
       VALUES ($1, 'Depósito rejeitado', $2, 'deposit')`, [deposit.user_id, `Seu depósito de R$ ${parseFloat(deposit.amount).toFixed(2)} foi rejeitado. Motivo: ${reason}`]);
        await (0, auditService_1.logAudit)({
            actorType: 'admin',
            actorId: req.admin.id,
            action: 'deposit.rejected',
            entityType: 'deposit',
            entityId: deposit.id,
            details: { amount: deposit.amount, reason },
            ipAddress: req.ip,
        });
        res.json({ message: 'Depósito rejeitado' });
    }
    catch (error) {
        next(error);
    }
});
exports.default = router;
//# sourceMappingURL=deposits.js.map