"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authenticateUser = authenticateUser;
exports.authenticateAdmin = authenticateAdmin;
exports.requirePermission = requirePermission;
exports.requireRole = requireRole;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const env_1 = require("../config/env");
const errors_1 = require("../utils/errors");
const database_1 = __importDefault(require("../config/database"));
function authenticateUser(req, _res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return next(new errors_1.AuthenticationError('Token não fornecido'));
    }
    const token = authHeader.substring(7);
    try {
        const decoded = jsonwebtoken_1.default.verify(token, env_1.env.jwt.secret);
        if (decoded.type !== 'user') {
            return next(new errors_1.AuthenticationError('Token inválido'));
        }
        req.user = { id: decoded.id, email: decoded.email, name: decoded.name };
        next();
    }
    catch {
        next(new errors_1.AuthenticationError('Token inválido ou expirado'));
    }
}
function authenticateAdmin(req, _res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return next(new errors_1.AuthenticationError('Token não fornecido'));
    }
    const token = authHeader.substring(7);
    try {
        const decoded = jsonwebtoken_1.default.verify(token, env_1.env.jwt.adminSecret);
        if (decoded.type !== 'admin') {
            return next(new errors_1.AuthenticationError('Token inválido'));
        }
        req.admin = { id: decoded.id, email: decoded.email, name: decoded.name, role: decoded.role };
        next();
    }
    catch {
        next(new errors_1.AuthenticationError('Token inválido ou expirado'));
    }
}
function requirePermission(...permissions) {
    return async (req, _res, next) => {
        if (!req.admin) {
            return next(new errors_1.AuthenticationError());
        }
        if (req.admin.role === 'super_admin') {
            return next();
        }
        try {
            const { rows } = await database_1.default.query('SELECT permission FROM admin_permissions WHERE admin_id = $1', [req.admin.id]);
            const userPermissions = rows.map((r) => r.permission);
            const hasPermission = permissions.some((p) => userPermissions.includes(p));
            if (!hasPermission) {
                return next(new errors_1.ForbiddenError('Você não tem permissão para esta ação'));
            }
            next();
        }
        catch (error) {
            next(error);
        }
    };
}
function requireRole(...roles) {
    return (req, _res, next) => {
        if (!req.admin) {
            return next(new errors_1.AuthenticationError());
        }
        if (!roles.includes(req.admin.role) && req.admin.role !== 'super_admin') {
            return next(new errors_1.ForbiddenError('Nível de acesso insuficiente'));
        }
        next();
    };
}
//# sourceMappingURL=auth.js.map