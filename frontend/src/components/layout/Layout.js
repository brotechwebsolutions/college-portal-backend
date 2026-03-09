import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { commonService } from '../../services/commonService';

/* ── Crisp SVG icon set ── */
const Icon = ({ name, size = 16 }) => {
  const icons = {
    dashboard:   <><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></>,
    users:       <><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></>,
    building:    <><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></>,
    book:        <><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></>,
    upload:      <><polyline points="16 16 12 12 8 16"/><line x1="12" y1="12" x2="12" y2="21"/><path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3"/></>,
    calendar:    <><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></>,
    event:       <><path d="M22 17H2a3 3 0 0 0 3-3V9a7 7 0 0 1 14 0v5a3 3 0 0 0 3 3zm-8.27 4a2 2 0 0 1-3.46 0"/></>,
    dollar:      <><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></>,
    library:     <><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/><path d="M8 7h8M8 11h5"/></>,
    megaphone:   <><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></>,
    clipboard:   <><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1"/></>,
    umbrella:    <><path d="M23 12a11.05 11.05 0 0 0-22 0zm-5 7a3 3 0 0 1-6 0v-7"/></>,
    checkSquare: <><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></>,
    qr:          <><rect x="3" y="3" width="5" height="5" rx="1"/><rect x="16" y="3" width="5" height="5" rx="1"/><rect x="3" y="16" width="5" height="5" rx="1"/><path d="M21 16h-3a2 2 0 0 0-2 2v3M21 21v.01M12 7v3a2 2 0 0 1-2 2H7"/><path d="M3 12h.01M12 3h.01M12 16v.01M16 12h1a2 2 0 0 1 2 2v1"/></>,
    chartBar:    <><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/><line x1="2" y1="20" x2="22" y2="20"/></>,
    pin:         <><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></>,
    teacher:     <><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 11l-4-4-4 4M19 7v8"/></>,
    student:     <><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></>,
    pencil:      <><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></>,
    subjects:    <><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></>,
    logout:      <><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></>,
    bell:        <><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></>,
    user:        <><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></>,
    chevronLeft: <><polyline points="15 18 9 12 15 6"/></>,
    chevronRight:<><polyline points="9 18 15 12 9 6"/></>,
    menu:        <><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/></>,
    history:     <><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 .49-4.95"/></>,
    hostel:      <><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/><rect x="10" y="7" width="4" height="4" rx=".5"/></>,
    grievance:   <><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></>,
    feedback:    <><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></>,
    cert:        <><circle cx="12" cy="8" r="6"/><path d="M15.477 12.89L17 22l-5-3-5 3 1.523-9.11"/></>,
    forum:       <><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></>,
    progress:    <><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/><line x1="2" y1="20" x2="22" y2="20"/><circle cx="18" cy="7" r="3"/></>,
    workload:    <><rect x="2" y="7" width="6" height="13" rx="1"/><rect x="9" y="4" width="6" height="16" rx="1"/><rect x="16" y="10" width="6" height="10" rx="1"/></>,
    idcard:      <><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M8 10h.01M8 14h.01M12 10h4M12 14h4"/></>,
    exam:        <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></>,
    settings:    <><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></>,
  };
  return (
    <svg
      width={size} height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ flexShrink: 0, display: 'block' }}
      aria-hidden="true"
    >
      {icons[name] || <circle cx="12" cy="12" r="10"/>}
    </svg>
  );
};

/* ── Nav config ── */
const NAV = {
  ADMIN: [
    { path:'/dashboard',         label:'Dashboard',        icon:'dashboard' },
    { path:'/admin/users',       label:'User Management',  icon:'users' },
    { path:'/admin/departments', label:'Departments',      icon:'building' },
    { path:'/admin/subjects',    label:'Subjects',         icon:'subjects' },
    { path:'/admin/programs',    label:'Programs',         icon:'chartBar' },
    { path:'/admin/bulk-upload', label:'Bulk Upload',      icon:'upload' },
    { path:'/timetable',         label:'Timetable',        icon:'calendar' },
    { path:'/events',            label:'Events',           icon:'event' },
    { path:'/fees',              label:'Fees',             icon:'dollar' },
    { path:'/library',           label:'Library',          icon:'library' },
    { path:'/announcements',     label:'Announcements',    icon:'megaphone' },
    { path:'/profile-requests',  label:'Profile Requests', icon:'clipboard' },
    { path:'/leave/manage',      label:'Leave Requests',   icon:'umbrella' },
    { path:'/exams',             label:'Exam Schedule',    icon:'exam' },
    { path:'/workload',          label:'Faculty Workload', icon:'workload' },
    { path:'/forum',             label:'Discussion Forum', icon:'forum' },
    { path:'/hostel',            label:'Hostel Management',icon:'hostel' },
    { path:'/grievances',        label:'Grievances',       icon:'grievance' },
    { path:'/feedback',          label:'Faculty Feedback', icon:'feedback' },
    { path:'/certificates',      label:'Certificates',     icon:'cert' },
  ],
  HOD: [
    { path:'/dashboard',           label:'Dashboard',        icon:'dashboard' },
    { path:'/hod/faculty',         label:'Faculty',          icon:'teacher' },
    { path:'/hod/students',        label:'Students',         icon:'student' },
    { path:'/hod/subjects',        label:'Subjects',         icon:'subjects' },
    { path:'/admin/programs',      label:'Programs',         icon:'chartBar' },
    { path:'/faculty/attendance',  label:'Attendance',       icon:'checkSquare' },
    { path:'/faculty/marks',       label:'Marks',            icon:'pencil' },
    { path:'/faculty/assignments', label:'Assignments',      icon:'pin' },
    { path:'/timetable',           label:'Timetable',        icon:'calendar' },
    { path:'/events',              label:'Events',           icon:'event' },
    { path:'/library',             label:'Library',          icon:'library' },
    { path:'/announcements',       label:'Announcements',    icon:'megaphone' },
    { path:'/profile-requests',    label:'Profile Requests', icon:'clipboard' },
    { path:'/leave/manage',        label:'Leave Requests',   icon:'umbrella' },
    { path:'/exams',               label:'Exam Schedule',    icon:'exam' },
    { path:'/workload',            label:'Faculty Workload', icon:'workload' },
    { path:'/forum',               label:'Discussion Forum', icon:'forum' },
    { path:'/hostel',              label:'Hostel',           icon:'hostel' },
    { path:'/grievances',          label:'Grievances',       icon:'grievance' },
    { path:'/feedback',            label:'Faculty Feedback', icon:'feedback' },
    { path:'/certificates',        label:'Certificates',     icon:'cert' },
  ],
  FACULTY: [
    { path:'/dashboard',                  label:'Dashboard',          icon:'dashboard' },
    { path:'/faculty/subjects',           label:'My Subjects',        icon:'subjects' },
    { path:'/faculty/attendance',         label:'Take Attendance',    icon:'checkSquare' },
    { path:'/faculty/attendance/history', label:'Attendance History', icon:'history' },
    { path:'/faculty/marks',              label:'Enter Marks',        icon:'pencil' },
    { path:'/faculty/assignments',        label:'Assignments',        icon:'pin' },
    { path:'/timetable',                  label:'Timetable',          icon:'calendar' },
    { path:'/library',                    label:'Library',            icon:'library' },
    { path:'/announcements',              label:'Announcements',      icon:'megaphone' },
    { path:'/leave/apply',                label:'Apply Leave',        icon:'umbrella' },
    { path:'/exams',                      label:'Exam Schedule',      icon:'exam' },
    { path:'/workload',                   label:'My Workload',        icon:'workload' },
    { path:'/forum',                      label:'Discussion Forum',   icon:'forum' },
    { path:'/grievances',                 label:'Grievances',         icon:'grievance' },
  ],
  STUDENT: [
    { path:'/dashboard',            label:'Dashboard',      icon:'dashboard' },
    { path:'/student/subjects',     label:'My Subjects',    icon:'subjects' },
    { path:'/student/attendance',   label:'My Attendance',  icon:'checkSquare' },
    { path:'/student/scan',       label:'Scan QR',       icon:'qr' },
    { path:'/student/marks',      label:'My Marks',      icon:'chartBar' },
    { path:'/student/assignments',label:'Assignments',   icon:'pin' },
    { path:'/timetable',          label:'Timetable',     icon:'calendar' },
    { path:'/fees',               label:'My Fees',       icon:'dollar' },
    { path:'/library',            label:'Library',       icon:'library' },
    { path:'/events',             label:'Events',        icon:'event' },
    { path:'/announcements',      label:'Announcements', icon:'megaphone' },
    { path:'/leave/apply',        label:'Apply Leave',   icon:'umbrella' },
    { path:'/exams',              label:'Exam Schedule', icon:'exam' },
    { path:'/student/progress',  label:'Progress Report',icon:'progress' },
    { path:'/student/id-card',   label:'My ID Card',    icon:'idcard' },
    { path:'/forum',             label:'Discussion Forum',icon:'forum' },
    { path:'/hostel',            label:'My Hostel Room',  icon:'hostel' },
    { path:'/grievances',        label:'Grievances',      icon:'grievance' },
    { path:'/feedback',          label:'Rate Faculty',    icon:'feedback' },
    { path:'/certificates',      label:'Certificates',    icon:'cert' },
  ],
};

const ROLE_META = {
  ADMIN:   { color: '#7c3aed', name: 'Administrator', initial_bg: 'linear-gradient(135deg,#7c3aed,#4f46e5)' },
  HOD:     { color: '#0f766e', name: 'Head of Dept',  initial_bg: 'linear-gradient(135deg,#0f766e,#0891b2)' },
  FACULTY: { color: '#0369a1', name: 'Faculty',       initial_bg: 'linear-gradient(135deg,#0369a1,#0d9488)' },
  STUDENT: { color: '#c2410c', name: 'Student',       initial_bg: 'linear-gradient(135deg,#c2410c,#b45309)' },
};

/* ── Wordmark SVG — replaces emoji, professional ── */
const BrandMark = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" style={{ display:'block' }}>
    <rect width="24" height="24" rx="5" fill="white" fillOpacity="0.12"/>
    <path d="M5 18V8l7-4 7 4v10" stroke="white" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M9 18v-5h6v5" stroke="white" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
    <line x1="5" y1="12" x2="19" y2="12" stroke="white" strokeWidth="1.6" strokeLinecap="round" strokeOpacity="0.45"/>
  </svg>
);

export default function Layout({ children }) {
  const { user, logout }   = useAuth();
  const location           = useLocation();
  const navigate           = useNavigate();
  const [unread, setUnread]           = useState(0);
  const [collapsed, setCollapsed]     = useState(false);
  const [mobileOpen, setMobileOpen]   = useState(false);
  const [profile, setProfile]         = useState(null);

  const role  = user?.role || 'ADMIN';
  const meta  = ROLE_META[role] || ROLE_META.ADMIN;
  const items = NAV[role] || [];

  useEffect(() => {
    commonService.getUnreadCount().then(r => setUnread(r.data.data?.count || 0)).catch(() => {});
    commonService.getProfile().then(r => setProfile(r.data.data)).catch(() => {});
    setMobileOpen(false);
  }, [location.pathname]);

  const handleLogout = () => { logout(); navigate('/login'); };

  const currentItem = items.find(i =>
    location.pathname === i.path ||
    (i.path !== '/dashboard' && location.pathname.startsWith(i.path))
  );

  const AvatarContent = profile?.profilePicture
    ? <img src={profile.profilePicture} alt="" />
    : (user?.name?.charAt(0) || '?').toUpperCase();

  return (
    <div className="app-layout">
      {mobileOpen && <div className="mobile-overlay" onClick={() => setMobileOpen(false)} />}

      {/* ── SIDEBAR ── */}
      <aside
        className={`sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}
        aria-label="Primary navigation"
      >
        {/* Logo */}
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">
            <BrandMark />
          </div>
          <div className="sidebar-logo-text">
            <div className="sidebar-logo-title">EduPortal</div>
            <div className="sidebar-logo-role" style={{ color: meta.color }}>{meta.name}</div>
          </div>
          <button
            className="sidebar-toggle"
            onClick={() => setCollapsed(v => !v)}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            <Icon name={collapsed ? 'chevronRight' : 'chevronLeft'} size={11} />
          </button>
        </div>

        {/* Nav */}
        <nav className="sidebar-nav" aria-label="Main navigation">
          {items.map(item => {
            const active = location.pathname === item.path ||
              (item.path !== '/dashboard' && location.pathname.startsWith(item.path));
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`nav-item${active ? ' active' : ''}`}
                style={{ '--nav-color': meta.color }}
                title={collapsed ? item.label : undefined}
                aria-current={active ? 'page' : undefined}
              >
                <span className="nav-item-icon">
                  <Icon name={item.icon} size={14} />
                </span>
                <span className="nav-item-label">{item.label}</span>
                {active && <span className="nav-item-dot" />}
              </Link>
            );
          })}
        </nav>

        {/* User footer */}
        <div className="sidebar-user">
          <Link to="/profile" className="sidebar-user-card">
            <div className="sidebar-avatar" style={{ background: meta.initial_bg }}>
              {AvatarContent}
            </div>
            <div className="sidebar-user-info">
              <div className="sidebar-user-name">{user?.name}</div>
              <div className="sidebar-user-email">{user?.email}</div>
            </div>
          </Link>
          {!collapsed && (
            <button className="btn-logout" onClick={handleLogout} aria-label="Sign out">
              <Icon name="logout" size={12} />
              Sign out
            </button>
          )}
        </div>
      </aside>

      {/* ── MAIN ── */}
      <div className={`main-content${collapsed ? ' sidebar-collapsed' : ''}`}>

        {/* Topbar */}
        <header className="topbar" role="banner">
          <div className="topbar-left">
            <button
              className="topbar-mobile-btn"
              onClick={() => setMobileOpen(v => !v)}
              aria-label="Toggle navigation"
            >
              <Icon name="menu" size={15} />
            </button>
            <nav className="topbar-breadcrumb" aria-label="Breadcrumb">
              <span style={{ color: 'var(--text-disabled)' }}>EduPortal</span>
              <span className="topbar-breadcrumb-sep" aria-hidden="true">›</span>
              <span className="topbar-breadcrumb-active">
                {currentItem?.label || 'Dashboard'}
              </span>
            </nav>
          </div>

          <div className="topbar-right">
            <Link
              to="/notifications"
              className="topbar-btn"
              title="Notifications"
              aria-label={`Notifications${unread > 0 ? `, ${unread} unread` : ''}`}
            >
              <Icon name="bell" size={14} />
              {unread > 0 && (
                <span className="notif-badge" aria-label={`${unread} unread`}>
                  {unread > 9 ? '9+' : unread}
                </span>
              )}
            </Link>

            <div className="topbar-divider" aria-hidden="true" />

            <Link to="/profile" className="topbar-user">
              <div className="topbar-avatar" style={{ background: meta.initial_bg }}>
                {AvatarContent}
              </div>
              <div className="topbar-user-info">
                <div className="topbar-user-name">{user?.name?.split(' ')[0]}</div>
                <div className="topbar-user-role" style={{ color: meta.color }}>{meta.name}</div>
              </div>
            </Link>
          </div>
        </header>

        {/* Page content */}
        <main className="page-wrapper" id="main-content" tabIndex={-1}>
          {children}
        </main>

        {/* Footer */}
        <footer className="footer">
          <span>EduPortal © {new Date().getFullYear()} · College Management System</span>
          <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 10 }}>v15.0.0</span>
        </footer>
      </div>
    </div>
  );
}
