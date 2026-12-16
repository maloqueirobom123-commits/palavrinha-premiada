import { Router, Request, Response, NextFunction } from 'express';
import { authenticateUser } from '../middleware/auth';
import db from '../config/database';
import { ValidationError, NotFoundError } from '../utils/errors';

const router = Router();

router.post('/tickets', authenticateUser, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { subject, category, message } = req.body;
    if (!subject || !message) throw new ValidationError('Assunto e mensagem são obrigatórios');

    const { rows: [ticket] } = await db.query(
      `INSERT INTO support_tickets (user_id, subject, category) VALUES ($1, $2, $3) RETURNING *`,
      [req.user!.id, subject, category || 'general']
    );

    await db.query(
      `INSERT INTO support_messages (ticket_id, sender_type, sender_id, message) VALUES ($1, 'user', $2, $3)`,
      [ticket.id, req.user!.id, message]
    );

    res.status(201).json({ ticket });
  } catch (error) {
    next(error);
  }
});

router.get('/tickets', authenticateUser, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
    const offset = (page - 1) * limit;

    const [{ rows }, { rows: countRows }] = await Promise.all([
      db.query(
        'SELECT * FROM support_tickets WHERE user_id = $1 ORDER BY created_at DESC LIMIT $2 OFFSET $3',
        [req.user!.id, limit, offset]
      ),
      db.query('SELECT COUNT(*) FROM support_tickets WHERE user_id = $1', [req.user!.id]),
    ]);

    res.json({
      tickets: rows,
      total: parseInt(countRows[0].count),
      page,
      limit,
    });
  } catch (error) {
    next(error);
  }
});

router.get('/tickets/:id', authenticateUser, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { rows: [ticket] } = await db.query(
      'SELECT * FROM support_tickets WHERE id = $1 AND user_id = $2',
      [req.params.id, req.user!.id]
    );
    if (!ticket) throw new NotFoundError('Ticket não encontrado');

    const { rows: messages } = await db.query(
      'SELECT * FROM support_messages WHERE ticket_id = $1 ORDER BY created_at ASC',
      [ticket.id]
    );

    res.json({ ticket, messages });
  } catch (error) {
    next(error);
  }
});

router.post('/tickets/:id/messages', authenticateUser, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { message } = req.body;
    if (!message) throw new ValidationError('Mensagem é obrigatória');

    const { rows: [ticket] } = await db.query(
      "SELECT * FROM support_tickets WHERE id = $1 AND user_id = $2 AND status NOT IN ('closed')",
      [req.params.id, req.user!.id]
    );
    if (!ticket) throw new NotFoundError('Ticket não encontrado ou fechado');

    const { rows: [msg] } = await db.query(
      `INSERT INTO support_messages (ticket_id, sender_type, sender_id, message) VALUES ($1, 'user', $2, $3) RETURNING *`,
      [ticket.id, req.user!.id, message]
    );

    await db.query("UPDATE support_tickets SET status = 'open' WHERE id = $1", [ticket.id]);

    res.status(201).json({ message: msg });
  } catch (error) {
    next(error);
  }
});

export default router;
