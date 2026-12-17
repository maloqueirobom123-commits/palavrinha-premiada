import { Router, Request, Response, NextFunction } from 'express';
import { authenticateUser } from '../middleware/auth';
import db from '../config/database';
import { ValidationError, AppError } from '../utils/errors';
import { createPixCharge } from '../services/paymentService';
import { logAudit } from '../services/auditService';

const router = Router();

router.post('/', authenticateUser, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { amount } = req.body;
    const userId = req.user!.id;

    if (!amount || amount <= 0) throw new ValidationError('Valor inválido');

    const { rows: [minSetting] } = await db.query("SELECT setting_value FROM game_settings WHERE setting_key = 'min_deposit'");
    const { rows: [maxSetting] } = await db.query("SELECT setting_value FROM game_settings WHERE setting_key = 'max_deposit'");
    const minDeposit = minSetting ? parseFloat(minSetting.setting_value) : 20;
    const maxDeposit = maxSetting ? parseFloat(maxSetting.setting_value) : 5000;

    if (amount < minDeposit) throw new ValidationError(`Valor mínimo de depósito: R$ ${minDeposit.toFixed(2)}`);
    if (amount > maxDeposit) throw new ValidationError(`Valor máximo de depósito: R$ ${maxDeposit.toFixed(2)}`);

    const { rows: [pending] } = await db.query(
      "SELECT id FROM deposits WHERE user_id = $1 AND status = 'pending' AND pix_expiration > NOW()",
      [userId]
    );
    if (pending) throw new ValidationError('Você já possui um depósito pendente. Aguarde ou cancele antes de criar outro.');

    const charge = await createPixCharge(amount, 'Depósito Palavrinha Premiada', userId);

    const { rows: [deposit] } = await db.query(
      `INSERT INTO deposits (user_id, amount, status, payment_method, external_id, pix_qr_code, pix_copy_paste, pix_expiration)
       VALUES ($1, $2, 'pending', 'pix', $3, $4, $5, $6) RETURNING *`,
      [userId, amount, charge.externalId, charge.qrCode, charge.copyPaste, charge.expiresAt]
    );

    await logAudit({
      actorType: 'user',
      actorId: userId,
      action: 'deposit.created',
      entityType: 'deposit',
      entityId: deposit.id,
      details: { amount },
      ipAddress: req.ip,
    });

    res.status(201).json({
      deposit: {
        id: deposit.id,
        amount: deposit.amount,
        status: deposit.status,
        payment_method: deposit.payment_method,
        pix_qr_code: deposit.pix_qr_code,
        pix_copy_paste: deposit.pix_copy_paste,
        pix_expiration: deposit.pix_expiration,
        created_at: deposit.created_at,
      },
    });
  } catch (error) {
    next(error);
  }
});

router.get('/', authenticateUser, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
    const offset = (page - 1) * limit;
    const status = req.query.status as string | undefined;

    let query = 'SELECT * FROM deposits WHERE user_id = $1';
    let countQuery = 'SELECT COUNT(*) FROM deposits WHERE user_id = $1';
    const params: any[] = [req.user!.id];
    const countParams: any[] = [req.user!.id];

    if (status) {
      query += ` AND status = $2`;
      countQuery += ` AND status = $2`;
      params.push(status);
      countParams.push(status);
    }

    query += ` ORDER BY created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(limit, offset);

    const [{ rows }, { rows: countRows }] = await Promise.all([
      db.query(query, params),
      db.query(countQuery, countParams),
    ]);

    res.json({
      deposits: rows,
      total: parseInt(countRows[0].count),
      page,
      limit,
      totalPages: Math.ceil(parseInt(countRows[0].count) / limit),
    });
  } catch (error) {
    next(error);
  }
});

router.post('/:id/cancel', authenticateUser, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { rows: [deposit] } = await db.query(
      "SELECT * FROM deposits WHERE id = $1 AND user_id = $2 AND status = 'pending'",
      [req.params.id, req.user!.id]
    );

    if (!deposit) throw new AppError('Depósito não encontrado ou não pode ser cancelado', 404);

    await db.query("UPDATE deposits SET status = 'cancelled' WHERE id = $1", [deposit.id]);

    res.json({ message: 'Depósito cancelado' });
  } catch (error) {
    next(error);
  }
});

export default router;
