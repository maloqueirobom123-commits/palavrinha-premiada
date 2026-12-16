"use strict";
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
      SELECT u.id, u.name, u.email, u.phone, u.cpf, u.status, u.email_verified, u.last_login, u.created_at,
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
exports.default = router;
//# sourceMappingURL=users.js.map