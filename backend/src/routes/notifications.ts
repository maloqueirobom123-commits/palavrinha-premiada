import { Router, Request, Response, NextFunction } from 'express';
import { authenticateUser } from '../middleware/auth';
import db from '../config/database';

const router = Router();

router.get('/', authenticateUser, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = Math.min(parseInt(req.query.limit as string) || 20, 50);
    const offset = (page - 1) * limit;

    const { rows } = await db.query(
      'SELECT * FROM notifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT $2 OFFSET $3',
      [req.user!.id, limit, offset]
    );

    const { rows: [{ count }] } = await db.query(
      "SELECT COUNT(*) FROM notifications WHERE user_id = $1 AND is_read = false",
      [req.user!.id]
    );

    res.json({ notifications: rows, unreadCount: parseInt(count) });
  } catch (error) {
    next(error);
  }
});

router.put('/read-all', authenticateUser, async (req: Request, res: Response, next: NextFunction) => {
  try {
    await db.query('UPDATE notifications SET is_read = true WHERE user_id = $1', [req.user!.id]);
    res.json({ message: 'Todas as notificações foram marcadas como lidas' });
  } catch (error) {
    next(error);
  }
});

router.put('/:id/read', authenticateUser, async (req: Request, res: Response, next: NextFunction) => {
  try {
    await db.query(
      'UPDATE notifications SET is_read = true WHERE id = $1 AND user_id = $2',
      [req.params.id, req.user!.id]
    );
    res.json({ message: 'Notificação marcada como lida' });
  } catch (error) {
    next(error);
  }
});

export default router;
