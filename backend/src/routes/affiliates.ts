import { Router, Request, Response, NextFunction } from 'express';
import { authenticateUser } from '../middleware/auth';
import db from '../config/database';
import crypto from 'crypto';

const router = Router();

// Get or create affiliate code for current user
router.get('/me', authenticateUser, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id;
    let { rows: [aff] } = await db.query('SELECT * FROM affiliates WHERE user_id = $1', [userId]);

    if (!aff) {
      const code = crypto.randomBytes(4).toString('hex');
      const { rows: [newAff] } = await db.query(
        'INSERT INTO affiliates (user_id, code) VALUES ($1, $2) RETURNING *',
        [userId, code]
      );
      aff = newAff;
    }

    const { rows: [stats] } = await db.query(
      `SELECT COUNT(*) as total_referrals,
       COALESCE(SUM(CASE WHEN u.status = 'active' THEN 1 ELSE 0 END), 0) as active_referrals
       FROM users u WHERE u.referred_by = $1`,
      [userId]
    );

    const { rows: [earnings] } = await db.query(
      'SELECT COALESCE(SUM(amount), 0) as total_earned FROM affiliate_earnings WHERE affiliate_user_id = $1',
      [userId]
    );

    res.json({
      code: aff.code,
      link: `https://palavrinhas2027.com/register?ref=${aff.code}`,
      totalReferrals: parseInt(stats.total_referrals),
      activeReferrals: parseInt(stats.active_referrals),
      totalEarned: parseFloat(earnings.total_earned),
      commissionPercent: aff.commission_percent || 5,
    });
  } catch (error) { next(error); }
});

// Get referral list
router.get('/referrals', authenticateUser, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { rows } = await db.query(
      `SELECT u.id, u.name, u.created_at, u.status,
       COALESCE((SELECT SUM(amount) FROM affiliate_earnings WHERE affiliate_user_id = $1 AND referred_user_id = u.id), 0) as earned
       FROM users u WHERE u.referred_by = $1 ORDER BY u.created_at DESC`,
      [req.user!.id]
    );
    res.json({ referrals: rows });
  } catch (error) { next(error); }
});

export default router;
