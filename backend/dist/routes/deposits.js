"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
const database_1 = __importDefault(require("../config/database"));
const errors_1 = require("../utils/errors");
const paymentService_1 = require("../services/paymentService");
const auditService_1 = require("../services/auditService");
const router = (0, express_1.Router)();
router.post('/', auth_1.authenticateUser, async (req, res, next) => {
    try {
        const { amount } = req.body;
        const userId = req.user.id;
        if (!amount || amount <= 0)
            throw new errors_1.ValidationError('Valor inválido');
        const { rows: [minSetting] } = await database_1.default.query("SELECT setting_value FROM game_settings WHERE setting_key = 'min_deposit'");
        const { rows: [maxSetting] } = await database_1.default.query("SELECT setting_value FROM game_settings WHERE setting_key = 'max_deposit'");
        const minDeposit = minSetting ? parseFloat(minSetting.setting_value) : 10;
        const maxDeposit = maxSetting ? parseFloat(maxSetting.setting_value) : 5000;
        if (amount < minDeposit)
            throw new errors_1.ValidationError(`Valor mínimo de depósito: R$ ${minDeposit.toFixed(2)}`);
        if (amount > maxDeposit)
            throw new errors_1.ValidationError(`Valor máximo de depósito: R$ ${maxDeposit.toFixed(2)}`);
        const { rows: [pending] } = await database_1.default.query("SELECT id FROM deposits WHERE user_id = $1 AND status = 'pending' AND pix_expiration > NOW()", [userId]);
        if (pending)
            throw new errors_1.ValidationError('Você já possui um depósito pendente. Aguarde ou cancele antes de criar outro.');
        const charge = await (0, paymentService_1.createPixCharge)(amount, 'Depósito Palavrinha Premiada', userId);
        const { rows: [deposit] } = await database_1.default.query(`INSERT INTO deposits (user_id, amount, status, payment_method, external_id, pix_qr_code, pix_copy_paste, pix_expiration)
       VALUES ($1, $2, 'pending', 'pix', $3, $4, $5, $6) RETURNING *`, [userId, amount, charge.externalId, charge.qrCode, charge.copyPaste, charge.expiresAt]);
        await (0, auditService_1.logAudit)({
            actorType: 'user',
            actorId: userId,
            action: 'deposit.created',
            entityType: 'deposit',
            entityId: deposit.id,
            details: { amount },
            ipAddress: req.ip,
        });
        res.status(201).json({
            deposit: {
                id: deposit.id,
                amount: deposit.amount,
                status: deposit.status,
                payment_method: deposit.payment_method,
                pix_qr_code: deposit.pix_qr_code,
                pix_copy_paste: deposit.pix_copy_paste,
                pix_expiration: deposit.pix_expiration,
                created_at: deposit.created_at,
            },
        });
    }
    catch (error) {
        next(error);
    }
});
router.get('/', auth_1.authenticateUser, async (req, res, next) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = Math.min(parseInt(req.query.limit) || 20, 100);
        const offset = (page - 1) * limit;
        const status = req.query.status;
        let query = 'SELECT * FROM deposits WHERE user_id = $1';
        let countQuery = 'SELECT COUNT(*) FROM deposits WHERE user_id = $1';
        const params = [req.user.id];
        const countParams = [req.user.id];
        if (status) {
            query += ` AND status = $2`;
            countQuery += ` AND status = $2`;
            params.push(status);
            countParams.push(status);
        }
        query += ` ORDER BY created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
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
router.post('/:id/cancel', auth_1.authenticateUser, async (req, res, next) => {
    try {
        const { rows: [deposit] } = await database_1.default.query("SELECT * FROM deposits WHERE id = $1 AND user_id = $2 AND status = 'pending'", [req.params.id, req.user.id]);
        if (!deposit)
            throw new errors_1.AppError('Depósito não encontrado ou não pode ser cancelado', 404);
        await database_1.default.query("UPDATE deposits SET status = 'cancelled' WHERE id = $1", [deposit.id]);
        res.json({ message: 'Depósito cancelado' });
    }
    catch (error) {
        next(error);
    }
});
exports.default = router;
//# sourceMappingURL=deposits.js.map