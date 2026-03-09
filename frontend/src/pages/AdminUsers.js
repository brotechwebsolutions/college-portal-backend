import React, { useEffect, useState } from 'react';
import { adminService } from '../services/adminService';

const TABS = [
  { key: 'STUDENT', label: '👨‍🎓 Students', color: '#ec4899' },
  { key: 'FACULTY', label: '👨‍🏫 Faculty',  color: 'var(--role-faculty)' },
  { key: 'HOD',     label: '🎓 HODs',       color: 'var(--role-hod)' },
];

const INITIAL_FORM = {
  email: '', name: '', phone: '',
  departmentId: '', designation: '', qualification: '',
  semester: 1, section: 'A', rollNumber: '', batch: '',
};

export default function AdminUsers() {
  const [tab, setTab] = useState('STUDENT');
  const [users, setUsers] = useState([]);
  const [depts, setDepts] = useState([]);
  const [form, setForm] = useState(INITIAL_FORM);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [createdUser, setCreatedUser] = useState(null);
  const [resetResult, setResetResult] = useState(null);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [search, setSearch] = useState('');

  const loadUsers = () => {
    setLoading(true);
    adminService.getUsers(tab)
      .then(r => setUsers(r.data.data || []))
      .catch(() => setUsers([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    adminService.getDepartments().then(r => setDepts(r.data.data || [])).catch(() => {});
  }, []);

  useEffect(() => { loadUsers(); setSearch(''); }, [tab]);

  const handleCreate = async (e) => {
    e.preventDefault(); setError(''); setCreatedUser(null);
    try {
      const createFn = tab === 'HOD' ? adminService.createHod :
                       tab === 'FACULTY' ? adminService.createFaculty : adminService.createStudent;
      const res = await createFn(form);
      setCreatedUser(res.data.data);
      setForm(INITIAL_FORM);
      setShowForm(false);
      setMsg(`✅ ${tab} created successfully!`);
      loadUsers();
    } catch (err) { setError(err.response?.data?.message || 'Failed to create user'); }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Permanently delete "${name}"? This cannot be undone.`)) return;
    try { await adminService.deleteUser(id); setMsg('✅ User deleted.'); loadUsers(); }
    catch(e) { setMsg('❌ Delete failed'); }
  };

  const handleReset = async (id) => {
    try { const r = await adminService.resetPassword(id); setResetResult(r.data.data); }
    catch(e) { setMsg('❌ Reset failed'); }
  };

  const filtered = users.filter(u =>
    !search || u.name?.toLowerCase().includes(search.toLowerCase()) ||
    u.email?.toLowerCase().includes(search.toLowerCase()) ||
    u.generatedId?.toLowerCase().includes(search.toLowerCase())
  );

  const roleColor = TABS.find(t => t.key === tab)?.color || '#fff';

  return (
    <div style={{ animation: 'fadeUp 0.4s ease' }}>
      <style>{`@keyframes fadeUp{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:translateY(0)}}`}</style>
      <div className="page-header flex-between">
        <div><h1>👥 User Management</h1><p>Create and manage all user accounts</p></div>
        <button className="btn btn-primary" onClick={() => { setShowForm(s => !s); setError(''); setCreatedUser(null); }}>
          {showForm ? '✕ Cancel' : `+ Add ${tab === 'HOD' ? 'HOD' : tab === 'FACULTY' ? 'Faculty' : 'Student'}`}
        </button>
      </div>

      {msg && <div className={`alert ${msg.startsWith('✅') ? 'alert-success' : 'alert-error'}`} style={{ marginBottom: 16 }}>{msg}<button onClick={() => setMsg('')} style={{ marginLeft: 10, background: 'none', border: 'none', cursor: 'pointer', color: 'inherit', fontSize: 16 }}>×</button></div>}

      {/* Created User Card */}
      {createdUser && (
        <div className="card" style={{ marginBottom: 20, borderLeft: '4px solid var(--role-faculty)', background: 'rgba(16,185,129,0.07)' }}>
          <div style={{ fontWeight: 800, fontSize: 15, marginBottom: 8, color: '#34d399' }}>✅ User Created Successfully!</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(200px,1fr))', gap: 8, fontSize: 13 }}>
            {[['Name', createdUser?.name], ['Email', createdUser?.email], ['ID', createdUser?.generatedId], ['Temp Password', createdUser?.tempPassword]].map(([k,v]) => v && (
              <div key={k} style={{ background: 'rgba(255,255,255,0.04)', borderRadius: 8, padding: '8px 12px' }}>
                <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.35)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 2 }}>{k}</div>
                <div style={{ fontWeight: 700, color: k === 'Temp Password' ? '#fbbf24' : '#f0f4ff', wordBreak: 'break-all' }}>{v}</div>
              </div>
            ))}
          </div>
          <button className="btn btn-outline btn-sm" style={{ marginTop: 10 }} onClick={() => setCreatedUser(null)}>Dismiss</button>
        </div>
      )}

      {/* Reset Result */}
      {resetResult && (
        <div className="card" style={{ marginBottom: 16, borderLeft: '4px solid var(--role-student)' }}>
          <div style={{ fontWeight: 700, color: '#fbbf24', marginBottom: 6 }}>🔑 Password Reset</div>
          <div style={{ fontSize: 13 }}>New temp password for <strong>{resetResult?.name}</strong>: <code style={{ background: 'rgba(255,255,255,0.1)', padding: '2px 8px', borderRadius: 4, color: '#fbbf24' }}>{resetResult?.tempPassword}</code></div>
          <button className="btn btn-outline btn-sm" style={{ marginTop: 8 }} onClick={() => setResetResult(null)}>Dismiss</button>
        </div>
      )}

      {/* Create Form */}
      {showForm && (
        <div className="card" style={{ marginBottom: 24 }}>
          <h3 style={{ fontWeight: 800, fontSize: 15, marginBottom: 20 }}>Create {tab === 'HOD' ? 'HOD' : tab === 'FACULTY' ? 'Faculty' : 'Student'}</h3>
          {error && <div className="alert alert-error" style={{ marginBottom: 16 }}>{error}</div>}
          <form onSubmit={handleCreate}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div className="form-group">
                <label>Full Name *</label>
                <input className="form-control" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Full name" required />
              </div>
              <div className="form-group">
                <label>Email *</label>
                <input type="email" className="form-control" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="email@example.com" required />
              </div>
              <div className="form-group">
                <label>Phone</label>
                <input className="form-control" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="+91 9876543210" />
              </div>
              <div className="form-group">
                <label>Department</label>
                <select className="form-control" value={form.departmentId} onChange={e => setForm({ ...form, departmentId: e.target.value })}>
                  <option value="">— Select Department —</option>
                  {depts.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </div>
              {(tab === 'FACULTY' || tab === 'HOD') && (
                <>
                  <div className="form-group">
                    <label>Designation</label>
                    <input className="form-control" value={form.designation} onChange={e => setForm({ ...form, designation: e.target.value })} placeholder="Assistant Professor" />
                  </div>
                  <div className="form-group">
                    <label>Qualification</label>
                    <input className="form-control" value={form.qualification} onChange={e => setForm({ ...form, qualification: e.target.value })} placeholder="M.Tech, PhD" />
                  </div>
                </>
              )}
              {tab === 'STUDENT' && (
                <>
                  <div className="form-group">
                    <label>Semester</label>
                    <select className="form-control" value={form.semester} onChange={e => setForm({ ...form, semester: Number(e.target.value) })}>
                      {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s}>Semester {s}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Section</label>
                    <select className="form-control" value={form.section} onChange={e => setForm({ ...form, section: e.target.value })}>
                      {['A','B','C','D'].map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Roll Number</label>
                    <input className="form-control" value={form.rollNumber} onChange={e => setForm({ ...form, rollNumber: e.target.value })} placeholder="21CS001" />
                  </div>
                  <div className="form-group">
                    <label>Batch</label>
                    <input className="form-control" value={form.batch} onChange={e => setForm({ ...form, batch: e.target.value })} placeholder="2021-2025" />
                  </div>
                </>
              )}
            </div>
            <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
              <button type="submit" className="btn btn-primary">👤 Create User</button>
              <button type="button" className="btn btn-outline" onClick={() => setShowForm(false)}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      {/* Role Tabs */}
      <div className="tabs" style={{ marginBottom: 16 }}>
        {TABS.map(t => (
          <button key={t.key} className={`tab-btn ${tab === t.key ? 'active' : ''}`} onClick={() => setTab(t.key)}>
            {t.label} {tab === t.key ? `(${users.length})` : ''}
          </button>
        ))}
      </div>

      {/* Search */}
      <div style={{ marginBottom: 16 }}>
        <input className="form-control" style={{ maxWidth: 320 }} value={search}
          onChange={e => setSearch(e.target.value)} placeholder="🔍 Search by name, email or ID..." />
      </div>

      {/* Users Table */}
      {loading ? (
        <div className="card empty-state"><div className="es-icon">⏳</div><h3>Loading...</h3></div>
      ) : filtered.length === 0 ? (
        <div className="card empty-state"><div className="es-icon">👤</div><h3>No {tab.toLowerCase()}s found</h3></div>
      ) : (
        <div className="card" style={{ overflowX: 'auto' }}>
          <table className="table">
            <thead>
              <tr>
                <th>#</th>
                <th>Name</th>
                <th>Email</th>
                <th>ID</th>
                {tab === 'STUDENT' && <><th>Sem</th><th>Section</th><th>Batch</th></>}
                {(tab === 'FACULTY' || tab === 'HOD') && <><th>Dept</th><th>Designation</th></>}
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((u, i) => (
                <tr key={u.id}>
                  <td style={{ color: 'rgba(255,255,255,0.3)', fontSize: 12 }}>{i + 1}</td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div style={{ width: 32, height: 32, borderRadius: '50%', background: `linear-gradient(135deg,${roleColor},${roleColor}88)`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 13, color: '#fff', flexShrink: 0 }}>
                        {u.name?.charAt(0)}
                      </div>
                      <span style={{ fontWeight: 600 }}>{u.name}</span>
                    </div>
                  </td>
                  <td style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)' }}>{u.email}</td>
                  <td><code style={{ fontSize: 11, background: 'rgba(255,255,255,0.07)', padding: '2px 6px', borderRadius: 4 }}>{u.generatedId || '—'}</code></td>
                  {tab === 'STUDENT' && (
                    <>
                      <td>{u.semester}</td>
                      <td>{u.section}</td>
                      <td style={{ fontSize: 12 }}>{u.batch || '—'}</td>
                    </>
                  )}
                  {(tab === 'FACULTY' || tab === 'HOD') && (
                    <>
                      <td style={{ fontSize: 12 }}>{u.departmentName || '—'}</td>
                      <td style={{ fontSize: 12 }}>{u.designation || '—'}</td>
                    </>
                  )}
                  <td>
                    <span className={`badge ${u.active !== false ? 'badge-success' : 'badge-danger'}`}>
                      {u.active !== false ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button className="btn btn-outline btn-sm" onClick={() => handleReset(u.id)} title="Reset Password">🔑</button>
                      <button className="btn btn-danger btn-sm" onClick={() => handleDelete(u.id, u.name)} title="Delete">🗑</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
