"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../../middleware/auth");
const database_1 = __importDefault(require("../../config/database"));
const router = (0, express_1.Router)();
router.get('/summary', auth_1.authenticateAdmin, (0, auth_1.requireRole)('super_admin', 'manager', 'financial_operator'), async (req, res, next) => {
    try {
        const startDate = req.query.start_date || null;
        const endDate = req.query.end_date || null;
        let dateFilter = '';
        const params = [];
        if (startDate) {
            params.push(startDate);
            dateFilter += ` AND created_at >= $${params.length}::date`;
        }
        if (endDate) {
            params.push(endDate);
            dateFilter += ` AND created_at <= $${params.length}::date + INTERVAL '1 day'`;
        }
        const queries = await Promise.all([
            database_1.default.query(`SELECT COALESCE(SUM(amount), 0) as total FROM deposits WHERE status = 'approved'${dateFilter}`, params),
            database_1.default.query(`SELECT COALESCE(SUM(amount), 0) as total FROM withdrawals WHERE status = 'completed'${dateFilter}`, params),
            database_1.default.query(`SELECT COALESCE(SUM(prize_amount), 0) as total FROM game_sessions WHERE status = 'won'${dateFilter}`, params),
            database_1.default.query(`SELECT COALESCE(SUM(entry_fee), 0) as total FROM game_sessions${dateFilter.replace(/created_at/g, 'created_at')}`, params),
            database_1.default.query(`SELECT COALESCE(SUM(CASE WHEN type = 'refund' THEN ABS(amount) ELSE 0 END), 0) as total FROM transactions WHERE 1=1${dateFilter}`, params),
        ]);
        const totalDeposits = parseFloat(queries[0].rows[0].total);
        const totalWithdrawals = parseFloat(queries[1].rows[0].total);
        const totalPrizes = parseFloat(queries[2].rows[0].total);
        const totalEntryFees = parseFloat(queries[3].rows[0].total);
        const totalRefunds = parseFloat(queries[4].rows[0].total);
        res.json({
            totalDeposits,
            totalWithdrawals,
            totalPrizes,
            totalEntryFees,
            totalRefunds,
            netRevenue: totalDeposits - totalWithdrawals - totalRefunds,
            gameRevenue: totalEntryFees - totalPrizes,
        });
    }
    catch (error) {
        next(error);
    }
});
router.get('/transactions', auth_1.authenticateAdmin, (0, auth_1.requireRole)('super_admin', 'manager', 'financial_operator'), async (req, res, next) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = Math.min(parseInt(req.query.limit) || 20, 100);
        const offset = (page - 1) * limit;
        const type = req.query.type;
        const startDate = req.query.start_date;
        const endDate = req.query.end_date;
        let query = `
      SELECT t.*, u.name as user_name, u.email as user_email
      FROM transactions t LEFT JOIN users u ON t.user_id = u.id WHERE 1=1`;
        let countQuery = 'SELECT COUNT(*) FROM transactions WHERE 1=1';
        const params = [];
        const countParams = [];
        if (type) {
            params.push(type);
            countParams.push(type);
            query += ` AND t.type = $${params.length}`;
            countQuery += ` AND type = $${countParams.length}`;
        }
        if (startDate) {
            params.push(startDate);
            countParams.push(startDate);
            query += ` AND t.created_at >= $${params.length}::date`;
            countQuery += ` AND created_at >= $${countParams.length}::date`;
        }
        if (endDate) {
            params.push(endDate);
            countParams.push(endDate);
            query += ` AND t.created_at <= $${params.length}::date + INTERVAL '1 day'`;
            countQuery += ` AND created_at <= $${countParams.length}::date + INTERVAL '1 day'`;
        }
        query += ` ORDER BY t.created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
        params.push(limit, offset);
        const [{ rows }, { rows: countRows }] = await Promise.all([
            database_1.default.query(query, params),
            database_1.default.query(countQuery, countParams),
        ]);
        res.json({
            transactions: rows,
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
router.get('/export', auth_1.authenticateAdmin, (0, auth_1.requireRole)('super_admin', 'manager', 'financial_operator'), async (req, res, next) => {
    try {
        const startDate = req.query.start_date;
        const endDate = req.query.end_date;
        const type = req.query.type;
        let query = `
      SELECT t.id, t.type, t.amount, t.status, t.description, t.created_at,
             u.name as user_name, u.email as user_email
      FROM transactions t LEFT JOIN users u ON t.user_id = u.id WHERE 1=1`;
        const params = [];
        if (type) {
            params.push(type);
            query += ` AND t.type = $${params.length}`;
        }
        if (startDate) {
            params.push(startDate);
            query += ` AND t.created_at >= $${params.length}::date`;
        }
        if (endDate) {
            params.push(endDate);
            query += ` AND t.created_at <= $${params.length}::date + INTERVAL '1 day'`;
        }
        query += ' ORDER BY t.created_at DESC LIMIT 10000';
        const { rows } = await database_1.default.query(query, params);
        let csv = 'ID,Tipo,Valor,Status,Descrição,Usuário,Email,Data\n';
        for (const row of rows) {
            csv += `${row.id},${row.type},${row.amount},${row.status},"${(row.description || '').replace(/"/g, '""')}","${row.user_name || ''}",${row.user_email || ''},${row.created_at}\n`;
        }
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="transacoes_${new Date().toISOString().split('T')[0]}.csv"`);
        res.send('﻿' + csv);
    }
    catch (error) {
        next(error);
    }
});
exports.default = router;
//# sourceMappingURL=financial.js.map