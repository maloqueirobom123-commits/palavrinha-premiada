import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { AuthenticationError, ForbiddenError } from '../utils/errors';
import db from '../config/database';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
}

export interface AuthAdmin {
  id: string;
  email: string;
  name: string;
  role: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
      admin?: AuthAdmin;
    }
  }
}

export function authenticateUser(req: Request, _res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AuthenticationError('Token não fornecido'));
  }

  const token = authHeader.substring(7);
  try {
    const decoded = jwt.verify(token, env.jwt.secret) as AuthUser & { type: string };
    if (decoded.type !== 'user') {
      return next(new AuthenticationError('Token inválido'));
    }
    req.user = { id: decoded.id, email: decoded.email, name: decoded.name };
    next();
  } catch {
    next(new AuthenticationError('Token inválido ou expirado'));
  }
}

export function authenticateAdmin(req: Request, _res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AuthenticationError('Token não fornecido'));
  }

  const token = authHeader.substring(7);
  try {
    const decoded = jwt.verify(token, env.jwt.adminSecret) as AuthAdmin & { type: string };
    if (decoded.type !== 'admin') {
      return next(new AuthenticationError('Token inválido'));
    }
    req.admin = { id: decoded.id, email: decoded.email, name: decoded.name, role: decoded.role };
    next();
  } catch {
    next(new AuthenticationError('Token inválido ou expirado'));
  }
}

export function requirePermission(...permissions: string[]) {
  return async (req: Request, _res: Response, next: NextFunction) => {
    if (!req.admin) {
      return next(new AuthenticationError());
    }

    if (req.admin.role === 'super_admin') {
      return next();
    }

    try {
      const { rows } = await db.query(
        'SELECT permission FROM admin_permissions WHERE admin_id = $1',
        [req.admin.id]
      );
      const userPermissions = rows.map((r: any) => r.permission);
      const hasPermission = permissions.some((p) => userPermissions.includes(p));

      if (!hasPermission) {
        return next(new ForbiddenError('Você não tem permissão para esta ação'));
      }
      next();
    } catch (error) {
      next(error);
    }
  };
}

export function requireRole(...roles: string[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.admin) {
      return next(new AuthenticationError());
    }
    if (!roles.includes(req.admin.role) && req.admin.role !== 'super_admin') {
      return next(new ForbiddenError('Nível de acesso insuficiente'));
    }
    next();
  };
}
