"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../../middleware/auth");
const database_1 = __importDefault(require("../../config/database"));
const router = (0, express_1.Router)();
router.get('/', auth_1.authenticateAdmin, (0, auth_1.requireRole)('super_admin', 'manager'), async (req, res, next) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = Math.min(parseInt(req.query.limit) || 50, 200);
        const offset = (page - 1) * limit;
        const actorType = req.query.actor_type;
        const action = req.query.action;
        const startDate = req.query.start_date;
        const endDate = req.query.end_date;
        let query = `
      SELECT al.*,
        CASE WHEN al.actor_type = 'admin' THEN (SELECT name FROM admins WHERE id = al.actor_id)
             WHEN al.actor_type = 'user' THEN (SELECT name FROM users WHERE id = al.actor_id)
             ELSE 'Sistema' END as actor_name
      FROM audit_logs al WHERE 1=1`;
        let countQuery = 'SELECT COUNT(*) FROM audit_logs WHERE 1=1';
        const params = [];
        const countParams = [];
        if (actorType) {
            params.push(actorType);
            countParams.push(actorType);
            query += ` AND al.actor_type = $${params.length}`;
            countQuery += ` AND actor_type = $${countParams.length}`;
        }
        if (action) {
            params.push(`%${action}%`);
            countParams.push(`%${action}%`);
            query += ` AND al.action ILIKE $${params.length}`;
            countQuery += ` AND action ILIKE $${countParams.length}`;
        }
        if (startDate) {
            params.push(startDate);
            countParams.push(startDate);
            query += ` AND al.created_at >= $${params.length}::date`;
            countQuery += ` AND created_at >= $${countParams.length}::date`;
        }
        if (endDate) {
            params.push(endDate);
            countParams.push(endDate);
            query += ` AND al.created_at <= $${params.length}::date + INTERVAL '1 day'`;
            countQuery += ` AND created_at <= $${countParams.length}::date + INTERVAL '1 day'`;
        }
        query += ` ORDER BY al.created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
        params.push(limit, offset);
        const [{ rows }, { rows: countRows }] = await Promise.all([
            database_1.default.query(query, params),
            database_1.default.query(countQuery, countParams),
        ]);
        res.json({
            logs: rows,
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
//# sourceMappingURL=audit.js.map