import bcrypt from 'bcryptjs';
import { dataStore, matchesEmployeePassword } from '../../database/dataStore.js';
import { findAdminUser } from '../../database/adminTable.js';
import { sendError } from '../../utils/apiResponse.js';
import { startSession, endSession } from '../../services/auth/session.js';
import { authenticateAdmin } from '../admin/auth.controller.js';

export async function login(req, res) {
  const { identifier, email, login: userLogin, password, portal } = req.body || {};
  const username = identifier || email || userLogin;
  if (typeof username !== 'string' || !username.trim() || typeof password !== 'string' || !password) {
    return sendError(res, 'Username/email and password are required.', 400);
  }
  if (!portal || portal === 'admin') {
    const admin = await findAdminUser(username, password);
    if (admin) return res.json({ success: true, ...await authenticateAdmin(res, admin) });
  }
  const user = dataStore.findEmployeeUser(username, password);
  if (!user || (portal && portal !== 'employee')) return sendError(res, 'Incorrect username or password.', 401);
  const token = await startSession(res, 'employee', dataStore.getEmployeeById(user.id));
  return res.json({ success: true, token, user });
}

export const resolveEmployeeIdFromRequest = req => String(req.account.id);

export const getSession = (req, res) =>
  res.json({ success: true, user: dataStore.mapToEmployeeUser(req.account) });

export const logout = endSession('employee');

export async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.body || {};
  if (typeof newPassword !== 'string' || newPassword.length < 6 || bcrypt.truncates(newPassword)) {
    return sendError(res, 'Use at least 6 characters and at most 72 bytes for your password.', 400);
  }
  if (!matchesEmployeePassword(req.account, currentPassword)) return sendError(res, 'Current password is incorrect.', 400);
  const user = dataStore.updateEmployeePassword(req.account.id, newPassword);
  const token = await startSession(res, 'employee', dataStore.getEmployeeById(req.account.id));
  return res.json({ success: true, message: 'Password changed successfully.', token, user });
}
