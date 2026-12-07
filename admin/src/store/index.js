import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import api from '../services/api/api';

let hydratingUser;
const refreshedStatus = (previous, received) => {
  if (received) return 'ready';
  return ['ready', 'stale'].includes(previous) ? 'stale' : 'unavailable';
};

const ADMIN_API_BASE = import.meta.env.VITE_API_URL
  ? `${import.meta.env.VITE_API_URL.replace(/\/$/, '')}/admin`
  : 'http://localhost:3000/api/admin';

function syncAdminApi(path, method = 'POST', body = undefined) {
  if (typeof fetch === 'undefined') return Promise.resolve(null);
  return fetch(`${ADMIN_API_BASE}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: body !== undefined ? JSON.stringify(body) : undefined,
  }).catch(() => null);
}

function applyWorkforceChanges(employees, departments, changes) {
  if (!changes) return { employees, departments };
  const employeeChanges = new Map(changes.employees.map(({ id, ...fields }) => [String(id), fields]));
  const heads = new Map(changes.departments.map(({ id, headId }) => [String(id), headId]));
  return {
    employees: employeeChanges.size ? employees.map((employee) => {
      const fields = employeeChanges.get(String(employee.id));
      return fields ? { ...employee, ...fields } : employee;
    }) : employees,
    departments: heads.size ? departments.map((department) => {
      const id = String(department.id);
      return heads.has(id) ? { ...department, headId: heads.get(id) } : department;
    }) : departments,
  };
}

const initialDepartments = [
  { id: 5, name: 'Cybersecurity & Quality Assurance', code: 'CQA', headId: '2121', status: 'Active' },
  { id: 4, name: 'Database & Cloud Administration', code: 'DCA', headId: 'Epy123', status: 'Active' },
  { id: 1, name: 'Hadiya Science Information Technology', code: 'HSIT', headId: 'HD-IT-001', status: 'Active' },
  { id: 3, name: 'Network & Infrastructure', code: 'NET', headId: '', status: 'Active' },
  { id: 11, name: 'Software Engineering', code: 'SWE', headId: '', status: 'Active' },
];

const initialEmployees = [
  {
    id: 'HD-IT-001',
    firstName: 'Sisay',
    lastName: 'Kebede',
    name: 'Sisay Kebede',
    email: 'emp001',
    phone: '+251 95 567 8901',
    department: 'Hadiya Science Information Technology',
    departmentId: 1,
    designation: 'IT Director & Systems Lead',
    qualification: 'MSc in Computer Science',
    grade: 'Grade III (Senior)',
    employmentType: 'Permanent',
    status: 'Active',
    joinDate: '2022-01-13',
    hiredDate: '2022-01-13',
    salary: 16500,
    basicSalary: 16500,
    portalRole: 'Head of Department',
  },
  {
    id: '2121',
    firstName: 'Tsedeke',
    lastName: 'Wondimu',
    name: 'Tsedeke Wondimu',
    email: 'Tesfaye',
    phone: '+251 94 456 7890',
    department: 'Cybersecurity & Quality Assurance',
    departmentId: 5,
    designation: 'Quality Assurance Officer',
    qualification: 'BCS',
    grade: 'Grade IV',
    employmentType: 'Permanent',
    status: 'Active',
    joinDate: '2026-10-22',
    hiredDate: '2026-10-22',
    salary: 24000,
    basicSalary: 24000,
    portalRole: 'Employee',
  },
  {
    id: '5601',
    firstName: 'Tesfaye',
    lastName: 'Alemayew',
    name: 'Tesfaye Alemayew',
    email: 'alemayeh150@gmail.com',
    phone: '+251 93 345 6789',
    department: 'Software Engineering',
    departmentId: 11,
    designation: 'Senior Software Engineer',
    qualification: 'BCS',
    grade: 'Grade IV',
    employmentType: 'Permanent',
    status: 'Active',
    joinDate: '2026-10-21',
    hiredDate: '2026-10-21',
    salary: 24000,
    basicSalary: 24000,
    portalRole: 'Employee',
  },
  {
    id: 'Epy123',
    firstName: 'Besufekad',
    lastName: 'Ermias',
    name: 'Besufekad Ermias',
    email: 'babi',
    phone: '+251 91 123 4567',
    department: 'Database & Cloud Administration',
    departmentId: 4,
    designation: 'Database & Cloud Administrator',
    qualification: 'Diploma',
    grade: 'Grade II (Associate)',
    employmentType: 'Permanent',
    status: 'Active',
    joinDate: '2026-10-30',
    hiredDate: '2026-10-30',
    salary: 11200,
    basicSalary: 11200,
    portalRole: 'HR Manager',
  },
  {
    id: 'T2323',
    firstName: 'Tedwodros',
    lastName: 'Kifle',
    name: 'Tedwodros Kifle',
    email: 'tiblet',
    phone: '+251 92 234 5678',
    department: 'Cybersecurity & Quality Assurance',
    departmentId: 5,
    designation: 'Cybersecurity Analyst',
    qualification: 'Bcs',
    grade: 'Grade II (Associate)',
    employmentType: 'Permanent',
    status: 'Active',
    joinDate: '2026-10-24',
    hiredDate: '2026-10-24',
    salary: 11200,
    basicSalary: 11200,
    portalRole: 'Employee',
  },
];

const initialGrades = [
  { id: 'GR-1', name: 'Executive-I', code: 'EX-1', salary: 24500, category: 'Executive', staffCount: 1 },
  { id: 'GR-2', name: 'Executive-II', code: 'EX-2', salary: 22000, category: 'Executive', staffCount: 1 },
  { id: 'GR-3', name: 'Senior-I', code: 'SR-1', salary: 15800, category: 'Technical Specialist', staffCount: 1 },
  { id: 'GR-4', name: 'Senior-II', code: 'SR-2', salary: 18200, category: 'Technical Specialist', staffCount: 1 },
  { id: 'GR-5', name: 'Managerial-I', code: 'MG-1', salary: 16500, category: 'Operations & Management', staffCount: 1 },
  { id: 'GR-6', name: 'Standard Professional', code: 'SP-1', salary: 11200, category: 'Civil Service', staffCount: 0 },
];


const initialRewards = [
  { id: 'REW-1', employeeId: 'EMP-1001', employeeName: 'Michael Chen', department: 'Database & Cloud Systems', title: 'Institutional Innovation Award', category: 'Innovation', date: '2026-10-20', description: 'Led successful modernization and zero-downtime database migration.' },
  { id: 'REW-2', employeeId: 'EMP-1003', employeeName: 'Abebe Kebede', department: 'Systems Engineering & Security', title: 'Cybersecurity Excellence Recognition', category: 'Excellence', date: '2026-09-15', description: 'Zero incidents in institutional security audits for two consecutive cycles.' },
];

const initialDiscipline = [
  { id: 'DIS-1', employeeId: 'EMP-1004', employeeName: 'Almaz Tadesse', department: 'Administration & HR Services', violation: 'Late filing of quarterly audit report', sanction: 'Formal Written Warning', date: '2026-08-10', status: 'Resolved' },
];

const initialAnnouncements = [
  { id: 'ANN-1', title: 'Official Launch of the Hadiya Science HRMS Admin Command Center', category: 'General', author: 'Besufekad Ermias', audience: 'All Departments', date: '2026-11-01', message: 'The integrated human resource management portal is live for civil workforce logistics and payroll.' },
  { id: 'ANN-2', title: 'Annual Performance Appraisal Cycle 2026-Q4', category: 'HR Operations', author: 'HR Department', audience: 'Department Heads & Supervisors', date: '2026-11-15', message: 'All department heads must finalize and submit employee performance evaluations by Dec 15.' },
];

const initialReports = [
  { id: 'REP-101', title: 'Q3 Personnel Payroll & Deductions Summary', category: 'Payroll & Finance', submittedBy: 'Dawit Mengistu', date: '2026-11-18', status: 'Approved', fileSize: '1.4 MB' },
  { id: 'REP-102', title: 'Annual Civil Service Workforce Distribution Analysis', category: 'Workforce', submittedBy: 'Almaz Tadesse', date: '2026-11-20', status: 'Published', fileSize: '2.8 MB' },
];

const initialDocuments = [
  { id: 'DOC-1', title: 'Institutional IT Security Policy & Compliance Standards 2026', category: 'Directives', audience: 'Public & Staff', fileType: 'PDF', fileSize: '3.2 MB', publishedDate: '2026-10-05' },
  { id: 'DOC-2', title: 'Civil Service Human Resource Guideline & Leave Regulations', category: 'Regulations', audience: 'All Personnel', fileType: 'PDF', fileSize: '1.8 MB', publishedDate: '2026-09-12' },
];

const initialServices = [
  { id: 'SRV-1', name: 'Government Cloud Infrastructure Provisioning', type: 'INFRASTRUCTURE', audience: 'Public Institutions', status: 'Published', description: 'Managed virtual machines and secure database instances for public sector agencies.' },
  { id: 'SRV-2', name: 'Advanced Cybersecurity Awareness & Readiness Workshop', type: 'TRAINING', audience: 'Civil Servants', status: 'Published', description: 'Quarterly training program in phishing defense, endpoint security, and compliance.' },
  { id: 'SRV-3', name: 'Public Digital Identity & Authentication Gateway', type: 'INTEGRATION', audience: 'Developers & Agencies', status: 'Published', description: 'Standardized OAuth2/OIDC integration API for civil authority verification.' },
];

const initialLeaveSettings = {
  defaultEntitlement: 90,
  maxBalance: 90,
  dayCounting: 'calendar',
  noticeDays: 0,
  requireRejectionReason: true,
};

const initialLeaveRequests = [
  {
    id: "LV-001",
    employeeId: "5601",
    employeeName: "Tesfaye Alemayew",
    name: "Tesfaye Alemayew",
    department: "Software Engineering",
    startDate: "2026-10-31",
    endDate: "2026-11-06",
    daysRequested: 7,
    reason: "Official annual leave",
    status: "APPROVED",
  },
  {
    id: "LV-002",
    employeeId: "Epy123",
    employeeName: "Besufekad Ermias",
    name: "Besufekad Ermias",
    department: "Database & Cloud Administration",
    startDate: "2026-11-30",
    endDate: "2026-12-29",
    daysRequested: 30,
    reason: "Official annual leave",
    status: "REJECTED",
  },
  {
    id: "LV-003",
    employeeId: "T2323",
    employeeName: "Tedwodros Kifle",
    name: "Tedwodros Kifle",
    department: "Cybersecurity & Quality Assurance",
    startDate: "2026-10-29",
    endDate: "2026-11-27",
    daysRequested: 30,
    reason: "Official annual leave",
    status: "APPROVED",
  },
];

const initialLeaveBalances = [
  { employeeId: "5601", yearStart: "2026-09-11", accrued: 90, used: 7, remaining: 83 },
  { employeeId: "Epy123", yearStart: "2026-09-11", accrued: 90, used: 0, remaining: 90 },
  { employeeId: "T2323", yearStart: "2026-09-11", accrued: 90, used: 30, remaining: 60 },
  { employeeId: "2121", yearStart: "2026-09-11", accrued: 90, used: 0, remaining: 90 },
  { employeeId: "HD-IT-001", yearStart: "2026-09-11", accrued: 90, used: 0, remaining: 90 },
];

export const useAdminStore = create(
  persist(
    (set, get) => ({
      adminUser: null,
      dashboardStatus: 'loading',
      payrollStatus: 'loading',
      setAdminUser: (adminUser) => set((state) => state.adminUser?.id === adminUser?.id
        ? { adminUser }
        : { adminUser, dashboardStatus: 'loading', payrollStatus: 'loading', payrollRuns: [], careerMilestones: [] }),

      departments: initialDepartments,
      departmentChanges: [],
      addDepartment: async (dept) => {
        const { data: created } = await api.post('/admin/departments', dept);
        const change = {
          id: `chg-${Date.now()}`,
          title: `Created ${created.name}`,
          description: `Code ${created.code || 'N/A'} added to organization structure.`,
          timestamp: new Date().toISOString(),
        };
        set((state) => ({
          departments: [...state.departments, created],
          departmentChanges: [change, ...(state.departmentChanges || [])].slice(0, 15),
        }));
        return created;
      },
      updateDepartment: async (id, changes) => {
        const { data: updated, metadata } = await api.put(`/admin/departments/${encodeURIComponent(id)}`, changes);
        const prev = (get().departments || []).find((d) => String(d.id) === String(id));
        const change = {
          id: `chg-${Date.now()}`,
          title: `Updated ${updated.name || prev?.name || 'Department'}`,
          description: String(updated.headId ?? '') !== String(prev?.headId ?? '')
            ? 'Department details and leadership updated.'
            : 'Department profile or status updated.',
          timestamp: new Date().toISOString(),
        };
        set((state) => ({
          ...applyWorkforceChanges(
            state.employees,
            state.departments.map((d) => (String(d.id) === String(id) ? { ...d, ...updated } : d)),
            metadata?.workforceChanges,
          ),
          departmentChanges: [change, ...(state.departmentChanges || [])].slice(0, 15),
        }));
        return updated;
      },
      deleteDepartment: (id) => {
        const prev = (get().departments || []).find((d) => String(d.id) === String(id));
        const change = {
          id: `chg-${Date.now()}`,
          title: `Removed ${prev?.name || 'Department'}`,
          description: 'Department removed from active directory.',
          timestamp: new Date().toISOString(),
        };
        set((state) => ({
          departments: state.departments.filter((d) => d.id !== id),
          departmentChanges: [change, ...(state.departmentChanges || [])].slice(0, 15),
        }));
        syncAdminApi(`/departments/${id}`, 'DELETE');
      },

      employees: initialEmployees,
      addEmployee: async (emp) => {
        const { data: created, metadata } = await api.post('/admin/employees', emp);
        const change = created.department
          ? {
              id: `chg-${Date.now()}`,
              title: `Assigned ${created.name || `${created.firstName || ''} ${created.lastName || ''}`.trim()}`,
              description: `Joined ${created.department}.`,
              timestamp: new Date().toISOString(),
            }
          : null;
        set((state) => ({
          ...applyWorkforceChanges([created, ...state.employees], state.departments, metadata?.leadershipChanges),
          departmentChanges: change
            ? [change, ...(state.departmentChanges || [])].slice(0, 15)
            : state.departmentChanges || [],
        }));
        return created;
      },
      updateEmployee: async (id, changes) => {
        const { data: updated, metadata } = await api.put(`/admin/employees/${encodeURIComponent(id)}`, changes);
        const prev = (get().employees || []).find((e) => String(e.id) === String(id));
        const deptChanged = updated.department && prev && updated.department !== prev.department;
        const change = deptChanged
          ? {
              id: `chg-${Date.now()}`,
              title: `Transferred ${prev.name || `${prev.firstName || ''} ${prev.lastName || ''}`.trim()}`,
              description: `${prev.department || 'Unassigned'} → ${updated.department}`,
              timestamp: new Date().toISOString(),
            }
          : null;
        set((state) => ({
          ...applyWorkforceChanges(
            state.employees.map((e) => (String(e.id) === String(id) ? { ...e, ...updated } : e)),
            state.departments,
            metadata?.leadershipChanges,
          ),
          departmentChanges: change
            ? [change, ...(state.departmentChanges || [])].slice(0, 15)
            : state.departmentChanges || [],
        }));
        return updated;
      },
      deleteEmployee: async (id) => {
        await api.delete(`/admin/employees/${encodeURIComponent(id)}`);
        set((state) => ({ employees: state.employees.filter((e) => e.id !== id) }));
      },
      importEmployees: async (employees) => {
        const { data } = await api.post('/admin/employees/import', { employees });
        set((state) => ({ employees: [...data.employees, ...state.employees] }));
        return data.importedCount;
      },

      grades: initialGrades,
      addGrade: async (grade) => {
        const { data: created } = await api.post('/admin/grades', grade);
        set((state) => ({ grades: [...state.grades, created] }));
      },
      updateGrade: async (id, changes) => {
        const { data: grade } = await api.put(`/admin/grades/${encodeURIComponent(id)}`, changes);
        set((state) => ({ grades: state.grades.map((entry) => String(entry.id) === String(id) ? grade : entry) }));
      },
      deleteGrade: async (id) => {
        await api.delete(`/admin/grades/${encodeURIComponent(id)}`);
        set((state) => ({ grades: state.grades.filter((g) => String(g.id) !== String(id)) }));
      },

      careerMilestones: [],
      addCareerMilestone: async (milestone) => {
        const { data } = await api.post('/admin/growth/career', milestone);
        set((state) => ({ careerMilestones: [data, ...state.careerMilestones] }));
      },
      cancelCareerMilestone: async (id) => {
        const { data } = await api.patch(`/admin/growth/career/${encodeURIComponent(id)}/cancel`);
        set((state) => ({ careerMilestones: state.careerMilestones.map((record) => record.id === id ? data : record) }));
      },

      rewards: initialRewards,
      addReward: (rew) => {
        set((state) => ({ rewards: [rew, ...state.rewards] }));
        syncAdminApi('/growth/rewards', 'POST', rew);
      },
      deleteReward: (id) => {
        set((state) => ({ rewards: state.rewards.filter((r) => r.id !== id) }));
        syncAdminApi(`/growth/rewards/${id}`, 'DELETE');
      },

      disciplinaryActions: initialDiscipline,
      addDisciplinaryAction: (action) => {
        set((state) => ({ disciplinaryActions: [action, ...state.disciplinaryActions] }));
        syncAdminApi('/growth/discipline', 'POST', action);
      },
      deleteDisciplinaryAction: (id) => {
        set((state) => ({ disciplinaryActions: state.disciplinaryActions.filter((d) => d.id !== id) }));
        syncAdminApi(`/growth/discipline/${id}`, 'DELETE');
      },

      announcements: initialAnnouncements,
      addAnnouncement: async (ann) => {
        const { data: created } = await api.post('/admin/communications/announcements', {
          title: ann.title,
          content: ann.message || ann.content || '',
          category: ann.category || 'Announcement',
          targetAudience: ann.audience,
          postedBy: ann.author || ann.postedBy || 'HR Management',
          date: ann.date,
        });
        set((state) => ({ announcements: [{ ...created, audience: created.targetAudience, message: created.content, author: created.postedBy }, ...state.announcements] }));
        return created;
      },
      deleteAnnouncement: async (id) => {
        await api.delete(`/admin/communications/announcements/${encodeURIComponent(id)}`);
        set((state) => ({ announcements: state.announcements.filter((a) => String(a.id) !== String(id)) }));
      },

      reports: initialReports,
      documents: initialDocuments,
      addDocument: async (doc) => {
        const { data } = await api.post('/admin/communications/documents', doc);
        set((state) => ({ documents: [data, ...state.documents] }));
        return data;
      },
      deleteDocument: (id) => {
        set((state) => ({ documents: state.documents.filter((d) => d.id !== id) }));
        syncAdminApi(`/communications/documents/${id}`, 'DELETE');
      },

      services: initialServices,
      addService: (srv) => {
        set((state) => ({ services: [srv, ...state.services] }));
        syncAdminApi('/communications/services', 'POST', srv);
      },
      deleteService: (id) => {
        set((state) => ({ services: state.services.filter((s) => s.id !== id) }));
        syncAdminApi(`/communications/services/${id}`, 'DELETE');
      },

      leaveSettings: initialLeaveSettings,
      leaveRequests: initialLeaveRequests,
      leaveBalances: initialLeaveBalances,
      addLeaveRequest: (leave) => {
        const created = { ...leave, id: `LV-${Math.floor(100 + Math.random() * 900)}` };
        set((state) => ({ leaveRequests: [created, ...state.leaveRequests] }));
        syncAdminApi('/leave/requests', 'POST', created);
      },
      updateLeaveStatus: async (id, status, decisionReason = '') => {
        const { data } = await api.patch(`/admin/leave/requests/${encodeURIComponent(id)}/status`, { status, decisionReason });
        set((state) => ({
          leaveRequests: state.leaveRequests.map((request) => (request.id === id ? data : request)),
        }));
      },
      updateLeaveSettings: (newSettings) => {
        set((state) => ({ leaveSettings: { ...state.leaveSettings, ...newSettings } }));
        syncAdminApi('/leave/settings', 'PUT', newSettings);
      },
      updateLeaveEntitlement: (employeeId, accrued, reason = '') => set((state) => ({
        leaveBalances: state.leaveBalances.map((b) => b.employeeId === employeeId ? { ...b, accrued: Number(accrued), remaining: Number(accrued) - b.used, reason } : b)
      })),

      attendanceRecords: [
        { id: 'att-1', employeeId: 'EMP-1001', name: 'Dr. Michael Chen', department: 'Database & Cloud Systems', date: '2026-11-23', checkIn: '08:24 AM', checkOut: '05:12 PM', status: 'present', hoursWorked: 8.8 },
        { id: 'att-2', employeeId: 'EMP-1002', name: 'Sarah Jenkins', department: 'IT Infrastructure & Operations', date: '2026-11-23', checkIn: '08:42 AM', checkOut: '05:00 PM', status: 'present', hoursWorked: 8.3 },
        { id: 'att-3', employeeId: 'EMP-1003', name: 'Abebe Kebede', department: 'Systems Engineering & Security', date: '2026-11-23', checkIn: '08:15 AM', checkOut: '05:02 PM', status: 'present', hoursWorked: 8.8 },
      ],

      payroll: [
        { id: 'PAY-8801', employeeId: 'EMP-1001', name: 'Michael Chen', department: 'Database & Cloud Systems', basicSalary: 24500, allowances: 2500, deductions: 2200, netSalary: 24800, status: 'processed', paymentDate: '2026-11-25' },
        { id: 'PAY-8802', employeeId: 'EMP-1002', name: 'Sarah Jenkins', department: 'IT Infrastructure & Operations', basicSalary: 18200, allowances: 1800, deductions: 1600, netSalary: 18400, status: 'processed', paymentDate: '2026-11-25' },
        { id: 'PAY-8803', employeeId: 'EMP-1003', name: 'Abebe Kebede', department: 'Systems Engineering & Security', basicSalary: 22000, allowances: 2000, deductions: 2100, netSalary: 21900, status: 'processed', paymentDate: '2026-11-25' },
      ],

      payrollRecords: [
        { id: 'PAY-8801', employeeId: 'EMP-1001', name: 'Michael Chen', department: 'Database & Cloud Systems', basicSalary: 24500, allowances: 2500, deductions: 2200, netSalary: 24800, status: 'processed', paymentDate: '2026-11-25' },
        { id: 'PAY-8802', employeeId: 'EMP-1002', name: 'Sarah Jenkins', department: 'IT Infrastructure & Operations', basicSalary: 18200, allowances: 1800, deductions: 1600, netSalary: 18400, status: 'processed', paymentDate: '2026-11-25' },
        { id: 'PAY-8803', employeeId: 'EMP-1003', name: 'Abebe Kebede', department: 'Systems Engineering & Security', basicSalary: 22000, allowances: 2000, deductions: 2100, netSalary: 21900, status: 'processed', paymentDate: '2026-11-25' },
      ],

      payrollRuns: [],
      generatePayrollRun: async (month) => {
        const { data: run } = await api.post('/admin/payroll/generate', { month });
        set((state) => ({ payrollRuns: [run, ...state.payrollRuns.filter((item) => item.month !== run.month)] }));
        return run;
      },
      markPayrollForwarded: async ({ id, generatedAt }) => {
        const { data: run } = await api.post(`/admin/payroll/runs/${encodeURIComponent(id)}/forward`, {
          generatedAt: generatedAt ?? null,
        });
        set((state) => ({
          payrollRuns: state.payrollRuns.map((item) => item.id === run.id ? run : item),
        }));
        return run;
      },

      deductions: [
        { id: 'DED-01', employeeId: 'EMP-1001', name: 'Civil Pension Contribution (7%)', type: 'Statutory', amount: 1715, frequency: 'Monthly' },
        { id: 'DED-02', employeeId: 'EMP-1001', name: 'Personal Income Tax Withholding', type: 'Statutory', amount: 485, frequency: 'Monthly' },
        { id: 'DED-03', employeeId: 'EMP-1002', name: 'Civil Pension Contribution (7%)', type: 'Statutory', amount: 1274, frequency: 'Monthly' },
        { id: 'DED-04', employeeId: 'EMP-1003', name: 'Civil Pension Contribution (7%)', type: 'Statutory', amount: 1540, frequency: 'Monthly' },
      ],

      processPayrollItem: (id) => set((state) => {
        const updater = (list) => (list || []).map((p) => p.id === id ? { ...p, status: 'processed' } : p);
        return {
          payroll: updater(state.payroll),
          payrollRecords: updater(state.payrollRecords),
        };
      }),

      addDeduction: (ded) => set((state) => ({
        deductions: [{ ...ded, id: ded.id || `DED-${String((state.deductions || []).length + 1).padStart(2, '0')}` }, ...(state.deductions || [])],
      })),

      deleteDeduction: (id) => set((state) => ({
        deductions: (state.deductions || []).filter((d) => d.id !== id),
      })),

      jobs: [
        {
          id: 'JOB-005',
          title: 'Senior Software Engineer',
          department: 'Software Engineering',
          departmentId: 'dept-swe',
          deadline: '2026-11-05',
          status: 'OPEN',
          description: 'Design, build, and maintain software systems. Support code reviews and mentor developers.',
          applicantCount: 0,
        },
        {
          id: 'JOB-004',
          title: 'Full Stack Developer',
          department: 'Software Engineering',
          departmentId: 'dept-swe',
          deadline: '2026-10-28',
          status: 'OPEN',
          description: 'Build accessible web applications and maintain backend services and databases.',
          applicantCount: 0,
        },
        {
          id: 'JOB-003',
          title: 'Cybersecurity Officer',
          department: 'Cybersecurity & Quality Assurance',
          departmentId: 'dept-cqa',
          deadline: '2026-10-20',
          status: 'OPEN',
          description: 'Implement security policies, vulnerability auditing, and incident response.',
          applicantCount: 1,
        },
        {
          id: 'JOB-002',
          title: 'Network Infrastructure Administrator',
          department: 'Network & Infrastructure',
          departmentId: 'dept-net',
          deadline: '2026-11-21',
          status: 'OPEN',
          description: 'Manage the regional network backbone, data center connections, and server infrastructure.',
          applicantCount: 0,
        },
        {
          id: 'JOB-001',
          title: 'Senior Full Stack Software Engineer',
          department: 'Hadiya Science Information Technology',
          departmentId: 'dept-hsit',
          deadline: '2026-12-27',
          status: 'OPEN',
          description: 'Develop institutional software using Node.js, React, and MySQL. Collaborate with the IT team to improve public services.',
          applicantCount: 2,
        },
      ],

      addJob: (job) => {
        const created = {
          ...job,
          id: job.id || `JOB-${String(get().jobs.length + 1).padStart(3, '0')}`,
          status: job.status || 'OPEN',
          applicantCount: 0,
        };
        set((state) => ({ jobs: [created, ...state.jobs] }));
        syncAdminApi('/recruitment/jobs', 'POST', created);
      },

      updateJob: (id, updated) => {
        set((state) => ({
          jobs: state.jobs.map((j) => (j.id === id ? { ...j, ...updated } : j)),
        }));
        const fullJob = get().jobs.find((j) => j.id === id) || { id, ...updated };
        syncAdminApi('/recruitment/jobs', 'POST', fullJob);
      },

      toggleJobStatus: (id) => {
        set((state) => ({
          jobs: state.jobs.map((j) => (j.id === id ? { ...j, status: j.status === 'OPEN' ? 'CLOSED' : 'OPEN' } : j)),
        }));
        syncAdminApi(`/recruitment/jobs/${id}/status`, 'PATCH');
      },

      deleteJob: (id) => {
        set((state) => ({
          jobs: state.jobs.filter((j) => j.id !== id),
        }));
        syncAdminApi(`/recruitment/jobs/${id}`, 'DELETE');
      },

      applicants: [
        {
          id: 'APP-004',
          jobId: 'JOB-001',
          fullName: 'Tedwodros Kifle',
          jobTitle: 'Senior Full Stack Software Engineer',
          department: 'Hadiya Science Information Technology',
          nationalId: '234567',
          email: 'dawit@example.com',
          phone: '+251900000001',
          appliedDate: '2026-10-24',
          status: 'PENDING',
          credentialsUrl: '',
        },
        {
          id: 'APP-003',
          jobId: 'JOB-003',
          fullName: 'Tsedeke Wondimu',
          jobTitle: 'Cybersecurity Officer',
          department: 'Cybersecurity & Quality Assurance',
          nationalId: '234567',
          email: 'tesfaye.h@example.com',
          phone: '+251900000002',
          appliedDate: '2026-10-24',
          status: 'PENDING',
          credentialsUrl: '',
        },
        {
          id: 'APP-002',
          jobId: 'JOB-001',
          fullName: 'Tsedeke Wondimu',
          jobTitle: 'Senior Full Stack Software Engineer',
          department: 'Hadiya Science Information Technology',
          nationalId: '234567',
          email: 'tesfaye.h@example.com',
          phone: '+251900000002',
          appliedDate: '2026-10-24',
          status: 'PENDING',
          credentialsUrl: '',
        },
        {
          id: 'APP-001',
          jobId: 'JOB-002',
          fullName: 'Tesfaye Alemayew',
          jobTitle: 'Network Infrastructure Administrator',
          department: 'Network & Infrastructure',
          nationalId: '123456',
          email: 'tesfaye.a@example.com',
          phone: '+251900000003',
          appliedDate: '2026-10-22',
          status: 'PENDING',
          credentialsUrl: '',
        },
      ],

      applicantStages: [],
      updateApplicantStage: async (id, stage, status) => {
        const { data: updated } = await api.patch(`/admin/recruitment/applications/${encodeURIComponent(id)}/decision`, { stage, status });
        set((state) => ({
          applicants: state.applicants.map((app) => String(app.id) === String(id) ? updated : app),
        }));
        return updated;
      },

      notifications: [
        { id: 'notif-1', title: 'System Notification', message: 'Hadiya Science And Technology Portal initialized successfully.', timestamp: '2026-11-23T08:00:00Z', read: false, type: 'system', priority: 'medium' },
        { id: 'notif-2', title: 'Payroll Run Generated', message: 'Processed Net Payroll batch amounting to ETB 62,542.', timestamp: '2026-11-23T09:15:00Z', read: false, type: 'payroll', priority: 'high' },
        { id: 'notif-3', title: 'Active Vacancy Postings', message: '5 active vacancies published to institutional careers page.', timestamp: '2026-11-23T10:20:00Z', read: true, type: 'recruitment', priority: 'low' },
      ],

      markNotificationAsRead: (id) => {
        set((state) => ({
          notifications: (state.notifications || []).map((n) => (n.id === id ? { ...n, read: true } : n)),
        }));
        syncAdminApi(`/notifications/${id}/read`, 'PUT');
      },

      setNotificationRead: async (id, read) => {
        const { data } = await api.put(`/admin/notifications/${encodeURIComponent(id)}/read`, { read });
        set((state) => ({ notifications: state.notifications.map((entry) => entry.id === id
          ? { ...entry, read: data.read } : entry) }));
      },

      markAllNotificationsAsRead: () => {
        set((state) => ({
          notifications: (state.notifications || []).map((n) => ({ ...n, read: true })),
        }));
        syncAdminApi('/notifications/mark-all-read', 'PUT');
      },

      deleteNotification: (id) => {
        set((state) => ({
          notifications: (state.notifications || []).filter((n) => n.id !== id),
        }));
        syncAdminApi(`/notifications/${id}`, 'DELETE');
      },

      settings: {
        organizationName: 'Hadiya Science And Technology',
        contactEmail: 'contact@hadiya.gov.et',
        workHoursPerDay: 8,
        standardCheckInTime: '08:30',
        standardCheckOutTime: '17:00',
        lateGracePeriodMinutes: 15,
        currencySymbol: 'ETB',
        enableEmailAlerts: true,
        enableSmsAlerts: false,
      },
      updateSettings: (newSettings) => {
        set((state) => ({ settings: { ...state.settings, ...newSettings } }));
        syncAdminApi('/settings', 'PUT', newSettings);
      },
      saveCompanyProfile: async (changes) => {
        const { data: updated } = await api.put('/admin/settings', changes);
        set((state) => ({ settings: { ...state.settings, ...updated } }));
      },

      hydrateFromBackend: async () => {
        const snapshot = get();
        const user = snapshot.adminUser;
        if (!user || hydratingUser === user) return;
        hydratingUser = user;
        const request = (path) => fetch(`${ADMIN_API_BASE}${path}`, {
          credentials: 'include',
          signal: AbortSignal.timeout(12000),
        });
        try {
          const [
            deptRes,
            empRes,
            leaveRes,
            jobRes,
            appRes,
            annRes,
            docRes,
            srvRes,
            repRes,
            notifRes,
            gradeRes,
            leaveSetRes,
            rewRes,
            disRes,
            carRes,
            setRes,
            attRes,
            payrollRes,
          ] = await Promise.allSettled([
            request('/departments'),
            request('/employees'),
            request('/leave/requests'),
            request('/recruitment/jobs'),
            request('/recruitment/applications'),
            request('/communications/announcements'),
            request('/communications/documents'),
            request('/communications/services'),
            request('/communications/reports'),
            request('/notifications'),
            request('/grades'),
            request('/leave/settings'),
            request('/growth/rewards'),
            request('/growth/discipline'),
            request('/growth/career'),
            request('/settings'),
            request('/attendance/logs'),
            request('/payroll/runs'),
          ]);

          if (get().adminUser !== user) return;
          if (deptRes.status === 'fulfilled' && deptRes.value.status === 401) {
            get().setAdminUser(null);
            return;
          }
          const updates = {};
          if (deptRes.status === 'fulfilled' && deptRes.value.ok) {
            const j = await deptRes.value.json();
            if (Array.isArray(j.data)) updates.departments = j.data;
          }
          if (empRes.status === 'fulfilled' && empRes.value.ok) {
            const j = await empRes.value.json();
            if (Array.isArray(j.data?.employees)) updates.employees = j.data.employees;
          }
          if (leaveRes.status === 'fulfilled' && leaveRes.value.ok) {
            const j = await leaveRes.value.json();
            if (Array.isArray(j.data?.requests)) updates.leaveRequests = j.data.requests;
          }
          if (jobRes.status === 'fulfilled' && jobRes.value.ok) {
            const j = await jobRes.value.json();
            if (Array.isArray(j.data?.jobs)) updates.jobs = j.data.jobs;
          }
          if (appRes.status === 'fulfilled' && appRes.value.ok) {
            const j = await appRes.value.json();
            if (Array.isArray(j.data?.applications)) updates.applicants = j.data.applications;
            if (Array.isArray(j.data?.stages)) updates.applicantStages = j.data.stages;
          }
          if (annRes.status === 'fulfilled' && annRes.value.ok) {
            const j = await annRes.value.json();
            if (Array.isArray(j.data)) {
              updates.announcements = j.data.map((a) => ({
                ...a,
                message: a.message || a.content || '',
                author: a.author || a.postedBy || 'HR Management',
                audience: a.targetAudience || a.audience || 'EMPLOYEES',
              }));
            }
          }
          if (docRes.status === 'fulfilled' && docRes.value.ok) {
            const j = await docRes.value.json();
            if (Array.isArray(j.data)) updates.documents = j.data.map((doc) => ({
              ...doc,
              title: doc.title || doc.name,
              fileType: doc.fileType || doc.type,
              fileSize: doc.fileSize || doc.size,
            }));
          }
          if (srvRes.status === 'fulfilled' && srvRes.value.ok) {
            const j = await srvRes.value.json();
            if (Array.isArray(j.data)) updates.services = j.data;
          }
          if (repRes.status === 'fulfilled' && repRes.value.ok) {
            const j = await repRes.value.json();
            if (Array.isArray(j.data)) updates.reports = j.data;
          }
          if (notifRes.status === 'fulfilled' && notifRes.value.ok) {
            const j = await notifRes.value.json();
            if (Array.isArray(j.data)) {
              updates.notifications = j.data.map((n) => ({
                ...n,
                timestamp: n.timestamp || n.createdAt || new Date().toISOString(),
                category: n.category || (n.type ? n.type.toUpperCase() : 'SYSTEM'),
                date: n.date || (n.createdAt ? String(n.createdAt).slice(0, 16).replace('T', ' ') : ''),
              }));
            }
          }
          if (gradeRes.status === 'fulfilled' && gradeRes.value.ok) {
            const j = await gradeRes.value.json();
            if (Array.isArray(j.data)) updates.grades = j.data;
          }
          if (leaveSetRes.status === 'fulfilled' && leaveSetRes.value.ok) {
            const j = await leaveSetRes.value.json();
            if (j.data && typeof j.data === 'object') updates.leaveSettings = { ...get().leaveSettings, ...j.data };
          }
          if (rewRes.status === 'fulfilled' && rewRes.value.ok) {
            const j = await rewRes.value.json();
            if (Array.isArray(j.data) && j.data.length) updates.rewards = j.data;
          }
          if (disRes.status === 'fulfilled' && disRes.value.ok) {
            const j = await disRes.value.json();
            if (Array.isArray(j.data) && j.data.length) updates.disciplinaryActions = j.data;
          }
          if (carRes.status === 'fulfilled' && carRes.value.ok) {
            const j = await carRes.value.json();
            if (Array.isArray(j.data)) updates.careerMilestones = j.data;
          }
          if (setRes.status === 'fulfilled' && setRes.value.ok) {
            const j = await setRes.value.json();
            if (j.data && typeof j.data === 'object') updates.settings = { ...get().settings, ...j.data };
          }
          if (attRes.status === 'fulfilled' && attRes.value.ok) {
            const j = await attRes.value.json();
            if (Array.isArray(j.data?.logs)) updates.attendanceRecords = j.data.logs;
          }
          if (payrollRes.status === 'fulfilled' && payrollRes.value.ok) {
            const j = await payrollRes.value.json();
            if (Array.isArray(j.data)) updates.payrollRuns = j.data;
          }

          if (get().adminUser === user) {
            const dashboardReceived = ['departments', 'employees', 'leaveRequests', 'jobs', 'attendanceRecords', 'payrollRuns']
              .every((key) => Object.hasOwn(updates, key));
            const payrollReceived = Object.hasOwn(updates, 'payrollRuns');
            const current = get();
            // Do not replace a completed write with a snapshot fetched before that write.
            for (const key of Object.keys(updates)) {
              if (current[key] !== snapshot[key]) delete updates[key];
            }
            set({
              ...updates,
              dashboardStatus: refreshedStatus(current.dashboardStatus, dashboardReceived),
              payrollStatus: refreshedStatus(current.payrollStatus, payrollReceived),
            });
          }
        } catch {
          if (get().adminUser === user) {
            set((state) => ({
              dashboardStatus: refreshedStatus(state.dashboardStatus, false),
              payrollStatus: refreshedStatus(state.payrollStatus, false),
            }));
          }
        } finally {
          if (hydratingUser === user) hydratingUser = undefined;
        }
      },
    }),
    {
      name: 'hrms-admin-storage-v10',
      partialize: ({ adminUser, dashboardStatus, payrollStatus, payrollRuns, careerMilestones, documents, settings, ...state }) => ({
        ...state,
        settings: { ...settings, logoUrl: undefined },
      }),
      merge: (persisted, current) => ({
        ...current, ...persisted, adminUser: null,
        dashboardStatus: current.dashboardStatus, payrollStatus: current.payrollStatus,
        payrollRuns: current.payrollRuns, careerMilestones: current.careerMilestones, documents: current.documents,
      }),
    }
  )
);

export default useAdminStore;
