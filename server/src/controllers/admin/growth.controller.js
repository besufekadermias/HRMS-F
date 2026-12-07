import { dataStore, publicEmployee } from '../../database/dataStore.js';
import { sendSuccess, sendError } from '../../utils/apiResponse.js';
import { dateInEastAfrica, isDateOnly } from '../../utils/leaveDates.js';

// --- REWARDS & RECOGNITIONS ---
export const getRewards = (req, res) => {
  const rewards = dataStore.getRewards();
  return sendSuccess(res, rewards, 'Rewards and recognitions retrieved.');
};

export const createReward = (req, res) => {
  const { employeeId, awardTitle, title, category, dateGranted, date, citation, description } = req.body;
  const resolvedTitle = awardTitle || title;
  if (!employeeId || !resolvedTitle) {
    return sendError(res, 'employeeId and awardTitle are required.', 400);
  }

  const employee = dataStore.getEmployeeById(employeeId);
  const reward = dataStore.addReward({
    employeeId,
    employeeName: employee ? employee.name : 'Staff Member',
    department: employee ? employee.department : 'General IT',
    awardTitle: resolvedTitle,
    category,
    dateGranted: dateGranted || date,
    citation: citation || description,
  });

  return sendSuccess(res, reward, 'Reward granted successfully.', 201);
};

export const deleteReward = (req, res) => {
  const deleted = dataStore.deleteReward(req.params.id);
  if (!deleted) {
    return sendError(res, `Reward "${req.params.id}" not found.`, 404);
  }
  return sendSuccess(res, null, 'Reward removed successfully.');
};

// --- DISCIPLINE & PENALTIES ---
export const getDiscipline = (req, res) => {
  const discipline = dataStore.getDiscipline();
  return sendSuccess(res, discipline, 'Disciplinary records retrieved.');
};

export const createDiscipline = (req, res) => {
  const { employeeId, offence, violation, penaltyType, sanction, actionDate, date, notes, description, status } = req.body;
  const resolvedOffence = offence || violation;
  const resolvedPenalty = penaltyType || sanction;
  if (!employeeId || !resolvedOffence || !resolvedPenalty) {
    return sendError(res, 'employeeId, offence, and penaltyType are required.', 400);
  }

  const employee = dataStore.getEmployeeById(employeeId);
  const dis = dataStore.addDiscipline({
    employeeId,
    employeeName: employee ? employee.name : 'Staff Member',
    department: employee ? employee.department : 'General IT',
    offence: resolvedOffence,
    penaltyType: resolvedPenalty,
    actionDate: actionDate || date,
    notes: notes || description,
    status,
  });

  return sendSuccess(res, dis, 'Disciplinary action recorded.', 201);
};

export const deleteDiscipline = (req, res) => {
  const deleted = dataStore.deleteDiscipline(req.params.id);
  if (!deleted) {
    return sendError(res, `Disciplinary record "${req.params.id}" not found.`, 404);
  }
  return sendSuccess(res, null, 'Disciplinary record removed.');
};

// --- CAREER TRACKING ---
export const getCareerHistory = (req, res) => {
  const { employeeId } = req.query;
  const history = dataStore.getCareerRecords(employeeId);
  return sendSuccess(res, history, 'Career progression history retrieved.');
};

const milestoneTypes = ['PROMOTION', 'STEP_INCREMENT', 'GRADE_CHANGE', 'AWARD_MILESTONE'];

export const createCareerMilestone = (req, res) => {
  const { employeeId, milestoneType, newGrade, effectiveDate, description } = req.body || {};
  if (typeof employeeId !== 'string' || !milestoneTypes.includes(milestoneType) ||
      typeof newGrade !== 'string' || !newGrade.trim() || typeof effectiveDate !== 'string') {
    return sendError(res, 'Employee, milestone type, target grade, and effective date are required.', 400);
  }
  if (!isDateOnly(effectiveDate) || effectiveDate < '1900-01-01' || effectiveDate > '2100-12-31') {
    return sendError(res, 'Enter a valid effective date.', 400);
  }
  if (newGrade.trim().length > 200) return sendError(res, 'Target grade must be 200 characters or fewer.', 400);
  if (description != null && (typeof description !== 'string' || description.trim().length > 5000)) {
    return sendError(res, 'Description must be 5,000 characters or fewer.', 400);
  }
  const employee = dataStore.getEmployeeById(employeeId);
  if (!employee) return sendError(res, 'Employee not found.', 404);
  const record = dataStore.addCareerRecord({
    employeeId: employee.id,
    employeeName: employee.name,
    milestoneType,
    previousGrade: employee.grade,
    newGrade: newGrade.trim(),
    effectiveDate,
    description: description?.trim() || '',
    status: effectiveDate > dateInEastAfrica(Date.now()) ? 'SCHEDULED' : 'HISTORICAL',
  });
  return sendSuccess(res, record, 'Career milestone saved.', 201);
};

export const cancelCareerMilestone = (req, res) => {
  const record = dataStore.getCareerRecords().find((entry) => String(entry.id) === req.params.id);
  if (!record) return sendError(res, 'Career milestone not found.', 404);
  if (record.status !== 'SCHEDULED') return sendError(res, 'Only scheduled milestones can be cancelled.', 409);
  record.status = 'CANCELLED';
  try {
    dataStore.save(true);
  } catch (error) {
    record.status = 'SCHEDULED';
    throw error;
  }
  return sendSuccess(res, record, 'Career milestone cancelled.');
};

export const promoteEmployee = async (req, res) => {
  const { employeeId, newGrade, newSalary, approvedBy, effectiveDate } = req.body;
  if (!employeeId || !newGrade) {
    return sendError(res, 'employeeId and newGrade are required.', 400);
  }

  const employee = dataStore.getEmployeeById(employeeId);
  if (!employee) {
    return sendError(res, `Employee "${employeeId}" not found.`, 404);
  }

  const previousGrade = employee.grade;
  const previousSalary = employee.basicSalary;

  // Update employee profile
  const result = await dataStore.updateEmployee(employeeId, {
    grade: newGrade,
    basicSalary: Number(newSalary) || previousSalary,
  });
  if (!result) {
    return sendError(res, `Employee "${employeeId}" not found.`, 404);
  }

  // Log career record
  const rec = dataStore.addCareerRecord({
    employeeId,
    employeeName: employee.name,
    eventType: 'Promotion',
    previousGrade,
    newGrade,
    previousSalary,
    newSalary: Number(newSalary) || previousSalary,
    effectiveDate: effectiveDate || new Date().toISOString().split('T')[0],
    approvedBy: approvedBy || 'Executive Committee',
  });

  return sendSuccess(res, { employee: publicEmployee(result.employee), careerRecord: rec }, 'Employee promoted successfully.');
};

