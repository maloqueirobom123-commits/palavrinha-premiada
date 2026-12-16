import { Router, Request, Response, NextFunction } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env';
import db from '../../config/database';
import { ValidationError, AuthenticationError } from '../../utils/errors';
import { logAudit } from '../../services/auditService';
import { loginLimiter } from '../../middleware/rateLimiter';

const router = Router();

router.post('/login', loginLimiter, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) throw new ValidationError('E-mail e senha são obrigatórios');

    const { rows: [admin] } = await db.query(
      'SELECT * FROM admins WHERE email = $1',
      [email.toLowerCase().trim()]
    );

    if (!admin) throw new AuthenticationError('Credenciais inválidas');

    if (admin.locked_until && new Date(admin.locked_until) > new Date()) {
      throw new AuthenticationError('Conta temporariamente bloqueada');
    }

    if (admin.status !== 'active') {
      throw new AuthenticationError('Conta inativa');
    }

    const validPassword = await bcrypt.compare(password, admin.password_hash);
    if (!validPassword) {
      const attempts = admin.login_attempts + 1;
      const lockUntil = attempts >= 5 ? new Date(Date.now() + 30 * 60 * 1000) : null;
      await db.query(
        'UPDATE admins SET login_attempts = $1, locked_until = $2 WHERE id = $3',
        [attempts, lockUntil, admin.id]
      );
      throw new AuthenticationError('Credenciais inválidas');
    }

    await db.query(
      'UPDATE admins SET login_attempts = 0, locked_until = NULL, last_login = NOW() WHERE id = $1',
      [admin.id]
    );

    const { rows: permissions } = await db.query(
      'SELECT permission FROM admin_permissions WHERE admin_id = $1',
      [admin.id]
    );

    const token = jwt.sign(
      { id: admin.id, email: admin.email, name: admin.name, role: admin.role, type: 'admin' },
      env.jwt.adminSecret,
      { expiresIn: env.jwt.adminExpiresIn } as any
    );

    await logAudit({
      actorType: 'admin',
      actorId: admin.id,
      action: 'admin.login',
      entityType: 'admin',
      entityId: admin.id,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });

    res.json({
      admin: {
        id: admin.id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
        permissions: permissions.map((p: any) => p.permission),
      },
      token,
    });
  } catch (error) {
    next(error);
  }
});

export default router;
