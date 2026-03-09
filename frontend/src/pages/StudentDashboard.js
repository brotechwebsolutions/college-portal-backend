import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { studentService } from '../services/studentService';
import { commonService } from '../services/commonService';
import api from '../services/api';
import { StatCard, PageLoader, ProgressBar, EmptyState } from '../components/UI';
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell } from 'recharts';

export default function StudentDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [attendance, setAttendance]     = useState([]);
  const [marks, setMarks]               = useState([]);
  const [fees, setFees]                 = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [profile, setProfile]           = useState(null);
  const [loading, setLoading]           = useState(true);

  useEffect(() => {
    Promise.allSettled([
      studentService.getAttendanceStats(),
      studentService.getMarks(),
      api.get('/fees/my'),
      commonService.getAnnouncements(),
      commonService.getProfile(),
    ]).then(([aRes, mRes, fRes, annRes, pRes]) => {
      setAttendance(aRes.status==='fulfilled' ? (aRes.value.data.data||[]) : []);
      setMarks(mRes.status==='fulfilled' ? (mRes.value.data.data||[]) : []);
      setFees(fRes.status==='fulfilled' ? (fRes.value.data.data||[]) : []);
      setAnnouncements(annRes.status==='fulfilled' ? (annRes.value.data.data||[]).slice(0,5) : []);
      setProfile(pRes.status==='fulfilled' ? pRes.value.data.data : null);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return <PageLoader text="Loading your dashboard…" />;

  const avgAttendance = attendance.length > 0
    ? (attendance.reduce((s, a) => s + (a.percentage || 0), 0) / attendance.length).toFixed(1) : 0;
  const pendingFees = fees.filter(f => f.status !== 'PAID').reduce((s, f) => s + (f.amount || 0), 0);
  const avgMarks = marks.length > 0
    ? (marks.reduce((s, m) => s + (m.totalMarks > 0 ? (m.marksObtained / m.totalMarks) * 100 : 0), 0) / marks.length).toFixed(1) : 0;
  const lowAttendance = attendance.filter(a => (a.percentage || 0) < 75);

  const marksData = marks.slice(0, 6).map(m => ({
    subject: m.subject?.name?.substring(0, 10) || 'Unknown',
    score: m.totalMarks > 0 ? Math.round((m.marksObtained / m.totalMarks) * 100) : 0,
    fill: m.totalMarks > 0 && (m.marksObtained / m.totalMarks) >= 0.75 ? 'var(--role-faculty)' : 'var(--role-student)',
  }));

  const getGradeColor = p => p >= 75 ? 'var(--brand-success)' : p >= 50 ? 'var(--brand-warning)' : 'var(--brand-danger)';
  const getGrade = p => p >= 90 ? 'A+' : p >= 80 ? 'A' : p >= 70 ? 'B' : p >= 60 ? 'C' : p >= 50 ? 'D' : 'F';

  return (
    <div className="animate-fade-up">
      {/* Page header */}
      <div className="page-header">
        <div className="page-title-group">
          <h1 className="page-title">Welcome back, {user?.name?.split(' ')[0]} 👋</h1>
          <p className="page-subtitle">Here's your academic overview for today</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={() => navigate('/student/scan')}>
            📱 Scan QR Attendance
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="stat-grid">
        <StatCard icon="✅" label="Avg. Attendance" value={`${avgAttendance}%`} color={getGradeColor(Number(avgAttendance))} onClick={() => navigate('/student/attendance')} delay="0s" trend={lowAttendance.length > 0 ? `⚠️ ${lowAttendance.length} below 75%` : '✅ All subjects OK'} />
        <StatCard icon="📝" label="Avg. Score" value={`${avgMarks}%`} color={getGradeColor(Number(avgMarks))} onClick={() => navigate('/student/marks')} delay="0.05s" trend={`Grade: ${getGrade(Number(avgMarks))}`} />
        <StatCard icon="📚" label="Subjects" value={attendance.length} color="var(--brand-primary)" delay="0.1s" trend="Enrolled this semester" onClick={() => navigate('/student/subjects')} />
        <StatCard icon="💰" label="Pending Fees" value={`₹${(pendingFees/1000).toFixed(1)}K`} color={pendingFees > 0 ? 'var(--brand-danger)' : 'var(--brand-success)'} onClick={() => navigate('/fees')} delay="0.15s" trend={pendingFees > 0 ? 'Payment due' : 'All paid ✅'} />
      </div>

      {/* Alerts */}
      {lowAttendance.length > 0 && (
        <div className="alert alert-warning animate-fade-up stagger-2">
          <span className="alert-icon">⚠️</span>
          <div className="alert-content">
            <div className="alert-title">Low Attendance Alert</div>
            {lowAttendance.map(a => (
              <span key={a.subjectId} style={{ marginRight:8 }}>
                {a.subject?.name || a.subjectName}: <strong>{a.percentage?.toFixed(1)}%</strong>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="quick-links">
        {[
          { icon:'📚', label:'My Subjects',  path:'/student/subjects',    color:'var(--accent)', desc:'Curriculum' },
          { icon:'📱', label:'Scan QR',      path:'/student/scan',        color:'var(--role-faculty)', desc:'Mark attendance' },
          { icon:'📝', label:'My Marks',     path:'/student/marks',       color:'var(--role-admin)', desc:'View grades' },
          { icon:'✅', label:'Attendance',   path:'/student/attendance',  color:'var(--role-hod)', desc:'Track records' },
          { icon:'📌', label:'Assignments',  path:'/student/assignments', color:'var(--role-student)', desc:'Submit work' },
          { icon:'📅', label:'Timetable',    path:'/timetable',           color:'var(--brand-primary)', desc:'Class schedule' },
          { icon:'💰', label:'My Fees',      path:'/fees',                color: pendingFees > 0 ? '#ef4444' : 'var(--role-faculty)', desc:`₹${pendingFees.toLocaleString()} pending` },
          { icon:'📖', label:'Library',      path:'/library',             color:'#0891b2', desc:'Borrow books' },
        ].map(q => (
          <div key={q.path} className="quick-link-card animate-fade-up" style={{ '--qlc': q.color }} onClick={() => navigate(q.path)}>
            <div className="quick-link-icon" style={{ background: q.color + '18' }}>{q.icon}</div>
            <div className="quick-link-label">{q.label}</div>
            <div className="quick-link-desc">{q.desc}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-2 gap-6">
        {/* Attendance progress */}
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Attendance by Subject</div>
              <div className="card-subtitle">75% minimum required</div>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('/student/attendance')}>View All →</button>
          </div>
          {attendance.length === 0 ? <EmptyState icon="✅" title="No attendance records" /> : (
            <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
              {attendance.slice(0, 5).map(a => (
                <ProgressBar
                  key={a.subjectId}
                  value={a.percentage || 0}
                  label={a.subject?.name || a.subjectName || 'Unknown'}
                />
              ))}
              {attendance.length > 5 && (
                <button className="btn btn-ghost btn-sm" onClick={() => navigate('/student/attendance')}>
                  +{attendance.length - 5} more subjects
                </button>
              )}
            </div>
          )}
        </div>

        {/* Marks chart */}
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Recent Marks</div>
              <div className="card-subtitle">Score by subject (%)</div>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('/student/marks')}>View All →</button>
          </div>
          {marksData.length === 0 ? <EmptyState icon="📝" title="No marks recorded" /> : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={marksData} margin={{ top:0, right:0, bottom:0, left:-20 }}>
                <XAxis dataKey="subject" tick={{ fontSize:11, fill:'var(--text-tertiary)' }} axisLine={false} tickLine={false} />
                <YAxis domain={[0,100]} tick={{ fontSize:11, fill:'var(--text-tertiary)' }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(v) => [`${v}%`, 'Score']} contentStyle={{ borderRadius:8, border:'1px solid var(--border-light)', fontSize:12 }} />
                <Bar dataKey="score" radius={[4,4,0,0]}>
                  {marksData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Announcements */}
        <div className="card" style={{ gridColumn:'1 / -1' }}>
          <div className="card-header">
            <div className="card-title">📢 Latest Announcements</div>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('/announcements')}>View All →</button>
          </div>
          {announcements.length === 0 ? <EmptyState icon="📢" title="No announcements" /> : (
            <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
              {announcements.map(a => (
                <div key={a.id} className="data-item">
                  <div style={{ fontSize:20, flexShrink:0 }}>{a.type === 'URGENT' ? '🚨' : '📢'}</div>
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ fontWeight:600, fontSize:13, color:'var(--text-primary)' }}>{a.title}</div>
                    <div style={{ fontSize:12, color:'var(--text-tertiary)', marginTop:2 }}>{a.content?.substring(0,120)}{a.content?.length > 120 ? '…' : ''}</div>
                  </div>
                  <div style={{ fontSize:11, color:'var(--text-tertiary)', flexShrink:0 }}>
                    {a.createdAt ? new Date(a.createdAt).toLocaleDateString() : ''}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
