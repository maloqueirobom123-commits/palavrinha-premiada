"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.env = void 0;
const dotenv_1 = __importDefault(require("dotenv"));
const path_1 = __importDefault(require("path"));
dotenv_1.default.config({ path: path_1.default.resolve(__dirname, '../../../.env') });
exports.env = {
    nodeEnv: process.env.NODE_ENV || 'development',
    port: parseInt(process.env.PORT || '3000', 10),
    frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
    adminUrl: process.env.ADMIN_URL || 'http://localhost:5174',
    db: {
        connectionString: process.env.DATABASE_URL,
        host: process.env.DB_HOST || 'localhost',
        port: parseInt(process.env.DB_PORT || '5432', 10),
        name: process.env.DB_NAME || 'palavrinha_premiada',
        user: process.env.DB_USER || 'user',
        password: process.env.DB_PASSWORD || 'password',
        ssl: process.env.DB_SSL === 'true',
    },
    jwt: {
        secret: process.env.JWT_SECRET || 'dev-secret-change-me',
        expiresIn: process.env.JWT_EXPIRES_IN || '7d',
        adminSecret: process.env.JWT_ADMIN_SECRET || 'dev-admin-secret-change-me',
        adminExpiresIn: process.env.JWT_ADMIN_EXPIRES_IN || '8h',
    },
    bcryptRounds: parseInt(process.env.BCRYPT_ROUNDS || '12', 10),
    rateLimit: {
        windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000', 10),
        max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100', 10),
        loginMax: parseInt(process.env.LOGIN_RATE_LIMIT_MAX || '5', 10),
        loginWindowMs: parseInt(process.env.LOGIN_RATE_LIMIT_WINDOW_MS || '900000', 10),
    },
    payment: {
        provider: process.env.PAYMENT_PROVIDER || 'sandbox',
        apiKey: process.env.PAYMENT_API_KEY || '',
        apiSecret: process.env.PAYMENT_API_SECRET || '',
        webhookSecret: process.env.PAYMENT_WEBHOOK_SECRET || '',
        apiUrl: process.env.PAYMENT_API_URL || 'https://api.pixupbr.com',
        pixup: {
            clientId: process.env.PIXUP_CLIENT_ID || '',
            clientSecret: process.env.PIXUP_CLIENT_SECRET || '',
            baseUrl: process.env.PIXUP_BASE_URL || 'https://api.pixupbr.com',
            webhookIp: process.env.PIXUP_WEBHOOK_IP || '185.193.127.186',
        },
    },
    smtp: {
        host: process.env.SMTP_HOST || '',
        port: parseInt(process.env.SMTP_PORT || '587', 10),
        user: process.env.SMTP_USER || '',
        pass: process.env.SMTP_PASS || '',
        from: process.env.SMTP_FROM || '',
    },
    corsOrigins: (process.env.CORS_ORIGINS || 'http://localhost:5173,http://localhost:5174').split(','),
    sessionSecret: process.env.SESSION_SECRET || 'dev-session-secret',
    logLevel: process.env.LOG_LEVEL || 'info',
};
//# sourceMappingURL=env.js.map