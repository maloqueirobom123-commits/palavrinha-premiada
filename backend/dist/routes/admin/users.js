"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../../middleware/auth");
const database_1 = __importDefault(require("../../config/database"));
const errors_1 = require("../../utils/errors");
const auditService_1 = require("../../services/auditService");
const router = (0, express_1.Router)();
router.get('/', auth_1.authenticateAdmin, async (req, res, next) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = Math.min(parseInt(req.query.limit) || 20, 100);
        const offset = (page - 1) * limit;
        const search = req.query.search;
        const status = req.query.status;
        let query = `
      SELECT u.id, u.name, u.email, u.phone, u.cpf, u.status, u.email_verified, u.is_influencer, u.last_login, u.created_at,
             w.balance, w.bonus_balance, w.total_deposited, w.total_withdrawn
      FROM users u LEFT JOIN wallets w ON u.id = w.user_id WHERE 1=1`;
        let countQuery = 'SELECT COUNT(*) FROM users WHERE 1=1';
        const params = [];
        const countParams = [];
        if (search) {
            const searchParam = `%${search}%`;
            params.push(searchParam);
            countParams.push(searchParam);
            const pIdx = params.length;
            query += ` AND (u.name ILIKE $${pIdx} OR u.email ILIKE $${pIdx} OR u.cpf ILIKE $${pIdx} OR u.id::text ILIKE $${pIdx})`;
            countQuery += ` AND (name ILIKE $${pIdx} OR email ILIKE $${pIdx} OR cpf ILIKE $${pIdx} OR id::text ILIKE $${pIdx})`;
        }
        if (status) {
            params.push(status);
            countParams.push(status);
            query += ` AND u.status = $${params.length}`;
            countQuery += ` AND status = $${countParams.length}`;
        }
        query += ` ORDER BY u.created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
        params.push(limit, offset);
        const [{ rows }, { rows: countRows }] = await Promise.all([
            database_1.default.query(query, params),
            database_1.default.query(countQuery, countParams),
        ]);
        res.json({
            users: rows,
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
        const { rows: [user] } = await database_1.default.query(`SELECT u.*, w.balance, w.bonus_balance, w.total_deposited, w.total_withdrawn, w.total_won, w.total_spent
       FROM users u LEFT JOIN wallets w ON u.id = w.user_id WHERE u.id = $1`, [req.params.id]);
        if (!user)
            throw new errors_1.NotFoundError('Usuário não encontrado');
        delete user.password_hash;
        delete user.password_reset_token;
        delete user.email_verification_token;
        res.json({ user });
    }
    catch (error) {
        next(error);
    }
});
router.get('/:id/deposits', auth_1.authenticateAdmin, async (req, res, next) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = Math.min(parseInt(req.query.limit) || 20, 100);
        const offset = (page - 1) * limit;
        const [{ rows }, { rows: countRows }] = await Promise.all([
            database_1.default.query('SELECT * FROM deposits WHERE user_id = $1 ORDER BY created_at DESC LIMIT $2 OFFSET $3', [req.params.id, limit, offset]),
            database_1.default.query('SELECT COUNT(*) FROM deposits WHERE user_id = $1', [req.params.id]),
        ]);
        res.json({ deposits: rows, total: parseInt(countRows[0].count), page, limit });
    }
    catch (error) {
        next(error);
    }
});
router.get('/:id/withdrawals', auth_1.authenticateAdmin, async (req, res, next) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = Math.min(parseInt(req.query.limit) || 20, 100);
        const offset = (page - 1) * limit;
        const [{ rows }, { rows: countRows }] = await Promise.all([
            database_1.default.query('SELECT * FROM withdrawals WHERE user_id = $1 ORDER BY created_at DESC LIMIT $2 OFFSET $3', [req.params.id, limit, offset]),
            database_1.default.query('SELECT COUNT(*) FROM withdrawals WHERE user_id = $1', [req.params.id]),
        ]);
        res.json({ withdrawals: rows, total: parseInt(countRows[0].count), page, limit });
    }
    catch (error) {
        next(error);
    }
});
router.get('/:id/games', auth_1.authenticateAdmin, async (req, res, next) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = Math.min(parseInt(req.query.limit) || 20, 100);
        const offset = (page - 1) * limit;
        const [{ rows }, { rows: countRows }] = await Promise.all([
            database_1.default.query(`SELECT gs.*, g.name as game_name FROM game_sessions gs JOIN games g ON gs.game_id = g.id
         WHERE gs.user_id = $1 ORDER BY gs.created_at DESC LIMIT $2 OFFSET $3`, [req.params.id, limit, offset]),
            database_1.default.query('SELECT COUNT(*) FROM game_sessions WHERE user_id = $1', [req.params.id]),
        ]);
        res.json({ games: rows, total: parseInt(countRows[0].count), page, limit });
    }
    catch (error) {
        next(error);
    }
});
router.get('/:id/transactions', auth_1.authenticateAdmin, async (req, res, next) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = Math.min(parseInt(req.query.limit) || 20, 100);
        const offset = (page - 1) * limit;
        const { rows } = await database_1.default.query('SELECT * FROM wallet_transactions WHERE user_id = $1 ORDER BY created_at DESC LIMIT $2 OFFSET $3', [req.params.id, limit, offset]);
        res.json({ transactions: rows, page, limit });
    }
    catch (error) {
        next(error);
    }
});
router.put('/:id/status', auth_1.authenticateAdmin, (0, auth_1.requireRole)('super_admin', 'manager'), async (req, res, next) => {
    try {
        const { status } = req.body;
        if (!['active', 'suspended', 'blocked'].includes(status)) {
            throw new errors_1.ValidationError('Status inválido');
        }
        const { rows: [user] } = await database_1.default.query('UPDATE users SET status = $1 WHERE id = $2 RETURNING id, name, email, status', [status, req.params.id]);
        if (!user)
            throw new errors_1.NotFoundError('Usuário não encontrado');
        await (0, auditService_1.logAudit)({
            actorType: 'admin',
            actorId: req.admin.id,
            action: `user.${status}`,
            entityType: 'user',
            entityId: req.params.id,
            details: { newStatus: status },
            ipAddress: req.ip,
        });
        res.json({ user, message: `Usuário ${status === 'active' ? 'ativado' : status === 'suspended' ? 'suspenso' : 'bloqueado'}` });
    }
    catch (error) {
        next(error);
    }
});
router.put('/:id/influencer', auth_1.authenticateAdmin, (0, auth_1.requireRole)('super_admin', 'manager'), async (req, res, next) => {
    try {
        const { is_influencer } = req.body;
        const { rows: [user] } = await database_1.default.query('UPDATE users SET is_influencer = $1 WHERE id = $2 RETURNING id, name, is_influencer', [!!is_influencer, req.params.id]);
        if (!user)
            throw new errors_1.NotFoundError('Usuário não encontrado');
        await (0, auditService_1.logAudit)({
            actorType: 'admin', actorId: req.admin.id,
            action: is_influencer ? 'user.set_influencer' : 'user.remove_influencer',
            entityType: 'user', entityId: req.params.id,
            details: { is_influencer: !!is_influencer }, ipAddress: req.ip,
        });
        res.json({ user, message: is_influencer ? 'Influenciador ativado' : 'Influenciador removido' });
    }
    catch (error) {
        next(error);
    }
});
router.post('/:id/balance', auth_1.authenticateAdmin, (0, auth_1.requireRole)('super_admin', 'manager'), async (req, res, next) => {
    try {
        const { amount, description } = req.body;
        const numAmount = parseFloat(amount);
        if (!amount || isNaN(numAmount) || numAmount <= 0) {
            throw new errors_1.ValidationError('Valor inválido');
        }
        const { rows: [user] } = await database_1.default.query('SELECT id, name FROM users WHERE id = $1', [req.params.id]);
        if (!user)
            throw new errors_1.NotFoundError('Usuário não encontrado');
        const { creditWallet } = await Promise.resolve().then(() => __importStar(require('../../services/walletService')));
        await creditWallet({
            userId: user.id,
            type: 'bonus',
            amount: numAmount,
            referenceType: 'admin_credit',
            referenceId: req.admin.id,
            description: description || `Crédito manual pelo admin`,
        });
        await (0, auditService_1.logAudit)({
            actorType: 'admin',
            actorId: req.admin.id,
            action: 'user.balance_credit',
            entityType: 'user',
            entityId: user.id,
            details: { amount: numAmount, description },
            ipAddress: req.ip,
        });
        const { rows: [wallet] } = await database_1.default.query('SELECT balance, bonus_balance FROM wallets WHERE user_id = $1', [user.id]);
        res.json({ message: `R$ ${numAmount.toFixed(2)} creditado para ${user.name}`, wallet });
    }
    catch (error) {
        next(error);
    }
});
exports.default = router;
//# sourceMappingURL=users.js.map