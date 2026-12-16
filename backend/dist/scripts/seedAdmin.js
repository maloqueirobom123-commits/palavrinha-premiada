"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const bcrypt_1 = __importDefault(require("bcrypt"));
const env_1 = require("../config/env");
const database_1 = __importDefault(require("../config/database"));
async function seedAdmin() {
    const email = 'admin@palavrinhapremiada.com.br';
    const password = 'Admin@123456';
    const name = 'Administrador Principal';
    try {
        const { rows } = await database_1.default.query('SELECT id FROM admins WHERE email = $1', [email]);
        if (rows.length > 0) {
            console.log('Admin already exists, skipping...');
            process.exit(0);
        }
        const passwordHash = await bcrypt_1.default.hash(password, env_1.env.bcryptRounds);
        const { rows: [admin] } = await database_1.default.query(`INSERT INTO admins (name, email, password_hash, role, status)
       VALUES ($1, $2, $3, 'super_admin', 'active') RETURNING id, name, email, role`, [name, email, passwordHash]);
        const allPermissions = [
            'dashboard.view', 'users.view', 'users.manage', 'deposits.view', 'deposits.manage',
            'withdrawals.view', 'withdrawals.manage', 'financial.view', 'financial.export',
            'games.view', 'games.manage', 'words.view', 'words.manage', 'admins.view', 'admins.manage',
            'reports.view', 'audit.view', 'settings.view', 'settings.manage', 'support.view', 'support.manage',
        ];
        for (const permission of allPermissions) {
            await database_1.default.query('INSERT INTO admin_permissions (admin_id, permission) VALUES ($1, $2)', [admin.id, permission]);
        }
        console.log('Admin seed completed:');
        console.log(`  Email: ${email}`);
        console.log(`  Password: ${password}`);
        console.log(`  Role: ${admin.role}`);
        console.log('\n  IMPORTANT: Change the default password after first login!');
        process.exit(0);
    }
    catch (error) {
        console.error('Seed failed:', error);
        process.exit(1);
    }
}
seedAdmin();
//# sourceMappingURL=seedAdmin.js.map