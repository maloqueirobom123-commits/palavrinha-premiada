"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
const database_1 = __importDefault(require("../config/database"));
const errors_1 = require("../utils/errors");
const router = (0, express_1.Router)();
router.post('/tickets', auth_1.authenticateUser, async (req, res, next) => {
    try {
        const { subject, category, message } = req.body;
        if (!subject || !message)
            throw new errors_1.ValidationError('Assunto e mensagem são obrigatórios');
        const { rows: [ticket] } = await database_1.default.query(`INSERT INTO support_tickets (user_id, subject, category) VALUES ($1, $2, $3) RETURNING *`, [req.user.id, subject, category || 'general']);
        await database_1.default.query(`INSERT INTO support_messages (ticket_id, sender_type, sender_id, message) VALUES ($1, 'user', $2, $3)`, [ticket.id, req.user.id, message]);
        res.status(201).json({ ticket });
    }
    catch (error) {
        next(error);
    }
});
router.get('/tickets', auth_1.authenticateUser, async (req, res, next) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = Math.min(parseInt(req.query.limit) || 20, 100);
        const offset = (page - 1) * limit;
        const [{ rows }, { rows: countRows }] = await Promise.all([
            database_1.default.query('SELECT * FROM support_tickets WHERE user_id = $1 ORDER BY created_at DESC LIMIT $2 OFFSET $3', [req.user.id, limit, offset]),
            database_1.default.query('SELECT COUNT(*) FROM support_tickets WHERE user_id = $1', [req.user.id]),
        ]);
        res.json({
            tickets: rows,
            total: parseInt(countRows[0].count),
            page,
            limit,
        });
    }
    catch (error) {
        next(error);
    }
});
router.get('/tickets/:id', auth_1.authenticateUser, async (req, res, next) => {
    try {
        const { rows: [ticket] } = await database_1.default.query('SELECT * FROM support_tickets WHERE id = $1 AND user_id = $2', [req.params.id, req.user.id]);
        if (!ticket)
            throw new errors_1.NotFoundError('Ticket não encontrado');
        const { rows: messages } = await database_1.default.query('SELECT * FROM support_messages WHERE ticket_id = $1 ORDER BY created_at ASC', [ticket.id]);
        res.json({ ticket, messages });
    }
    catch (error) {
        next(error);
    }
});
router.post('/tickets/:id/messages', auth_1.authenticateUser, async (req, res, next) => {
    try {
        const { message } = req.body;
        if (!message)
            throw new errors_1.ValidationError('Mensagem é obrigatória');
        const { rows: [ticket] } = await database_1.default.query("SELECT * FROM support_tickets WHERE id = $1 AND user_id = $2 AND status NOT IN ('closed')", [req.params.id, req.user.id]);
        if (!ticket)
            throw new errors_1.NotFoundError('Ticket não encontrado ou fechado');
        const { rows: [msg] } = await database_1.default.query(`INSERT INTO support_messages (ticket_id, sender_type, sender_id, message) VALUES ($1, 'user', $2, $3) RETURNING *`, [ticket.id, req.user.id, message]);
        await database_1.default.query("UPDATE support_tickets SET status = 'open' WHERE id = $1", [ticket.id]);
        res.status(201).json({ message: msg });
    }
    catch (error) {
        next(error);
    }
});
exports.default = router;
//# sourceMappingURL=support.js.map