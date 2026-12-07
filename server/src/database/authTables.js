import { readFileSync } from 'node:fs';
import { getPool } from '../config/db.js';

const statements = readFileSync(new URL('./auth.sql', import.meta.url), 'utf8')
  .split(';').map(sql => sql.trim()).filter(Boolean);
let ready;

export function ensureAuthTables() {
  ready ??= (async () => {
    for (const statement of statements) await getPool().query(statement);
  })().catch(error => {
    ready = undefined;
    throw error;
  });
  return ready;
}
