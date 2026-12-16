interface AuditEntry {
    actorType: 'admin' | 'user' | 'system';
    actorId?: string;
    action: string;
    entityType?: string;
    entityId?: string;
    details?: Record<string, any>;
    ipAddress?: string;
    userAgent?: string;
}
export declare function logAudit(entry: AuditEntry): Promise<void>;
export {};
//# sourceMappingURL=auditService.d.ts.map