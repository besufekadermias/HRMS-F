-- ====================================================================
-- HADIYA ZONE SCIENCE & TECHNOLOGY DEPARTMENT HRMS DATABASE SCHEMA
-- Database: hrms_hadiya_db
-- Character Set: utf8mb4 / Collation: utf8mb4_unicode_ci
-- ====================================================================

-- NOTE: Database creation and USE are handled by the migration script
-- using the DB_NAME from .env, so we skip those here.

-- 1. Executive Directorates
CREATE TABLE IF NOT EXISTS `departments` (
  `id` VARCHAR(50) PRIMARY KEY,
  `name` VARCHAR(150) NOT NULL UNIQUE,
  `code` VARCHAR(20) NOT NULL,
  `icon` VARCHAR(50) DEFAULT 'Building2',
  `description` TEXT,
  `head_id` VARCHAR(50) DEFAULT NULL,
  `status` VARCHAR(20) DEFAULT 'Active',
  `functions` JSON DEFAULT NULL,
  `programmes` JSON DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Job Grades & Civil Service Salary Scales
CREATE TABLE IF NOT EXISTS `job_grades` (
  `id` VARCHAR(50) PRIMARY KEY,
  `name` VARCHAR(100) NOT NULL UNIQUE,
  `salary` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Employees (Staff Workforce)
CREATE TABLE IF NOT EXISTS `employees` (
  `id` VARCHAR(50) PRIMARY KEY,
  `name` VARCHAR(150) NOT NULL,
  `email` VARCHAR(150) NOT NULL UNIQUE,
  `department` VARCHAR(150) NOT NULL,
  `grade` VARCHAR(100) NOT NULL,
  `basic_salary` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  `status` ENUM('Active', 'On Leave', 'Inactive', 'Onboarding') DEFAULT 'Active',
  `hired_date` DATE NOT NULL,
  `qualification` VARCHAR(200) DEFAULT '',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Attendance Records
CREATE TABLE IF NOT EXISTS `attendance` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `employee_id` VARCHAR(50) NOT NULL,
  `employee_name` VARCHAR(150),
  `department` VARCHAR(150),
  `date` DATE NOT NULL,
  `status` ENUM('Present', 'Late', 'Absent', 'On Leave') NOT NULL DEFAULT 'Present',
  `check_in` DATETIME DEFAULT NULL,
  `check_out` DATETIME DEFAULT NULL,
  `late_minutes` INT DEFAULT 0,
  `check_in_ip` VARCHAR(50) DEFAULT NULL,
  `check_out_ip` VARCHAR(50) DEFAULT NULL,
  `check_in_verification` VARCHAR(50) DEFAULT 'Verified',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `uniq_emp_date` (`employee_id`, `date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Attendance Settings
CREATE TABLE IF NOT EXISTS `attendance_settings` (
  `id` INT PRIMARY KEY DEFAULT 1,
  `start_time` VARCHAR(10) DEFAULT '08:00',
  `end_time` VARCHAR(10) DEFAULT '17:00',
  `grace_period` VARCHAR(10) DEFAULT '15',
  `allowed_ips` TEXT DEFAULT NULL,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Leave Requests
CREATE TABLE IF NOT EXISTS `leave_requests` (
  `id` VARCHAR(50) PRIMARY KEY,
  `employee_id` VARCHAR(50) NOT NULL,
  `employee_name` VARCHAR(150),
  `department` VARCHAR(150),
  `start_date` DATE NOT NULL,
  `end_date` DATE NOT NULL,
  `days_requested` INT NOT NULL DEFAULT 1,
  `reason` TEXT,
  `status` ENUM('PENDING', 'APPROVED', 'REJECTED') DEFAULT 'PENDING',
  `decision_reason` TEXT DEFAULT NULL,
  `decision_date` DATE DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Payroll Runs
CREATE TABLE IF NOT EXISTS `payroll_runs` (
  `id` VARCHAR(50) PRIMARY KEY,
  `month` VARCHAR(10) NOT NULL UNIQUE,
  `status` ENUM('DRAFT', 'FORWARDED_TO_FINANCE', 'PAID') DEFAULT 'DRAFT',
  `prepared_by` VARCHAR(150) DEFAULT 'Admin',
  `total_gross` DECIMAL(14, 2) NOT NULL DEFAULT 0.00,
  `total_net` DECIMAL(14, 2) NOT NULL DEFAULT 0.00,
  `rows_data` JSON NOT NULL,
  `policy_data` JSON DEFAULT NULL,
  `generated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `forwarded_at` TIMESTAMP NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Job Vacancies (Recruitment)
CREATE TABLE IF NOT EXISTS `vacancies` (
  `id` VARCHAR(50) PRIMARY KEY,
  `title` VARCHAR(200) NOT NULL,
  `department` VARCHAR(150) NOT NULL,
  `department_id` INT DEFAULT NULL,
  `type` VARCHAR(50) DEFAULT 'Full Time',
  `level` VARCHAR(50) DEFAULT 'Mid-level',
  `positions` INT DEFAULT 1,
  `deadline` DATE NOT NULL,
  `status` ENUM('OPEN', 'CLOSED') DEFAULT 'OPEN',
  `description` TEXT NOT NULL,
  `requirements` JSON DEFAULT NULL,
  `posted_at` DATE DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. Candidate Applications
CREATE TABLE IF NOT EXISTS `applications` (
  `id` VARCHAR(50) PRIMARY KEY,
  `job_id` VARCHAR(50) NOT NULL,
  `job_title` VARCHAR(200) NOT NULL,
  `department` VARCHAR(150),
  `full_name` VARCHAR(150) NOT NULL,
  `national_id` VARCHAR(50) NOT NULL,
  `email` VARCHAR(150) NOT NULL,
  `phone` VARCHAR(50) NOT NULL,
  `education` VARCHAR(100),
  `cover_note` TEXT,
  `cv_url` VARCHAR(255) DEFAULT '',
  `stage` INT DEFAULT 0,
  `status` VARCHAR(100) DEFAULT 'Application Received / Under Review',
  `scheduled_date` VARCHAR(150) DEFAULT NULL,
  `notes` TEXT DEFAULT NULL,
  `applied_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_national_id` (`national_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. News & Bulletins
CREATE TABLE IF NOT EXISTS `news` (
  `id` VARCHAR(50) PRIMARY KEY,
  `title` VARCHAR(255) NOT NULL,
  `category` VARCHAR(100) DEFAULT 'Announcement',
  `date` DATE NOT NULL,
  `author` VARCHAR(150) DEFAULT 'Admin Office',
  `excerpt` TEXT,
  `content` JSON DEFAULT NULL,
  `read_time` VARCHAR(50) DEFAULT '2 min read',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. Public Governance Documents
CREATE TABLE IF NOT EXISTS `documents` (
  `id` VARCHAR(50) PRIMARY KEY,
  `name` VARCHAR(255) NOT NULL,
  `category` VARCHAR(100) DEFAULT 'Policies',
  `type` VARCHAR(20) DEFAULT 'PDF',
  `size` VARCHAR(50) DEFAULT '2.0 MB',
  `date` DATE NOT NULL,
  `downloads` INT DEFAULT 0,
  `description` TEXT,
  `download_url` VARCHAR(255) DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 12. Public Service Delivery Charters
CREATE TABLE IF NOT EXISTS `services` (
  `id` VARCHAR(50) PRIMARY KEY,
  `name` VARCHAR(255) NOT NULL,
  `category` VARCHAR(100) DEFAULT 'Public Service',
  `timeframe` VARCHAR(100) DEFAULT '3-5 working days',
  `description` TEXT NOT NULL,
  `requirements` JSON DEFAULT NULL,
  `steps` JSON DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 13. Citizen Enquiries & Tickets
CREATE TABLE IF NOT EXISTS `enquiries` (
  `ticket_id` VARCHAR(50) PRIMARY KEY,
  `full_name` VARCHAR(150) NOT NULL,
  `email` VARCHAR(150) NOT NULL,
  `phone` VARCHAR(50) DEFAULT '',
  `subject` VARCHAR(200) NOT NULL,
  `department` VARCHAR(150) NOT NULL,
  `message` TEXT NOT NULL,
  `status` VARCHAR(50) DEFAULT 'Received / Queued for Response',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 14. Rewards & Recognitions
CREATE TABLE IF NOT EXISTS `rewards` (
  `id` VARCHAR(50) PRIMARY KEY,
  `employee_id` VARCHAR(50) NOT NULL,
  `employee_name` VARCHAR(150),
  `department` VARCHAR(150),
  `award_title` VARCHAR(200) NOT NULL,
  `category` VARCHAR(100),
  `date_granted` DATE NOT NULL,
  `citation` TEXT,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 15. Discipline & Penalties
CREATE TABLE IF NOT EXISTS `discipline` (
  `id` VARCHAR(50) PRIMARY KEY,
  `employee_id` VARCHAR(50) NOT NULL,
  `employee_name` VARCHAR(150),
  `department` VARCHAR(150),
  `offence` VARCHAR(255) NOT NULL,
  `penalty_type` VARCHAR(150) NOT NULL,
  `action_date` DATE NOT NULL,
  `notes` TEXT,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 16. Career Tracking Records
CREATE TABLE IF NOT EXISTS `career_records` (
  `id` VARCHAR(50) PRIMARY KEY,
  `employee_id` VARCHAR(50) NOT NULL,
  `employee_name` VARCHAR(150),
  `event_type` VARCHAR(50) NOT NULL DEFAULT 'Promotion',
  `previous_grade` VARCHAR(100),
  `new_grade` VARCHAR(100),
  `previous_salary` DECIMAL(12, 2),
  `new_salary` DECIMAL(12, 2),
  `effective_date` DATE NOT NULL,
  `approved_by` VARCHAR(150) DEFAULT 'Executive Committee',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 17. Reports Archive
CREATE TABLE IF NOT EXISTS `reports` (
  `id` VARCHAR(50) PRIMARY KEY,
  `title` VARCHAR(255) NOT NULL,
  `category` VARCHAR(100) DEFAULT 'General',
  `generated_at` DATE NOT NULL,
  `format` VARCHAR(50) DEFAULT 'PDF / XLSX',
  `summary` TEXT,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
