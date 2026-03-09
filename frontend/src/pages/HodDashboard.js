/* HOD Dashboard v9 */
import React, { useEffect, useState } from 'react';
import { hodService } from '../services/hodService';
import { commonService } from '../services/commonService';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { PageLoader, StatCard, Card, EmptyState, Avatar, Modal, Tabs, SearchInput, TableWrapper } from '../components/UI';

export default function HodDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [faculty, setFaculty] = useState([]);
  const [students, setStudents] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('overview');
  const [resetResult, setResetResult] = useState(null);
  const [search, setSearch] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const [pRes, fRes, stuRes, sRes] = await Promise.all([
        commonService.getProfile(), hodService.getFaculty(),
        hodService.getStudents(), hodService.getAllSubjects(),
      ]);
      setProfile(pRes.data.data);
      setFaculty(fRes.data.data || []);
      setStudents(stuRes.data.data || []);
      setSubjects(sRes.data.data || []);
    } catch {} finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleDelete = async (id) => {
    const name = [...faculty,...students].find(u=>u.id===id)?.name||'this user';
    if (!window.confirm(`Permanently delete "${name}"?`)) return;
    try {
      await hodService.deleteUser(id);
      setFaculty(p=>p.filter(u=>u.id!==id));
      setStudents(p=>p.filter(u=>u.id!==id));
    } catch { alert('Delete failed'); }
  };

  const handleReset = async (id) => {
    try { const r = await hodService.resetPassword(id); setResetResult(r.data.data); }
    catch { alert('Reset failed'); }
  };

  if (loading) return <PageLoader text="Loading department data…" />;

  const color = '#0891b2';

  const filteredStudents = students.filter(s =>
    !search || [s.name, s.email, s.generatedId].some(v => v?.toLowerCase().includes(search.toLowerCase()))
  );
  const filteredFaculty = faculty.filter(f =>
    !search || [f.name, f.email].some(v => v?.toLowerCase().includes(search.toLowerCase()))
  );

  const TABS = [
    { value:'overview', label:'Overview',  icon:'📊' },
    { value:'faculty',  label:`Faculty (${faculty.length})`,  icon:'👨‍🏫' },
    { value:'students', label:`Students (${students.length})`,icon:'👨‍🎓' },
    { value:'subjects', label:'Subjects',  icon:'📚' },
  ];

  return (
    <div className="animate-fade-up">
      <Modal open={!!resetResult} onClose={() => setResetResult(null)} title="Password Reset" size="sm">
        <div style={{ textAlign:'center' }}>
          <div style={{ fontSize:38, marginBottom:10 }}>🔑</div>
          <p style={{ color:'var(--text-secondary)', marginBottom:14 }}>Temporary password for the user</p>
          <div style={{
            background:'var(--bg-secondary)', border:'1.5px solid var(--brand-primary)',
            borderRadius:'var(--r-md)', padding:'14px 18px',
          }}>
            <div style={{ fontSize:24, fontWeight:800, color:'var(--brand-primary)', fontFamily:'JetBrains Mono,monospace', letterSpacing:4 }}>
              {resetResult?.tempPassword}
            </div>
            <div style={{ fontSize:11, color:'var(--text-secondary)', marginTop:5 }}>{resetResult?.email}</div>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-primary w-full" onClick={() => setResetResult(null)}>Done</button>
        </div>
      </Modal>

      {/* Hero */}
      <div className="hero-banner" style={{ marginBottom:20 }}>
        <div style={{ position:'absolute', inset:0, borderRadius:'inherit', background:`linear-gradient(135deg,${color}08,transparent 60%)`, pointerEvents:'none' }} />
        <div className="hero-inner">
          <div className="avatar avatar-xl" style={{ background:`linear-gradient(135deg,${color},#0284c7)`, border:`3px solid ${color}40` }}>
            {profile?.profilePicture
              ? <img src={profile?.profilePicture} alt="" style={{ width:'100%', height:'100%', objectFit:'cover' }} />
              : (user?.name?.charAt(0)||'?').toUpperCase()
            }
          </div>
          <div style={{ flex:1 }}>
            <div style={{ fontSize:11, color, fontWeight:700, letterSpacing:'.08em', textTransform:'uppercase', marginBottom:4 }}>🎓 Head of Department</div>
            <h1 style={{ fontSize:22, marginBottom:4 }}>Welcome, {user?.name?.split(' ')[0]}</h1>
            <div style={{ fontSize:13, color:'var(--text-secondary)' }}>🏛️ {profile?.departmentName || 'Department'}</div>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid-4" style={{ marginBottom:20 }}>
        <StatCard icon="👨‍🏫" label="Faculty Members" value={faculty.length}  color="#0891b2" delay=".05s" onClick={() => setTab('faculty')} />
        <StatCard icon="👨‍🎓" label="Students"        value={students.length} color="var(--brand-primary)" delay=".1s"  onClick={() => setTab('students')} />
        <StatCard icon="📚" label="Subjects"          value={subjects.length} color="#059669" delay=".15s" onClick={() => setTab('subjects')} />
        <StatCard icon="🎓" label="My Department"     value={profile?.departmentName?.substring(0,10)||'—'} color="#d97706" delay=".2s" />
      </div>

      <div style={{ marginBottom:18 }}>
        <Tabs tabs={TABS} active={tab} onChange={v => { setTab(v); setSearch(''); }} />
      </div>

      {tab === 'overview' && (
        <div className="grid-2" style={{ gap:20 }}>
          {/* Recent faculty */}
          <Card title="Faculty" actions={<button className="btn btn-secondary btn-sm" onClick={()=>setTab('faculty')}>View all →</button>}>
            {faculty.slice(0,5).map(f => (
              <div key={f.id} style={{ display:'flex', alignItems:'center', gap:10, padding:'9px 0', borderBottom:'1px solid var(--bg-secondary)' }}>
                <Avatar name={f.name} photo={f.profilePicture} size="sm" bg="linear-gradient(135deg,#059669,#047857)" />
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ fontWeight:600, fontSize:13, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{f.name}</div>
                  <div style={{ fontSize:11, color:'var(--text-secondary)' }}>{f.designation || 'Faculty'}</div>
                </div>
              </div>
            ))}
            {faculty.length === 0 && <EmptyState icon="👨‍🏫" title="No faculty" />}
          </Card>

          {/* Recent students */}
          <Card title="Recent Students" actions={<button className="btn btn-secondary btn-sm" onClick={()=>setTab('students')}>View all →</button>}>
            {students.slice(0,5).map(s => (
              <div key={s.id} style={{ display:'flex', alignItems:'center', gap:10, padding:'9px 0', borderBottom:'1px solid var(--bg-secondary)' }}>
                <Avatar name={s.name} photo={s.profilePicture} size="sm" bg="linear-gradient(135deg,#db2777,#9d174d)" />
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ fontWeight:600, fontSize:13, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{s.name}</div>
                  <div style={{ fontSize:11, color:'var(--text-secondary)' }}>Sem {s.semester||'—'} · {s.generatedId||''}</div>
                </div>
              </div>
            ))}
            {students.length === 0 && <EmptyState icon="👨‍🎓" title="No students" />}
          </Card>

          {/* Quick actions */}
          <Card title="Quick Actions" style={{ gridColumn:'1 / -1' }}>
            <div className="grid-auto-sm" style={{ gap:12 }}>
              {[
                { icon:'➕', label:'Add Faculty',   path:'/hod/faculty',         color:'#059669', bg:'#ecfdf5' },
                { icon:'➕', label:'Add Student',   path:'/hod/students',        color:'#db2777', bg:'#fdf2f8' },
                { icon:'📚', label:'Manage Subjects',path:'/hod/subjects',       color:'var(--brand-primary)', bg:'#eef2ff' },
                { icon:'✅', label:'Attendance',    path:'/faculty/attendance',  color:'#0891b2', bg:'#ecfeff' },
                { icon:'📝', label:'Marks',         path:'/faculty/marks',       color:'#d97706', bg:'#fffbeb' },
                { icon:'🏖️', label:'Leave Requests',path:'/leave/manage',       color:'var(--role-admin)', bg:'#f5f3ff' },
              ].map(a => (
                <div key={a.path} className="quick-link-card" onClick={() => navigate(a.path)}>
                  <div className="quick-link-icon" style={{ background:a.bg }}>{a.icon}</div>
                  <span className="quick-link-label" >{a.label}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {tab === 'faculty' && (
        <Card title={`Faculty Members (${filteredFaculty.length})`}
          actions={
            <div style={{ display:'flex', gap:8 }}>
              <SearchInput value={search} onChange={setSearch} placeholder="Search…" />
              <button className="btn btn-primary btn-sm" onClick={() => navigate('/hod/faculty')}>+ Add Faculty</button>
            </div>
          }
        >
          <TableWrapper>
            <table className="table">
              <thead><tr><th>Name</th><th>Email</th><th>Designation</th><th>Actions</th></tr></thead>
              <tbody>
                {filteredFaculty.length === 0
                  ? <tr><td colSpan={4} style={{ textAlign:'center', padding:28, color:'var(--text-secondary)' }}>No faculty found</td></tr>
                  : filteredFaculty.map(f => (
                    <tr key={f.id}>
                      <td>
                        <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                          <Avatar name={f.name} photo={f.profilePicture} size="sm" bg="linear-gradient(135deg,#059669,#047857)" />
                          <span style={{ fontWeight:600, fontSize:13.5 }}>{f.name}</span>
                        </div>
                      </td>
                      <td style={{ fontSize:13, color:'var(--text-secondary)' }}>{f.email}</td>
                      <td style={{ fontSize:13 }}>{f.designation || 'Faculty'}</td>
                      <td>
                        <div style={{ display:'flex', gap:6 }}>
                          <button className="btn btn-secondary btn-xs" onClick={() => handleReset(f.id)}>🔑</button>
                          <button className="btn btn-ghost btn-xs" onClick={() => handleDelete(f.id)}>🗑</button>
                        </div>
                      </td>
                    </tr>
                  ))
                }
              </tbody>
            </table>
          </TableWrapper>
        </Card>
      )}

      {tab === 'students' && (
        <Card title={`Students (${filteredStudents.length})`}
          actions={
            <div style={{ display:'flex', gap:8 }}>
              <SearchInput value={search} onChange={setSearch} placeholder="Search…" />
              <button className="btn btn-primary btn-sm" onClick={() => navigate('/hod/students')}>+ Add Student</button>
            </div>
          }
        >
          <TableWrapper>
            <table className="table">
              <thead><tr><th>Name</th><th>ID</th><th>Sem / Sec</th><th>Actions</th></tr></thead>
              <tbody>
                {filteredStudents.length === 0
                  ? <tr><td colSpan={4} style={{ textAlign:'center', padding:28, color:'var(--text-secondary)' }}>No students found</td></tr>
                  : filteredStudents.map(s => (
                    <tr key={s.id}>
                      <td>
                        <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                          <Avatar name={s.name} photo={s.profilePicture} size="sm" bg="linear-gradient(135deg,#db2777,#9d174d)" />
                          <div>
                            <div style={{ fontWeight:600, fontSize:13.5 }}>{s.name}</div>
                            <div style={{ fontSize:11.5, color:'var(--text-secondary)' }}>{s.email}</div>
                          </div>
                        </div>
                      </td>
                      <td><code style={{ fontSize:12 }}>{s.generatedId || '—'}</code></td>
                      <td><span className="badge badge-info">Sem {s.semester||'—'} / {s.section||'—'}</span></td>
                      <td>
                        <div style={{ display:'flex', gap:6 }}>
                          <button className="btn btn-secondary btn-xs" onClick={() => handleReset(s.id)}>🔑</button>
                          <button className="btn btn-ghost btn-xs" onClick={() => handleDelete(s.id)}>🗑</button>
                        </div>
                      </td>
                    </tr>
                  ))
                }
              </tbody>
            </table>
          </TableWrapper>
        </Card>
      )}

      {tab === 'subjects' && (
        <Card title="Subjects" actions={<button className="btn btn-primary btn-sm" onClick={() => navigate('/hod/subjects')}>Manage →</button>}>
          <div className="grid-3" style={{ gap:12 }}>
            {subjects.length === 0
              ? <div style={{ gridColumn:'1/-1' }}><EmptyState icon="📚" title="No subjects" /></div>
              : subjects.map(s => (
                <div key={s.id} style={{ padding:14, background:'var(--bg-secondary)', borderRadius:'var(--r-md)', border:'1px solid var(--border-light)' }}>
                  <div style={{ fontWeight:700, fontSize:13.5 }}>{s.name}</div>
                  <div style={{ fontSize:12, color:'var(--text-secondary)', marginTop:3 }}>{s.code} · Sem {s.semester}</div>
                  {s.facultyName && <div style={{ fontSize:11.5, color:'var(--brand-success)', marginTop:5 }}>👨‍🏫 {s.facultyName}</div>}
                </div>
              ))
            }
          </div>
        </Card>
      )}
    </div>
  );
}
