"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
const database_1 = __importDefault(require("../config/database"));
const router = (0, express_1.Router)();
router.get('/', auth_1.authenticateUser, async (req, res, next) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = Math.min(parseInt(req.query.limit) || 20, 50);
        const offset = (page - 1) * limit;
        const { rows } = await database_1.default.query('SELECT * FROM notifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT $2 OFFSET $3', [req.user.id, limit, offset]);
        const { rows: [{ count }] } = await database_1.default.query("SELECT COUNT(*) FROM notifications WHERE user_id = $1 AND is_read = false", [req.user.id]);
        res.json({ notifications: rows, unreadCount: parseInt(count) });
    }
    catch (error) {
        next(error);
    }
});
router.put('/read-all', auth_1.authenticateUser, async (req, res, next) => {
    try {
        await database_1.default.query('UPDATE notifications SET is_read = true WHERE user_id = $1', [req.user.id]);
        res.json({ message: 'Todas as notificações foram marcadas como lidas' });
    }
    catch (error) {
        next(error);
    }
});
router.put('/:id/read', auth_1.authenticateUser, async (req, res, next) => {
    try {
        await database_1.default.query('UPDATE notifications SET is_read = true WHERE id = $1 AND user_id = $2', [req.params.id, req.user.id]);
        res.json({ message: 'Notificação marcada como lida' });
    }
    catch (error) {
        next(error);
    }
});
exports.default = router;
//# sourceMappingURL=notifications.js.map