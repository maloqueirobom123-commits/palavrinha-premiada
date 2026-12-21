"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const env_1 = require("./config/env");
const rateLimiter_1 = require("./middleware/rateLimiter");
const errors_1 = require("./utils/errors");
// Routes
const auth_1 = __importDefault(require("./routes/auth"));
const wallet_1 = __importDefault(require("./routes/wallet"));
const deposits_1 = __importDefault(require("./routes/deposits"));
const withdrawals_1 = __importDefault(require("./routes/withdrawals"));
const games_1 = __importDefault(require("./routes/games"));
const support_1 = __importDefault(require("./routes/support"));
const notifications_1 = __importDefault(require("./routes/notifications"));
const affiliates_1 = __importDefault(require("./routes/affiliates"));
const webhooks_1 = __importDefault(require("./routes/webhooks"));
// Admin Routes
const auth_2 = __importDefault(require("./routes/admin/auth"));
const dashboard_1 = __importDefault(require("./routes/admin/dashboard"));
const users_1 = __importDefault(require("./routes/admin/users"));
const deposits_2 = __importDefault(require("./routes/admin/deposits"));
const withdrawals_2 = __importDefault(require("./routes/admin/withdrawals"));
const financial_1 = __importDefault(require("./routes/admin/financial"));
const games_2 = __importDefault(require("./routes/admin/games"));
const admins_1 = __importDefault(require("./routes/admin/admins"));
const audit_1 = __importDefault(require("./routes/admin/audit"));
const reports_1 = __importDefault(require("./routes/admin/reports"));
const support_2 = __importDefault(require("./routes/admin/support"));
const app = (0, express_1.default)();
// Security middleware
app.use((0, helmet_1.default)());
app.use((0, cors_1.default)({
    origin: env_1.env.corsOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(express_1.default.json({ limit: '10mb' }));
app.use(express_1.default.urlencoded({ extended: true }));
app.use(rateLimiter_1.generalLimiter);
// Trust proxy for rate limiter
app.set('trust proxy', 1);
// Health check
app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});
// User API Routes
app.use('/api/auth', auth_1.default);
app.use('/api/wallet', wallet_1.default);
app.use('/api/deposits', deposits_1.default);
app.use('/api/withdrawals', withdrawals_1.default);
app.use('/api/games', games_1.default);
app.use('/api/support', support_1.default);
app.use('/api/notifications', notifications_1.default);
app.use('/api/affiliates', affiliates_1.default);
app.use('/api/webhooks', webhooks_1.default);
// Admin API Routes
app.use('/api/admin/auth', auth_2.default);
app.use('/api/admin/dashboard', dashboard_1.default);
app.use('/api/admin/users', users_1.default);
app.use('/api/admin/deposits', deposits_2.default);
app.use('/api/admin/withdrawals', withdrawals_2.default);
app.use('/api/admin/financial', financial_1.default);
app.use('/api/admin/games', games_2.default);
app.use('/api/admin/admins', admins_1.default);
app.use('/api/admin/audit', audit_1.default);
app.use('/api/admin/reports', reports_1.default);
app.use('/api/admin/support', support_2.default);
// 404 handler
app.use((_req, res) => {
    res.status(404).json({ error: 'Rota não encontrada', code: 'NOT_FOUND' });
});
// Global error handler
app.use((err, _req, res, _next) => {
    if (err instanceof errors_1.AppError) {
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
app.listen(env_1.env.port, () => {
    console.log(`Server running on port ${env_1.env.port}`);
    console.log(`Environment: ${env_1.env.nodeEnv}`);
});
exports.default = app;
//# sourceMappingURL=index.js.map