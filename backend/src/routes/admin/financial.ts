import { Router, Request, Response, NextFunction } from 'express';
import { authenticateAdmin, requireRole } from '../../middleware/auth';
import db from '../../config/database';

const router = Router();

router.get('/summary', authenticateAdmin, requireRole('super_admin', 'manager', 'financial_operator'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const startDate = req.query.start_date as string || null;
    const endDate = req.query.end_date as string || null;

    let dateFilter = '';
    const params: any[] = [];
    if (startDate) {
      params.push(startDate);
      dateFilter += ` AND created_at >= $${params.length}::date`;
    }
    if (endDate) {
      params.push(endDate);
      dateFilter += ` AND created_at <= $${params.length}::date + INTERVAL '1 day'`;
    }

    const queries = await Promise.all([
      db.query(`SELECT COALESCE(SUM(amount), 0) as total FROM deposits WHERE status = 'approved'${dateFilter}`, params),
      db.query(`SELECT COALESCE(SUM(amount), 0) as total FROM withdrawals WHERE status = 'completed'${dateFilter}`, params),
      db.query(`SELECT COALESCE(SUM(prize_amount), 0) as total FROM game_sessions WHERE status = 'won'${dateFilter}`, params),
      db.query(`SELECT COALESCE(SUM(entry_fee), 0) as total FROM game_sessions${dateFilter.replace(/created_at/g, 'created_at')}`, params),
      db.query(`SELECT COALESCE(SUM(CASE WHEN type = 'refund' THEN ABS(amount) ELSE 0 END), 0) as total FROM transactions WHERE 1=1${dateFilter}`, params),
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
  } catch (error) {
    next(error);
  }
});

router.get('/transactions', authenticateAdmin, requireRole('super_admin', 'manager', 'financial_operator'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
    const offset = (page - 1) * limit;
    const type = req.query.type as string;
    const startDate = req.query.start_date as string;
    const endDate = req.query.end_date as string;

    let query = `
      SELECT t.*, u.name as user_name, u.email as user_email
      FROM transactions t LEFT JOIN users u ON t.user_id = u.id WHERE 1=1`;
    let countQuery = 'SELECT COUNT(*) FROM transactions WHERE 1=1';
    const params: any[] = [];
    const countParams: any[] = [];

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
      db.query(query, params),
      db.query(countQuery, countParams),
    ]);

    res.json({
      transactions: rows,
      total: parseInt(countRows[0].count),
      page,
      limit,
      totalPages: Math.ceil(parseInt(countRows[0].count) / limit),
    });
  } catch (error) {
    next(error);
  }
});

router.get('/export', authenticateAdmin, requireRole('super_admin', 'manager', 'financial_operator'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const startDate = req.query.start_date as string;
    const endDate = req.query.end_date as string;
    const type = req.query.type as string;

    let query = `
      SELECT t.id, t.type, t.amount, t.status, t.description, t.created_at,
             u.name as user_name, u.email as user_email
      FROM transactions t LEFT JOIN users u ON t.user_id = u.id WHERE 1=1`;
    const params: any[] = [];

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

    const { rows } = await db.query(query, params);

    let csv = 'ID,Tipo,Valor,Status,Descrição,Usuário,Email,Data\n';
    for (const row of rows) {
      csv += `${row.id},${row.type},${row.amount},${row.status},"${(row.description || '').replace(/"/g, '""')}","${row.user_name || ''}",${row.user_email || ''},${row.created_at}\n`;
    }

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="transacoes_${new Date().toISOString().split('T')[0]}.csv"`);
    res.send('﻿' + csv);
  } catch (error) {
    next(error);
  }
});

export default router;
