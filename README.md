# 🎓 College ERP Portal — v8.0

Full-stack College Management System built with **Spring Boot 3.2** (backend) and **React 18** (frontend).

---

## 🔐 Default Login

| Role    | Email                  | Password    |
|---------|------------------------|-------------|
| Admin   | admin@college.edu      | Admin@123   |

> After first login, you'll be prompted to change your password.

---

## 🏗️ Tech Stack

**Backend:** Java 17, Spring Boot 3.2, Spring Security + JWT, MySQL 8, Hibernate/JPA  
**Frontend:** React 18, React Router v6, Recharts, QRCode.react, html5-qrcode

---

## ⚙️ Prerequisites

- Java 17+
- Node.js 18+
- MySQL 8+
- Maven 3.8+

---

## 🚀 Quick Start

### 1. Database
MySQL creates the database automatically. Default credentials: `root / root`  
Change in: `backend/src/main/resources/application.properties`

### 2. Backend
```bash
cd backend
mvn spring-boot:run
# Runs on http://localhost:8080
```

### 3. Frontend
```bash
cd frontend
npm install
npm start
# Runs on http://localhost:3000
```

---

## 🌐 LAN / Network Access

Backend binds to `0.0.0.0` by default (accessible on LAN).

Frontend auto-detects LAN IP at runtime via `.env`:
```
REACT_APP_API_URL=http://YOUR_LOCAL_IP:8080/api
```
Or let it auto-detect using `window.location.hostname`.

---

## 👤 Role-Based Features

### ADMIN
- Dashboard with live stats
- Create/manage Users (Students, Faculty, HODs)
- Create/manage Departments + assign HODs
- Create/manage Subjects
- Bulk CSV upload for users
- Fee management (create fee records, mark paid)
- Library management (add books)
- Timetable management
- Events management
- Announcements
- Profile update request approvals
- Leave request management

### HOD
- Department dashboard
- Manage Faculty and Students in department
- Subject creation and faculty assignment
- Attendance/Marks oversight
- Faculty assignments management
- Leave request approvals
- Announcements
- Profile update request approvals

### FACULTY
- Personal dashboard
- View assigned subjects
- Start QR attendance sessions (generates 5-min QR code)
- View attendance history per session
- Enter/view student marks
- Create/grade assignments
- Apply for leave
- Library, Timetable, Announcements

### STUDENT
- Personal dashboard with attendance/marks overview
- View attendance % per subject
- Scan QR code to mark attendance (GPS-verified)
- View marks with charts
- Submit assignments
- Fee payment
- Apply for leave
- Library book issue/return
- Events registration
- Announcements, Timetable

---

## 📡 API Endpoints

| Base Path | Description |
|-----------|-------------|
| `/api/auth/**` | Login, change password |
| `/api/admin/**` | Admin-only operations |
| `/api/hod/**` | HOD + Admin operations |
| `/api/faculty/**` | Faculty + HOD + Admin |
| `/api/student/**` | Students only |
| `/api/fees/**` | Role-based fee access |
| `/api/leave/**` | Leave management |
| `/api/library/**` | Library operations |
| `/api/notifications/**` | All authenticated |
| `/api/profile/**` | Profile management |
| `/api/timetable/**` | Timetable (POST/DELETE: ADMIN/HOD only) |
| `/api/events/**` | Events (POST/DELETE: ADMIN/HOD only) |
| `/api/announcements/**` | Announcements (POST: ADMIN/HOD/FACULTY) |

---

## 📍 College Location (for GPS attendance)

Edit `application.properties`:
```properties
app.college.latitude=16.5062
app.college.longitude=80.6480
app.college.radius=500   # in meters
```

---

## 🛠️ Production Build

```bash
# Backend JAR
cd backend
mvn clean package -DskipTests
java -jar target/college-portal-*.jar

# Frontend build
cd frontend
npm run build
# Serve the build/ folder via Nginx or serve
npx serve -s build
```
