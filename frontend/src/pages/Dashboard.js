/* Dashboard router — directs to role-specific dashboard */
import React from 'react';
import { useAuth } from '../context/AuthContext';
import AdminDashboard from './AdminDashboard';
import HodDashboard from './HodDashboard';
import FacultyDashboard from './FacultyDashboard';
import StudentDashboard from './StudentDashboard';

export default function Dashboard() {
  const { user } = useAuth();
  if (user?.role === 'ADMIN') return <AdminDashboard />;
  if (user?.role === 'HOD') return <HodDashboard />;
  if (user?.role === 'FACULTY') return <FacultyDashboard />;
  if (user?.role === 'STUDENT') return <StudentDashboard />;
  return <div style={{ padding:32, textAlign:'center', color:'var(--text-secondary)' }}>Unknown role. Please log out and sign in again.</div>;
}
