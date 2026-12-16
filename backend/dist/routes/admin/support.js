"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../../middleware/auth");
const database_1 = __importDefault(require("../../config/database"));
const errors_1 = require("../../utils/errors");
const router = (0, express_1.Router)();
router.get('/tickets', auth_1.authenticateAdmin, async (req, res, next) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = Math.min(parseInt(req.query.limit) || 20, 100);
        const offset = (page - 1) * limit;
        const status = req.query.status;
        let query = `
      SELECT st.*, u.name as user_name, u.email as user_email
      FROM support_tickets st JOIN users u ON st.user_id = u.id WHERE 1=1`;
        let countQuery = 'SELECT COUNT(*) FROM support_tickets WHERE 1=1';
        const params = [];
        const countParams = [];
        if (status) {
            params.push(status);
            countParams.push(status);
            query += ` AND st.status = $${params.length}`;
            countQuery += ` AND status = $${countParams.length}`;
        }
        query += ` ORDER BY st.created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
        params.push(limit, offset);
        const [{ rows }, { rows: countRows }] = await Promise.all([
            database_1.default.query(query, params),
            database_1.default.query(countQuery, countParams),
        ]);
        res.json({ tickets: rows, total: parseInt(countRows[0].count), page, limit });
    }
    catch (error) {
        next(error);
    }
});
router.get('/tickets/:id', auth_1.authenticateAdmin, async (req, res, next) => {
    try {
        const { rows: [ticket] } = await database_1.default.query(`SELECT st.*, u.name as user_name, u.email as user_email
       FROM support_tickets st JOIN users u ON st.user_id = u.id WHERE st.id = $1`, [req.params.id]);
        if (!ticket)
            throw new errors_1.NotFoundError('Ticket não encontrado');
        const { rows: messages } = await database_1.default.query('SELECT * FROM support_messages WHERE ticket_id = $1 ORDER BY created_at ASC', [ticket.id]);
        res.json({ ticket, messages });
    }
    catch (error) {
        next(error);
    }
});
router.post('/tickets/:id/reply', auth_1.authenticateAdmin, async (req, res, next) => {
    try {
        const { message } = req.body;
        if (!message)
            throw new errors_1.ValidationError('Mensagem é obrigatória');
        const { rows: [ticket] } = await database_1.default.query('SELECT * FROM support_tickets WHERE id = $1', [req.params.id]);
        if (!ticket)
            throw new errors_1.NotFoundError('Ticket não encontrado');
        await database_1.default.query(`INSERT INTO support_messages (ticket_id, sender_type, sender_id, message) VALUES ($1, 'admin', $2, $3)`, [ticket.id, req.admin.id, message]);
        await database_1.default.query("UPDATE support_tickets SET status = 'in_progress', assigned_to = $1 WHERE id = $2", [req.admin.id, ticket.id]);
        await database_1.default.query(`INSERT INTO notifications (user_id, title, message, type)
       VALUES ($1, 'Resposta do suporte', 'Você recebeu uma resposta no seu ticket de suporte.', 'info')`, [ticket.user_id]);
        res.json({ message: 'Resposta enviada' });
    }
    catch (error) {
        next(error);
    }
});
router.put('/tickets/:id/status', auth_1.authenticateAdmin, async (req, res, next) => {
    try {
        const { status } = req.body;
        const validStatuses = ['open', 'in_progress', 'waiting_user', 'resolved', 'closed'];
        if (!validStatuses.includes(status))
            throw new errors_1.ValidationError('Status inválido');
        const closedAt = ['resolved', 'closed'].includes(status) ? 'NOW()' : 'NULL';
        await database_1.default.query(`UPDATE support_tickets SET status = $1, closed_at = ${closedAt} WHERE id = $2`, [status, req.params.id]);
        res.json({ message: 'Status atualizado' });
    }
    catch (error) {
        next(error);
    }
});
exports.default = router;
//# sourceMappingURL=support.js.map