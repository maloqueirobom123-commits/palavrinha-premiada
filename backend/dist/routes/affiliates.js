"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
const database_1 = __importDefault(require("../config/database"));
const crypto_1 = __importDefault(require("crypto"));
const router = (0, express_1.Router)();
// Get or create affiliate code for current user
router.get('/me', auth_1.authenticateUser, async (req, res, next) => {
    try {
        const userId = req.user.id;
        let { rows: [aff] } = await database_1.default.query('SELECT * FROM affiliates WHERE user_id = $1', [userId]);
        if (!aff) {
            const code = crypto_1.default.randomBytes(4).toString('hex');
            const { rows: [newAff] } = await database_1.default.query('INSERT INTO affiliates (user_id, code) VALUES ($1, $2) RETURNING *', [userId, code]);
            aff = newAff;
        }
        const { rows: [stats] } = await database_1.default.query(`SELECT COUNT(*) as total_referrals,
       COALESCE(SUM(CASE WHEN u.status = 'active' THEN 1 ELSE 0 END), 0) as active_referrals
       FROM users u WHERE u.referred_by = $1`, [userId]);
        const { rows: [earnings] } = await database_1.default.query('SELECT COALESCE(SUM(amount), 0) as total_earned FROM affiliate_earnings WHERE affiliate_user_id = $1', [userId]);
        res.json({
            code: aff.code,
            link: `https://palavrinhas2027.com/register?ref=${aff.code}`,
            totalReferrals: parseInt(stats.total_referrals),
            activeReferrals: parseInt(stats.active_referrals),
            totalEarned: parseFloat(earnings.total_earned),
            commissionPercent: aff.commission_percent || 5,
        });
    }
    catch (error) {
        next(error);
    }
});
// Get referral list
router.get('/referrals', auth_1.authenticateUser, async (req, res, next) => {
    try {
        const { rows } = await database_1.default.query(`SELECT u.id, u.name, u.created_at, u.status,
       COALESCE((SELECT SUM(amount) FROM affiliate_earnings WHERE affiliate_user_id = $1 AND referred_user_id = u.id), 0) as earned
       FROM users u WHERE u.referred_by = $1 ORDER BY u.created_at DESC`, [req.user.id]);
        res.json({ referrals: rows });
    }
    catch (error) {
        next(error);
    }
});
exports.default = router;
//# sourceMappingURL=affiliates.js.map