-- =====================================================
-- College Portal ERP - Complete MySQL Schema
-- =====================================================

CREATE DATABASE IF NOT EXISTS college_portal
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE college_portal;

-- =====================================================
-- DEPARTMENTS
-- =====================================================
CREATE TABLE departments (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    name            VARCHAR(150) NOT NULL UNIQUE,
    code            VARCHAR(20)  NOT NULL UNIQUE,
    description     TEXT,
    hod_id          BIGINT,
    is_active       BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_dept_code (code)
) ENGINE=InnoDB;

-- =====================================================
-- USERS (All roles)
-- =====================================================
CREATE TABLE users (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    name            VARCHAR(150)  NOT NULL,
    email           VARCHAR(200)  NOT NULL UNIQUE,
    password        VARCHAR(255)  NOT NULL,
    role            ENUM('ADMIN','HOD','FACULTY','STUDENT') NOT NULL,
    phone_number    VARCHAR(20),
    profile_picture VARCHAR(500),
    department_id   BIGINT,
    is_active       BOOLEAN       NOT NULL DEFAULT TRUE,
    is_first_login  BOOLEAN       NOT NULL DEFAULT TRUE,
    temp_password   VARCHAR(100),
    last_login      DATETIME,
    created_at      DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME      ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_users_email  (email),
    INDEX idx_users_role   (role),
    INDEX idx_users_dept   (department_id),
    FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- Add HOD FK to departments after users table exists
ALTER TABLE departments
    ADD CONSTRAINT fk_dept_hod
    FOREIGN KEY (hod_id) REFERENCES users(id) ON DELETE SET NULL;

-- =====================================================
-- FACULTY DETAILS
-- =====================================================
CREATE TABLE faculty_details (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id         BIGINT NOT NULL UNIQUE,
    employee_id     VARCHAR(50) UNIQUE,
    designation     VARCHAR(100),
    qualification   VARCHAR(200),
    specialization  VARCHAR(200),
    experience_years INT,
    address         TEXT,
    date_of_joining VARCHAR(20),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- =====================================================
-- STUDENT DETAILS
-- =====================================================
CREATE TABLE student_details (
    id               BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id          BIGINT NOT NULL UNIQUE,
    roll_number      VARCHAR(50) UNIQUE,
    enrollment_number VARCHAR(50) UNIQUE,
    semester         INT,
    section          VARCHAR(10),
    academic_year    VARCHAR(20),
    address          TEXT,
    guardian_name    VARCHAR(150),
    guardian_phone   VARCHAR(20),
    date_of_birth    VARCHAR(20),
    admission_year   INT,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- =====================================================
-- SUBJECTS
-- =====================================================
CREATE TABLE subjects (
    id             BIGINT AUTO_INCREMENT PRIMARY KEY,
    name           VARCHAR(200) NOT NULL,
    code           VARCHAR(30)  NOT NULL UNIQUE,
    semester       INT,
    credits        INT,
    section        VARCHAR(10),
    is_active      BOOLEAN      NOT NULL DEFAULT TRUE,
    department_id  BIGINT       NOT NULL,
    FOREIGN KEY (department_id) REFERENCES departments(id),
    INDEX idx_subject_dept (department_id),
    INDEX idx_subject_sem  (semester)
) ENGINE=InnoDB;

-- =====================================================
-- FACULTY <-> SUBJECT MAPPING
-- =====================================================
CREATE TABLE faculty_subject (
    faculty_id  BIGINT NOT NULL,
    subject_id  BIGINT NOT NULL,
    PRIMARY KEY (faculty_id, subject_id),
    FOREIGN KEY (faculty_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- =====================================================
-- ATTENDANCE SESSION
-- =====================================================
CREATE TABLE attendance_session (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    subject_id  BIGINT       NOT NULL,
    faculty_id  BIGINT       NOT NULL,
    section     VARCHAR(10),
    qr_token    VARCHAR(50)  NOT NULL UNIQUE,
    start_time  DATETIME     NOT NULL,
    expiry_time DATETIME     NOT NULL,
    status      ENUM('ACTIVE','EXPIRED','CLOSED') NOT NULL DEFAULT 'ACTIVE',
    closed_at   DATETIME,
    FOREIGN KEY (subject_id) REFERENCES subjects(id),
    FOREIGN KEY (faculty_id) REFERENCES users(id),
    INDEX idx_session_token  (qr_token),
    INDEX idx_session_status (status)
) ENGINE=InnoDB;

-- =====================================================
-- ATTENDANCE
-- =====================================================
CREATE TABLE attendance (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    student_id  BIGINT NOT NULL,
    subject_id  BIGINT NOT NULL,
    session_id  BIGINT NOT NULL,
    date        DATE   NOT NULL,
    status      ENUM('PRESENT','ABSENT','LATE') NOT NULL DEFAULT 'PRESENT',
    latitude    DECIMAL(10,7),
    longitude   DECIMAL(10,7),
    timestamp   DATETIME NOT NULL,
    FOREIGN KEY (student_id) REFERENCES users(id),
    FOREIGN KEY (subject_id) REFERENCES subjects(id),
    FOREIGN KEY (session_id) REFERENCES attendance_session(id),
    UNIQUE KEY uk_student_session (student_id, session_id),
    INDEX idx_att_student_subject (student_id, subject_id),
    INDEX idx_att_date            (date)
) ENGINE=InnoDB;

-- =====================================================
-- ASSIGNMENTS
-- =====================================================
CREATE TABLE assignments (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    title       VARCHAR(300) NOT NULL,
    description TEXT,
    subject_id  BIGINT       NOT NULL,
    faculty_id  BIGINT       NOT NULL,
    file_path   VARCHAR(500),
    due_date    DATE,
    max_marks   INT,
    is_active   BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (subject_id) REFERENCES subjects(id),
    FOREIGN KEY (faculty_id) REFERENCES users(id)
) ENGINE=InnoDB;

-- =====================================================
-- SUBMISSIONS
-- =====================================================
CREATE TABLE submissions (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    assignment_id   BIGINT NOT NULL,
    student_id      BIGINT NOT NULL,
    file_path       VARCHAR(500),
    obtained_marks  DECIMAL(5,2),
    faculty_remarks TEXT,
    status          ENUM('SUBMITTED','REVIEWED','LATE') NOT NULL DEFAULT 'SUBMITTED',
    submitted_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (assignment_id) REFERENCES assignments(id),
    FOREIGN KEY (student_id)    REFERENCES users(id),
    UNIQUE KEY uk_assignment_student (assignment_id, student_id)
) ENGINE=InnoDB;

-- =====================================================
-- STUDY MATERIALS
-- =====================================================
CREATE TABLE materials (
    id           BIGINT AUTO_INCREMENT PRIMARY KEY,
    title        VARCHAR(300) NOT NULL,
    description  TEXT,
    subject_id   BIGINT       NOT NULL,
    uploaded_by  BIGINT       NOT NULL,
    file_path    VARCHAR(500) NOT NULL,
    file_type    VARCHAR(50),
    file_size    BIGINT,
    uploaded_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (subject_id)  REFERENCES subjects(id),
    FOREIGN KEY (uploaded_by) REFERENCES users(id)
) ENGINE=InnoDB;

-- =====================================================
-- MARKS (Internal Assessment)
-- =====================================================
CREATE TABLE marks (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    student_id      BIGINT          NOT NULL,
    subject_id      BIGINT          NOT NULL,
    exam_type       VARCHAR(50)     NOT NULL,  -- MID1, MID2, FINAL, ASSIGNMENT
    obtained_marks  DECIMAL(6,2),
    max_marks       DECIMAL(6,2),
    grade           VARCHAR(5),
    remarks         VARCHAR(500),
    entered_by      BIGINT,
    entered_at      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id) REFERENCES users(id),
    FOREIGN KEY (subject_id) REFERENCES subjects(id),
    FOREIGN KEY (entered_by) REFERENCES users(id),
    UNIQUE KEY uk_marks_type (student_id, subject_id, exam_type)
) ENGINE=InnoDB;

-- =====================================================
-- TIMETABLE
-- =====================================================
CREATE TABLE timetable (
    id            BIGINT AUTO_INCREMENT PRIMARY KEY,
    department_id BIGINT      NOT NULL,
    subject_id    BIGINT      NOT NULL,
    faculty_id    BIGINT      NOT NULL,
    day_of_week   VARCHAR(15) NOT NULL,
    start_time    VARCHAR(10) NOT NULL,
    end_time      VARCHAR(10) NOT NULL,
    room          VARCHAR(50),
    section       VARCHAR(10),
    semester      INT,
    is_active     BOOLEAN     NOT NULL DEFAULT TRUE,
    FOREIGN KEY (department_id) REFERENCES departments(id),
    FOREIGN KEY (subject_id)    REFERENCES subjects(id),
    FOREIGN KEY (faculty_id)    REFERENCES users(id),
    INDEX idx_tt_dept_day (department_id, day_of_week)
) ENGINE=InnoDB;

-- =====================================================
-- ANNOUNCEMENTS
-- =====================================================
CREATE TABLE announcements (
    id            BIGINT AUTO_INCREMENT PRIMARY KEY,
    title         VARCHAR(300) NOT NULL,
    content       TEXT         NOT NULL,
    department_id BIGINT,
    created_by    BIGINT       NOT NULL,
    is_active     BOOLEAN      NOT NULL DEFAULT TRUE,
    expiry_date   DATETIME,
    created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL,
    FOREIGN KEY (created_by)    REFERENCES users(id)
) ENGINE=InnoDB;

-- =====================================================
-- NOTICES
-- =====================================================
CREATE TABLE notices (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    title       VARCHAR(300)  NOT NULL,
    content     TEXT          NOT NULL,
    file_path   VARCHAR(500),
    created_by  BIGINT        NOT NULL,
    is_active   BOOLEAN       NOT NULL DEFAULT TRUE,
    created_at  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES users(id)
) ENGINE=InnoDB;

-- =====================================================
-- PROFILE UPDATE REQUESTS
-- =====================================================
CREATE TABLE profile_update_requests (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id         BIGINT       NOT NULL,
    field_name      VARCHAR(100) NOT NULL,
    old_value       VARCHAR(500),
    new_value       VARCHAR(500) NOT NULL,
    status          ENUM('PENDING','APPROVED','REJECTED') NOT NULL DEFAULT 'PENDING',
    approved_by     BIGINT,
    review_comment  VARCHAR(500),
    requested_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    reviewed_at     DATETIME,
    FOREIGN KEY (user_id)     REFERENCES users(id),
    FOREIGN KEY (approved_by) REFERENCES users(id),
    INDEX idx_pur_status (status),
    INDEX idx_pur_user   (user_id)
) ENGINE=InnoDB;

-- =====================================================
-- NOTIFICATIONS
-- =====================================================
CREATE TABLE notifications (
    id                BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id           BIGINT       NOT NULL,
    title             VARCHAR(300) NOT NULL,
    message           TEXT         NOT NULL,
    notification_type VARCHAR(50),
    is_read           BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at        DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_notif_user_read (user_id, is_read)
) ENGINE=InnoDB;

-- =====================================================
-- ACTIVITY LOGS
-- =====================================================
CREATE TABLE activity_logs (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id     BIGINT,
    action      VARCHAR(200) NOT NULL,
    entity_type VARCHAR(100),
    entity_id   BIGINT,
    description TEXT,
    ip_address  VARCHAR(50),
    created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_log_user   (user_id),
    INDEX idx_log_date   (created_at)
) ENGINE=InnoDB;

-- =====================================================
-- LEAVE REQUESTS
-- =====================================================
CREATE TABLE leave_requests (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id     BIGINT       NOT NULL,
    leave_type  VARCHAR(50)  NOT NULL,
    from_date   DATE         NOT NULL,
    to_date     DATE         NOT NULL,
    reason      TEXT,
    status      ENUM('PENDING','APPROVED','REJECTED') NOT NULL DEFAULT 'PENDING',
    approved_by BIGINT,
    created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id)     REFERENCES users(id),
    FOREIGN KEY (approved_by) REFERENCES users(id)
) ENGINE=InnoDB;

-- =====================================================
-- SEED DATA - Default Admin Account
-- Password: Admin@123 (bcrypt hashed)
-- =====================================================
INSERT INTO users (name, email, password, role, is_active, is_first_login) VALUES
('System Admin', 'admin@college.edu',
 '$2a$12$K8Zd9VQkGh1TsJ7XtMfxYOeK.GlzH5h4c9oR3hqFVvA7m1kMqNuUy',
 'ADMIN', TRUE, FALSE);

-- =====================================================
-- SEED DATA - Sample Department
-- =====================================================
INSERT INTO departments (name, code, description) VALUES
('Computer Science Engineering', 'CSE', 'Department of Computer Science and Engineering'),
('Electronics & Communication', 'ECE', 'Department of Electronics and Communication Engineering'),
('Mechanical Engineering', 'MECH', 'Department of Mechanical Engineering');
