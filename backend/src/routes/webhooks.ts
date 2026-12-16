import { Router, Request, Response, NextFunction } from 'express';
import db from '../config/database';
import { validateWebhookSignature } from '../services/paymentService';
import { creditWallet } from '../services/walletService';
import { logAudit } from '../services/auditService';
import { webhookLimiter } from '../middleware/rateLimiter';

const router = Router();

router.post('/payment', webhookLimiter, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const signature = req.headers['x-webhook-signature'] as string || '';
    const rawBody = JSON.stringify(req.body);

    if (!validateWebhookSignature(rawBody, signature)) {
      return res.status(401).json({ error: 'Invalid webhook signature' });
    }

    const { external_id, status, amount, paid_at } = req.body;

    if (!external_id || !status) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const { rows: [deposit] } = await db.query(
      'SELECT * FROM deposits WHERE external_id = $1',
      [external_id]
    );

    if (!deposit) {
      return res.status(404).json({ error: 'Deposit not found' });
    }

    if (deposit.status === 'approved' || deposit.status === 'confirmed') {
      return res.status(200).json({ message: 'Already processed' });
    }

    if (status === 'paid' || status === 'confirmed' || status === 'approved') {
      await db.query(
        "UPDATE deposits SET status = 'confirmed', confirmed_at = $1, webhook_payload = $2 WHERE id = $3",
        [paid_at || new Date(), JSON.stringify(req.body), deposit.id]
      );

      await creditWallet({
        userId: deposit.user_id,
        type: 'deposit',
        amount: parseFloat(deposit.amount),
        referenceType: 'deposit',
        referenceId: deposit.id,
        description: 'Depósito via PIX confirmado',
      });

      await db.query(
        "UPDATE deposits SET status = 'approved', approved_at = NOW() WHERE id = $1",
        [deposit.id]
      );

      await db.query(
        `INSERT INTO transactions (user_id, type, amount, status, reference_type, reference_id, description)
         VALUES ($1, 'deposit', $2, 'completed', 'deposit', $3, 'Depósito via PIX')`,
        [deposit.user_id, parseFloat(deposit.amount), deposit.id]
      );

      await db.query(
        `INSERT INTO notifications (user_id, title, message, type)
         VALUES ($1, 'Depósito confirmado', $2, 'deposit')`,
        [deposit.user_id, `Seu depósito de R$ ${parseFloat(deposit.amount).toFixed(2)} foi confirmado e creditado.`]
      );

      await logAudit({
        actorType: 'system',
        action: 'deposit.confirmed_by_webhook',
        entityType: 'deposit',
        entityId: deposit.id,
        details: { amount: deposit.amount, external_id },
      });
    } else if (status === 'expired' || status === 'failed' || status === 'cancelled') {
      await db.query(
        "UPDATE deposits SET status = $1, webhook_payload = $2 WHERE id = $3",
        [status === 'failed' ? 'rejected' : status, JSON.stringify(req.body), deposit.id]
      );
    }

    res.status(200).json({ received: true });
  } catch (error) {
    next(error);
  }
});

export default router;
