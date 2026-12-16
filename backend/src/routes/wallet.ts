import { Router, Request, Response, NextFunction } from 'express';
import { authenticateUser } from '../middleware/auth';
import { getBalance, getWalletHistory } from '../services/walletService';

const router = Router();

router.get('/balance', authenticateUser, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const balance = await getBalance(req.user!.id);
    res.json(balance);
  } catch (error) {
    next(error);
  }
});

router.get('/history', authenticateUser, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const type = req.query.type as string | undefined;

    const history = await getWalletHistory(req.user!.id, page, limit, type);
    res.json(history);
  } catch (error) {
    next(error);
  }
});

export default router;
