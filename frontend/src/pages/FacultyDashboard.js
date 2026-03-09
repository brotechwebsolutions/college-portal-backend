import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { facultyService } from '../services/facultyService';
import { commonService } from '../services/commonService';
import api from '../services/api';
import { StatCard, PageLoader, EmptyState, StatusBadge } from '../components/UI';

export default function FacultyDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [subjects, setSubjects]         = useState([]);
  const [leaves, setLeaves]             = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [profile, setProfile]           = useState(null);
  const [loading, setLoading]           = useState(true);

  useEffect(() => {
    Promise.allSettled([
      facultyService.getMySubjects(),
      api.get('/leave/my'),
      commonService.getAnnouncements(),
      commonService.getProfile(),
    ]).then(([sRes, lRes, aRes, pRes]) => {
      setSubjects(sRes.status==='fulfilled' ? (sRes.value.data.data||[]) : []);
      setLeaves(lRes.status==='fulfilled' ? (lRes.value.data.data||[]) : []);
      setAnnouncements(aRes.status==='fulfilled' ? (aRes.value.data.data||[]).slice(0,5) : []);
      setProfile(pRes.status==='fulfilled' ? pRes.value.data.data : null);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return <PageLoader text="Loading dashboard…" />;

  const pendingLeaves = leaves.filter(l => l.status === 'PENDING').length;
  const approvedLeaves = leaves.filter(l => l.status === 'APPROVED').length;

  return (
    <div className="animate-fade-up">
      <div className="page-header">
        <div className="page-title-group">
          <h1 className="page-title">Welcome, {user?.name?.split(' ')[0]} 👋</h1>
          <p className="page-subtitle">Faculty Dashboard · {new Date().toLocaleDateString('en-IN', { weekday:'long', year:'numeric', month:'long', day:'numeric' })}</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={() => navigate('/faculty/attendance')}>✅ Start Attendance</button>
        </div>
      </div>

      <div className="stat-grid">
        <StatCard icon="📚" label="My Subjects" value={subjects.length} color="var(--role-faculty)" onClick={() => navigate('/faculty/subjects')} delay="0s" />
        <StatCard icon="👥" label="Total Students" value={subjects.reduce((s, sub) => s + (sub.enrolledCount || 0), 0) || '—'} color="var(--role-admin)" delay="0.05s" />
        <StatCard icon="🏖️" label="Leave Requests" value={leaves.length} color="var(--role-student)" onClick={() => navigate('/leave/apply')} delay="0.1s" trend={pendingLeaves > 0 ? `${pendingLeaves} pending` : 'None pending'} />
        <StatCard icon="✅" label="Approved Leaves" value={approvedLeaves} color="var(--role-hod)" delay="0.15s" />
      </div>

      <div className="quick-links">
        {[
          { icon:'✅', label:'Take Attendance', path:'/faculty/attendance',         color:'var(--role-faculty)', desc:'Start QR session' },
          { icon:'📋', label:'Att. History',    path:'/faculty/attendance/history', color:'var(--role-hod)', desc:'Past sessions' },
          { icon:'📝', label:'Enter Marks',     path:'/faculty/marks',              color:'var(--role-admin)', desc:'Record marks' },
          { icon:'📌', label:'Assignments',     path:'/faculty/assignments',        color:'var(--role-student)', desc:'Create & grade' },
          { icon:'📅', label:'Timetable',       path:'/timetable',                  color:'var(--brand-primary)', desc:'View schedule' },
          { icon:'🏖️', label:'Apply Leave',    path:'/leave/apply',                color:'#ec4899', desc:'Request leave' },
          { icon:'📖', label:'Library',         path:'/library',                    color:'#0891b2', desc:'Browse books' },
          { icon:'📢', label:'Announce',        path:'/announcements',              color:'#ef4444', desc:'Post notice' },
        ].map(q => (
          <div key={q.path} className="quick-link-card" style={{ '--qlc': q.color }} onClick={() => navigate(q.path)}>
            <div className="quick-link-icon" style={{ background: q.color + '18' }}>{q.icon}</div>
            <div className="quick-link-label">{q.label}</div>
            <div className="quick-link-desc">{q.desc}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-2 gap-6">
        {/* My Subjects */}
        <div className="card">
          <div className="card-header">
            <div className="card-title">My Subjects</div>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('/faculty/subjects')}>View All →</button>
          </div>
          {subjects.length === 0 ? <EmptyState icon="📚" title="No subjects assigned" /> : (
            <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
              {subjects.slice(0, 6).map((s, i) => (
                <div key={s.id} className="data-item">
                  <div style={{ width:32, height:32, borderRadius:'var(--r-sm)', background:['var(--role-admin)18','var(--role-hod)18','var(--role-faculty)18','var(--role-student)18'][i%4], display:'flex', alignItems:'center', justifyContent:'center', fontSize:14, flexShrink:0 }}>
                    📚
                  </div>
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ fontWeight:600, fontSize:13, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{s.name}</div>
                    <div style={{ fontSize:11, color:'var(--text-tertiary)' }}>{s.code} · Sem {s.semester}</div>
                  </div>
                  <button className="btn btn-secondary btn-sm" onClick={() => navigate('/faculty/attendance')}>Attend</button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Leave requests */}
        <div className="card">
          <div className="card-header">
            <div className="card-title">My Leave History</div>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('/leave/apply')}>Apply →</button>
          </div>
          {leaves.length === 0 ? <EmptyState icon="🏖️" title="No leave requests" /> : (
            <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
              {leaves.slice(0, 5).map(l => (
                <div key={l.id} className="data-item">
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ fontWeight:600, fontSize:13 }}>{l.leaveType || l.type}</div>
                    <div style={{ fontSize:11, color:'var(--text-tertiary)' }}>
                      {l.startDate} – {l.endDate}
                    </div>
                  </div>
                  <StatusBadge status={l.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Announcements */}
        <div className="card" style={{ gridColumn:'1 / -1' }}>
          <div className="card-header">
            <div className="card-title">📢 Announcements</div>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('/announcements')}>View All →</button>
          </div>
          {announcements.length === 0 ? <EmptyState icon="📢" title="No announcements" /> : (
            <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
              {announcements.map(a => (
                <div key={a.id} className="data-item">
                  <span style={{ fontSize:20, flexShrink:0 }}>{a.type === 'URGENT' ? '🚨' : '📢'}</span>
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ fontWeight:600, fontSize:13 }}>{a.title}</div>
                    <div style={{ fontSize:12, color:'var(--text-tertiary)', marginTop:2 }}>{a.content?.substring(0,100)}{a.content?.length > 100 ? '…' : ''}</div>
                  </div>
                  <span style={{ fontSize:11, color:'var(--text-tertiary)', flexShrink:0 }}>{a.createdAt ? new Date(a.createdAt).toLocaleDateString() : ''}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
