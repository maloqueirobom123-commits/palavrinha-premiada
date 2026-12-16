"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const bcrypt_1 = __importDefault(require("bcrypt"));
const auth_1 = require("../../middleware/auth");
const env_1 = require("../../config/env");
const database_1 = __importDefault(require("../../config/database"));
const errors_1 = require("../../utils/errors");
const auditService_1 = require("../../services/auditService");
const validator_1 = __importDefault(require("validator"));
const router = (0, express_1.Router)();
router.get('/', auth_1.authenticateAdmin, (0, auth_1.requireRole)('super_admin'), async (_req, res, next) => {
    try {
        const { rows } = await database_1.default.query(`SELECT a.id, a.name, a.email, a.role, a.status, a.last_login, a.created_at,
              creator.name as created_by_name
       FROM admins a LEFT JOIN admins creator ON a.created_by = creator.id
       ORDER BY a.created_at DESC`);
        res.json({ admins: rows });
    }
    catch (error) {
        next(error);
    }
});
router.post('/', auth_1.authenticateAdmin, (0, auth_1.requireRole)('super_admin'), async (req, res, next) => {
    try {
        const { name, email, password, role, permissions } = req.body;
        if (!name || !email || !password)
            throw new errors_1.ValidationError('Nome, e-mail e senha são obrigatórios');
        if (!validator_1.default.isEmail(email))
            throw new errors_1.ValidationError('E-mail inválido');
        if (password.length < 8)
            throw new errors_1.ValidationError('A senha deve ter no mínimo 8 caracteres');
        const validRoles = ['manager', 'financial_operator', 'operator'];
        if (role && !validRoles.includes(role))
            throw new errors_1.ValidationError('Nível de acesso inválido');
        const { rows: existing } = await database_1.default.query('SELECT id FROM admins WHERE email = $1', [email.toLowerCase()]);
        if (existing.length > 0)
            throw new errors_1.ConflictError('Este e-mail já está cadastrado');
        const passwordHash = await bcrypt_1.default.hash(password, env_1.env.bcryptRounds);
        const { rows: [admin] } = await database_1.default.query(`INSERT INTO admins (name, email, password_hash, role, created_by)
       VALUES ($1, $2, $3, $4, $5) RETURNING id, name, email, role, status, created_at`, [name, email.toLowerCase(), passwordHash, role || 'operator', req.admin.id]);
        if (permissions && Array.isArray(permissions)) {
            for (const perm of permissions) {
                await database_1.default.query('INSERT INTO admin_permissions (admin_id, permission, granted_by) VALUES ($1, $2, $3)', [admin.id, perm, req.admin.id]);
            }
        }
        await (0, auditService_1.logAudit)({
            actorType: 'admin',
            actorId: req.admin.id,
            action: 'admin.created',
            entityType: 'admin',
            entityId: admin.id,
            details: { name, role: role || 'operator' },
            ipAddress: req.ip,
        });
        res.status(201).json({ admin });
    }
    catch (error) {
        next(error);
    }
});
router.put('/:id', auth_1.authenticateAdmin, (0, auth_1.requireRole)('super_admin'), async (req, res, next) => {
    try {
        const { name, role, status, permissions } = req.body;
        const { rows: [existing] } = await database_1.default.query('SELECT * FROM admins WHERE id = $1', [req.params.id]);
        if (!existing)
            throw new errors_1.NotFoundError('Administrador não encontrado');
        if (existing.role === 'super_admin' && req.admin.id !== existing.id) {
            throw new errors_1.ValidationError('Não é possível editar outro super admin');
        }
        await database_1.default.query('UPDATE admins SET name = COALESCE($1, name), role = COALESCE($2, role), status = COALESCE($3, status) WHERE id = $4', [name, role, status, req.params.id]);
        if (permissions && Array.isArray(permissions)) {
            await database_1.default.query('DELETE FROM admin_permissions WHERE admin_id = $1', [req.params.id]);
            for (const perm of permissions) {
                await database_1.default.query('INSERT INTO admin_permissions (admin_id, permission, granted_by) VALUES ($1, $2, $3)', [req.params.id, perm, req.admin.id]);
            }
        }
        await (0, auditService_1.logAudit)({
            actorType: 'admin',
            actorId: req.admin.id,
            action: 'admin.updated',
            entityType: 'admin',
            entityId: req.params.id,
            details: { changes: req.body },
            ipAddress: req.ip,
        });
        res.json({ message: 'Administrador atualizado' });
    }
    catch (error) {
        next(error);
    }
});
router.get('/:id/permissions', auth_1.authenticateAdmin, (0, auth_1.requireRole)('super_admin'), async (req, res, next) => {
    try {
        const { rows } = await database_1.default.query('SELECT * FROM admin_permissions WHERE admin_id = $1', [req.params.id]);
        res.json({ permissions: rows });
    }
    catch (error) {
        next(error);
    }
});
exports.default = router;
//# sourceMappingURL=admins.js.map