import { Router, Request, Response, NextFunction } from 'express';
import { authenticateUser } from '../middleware/auth';
import { getAvailableGames, startGameSession, submitGuess, getGameHistory } from '../services/gameService';

const router = Router();

router.get('/', authenticateUser, async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const games = await getAvailableGames();
    res.json({ games });
  } catch (error) {
    next(error);
  }
});

router.post('/start', authenticateUser, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { gameId } = req.body;
    const session = await startGameSession(req.user!.id, gameId);
    res.status(201).json(session);
  } catch (error) {
    next(error);
  }
});

router.post('/guess', authenticateUser, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { sessionId, guess } = req.body;
    const result = await submitGuess(req.user!.id, sessionId, guess);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

router.get('/history', authenticateUser, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const history = await getGameHistory(req.user!.id, page, limit);
    res.json(history);
  } catch (error) {
    next(error);
  }
});

export default router;
