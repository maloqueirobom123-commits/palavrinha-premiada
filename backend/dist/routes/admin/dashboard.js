"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../../middleware/auth");
const database_1 = __importDefault(require("../../config/database"));
const router = (0, express_1.Router)();
router.get('/stats', auth_1.authenticateAdmin, async (_req, res, next) => {
    try {
        const queries = await Promise.all([
            database_1.default.query('SELECT COUNT(*) as total FROM users'),
            database_1.default.query("SELECT COUNT(*) as total FROM users WHERE last_login >= NOW() - INTERVAL '30 days'"),
            database_1.default.query("SELECT COALESCE(SUM(amount), 0) as total FROM deposits WHERE status = 'approved'"),
            database_1.default.query("SELECT COALESCE(SUM(amount), 0) as total FROM withdrawals WHERE status IN ('pending', 'processing', 'completed')"),
            database_1.default.query("SELECT COALESCE(SUM(amount), 0) as total FROM withdrawals WHERE status = 'completed'"),
            database_1.default.query("SELECT COUNT(*) as total FROM deposits WHERE status = 'pending'"),
            database_1.default.query("SELECT COUNT(*) as total FROM withdrawals WHERE status = 'pending'"),
            database_1.default.query('SELECT COALESCE(SUM(balance), 0) as total FROM wallets'),
            database_1.default.query("SELECT COUNT(*) as total FROM game_sessions WHERE created_at >= CURRENT_DATE"),
            database_1.default.query("SELECT COALESCE(SUM(prize_amount), 0) as total FROM game_sessions WHERE status = 'won'"),
        ]);
        res.json({
            totalUsers: parseInt(queries[0].rows[0].total),
            activeUsers: parseInt(queries[1].rows[0].total),
            totalDeposited: parseFloat(queries[2].rows[0].total),
            totalWithdrawalRequested: parseFloat(queries[3].rows[0].total),
            totalWithdrawalApproved: parseFloat(queries[4].rows[0].total),
            pendingDeposits: parseInt(queries[5].rows[0].total),
            pendingWithdrawals: parseInt(queries[6].rows[0].total),
            totalWalletBalance: parseFloat(queries[7].rows[0].total),
            todayGames: parseInt(queries[8].rows[0].total),
            totalPrizes: parseFloat(queries[9].rows[0].total),
        });
    }
    catch (error) {
        next(error);
    }
});
router.get('/chart/daily', auth_1.authenticateAdmin, async (req, res, next) => {
    try {
        const days = parseInt(req.query.days) || 30;
        const safeDays = Math.min(days, 365);
        const [deposits, withdrawals, games] = await Promise.all([
            database_1.default.query(`SELECT DATE(created_at) as date, COUNT(*) as count, COALESCE(SUM(amount), 0) as total
         FROM deposits WHERE status = 'approved' AND created_at >= NOW() - $1::interval
         GROUP BY DATE(created_at) ORDER BY date`, [`${safeDays} days`]),
            database_1.default.query(`SELECT DATE(created_at) as date, COUNT(*) as count, COALESCE(SUM(amount), 0) as total
         FROM withdrawals WHERE status = 'completed' AND created_at >= NOW() - $1::interval
         GROUP BY DATE(created_at) ORDER BY date`, [`${safeDays} days`]),
            database_1.default.query(`SELECT DATE(created_at) as date, COUNT(*) as count
         FROM game_sessions WHERE created_at >= NOW() - $1::interval
         GROUP BY DATE(created_at) ORDER BY date`, [`${safeDays} days`]),
        ]);
        res.json({
            deposits: deposits.rows,
            withdrawals: withdrawals.rows,
            games: games.rows,
        });
    }
    catch (error) {
        next(error);
    }
});
router.get('/recent-activity', auth_1.authenticateAdmin, async (_req, res, next) => {
    try {
        const [recentDeposits, recentWithdrawals, recentUsers] = await Promise.all([
            database_1.default.query(`SELECT d.*, u.name as user_name, u.email as user_email
         FROM deposits d JOIN users u ON d.user_id = u.id
         ORDER BY d.created_at DESC LIMIT 10`),
            database_1.default.query(`SELECT w.*, u.name as user_name, u.email as user_email
         FROM withdrawals w JOIN users u ON w.user_id = u.id
         ORDER BY w.created_at DESC LIMIT 10`),
            database_1.default.query('SELECT id, name, email, created_at FROM users ORDER BY created_at DESC LIMIT 10'),
        ]);
        res.json({
            recentDeposits: recentDeposits.rows,
            recentWithdrawals: recentWithdrawals.rows,
            recentUsers: recentUsers.rows,
        });
    }
    catch (error) {
        next(error);
    }
});
exports.default = router;
//# sourceMappingURL=dashboard.js.map