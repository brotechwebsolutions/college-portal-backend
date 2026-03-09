import React, { useEffect, useState } from 'react';
import { adminService } from '../services/adminService';
import { hodService } from '../services/hodService';

export default function AdminDepartments() {
  const [depts, setDepts] = useState([]);
  const [hods, setHods] = useState([]);
  const [form, setForm] = useState({ name: '', code: '', description: '' });
  const [showForm, setShowForm] = useState(false);
  const [assignForm, setAssignForm] = useState({ deptId: '', hodId: '' });
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const [dRes, hRes] = await Promise.allSettled([
        adminService.getDepartments(),
        adminService.getUsers('HOD'),
      ]);
      setDepts(dRes.status === 'fulfilled' ? (dRes.value.data.data || []) : []);
      setHods(hRes.status === 'fulfilled' ? (hRes.value.data.data || []) : []);
    } catch(e) {} finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await adminService.createDepartment(form);
      setMsg('✅ Department created!');
      setShowForm(false);
      setForm({ name: '', code: '', description: '' });
      load();
    } catch (err) { setMsg('❌ ' + (err.response?.data?.message || 'Error')); }
  };

  const handleAssignHod = async (e) => {
    e.preventDefault();
    if (!assignForm.deptId || !assignForm.hodId) { setMsg('❌ Select both department and HOD'); return; }
    try {
      await adminService.assignHod(assignForm.deptId, assignForm.hodId);
      setMsg('✅ HOD assigned successfully!');
      setAssignForm({ deptId: '', hodId: '' });
      load();
    } catch (err) { setMsg('❌ ' + (err.response?.data?.message || 'Failed')); }
  };

  return (
    <div style={{ animation: 'fadeUp 0.4s ease' }}>
      <style>{`@keyframes fadeUp{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:translateY(0)}}`}</style>
      <div className="page-header flex-between">
        <div>
          <h1>🏢 Departments</h1>
          <p>Manage college departments and assign HODs</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm(s => !s)}>
          {showForm ? '✕ Cancel' : '+ Add Department'}
        </button>
      </div>

      {msg && (
        <div className={`alert ${msg.startsWith('✅') ? 'alert-success' : 'alert-error'}`} style={{ marginBottom: 20 }}>
          {msg}
        </div>
      )}

      {showForm && (
        <div className="card" style={{ marginBottom: 24 }}>
          <h3 style={{ fontWeight: 800, fontSize: 15, marginBottom: 20 }}>Create Department</h3>
          <form onSubmit={handleCreate}>
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 3fr', gap: 16 }}>
              <div className="form-group">
                <label>Department Name *</label>
                <input className="form-control" value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Computer Science" required />
              </div>
              <div className="form-group">
                <label>Code</label>
                <input className="form-control" value={form.code}
                  onChange={e => setForm({ ...form, code: e.target.value.toUpperCase() })}
                  placeholder="CSE" maxLength={10} />
              </div>
              <div className="form-group">
                <label>Description</label>
                <input className="form-control" value={form.description}
                  onChange={e => setForm({ ...form, description: e.target.value })}
                  placeholder="Brief description..." />
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button type="submit" className="btn btn-primary">💾 Create Department</button>
              <button type="button" className="btn btn-outline" onClick={() => setShowForm(false)}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      {/* Assign HOD */}
      {hods.length > 0 && depts.length > 0 && (
        <div className="card" style={{ marginBottom: 24 }}>
          <h3 style={{ fontWeight: 800, fontSize: 15, marginBottom: 16 }}>👤 Assign HOD to Department</h3>
          <form onSubmit={handleAssignHod} style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
            <div className="form-group" style={{ flex: 1, minWidth: 180, marginBottom: 0 }}>
              <label>Department</label>
              <select className="form-control" value={assignForm.deptId}
                onChange={e => setAssignForm({ ...assignForm, deptId: e.target.value })}>
                <option value="">— Select Department —</option>
                {depts.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
            <div className="form-group" style={{ flex: 1, minWidth: 180, marginBottom: 0 }}>
              <label>HOD</label>
              <select className="form-control" value={assignForm.hodId}
                onChange={e => setAssignForm({ ...assignForm, hodId: e.target.value })}>
                <option value="">— Select HOD —</option>
                {hods.map(h => <option key={h.id} value={h.id}>{h.name} ({h.email})</option>)}
              </select>
            </div>
            <button type="submit" className="btn btn-cyan" style={{ marginBottom: 0, height: 42 }}>Assign HOD</button>
          </form>
        </div>
      )}

      {/* Department Grid */}
      {loading ? (
        <div className="card empty-state"><div className="es-icon">⏳</div><h3>Loading...</h3></div>
      ) : depts.length === 0 ? (
        <div className="card empty-state"><div className="es-icon">🏢</div><h3>No departments yet</h3><p>Create your first department above.</p></div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
          {depts.map(d => (
            <div key={d.id} className="card" style={{ borderLeft: '4px solid var(--role-hod)', padding: '18px 20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                <div>
                  <h3 style={{ fontSize: 16, fontWeight: 800, color: '#f0f4ff', marginBottom: 4 }}>{d.name}</h3>
                  {d.code && <span className="chip chip-cyan" style={{ fontSize: 11 }}>{d.code}</span>}
                </div>
                <span style={{ fontSize: 28 }}>🏢</span>
              </div>
              {d.description && (
                <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.4)', marginBottom: 10, lineHeight: 1.6 }}>{d.description}</p>
              )}
              {d.hod ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', background: 'rgba(6,182,212,0.08)', borderRadius: 8, border: '1px solid rgba(6,182,212,0.2)' }}>
                  <span style={{ fontSize: 14 }}>🎓</span>
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: '#67e8f9' }}>{d.hod.name}</div>
                    <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.35)' }}>HOD</div>
                  </div>
                </div>
              ) : (
                <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.3)', fontStyle: 'italic' }}>No HOD assigned yet</div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
