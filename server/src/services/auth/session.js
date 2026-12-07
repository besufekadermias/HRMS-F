import { createHash, randomBytes } from 'node:crypto';
import { getPool } from '../../config/db.js';
import { ensureAuthTables } from '../../database/authTables.js';
import { findAdminById } from '../../database/adminTable.js';
import { dataStore } from '../../database/dataStore.js';
import { sendError } from '../../utils/apiResponse.js';

const cookies = {
  admin: ['hrms_admin_session', '/api/admin'],
  applicant: ['hrms_applicant_session', '/api/client'],
  employee: ['hrms_token', '/api'],
};
const hash = value => createHash('sha256').update(value).digest();
const cookieOptions = portal => ({
  path: cookies[portal][1], httpOnly: true, sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
});

export async function startSession(res, portal, account) {
  await ensureAuthTables();
  const pool = getPool();
  await pool.execute('DELETE FROM portal_sessions WHERE expires_at <= UTC_TIMESTAMP()');
  const token = await createSession(pool, portal, account);
  setSessionCookie(res, portal, token);
  return token;
}

export async function createSession(connection, portal, account) {
  const token = randomBytes(32).toString('hex');
  await connection.execute(
    'INSERT INTO portal_sessions (token_hash, portal, account_id, credential_version, expires_at) VALUES (?, ?, ?, ?, UTC_TIMESTAMP() + INTERVAL 7 DAY)',
    [hash(token), portal, String(account.id), account.passwordChangedAt || 'initial']
  );
  return token;
}

export function setSessionCookie(res, portal, token) {
  res.cookie(cookies[portal][0], token, { ...cookieOptions(portal), maxAge: 7 * 86400000 });
  res.set('Cache-Control', 'no-store');
}

function requestToken(req, portal) {
  if (req.headers.authorization) return /^Bearer ([a-f0-9]{64})$/i.exec(req.headers.authorization)?.[1];
  const prefix = cookies[portal][0] + '=';
  return req.headers.cookie?.split(';').map(item => item.trim()).find(item => item.startsWith(prefix))?.slice(prefix.length);
}

async function findAccount(portal, id) {
  if (portal === 'admin') return findAdminById(id);
  if (portal === 'applicant') {
    const [rows] = await getPool().execute(
      'SELECT id, name, email, phone, UNIX_TIMESTAMP(created_at) AS registeredAtSeconds FROM applicant_accounts WHERE id = ?',
      [id],
    );
    return rows[0];
  }
  return dataStore.data.employees?.find(account => String(account.id) === id);
}

export const requireSession = portal => async (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  const token = requestToken(req, portal);
  if (/^[a-f0-9]{64}$/.test(token || '')) {
    await ensureAuthTables();
    const [rows] = await getPool().execute(
      'SELECT account_id, credential_version FROM portal_sessions WHERE token_hash = ? AND portal = ? AND expires_at > UTC_TIMESTAMP()',
      [hash(token), portal]
    );
    if (rows.length) {
      const account = await findAccount(portal, rows[0].account_id);
      if (account && rows[0].credential_version === (account.passwordChangedAt || 'initial')) {
        req.account = account;
        return next();
      }
    }
  }
  return sendError(res, 'Please sign in to continue.', 401);
};

export const endSession = portal => async (req, res) => {
  const token = requestToken(req, portal);
  if (/^[a-f0-9]{64}$/.test(token || '')) {
    await ensureAuthTables();
    await getPool().execute('DELETE FROM portal_sessions WHERE token_hash = ? AND portal = ?', [hash(token), portal]);
  }
  res.clearCookie(cookies[portal][0], cookieOptions(portal));
  return res.json({ success: true });
};
