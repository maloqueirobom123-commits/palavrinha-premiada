"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const bcrypt_1 = __importDefault(require("bcrypt"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const env_1 = require("../config/env");
const database_1 = __importDefault(require("../config/database"));
const errors_1 = require("../utils/errors");
const helpers_1 = require("../utils/helpers");
const auditService_1 = require("../services/auditService");
const walletService_1 = require("../services/walletService");
const rateLimiter_1 = require("../middleware/rateLimiter");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
router.post('/register', async (req, res, next) => {
    try {
        const { name, email, password, phone, cpf, ref: refCode } = req.body;
        if (!name || !email || !password) {
            throw new errors_1.ValidationError('Nome, usuário e senha são obrigatórios');
        }
        if (email.trim().length < 3) {
            throw new errors_1.ValidationError('Usuário deve ter no mínimo 3 caracteres');
        }
        if (password.length < 8) {
            throw new errors_1.ValidationError('A senha deve ter no mínimo 8 caracteres');
        }
        let cpfClean = null;
        if (cpf) {
            cpfClean = cpf.replace(/\D/g, '');
            if (cpfClean.length !== 11) {
                throw new errors_1.ValidationError('CPF deve ter exatamente 11 dígitos');
            }
            if (!(0, helpers_1.isValidCPF)(cpf)) {
                throw new errors_1.ValidationError('CPF inválido');
            }
        }
        if (!phone) {
            throw new errors_1.ValidationError('Telefone é obrigatório');
        }
        const phoneClean = phone.replace(/\D/g, '');
        if (phoneClean.length !== 11) {
            throw new errors_1.ValidationError('Telefone deve ter exatamente 11 dígitos (DDD + número)');
        }
        if (!/^[1-9][1-9]\d{9}$/.test(phoneClean)) {
            throw new errors_1.ValidationError('Telefone inválido');
        }
        const { rows: existing } = await database_1.default.query('SELECT id FROM users WHERE email = $1', [email.toLowerCase().trim()]);
        if (existing.length > 0) {
            throw new errors_1.ConflictError('Este usuário já está cadastrado');
        }
        if (cpfClean) {
            const { rows: cpfExisting } = await database_1.default.query('SELECT id FROM users WHERE cpf = $1', [cpfClean]);
            if (cpfExisting.length > 0) {
                throw new errors_1.ConflictError('Este CPF já está cadastrado');
            }
        }
        const { rows: phoneExisting } = await database_1.default.query('SELECT id FROM users WHERE phone = $1', [phoneClean]);
        if (phoneExisting.length > 0) {
            throw new errors_1.ConflictError('Este telefone já está cadastrado');
        }
        const passwordHash = await bcrypt_1.default.hash(password, env_1.env.bcryptRounds);
        const verificationToken = (0, helpers_1.generateToken)();
        let referredBy = null;
        if (refCode) {
            const { rows: [aff] } = await database_1.default.query('SELECT user_id FROM affiliates WHERE code = $1 AND is_active = true', [refCode]);
            if (aff)
                referredBy = aff.user_id;
        }
        const { rows: [user] } = await database_1.default.query(`INSERT INTO users (name, email, password_hash, phone, cpf, email_verification_token, referred_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id, name, email, phone, cpf, status, created_at`, [name.trim(), email.toLowerCase().trim(), passwordHash, phoneClean, cpfClean || null, verificationToken, referredBy]);
        await (0, walletService_1.getOrCreateWallet)(user.id);
        const token = jsonwebtoken_1.default.sign({ id: user.id, email: user.email, name: user.name, type: 'user' }, env_1.env.jwt.secret, { expiresIn: env_1.env.jwt.expiresIn });
        await (0, auditService_1.logAudit)({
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
    }
    catch (error) {
        next(error);
    }
});
router.post('/login', rateLimiter_1.loginLimiter, async (req, res, next) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            throw new errors_1.ValidationError('Usuário e senha são obrigatórios');
        }
        const { rows: [user] } = await database_1.default.query('SELECT * FROM users WHERE email = $1', [email.toLowerCase().trim()]);
        if (!user) {
            throw new errors_1.AuthenticationError('Usuário ou senha inválidos');
        }
        if (user.locked_until && new Date(user.locked_until) > new Date()) {
            throw new errors_1.AuthenticationError('Conta temporariamente bloqueada. Tente novamente mais tarde.');
        }
        if (user.status === 'blocked') {
            throw new errors_1.AuthenticationError('Conta bloqueada. Entre em contato com o suporte.');
        }
        if (user.status === 'suspended') {
            throw new errors_1.AuthenticationError('Conta suspensa. Entre em contato com o suporte.');
        }
        const validPassword = await bcrypt_1.default.compare(password, user.password_hash);
        if (!validPassword) {
            const attempts = user.login_attempts + 1;
            const lockUntil = attempts >= 5 ? new Date(Date.now() + 15 * 60 * 1000) : null;
            await database_1.default.query('UPDATE users SET login_attempts = $1, locked_until = $2 WHERE id = $3', [attempts, lockUntil, user.id]);
            throw new errors_1.AuthenticationError('Usuário ou senha inválidos');
        }
        await database_1.default.query('UPDATE users SET login_attempts = 0, locked_until = NULL, last_login = NOW() WHERE id = $1', [user.id]);
        const token = jsonwebtoken_1.default.sign({ id: user.id, email: user.email, name: user.name, type: 'user' }, env_1.env.jwt.secret, { expiresIn: env_1.env.jwt.expiresIn });
        await (0, auditService_1.logAudit)({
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
    }
    catch (error) {
        next(error);
    }
});
router.post('/forgot-password', async (req, res, next) => {
    try {
        const { email } = req.body;
        if (!email)
            throw new errors_1.ValidationError('E-mail é obrigatório');
        const { rows: [user] } = await database_1.default.query('SELECT id FROM users WHERE email = $1', [email.toLowerCase().trim()]);
        // Always return success to avoid email enumeration
        if (user) {
            const resetToken = (0, helpers_1.generateToken)();
            const expires = new Date(Date.now() + 60 * 60 * 1000);
            await database_1.default.query('UPDATE users SET password_reset_token = $1, password_reset_expires = $2 WHERE id = $3', [resetToken, expires, user.id]);
            // In production, send email with reset link
            // await sendEmail(email, 'Recuperação de senha', `Token: ${resetToken}`);
        }
        res.json({ message: 'Se o e-mail estiver cadastrado, você receberá instruções para recuperar sua senha.' });
    }
    catch (error) {
        next(error);
    }
});
router.post('/reset-password', async (req, res, next) => {
    try {
        const { token, password } = req.body;
        if (!token || !password)
            throw new errors_1.ValidationError('Token e nova senha são obrigatórios');
        if (password.length < 8)
            throw new errors_1.ValidationError('A senha deve ter no mínimo 8 caracteres');
        const { rows: [user] } = await database_1.default.query('SELECT id FROM users WHERE password_reset_token = $1 AND password_reset_expires > NOW()', [token]);
        if (!user)
            throw new errors_1.NotFoundError('Token inválido ou expirado');
        const passwordHash = await bcrypt_1.default.hash(password, env_1.env.bcryptRounds);
        await database_1.default.query('UPDATE users SET password_hash = $1, password_reset_token = NULL, password_reset_expires = NULL WHERE id = $2', [passwordHash, user.id]);
        res.json({ message: 'Senha alterada com sucesso' });
    }
    catch (error) {
        next(error);
    }
});
router.get('/me', auth_1.authenticateUser, async (req, res, next) => {
    try {
        const { rows: [user] } = await database_1.default.query('SELECT id, name, email, phone, cpf, status, avatar_url, email_verified, created_at FROM users WHERE id = $1', [req.user.id]);
        if (!user)
            throw new errors_1.NotFoundError('Usuário não encontrado');
        const { rows: [wallet] } = await database_1.default.query('SELECT balance, bonus_balance, total_deposited, total_withdrawn, total_won, total_spent FROM wallets WHERE user_id = $1', [req.user.id]);
        res.json({ user, wallet });
    }
    catch (error) {
        next(error);
    }
});
router.put('/profile', auth_1.authenticateUser, async (req, res, next) => {
    try {
        const { name, phone } = req.body;
        const updates = [];
        const values = [];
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
        if (updates.length === 0)
            throw new errors_1.ValidationError('Nenhum campo para atualizar');
        paramCount++;
        values.push(req.user.id);
        const { rows: [user] } = await database_1.default.query(`UPDATE users SET ${updates.join(', ')} WHERE id = $${paramCount} RETURNING id, name, email, phone, cpf, status, created_at`, values);
        res.json({ user });
    }
    catch (error) {
        next(error);
    }
});
router.put('/change-password', auth_1.authenticateUser, async (req, res, next) => {
    try {
        const { currentPassword, newPassword } = req.body;
        if (!currentPassword || !newPassword)
            throw new errors_1.ValidationError('Senha atual e nova senha são obrigatórias');
        if (newPassword.length < 8)
            throw new errors_1.ValidationError('A nova senha deve ter no mínimo 8 caracteres');
        const { rows: [user] } = await database_1.default.query('SELECT password_hash FROM users WHERE id = $1', [req.user.id]);
        const valid = await bcrypt_1.default.compare(currentPassword, user.password_hash);
        if (!valid)
            throw new errors_1.AuthenticationError('Senha atual incorreta');
        const hash = await bcrypt_1.default.hash(newPassword, env_1.env.bcryptRounds);
        await database_1.default.query('UPDATE users SET password_hash = $1 WHERE id = $2', [hash, req.user.id]);
        res.json({ message: 'Senha alterada com sucesso' });
    }
    catch (error) {
        next(error);
    }
});
exports.default = router;
//# sourceMappingURL=auth.js.map