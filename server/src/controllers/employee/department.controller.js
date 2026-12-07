import { dataStore } from '../../database/dataStore.js';
import { sendError } from '../../utils/apiResponse.js';

import { resolveEmployeeIdFromRequest as resolveEmployeeId } from '../auth/auth.controller.js';

export const getDepartmentAttendance = (req, res) => {
  const data = dataStore.getDepartmentContext(resolveEmployeeId(req));
  return res.json(data);
};

export const getDepartmentTeam = (req, res) => {
  const data = dataStore.getDepartmentContext(resolveEmployeeId(req));
  return res.json({ department: data.department, employees: data.employees });
};

export const getDepartmentEmployeeOptions = (req, res) => {
  const data = dataStore.getDepartmentEmployeeOptions(resolveEmployeeId(req));
  return res.json(data);
};

export const createDepartmentEmployee = async (req, res) => {
  const { fullName, email } = req.body || {};
  if (!fullName || !email) {
    return sendError(res, 'Full name and email are required.', 400);
  }
  if (typeof req.body.temporaryPassword !== 'string' || req.body.temporaryPassword.length < 8 || Buffer.byteLength(req.body.temporaryPassword) > 72) {
    return sendError(res, 'Enter a temporary password of at least 8 characters and at most 72 bytes.', 400);
  }
  const employee = await dataStore.createDepartmentEmployee(resolveEmployeeId(req), req.body);
  return res.status(201).json({ employee });
};
