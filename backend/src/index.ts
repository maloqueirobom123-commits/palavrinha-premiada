import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env';
import { generalLimiter } from './middleware/rateLimiter';
import { AppError } from './utils/errors';

// Routes
import authRoutes from './routes/auth';
import walletRoutes from './routes/wallet';
import depositRoutes from './routes/deposits';
import withdrawalRoutes from './routes/withdrawals';
import gameRoutes from './routes/games';
import supportRoutes from './routes/support';
import notificationRoutes from './routes/notifications';
import affiliateRoutes from './routes/affiliates';
import webhookRoutes from './routes/webhooks';

// Admin Routes
import adminAuthRoutes from './routes/admin/auth';
import adminDashboardRoutes from './routes/admin/dashboard';
import adminUsersRoutes from './routes/admin/users';
import adminDepositsRoutes from './routes/admin/deposits';
import adminWithdrawalsRoutes from './routes/admin/withdrawals';
import adminFinancialRoutes from './routes/admin/financial';
import adminGamesRoutes from './routes/admin/games';
import adminAdminsRoutes from './routes/admin/admins';
import adminAuditRoutes from './routes/admin/audit';
import adminReportsRoutes from './routes/admin/reports';
import adminSupportRoutes from './routes/admin/support';

const app = express();

// Security middleware
app.use(helmet());
app.use(cors({
  origin: env.corsOrigins,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(generalLimiter);

// Trust proxy for rate limiter
app.set('trust proxy', 1);

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// User API Routes
app.use('/api/auth', authRoutes);
app.use('/api/wallet', walletRoutes);
app.use('/api/deposits', depositRoutes);
app.use('/api/withdrawals', withdrawalRoutes);
app.use('/api/games', gameRoutes);
app.use('/api/support', supportRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/affiliates', affiliateRoutes);
app.use('/api/webhooks', webhookRoutes);

// Admin API Routes
app.use('/api/admin/auth', adminAuthRoutes);
app.use('/api/admin/dashboard', adminDashboardRoutes);
app.use('/api/admin/users', adminUsersRoutes);
app.use('/api/admin/deposits', adminDepositsRoutes);
app.use('/api/admin/withdrawals', adminWithdrawalsRoutes);
app.use('/api/admin/financial', adminFinancialRoutes);
app.use('/api/admin/games', adminGamesRoutes);
app.use('/api/admin/admins', adminAdminsRoutes);
app.use('/api/admin/audit', adminAuditRoutes);
app.use('/api/admin/reports', adminReportsRoutes);
app.use('/api/admin/support', adminSupportRoutes);

// 404 handler
app.use((_req, res) => {
  res.status(404).json({ error: 'Rota não encontrada', code: 'NOT_FOUND' });
});

// Global error handler
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: err.message,
      code: err.code,
    });
  }

  console.error('Unhandled error:', err.message, err.stack);
  res.status(500).json({
    error: err.message || 'Erro interno do servidor',
    code: 'INTERNAL_ERROR',
  });
});

app.listen(env.port, () => {
  console.log(`Server running on port ${env.port}`);
  console.log(`Environment: ${env.nodeEnv}`);
});

export default app;
