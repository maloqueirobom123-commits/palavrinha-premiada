import { Router, Request, Response, NextFunction } from 'express';
import { authenticateAdmin, requireRole } from '../../middleware/auth';
import db from '../../config/database';

const router = Router();

router.get('/users', authenticateAdmin, requireRole('super_admin', 'manager'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const days = parseInt(req.query.days as string) || 30;
    const { rows } = await db.query(
      `SELECT DATE(created_at) as date, COUNT(*) as count
       FROM users WHERE created_at >= NOW() - $1::interval
       GROUP BY DATE(created_at) ORDER BY date`,
      [`${Math.min(days, 365)} days`]
    );
    res.json({ data: rows });
  } catch (error) {
    next(error);
  }
});

router.get('/games', authenticateAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const days = parseInt(req.query.days as string) || 30;
    const [byStatus, byDifficulty, byGame] = await Promise.all([
      db.query(
        `SELECT status, COUNT(*) as count FROM game_sessions
         WHERE created_at >= NOW() - $1::interval GROUP BY status`,
        [`${Math.min(days, 365)} days`]
      ),
      db.query(
        `SELECT g.difficulty, COUNT(*) as count
         FROM game_sessions gs JOIN games g ON gs.game_id = g.id
         WHERE gs.created_at >= NOW() - $1::interval GROUP BY g.difficulty`,
        [`${Math.min(days, 365)} days`]
      ),
      db.query(
        `SELECT g.name, COUNT(*) as count, COALESCE(SUM(gs.entry_fee), 0) as total_fees,
                COALESCE(SUM(gs.prize_amount), 0) as total_prizes
         FROM game_sessions gs JOIN games g ON gs.game_id = g.id
         WHERE gs.created_at >= NOW() - $1::interval GROUP BY g.name ORDER BY count DESC`,
        [`${Math.min(days, 365)} days`]
      ),
    ]);

    res.json({
      byStatus: byStatus.rows,
      byDifficulty: byDifficulty.rows,
      byGame: byGame.rows,
    });
  } catch (error) {
    next(error);
  }
});

router.get('/financial', authenticateAdmin, requireRole('super_admin', 'manager', 'financial_operator'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const days = parseInt(req.query.days as string) || 30;
    const interval = `${Math.min(days, 365)} days`;

    const [daily, summary] = await Promise.all([
      db.query(
        `SELECT DATE(created_at) as date,
                SUM(CASE WHEN type = 'deposit' AND amount > 0 THEN amount ELSE 0 END) as deposits,
                SUM(CASE WHEN type = 'withdrawal' THEN ABS(amount) ELSE 0 END) as withdrawals,
                SUM(CASE WHEN type = 'prize' THEN amount ELSE 0 END) as prizes,
                SUM(CASE WHEN type = 'game_entry' THEN ABS(amount) ELSE 0 END) as entries
         FROM transactions WHERE created_at >= NOW() - $1::interval
         GROUP BY DATE(created_at) ORDER BY date`,
        [interval]
      ),
      db.query(
        `SELECT type, COUNT(*) as count, COALESCE(SUM(ABS(amount)), 0) as total
         FROM transactions WHERE created_at >= NOW() - $1::interval
         GROUP BY type ORDER BY total DESC`,
        [interval]
      ),
    ]);

    res.json({ daily: daily.rows, summary: summary.rows });
  } catch (error) {
    next(error);
  }
});

export default router;
