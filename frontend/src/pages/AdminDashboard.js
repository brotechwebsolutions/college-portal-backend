import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { adminService } from '../services/adminService';
import { commonService } from '../services/commonService';
import { StatCard, PageLoader, EmptyState, Modal, SearchInput } from '../components/UI';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';

const PIE_COLORS = ['var(--role-admin)','var(--role-hod)','var(--role-faculty)','var(--role-student)','#ef4444'];

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background:'var(--bg-card)', border:'1px solid var(--border-light)', borderRadius:'var(--r-md)', padding:'10px 14px', boxShadow:'var(--shadow-lg)', fontSize:13 }}>
      <p style={{ fontWeight:700, color:'var(--text-primary)', marginBottom:4 }}>{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }}>{p.name}: <strong>{p.value}</strong></p>
      ))}
    </div>
  );
};

export default function AdminDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats]       = useState(null);
  const [students, setStudents] = useState([]);
  const [faculty, setFaculty]   = useState([]);
  const [depts, setDepts]       = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [tab, setTab]           = useState('overview');
  const [resetResult, setResetResult] = useState(null);
  const [search, setSearch]     = useState('');

  const load = () => {
    setLoading(true);
    Promise.all([
      adminService.getDashboard(), adminService.getUsers('STUDENT'),
      adminService.getUsers('FACULTY'), adminService.getDepartments(),
      adminService.getAllSubjects(),
    ]).then(([s, stu, fac, d, sub]) => {
      setStats(s.data.data);
      setStudents(stu.data.data || []);
      setFaculty(fac.data.data || []);
      setDepts(d.data.data || []);
      setSubjects(sub.data.data || []);
    }).catch(() => {}).finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleDelete = async (id) => {
    if (!window.confirm('Permanently delete this user?')) return;
    try { await adminService.deleteUser(id); load(); } catch { alert('Delete failed'); }
  };

  const handleReset = async (id) => {
    try { const r = await adminService.resetPassword(id); setResetResult(r.data.data); } catch { alert('Reset failed'); }
  };

  if (loading) return <PageLoader text="Loading dashboard…" />;

  const filteredStudents = students.filter(s =>
    !search ||
    s.name?.toLowerCase().includes(search.toLowerCase()) ||
    s.email?.toLowerCase().includes(search.toLowerCase()) ||
    s.generatedId?.toLowerCase().includes(search.toLowerCase())
  );

  const filteredFaculty = faculty.filter(f =>
    !search ||
    f.name?.toLowerCase().includes(search.toLowerCase()) ||
    f.email?.toLowerCase().includes(search.toLowerCase())
  );

  const pieData = [
    { name:'Students', value: stats?.totalStudents || 0 },
    { name:'Faculty',  value: stats?.totalFaculty || 0 },
    { name:'HODs',     value: stats?.totalHods || 0 },
  ].filter(d => d.value > 0);

  const barData = depts.slice(0, 8).map((d, i) => ({
    name: d.name?.length > 8 ? d.name.substring(0, 8) + '…' : d.name,
    Students: students.filter(s => s.departmentId === d.id).length,
    Faculty:  faculty.filter(f => f.departmentId === d.id).length,
    fill: PIE_COLORS[i % PIE_COLORS.length],
  }));

  const TABS = ['overview', 'students', 'faculty', 'departments', 'subjects'];

  return (
    <div className="animate-fade-up">
      {/* Page Header */}
      <div className="page-header">
        <div className="page-title-group">
          <h1 className="page-title">Admin Dashboard</h1>
          <p className="page-subtitle">Welcome back, {user?.name} · {new Date().toLocaleDateString('en-IN', { weekday:'long', year:'numeric', month:'long', day:'numeric' })}</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-secondary" onClick={() => navigate('/admin/users')}>👥 Manage Users</button>
          <button className="btn btn-primary" onClick={() => navigate('/admin/bulk-upload')}>📤 Bulk Upload</button>
        </div>
      </div>

      {/* Stats */}
      <div className="stat-grid">
        {[
          { icon:'👥', label:'Total Students', value: stats?.totalStudents ?? '—', color:'var(--role-admin)', path:'/admin/users', delay:'0s' },
          { icon:'👨‍🏫', label:'Total Faculty',  value: stats?.totalFaculty  ?? '—', color:'var(--role-hod)', path:'/admin/users', delay:'0.05s' },
          { icon:'🏛️', label:'Departments',    value: stats?.totalDepts    ?? depts.length, color:'var(--role-faculty)', path:'/admin/departments', delay:'0.1s' },
          { icon:'📚', label:'Subjects',       value: stats?.totalSubjects ?? subjects.length, color:'var(--role-student)', path:'/admin/subjects', delay:'0.15s' },
        ].map(s => (
          <StatCard key={s.label} {...s} onClick={() => navigate(s.path)} />
        ))}
      </div>

      {/* Tabs */}
      <div className="tabs">
        {TABS.map(t => (
          <button key={t} className={`tab-btn ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {/* Overview Tab */}
      {tab === 'overview' && (
        <div className="grid grid-2 gap-6">
          {/* Bar Chart */}
          <div className="card">
            <div className="card-header">
              <div>
                <div className="card-title">Students by Department</div>
                <div className="card-subtitle">Distribution across departments</div>
              </div>
            </div>
            {barData.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={barData} margin={{ top:0, right:0, bottom:0, left:-20 }}>
                  <XAxis dataKey="name" tick={{ fontSize:11, fill:'var(--text-tertiary)' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize:11, fill:'var(--text-tertiary)' }} axisLine={false} tickLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="Students" radius={[4,4,0,0]} fill="var(--role-admin)" />
                  <Bar dataKey="Faculty" radius={[4,4,0,0]} fill="var(--role-hod)" />
                </BarChart>
              </ResponsiveContainer>
            ) : <EmptyState icon="📊" title="No department data" />}
          </div>

          {/* Pie Chart */}
          <div className="card">
            <div className="card-header">
              <div>
                <div className="card-title">User Distribution</div>
                <div className="card-subtitle">By role</div>
              </div>
            </div>
            {pieData.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={3} dataKey="value">
                    {pieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i]} />)}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                  <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize:12 }} />
                </PieChart>
              </ResponsiveContainer>
            ) : <EmptyState icon="📊" title="No user data" />}
          </div>

          {/* Quick actions */}
          <div className="card" style={{ gridColumn:'1 / -1' }}>
            <div className="card-header">
              <div className="card-title">Quick Actions</div>
            </div>
            <div className="quick-links" style={{ marginBottom: 0 }}>
              {[
                { icon:'👤', label:'Add User',       path:'/admin/users',       color:'var(--role-admin)', desc:'Create account' },
                { icon:'🏛️', label:'Add Department', path:'/admin/departments', color:'var(--role-hod)', desc:'New department' },
                { icon:'📚', label:'Add Subject',    path:'/admin/subjects',    color:'var(--role-faculty)', desc:'New subject' },
                { icon:'📤', label:'Bulk Upload',    path:'/admin/bulk-upload', color:'var(--role-student)', desc:'Import CSV' },
                { icon:'📅', label:'Timetable',      path:'/timetable',         color:'var(--brand-primary)', desc:'Manage schedule' },
                { icon:'📢', label:'Announcement',   path:'/announcements',     color:'#ec4899', desc:'Post notice' },
                { icon:'💰', label:'Fee Mgmt',       path:'/fees',              color:'#ef4444', desc:'Manage fees' },
                { icon:'📖', label:'Library',        path:'/library',           color:'var(--role-hod)', desc:'Book catalog' },
              ].map(q => (
                <div key={q.path} className="quick-link-card" style={{ '--qlc': q.color }} onClick={() => navigate(q.path)}>
                  <div className="quick-link-icon" style={{ background: q.color + '18' }}>{q.icon}</div>
                  <div className="quick-link-label">{q.label}</div>
                  <div className="quick-link-desc">{q.desc}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Students Tab */}
      {tab === 'students' && (
        <div className="card p-0">
          <div className="card-header" style={{ padding:'16px 20px' }}>
            <div>
              <div className="card-title">Students ({filteredStudents.length})</div>
              <div className="card-subtitle">All enrolled students</div>
            </div>
            <SearchInput value={search} onChange={setSearch} placeholder="Search students…" style={{ width: 240 }} />
          </div>
          {filteredStudents.length === 0 ? (
            <EmptyState icon="👨‍🎓" title="No students found" />
          ) : (
            <div className="table-wrapper" style={{ border:'none', borderRadius:0 }}>
              <table className="table">
                <thead><tr><th>Student</th><th>ID</th><th>Department</th><th>Actions</th></tr></thead>
                <tbody>
                  {filteredStudents.slice(0,50).map(s => {
                    const dept = depts.find(d => d.id === s.departmentId);
                    return (
                      <tr key={s.id}>
                        <td>
                          <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                            <div className="avatar avatar-sm" style={{ background:'var(--role-admin)', fontSize:12 }}>
                              {s.name?.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <div style={{ fontWeight:600, fontSize:13 }}>{s.name}</div>
                              <div style={{ fontSize:11, color:'var(--text-tertiary)' }}>{s.email}</div>
                            </div>
                          </div>
                        </td>
                        <td><span className="code-text">{s.generatedId || '—'}</span></td>
                        <td><span className="badge badge-purple">{dept?.name || '—'}</span></td>
                        <td>
                          <div className="table-actions">
                            <button className="btn btn-secondary btn-sm" onClick={() => handleReset(s.id)}>🔑 Reset</button>
                            <button className="btn btn-danger btn-sm" onClick={() => handleDelete(s.id)}>🗑️</button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Faculty Tab */}
      {tab === 'faculty' && (
        <div className="card p-0">
          <div className="card-header" style={{ padding:'16px 20px' }}>
            <div>
              <div className="card-title">Faculty ({filteredFaculty.length})</div>
              <div className="card-subtitle">All faculty members</div>
            </div>
            <SearchInput value={search} onChange={setSearch} placeholder="Search faculty…" style={{ width: 240 }} />
          </div>
          {filteredFaculty.length === 0 ? <EmptyState icon="👨‍🏫" title="No faculty found" /> : (
            <div className="table-wrapper" style={{ border:'none', borderRadius:0 }}>
              <table className="table">
                <thead><tr><th>Faculty</th><th>Department</th><th>Actions</th></tr></thead>
                <tbody>
                  {filteredFaculty.slice(0,50).map(f => {
                    const dept = depts.find(d => d.id === f.departmentId);
                    return (
                      <tr key={f.id}>
                        <td>
                          <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                            <div className="avatar avatar-sm" style={{ background:'var(--role-hod)', fontSize:12 }}>
                              {f.name?.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <div style={{ fontWeight:600, fontSize:13 }}>{f.name}</div>
                              <div style={{ fontSize:11, color:'var(--text-tertiary)' }}>{f.email}</div>
                            </div>
                          </div>
                        </td>
                        <td><span className="badge badge-cyan">{dept?.name || '—'}</span></td>
                        <td>
                          <div className="table-actions">
                            <button className="btn btn-secondary btn-sm" onClick={() => handleReset(f.id)}>🔑 Reset</button>
                            <button className="btn btn-danger btn-sm" onClick={() => handleDelete(f.id)}>🗑️</button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Departments Tab */}
      {tab === 'departments' && (
        <div className="card p-0">
          <div className="card-header" style={{ padding:'16px 20px' }}>
            <div className="card-title">Departments ({depts.length})</div>
            <button className="btn btn-primary btn-sm" onClick={() => navigate('/admin/departments')}>+ Add Department</button>
          </div>
          {depts.length === 0 ? <EmptyState icon="🏛️" title="No departments" /> : (
            <div className="table-wrapper" style={{ border:'none', borderRadius:0 }}>
              <table className="table">
                <thead><tr><th>Department</th><th>Code</th><th>HOD</th><th>Students</th><th>Faculty</th></tr></thead>
                <tbody>
                  {depts.map((d, i) => {
                    const hod = d.hod;
                    const stuCount = students.filter(s => s.departmentId === d.id).length;
                    const facCount = faculty.filter(f => f.departmentId === d.id).length;
                    return (
                      <tr key={d.id}>
                        <td>
                          <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                            <div style={{ width:8, height:8, borderRadius:'50%', background:PIE_COLORS[i%5], flexShrink:0 }} />
                            <span style={{ fontWeight:600 }}>{d.name}</span>
                          </div>
                        </td>
                        <td><span className="code-text">{d.code || '—'}</span></td>
                        <td style={{ fontSize:13, color:'var(--text-secondary)' }}>{hod?.name || <span style={{ color:'var(--text-muted)' }}>Unassigned</span>}</td>
                        <td><span className="badge badge-purple">{stuCount}</span></td>
                        <td><span className="badge badge-cyan">{facCount}</span></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Subjects Tab */}
      {tab === 'subjects' && (
        <div className="card p-0">
          <div className="card-header" style={{ padding:'16px 20px' }}>
            <div className="card-title">Subjects ({subjects.length})</div>
            <button className="btn btn-primary btn-sm" onClick={() => navigate('/admin/subjects')}>+ Add Subject</button>
          </div>
          {subjects.length === 0 ? <EmptyState icon="📚" title="No subjects" /> : (
            <div className="table-wrapper" style={{ border:'none', borderRadius:0 }}>
              <table className="table">
                <thead><tr><th>Subject</th><th>Code</th><th>Department</th><th>Semester</th><th>Faculty</th></tr></thead>
                <tbody>
                  {subjects.map(s => {
                    const dept = depts.find(d => d.id === s.departmentId);
                    return (
                      <tr key={s.id}>
                        <td style={{ fontWeight:600 }}>{s.name}</td>
                        <td><span className="code-text">{s.code}</span></td>
                        <td><span className="badge badge-purple">{dept?.name || '—'}</span></td>
                        <td><span className="badge badge-info">Sem {s.semester}</span></td>
                        <td style={{ fontSize:13, color:'var(--text-secondary)' }}>{s.faculty?.name || <span style={{ color:'var(--text-muted)' }}>Unassigned</span>}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Password Reset Modal */}
      {resetResult && (
        <div className="modal-backdrop" onClick={() => setResetResult(null)}>
          <div className="modal modal-sm" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">🔑 Password Reset</h3>
              <button className="modal-close" onClick={() => setResetResult(null)}>✕</button>
            </div>
            <div className="modal-body">
              <p style={{ fontSize:13, color:'var(--text-secondary)', marginBottom:12 }}>New temporary password:</p>
              <div style={{ background:'var(--bg-secondary)', border:'1px solid var(--border-light)', borderRadius:'var(--r-md)', padding:'12px 16px', textAlign:'center' }}>
                <span className="font-mono" style={{ fontSize:20, fontWeight:700, color:'var(--brand-primary)', letterSpacing:4 }}>
                  {resetResult?.temporaryPassword || resetResult}
                </span>
              </div>
              <p style={{ fontSize:12, color:'var(--text-tertiary)', marginTop:12 }}>Share this with the user. They will be prompted to change it on next login.</p>
            </div>
            <div className="modal-footer">
              <button className="btn btn-primary" onClick={() => setResetResult(null)}>Done</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
