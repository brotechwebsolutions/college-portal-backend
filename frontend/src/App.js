import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/layout/Layout';
import ErrorBoundary from './components/ErrorBoundary';

import Login from './pages/Login';
import ChangePassword from './pages/ChangePassword';
import Dashboard from './pages/Dashboard';
import AdminUsers from './pages/AdminUsers';
import AdminDepartments from './pages/AdminDepartments';
import BulkUpload from './pages/BulkUpload';
import SubjectManagement from './pages/SubjectManagement';
import FacultySubjects from './pages/FacultySubjects';
import FacultyAttendance from './pages/FacultyAttendance';
import AttendanceHistory from './pages/AttendanceHistory';
import FacultyMarks from './pages/FacultyMarks';
import StudentAttendance from './pages/StudentAttendance';
import StudentScanQR from './pages/StudentScanQR';
import StudentMarks from './pages/StudentMarks';
import Announcements from './pages/Announcements';
import Notifications from './pages/Notifications';
import Profile from './pages/Profile';
import ProfileRequests from './pages/ProfileRequests';
import Timetable from './pages/Timetable';
import Assignments from './pages/Assignments';
import Events from './pages/Events';
import Library from './pages/Library';
import FeeManagement from './pages/FeeManagement';
import LeaveRequests from './pages/LeaveRequests';
import HodUsers from './pages/HodUsers';
import HodSubjects from './pages/HodSubjects';
import ProgramManagement from './pages/ProgramManagement';
import StudentSubjects from './pages/StudentSubjects';
import Forum from './pages/Forum';
import ProgressReport from './pages/ProgressReport';
import WorkloadDashboard from './pages/WorkloadDashboard';
import ExamSchedule from './pages/ExamSchedule';
import StudentIDCard from './pages/StudentIDCard';
import Hostel from './pages/Hostel';
import Grievances from './pages/Grievances';
import FacultyFeedback from './pages/FacultyFeedback';
import Certificates from './pages/Certificates';

const Loader = () => (
  <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:'100vh', flexDirection:'column', gap:16, background:'#080818' }}>
    <div style={{ width:52, height:52, borderRadius:'50%', border:'3px solid rgba(124,58,237,0.2)', borderTopColor:'var(--role-admin)', animation:'spin 0.8s linear infinite' }}/>
    <p style={{ color:'rgba(255,255,255,0.4)', fontSize:14 }}>Loading College Portal...</p>
    <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
  </div>
);

const NoAccess = () => (
  <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:'60vh', flexDirection:'column', gap:12 }}>
    <div style={{ fontSize:48 }}>🚫</div>
    <h2 style={{ color:'#f0f4ff', fontSize:20, fontWeight:800 }}>Access Denied</h2>
    <p style={{ color:'rgba(255,255,255,0.4)', fontSize:14 }}>You do not have permission to view this page.</p>
  </div>
);

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();
  if (loading) return <Loader />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.firstLogin) return <Navigate to="/change-password" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Layout><NoAccess /></Layout>;
  }
  return <Layout><ErrorBoundary>{children}</ErrorBoundary></Layout>;
};

function AppRoutes() {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={user && !user.firstLogin ? <Navigate to="/dashboard" replace /> : <Login />} />
      <Route path="/change-password" element={<ChangePassword />} />
      <Route path="/dashboard"     element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
      <Route path="/profile"       element={<ProtectedRoute><Profile /></ProtectedRoute>} />
      <Route path="/notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />
      <Route path="/announcements" element={<ProtectedRoute><Announcements /></ProtectedRoute>} />
      <Route path="/events"        element={<ProtectedRoute><Events /></ProtectedRoute>} />
      <Route path="/timetable"     element={<ProtectedRoute><Timetable /></ProtectedRoute>} />
      <Route path="/library"       element={<ProtectedRoute><Library /></ProtectedRoute>} />
      <Route path="/leave/apply"   element={<ProtectedRoute allowedRoles={['FACULTY','STUDENT','HOD']}><LeaveRequests /></ProtectedRoute>} />
      <Route path="/leave/manage"  element={<ProtectedRoute allowedRoles={['ADMIN','HOD']}><LeaveRequests /></ProtectedRoute>} />
      <Route path="/fees"          element={<ProtectedRoute allowedRoles={['ADMIN','HOD','STUDENT']}><FeeManagement /></ProtectedRoute>} />
      <Route path="/admin/users"        element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminUsers /></ProtectedRoute>} />
      <Route path="/admin/departments"  element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminDepartments /></ProtectedRoute>} />
      <Route path="/admin/subjects"     element={<ProtectedRoute allowedRoles={['ADMIN']}><SubjectManagement /></ProtectedRoute>} />
      <Route path="/admin/bulk-upload"  element={<ProtectedRoute allowedRoles={['ADMIN']}><BulkUpload /></ProtectedRoute>} />
      <Route path="/profile-requests"   element={<ProtectedRoute allowedRoles={['ADMIN','HOD']}><ProfileRequests /></ProtectedRoute>} />
      <Route path="/hod/subjects"  element={<ProtectedRoute allowedRoles={['HOD','ADMIN']}><HodSubjects /></ProtectedRoute>} />
      <Route path="/hod/faculty"   element={<ProtectedRoute allowedRoles={['HOD','ADMIN']}><HodUsers /></ProtectedRoute>} />
      <Route path="/hod/students"  element={<ProtectedRoute allowedRoles={['HOD','ADMIN']}><HodUsers /></ProtectedRoute>} />
      <Route path="/admin/programs"  element={<ProtectedRoute allowedRoles={['ADMIN','HOD']}><ProgramManagement /></ProtectedRoute>} />
      <Route path="/student/subjects" element={<ProtectedRoute allowedRoles={['STUDENT']}><StudentSubjects /></ProtectedRoute>} />
      <Route path="/faculty/subjects"          element={<ProtectedRoute allowedRoles={['FACULTY','HOD','ADMIN']}><FacultySubjects /></ProtectedRoute>} />
      <Route path="/faculty/attendance"        element={<ProtectedRoute allowedRoles={['FACULTY','HOD','ADMIN']}><FacultyAttendance /></ProtectedRoute>} />
      <Route path="/faculty/attendance/history" element={<ProtectedRoute allowedRoles={['FACULTY','HOD','ADMIN']}><AttendanceHistory /></ProtectedRoute>} />
      <Route path="/faculty/marks"             element={<ProtectedRoute allowedRoles={['FACULTY','HOD','ADMIN']}><FacultyMarks /></ProtectedRoute>} />
      <Route path="/faculty/assignments"       element={<ProtectedRoute allowedRoles={['FACULTY','HOD','ADMIN']}><Assignments /></ProtectedRoute>} />
      <Route path="/student/attendance"  element={<ProtectedRoute allowedRoles={['STUDENT']}><StudentAttendance /></ProtectedRoute>} />
      <Route path="/student/scan"        element={<ProtectedRoute allowedRoles={['STUDENT']}><StudentScanQR /></ProtectedRoute>} />
      <Route path="/student/marks"       element={<ProtectedRoute allowedRoles={['STUDENT']}><StudentMarks /></ProtectedRoute>} />
      <Route path="/student/assignments" element={<ProtectedRoute allowedRoles={['STUDENT']}><Assignments /></ProtectedRoute>} />
      <Route path="/forum"                element={<ProtectedRoute><Forum /></ProtectedRoute>} />
      <Route path="/exams"                element={<ProtectedRoute><ExamSchedule /></ProtectedRoute>} />
      <Route path="/workload"             element={<ProtectedRoute allowedRoles={['ADMIN','HOD','FACULTY']}><WorkloadDashboard /></ProtectedRoute>} />
      <Route path="/student/progress"     element={<ProtectedRoute allowedRoles={['STUDENT']}><ProgressReport /></ProtectedRoute>} />
      <Route path="/student/id-card"      element={<ProtectedRoute allowedRoles={['STUDENT']}><StudentIDCard /></ProtectedRoute>} />
      <Route path="/hostel"               element={<ProtectedRoute><Hostel /></ProtectedRoute>} />
      <Route path="/grievances"           element={<ProtectedRoute><Grievances /></ProtectedRoute>} />
      <Route path="/feedback"             element={<ProtectedRoute><FacultyFeedback /></ProtectedRoute>} />
      <Route path="/certificates"         element={<ProtectedRoute><Certificates /></ProtectedRoute>} />
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
