# 📱 College Portal — Mobile App Setup (Expo)

## Prerequisites
- Node.js 18+ installed
- Expo Go app on your phone (download from App Store / Play Store)
  OR Android Studio / Xcode for emulator

## Quick Start

### Step 1 — Install Expo CLI globally
```bash
npm install -g @expo/cli
```

### Step 2 — Install mobile dependencies
```bash
cd college-portal/mobile
npm install
```

### Step 3 — Set your backend IP
Edit `mobile/src/services/api.js`:

```js
// For ANDROID emulator:
const BASE_URL = 'http://10.0.2.2:8080/api';

// For iOS simulator:
const BASE_URL = 'http://localhost:8080/api';

// For REAL PHONE (recommended):
// Find your computer's WiFi IP: ipconfig (Windows) or ifconfig (Mac)
const BASE_URL = 'http://192.168.1.XXX:8080/api';
```
> Your phone and computer must be on the **same WiFi network**!

### Step 4 — Start backend
```bash
cd college-portal/backend
mvn spring-boot:run
```

### Step 5 — Start mobile app
```bash
cd college-portal/mobile
npx expo start
```

### Step 6 — Open on device
- **Physical phone**: Scan the QR code with Expo Go app
- **Android emulator**: Press `a`
- **iOS simulator**: Press `i`

## Login Credentials
| Role | Email | Password |
|------|-------|----------|
| Admin | admin@college.edu | Admin@123 |
| Others | (email set by admin) | (temp pass on first login) |

## Features on Mobile
| Feature | Admin | HOD | Faculty | Student |
|---------|-------|-----|---------|---------|
| Dashboard | ✅ | ✅ | ✅ | ✅ |
| Attendance View | ✅ | ✅ | ✅ | ✅ |
| QR Scan | — | — | — | ✅ |
| Marks | ✅ | ✅ | ✅ | ✅ |
| Notifications | ✅ | ✅ | ✅ | ✅ |
| Profile | ✅ | ✅ | ✅ | ✅ |
