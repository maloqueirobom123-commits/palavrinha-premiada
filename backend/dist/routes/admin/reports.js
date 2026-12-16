"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../../middleware/auth");
const database_1 = __importDefault(require("../../config/database"));
const router = (0, express_1.Router)();
router.get('/users', auth_1.authenticateAdmin, (0, auth_1.requireRole)('super_admin', 'manager'), async (req, res, next) => {
    try {
        const days = parseInt(req.query.days) || 30;
        const { rows } = await database_1.default.query(`SELECT DATE(created_at) as date, COUNT(*) as count
       FROM users WHERE created_at >= NOW() - $1::interval
       GROUP BY DATE(created_at) ORDER BY date`, [`${Math.min(days, 365)} days`]);
        res.json({ data: rows });
    }
    catch (error) {
        next(error);
    }
});
router.get('/games', auth_1.authenticateAdmin, async (req, res, next) => {
    try {
        const days = parseInt(req.query.days) || 30;
        const [byStatus, byDifficulty, byGame] = await Promise.all([
            database_1.default.query(`SELECT status, COUNT(*) as count FROM game_sessions
         WHERE created_at >= NOW() - $1::interval GROUP BY status`, [`${Math.min(days, 365)} days`]),
            database_1.default.query(`SELECT g.difficulty, COUNT(*) as count
         FROM game_sessions gs JOIN games g ON gs.game_id = g.id
         WHERE gs.created_at >= NOW() - $1::interval GROUP BY g.difficulty`, [`${Math.min(days, 365)} days`]),
            database_1.default.query(`SELECT g.name, COUNT(*) as count, COALESCE(SUM(gs.entry_fee), 0) as total_fees,
                COALESCE(SUM(gs.prize_amount), 0) as total_prizes
         FROM game_sessions gs JOIN games g ON gs.game_id = g.id
         WHERE gs.created_at >= NOW() - $1::interval GROUP BY g.name ORDER BY count DESC`, [`${Math.min(days, 365)} days`]),
        ]);
        res.json({
            byStatus: byStatus.rows,
            byDifficulty: byDifficulty.rows,
            byGame: byGame.rows,
        });
    }
    catch (error) {
        next(error);
    }
});
router.get('/financial', auth_1.authenticateAdmin, (0, auth_1.requireRole)('super_admin', 'manager', 'financial_operator'), async (req, res, next) => {
    try {
        const days = parseInt(req.query.days) || 30;
        const interval = `${Math.min(days, 365)} days`;
        const [daily, summary] = await Promise.all([
            database_1.default.query(`SELECT DATE(created_at) as date,
                SUM(CASE WHEN type = 'deposit' AND amount > 0 THEN amount ELSE 0 END) as deposits,
                SUM(CASE WHEN type = 'withdrawal' THEN ABS(amount) ELSE 0 END) as withdrawals,
                SUM(CASE WHEN type = 'prize' THEN amount ELSE 0 END) as prizes,
                SUM(CASE WHEN type = 'game_entry' THEN ABS(amount) ELSE 0 END) as entries
         FROM transactions WHERE created_at >= NOW() - $1::interval
         GROUP BY DATE(created_at) ORDER BY date`, [interval]),
            database_1.default.query(`SELECT type, COUNT(*) as count, COALESCE(SUM(ABS(amount)), 0) as total
         FROM transactions WHERE created_at >= NOW() - $1::interval
         GROUP BY type ORDER BY total DESC`, [interval]),
        ]);
        res.json({ daily: daily.rows, summary: summary.rows });
    }
    catch (error) {
        next(error);
    }
});
exports.default = router;
//# sourceMappingURL=reports.js.map