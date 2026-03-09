# College Portal ERP — Complete Setup Guide (v7)

## Prerequisites

| Requirement | Version | Download |
|------------|---------|---------|
| Java JDK | 17+ | https://adoptium.net |
| Maven | 3.8+ | bundled with IDE or https://maven.apache.org |
| MySQL | 8.0+ | https://dev.mysql.com/downloads/ |
| Node.js | 18+ | https://nodejs.org |

---

## Step 1 — MySQL Setup

Start MySQL and run once:
```sql
CREATE DATABASE IF NOT EXISTS college_portal;
```

**Default DB config** (`backend/src/main/resources/application.properties`):
```
URL:      jdbc:mysql://localhost:3306/college_portal
Username: root
Password: root
```
Change password/credentials if needed.

---

## Step 2 — Start Backend

```bash
cd college-portal/backend
mvn spring-boot:run
```

First boot auto-creates all tables and default admin account.

**Default Admin:**
- Email: `admin@college.edu`
- Password: `Admin@123`

---

## Step 3 — Start Frontend

```bash
cd college-portal/frontend
npm install
npm start
```

Opens at: http://localhost:3000

---

## Features by Role

### 🛡️ Admin
- Dashboard with system stats
- Create/manage Departments, HODs, Faculty, Students
- Bulk CSV upload for users
- Subject management (create & assign to faculty)
- Fee management (create fees, mark paid)
- Timetable management
- Event management
- Library management (add books)
- Announcements (global)
- Profile update requests & photo approvals
- Reset any user's password

### 🎓 HOD
- Department faculty & student management
- Create subjects, assign to faculty
- Approve/reject leave requests
- Post department announcements
- Profile requests & photo approvals
- Timetable view
- Events

### 👨‍🏫 Faculty
- View assigned subjects
- Generate QR attendance sessions (5-min live QR)
- View session attendance in real-time
- Enter student marks (select subject → student dropdown)
- View marks report
- Create/manage assignments, grade submissions
- Apply for leave
- Library
- Timetable

### 👨‍🎓 Student
- Personal dashboard (attendance %, marks, pending fees)
- Scan QR code to mark attendance
- View attendance per subject (with 75% threshold warning)
- View marks with grade chart
- View/submit assignments
- Apply for leave
- Pay fees
- Borrow/return library books
- Events registration
- Timetable

---

## API Base URL
`http://localhost:8080/api`

## JWT Auth
All endpoints (except `/api/auth/login`) require Bearer token in Authorization header.

---

## Troubleshooting

**Backend fails to start:**
- Check MySQL is running: `mysql -u root -p`
- Check port 8080 is free: `netstat -ano | findstr :8080` (Windows) or `lsof -i :8080` (Mac/Linux)

**Frontend can't connect:**
- Backend must be running on port 8080
- Check browser console for CORS errors
- For LAN access: frontend auto-detects host and connects to same IP:8080

**"Invalid credentials" on login:**
- Make sure you selected the correct role button
- Admin: `admin@college.edu` / `Admin@123`

**Student attendance shows 0:**
- Student must be assigned to a department and semester (done when creating student)
- Faculty must start a QR session for the student's subject

**Marks not showing for student:**
- Student must be in the same dept + semester as the subject
- Faculty enters marks via Marks Management page
