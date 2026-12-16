import { Router, Request, Response, NextFunction } from 'express';
import { authenticateAdmin } from '../../middleware/auth';
import db from '../../config/database';
import { NotFoundError, ValidationError } from '../../utils/errors';

const router = Router();

router.get('/tickets', authenticateAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
    const offset = (page - 1) * limit;
    const status = req.query.status as string;

    let query = `
      SELECT st.*, u.name as user_name, u.email as user_email
      FROM support_tickets st JOIN users u ON st.user_id = u.id WHERE 1=1`;
    let countQuery = 'SELECT COUNT(*) FROM support_tickets WHERE 1=1';
    const params: any[] = [];
    const countParams: any[] = [];

    if (status) {
      params.push(status); countParams.push(status);
      query += ` AND st.status = $${params.length}`;
      countQuery += ` AND status = $${countParams.length}`;
    }

    query += ` ORDER BY st.created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(limit, offset);

    const [{ rows }, { rows: countRows }] = await Promise.all([
      db.query(query, params),
      db.query(countQuery, countParams),
    ]);

    res.json({ tickets: rows, total: parseInt(countRows[0].count), page, limit });
  } catch (error) {
    next(error);
  }
});

router.get('/tickets/:id', authenticateAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { rows: [ticket] } = await db.query(
      `SELECT st.*, u.name as user_name, u.email as user_email
       FROM support_tickets st JOIN users u ON st.user_id = u.id WHERE st.id = $1`,
      [req.params.id]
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

router.post('/tickets/:id/reply', authenticateAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { message } = req.body;
    if (!message) throw new ValidationError('Mensagem é obrigatória');

    const { rows: [ticket] } = await db.query('SELECT * FROM support_tickets WHERE id = $1', [req.params.id]);
    if (!ticket) throw new NotFoundError('Ticket não encontrado');

    await db.query(
      `INSERT INTO support_messages (ticket_id, sender_type, sender_id, message) VALUES ($1, 'admin', $2, $3)`,
      [ticket.id, req.admin!.id, message]
    );

    await db.query("UPDATE support_tickets SET status = 'in_progress', assigned_to = $1 WHERE id = $2", [req.admin!.id, ticket.id]);

    await db.query(
      `INSERT INTO notifications (user_id, title, message, type)
       VALUES ($1, 'Resposta do suporte', 'Você recebeu uma resposta no seu ticket de suporte.', 'info')`,
      [ticket.user_id]
    );

    res.json({ message: 'Resposta enviada' });
  } catch (error) {
    next(error);
  }
});

router.put('/tickets/:id/status', authenticateAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { status } = req.body;
    const validStatuses = ['open', 'in_progress', 'waiting_user', 'resolved', 'closed'];
    if (!validStatuses.includes(status)) throw new ValidationError('Status inválido');

    const closedAt = ['resolved', 'closed'].includes(status) ? 'NOW()' : 'NULL';
    await db.query(
      `UPDATE support_tickets SET status = $1, closed_at = ${closedAt} WHERE id = $2`,
      [status, req.params.id]
    );

    res.json({ message: 'Status atualizado' });
  } catch (error) {
    next(error);
  }
});

export default router;
