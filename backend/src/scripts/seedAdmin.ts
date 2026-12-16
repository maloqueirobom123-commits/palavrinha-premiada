import bcrypt from 'bcrypt';
import { env } from '../config/env';
import db from '../config/database';

async function seedAdmin() {
  const email = 'admin@palavrinhapremiada.com.br';
  const password = 'Admin@123456';
  const name = 'Administrador Principal';

  try {
    const { rows } = await db.query('SELECT id FROM admins WHERE email = $1', [email]);
    if (rows.length > 0) {
      console.log('Admin already exists, skipping...');
      process.exit(0);
    }

    const passwordHash = await bcrypt.hash(password, env.bcryptRounds);

    const { rows: [admin] } = await db.query(
      `INSERT INTO admins (name, email, password_hash, role, status)
       VALUES ($1, $2, $3, 'super_admin', 'active') RETURNING id, name, email, role`,
      [name, email, passwordHash]
    );

    const allPermissions = [
      'dashboard.view', 'users.view', 'users.manage', 'deposits.view', 'deposits.manage',
      'withdrawals.view', 'withdrawals.manage', 'financial.view', 'financial.export',
      'games.view', 'games.manage', 'words.view', 'words.manage', 'admins.view', 'admins.manage',
      'reports.view', 'audit.view', 'settings.view', 'settings.manage', 'support.view', 'support.manage',
    ];

    for (const permission of allPermissions) {
      await db.query(
        'INSERT INTO admin_permissions (admin_id, permission) VALUES ($1, $2)',
        [admin.id, permission]
      );
    }

    console.log('Admin seed completed:');
    console.log(`  Email: ${email}`);
    console.log(`  Password: ${password}`);
    console.log(`  Role: ${admin.role}`);
    console.log('\n  IMPORTANT: Change the default password after first login!');

    process.exit(0);
  } catch (error) {
    console.error('Seed failed:', error);
    process.exit(1);
  }
}

seedAdmin();
