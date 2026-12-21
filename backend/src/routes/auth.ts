import { Router, Request, Response, NextFunction } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import validator from 'validator';
import { env } from '../config/env';
import db from '../config/database';
import { ValidationError, AuthenticationError, ConflictError, NotFoundError } from '../utils/errors';
import { generateToken, isValidCPF } from '../utils/helpers';
import { logAudit } from '../services/auditService';
import { getOrCreateWallet } from '../services/walletService';
import { loginLimiter } from '../middleware/rateLimiter';
import { authenticateUser } from '../middleware/auth';

const router = Router();

router.post('/register', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, email, password, phone, cpf, ref: refCode } = req.body;

    if (!name || !email || !password) {
      throw new ValidationError('Nome, usuário e senha são obrigatórios');
    }
    if (email.trim().length < 3) {
      throw new ValidationError('Usuário deve ter no mínimo 3 caracteres');
    }
    if (password.length < 8) {
      throw new ValidationError('A senha deve ter no mínimo 8 caracteres');
    }

    let cpfClean: string | null = null;
    if (cpf) {
      cpfClean = (cpf as string).replace(/\D/g, '');
      if (cpfClean!.length !== 11) {
        throw new ValidationError('CPF deve ter exatamente 11 dígitos');
      }
      if (!isValidCPF(cpf)) {
        throw new ValidationError('CPF inválido');
      }
    }

    if (!phone) {
      throw new ValidationError('Telefone é obrigatório');
    }
    const phoneClean = phone.replace(/\D/g, '');
    if (phoneClean.length !== 11) {
      throw new ValidationError('Telefone deve ter exatamente 11 dígitos (DDD + número)');
    }
    if (!/^[1-9][1-9]\d{9}$/.test(phoneClean)) {
      throw new ValidationError('Telefone inválido');
    }

    const { rows: existing } = await db.query(
      'SELECT id FROM users WHERE email = $1',
      [email.toLowerCase().trim()]
    );
    if (existing.length > 0) {
      throw new ConflictError('Este usuário já está cadastrado');
    }

    if (cpfClean) {
      const { rows: cpfExisting } = await db.query(
        'SELECT id FROM users WHERE cpf = $1',
        [cpfClean]
      );
      if (cpfExisting.length > 0) {
        throw new ConflictError('Este CPF já está cadastrado');
      }
    }

    const { rows: phoneExisting } = await db.query(
      'SELECT id FROM users WHERE phone = $1',
      [phoneClean]
    );
    if (phoneExisting.length > 0) {
      throw new ConflictError('Este telefone já está cadastrado');
    }

    const passwordHash = await bcrypt.hash(password, env.bcryptRounds);
    const verificationToken = generateToken();

    let referredBy: string | null = null;
    if (refCode) {
      const { rows: [aff] } = await db.query('SELECT user_id FROM affiliates WHERE code = $1 AND is_active = true', [refCode]);
      if (aff) referredBy = aff.user_id;
    }

    const { rows: [user] } = await db.query(
      `INSERT INTO users (name, email, password_hash, phone, cpf, email_verification_token, referred_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id, name, email, phone, cpf, status, created_at`,
      [name.trim(), email.toLowerCase().trim(), passwordHash, phoneClean, cpfClean || null, verificationToken, referredBy]
    );

    await getOrCreateWallet(user.id);

    const token = jwt.sign(
      { id: user.id, email: user.email, name: user.name, type: 'user' },
      env.jwt.secret,
      { expiresIn: env.jwt.expiresIn } as any
    );

    await logAudit({
      actorType: 'user',
      actorId: user.id,
      action: 'user.register',
      entityType: 'user',
      entityId: user.id,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });

    res.status(201).json({
      message: 'Cadastro realizado com sucesso',
      user,
      token,
    });
  } catch (error) {
    next(error);
  }
});

router.post('/login', loginLimiter, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      throw new ValidationError('Usuário e senha são obrigatórios');
    }

    const { rows: [user] } = await db.query(
      'SELECT * FROM users WHERE email = $1',
      [email.toLowerCase().trim()]
    );

    if (!user) {
      throw new AuthenticationError('Usuário ou senha inválidos');
    }

    if (user.locked_until && new Date(user.locked_until) > new Date()) {
      throw new AuthenticationError('Conta temporariamente bloqueada. Tente novamente mais tarde.');
    }

    if (user.status === 'blocked') {
      throw new AuthenticationError('Conta bloqueada. Entre em contato com o suporte.');
    }

    if (user.status === 'suspended') {
      throw new AuthenticationError('Conta suspensa. Entre em contato com o suporte.');
    }

    const validPassword = await bcrypt.compare(password, user.password_hash);
    if (!validPassword) {
      const attempts = user.login_attempts + 1;
      const lockUntil = attempts >= 5 ? new Date(Date.now() + 15 * 60 * 1000) : null;

      await db.query(
        'UPDATE users SET login_attempts = $1, locked_until = $2 WHERE id = $3',
        [attempts, lockUntil, user.id]
      );

      throw new AuthenticationError('Usuário ou senha inválidos');
    }

    await db.query(
      'UPDATE users SET login_attempts = 0, locked_until = NULL, last_login = NOW() WHERE id = $1',
      [user.id]
    );

    const token = jwt.sign(
      { id: user.id, email: user.email, name: user.name, type: 'user' },
      env.jwt.secret,
      { expiresIn: env.jwt.expiresIn } as any
    );

    await logAudit({
      actorType: 'user',
      actorId: user.id,
      action: 'user.login',
      entityType: 'user',
      entityId: user.id,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });

    res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        cpf: user.cpf,
        status: user.status,
        created_at: user.created_at,
      },
      token,
    });
  } catch (error) {
    next(error);
  }
});

router.post('/forgot-password', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email } = req.body;
    if (!email) throw new ValidationError('E-mail é obrigatório');

    const { rows: [user] } = await db.query('SELECT id FROM users WHERE email = $1', [email.toLowerCase().trim()]);

    // Always return success to avoid email enumeration
    if (user) {
      const resetToken = generateToken();
      const expires = new Date(Date.now() + 60 * 60 * 1000);

      await db.query(
        'UPDATE users SET password_reset_token = $1, password_reset_expires = $2 WHERE id = $3',
        [resetToken, expires, user.id]
      );

      // In production, send email with reset link
      // await sendEmail(email, 'Recuperação de senha', `Token: ${resetToken}`);
    }

    res.json({ message: 'Se o e-mail estiver cadastrado, você receberá instruções para recuperar sua senha.' });
  } catch (error) {
    next(error);
  }
});

router.post('/reset-password', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { token, password } = req.body;
    if (!token || !password) throw new ValidationError('Token e nova senha são obrigatórios');
    if (password.length < 8) throw new ValidationError('A senha deve ter no mínimo 8 caracteres');

    const { rows: [user] } = await db.query(
      'SELECT id FROM users WHERE password_reset_token = $1 AND password_reset_expires > NOW()',
      [token]
    );

    if (!user) throw new NotFoundError('Token inválido ou expirado');

    const passwordHash = await bcrypt.hash(password, env.bcryptRounds);
    await db.query(
      'UPDATE users SET password_hash = $1, password_reset_token = NULL, password_reset_expires = NULL WHERE id = $2',
      [passwordHash, user.id]
    );

    res.json({ message: 'Senha alterada com sucesso' });
  } catch (error) {
    next(error);
  }
});

router.get('/me', authenticateUser, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { rows: [user] } = await db.query(
      'SELECT id, name, email, phone, cpf, status, avatar_url, email_verified, created_at FROM users WHERE id = $1',
      [req.user!.id]
    );
    if (!user) throw new NotFoundError('Usuário não encontrado');

    const { rows: [wallet] } = await db.query(
      'SELECT balance, bonus_balance, total_deposited, total_withdrawn, total_won, total_spent FROM wallets WHERE user_id = $1',
      [req.user!.id]
    );

    res.json({ user, wallet });
  } catch (error) {
    next(error);
  }
});

router.put('/profile', authenticateUser, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, phone } = req.body;
    const updates: string[] = [];
    const values: any[] = [];
    let paramCount = 0;

    if (name) {
      paramCount++;
      updates.push(`name = $${paramCount}`);
      values.push(name.trim());
    }
    if (phone !== undefined) {
      paramCount++;
      updates.push(`phone = $${paramCount}`);
      values.push(phone || null);
    }

    if (updates.length === 0) throw new ValidationError('Nenhum campo para atualizar');

    paramCount++;
    values.push(req.user!.id);

    const { rows: [user] } = await db.query(
      `UPDATE users SET ${updates.join(', ')} WHERE id = $${paramCount} RETURNING id, name, email, phone, cpf, status, created_at`,
      values
    );

    res.json({ user });
  } catch (error) {
    next(error);
  }
});

router.put('/change-password', authenticateUser, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) throw new ValidationError('Senha atual e nova senha são obrigatórias');
    if (newPassword.length < 8) throw new ValidationError('A nova senha deve ter no mínimo 8 caracteres');

    const { rows: [user] } = await db.query('SELECT password_hash FROM users WHERE id = $1', [req.user!.id]);
    const valid = await bcrypt.compare(currentPassword, user.password_hash);
    if (!valid) throw new AuthenticationError('Senha atual incorreta');

    const hash = await bcrypt.hash(newPassword, env.bcryptRounds);
    await db.query('UPDATE users SET password_hash = $1 WHERE id = $2', [hash, req.user!.id]);

    res.json({ message: 'Senha alterada com sucesso' });
  } catch (error) {
    next(error);
  }
});

export default router;
