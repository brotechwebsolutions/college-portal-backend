# College Portal Mobile App (Expo)

React Native Expo mobile app for the College Management System.

## Setup & Run

### 1. Install dependencies
```bash
cd mobile
npm install
```

### 2. Configure backend URL
Edit `src/services/api.js` and set `BASE_URL`:
- **Android Emulator**: `http://10.0.2.2:8080/api`
- **iOS Simulator**: `http://localhost:8080/api`
- **Physical Device**: `http://YOUR_LAN_IP:8080/api` (e.g. `http://192.168.1.100:8080/api`)

Find your LAN IP: run `ipconfig` (Windows) or `ifconfig` (Mac/Linux)

### 3. Make sure backend is running
```bash
cd ../backend
mvn spring-boot:run
```

### 4. Start Expo
```bash
npx expo start
```

This opens the Expo Developer Tools in your browser.

### 5. Run on device
- **Android Emulator**: Press `a` in terminal
- **iOS Simulator** (Mac only): Press `i` in terminal
- **Physical Device**: Install **Expo Go** app from Play Store/App Store → scan the QR code shown in terminal

## Features
- 🔐 Role-based login (Admin / HOD / Faculty / Student)
- 📊 Dashboard with stats & announcements
- ✅ Attendance tracking (students) / session management (faculty)
- 📱 QR Code scanner for student attendance
- 📝 Marks viewing (students) / entry (faculty)
- 🔔 Real-time notifications
- 👤 Profile with all details
- 🌙 Dark theme throughout

## Default Login
```
Email:    admin@college.edu
Password: Admin@123
Role:     Admin
```

## Structure
```
mobile/
├── App.js                    # Entry point
├── app.json                  # Expo config
├── src/
│   ├── context/AuthContext.js # JWT auth with SecureStore
│   ├── navigation/AppNavigator.js  # Bottom tabs navigation
│   ├── screens/
│   │   ├── LoginScreen.js
│   │   ├── DashboardScreen.js
│   │   ├── AttendanceScreen.js
│   │   ├── ScanQRScreen.js
│   │   ├── MarksScreen.js
│   │   ├── NotificationsScreen.js
│   │   └── ProfileScreen.js
│   └── services/api.js       # Axios with JWT interceptors
```
