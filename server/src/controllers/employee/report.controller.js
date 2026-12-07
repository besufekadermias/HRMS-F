import { dataStore } from '../../database/dataStore.js';
import { resolveEmployeeIdFromRequest } from '../auth/auth.controller.js';

export const getReports = (req, res) => {
  const employeeId = resolveEmployeeIdFromRequest(req);
  const data = dataStore.getEmployeeReports(employeeId);
  return res.json(data);
};

export const submitReport = (req, res) => {
  const employeeId = resolveEmployeeIdFromRequest(req);
  const data = dataStore.submitEmployeeReport(employeeId, {
    ...req.body,
    clientRequestId: req.get('Idempotency-Key') ?? req.body?.clientRequestId,
  });
  return res.json(data);
};
