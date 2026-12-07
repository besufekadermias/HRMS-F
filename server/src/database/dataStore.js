import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { randomUUID } from 'node:crypto';
import { directoryRow, writeEmployeeChange } from './employeeTable.js';
import { countLeaveDays, dateInEastAfrica, getLeaveYear, isDateOnly, shiftDate } from '../utils/leaveDates.js';
import { isRequestId, isoTimestamp, normalizeReportLink, submissionError, validateRequestId } from '../utils/employeeSubmission.js';
import { applicationDecision, applicationProgress } from '../utils/applicationProgress.js';
import bcrypt from 'bcryptjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../../data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

// Initial seed data based on the client portal and department structure
const INITIAL_DATA = {
  vacancies: [
    {
      id: 'JOB-001',
      title: 'Senior Full Stack Software Engineer',
      departmentId: 11,
      department: 'Software Engineering',
      type: 'Full Time',
      level: 'Senior Professional',
      positions: 2,
      deadline: '2026-12-27',
      status: 'OPEN',
      description: 'Develop institutional software using Node.js, React, and MySQL. Collaborate with the IT team to improve public services.',
      requirements: [
        'Degree in Computer Science, Software Engineering, or related technical field.',
        'Proficiency in React, modern JavaScript, Node.js, and relational databases.',
        'Experience in designing responsive web applications and secure REST APIs.',
      ],
      postedAt: '2026-10-15',
    },
    {
      id: 'JOB-002',
      title: 'Network Infrastructure Administrator',
      departmentId: 3,
      department: 'Network & Infrastructure',
      type: 'Full Time',
      level: 'Associate Specialist',
      positions: 1,
      deadline: '2026-11-21',
      status: 'OPEN',
      description: 'Manage the regional network backbone, data center connections, and server infrastructure across zonal offices.',
      requirements: [
        'Degree or Advanced Diploma in Computer Networking, Telecommunications, or IT.',
        'Hands-on experience with Cisco / Mikrotik routers, switches, and VLAN routing.',
        'Familiarity with server virtualization and Linux system administration.',
      ],
      postedAt: '2026-10-18',
    },
    {
      id: 'JOB-003',
      title: 'Cybersecurity Officer',
      departmentId: 5,
      department: 'Cybersecurity & Quality Assurance',
      type: 'Full Time',
      level: 'Professional',
      positions: 1,
      deadline: '2026-10-20',
      status: 'OPEN',
      description: 'Implement security policies, vulnerability auditing, and incident response across public systems.',
      requirements: [
        'Degree in Cybersecurity, Information Security, or Computer Science.',
        'Understanding of OWASP vulnerabilities, network penetration testing, and firewall policies.',
        'Industry certifications (Security+, CEH, or equivalent) preferred.',
      ],
      postedAt: '2026-10-10',
    },
    {
      id: 'JOB-004',
      title: 'Full Stack Developer',
      departmentId: 11,
      department: 'Software Engineering',
      type: 'Full Time',
      level: 'Associate',
      positions: 2,
      deadline: '2026-10-28',
      status: 'OPEN',
      description: 'Build accessible web applications and maintain backend services and databases for department workflows.',
      requirements: [
        'BSc or Diploma in Computer Science, Information Technology, or relevant discipline.',
        'Demonstrated experience with HTML, CSS, modern JavaScript frameworks, and SQL.',
        'Strong problem-solving ability and team communication.',
      ],
      postedAt: '2026-10-14',
    },
    {
      id: 'JOB-005',
      title: 'Senior Software Engineer',
      departmentId: 11,
      department: 'Software Engineering',
      type: 'Full Time',
      level: 'Senior Professional',
      positions: 1,
      deadline: '2026-11-05',
      status: 'OPEN',
      description: 'Design, build, and maintain software systems. Support code reviews and mentor junior developers.',
      requirements: [
        '5+ years in production software engineering and system architecture.',
        'Expertise in scalable web architectures and secure API integrations.',
        'Commitment to clean code, testing, and documentation standards.',
      ],
      postedAt: '2026-10-01',
    },
  ],

  departments: [
    {
      id: '5',
      name: 'Cybersecurity & Quality Assurance',
      code: 'CQA',
      icon: 'ShieldCheck',
      description: 'Protecting regional public information systems, network defense, compliance audits, and data governance standards.',
      functions: [
        'Vulnerability assessments & continuous threat monitoring',
        'Civil service digital security compliance auditing',
        'Incident containment & computer emergency response',
        'Public data privacy & cybersecurity awareness',
      ],
      programmes: [
        'Zonal Critical Infrastructure Defense Initiative',
        'Secure E-Government Application Standard',
        'Cybersecurity Talent Apprenticeship',
      ],
    },
    {
      id: '4',
      name: 'Database & Cloud Administration',
      code: 'DCA',
      icon: 'Database',
      description: 'Managing enterprise data centers, cloud hosting platforms, high-availability public service registries, and disaster recovery.',
      functions: [
        'Relational and cloud database maintenance',
        'Disaster recovery planning & automated backups',
        'Data warehousing & analytics pipelines',
        'Citizen registry high-availability hosting',
      ],
      programmes: [
        'Regional Hybrid Cloud Migration Pilot',
        'Citizen Unified Data Exchange Platform',
        'Government Database Optimization Protocol',
      ],
    },
    {
      id: '1',
      name: 'Hadiya Science Information Technology',
      code: 'HSIT',
      icon: 'Building2',
      description: 'The executive IT backbone driving technological governance, institutional modernisation, research support, and woreda-level technical desks.',
      functions: [
        'Executive IT governance & strategic technology planning',
        'Institutional hardware & software licensing management',
        'Zonal and woreda connectivity infrastructure coordination',
        'Inter-departmental digital cooperation and technical advisory',
      ],
      programmes: [
        'Digital Hadiya Zonal Modernisation Roadmap',
        'Woreda Technology Enablement Centers',
        'Annual Science & Innovation Forum',
      ],
    },
    {
      id: '3',
      name: 'Network & Infrastructure',
      code: 'NET',
      icon: 'Wifi',
      description: 'Designing, operating, and expanding fiber-optic networks, wireless connectivity, and data communications across all zonal offices.',
      functions: [
        'Fiber-optic metropolitan area network (MAN) administration',
        'Public WiFi and government intranet connectivity',
        'Telecommunications and VoIP exchange management',
        'Network perimeter security & routing optimization',
      ],
      programmes: [
        'High-Speed Woreda Fiber Ring Project',
        'Public Service Center LAN Modernisation',
        'Resilient Power & Solar Backup for Telecom Hubs',
      ],
    },
    {
      id: '11',
      name: 'Software Engineering',
      code: 'SWE',
      icon: 'Code2',
      description: 'Developing high-impact digital public services, citizen-facing portals, administrative automation systems, and API integrations.',
      functions: [
        'Full-stack public web portal and mobile app development',
        'Modern automated workflow systems for zonal offices',
        'Secure REST & GraphQL API services development',
        'Continuous integration, deployment, and QA automation',
      ],
      programmes: [
        'E-Public Services Automation Programme',
        'Open Source Civil Technology Laboratory',
        'Regional Software Engineering Fellowship',
      ],
    },
  ],

  applications: [
    {
      id: 'HZ-1042',
      jobId: 'JOB-004',
      jobTitle: 'ICT & Digital Services Expert',
      fullName: 'Dawit Mengistu',
      nationalId: '234567',
      email: 'dawit.m@example.gov.et',
      phone: '+251 911 234 567',
      education: 'BSc / BA Degree',
      coverNote: 'Experienced in public digital service platforms and full-stack modernization.',
      appliedAt: '2026-10-28T09:30:00Z',
      status: 'Shortlisted for Written Exam',
      stage: 2,
      scheduledDate: 'Nov 18, 2026 at Zonal IT Hall',
      department: 'Software Engineering',
    },
    {
      id: 'HZ-2891',
      jobId: 'JOB-001',
      jobTitle: 'Research & Innovation Officer',
      fullName: 'Sara Haile',
      nationalId: '891024',
      email: 'sara.h@example.gov.et',
      phone: '+251 912 345 678',
      education: 'MSc / MA Degree',
      coverNote: 'Dedicated to technological research and public science projects.',
      appliedAt: '2026-10-15T11:00:00Z',
      status: 'Documents Verified / Under Final Review',
      stage: 1,
      scheduledDate: 'Reviewing academic credentials',
      department: 'Hadiya Science Information Technology',
    },
  ],

  news: [
    {
      id: 'ANN-001',
      title: 'Welcome to Hadiya Science & IT Department HRMS',
      category: 'Announcement',
      targetAudience: 'PUBLIC',
      date: '2026-10-22',
      author: 'Besufekad Ermias',
      excerpt: 'The department is pleased to launch our comprehensive HRMS portal for staff management, recruitment tracking, attendance, and payroll services.',
      content: [
        'The Hadiya Zone Science and Technology Department has officially unveiled its new integrated portal, consolidating citizen-facing services, civil service career registries, and real-time application screening.',
        'Citizens and candidates can now monitor application stages directly using authenticated reference numbers or national identifiers.',
      ],
      readTime: '2 min read',
    },
    {
      id: 'ANN-002',
      title: 'Mandatory Password Reset on First Login',
      category: 'Policy',
      date: '2026-10-22',
      author: 'Besufekad Ermias',
      excerpt: 'All employees logging in with initial HR-provided credentials must update their password immediately via the Employee Portal.',
      content: [
        'In line with regional cybersecurity directives, institutional credentials must be renewed upon initial system entry.',
        'Two-factor authentication and role-based access controls remain active across all operational directorates.',
      ],
      readTime: '1 min read',
    },
    {
      id: 'ANN-003',
      title: '2026 Q4 IT Positions Open for Application',
      category: 'Recruitment',
      targetAudience: 'PUBLIC',
      date: '2026-10-22',
      author: 'Besufekad Ermias',
      excerpt: 'Qualified applicants can view open positions and application details on our public website. Merit-based civil service evaluation applies to all listings.',
      content: [
        'The Department is expanding its technical workforce to support woreda-level digital infrastructure and citizen service portals.',
        'Applications are submitted online without login requirements to facilitate maximum inclusion and merit transparency.',
      ],
      readTime: '3 min read',
    },
    {
      id: 'NEWS-004',
      title: 'Hadiya Zone Launches Woreda Digital Connectivity Expansion',
      category: 'Press Release',
      targetAudience: 'PUBLIC',
      date: '2026-10-12',
      author: 'Zonal Communications',
      excerpt: 'High-speed fiber-optic deployment reaches 14 additional woreda administrative centers, accelerating paperless government workflow.',
      content: [
        'The infrastructure initiative connects primary schools, administrative councils, and health centers to the regional high-speed backbone.',
      ],
      readTime: '3 min read',
    },
  ],

  documents: [
    {
      id: 'DOC-001',
      name: 'Civil Service Employee Regulations & Code of Conduct',
      category: 'Policies',
      type: 'PDF',
      size: '2.4 MB',
      date: '2026-10-24',
      downloads: 1420,
      description: 'Official regulations and ethical standards governing civil servants in Hadiya Zone.',
      downloadUrl: '/downloads/DOC-001.pdf',
    },
    {
      id: 'DOC-002',
      name: 'Standard Job Application Supplementary Form',
      category: 'Forms',
      type: 'PDF',
      size: '850 KB',
      date: '2026-10-18',
      downloads: 980,
      description: 'Supplementary declaration form for civil service vacancy applicants.',
      downloadUrl: '/downloads/DOC-002.pdf',
    },
    {
      id: 'DOC-003',
      name: 'Citizen Service Delivery Charter 2026/2027',
      category: 'Charters',
      type: 'PDF',
      size: '1.9 MB',
      date: '2026-09-30',
      downloads: 2150,
      description: 'Timeframes, resolution SLAs, and public commitment metrics for all zonal services.',
      downloadUrl: '/downloads/DOC-003.pdf',
    },
    {
      id: 'DOC-004',
      name: 'Technology Innovation Grant Application Guidelines',
      category: 'Guidelines',
      type: 'PDF',
      size: '3.1 MB',
      date: '2026-09-15',
      downloads: 740,
      description: 'Eligibility criteria and review processes for research funding applicants.',
      downloadUrl: '/downloads/DOC-004.pdf',
    },
  ],

  services: [
    {
      id: 'SRV-001',
      name: 'Research Grant Application',
      category: 'Research',
      timeframe: '15 working days',
      description: 'Apply for government-funded research grants to support scientific studies, pilot projects, and innovation initiatives aligned with national development priorities.',
      requirements: [
        'Valid institutional affiliation or registered organisation',
        'Detailed research proposal with budget breakdown',
        'Ethical clearance certificate (if applicable)',
        'Curriculum vitae of principal investigator',
        'Two reference letters from academic peers',
      ],
      steps: [
        'Complete the online grant application form',
        'Upload all required supporting documents',
        'Submit application and receive reference number',
        'Await review notification within 15 working days',
      ],
    },
    {
      id: 'SRV-002',
      name: 'Digital Literacy Certification Program',
      category: 'Training',
      timeframe: '5 working days',
      description: 'Free public training program covering computer fundamentals, office software, internet safety, and foundational coding for students and jobseekers.',
      requirements: [
        'Resident of Hadiya Zone',
        'National ID / Kebele Identification Card',
        'Minimum age of 16 years',
      ],
      steps: [
        'Register online or at your local woreda tech center',
        'Attend scheduled orientation session',
        'Complete 4-week training modules',
        'Obtain certified digital literacy badge',
      ],
    },
    {
      id: 'SRV-003',
      name: 'Public ICT & Connectivity Help Desk',
      category: 'Public Service',
      timeframe: '24 hours',
      description: 'Technical assistance for citizens and public institutions encountering connectivity, digital portal, or hardware accessibility challenges.',
      requirements: [
        'Brief description of technical issue',
        'Location and contact telephone number',
      ],
      steps: [
        'Submit online ticket or contact department helpline',
        'Technician assigned within 4 hours',
        'Remote or on-site resolution provided',
      ],
    },
  ],

  employees: [],
  enquiries: [],
};

export function publicEmployee(employee) {
  if (!employee) return employee;
  const { password, temporaryPassword, passwordHash, ...profile } = employee;
  return profile;
}

export function matchesEmployeePassword(employee, password) {
  if (typeof password !== 'string') return false;
  return employee.passwordHash ? bcrypt.compareSync(password, employee.passwordHash) : Boolean(employee.password && employee.password === password);
}

function recentRecords(records, includedId) {
  records.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  const recent = records.slice(0, 200);
  if (includedId && !recent.some((record) => record.id === String(includedId))) {
    const included = records.find((record) => record.id === String(includedId));
    if (included) recent[recent.length - 1] = included;
  }
  return recent;
}

const employeeIdKey = (id) => String(id ?? '').toLowerCase();
const departmentNameKey = (name) => typeof name === 'string' ? name.trim().toLowerCase() : '';
const hasHeadRole = (employee) => employee.role === 'DEPARTMENT_HEAD' || employee.portalRole === 'Head of Department';
const belongsToDepartment = (employee, department) => {
  const name = departmentNameKey(employee.department);
  return name ? name === departmentNameKey(department.name)
    : employee.departmentId != null && String(employee.departmentId) === String(department.id);
};

class DataStore {
  constructor() {
    this.data = INITIAL_DATA;
    this.employeeWrites = Promise.resolve();
    this.init();
  }

  init() {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }

      if (fs.existsSync(STORE_PATH)) {
        const raw = fs.readFileSync(STORE_PATH, 'utf-8');
        this.data = JSON.parse(raw);
      } else {
        this.save();
      }
    } catch (err) {
      console.warn('[DataStore] Notice: running with in-memory storage fallback:', err.message);
    }
  }

  save(strict = false) {
    try {
      const temporary = `${STORE_PATH}.${process.pid}.tmp`;
      fs.writeFileSync(temporary, JSON.stringify(this.data, null, 2), 'utf-8');
      fs.renameSync(temporary, STORE_PATH);
    } catch (err) {
      if (strict) throw err;
      console.error('[DataStore] Save error:', err.message);
    }
  }

  saveWithNotification(collection, record, notification) {
    const previous = this.data;
    this.data = {
      ...previous,
      [collection]: [record, ...(previous[collection] || [])],
      notifications: [...(previous.notifications || [])],
    };
    try {
      this.addNotification(notification, true);
    } catch (error) {
      this.data = previous;
      throw error;
    }
    return record;
  }

  hashLegacyPasswords() {
    const previous = this.data;
    let changed = false;
    const hashed = rows => (rows || []).map(account => {
      if (!account.password && !account.temporaryPassword) return account;
      changed = true;
      const { password, temporaryPassword, ...profile } = account;
      return { ...profile, passwordHash: profile.passwordHash || bcrypt.hashSync(password || temporaryPassword, 12) };
    });
    const employees = hashed(previous.employees);
    if (!changed) return;
    this.data = { ...previous, employees };
    try {
      this.save(true);
    } catch (error) {
      this.data = previous;
      throw error;
    }
  }

  // Vacancies
  getVacancies(filters = {}) {
    let list = this.data.vacancies || [];
    const { q, department, status = 'OPEN' } = filters;

    if (status && status !== 'ALL') {
      list = list.filter((v) => v.status === status);
    }

    if (department && department !== 'All') {
      list = list.filter((v) => v.department === department);
    }

    if (q) {
      const term = q.toLowerCase();
      list = list.filter(
        (v) =>
          v.title.toLowerCase().includes(term) ||
          v.description.toLowerCase().includes(term) ||
          v.department.toLowerCase().includes(term)
      );
    }

    return list;
  }

  getVacancyById(id) {
    return (this.data.vacancies || []).find((v) => v.id === id);
  }

  getVacancyDepartments() {
    const list = this.data.vacancies || [];
    const set = new Set(list.map((v) => v.department).filter(Boolean));
    return ['All', ...Array.from(set)];
  }

  // Applications
  addApplication(application) {
    return this.saveWithNotification('applications', application, {
      title: 'New Job Application Received',
      message: `${application.fullName || 'Candidate'} applied for ${application.jobTitle || 'a civil service role'}.`,
      type: 'recruitment',
      category: 'RECRUITMENT',
      audience: 'ADMIN',
      link: '/recruitment/applicants',
    });
  }

  findApplication(refOrNationalId) {
    if (!refOrNationalId) return null;
    const key = String(refOrNationalId).trim();
    return this.getApplicationById(key) || this.getApplications().find(
      (application) => application.nationalId && String(application.nationalId).trim() === key,
    );
  }

  getAllApplications() {
    return this.data.applications || [];
  }

  getApplications() {
    return this.data.applications || [];
  }

  getApplicationById(id) {
    const key = String(id).trim().toUpperCase();
    return this.getApplications().find((application) => String(application.id).toUpperCase() === key);
  }

  // Departments
  getDepartments() {
    return this.data.departments || [];
  }

  getDepartmentById(id) {
    return (this.data.departments || []).find((d) => String(d.id) === String(id));
  }

  getDepartmentByName(name) {
    const key = departmentNameKey(name);
    if (!key) return undefined;
    const matches = this.getDepartments().filter((department) => departmentNameKey(department.name) === key);
    return matches.length === 1 ? matches[0] : undefined;
  }

  getDepartmentHead(department) {
    if (employeeIdKey(department.headId)) {
      const head = this.getEmployeeById(department.headId);
      return head && belongsToDepartment(head, department) ? head : undefined;
    }

    const heads = (this.data.employees || []).filter((employee) =>
      belongsToDepartment(employee, department) && hasHeadRole(employee)
    );
    return heads.length === 1 ? heads[0] : undefined;
  }

  getHeadDepartment(employee) {
    return this.getDepartments().find((department) =>
      belongsToDepartment(employee, department) &&
      employeeIdKey(this.getDepartmentHead(department)?.id) === employeeIdKey(employee.id)
    );
  }

  getDepartmentEmployees(department) {
    return (this.data.employees || []).filter((employee) => belongsToDepartment(employee, department)).map(publicEmployee);
  }

  // News
  getNews(filters = {}) {
    let list = this.data.news || [];
    const { q, category } = filters;

    if (category && category !== 'All') {
      list = list.filter((n) => n.category.toLowerCase() === category.toLowerCase());
    }

    if (q) {
      const term = q.toLowerCase();
      list = list.filter(
        (n) =>
          n.title.toLowerCase().includes(term) ||
          n.excerpt.toLowerCase().includes(term)
      );
    }

    return list;
  }

  getPublicNews(filters = {}) {
    return this.getNews(filters).filter((item) => item.targetAudience === 'PUBLIC');
  }

  getNewsById(id) {
    return (this.data.news || []).find((n) => n.id === id);
  }

  // Documents
  getDocuments(filters = {}) {
    let list = this.data.documents || [];
    const { q, category } = filters;

    if (category && category !== 'All') {
      list = list.filter((d) => d.category.toLowerCase() === category.toLowerCase());
    }

    if (q) {
      const term = q.toLowerCase();
      list = list.filter(
        (d) =>
          d.name.toLowerCase().includes(term) ||
          d.category.toLowerCase().includes(term)
      );
    }

    return list;
  }

  getDocumentById(id) {
    return (this.data.documents || []).find((d) => d.id === id);
  }

  incrementDocDownloads(id) {
    const doc = this.getDocumentById(id);
    if (doc) {
      doc.downloads = (doc.downloads || 0) + 1;
      this.save();
      return doc;
    }
    return null;
  }

  // Services
  getServices(filters = {}) {
    let list = this.data.services || [];
    const { q, category } = filters;

    if (category && category !== 'All') {
      list = list.filter((s) => s.category.toLowerCase() === category.toLowerCase());
    }

    if (q) {
      const term = q.toLowerCase();
      list = list.filter(
        (s) =>
          s.name.toLowerCase().includes(term) ||
          s.description.toLowerCase().includes(term)
      );
    }

    return list;
  }

  getServiceById(id) {
    return (this.data.services || []).find((s) => s.id === id);
  }

  // Enquiries
  addEnquiry(enquiry, notification) {
    return this.saveWithNotification('enquiries', enquiry, notification);
  }

  isDepartmentEnquiry(enquiry, department, headId) {
    if (enquiry.departmentId !== undefined) {
      return enquiry.departmentId !== null && String(enquiry.departmentId) === String(department.id);
    }

    // Older enquiries recorded the recipient and department name before storing department IDs.
    return employeeIdKey(enquiry.targetHeadId ?? enquiry.targetEmployeeId) === employeeIdKey(headId) &&
      this.getDepartmentByName(enquiry.department) === department;
  }

  getEnquiryByTicket(ticketId) {
    return (this.data.enquiries || []).find(
      (e) => e.ticketId && e.ticketId.toUpperCase() === ticketId.trim().toUpperCase()
    );
  }

  getEnquiries() {
    return this.data.enquiries || [];
  }

  updateEnquiryStatus(ticketId, status) {
    const enq = this.getEnquiryByTicket(ticketId);
    if (enq) {
      enq.status = status;
      this.save();
      return enq;
    }
    return null;
  }

  // --- ADMIN WORKFORCE: EMPLOYEES ---
  getEmployees(filters = {}) {
    let list = this.data.employees || [];
    const { q, department, status, grade } = filters;

    if (department && department !== 'All') {
      list = list.filter((e) => e.department?.toLowerCase() === department.toLowerCase());
    }
    if (status && status !== 'All') {
      list = list.filter((e) => e.status?.toLowerCase() === status.toLowerCase());
    }
    if (grade && grade !== 'All') {
      list = list.filter((e) => e.grade?.toLowerCase() === grade.toLowerCase());
    }
    if (q) {
      const term = q.toLowerCase();
      list = list.filter(
        (e) =>
          e.name?.toLowerCase().includes(term) ||
          e.id?.toLowerCase().includes(term) ||
          e.email?.toLowerCase().includes(term) ||
          e.department?.toLowerCase().includes(term)
      );
    }
    return list.map(publicEmployee);
  }

  getEmployeeById(id) {
    return (this.data.employees || []).find((e) => String(e.id).toLowerCase() === String(id).toLowerCase());
  }

  // Serialize roster mutations because the other HR modules share one JSON store.
  queueEmployeeWrite(work) {
    const result = this.employeeWrites.then(async () => {
      const pending = this.data.pendingEmployeeWrite;
      if (pending) {
        await writeEmployeeChange(pending, () => {}, true);
        delete this.data.pendingEmployeeWrite;
        this.save();
      }
      return work?.();
    });
    this.employeeWrites = result.catch(() => {});
    return result;
  }

  async persistRoster(action, rows, apply) {
    const change = { action, rows };
    if (action === 'insert' && rows.some((row) => this.getEmployeeById(row.id))) {
      throw Object.assign(new Error('This employee ID is already registered.'), { status: 409 });
    }
    await writeEmployeeChange(change, () => {
      // A restart between the file rename and SQL commit can replay this change.
      this.commitStoreChanges({ ...apply(), pendingEmployeeWrite: change });
    });
    delete this.data.pendingEmployeeWrite;
    this.save();
  }

  commitStoreChanges(changes) {
    const previous = this.data;
    this.data = { ...previous, ...changes };
    try {
      this.save(true);
    } catch (error) {
      this.data = previous;
      throw error;
    }
  }

  applyHeadChange(roster, departments, { target, headId = '', relinquishingId = headId, departmentName }) {
    const nextHead = employeeIdKey(headId);
    const relinquishing = employeeIdKey(relinquishingId);
    const changes = { employees: [], departments: [] };

    const nextDepartments = departments.map((dept) => {
      let nextId = dept.headId;
      if (dept === target) nextId = headId;
      else if (relinquishing && employeeIdKey(nextId) === relinquishing) nextId = '';
      if (nextId === dept.headId) return dept;
      changes.departments.push({ id: dept.id, headId: nextId });
      return { ...dept, headId: nextId };
    });

    if (target || departmentName) {
      const otherDepartmentHeads = new Set(nextDepartments.filter((dept) => dept.headId).map((dept) => employeeIdKey(dept.headId)));
      const previousHead = employeeIdKey(target?.headId);
      roster = roster.map((member) => {
        const id = employeeIdKey(member.id);
        const isNewHead = nextHead && id === nextHead;
        if (!isNewHead) {
          const belongs = target ? belongsToDepartment(member, target) : departmentNameKey(member.department) === departmentName;
          if (otherDepartmentHeads.has(id) || (id !== previousHead && !(belongs && hasHeadRole(member)))) return member;
        }
        const role = isNewHead ? 'DEPARTMENT_HEAD' : 'EMPLOYEE';
        const portalRole = isNewHead ? 'Head of Department' : 'Employee';
        if (member.role === role && member.portalRole === portalRole) return member;
        changes.employees.push({ id: member.id, role, portalRole });
        return { ...member, role, portalRole };
      });
    }

    return { roster, departments: nextDepartments, changes };
  }

  async saveEmployeeRoster(action, employee, headChange) {
    let leadershipChanges;
    await this.persistRoster(action, [directoryRow(employee)], () => {
      const employees = this.data.employees || [];
      const roster = action === 'insert'
        ? [employee, ...employees]
        : employees.map((member) => member.id === employee.id ? employee : member);
      if (!headChange) return { employees: roster };

      const departments = this.getDepartments();
      const departmentName = departmentNameKey(employee.department);
      const target = departmentName && departments.find((dept) => departmentNameKey(dept.name) === departmentName);
      const result = this.applyHeadChange(roster, departments, headChange === 'assign'
        ? { target, headId: employee.id, departmentName }
        : { relinquishingId: employee.id });
      if (result.changes.employees.length || result.changes.departments.length) {
        leadershipChanges = result.changes;
      }
      return { employees: result.roster, departments: result.departments };
    });
    return { employee, leadershipChanges };
  }

  addEmployee(empData) {
    const isHead = hasHeadRole(empData);
    const initialPassword = empData.password || empData.temporaryPassword || '';
    const newEmp = {
      id: String(empData.id || `HD-EMP-${Math.floor(1000 + Math.random() * 9000)}`),
      name: empData.name,
      email: empData.email,
      department: empData.department,
      grade: empData.grade || 'Grade II',
      basicSalary: Number(empData.basicSalary) || 11200,
      status: empData.status || 'Active',
      hiredDate: empData.hiredDate || new Date().toISOString().split('T')[0],
      qualification: empData.qualification || 'Degree',
      gender: empData.gender,
      birthDate: empData.birthDate,
      employmentType: empData.employmentType,
      role: isHead ? 'DEPARTMENT_HEAD' : (empData.role || 'EMPLOYEE'),
      portalRole: isHead ? 'Head of Department' : (empData.portalRole || 'Employee'),
      ...(initialPassword ? { passwordHash: bcrypt.hashSync(initialPassword, 10), mustChangePassword: Boolean(empData.temporaryPassword ?? empData.mustChangePassword) } : {}),
      createdAt: new Date().toISOString(),
    };
    return this.queueEmployeeWrite(() => this.saveEmployeeRoster('insert', newEmp, isHead ? 'assign' : undefined));
  }

  updateEmployee(id, empData) {
    return this.queueEmployeeWrite(() => this.saveEmployeeUpdate(id, empData));
  }

  async saveEmployeeUpdate(id, empData) {
    const emp = this.getEmployeeById(id);
    if (!emp) return null;
    const nextData = { ...empData, id: emp.id };
    delete nextData.passwordHash;
    delete nextData.password;
    if (nextData.temporaryPassword) {
      nextData.passwordHash = bcrypt.hashSync(nextData.temporaryPassword, 10);
      nextData.password = undefined;
      nextData.mustChangePassword = true;
      nextData.passwordChangedAt = new Date().toISOString();
    }
    nextData.temporaryPassword = undefined;
    if (nextData.portalRole) {
      nextData.role =
        nextData.portalRole === 'Head of Department' ? 'DEPARTMENT_HEAD' : 'EMPLOYEE';
    } else if (nextData.role === 'DEPARTMENT_HEAD') {
      nextData.portalRole = 'Head of Department';
    } else if (nextData.role && emp.portalRole === 'Head of Department') {
      nextData.portalRole = 'Employee';
    }
    const updated = { ...emp, ...nextData, updatedAt: new Date().toISOString() };
    const departmentChanged = departmentNameKey(emp.department) !== departmentNameKey(updated.department);
    const leadershipChanged = nextData.role || (departmentChanged && hasHeadRole(updated));
    const headChange = leadershipChanged ? (hasHeadRole(updated) ? 'assign' : 'clear') : undefined;
    return this.saveEmployeeRoster('update', updated, headChange);
  }

  deleteEmployee(id) {
    return this.queueEmployeeWrite(async () => {
      const employee = this.getEmployeeById(id);
      if (!employee) return false;
      await this.persistRoster('delete', [{ id: employee.id }], () => ({
        employees: this.data.employees.filter((e) => e !== employee),
      }));
      return true;
    });
  }

  importEmployees(empList = []) {
    const added = [];
    for (const item of empList) {
      if (item && item.name) {
        const emp = {
          id: String(item.id || `HD-IT-${Math.floor(100 + Math.random() * 900)}`),
          name: item.name,
          email: item.email || '',
          department: item.department || 'Hadiya Science Information Technology',
          grade: item.grade || 'Grade II (Associate)',
          basicSalary: Number(item.basicSalary) || 11200,
          status: item.status || 'Active',
          hiredDate: item.hiredDate || new Date().toISOString().split('T')[0],
          qualification: item.qualification || '',
        };
        added.push(emp);
      }
    }
    return this.queueEmployeeWrite(async () => {
      await this.persistRoster('insert', added.map(directoryRow), () => ({
        employees: [...(this.data.employees || []), ...added],
      }));
      return added;
    });
  }

  // --- ADMIN WORKFORCE: JOB GRADES ---
  getJobGrades() {
    return this.data.grades || [];
  }

  addJobGrade(gradeData) {
    if (!this.data.grades) this.data.grades = [];
    const newGrade = {
      id: gradeData.id || Date.now(),
      name: gradeData.name,
      salary: Number(gradeData.salary) || 0,
    };
    this.data.grades.push(newGrade);
    this.save();
    return newGrade;
  }

  updateJobGrade(id, gradeData) {
    const gr = (this.data.grades || []).find((g) => String(g.id) === String(id));
    if (!gr) return null;
    Object.assign(gr, gradeData);
    this.save();
    return gr;
  }

  deleteJobGrade(id) {
    const initialLen = (this.data.grades || []).length;
    this.data.grades = (this.data.grades || []).filter((g) => String(g.id) !== String(id));
    if (this.data.grades.length !== initialLen) {
      this.save();
      return true;
    }
    return false;
  }

  // --- ADMIN WORKFORCE: DEPARTMENTS CRUD ---
  addDepartment(deptData) {
    return this.queueEmployeeWrite(() => {
      const name = this.validateDepartmentName(deptData.name);
      if (String(deptData.headId ?? '')) {
        throw Object.assign(new Error('Assign employees to the new department before selecting a head.'), { status: 400 });
      }
      const newDept = {
        id: deptData.id || String(Date.now()),
        name,
        code: deptData.code || name.substring(0, 3).toUpperCase(),
        icon: deptData.icon || 'Building2',
        description: deptData.description || '',
        headId: '',
        status: deptData.status || 'Active',
        functions: deptData.functions || [],
        programmes: deptData.programmes || [],
      };
      this.commitStoreChanges({ departments: [...this.getDepartments(), newDept] });
      return newDept;
    });
  }

  updateDepartment(id, deptData) {
    return this.queueEmployeeWrite(() => this.saveDepartmentUpdate(id, deptData));
  }

  validateDepartmentName(name, previous) {
    const key = departmentNameKey(name);
    if (!key) throw Object.assign(new Error('Department name is required.'), { status: 400 });
    if (key !== departmentNameKey(previous?.name) && this.getDepartments().some((dept) => departmentNameKey(dept.name) === key)) {
      throw Object.assign(new Error('A department with this name already exists.'), { status: 409 });
    }
    return name.trim();
  }

  async saveDepartmentUpdate(id, deptData) {
    const previous = this.getDepartmentById(id);
    if (!previous) return null;

    const { headId: requestedHeadId, ...details } = deptData;
    const name = Object.hasOwn(details, 'name') ? this.validateDepartmentName(details.name, previous) : previous.name;
    const headId = String(requestedHeadId ?? '');
    const head = headId ? this.getEmployeeById(headId) : undefined;
    if (headId && (!head || !belongsToDepartment(head, previous))) {
      throw Object.assign(new Error('Select an employee assigned to this department.'), { status: 400 });
    }
    const setHead = requestedHeadId !== undefined;
    const department = { ...previous, ...details, name, id: previous.id, headId: setHead ? (head?.id ?? '') : previous.headId };
    const renamed = name !== previous.name;
    const rows = renamed ? this.getDepartmentEmployees(previous).map((employee) => directoryRow({ ...employee, department: name })) : [];
    let workforceChanges;

    const apply = () => {
      const roster = this.data.employees || [];
      const departments = this.getDepartments();
      const result = setHead
        ? this.applyHeadChange(roster, departments, { target: previous, headId: department.headId })
        : { roster, departments, changes: { employees: [], departments: [] } };
      const changes = new Map(result.changes.employees.map((employee) => [employee.id, employee]));
      const employees = renamed ? result.roster.map((employee) => {
        if (!belongsToDepartment(employee, previous)) return employee;
        changes.set(employee.id, { ...changes.get(employee.id), id: employee.id, department: name });
        return { ...employee, department: name };
      }) : result.roster;
      workforceChanges = { employees: [...changes.values()], departments: result.changes.departments };
      return { employees, departments: result.departments.map((dept) => dept.id === department.id ? department : dept) };
    };

    if (rows.length) await this.persistRoster('update', rows, apply);
    else this.commitStoreChanges(apply());
    return { department, workforceChanges };
  }

  deleteDepartment(id) {
    return this.queueEmployeeWrite(() => {
      const departments = this.getDepartments();
      const remaining = departments.filter((dept) => employeeIdKey(dept.id) !== employeeIdKey(id));
      if (remaining.length === departments.length) return false;
      this.commitStoreChanges({ departments: remaining });
      return true;
    });
  }

  // --- ADMIN OPERATIONS: ATTENDANCE ---
  getAttendanceLogs(filters = {}) {
    let list = this.data.attendance || [];
    const { date, employeeId, department } = filters;
    if (date) list = list.filter((a) => a.date === date);
    if (employeeId) list = list.filter((a) => a.employeeId === employeeId);
    if (department) list = list.filter((a) => a.department === department);
    return list;
  }

  getAttendanceOverview(date) {
    const records = this.getAttendanceLogs({ date });
    const totalEmployees = (this.data.employees || []).length;
    const present = records.filter((r) => r.status === 'Present').length;
    const late = records.filter((r) => r.status === 'Late').length;
    const absent = records.filter((r) => r.status === 'Absent').length;
    const onLeave = records.filter((r) => r.status === 'On Leave').length;

    return {
      date: date || new Date().toISOString().split('T')[0],
      totalEmployees,
      present,
      late,
      absent,
      onLeave,
      attendanceRate: totalEmployees > 0 ? Math.round(((present + late) / totalEmployees) * 100) : 0,
      records,
    };
  }

  getLateArrivals(date) {
    const records = this.getAttendanceLogs({ date });
    return records.filter((r) => r.status === 'Late');
  }

  recordAttendance(logData) {
    if (!this.data.attendance) this.data.attendance = [];
    const existing = this.data.attendance.find(
      (a) => a.employeeId === logData.employeeId && a.date === logData.date
    );
    if (existing) {
      Object.assign(existing, logData);
      this.save();
      return existing;
    }
    this.data.attendance.unshift(logData);
    this.save();
    return logData;
  }

  getAttendanceSettings() {
    const nested = this.data.settings?.attendanceSettings;
    const direct = this.data.attendanceSettings;
    const general = this.data.settings;
    return {
      startTime: direct?.startTime || nested?.startTime || general?.standardCheckInTime || '08:00',
      endTime: direct?.endTime || nested?.endTime || general?.standardCheckOutTime || '17:00',
      gracePeriod: String(direct?.gracePeriod ?? nested?.gracePeriod ?? general?.lateGracePeriodMinutes ?? '15'),
      allowedIps: direct?.allowedIps ?? nested?.allowedIps ?? '',
    };
  }

  updateAttendanceSettings(settings) {
    this.data.attendanceSettings = Object.assign(this.getAttendanceSettings(), settings);
    this.save();
    return this.data.attendanceSettings;
  }

  // --- ADMIN OPERATIONS: LEAVE ---
  getLeaveRequests(status) {
    let list = this.data.leaveRequests || [];
    if (status && status !== 'ALL') {
      list = list.filter((l) => l.status?.toUpperCase() === status.toUpperCase());
    }
    return list;
  }

  getLeaveRequestById(id) {
    return (this.data.leaveRequests || []).find((l) => String(l.id) === String(id));
  }

  addLeaveRequest(reqData) {
    const newReq = {
      id: reqData.id || `LV-${randomUUID()}`,
      employeeId: reqData.employeeId,
      employeeName: reqData.employeeName,
      department: reqData.department,
      startDate: reqData.startDate,
      endDate: reqData.endDate,
      daysRequested: Number(reqData.daysRequested) || 1,
      reason: reqData.reason || 'Annual leave',
      dayCounting: reqData.dayCounting || null,
      clientRequestId: reqData.clientRequestId || null,
      status: 'PENDING',
      requestedAt: new Date().toISOString(),
    };
    return this.saveWithNotification('leaveRequests', newReq, {
      title: 'New Leave Request Awaiting Action',
      message: `${newReq.employeeName || 'An employee'} (${newReq.employeeId}) requested ${newReq.daysRequested} days leave.`,
      type: 'leave',
      category: 'LEAVE',
      audience: 'ADMIN',
      link: '/leave/requests',
    });
  }

  updateLeaveStatus(id, status, decisionReason = '') {
    const req = this.getLeaveRequestById(id);
    if (!req) return null;
    req.status = status.toUpperCase();
    req.decisionReason = decisionReason;
    req.decisionDate = new Date().toISOString().split('T')[0];
    this.addNotification({
      title: `Leave Request ${req.status === 'APPROVED' ? 'Approved' : 'Updated'}`,
      message: `${req.employeeName || 'Employee'} leave request ${req.id} (${req.daysRequested} days) was ${req.status.toLowerCase()}.`,
      type: 'leave',
      category: 'LEAVE',
      audience: 'EMPLOYEE',
      targetEmployeeId: req.employeeId,
      link: '/leave',
    });
    this.save();
    return req;
  }

  getLeaveSettings() {
    return this.data.leaveSettings || {
      defaultEntitlement: '90',
      maxBalance: '90',
      dayCounting: 'calendar',
      noticeDays: '0',
      requireRejectionReason: true,
    };
  }

  updateLeaveSettings(settings) {
    this.data.leaveSettings = Object.assign(this.getLeaveSettings(), settings);
    this.save();
    return this.data.leaveSettings;
  }

  // --- ADMIN OPERATIONS: PAYROLL ---
  getPayrollRuns() {
    return this.data.payrollRuns || [];
  }

  getPayrollRunById(id) {
    return (this.data.payrollRuns || []).find((p) => p.id === id);
  }

  getPayrollDeductions(month) {
    const policy = this.getPayrollPolicy();
    return this.data.payrollDeductions?.[month] ?? [
      { id: 'statutory-tax', type: 'incomeTax', name: 'Income Tax', kind: 'automatic',
        description: 'Progressive ERCA civil servant income tax bands', appliesTo: 'all', active: true },
      { id: 'statutory-pension', type: 'pension', name: 'Pension Contribution', kind: 'percent',
        value: Number(policy.pensionRate), description: 'Employee civil service pension contribution', appliesTo: 'all', active: true },
    ];
  }

  savePayrollDeductions(month, deductions) {
    const previous = this.data;
    this.data = {
      ...previous,
      payrollDeductions: { ...previous.payrollDeductions, [month]: deductions },
      payrollRuns: (previous.payrollRuns || []).map((run) => run.month === month ? { ...run, deductionsChanged: true } : run),
    };
    try {
      this.save(true);
    } catch (error) {
      this.data = previous;
      throw error;
    }
  }

  generatePayrollRun(month, preparedBy = 'Admin') {
    if (!this.data.payrollRuns) this.data.payrollRuns = [];
    const employees = this.getEmployees({ status: 'Active' });
    const policy = this.getPayrollPolicy();
    const deductions = this.getPayrollDeductions(month).filter((deduction) => deduction.active);

    const calculateTax = (gross) => {
      for (const band of policy.taxBands) {
        if (band.upTo === null || gross <= band.upTo) {
          return Math.max(0, Math.round((gross * band.rate) / 100 - band.offset));
        }
      }
      return 0;
    };

    const rows = employees.map((emp) => {
      const gross = emp.basicSalary || 11200;
      const applied = deductions.filter((deduction) => deduction.appliesTo === 'all' ||
        deduction.employeeIds.includes(String(emp.id)));
      const amount = (deduction) => {
        if (!deduction) return 0;
        if (deduction.kind === 'automatic') return calculateTax(gross);
        return deduction.kind === 'percent' ? Math.round(gross * deduction.value / 100) : deduction.value;
      };
      const incomeTax = amount(applied.find((deduction) => deduction.type === 'incomeTax'));
      const pension = amount(applied.find((deduction) => deduction.type === 'pension'));
      const deductionItems = applied.filter((deduction) => !deduction.type).map((deduction) => ({
        id: deduction.id, name: deduction.name, amount: amount(deduction),
      }));
      const otherDeductions = Math.round(deductionItems.reduce((sum, item) => sum + item.amount, 0) * 100) / 100;
      const employerPension = Math.round((gross * policy.employerPensionRate) / 100);
      const net = Math.round((gross - incomeTax - pension - otherDeductions) * 100) / 100;
      if (net < 0) throw Object.assign(new Error(`Deductions exceed gross pay for employee ${emp.id}.`), { status: 422 });

      return {
        employeeId: emp.id,
        employeeName: emp.name,
        department: emp.department,
        gross,
        incomeTax,
        pension,
        employerPension,
        otherDeductions,
        deductionItems,
        net,
      };
    });

    const totalGross = rows.reduce((acc, r) => acc + r.gross, 0);
    const totalNet = rows.reduce((acc, r) => acc + r.net, 0);

    const newRun = {
      id: `PR-${month}`,
      month,
      status: 'DRAFT',
      generatedAt: new Date().toISOString(),
      preparedBy,
      totalGross,
      totalNet,
      rows,
      policy,
    };

    // Remove existing run for this month if in DRAFT
    this.data.payrollRuns = this.data.payrollRuns.filter((p) => p.month !== month);
    this.data.payrollRuns.unshift(newRun);
    this.addNotification({
      title: `Monthly Payroll Generated (${month})`,
      message: `Payroll for ${month} has been generated for ${rows.length} employees.`,
      type: 'payroll',
      category: 'PAYROLL',
      audience: 'ADMIN',
      link: '/payroll',
    });
    this.save();
    return newRun;
  }

  forwardPayrollRun(id) {
    const run = this.getPayrollRunById(id);
    if (!run) return null;
    const previous = this.data;
    const forwarded = { ...run, status: 'FORWARDED_TO_FINANCE', forwardedAt: new Date().toISOString() };
    this.data = {
      ...previous,
      payrollRuns: previous.payrollRuns.map((item) => item.id === id ? forwarded : item),
      notifications: [...this.getNotifications()],
    };
    try {
      this.addNotification({
        title: `Payroll Forwarded to Finance (${run.month})`,
        message: `Payroll run ${run.month} was marked as forwarded to Finance.`,
        type: 'payroll',
        category: 'PAYROLL',
        audience: 'ALL',
        link: '/payroll',
      }, true);
    } catch (error) {
      this.data = previous;
      throw error;
    }
    return forwarded;
  }

  getPayrollPolicy() {
    return this.data.payrollPolicy || {
      incomeTaxStatus: 'active',
      pensionStatus: 'active',
      name: 'Ethiopian Civil Service Payroll Standard',
      pensionRate: 7,
      employerPensionRate: 11,
      taxBands: [
        { upTo: 600, rate: 0, offset: 0 },
        { upTo: 1650, rate: 10, offset: 60 },
        { upTo: 3200, rate: 15, offset: 142.5 },
        { upTo: 5250, rate: 20, offset: 302.5 },
        { upTo: 7800, rate: 25, offset: 565 },
        { upTo: 10900, rate: 30, offset: 955 },
        { upTo: null, rate: 35, offset: 1500 },
      ],
    };
  }

  updatePayrollPolicy(policy) {
    this.data.payrollPolicy = Object.assign(this.getPayrollPolicy(), policy);
    this.save();
    return this.data.payrollPolicy;
  }

  // --- ADMIN GROWTH: REWARDS & DISCIPLINE ---
  getRewards() {
    return this.data.rewards || [];
  }

  addReward(rewardData) {
    if (!this.data.rewards) this.data.rewards = [];
    const title = rewardData.awardTitle || rewardData.title || 'Institutional Award';
    const category = rewardData.category || 'Professional Achievement';
    const dateGranted = rewardData.dateGranted || rewardData.date || new Date().toISOString().split('T')[0];
    const citation = rewardData.citation || rewardData.description || '';
    const newReward = {
      id: rewardData.id || `RW-${Math.floor(100 + Math.random() * 900)}`,
      employeeId: rewardData.employeeId,
      employeeName: rewardData.employeeName || 'Employee',
      department: rewardData.department || '',
      awardTitle: title,
      title,
      category,
      dateGranted,
      date: dateGranted,
      citation,
      description: citation,
    };
    this.data.rewards.unshift(newReward);
    this.addNotification({
      title: `Award & Recognition: ${title}`,
      message: `${newReward.employeeName} was recognized with "${title}" (${category}).`,
      type: 'reward',
      category: 'REWARDS',
      audience: 'ALL',
      link: '/rewards',
    });
    this.save();
    return newReward;
  }

  deleteReward(id) {
    const initialLen = (this.data.rewards || []).length;
    this.data.rewards = (this.data.rewards || []).filter((r) => r.id !== id);
    if (this.data.rewards.length !== initialLen) {
      this.save();
      return true;
    }
    return false;
  }

  getDiscipline() {
    return this.data.discipline || [];
  }

  addDiscipline(disData) {
    if (!this.data.discipline) this.data.discipline = [];
    const offence = disData.offence || disData.violation || 'Compliance violation';
    const penaltyType = disData.penaltyType || disData.sanction || 'Warning';
    const actionDate = disData.actionDate || disData.date || new Date().toISOString().split('T')[0];
    const notes = disData.notes || disData.description || '';
    const newDis = {
      id: disData.id || `DIS-${Math.floor(100 + Math.random() * 900)}`,
      employeeId: disData.employeeId,
      employeeName: disData.employeeName || 'Employee',
      department: disData.department || '',
      offence,
      violation: offence,
      penaltyType,
      sanction: penaltyType,
      actionDate,
      date: actionDate,
      notes,
      description: notes,
      status: disData.status || 'Active',
    };
    this.data.discipline.unshift(newDis);
    this.addNotification({
      title: `Disciplinary Notice: ${penaltyType}`,
      message: `${newDis.employeeName} (${newDis.employeeId || 'Staff'}) received a ${penaltyType}: ${offence}.`,
      type: 'discipline',
      category: 'DISCIPLINE',
      audience: 'ALL',
      link: '/notifications',
    });
    this.save();
    return newDis;
  }

  deleteDiscipline(id) {
    const initialLen = (this.data.discipline || []).length;
    this.data.discipline = (this.data.discipline || []).filter((d) => d.id !== id);
    if (this.data.discipline.length !== initialLen) {
      this.save();
      return true;
    }
    return false;
  }

  getCareerRecords(employeeId) {
    let list = this.data.careerRecords || [];
    if (employeeId) list = list.filter((record) => String(record.employeeId) === String(employeeId));
    return list;
  }

  addCareerRecord(careerData) {
    if (!this.data.careerRecords) this.data.careerRecords = [];
    const newRec = {
      ...careerData,
      id: careerData.id || `CAR-${randomUUID()}`,
      effectiveDate: careerData.effectiveDate || new Date().toISOString().split('T')[0],
    };
    this.data.careerRecords.unshift(newRec);
    this.addNotification({
      title: 'Career Milestone Recorded',
      message: `${newRec.employeeName || 'Employee'} has a career milestone effective ${newRec.effectiveDate}.`,
      type: 'career',
      category: 'CAREER',
      audience: 'ALL',
      link: '/milestones',
    });
    this.save();
    return newRec;
  }

  // --- ADMIN COMMUNICATIONS: REPORTS ---
  getReports() {
    return this.data.reports || [];
  }

  addReport(reportData) {
    const now = new Date().toISOString();
    const newRep = {
      id: reportData.id || `REP-${randomUUID()}`,
      employeeId: reportData.employeeId ? String(reportData.employeeId) : undefined,
      submittedBy: reportData.submittedBy || 'Employee',
      submittedRole: reportData.submittedRole,
      title: reportData.title,
      content: reportData.content || '',
      attachmentUrl: reportData.attachmentUrl || '',
      clientRequestId: reportData.clientRequestId || null,
      category: reportData.category || 'General',
      date: reportData.date || now.split('T')[0],
      createdAt: reportData.createdAt || now,
      generatedAt: now.split('T')[0],
      format: reportData.format || 'PDF / XLSX',
      summary: reportData.summary || reportData.content || '',
    };
    return this.saveWithNotification('reports', newRep, {
      title: 'New Work Report Submitted',
      message: `${newRep.title} was submitted to HR management.`,
      type: 'system',
      category: 'REPORT',
      audience: 'ADMIN',
      link: '/reports',
    });
  }

  // --- RECRUITMENT DECISION & VACANCY SYNC ---
  updateApplicationDecision(id, { stageKey, scheduledDate, notes }) {
    const app = this.getApplicationById(id);
    if (!app) return null;

    const now = new Date().toISOString();
    const decision = stageKey ? applicationDecision(app, stageKey) : {};
    const updated = {
      ...app,
      ...decision,
      ...(scheduledDate !== undefined && { scheduledDate }),
      ...(notes !== undefined && { notes }),
      updatedAt: now,
    };
    const before = applicationProgress(app);
    const after = applicationProgress(updated);
    if (before.key !== after.key || before.index !== after.index) updated.stageChangedAt = now;
    else if (before.key !== 'received' && !app.stageChangedAt) updated.stageChangedAt = app.updatedAt || app.appliedAt || app.appliedDate;
    this.commitStoreChanges({ applications: this.getApplications().map((application) => application === app ? updated : application) });
    return updated;
  }

  saveVacancy(jobData) {
    if (!this.data.vacancies) this.data.vacancies = [];
    const existingIndex = this.data.vacancies.findIndex((v) => v.id === jobData.id);

    if (existingIndex >= 0) {
      this.data.vacancies[existingIndex] = {
        ...this.data.vacancies[existingIndex],
        ...jobData,
        updatedAt: new Date().toISOString(),
      };
      this.save();
      return this.data.vacancies[existingIndex];
    } else {
      const newJob = {
        id: jobData.id || `JOB-${Math.floor(100 + Math.random() * 900)}`,
        title: jobData.title,
        department: jobData.department,
        departmentId: jobData.departmentId || 11,
        type: jobData.type || 'Full Time',
        level: jobData.level || 'Mid-level',
        positions: Number(jobData.positions) || 1,
        deadline: jobData.deadline || '2026-12-31',
        status: jobData.status || 'OPEN',
        description: jobData.description || '',
        requirements: jobData.requirements || [],
        postedAt: new Date().toISOString().split('T')[0],
      };
      this.data.vacancies.unshift(newJob);
      this.addNotification({
        title: `New Vacancy: ${newJob.title}`,
        message: `${newJob.title} (${newJob.department}) is now open for applications until ${newJob.deadline}.`,
        type: 'recruitment',
        category: 'RECRUITMENT',
        audience: 'ALL',
        link: '/careers',
      });
      this.save();
      return newJob;
    }
  }

  toggleVacancyStatus(id) {
    const vac = this.getVacancyById(id);
    if (!vac) return null;
    vac.status = vac.status === 'OPEN' ? 'CLOSED' : 'OPEN';
    this.save();
    return vac;
  }

  deleteVacancy(id) {
    const initialLen = (this.data.vacancies || []).length;
    this.data.vacancies = (this.data.vacancies || []).filter((v) => v.id !== id);
    if (this.data.vacancies.length !== initialLen) {
      this.save();
      return true;
    }
    return false;
  }

  // --- ANNOUNCEMENT, DOCUMENT, SERVICE MUTATIONS (SHARED WITH CLIENT) ---
  saveAnnouncement(annData) {
    const contentString = typeof annData.content === 'string'
      ? annData.content
      : (Array.isArray(annData.content) ? annData.content.join('\n\n') : (annData.excerpt || ''));
    const contentArray = Array.isArray(annData.content)
      ? annData.content
      : [contentString];

    const newAnn = {
      id: annData.id || `ANN-${randomUUID()}`,
      title: annData.title,
      category: annData.category || 'Announcement',
      targetAudience: annData.targetAudience || 'EMPLOYEES',
      date: annData.date || new Date().toISOString().split('T')[0],
      createdAt: new Date().toISOString(),
      author: annData.postedBy || annData.author || 'Besufekad Ermias',
      postedBy: annData.postedBy || annData.author || 'Besufekad Ermias',
      excerpt: contentString.slice(0, 160),
      content: contentArray,
      readTime: annData.readTime || '2 min read',
    };
    return this.saveWithNotification('news', newAnn, {
      title: `Announcement: ${newAnn.title}`,
      message: newAnn.excerpt || 'New official announcement published by HR Management.',
      type: 'announcement',
      category: 'ANNOUNCEMENT',
      audience: newAnn.targetAudience === 'DEPARTMENT_HEAD' ? 'DEPARTMENT_HEAD' : 'EMPLOYEE',
      link: '/news',
    });
  }

  deleteAnnouncement(id) {
    const news = this.data.news || [];
    const remaining = news.filter((item) => String(item.id) !== String(id));
    if (remaining.length === news.length) return false;
    this.commitStoreChanges({ news: remaining });
    return true;
  }

  saveDocument(docData) {
    if (!this.data.documents) this.data.documents = [];
    const newDoc = {
      id: docData.id || `DOC-${Math.floor(100 + Math.random() * 900)}`,
      name: docData.name || docData.title,
      title: docData.title || docData.name,
      category: docData.category || 'Guidelines',
      audience: docData.audience || 'Public & Staff',
      type: docData.type || docData.fileType || 'PDF',
      fileType: docData.fileType || docData.type || 'PDF',
      size: docData.size || docData.fileSize || '1.8 MB',
      fileSize: docData.fileSize || docData.size || '1.8 MB',
      fileName: docData.fileName || '',
      fileDataUrl: docData.fileDataUrl || '',
      date: docData.date || new Date().toISOString().split('T')[0],
      downloads: Number(docData.downloads) || 0,
      description: docData.description || 'Certified governance document.',
      downloadUrl: docData.downloadUrl || `/downloads/${docData.id}.pdf`,
    };
    this.data.documents.unshift(newDoc);
    this.save();
    return newDoc;
  }

  deleteDocument(id) {
    const initialLen = (this.data.documents || []).length;
    this.data.documents = (this.data.documents || []).filter((d) => d.id !== id);
    if (this.data.documents.length !== initialLen) {
      this.save();
      return true;
    }
    return false;
  }

  saveService(srvData) {
    if (!this.data.services) this.data.services = [];
    const existingIndex = this.data.services.findIndex((s) => s.id === srvData.id);
    if (existingIndex >= 0) {
      this.data.services[existingIndex] = {
        ...this.data.services[existingIndex],
        ...srvData,
      };
      this.save();
      return this.data.services[existingIndex];
    } else {
      const newSrv = {
        id: srvData.id || `SRV-${Math.floor(100 + Math.random() * 900)}`,
        name: srvData.name || srvData.title,
        category: srvData.category || 'Public Service',
        timeframe: srvData.timeframe || '3-5 working days',
        description: srvData.description || '',
        requirements: srvData.requirements || ['Standard identification'],
        steps: srvData.steps || ['Visit the zonal service desk or apply online'],
      };
      this.data.services.unshift(newSrv);
      this.save();
      return newSrv;
    }
  }

  deleteService(id) {
    const initialLen = (this.data.services || []).length;
    this.data.services = (this.data.services || []).filter((s) => s.id !== id);
    if (this.data.services.length !== initialLen) {
      this.save();
      return true;
    }
    return false;
  }

  // --- ADMIN DASHBOARD SUMMARY ---
  getAdminDashboardSummary() {
    const totalEmployees = (this.data.employees || []).length;
    const activeDepartments = (this.data.departments || []).length;
    const openPositions = (this.data.vacancies || []).filter((v) => v.status === 'OPEN').length;
    const totalApplications = (this.data.applications || []).length;
    const pendingLeaves = (this.data.leaveRequests || []).filter((l) => l.status === 'PENDING').length;
    const latestPayroll = (this.data.payrollRuns || [])[0];
    const attendanceToday = this.getAttendanceOverview();

    return {
      totalEmployees,
      activeDepartments,
      openPositions,
      totalApplications,
      pendingLeaves,
      monthlyPayroll: latestPayroll ? latestPayroll.totalGross : 94900,
      presentToday: attendanceToday.present,
      attendanceRate: attendanceToday.attendanceRate,
      recentApplications: (this.data.applications || []).slice(0, 5),
      recentAnnouncements: (this.data.news || []).slice(0, 3),
      departmentSummary: (this.data.departments || []).map((d) => ({
        id: d.id,
        name: d.name,
        code: d.code,
        employeeCount: (this.data.employees || []).filter((e) => e.department === d.name).length,
      })),
    };
  }

  // Summary Overview
  getOverview() {
    const openVacancies = (this.data.vacancies || []).filter((v) => v.status === 'OPEN').length;
    const deptsCount = (this.data.departments || []).length;
    const servicesCount = (this.data.services || []).length;
    const docsCount = (this.data.documents || []).length;
    const latestNews = this.getPublicNews()[0];

    return {
      openVacancies,
      departments: deptsCount,
      services: servicesCount,
      documents: docsCount,
      coverageArea: '24 Woredas',
      latestUpdate: latestNews ? latestNews.title : 'All public services operational',
    };
  }

  // --- NOTIFICATIONS ---
  getNotifications() {
    if (!this.data.notifications) {
      this.data.notifications = [
        {
          id: 'NOTIF-001',
          title: 'Leave Request Pending Review',
          message: 'Dr. Taye Belay submitted an Annual Leave request for 10 days.',
          type: 'info',
          createdAt: new Date().toISOString(),
          read: false,
          link: '#/leave',
        },
        {
          id: 'NOTIF-002',
          title: 'Monthly Payroll Cycle Active',
          message: 'Q4 Payroll generation cycle is available for review.',
          type: 'reminder',
          createdAt: new Date(Date.now() - 3600000 * 5).toISOString(),
          read: false,
          link: '#/payroll',
        },
        {
          id: 'NOTIF-003',
          title: 'New Candidate Application',
          message: 'Application received for Senior Full Stack Software Engineer (JOB-001).',
          type: 'success',
          createdAt: new Date(Date.now() - 3600000 * 24).toISOString(),
          read: true,
          link: '#/recruitment/applications',
        },
      ];
      this.save();
    }
    return this.data.notifications;
  }

  addNotification(notifData, strict = false) {
    const list = this.getNotifications();
    const now = new Date().toISOString();
    const newNotif = {
      id: notifData.id || `NOTIF-${String(Date.now()).slice(-4)}`,
      title: notifData.title || 'System Notification',
      message: notifData.message || '',
      type: notifData.type || 'info',
      category: notifData.category || 'SYSTEM',
      audience: notifData.audience || 'ALL',
      ...(notifData.targetEmployeeId ? { targetEmployeeId: String(notifData.targetEmployeeId) } : {}),
      ...(notifData.department ? { department: notifData.department } : {}),
      ...(notifData.departmentId != null ? { departmentId: String(notifData.departmentId) } : {}),
      ...(notifData.ticketId ? { ticketId: notifData.ticketId } : {}),
      timestamp: now,
      createdAt: now,
      read: false,
      link: notifData.link || '',
    };
    list.unshift(newNotif);
    this.data.notifications = list;
    this.save(strict);
    return newNotif;
  }

  markNotificationRead(id, read = true, canRead = () => true) {
    const list = this.getNotifications();
    const notif = list.find((n) => n.id === id && canRead(n));
    if (notif) {
      const previous = notif.read;
      notif.read = read;
      try {
        this.save(true);
      } catch (error) {
        notif.read = previous;
        throw error;
      }
      return notif;
    }
    return null;
  }

  markAllNotificationsRead() {
    const list = this.getNotifications();
    list.forEach((n) => { n.read = true; });
    this.save();
    return list;
  }

  deleteNotification(id) {
    const list = this.getNotifications();
    const index = list.findIndex((n) => n.id === id);
    if (index !== -1) {
      const deleted = list.splice(index, 1);
      this.save();
      return deleted[0];
    }
    return null;
  }

  // --- GENERAL SETTINGS ---
  getSettings() {
    return this.data.settings || {
      organizationName: 'Hadiya Zone Science & Technology Department',
      shortName: 'Hadiya S&T',
      regionalState: 'Central Ethiopia Regional State',
      zonalCapital: 'Hossana',
      email: 'contact@hadiyast.gov.et',
      helpline: '+251 46 555 1234',
      workingHours: 'Monday - Friday (8:30 AM - 5:30 PM)',
      fiscalCalendar: 'Ethiopian Calendar (EC)',
      currency: 'ETB (Ethiopian Birr)',
      notificationsEnabled: true,
      emailAlerts: true,
      attendanceIpVerification: true,
      portalVersion: '2.0.0',
    };
  }

  updateSettings(settings) {
    const updated = { ...this.getSettings(), ...settings };
    this.commitStoreChanges({ settings: updated });
    return updated;
  }

  // --- EMPLOYEE PORTAL DATA METHODS ---
  findEmployeeUser(identifier, password) {
    if (!identifier) return null;
    const cleanId = String(identifier).trim().toLowerCase();
    const emp = (this.data.employees || []).find((e) =>
      String(e.id).toLowerCase() === cleanId ||
      String(e.email || '').toLowerCase() === cleanId ||
      String(e.name || '').toLowerCase() === cleanId
    );
    if (!emp) return null;
    if (!matchesEmployeePassword(emp, password)) return null;
    return this.mapToEmployeeUser(emp);
  }

  mapToEmployeeUser(emp) {
    const isHead = hasHeadRole(emp) || (this.data.departments || []).some((d) => String(d.headId) === String(emp.id));
    return {
      id: String(emp.id),
      fullName: emp.name || 'Tedwodros Kifle',
      login: emp.email || emp.login || String(emp.id),
      role: isHead ? 'DEPARTMENT_HEAD' : (emp.role || 'EMPLOYEE'),
      department: emp.department || 'Cybersecurity & Quality Assurance',
      employeeId: String(emp.id),
      serialNumber: String(emp.id),
      mustChangePassword: Boolean(emp.mustChangePassword),
      passwordChangedAt: emp.passwordChangedAt || '2026-01-15T08:00:00.000Z',
      grade: emp.grade || 'Grade II (Associate)',
      baseSalary: emp.basicSalary ? Number(emp.basicSalary) : 11200,
      employmentStatus: emp.status || 'Active',
      employmentType: emp.employmentType || 'Permanent / Full-Time',
    };
  }

  updateEmployeePassword(employeeId, newPassword) {
    const emp = (this.data.employees || []).find((e) => String(e.id) === String(employeeId));
    if (emp) {
      emp.passwordHash = bcrypt.hashSync(newPassword, 10);
      delete emp.password;
      delete emp.temporaryPassword;
      emp.mustChangePassword = false;
      emp.passwordChangedAt = new Date().toISOString();
      this.save();
      return this.mapToEmployeeUser(emp);
    }
    return null;
  }

  getEmployeeProfile(employeeId = 'T2323') {
    const emp = (this.data.employees || []).find((e) => String(e.id) === String(employeeId)) || {
      id: 'T2323',
      name: 'Tedwodros Kifle',
      email: 'tiblet',
      qualification: 'BSc in Computer Science',
      department: 'Cybersecurity & Quality Assurance',
      grade: 'Grade II (Associate)',
      basicSalary: 11200,
      status: 'Active',
      hiredDate: '2026-10-24',
    };

    return {
      user: this.mapToEmployeeUser(emp),
      profile: {
        qualification: emp.qualification || 'BSc in Computer Science',
        gender: emp.gender || 'Male',
        birthDate: emp.birthDate || '1992-05-14',
        hiredDate: emp.hiredDate || '2026-10-24',
        photoUrl: emp.photoUrl || null,
      },
    };
  }

  getEmployeeDashboard(employeeId = 'T2323') {
    const emp = (this.data.employees || []).find((e) => String(e.id) === String(employeeId)) || {
      id: 'T2323',
      name: 'Tedwodros Kifle',
      email: 'tiblet',
      department: 'Cybersecurity & Quality Assurance',
      grade: 'Grade II (Associate)',
      basicSalary: 11200,
      status: 'Active',
    };
    const user = this.mapToEmployeeUser(emp);
    const attendance = this.getEmployeeAttendance(employeeId);
    const leaveData = this.getEmployeeLeave(employeeId);
    const announcements = (this.data.news || []).slice(0, 10).map((n) => ({
      id: String(n.id),
      title: n.title,
      content: Array.isArray(n.content) ? n.content.join('\n\n') : (n.content || n.excerpt || ''),
      createdAt: n.date ? `${n.date}T08:00:00.000Z` : new Date().toISOString(),
    }));

    return {
      user,
      attendance,
      leaveBalance: leaveData.balance ? leaveData.balance.remaining : 24,
      announcements,
    };
  }

  getEmployeeAttendance(employeeId = 'T2323') {
    const today = new Date().toISOString().slice(0, 10);
    const nowIso = new Date().toISOString();
    const existing = (this.data.attendance || []).find(
      (a) => String(a.employeeId) === String(employeeId) && a.date === today
    );

    const settings = this.getAttendanceSettings();
    const schedule = {
      startTime: settings.startTime || '08:00',
      endTime: settings.endTime || '17:00',
      gracePeriod: String(settings.gracePeriod ?? '15'),
    };

    let record = null;
    let canCheckIn = true;
    let canCheckOut = false;

    if (existing) {
      record = {
        id: String(existing.id || `ATT-${today}-${employeeId}`),
        date: today,
        checkIn: existing.checkIn || null,
        checkOut: existing.checkOut || null,
        checkInIp: existing.checkInIp || '127.0.0.1',
        checkOutIp: existing.checkOutIp || null,
        checkInVerification: existing.checkInVerification || (existing.checkIn ? 'VERIFIED' : null),
        checkOutVerification: existing.checkOutVerification || (existing.checkOut ? 'VERIFIED' : null),
        status: existing.status || (existing.checkIn ? 'PRESENT' : 'ABSENT'),
      };
      if (record.checkIn && !record.checkOut) {
        canCheckIn = false;
        canCheckOut = true;
      } else if (record.checkIn && record.checkOut) {
        canCheckIn = false;
        canCheckOut = false;
      }
    }

    return {
      date: today,
      serverTime: nowIso,
      timeZone: 'Africa/Addis_Ababa',
      schedule,
      ipAddress: '127.0.0.1',
      ipAuthorized: true,
      configured: true,
      record,
      checkoutAt: `${today}T${schedule.endTime}:00.000Z`,
      code: null,
      message: record?.checkOut
        ? 'Workday completed. Check-out recorded.'
        : record?.checkIn
          ? 'Checked in. Active duty on portal.'
          : 'Awaiting shift check-in.',
      canCheckIn,
      canCheckOut,
    };
  }

  recordEmployeeAttendanceAction(employeeId = 'T2323', action = 'check-in', ip = '127.0.0.1') {
    const today = new Date().toISOString().slice(0, 10);
    const nowIso = new Date().toISOString();
    if (!this.data.attendance) this.data.attendance = [];

    let entry = this.data.attendance.find(
      (a) => String(a.employeeId) === String(employeeId) && a.date === today
    );

    if (action === 'check-in') {
      if (!entry) {
        entry = {
          id: `ATT-${today}-${employeeId}`,
          employeeId: String(employeeId),
          date: today,
          checkIn: nowIso,
          checkOut: null,
          checkInIp: ip,
          checkOutIp: null,
          checkInVerification: 'VERIFIED',
          checkOutVerification: null,
          status: 'PRESENT',
        };
        this.data.attendance.unshift(entry);
      } else {
        entry.checkIn = entry.checkIn || nowIso;
        entry.checkInIp = ip;
        entry.checkInVerification = 'VERIFIED';
        entry.status = 'PRESENT';
      }
    } else if (action === 'check-out') {
      if (!entry) {
        entry = {
          id: `ATT-${today}-${employeeId}`,
          employeeId: String(employeeId),
          date: today,
          checkIn: new Date(Date.now() - 3600000 * 8).toISOString(),
          checkOut: nowIso,
          checkInIp: ip,
          checkOutIp: ip,
          checkInVerification: 'VERIFIED',
          checkOutVerification: 'VERIFIED',
          status: 'PRESENT',
        };
        this.data.attendance.unshift(entry);
      } else {
        entry.checkOut = nowIso;
        entry.checkOutIp = ip;
        entry.checkOutVerification = 'VERIFIED';
      }
    }
    this.save();
    return this.getEmployeeAttendance(employeeId);
  }

  getEmployeeAttendanceHistory(employeeId = 'T2323', limit = 30) {
    const isoRegex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;
    const toIso = (val, dateStr, fallbackTime) => {
      if (!val) return null;
      if (isoRegex.test(String(val))) return String(val);
      const parsed = Date.parse(`${dateStr}T${fallbackTime}Z`);
      return Number.isNaN(parsed) ? null : new Date(parsed).toISOString();
    };
    const normVerif = (val, hasTime) => {
      if (!hasTime) return null;
      const up = String(val || '').toUpperCase();
      return ['VERIFIED', 'UNVERIFIED', 'UNAVAILABLE'].includes(up) ? up : 'VERIFIED';
    };
    const normStatus = (val, hasCheckIn) => {
      const up = String(val || '').toUpperCase().replace(/\s+/g, '_');
      if (['PRESENT', 'LATE', 'ABSENT', 'ON_LEAVE'].includes(up)) return up;
      return hasCheckIn ? 'PRESENT' : 'ABSENT';
    };

    const list = (this.data.attendance || []).filter(
      (a) => String(a.employeeId) === String(employeeId)
    );
    const records = list.slice(0, limit).map((a) => {
      const checkIn = toIso(a.checkIn, a.date, '08:15:00');
      const checkOut = toIso(a.checkOut, a.date, '17:05:00');
      return {
        id: String(a.id || `ATT-${a.date}-${employeeId}`),
        date: a.date,
        checkIn,
        checkOut,
        checkInIp: a.checkInIp || null,
        checkOutIp: a.checkOutIp || null,
        checkInVerification: normVerif(a.checkInVerification, Boolean(checkIn)),
        checkOutVerification: normVerif(a.checkOutVerification, Boolean(checkOut)),
        status: normStatus(a.status, Boolean(checkIn)),
      };
    });

    return {
      employeeId: String(employeeId),
      timeZone: 'Africa/Addis_Ababa',
      records,
    };
  }

  getDepartmentContext(employeeId = '2121') {
    const head = (this.data.employees || []).find((e) => String(e.id) === String(employeeId));
    const deptByHead = (this.data.departments || []).find((d) => String(d.headId) === String(employeeId));
    const deptName = deptByHead?.name || head?.department || 'Cybersecurity & Quality Assurance';
    const deptObj =
      deptByHead ||
      (this.data.departments || []).find((d) => d.name === deptName) || {
        id: head?.departmentId || 1,
        name: deptName,
      };

    const team = (this.data.employees || [])
      .filter((employee) => belongsToDepartment(employee, deptObj))
      .map((e) => {
        const mapped = this.mapToEmployeeUser(e);
        return {
          id: mapped.id,
          fullName: mapped.fullName,
          serialNumber: mapped.serialNumber,
          email: e.email || '',
          role: mapped.role,
          employmentStatus: mapped.employmentStatus,
          grade: mapped.grade,
        };
      });

    const teamIds = new Set(team.map((m) => String(m.id)));
    const records = (this.data.attendance || [])
      .filter((a) => teamIds.has(String(a.employeeId)))
      .slice(0, 100)
      .map((a) => ({
        id: String(a.id || `ATT-${a.date}-${a.employeeId}`),
        employeeId: String(a.employeeId),
        date: String(a.date || '').slice(0, 10),
        checkIn: a.checkIn || null,
        checkOut: a.checkOut || null,
        checkInVerification: a.checkInVerification || (a.checkIn ? 'VERIFIED' : null),
        checkOutVerification: a.checkOutVerification || (a.checkOut ? 'VERIFIED' : null),
        status: String(a.status || (a.checkIn ? 'PRESENT' : 'ABSENT')).toUpperCase().replace(/\s+/g, '_'),
      }));

    return {
      department: { id: String(deptObj.id), name: deptObj.name },
      timeZone: 'Africa/Addis_Ababa',
      employees: team,
      records,
    };
  }

  getDepartmentEmployeeOptions(employeeId = '2121') {
    const ctx = this.getDepartmentContext(employeeId);
    const grades = (this.data.grades || []).map((g) => ({
      id: String(g.id),
      name: g.name,
      salary: Number(g.salary || 0),
    }));
    return {
      department: ctx.department,
      canCreateEmployee: grades.length > 0,
      grades,
    };
  }

  async createDepartmentEmployee(headEmployeeId, payload) {
    const ctx = this.getDepartmentContext(headEmployeeId);
    const grades = this.data.grades || [];
    const selectedGrade = grades.find((g) => String(g.id) === String(payload.gradeId) || g.name === payload.grade);
    const { employee: created } = await this.addEmployee({
      id: payload.serialNumber || payload.id,
      name: payload.fullName,
      email: payload.email,
      phone: payload.phone || '',
      gender: payload.gender || 'Male',
      qualification: payload.qualification || '',
      department: ctx.department.name,
      departmentId: ctx.department.id,
      grade: selectedGrade?.name || payload.grade || 'Grade II (Associate)',
      basicSalary: selectedGrade ? Number(selectedGrade.salary) : 11200,
      employmentType: payload.employmentType || 'Permanent',
      portalRole: 'Employee',
      status: 'Active',
      temporaryPassword: payload.temporaryPassword,
      mustChangePassword: true,
    });
    return this.mapToEmployeeUser(created);
  }

  getEmployeeLeave(employeeId = 'T2323', includedRequestId) {
    const today = dateInEastAfrica(Date.now());
    const period = getLeaveYear(today);
    const policy = this.getLeaveSettings();
    const maxBalance = Number(policy.maxBalance);
    const defaultEntitlement = Number(policy.defaultEntitlement);
    const noticeDays = Number(policy.noticeDays);
    const maximum = Number.isInteger(maxBalance) && maxBalance >= 1 && maxBalance <= 90 ? maxBalance : 90;
    const entitlement = Number.isInteger(defaultEntitlement) && defaultEntitlement >= 1
      ? Math.min(defaultEntitlement, maximum)
      : maximum;
    const settings = {
      defaultEntitlement: String(entitlement),
      maxBalance: String(maximum),
      noticeDays: Number.isInteger(noticeDays) && noticeDays >= 0 && noticeDays <= 365 ? String(noticeDays) : '0',
      dayCounting: policy.dayCounting === 'weekdays' ? 'weekdays' : 'calendar',
      requireRejectionReason: policy.requireRejectionReason !== false,
    };

    const requests = [];
    const seenIds = new Set();
    for (const leave of this.data.leaveRequests || []) {
      if (String(leave.employeeId) !== String(employeeId)) continue;
      const id = String(leave.id ?? '');
      const status = String(leave.status || 'PENDING').toUpperCase();
      const windowDays = countLeaveDays(leave.startDate, leave.endDate);
      if (!isRequestId(id) || seenIds.has(id) || !windowDays || !['PENDING', 'APPROVED', 'REJECTED'].includes(status)) continue;

      const storedDays = Number(leave.daysRequested);
      const daysRequested = Number.isInteger(storedDays) && storedDays > 0 && storedDays <= windowDays
        ? storedDays
        : windowDays;
      const mode = ['calendar', 'weekdays'].includes(leave.dayCounting) ? leave.dayCounting : null;
      const dayCounting = mode && countLeaveDays(leave.startDate, leave.endDate, mode) === daysRequested ? mode : null;
      requests.push({
        id,
        employeeId: String(employeeId),
        startDate: leave.startDate,
        endDate: leave.endDate,
        daysRequested,
        dayCounting,
        reason: String(leave.reason || '').slice(0, 1000),
        status,
        createdAt: isoTimestamp(leave.requestedAt),
        decidedAt: isoTimestamp(leave.decisionDate),
        decisionNote: String(leave.decisionReason || '').slice(0, 1000),
        clientRequestId: isRequestId(leave.clientRequestId) ? leave.clientRequestId : null,
      });
      seenIds.add(id);
    }

    const used = requests
      .filter((request) => request.status === 'APPROVED' && request.startDate >= period.start && request.startDate <= period.end)
      .reduce((sum, request) => sum + request.daysRequested, 0);
    const accrued = Math.max(entitlement, used);
    return {
      employeeId: String(employeeId),
      today,
      timeZone: 'Africa/Addis_Ababa',
      period,
      settings,
      balance: { employeeId: String(employeeId), yearStart: period.start, accrued, used, remaining: accrued - used },
      requests: recentRecords(requests, includedRequestId),
      canRequest: true,
      message: null,
    };
  }

  submitEmployeeLeaveRequest(employeeId = 'T2323', leaveData) {
    const { startDate, endDate } = leaveData ?? {};
    const reason = typeof leaveData?.reason === 'string' ? leaveData.reason.trim() : '';
    if (!isDateOnly(startDate) || !isDateOnly(endDate)) throw submissionError('Choose valid start and end dates.');
    if (endDate < startDate) throw submissionError('End date must be on or after the start date.');
    if (!reason || reason.length > 1000) throw submissionError('Enter a leave reason of 1 to 1,000 characters.');

    const clientRequestId = validateRequestId(leaveData.clientRequestId);
    const employeeRequests = (this.data.leaveRequests || []).filter((request) => String(request.employeeId) === String(employeeId));
    const existing = clientRequestId && employeeRequests.find((request) => request.clientRequestId === clientRequestId);
    if (existing) {
      if (existing.startDate !== startDate || existing.endDate !== endDate || existing.reason !== reason) {
        throw submissionError('This request key was already used for a different leave request.', 409);
      }
      return { ...this.getEmployeeLeave(employeeId, existing.id), submittedRequestId: String(existing.id) };
    }

    const { today, settings } = this.getEmployeeLeave(employeeId);
    const daysRequested = countLeaveDays(startDate, endDate, settings.dayCounting);
    if (!daysRequested) throw submissionError('Choose a leave window with at least one chargeable day.');
    if (daysRequested > Number(settings.maxBalance)) {
      throw submissionError(`A request cannot exceed ${settings.maxBalance} chargeable days.`);
    }
    if (endDate > getLeaveYear(startDate).end) {
      throw submissionError('Submit a separate request for each Ethiopian leave year.');
    }
    if (startDate < shiftDate(today, Number(settings.noticeDays))) {
      throw submissionError(`The start date must be at least ${settings.noticeDays} days from today.`);
    }
    if (employeeRequests.some((request) =>
      ['PENDING', 'APPROVED'].includes(String(request.status || 'PENDING').toUpperCase()) &&
      countLeaveDays(request.startDate, request.endDate) > 0 &&
      request.startDate <= endDate && request.endDate >= startDate)) {
      throw submissionError('These dates overlap an existing pending or approved request.', 409);
    }

    const employee = this.getEmployeeById(employeeId);
    const created = this.addLeaveRequest({
      employeeId: String(employeeId),
      employeeName: employee?.name,
      department: employee?.department,
      startDate,
      endDate,
      daysRequested,
      dayCounting: settings.dayCounting,
      reason,
      clientRequestId,
    });
    return { ...this.getEmployeeLeave(employeeId, created.id), submittedRequestId: created.id };
  }

  getEmployeePayroll(employeeId = 'T2323') {
    const employee = this.getEmployeeById(employeeId);
    const records = [];
    const seenMonths = new Set();
    const runs = [...this.getPayrollRuns()].sort((a, b) =>
      String(b.month).localeCompare(String(a.month)) ||
      String(b.forwardedAt || b.generatedAt || '').localeCompare(String(a.forwardedAt || a.generatedAt || '')));

    for (const run of runs) {
      const status = String(run.status).toUpperCase();
      if (!['FORWARDED_TO_FINANCE', 'FORWARDED', 'PAID'].includes(status) || seenMonths.has(run.month)) continue;
      const row = run.rows?.find((item) => String(item.employeeId) === String(employeeId));
      if (!row) continue;
      const otherDeductions = Number(row.otherDeductions ?? 0);
      const deductionItems = row.deductionItems?.length
        ? row.deductionItems.map(({ id, name, amount }) => ({ id: String(id), name, amount: Number(amount) }))
        : otherDeductions > 0
          ? [{ id: 'other-deductions', name: 'Other deductions', amount: otherDeductions }]
          : [];

      records.push({
        id: `PAY-${run.id || run.month}-${employeeId}`,
        month: run.month,
        status: status === 'FORWARDED' ? 'FORWARDED_TO_FINANCE' : status,
        employee: {
          id: String(employeeId),
          serialNumber: String(employeeId),
          fullName: row.employeeName || employee?.name || String(employeeId),
          department: row.department || employee?.department || '',
        },
        gross: Number(row.gross),
        incomeTax: Number(row.incomeTax),
        pension: Number(row.pension),
        employerPension: Number(row.employerPension ?? 0),
        otherDeductions,
        net: Number(row.net),
        incomeTaxLabel: 'Employment Income Tax',
        pensionLabel: 'Employee Pension Contribution',
        deductionItems,
        generatedAt: isoTimestamp(run.generatedAt),
        forwardedAt: isoTimestamp(run.forwardedAt),
        canDownload: true,
      });
      seenMonths.add(run.month);
    }

    return { employeeId: String(employeeId), records: records.slice(0, 120) };
  }

  getEmployeePayslip(employeeId = 'T2323', runId) {
    const payroll = this.getEmployeePayroll(employeeId);
    const record = payroll.records.find((item) => item.id === runId || item.month === runId);
    return record ? { employeeId: payroll.employeeId, record } : null;
  }

  getEmployeeCareer(employeeId = 'T2323') {
    const ownerId = String(employeeId);
    const today = dateInEastAfrica(Date.now());
    const records = this.getCareerRecords(ownerId)
      .map((record) => ({
        id: String(record.id),
        employeeId: ownerId,
        milestoneType: (record.milestoneType || record.eventType || '').trim().toUpperCase().replace(/\s+/g, '_'),
        effectiveDate: record.effectiveDate,
        status: record.status || (record.effectiveDate > today ? 'NEEDS_REVIEW' : 'HISTORICAL'),
        previousGradeName: record.previousGradeName ?? record.previousGrade ?? '',
        newGradeName: record.newGradeName ?? record.newGrade ?? '',
        previousSalary: record.previousSalary ?? null,
        newSalary: record.newSalary ?? null,
        description: record.description ?? '',
        reviewReason: record.reviewReason ?? '',
      }))
      .sort((a, b) => String(b.effectiveDate).localeCompare(String(a.effectiveDate)) || a.id.localeCompare(b.id))
      .slice(0, 200);

    return { employeeId: ownerId, today, timeZone: 'Africa/Addis_Ababa', records };
  }

  getEmployeeRewards(employeeId = 'T2323') {
    const list = (this.data.rewards || []).filter(
      (r) => String(r.employeeId) === String(employeeId)
    );
    const records = list.length > 0 ? list.map((r) => ({
      id: String(r.id),
      employeeId: String(employeeId),
      title: r.title,
      category: ['EXCELLENCE', 'INNOVATION', 'LONG_SERVICE', 'PUNCTUALITY'].includes(r.category)
        ? r.category
        : 'EXCELLENCE',
      awardDate: r.awardDate || (r.date ? r.date.slice(0, 10) : '2026-09-15'),
      description: r.description || '',
    })) : [
      {
        id: 'REW-001',
        employeeId: String(employeeId),
        title: 'Outstanding Technical Dedication Award',
        category: 'EXCELLENCE',
        awardDate: '2026-09-15',
        description: 'Awarded for extraordinary dedication to securing department networks.',
      },
      {
        id: 'REW-002',
        employeeId: String(employeeId),
        title: 'Flawless Punctuality Honor',
        category: 'PUNCTUALITY',
        awardDate: '2026-05-20',
        description: 'Recognized for 100% on-time attendance during Q1 and Q2.',
      },
    ];

    return {
      employeeId: String(employeeId),
      records,
    };
  }

  getEmployeeReports(employeeId = 'T2323', includedReportId) {
    const records = [];
    const seenIds = new Set();
    for (const report of this.data.reports || []) {
      if (String(report.employeeId) !== String(employeeId)) continue;
      const id = String(report.id ?? '');
      const title = typeof report.title === 'string' ? report.title.trim() : '';
      const content = typeof report.content === 'string' ? report.content.trim() : '';
      const createdAt = isoTimestamp(report.createdAt);
      const date = createdAt ? dateInEastAfrica(createdAt) : report.date;
      if (!isRequestId(id) || seenIds.has(id) || !isDateOnly(date) || !title || !content) continue;
      records.push({
        id,
        employeeId: String(employeeId),
        submittedByUserId: String(employeeId),
        submittedBy: (String(report.submittedBy || '').trim() || 'Employee').slice(0, 200),
        submittedRole: report.submittedRole === 'DEPARTMENT_HEAD' ? 'DEPARTMENT_HEAD' : 'EMPLOYEE',
        category: 'EMPLOYEE_SUBMISSION',
        date,
        createdAt,
        title: title.slice(0, 150),
        content: content.slice(0, 5000),
        attachmentUrl: normalizeReportLink(String(report.attachmentUrl || '').trim()),
        clientRequestId: isRequestId(report.clientRequestId) ? report.clientRequestId : null,
      });
      seenIds.add(id);
    }

    return {
      employeeId: String(employeeId),
      userId: String(employeeId),
      canSubmit: true,
      message: '',
      records: recentRecords(records, includedReportId),
    };
  }

  submitEmployeeReport(employeeId = 'T2323', reportData) {
    const title = typeof reportData?.title === 'string' ? reportData.title.trim() : '';
    const content = typeof reportData?.content === 'string' ? reportData.content.trim() : '';
    if (!title || title.length > 150) throw submissionError('Enter a report title of 1 to 150 characters.');
    if (!content || content.length > 5000) throw submissionError('Enter report content of 1 to 5,000 characters.');

    const providedLink = reportData.attachmentUrl ?? '';
    const attachmentUrl = typeof providedLink === 'string' ? normalizeReportLink(providedLink.trim()) : '';
    if (typeof providedLink !== 'string' || (providedLink.trim() && !attachmentUrl)) {
      throw submissionError('Use an HTTP or HTTPS attachment link up to 255 characters without sign-in details.');
    }

    const clientRequestId = validateRequestId(reportData.clientRequestId);
    const existing = clientRequestId && (this.data.reports || []).find((report) =>
      String(report.employeeId) === String(employeeId) && report.clientRequestId === clientRequestId);
    if (existing) {
      if (String(existing.title || '').trim() !== title || String(existing.content || '').trim() !== content ||
        normalizeReportLink(String(existing.attachmentUrl || '').trim()) !== attachmentUrl) {
        throw submissionError('This request key was already used for a different report.', 409);
      }
      return { ...this.getEmployeeReports(employeeId, existing.id), submittedReportId: String(existing.id) };
    }

    const employee = this.getEmployeeById(employeeId);
    const createdAt = new Date().toISOString();
    const created = this.addReport({
      employeeId: String(employeeId),
      submittedBy: employee?.name,
      submittedRole: employee && this.mapToEmployeeUser(employee).role,
      title,
      content,
      attachmentUrl,
      clientRequestId,
      date: dateInEastAfrica(createdAt),
      createdAt,
    });
    return { ...this.getEmployeeReports(employeeId, created.id), submittedReportId: created.id };
  }
}

export const dataStore = new DataStore();

