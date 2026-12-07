import { readFileSync } from 'node:fs';
import bcrypt from 'bcryptjs';

const migration = 'admin-accounts-from-json';
const bcryptHash = /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/;

export async function setupInitialAdmin(connection, { email, password }) {
  const login = typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (!login || login.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(login)) {
    throw new Error('Set HRMS_INITIAL_ADMIN_EMAIL to the first admin’s email address.');
  }
  if (typeof password !== 'string' || password.length < 8 || bcrypt.truncates(password)) {
    throw new Error('Set HRMS_INITIAL_ADMIN_PASSWORD to a new password of at least 8 characters and at most 72 bytes.');
  }

  const passwordHash = await bcrypt.hash(password, 12);
  try {
    const [result] = await connection.execute(
      `INSERT INTO admin_users (id, name, email, password_hash, role, password_changed_at)
       SELECT 'ADM-INITIAL', 'HRMS Administrator', ?, ?, 'Super Admin', ? FROM DUAL
       WHERE NOT EXISTS (SELECT 1 FROM admin_users)`,
      [login, passwordHash, new Date().toISOString()],
    );
    return result.affectedRows === 1;
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') return false;
    throw error;
  }
}

export async function migrateAdmins(connection) {
  await connection.query(readFileSync(new URL('./admin.sql', import.meta.url), 'utf8'));
  const [columns] = await connection.query('SHOW COLUMNS FROM admin_users');
  if (columns.some(column => column.Field === 'password')) {
    const [rows] = await connection.query('SELECT password FROM admin_users');
    if (rows.some(row => !bcryptHash.test(row.password))) {
      throw new Error('The old admin_users table contains an invalid password hash. Back up and fix those rows before migrating.');
    }
    await connection.query(
      'ALTER TABLE admin_users CHANGE COLUMN password password_hash VARCHAR(255) NOT NULL, ' +
      'MODIFY COLUMN email VARCHAR(254) NOT NULL, ADD COLUMN contact_email VARCHAR(254), ' +
      'ADD COLUMN phone VARCHAR(40), ADD COLUMN password_changed_at VARCHAR(64)'
    );
  }

  await connection.beginTransaction();
  try {
    try {
      await connection.execute('INSERT INTO schema_migrations (name) VALUES (?)', [migration]);
    } catch (error) {
      if (error.code !== 'ER_DUP_ENTRY') throw error;
      await connection.rollback();
      return 0;
    }

    let admins;
    try {
      const raw = readFileSync(new URL('../../data/store.json', import.meta.url), 'utf8');
      admins = JSON.parse(raw).adminUsers ?? [];
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      admins = [];
    }

    let added = 0;
    for (const admin of admins) {
      const passwordHash = admin.passwordHash || (admin.password && await bcrypt.hash(admin.password, 12));
      if (!bcryptHash.test(passwordHash)) throw new Error('The JSON store contains an admin without a valid password hash.');
      try {
        await connection.execute(
          'INSERT INTO admin_users (id, name, email, password_hash, role, department, contact_email, phone, password_changed_at) ' +
          'VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
          [admin.id, admin.name, admin.email.trim().toLowerCase(), passwordHash, admin.role ?? null,
            admin.department ?? null, admin.contactEmail ?? null, admin.phone ?? null, admin.passwordChangedAt ?? null]
        );
        added++;
      } catch (error) {
        if (error.code !== 'ER_DUP_ENTRY') throw error;
      }
    }
    await connection.commit();
    return added;
  } catch (error) {
    await connection.rollback();
    throw error;
  }
}
