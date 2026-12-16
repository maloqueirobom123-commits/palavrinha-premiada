"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
const database_1 = __importDefault(require("../config/database"));
const errors_1 = require("../utils/errors");
const walletService_1 = require("../services/walletService");
const auditService_1 = require("../services/auditService");
const router = (0, express_1.Router)();
router.post('/', auth_1.authenticateUser, async (req, res, next) => {
    try {
        const { amount, pixKeyType, pixKey, holderName, holderCpf } = req.body;
        const userId = req.user.id;
        if (!amount || amount <= 0)
            throw new errors_1.ValidationError('Valor inválido');
        if (!pixKeyType || !pixKey || !holderName) {
            throw new errors_1.ValidationError('Tipo de chave PIX, chave PIX e titular são obrigatórios');
        }
        const validKeyTypes = ['cpf', 'cnpj', 'email', 'phone', 'random'];
        if (!validKeyTypes.includes(pixKeyType)) {
            throw new errors_1.ValidationError('Tipo de chave PIX inválido');
        }
        const { rows: [minSetting] } = await database_1.default.query("SELECT setting_value FROM game_settings WHERE setting_key = 'min_withdrawal'");
        const { rows: [maxSetting] } = await database_1.default.query("SELECT setting_value FROM game_settings WHERE setting_key = 'max_withdrawal'");
        const minWithdrawal = minSetting ? parseFloat(minSetting.setting_value) : 20;
        const maxWithdrawal = maxSetting ? parseFloat(maxSetting.setting_value) : 10000;
        if (amount < minWithdrawal)
            throw new errors_1.ValidationError(`Valor mínimo de saque: R$ ${minWithdrawal.toFixed(2)}`);
        if (amount > maxWithdrawal)
            throw new errors_1.ValidationError(`Valor máximo de saque: R$ ${maxWithdrawal.toFixed(2)}`);
        // Check for pending withdrawals
        const { rows: pendingWithdrawals } = await database_1.default.query("SELECT id FROM withdrawals WHERE user_id = $1 AND status IN ('pending', 'processing')", [userId]);
        if (pendingWithdrawals.length > 0) {
            throw new errors_1.ValidationError('Você já possui um saque pendente. Aguarde o processamento.');
        }
        // Debit wallet (this checks balance)
        await (0, walletService_1.debitWallet)({
            userId,
            type: 'withdrawal',
            amount,
            description: 'Solicitação de saque via PIX',
        });
        const { rows: [withdrawal] } = await database_1.default.query(`INSERT INTO withdrawals (user_id, amount, status, pix_key_type, pix_key, holder_name, holder_cpf)
       VALUES ($1, $2, 'pending', $3, $4, $5, $6) RETURNING *`, [userId, amount, pixKeyType, pixKey, holderName, holderCpf || null]);
        await database_1.default.query(`INSERT INTO transactions (user_id, type, amount, status, reference_type, reference_id, description)
       VALUES ($1, 'withdrawal', $2, 'pending', 'withdrawal', $3, 'Solicitação de saque via PIX')`, [userId, -amount, withdrawal.id]);
        await (0, auditService_1.logAudit)({
            actorType: 'user',
            actorId: userId,
            action: 'withdrawal.requested',
            entityType: 'withdrawal',
            entityId: withdrawal.id,
            details: { amount, pixKeyType },
            ipAddress: req.ip,
        });
        // Notify user
        await database_1.default.query(`INSERT INTO notifications (user_id, title, message, type)
       VALUES ($1, 'Saque solicitado', $2, 'withdrawal')`, [userId, `Saque de R$ ${amount.toFixed(2)} solicitado. Aguarde a aprovação.`]);
        res.status(201).json({ withdrawal });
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
        const [{ rows }, { rows: countRows }] = await Promise.all([
            database_1.default.query('SELECT * FROM withdrawals WHERE user_id = $1 ORDER BY created_at DESC LIMIT $2 OFFSET $3', [req.user.id, limit, offset]),
            database_1.default.query('SELECT COUNT(*) FROM withdrawals WHERE user_id = $1', [req.user.id]),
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
exports.default = router;
//# sourceMappingURL=withdrawals.js.map