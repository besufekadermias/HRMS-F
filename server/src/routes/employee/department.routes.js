import { dataStore } from '../../database/dataStore.js';
import { sendError } from '../../utils/apiResponse.js';
import { Router } from 'express';
import {
  getDepartmentAttendance,
  getDepartmentTeam,
  getDepartmentEmployeeOptions,
  getDepartmentEnquiries,
  createDepartmentEmployee,
} from '../../controllers/employee/department.controller.js';

const router = Router();

router.use((req, res, next) => {
  if (dataStore.mapToEmployeeUser(req.account).role !== 'DEPARTMENT_HEAD') {
    return sendError(res, 'Department head access is required.', 403);
  }
  next();
});

router.get('/attendance', getDepartmentAttendance);
router.get('/team', getDepartmentTeam);
router.get('/employee-options', getDepartmentEmployeeOptions);
router.get('/enquiries', getDepartmentEnquiries);
router.post('/employees', createDepartmentEmployee);

export default router;
