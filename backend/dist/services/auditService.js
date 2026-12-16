"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.logAudit = logAudit;
const database_1 = __importDefault(require("../config/database"));
async function logAudit(entry) {
    try {
        await database_1.default.query(`INSERT INTO audit_logs (actor_type, actor_id, action, entity_type, entity_id, details, ip_address, user_agent)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`, [
            entry.actorType,
            entry.actorId || null,
            entry.action,
            entry.entityType || null,
            entry.entityId || null,
            JSON.stringify(entry.details || {}),
            entry.ipAddress || null,
            entry.userAgent || null,
        ]);
    }
    catch (error) {
        console.error('Failed to write audit log:', error);
    }
}
//# sourceMappingURL=auditService.js.map