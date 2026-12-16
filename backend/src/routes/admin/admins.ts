import { Router, Request, Response, NextFunction } from 'express';
import bcrypt from 'bcrypt';
import { authenticateAdmin, requireRole } from '../../middleware/auth';
import { env } from '../../config/env';
import db from '../../config/database';
import { ValidationError, NotFoundError, ConflictError } from '../../utils/errors';
import { logAudit } from '../../services/auditService';
import validator from 'validator';

const router = Router();

router.get('/', authenticateAdmin, requireRole('super_admin'), async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const { rows } = await db.query(
      `SELECT a.id, a.name, a.email, a.role, a.status, a.last_login, a.created_at,
              creator.name as created_by_name
       FROM admins a LEFT JOIN admins creator ON a.created_by = creator.id
       ORDER BY a.created_at DESC`
    );
    res.json({ admins: rows });
  } catch (error) {
    next(error);
  }
});

router.post('/', authenticateAdmin, requireRole('super_admin'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, email, password, role, permissions } = req.body;

    if (!name || !email || !password) throw new ValidationError('Nome, e-mail e senha são obrigatórios');
    if (!validator.isEmail(email)) throw new ValidationError('E-mail inválido');
    if (password.length < 8) throw new ValidationError('A senha deve ter no mínimo 8 caracteres');

    const validRoles = ['manager', 'financial_operator', 'operator'];
    if (role && !validRoles.includes(role)) throw new ValidationError('Nível de acesso inválido');

    const { rows: existing } = await db.query('SELECT id FROM admins WHERE email = $1', [email.toLowerCase()]);
    if (existing.length > 0) throw new ConflictError('Este e-mail já está cadastrado');

    const passwordHash = await bcrypt.hash(password, env.bcryptRounds);

    const { rows: [admin] } = await db.query(
      `INSERT INTO admins (name, email, password_hash, role, created_by)
       VALUES ($1, $2, $3, $4, $5) RETURNING id, name, email, role, status, created_at`,
      [name, email.toLowerCase(), passwordHash, role || 'operator', req.admin!.id]
    );

    if (permissions && Array.isArray(permissions)) {
      for (const perm of permissions) {
        await db.query(
          'INSERT INTO admin_permissions (admin_id, permission, granted_by) VALUES ($1, $2, $3)',
          [admin.id, perm, req.admin!.id]
        );
      }
    }

    await logAudit({
      actorType: 'admin',
      actorId: req.admin!.id,
      action: 'admin.created',
      entityType: 'admin',
      entityId: admin.id,
      details: { name, role: role || 'operator' },
      ipAddress: req.ip,
    });

    res.status(201).json({ admin });
  } catch (error) {
    next(error);
  }
});

router.put('/:id', authenticateAdmin, requireRole('super_admin'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, role, status, permissions } = req.body;

    const { rows: [existing] } = await db.query('SELECT * FROM admins WHERE id = $1', [req.params.id]);
    if (!existing) throw new NotFoundError('Administrador não encontrado');

    if (existing.role === 'super_admin' && req.admin!.id !== existing.id) {
      throw new ValidationError('Não é possível editar outro super admin');
    }

    await db.query(
      'UPDATE admins SET name = COALESCE($1, name), role = COALESCE($2, role), status = COALESCE($3, status) WHERE id = $4',
      [name, role, status, req.params.id]
    );

    if (permissions && Array.isArray(permissions)) {
      await db.query('DELETE FROM admin_permissions WHERE admin_id = $1', [req.params.id]);
      for (const perm of permissions) {
        await db.query(
          'INSERT INTO admin_permissions (admin_id, permission, granted_by) VALUES ($1, $2, $3)',
          [req.params.id, perm, req.admin!.id]
        );
      }
    }

    await logAudit({
      actorType: 'admin',
      actorId: req.admin!.id,
      action: 'admin.updated',
      entityType: 'admin',
      entityId: req.params.id,
      details: { changes: req.body },
      ipAddress: req.ip,
    });

    res.json({ message: 'Administrador atualizado' });
  } catch (error) {
    next(error);
  }
});

router.get('/:id/permissions', authenticateAdmin, requireRole('super_admin'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { rows } = await db.query(
      'SELECT * FROM admin_permissions WHERE admin_id = $1',
      [req.params.id]
    );
    res.json({ permissions: rows });
  } catch (error) {
    next(error);
  }
});

export default router;
