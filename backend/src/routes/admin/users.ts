import { Router, Request, Response, NextFunction } from 'express';
import { authenticateAdmin, requireRole } from '../../middleware/auth';
import db from '../../config/database';
import { NotFoundError, ValidationError } from '../../utils/errors';
import { logAudit } from '../../services/auditService';

const router = Router();

router.get('/', authenticateAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
    const offset = (page - 1) * limit;
    const search = req.query.search as string;
    const status = req.query.status as string;

    let query = `
      SELECT u.id, u.name, u.email, u.phone, u.cpf, u.status, u.email_verified, u.is_influencer, u.last_login, u.created_at,
             w.balance, w.bonus_balance, w.total_deposited, w.total_withdrawn
      FROM users u LEFT JOIN wallets w ON u.id = w.user_id WHERE 1=1`;
    let countQuery = 'SELECT COUNT(*) FROM users WHERE 1=1';
    const params: any[] = [];
    const countParams: any[] = [];

    if (search) {
      const searchParam = `%${search}%`;
      params.push(searchParam);
      countParams.push(searchParam);
      const pIdx = params.length;
      query += ` AND (u.name ILIKE $${pIdx} OR u.email ILIKE $${pIdx} OR u.cpf ILIKE $${pIdx} OR u.id::text ILIKE $${pIdx})`;
      countQuery += ` AND (name ILIKE $${pIdx} OR email ILIKE $${pIdx} OR cpf ILIKE $${pIdx} OR id::text ILIKE $${pIdx})`;
    }

    if (status) {
      params.push(status);
      countParams.push(status);
      query += ` AND u.status = $${params.length}`;
      countQuery += ` AND status = $${countParams.length}`;
    }

    query += ` ORDER BY u.created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(limit, offset);

    const [{ rows }, { rows: countRows }] = await Promise.all([
      db.query(query, params),
      db.query(countQuery, countParams),
    ]);

    res.json({
      users: rows,
      total: parseInt(countRows[0].count),
      page,
      limit,
      totalPages: Math.ceil(parseInt(countRows[0].count) / limit),
    });
  } catch (error) {
    next(error);
  }
});

router.get('/:id', authenticateAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { rows: [user] } = await db.query(
      `SELECT u.*, w.balance, w.bonus_balance, w.total_deposited, w.total_withdrawn, w.total_won, w.total_spent
       FROM users u LEFT JOIN wallets w ON u.id = w.user_id WHERE u.id = $1`,
      [req.params.id]
    );
    if (!user) throw new NotFoundError('Usuário não encontrado');

    delete user.password_hash;
    delete user.password_reset_token;
    delete user.email_verification_token;

    res.json({ user });
  } catch (error) {
    next(error);
  }
});

router.get('/:id/deposits', authenticateAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
    const offset = (page - 1) * limit;

    const [{ rows }, { rows: countRows }] = await Promise.all([
      db.query('SELECT * FROM deposits WHERE user_id = $1 ORDER BY created_at DESC LIMIT $2 OFFSET $3', [req.params.id, limit, offset]),
      db.query('SELECT COUNT(*) FROM deposits WHERE user_id = $1', [req.params.id]),
    ]);

    res.json({ deposits: rows, total: parseInt(countRows[0].count), page, limit });
  } catch (error) {
    next(error);
  }
});

router.get('/:id/withdrawals', authenticateAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
    const offset = (page - 1) * limit;

    const [{ rows }, { rows: countRows }] = await Promise.all([
      db.query('SELECT * FROM withdrawals WHERE user_id = $1 ORDER BY created_at DESC LIMIT $2 OFFSET $3', [req.params.id, limit, offset]),
      db.query('SELECT COUNT(*) FROM withdrawals WHERE user_id = $1', [req.params.id]),
    ]);

    res.json({ withdrawals: rows, total: parseInt(countRows[0].count), page, limit });
  } catch (error) {
    next(error);
  }
});

router.get('/:id/games', authenticateAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
    const offset = (page - 1) * limit;

    const [{ rows }, { rows: countRows }] = await Promise.all([
      db.query(
        `SELECT gs.*, g.name as game_name FROM game_sessions gs JOIN games g ON gs.game_id = g.id
         WHERE gs.user_id = $1 ORDER BY gs.created_at DESC LIMIT $2 OFFSET $3`,
        [req.params.id, limit, offset]
      ),
      db.query('SELECT COUNT(*) FROM game_sessions WHERE user_id = $1', [req.params.id]),
    ]);

    res.json({ games: rows, total: parseInt(countRows[0].count), page, limit });
  } catch (error) {
    next(error);
  }
});

router.get('/:id/transactions', authenticateAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
    const offset = (page - 1) * limit;

    const { rows } = await db.query(
      'SELECT * FROM wallet_transactions WHERE user_id = $1 ORDER BY created_at DESC LIMIT $2 OFFSET $3',
      [req.params.id, limit, offset]
    );

    res.json({ transactions: rows, page, limit });
  } catch (error) {
    next(error);
  }
});

router.put('/:id/status', authenticateAdmin, requireRole('super_admin', 'manager'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { status } = req.body;
    if (!['active', 'suspended', 'blocked'].includes(status)) {
      throw new ValidationError('Status inválido');
    }

    const { rows: [user] } = await db.query(
      'UPDATE users SET status = $1 WHERE id = $2 RETURNING id, name, email, status',
      [status, req.params.id]
    );
    if (!user) throw new NotFoundError('Usuário não encontrado');

    await logAudit({
      actorType: 'admin',
      actorId: req.admin!.id,
      action: `user.${status}`,
      entityType: 'user',
      entityId: req.params.id,
      details: { newStatus: status },
      ipAddress: req.ip,
    });

    res.json({ user, message: `Usuário ${status === 'active' ? 'ativado' : status === 'suspended' ? 'suspenso' : 'bloqueado'}` });
  } catch (error) {
    next(error);
  }
});

router.put('/:id/influencer', authenticateAdmin, requireRole('super_admin', 'manager'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { is_influencer } = req.body;
    const { rows: [user] } = await db.query(
      'UPDATE users SET is_influencer = $1 WHERE id = $2 RETURNING id, name, is_influencer',
      [!!is_influencer, req.params.id]
    );
    if (!user) throw new NotFoundError('Usuário não encontrado');

    await logAudit({
      actorType: 'admin', actorId: req.admin!.id,
      action: is_influencer ? 'user.set_influencer' : 'user.remove_influencer',
      entityType: 'user', entityId: req.params.id,
      details: { is_influencer: !!is_influencer }, ipAddress: req.ip,
    });

    res.json({ user, message: is_influencer ? 'Influenciador ativado' : 'Influenciador removido' });
  } catch (error) { next(error); }
});

router.post('/:id/balance', authenticateAdmin, requireRole('super_admin', 'manager'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { amount, description } = req.body;
    const numAmount = parseFloat(amount);
    if (!amount || isNaN(numAmount) || numAmount <= 0) {
      throw new ValidationError('Valor inválido');
    }

    const { rows: [user] } = await db.query('SELECT id, name FROM users WHERE id = $1', [req.params.id]);
    if (!user) throw new NotFoundError('Usuário não encontrado');

    const { creditWallet } = await import('../../services/walletService');
    await creditWallet({
      userId: user.id,
      type: 'bonus',
      amount: numAmount,
      referenceType: 'admin_credit',
      referenceId: req.admin!.id,
      description: description || `Crédito manual pelo admin`,
    });

    await logAudit({
      actorType: 'admin',
      actorId: req.admin!.id,
      action: 'user.balance_credit',
      entityType: 'user',
      entityId: user.id,
      details: { amount: numAmount, description },
      ipAddress: req.ip,
    });

    const { rows: [wallet] } = await db.query('SELECT balance, bonus_balance FROM wallets WHERE user_id = $1', [user.id]);

    res.json({ message: `R$ ${numAmount.toFixed(2)} creditado para ${user.name}`, wallet });
  } catch (error) {
    next(error);
  }
});

export default router;
