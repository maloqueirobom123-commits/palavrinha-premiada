import { Router, Request, Response, NextFunction } from 'express';
import { authenticateUser } from '../middleware/auth';
import db from '../config/database';
import { ValidationError, AppError } from '../utils/errors';
import { debitWallet } from '../services/walletService';
import { logAudit } from '../services/auditService';

const router = Router();

router.post('/', authenticateUser, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { amount, pixKeyType, pixKey, holderName, holderCpf } = req.body;
    const userId = req.user!.id;

    if (!amount || amount <= 0) throw new ValidationError('Valor inválido');
    if (!pixKeyType || !pixKey || !holderName) {
      throw new ValidationError('Tipo de chave PIX, chave PIX e titular são obrigatórios');
    }

    const validKeyTypes = ['cpf', 'cnpj', 'email', 'phone', 'random'];
    if (!validKeyTypes.includes(pixKeyType)) {
      throw new ValidationError('Tipo de chave PIX inválido');
    }

    const { rows: [minSetting] } = await db.query("SELECT setting_value FROM game_settings WHERE setting_key = 'min_withdrawal'");
    const { rows: [maxSetting] } = await db.query("SELECT setting_value FROM game_settings WHERE setting_key = 'max_withdrawal'");
    const minWithdrawal = minSetting ? parseFloat(minSetting.setting_value) : 20;
    const maxWithdrawal = maxSetting ? parseFloat(maxSetting.setting_value) : 10000;

    if (amount < minWithdrawal) throw new ValidationError(`Valor mínimo de saque: R$ ${minWithdrawal.toFixed(2)}`);
    if (amount > maxWithdrawal) throw new ValidationError(`Valor máximo de saque: R$ ${maxWithdrawal.toFixed(2)}`);

    // Check for pending withdrawals
    const { rows: pendingWithdrawals } = await db.query(
      "SELECT id FROM withdrawals WHERE user_id = $1 AND status IN ('pending', 'processing')",
      [userId]
    );
    if (pendingWithdrawals.length > 0) {
      throw new ValidationError('Você já possui um saque pendente. Aguarde o processamento.');
    }

    // Debit wallet (this checks balance)
    await debitWallet({
      userId,
      type: 'withdrawal',
      amount,
      description: 'Solicitação de saque via PIX',
    });

    const { rows: [withdrawal] } = await db.query(
      `INSERT INTO withdrawals (user_id, amount, status, pix_key_type, pix_key, holder_name, holder_cpf)
       VALUES ($1, $2, 'pending', $3, $4, $5, $6) RETURNING *`,
      [userId, amount, pixKeyType, pixKey, holderName, holderCpf || null]
    );

    await db.query(
      `INSERT INTO transactions (user_id, type, amount, status, reference_type, reference_id, description)
       VALUES ($1, 'withdrawal', $2, 'pending', 'withdrawal', $3, 'Solicitação de saque via PIX')`,
      [userId, -amount, withdrawal.id]
    );

    await logAudit({
      actorType: 'user',
      actorId: userId,
      action: 'withdrawal.requested',
      entityType: 'withdrawal',
      entityId: withdrawal.id,
      details: { amount, pixKeyType },
      ipAddress: req.ip,
    });

    // Notify user
    await db.query(
      `INSERT INTO notifications (user_id, title, message, type)
       VALUES ($1, 'Saque solicitado', $2, 'withdrawal')`,
      [userId, `Saque de R$ ${amount.toFixed(2)} solicitado. Aguarde a aprovação.`]
    );

    res.status(201).json({ withdrawal });
  } catch (error) {
    next(error);
  }
});

router.get('/', authenticateUser, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
    const offset = (page - 1) * limit;

    const [{ rows }, { rows: countRows }] = await Promise.all([
      db.query(
        'SELECT * FROM withdrawals WHERE user_id = $1 ORDER BY created_at DESC LIMIT $2 OFFSET $3',
        [req.user!.id, limit, offset]
      ),
      db.query('SELECT COUNT(*) FROM withdrawals WHERE user_id = $1', [req.user!.id]),
    ]);

    res.json({
      withdrawals: rows,
      total: parseInt(countRows[0].count),
      page,
      limit,
      totalPages: Math.ceil(parseInt(countRows[0].count) / limit),
    });
  } catch (error) {
    next(error);
  }
});

export default router;
