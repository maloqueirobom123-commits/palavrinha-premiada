"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const bcrypt_1 = __importDefault(require("bcrypt"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const env_1 = require("../../config/env");
const database_1 = __importDefault(require("../../config/database"));
const errors_1 = require("../../utils/errors");
const auditService_1 = require("../../services/auditService");
const rateLimiter_1 = require("../../middleware/rateLimiter");
const router = (0, express_1.Router)();
router.post('/login', rateLimiter_1.loginLimiter, async (req, res, next) => {
    try {
        const { email, password } = req.body;
        if (!email || !password)
            throw new errors_1.ValidationError('E-mail e senha são obrigatórios');
        const { rows: [admin] } = await database_1.default.query('SELECT * FROM admins WHERE email = $1', [email.toLowerCase().trim()]);
        if (!admin)
            throw new errors_1.AuthenticationError('Credenciais inválidas');
        if (admin.locked_until && new Date(admin.locked_until) > new Date()) {
            throw new errors_1.AuthenticationError('Conta temporariamente bloqueada');
        }
        if (admin.status !== 'active') {
            throw new errors_1.AuthenticationError('Conta inativa');
        }
        const validPassword = await bcrypt_1.default.compare(password, admin.password_hash);
        if (!validPassword) {
            const attempts = admin.login_attempts + 1;
            const lockUntil = attempts >= 5 ? new Date(Date.now() + 30 * 60 * 1000) : null;
            await database_1.default.query('UPDATE admins SET login_attempts = $1, locked_until = $2 WHERE id = $3', [attempts, lockUntil, admin.id]);
            throw new errors_1.AuthenticationError('Credenciais inválidas');
        }
        await database_1.default.query('UPDATE admins SET login_attempts = 0, locked_until = NULL, last_login = NOW() WHERE id = $1', [admin.id]);
        const { rows: permissions } = await database_1.default.query('SELECT permission FROM admin_permissions WHERE admin_id = $1', [admin.id]);
        const token = jsonwebtoken_1.default.sign({ id: admin.id, email: admin.email, name: admin.name, role: admin.role, type: 'admin' }, env_1.env.jwt.adminSecret, { expiresIn: env_1.env.jwt.adminExpiresIn });
        await (0, auditService_1.logAudit)({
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
                permissions: permissions.map((p) => p.permission),
            },
            token,
        });
    }
    catch (error) {
        next(error);
    }
});
exports.default = router;
//# sourceMappingURL=auth.js.map