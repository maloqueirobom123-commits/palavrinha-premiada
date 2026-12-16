import rateLimit from 'express-rate-limit';
import { env } from '../config/env';

export const generalLimiter = rateLimit({
  windowMs: env.rateLimit.windowMs,
  max: env.rateLimit.max,
  message: { error: 'Muitas requisições. Tente novamente mais tarde.', code: 'RATE_LIMIT' },
  standardHeaders: true,
  legacyHeaders: false,
});

export const loginLimiter = rateLimit({
  windowMs: env.rateLimit.loginWindowMs,
  max: env.rateLimit.loginMax,
  message: { error: 'Muitas tentativas de login. Tente novamente em 15 minutos.', code: 'RATE_LIMIT' },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.ip || req.socket.remoteAddress || 'unknown',
});

export const webhookLimiter = rateLimit({
  windowMs: 60000,
  max: 50,
  message: { error: 'Too many webhook requests', code: 'RATE_LIMIT' },
  standardHeaders: true,
  legacyHeaders: false,
});
