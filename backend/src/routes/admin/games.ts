import { Router, Request, Response, NextFunction } from 'express';
import { authenticateAdmin, requireRole } from '../../middleware/auth';
import db from '../../config/database';
import { NotFoundError, ValidationError } from '../../utils/errors';
import { logAudit } from '../../services/auditService';

const router = Router();

router.get('/', authenticateAdmin, async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const { rows } = await db.query('SELECT * FROM games ORDER BY created_at DESC');
    res.json({ games: rows });
  } catch (error) {
    next(error);
  }
});

router.post('/', authenticateAdmin, requireRole('super_admin', 'manager'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, description, mode, difficulty, entryFee, maxPlayers, prizeRules, maxAttempts, timeLimit, wordLength } = req.body;
    if (!name || !mode) throw new ValidationError('Nome e modo são obrigatórios');

    const { rows: [game] } = await db.query(
      `INSERT INTO games (name, description, mode, difficulty, entry_fee, max_players, prize_rules, max_attempts, time_limit_seconds, word_length, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING *`,
      [name, description, mode, difficulty || 'medium', entryFee || 0, maxPlayers || 1, JSON.stringify(prizeRules || {}),
       maxAttempts || 6, timeLimit || 120, wordLength || 5, req.admin!.id]
    );

    await logAudit({
      actorType: 'admin',
      actorId: req.admin!.id,
      action: 'game.created',
      entityType: 'game',
      entityId: game.id,
      details: { name, mode },
      ipAddress: req.ip,
    });

    res.status(201).json({ game });
  } catch (error) {
    next(error);
  }
});

router.put('/:id', authenticateAdmin, requireRole('super_admin', 'manager'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, description, mode, difficulty, entryFee, maxPlayers, prizeRules, maxAttempts, timeLimit, wordLength, isActive } = req.body;

    const { rows: [existing] } = await db.query('SELECT * FROM games WHERE id = $1', [req.params.id]);
    if (!existing) throw new NotFoundError('Jogo não encontrado');

    const { rows: [game] } = await db.query(
      `UPDATE games SET name = $1, description = $2, mode = $3, difficulty = $4, entry_fee = $5,
       max_players = $6, prize_rules = $7, max_attempts = $8, time_limit_seconds = $9,
       word_length = $10, is_active = $11 WHERE id = $12 RETURNING *`,
      [
        name ?? existing.name, description ?? existing.description, mode ?? existing.mode,
        difficulty ?? existing.difficulty, entryFee ?? existing.entry_fee, maxPlayers ?? existing.max_players,
        JSON.stringify(prizeRules ?? existing.prize_rules), maxAttempts ?? existing.max_attempts,
        timeLimit ?? existing.time_limit_seconds, wordLength ?? existing.word_length,
        isActive ?? existing.is_active, req.params.id,
      ]
    );

    await logAudit({
      actorType: 'admin',
      actorId: req.admin!.id,
      action: 'game.updated',
      entityType: 'game',
      entityId: game.id,
      details: { changes: req.body },
      ipAddress: req.ip,
    });

    res.json({ game });
  } catch (error) {
    next(error);
  }
});

// Game settings
router.get('/settings', authenticateAdmin, async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const { rows } = await db.query('SELECT * FROM game_settings ORDER BY setting_key');
    res.json({ settings: rows });
  } catch (error) {
    next(error);
  }
});

router.put('/settings/:key', authenticateAdmin, requireRole('super_admin', 'manager'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { value } = req.body;
    if (value === undefined) throw new ValidationError('Valor é obrigatório');

    const { rows: [setting] } = await db.query(
      'UPDATE game_settings SET setting_value = $1, updated_by = $2 WHERE setting_key = $3 RETURNING *',
      [String(value), req.admin!.id, req.params.key]
    );
    if (!setting) throw new NotFoundError('Configuração não encontrada');

    await logAudit({
      actorType: 'admin',
      actorId: req.admin!.id,
      action: 'game_setting.updated',
      entityType: 'game_setting',
      entityId: setting.id,
      details: { key: req.params.key, value },
      ipAddress: req.ip,
    });

    res.json({ setting });
  } catch (error) {
    next(error);
  }
});

// Words management
router.get('/words', authenticateAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = Math.min(parseInt(req.query.limit as string) || 50, 200);
    const offset = (page - 1) * limit;
    const category = req.query.category as string;
    const difficulty = req.query.difficulty as string;
    const search = req.query.search as string;

    let query = `
      SELECT w.*, c.name as category_name
      FROM words w LEFT JOIN word_categories c ON w.category_id = c.id WHERE 1=1`;
    let countQuery = 'SELECT COUNT(*) FROM words WHERE 1=1';
    const params: any[] = [];
    const countParams: any[] = [];

    if (category) {
      params.push(category);
      countParams.push(category);
      query += ` AND w.category_id = $${params.length}`;
      countQuery += ` AND category_id = $${countParams.length}`;
    }
    if (difficulty) {
      params.push(difficulty);
      countParams.push(difficulty);
      query += ` AND w.difficulty = $${params.length}`;
      countQuery += ` AND difficulty = $${countParams.length}`;
    }
    if (search) {
      params.push(`%${search}%`);
      countParams.push(`%${search}%`);
      query += ` AND w.word ILIKE $${params.length}`;
      countQuery += ` AND word ILIKE $${countParams.length}`;
    }

    query += ` ORDER BY w.word ASC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(limit, offset);

    const [{ rows }, { rows: countRows }] = await Promise.all([
      db.query(query, params),
      db.query(countQuery, countParams),
    ]);

    res.json({
      words: rows,
      total: parseInt(countRows[0].count),
      page,
      limit,
      totalPages: Math.ceil(parseInt(countRows[0].count) / limit),
    });
  } catch (error) {
    next(error);
  }
});

router.post('/words', authenticateAdmin, requireRole('super_admin', 'manager'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { word, categoryId, difficulty, hint } = req.body;
    if (!word || !difficulty) throw new ValidationError('Palavra e dificuldade são obrigatórios');

    const { rows: [newWord] } = await db.query(
      `INSERT INTO words (word, category_id, difficulty, hint) VALUES ($1, $2, $3, $4) RETURNING *`,
      [word.toUpperCase().trim(), categoryId || null, difficulty, hint || null]
    );

    res.status(201).json({ word: newWord });
  } catch (error) {
    next(error);
  }
});

router.put('/words/:id', authenticateAdmin, requireRole('super_admin', 'manager'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { word, categoryId, difficulty, hint, isActive } = req.body;

    const { rows: [updated] } = await db.query(
      `UPDATE words SET word = COALESCE($1, word), category_id = COALESCE($2, category_id),
       difficulty = COALESCE($3, difficulty), hint = COALESCE($4, hint), is_active = COALESCE($5, is_active)
       WHERE id = $6 RETURNING *`,
      [word ? word.toUpperCase().trim() : null, categoryId, difficulty, hint, isActive, req.params.id]
    );
    if (!updated) throw new NotFoundError('Palavra não encontrada');

    res.json({ word: updated });
  } catch (error) {
    next(error);
  }
});

router.delete('/words/:id', authenticateAdmin, requireRole('super_admin', 'manager'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    await db.query('UPDATE words SET is_active = false WHERE id = $1', [req.params.id]);
    res.json({ message: 'Palavra desativada' });
  } catch (error) {
    next(error);
  }
});

// Categories
router.get('/categories', authenticateAdmin, async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const { rows } = await db.query(
      `SELECT c.*, COUNT(w.id) as word_count
       FROM word_categories c LEFT JOIN words w ON c.id = w.category_id AND w.is_active = true
       GROUP BY c.id ORDER BY c.name`
    );
    res.json({ categories: rows });
  } catch (error) {
    next(error);
  }
});

router.post('/categories', authenticateAdmin, requireRole('super_admin', 'manager'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, description } = req.body;
    if (!name) throw new ValidationError('Nome é obrigatório');

    const { rows: [category] } = await db.query(
      'INSERT INTO word_categories (name, description) VALUES ($1, $2) RETURNING *',
      [name, description || null]
    );

    res.status(201).json({ category });
  } catch (error) {
    next(error);
  }
});

// Game sessions (admin view)
router.get('/sessions', authenticateAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
    const offset = (page - 1) * limit;

    const [{ rows }, { rows: countRows }] = await Promise.all([
      db.query(
        `SELECT gs.*, g.name as game_name, u.name as user_name, u.email as user_email, w.word as target_word
         FROM game_sessions gs
         JOIN games g ON gs.game_id = g.id
         JOIN users u ON gs.user_id = u.id
         JOIN words w ON gs.word_id = w.id
         ORDER BY gs.created_at DESC LIMIT $1 OFFSET $2`,
        [limit, offset]
      ),
      db.query('SELECT COUNT(*) FROM game_sessions'),
    ]);

    res.json({
      sessions: rows,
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
