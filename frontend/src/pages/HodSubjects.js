import React, { useEffect, useState } from 'react';
import { hodService } from '../services/hodService';

export default function HodSubjects() {
  const [subjects, setSubjects]     = useState([]);
  const [depts, setDepts]           = useState([]);
  const [faculty, setFaculty]       = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [form, setForm]             = useState({ name:'', code:'', semester:1, credits:3, departmentId:'' });
  const [assignForm, setAssignForm] = useState({ subjectId:'', facultyId:'', section:'A' });
  const [showForm, setShowForm]     = useState(false);
  const [showAssign, setShowAssign] = useState(false);
  const [msg, setMsg]               = useState('');
  const [loading, setLoading]       = useState(true);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [dRes, sRes, fRes] = await Promise.allSettled([
        hodService.getDepartments(),
        hodService.getAllSubjects(),
        hodService.getFaculty(),
      ]);
      const dList = dRes.status === 'fulfilled' ? (dRes.value?.data?.data || []) : [];
      const sList = sRes.status === 'fulfilled' ? (sRes.value?.data?.data || []) : [];
      const fList = fRes.status === 'fulfilled' ? (fRes.value?.data?.data || []) : [];
      setDepts(dList);
      setSubjects(sList);
      setFaculty(fList);
      if (dList.length > 0) setForm(f => f.departmentId ? f : { ...f, departmentId: dList[0].id });
      const allAssign = [];
      await Promise.allSettled(sList.map(s =>
        hodService.getSubjectAssignments(s.id)
          .then(r => allAssign.push(...(r.data.data || []).map(a => ({ ...a, subjectId: s.id }))))
          .catch(() => {})
      ));
      setAssignments(allAssign);
    } catch(e) {} finally { setLoading(false); }
  };

  useEffect(() => { loadAll(); }, []); // eslint-disable-line

  const handleCreate = async (e) => {
    e.preventDefault(); setMsg('');
    try {
      const res = await hodService.createSubject({
        ...form,
        departmentId: Number(form.departmentId),
        semester: Number(form.semester),
        credits: Number(form.credits),
      });
      setMsg('✅ Subject "' + (res.data.data?.name || form.name) + '" created!');
      setShowForm(false);
      setForm(f => ({ ...f, name:'', code:'' }));
      loadAll();
    } catch(err) { setMsg('❌ ' + (err.response?.data?.message || 'Failed to create subject')); }
  };

  const handleAssign = async (e) => {
    e.preventDefault(); setMsg('');
    if (!assignForm.subjectId || !assignForm.facultyId) { setMsg('❌ Select subject and faculty'); return; }
    try {
      await hodService.assignSubject(assignForm.subjectId, assignForm.facultyId, assignForm.section);
      setMsg('✅ Subject assigned to faculty!');
      setShowAssign(false);
      setAssignForm({ subjectId:'', facultyId:'', section:'A' });
      loadAll();
    } catch(err) { setMsg('❌ ' + (err.response?.data?.message || 'Failed to assign')); }
  };

  const handleRemoveAssign = async (subjectId, facultyId) => {
    if (!window.confirm('Remove this faculty assignment?')) return;
    try {
      await hodService.removeAssignment(subjectId, facultyId);
      setMsg('✅ Assignment removed.');
      loadAll();
    } catch(err) { setMsg('❌ ' + (err.response?.data?.message || 'Failed')); }
  };

  const unassigned = subjects.filter(s => !assignments.some(a =>
    String(a.subjectId) === String(s.id) || String(a.subject?.id) === String(s.id)
  ));

  return (
    <div style={{ animation:'fadeUp 0.4s ease' }}>
      <style>{`@keyframes fadeUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}`}</style>
      <div className="page-header flex-between">
        <div>
          <h1>📚 Subject Management</h1>
          <p>Create subjects and assign them to faculty</p>
        </div>
        <div style={{ display:'flex', gap:8 }}>
          <button className="btn btn-outline" onClick={() => { setShowAssign(v => !v); setShowForm(false); }}>
            {showAssign ? '✕' : '🔗 Assign Faculty'}
          </button>
          <button className="btn btn-primary" onClick={() => { setShowForm(v => !v); setShowAssign(false); }}>
            {showForm ? '✕ Cancel' : '+ Add Subject'}
          </button>
        </div>
      </div>

      {msg && (
        <div className={'alert ' + (msg.startsWith('✅') ? 'alert-success' : 'alert-error')} style={{ marginBottom:16, display:'flex', justifyContent:'space-between', alignItems:'center' }}>
          <span>{msg}</span>
          <button onClick={() => setMsg('')} style={{ background:'none', border:'none', cursor:'pointer', color:'inherit', fontSize:16 }}>×</button>
        </div>
      )}

      {/* Stats */}
      <div className="grid-4" style={{ marginBottom:24 }}>
        {[
          { icon:'📚', label:'Total Subjects', value:subjects.length,                    color:'var(--role-admin)' },
          { icon:'✅', label:'Assigned',        value:subjects.length - unassigned.length, color:'var(--role-faculty)' },
          { icon:'⚠️', label:'Unassigned',      value:unassigned.length,                  color:'var(--role-student)' },
          { icon:'👨‍🏫', label:'Faculty',        value:faculty.length,                     color:'var(--role-hod)' },
        ].map(s => (
          <div key={s.label} className="stat-card" style={{ borderTop:'2px solid ' + s.color + '30' }}>
            <div style={{ fontSize:22, marginBottom:8 }}>{s.icon}</div>
            <div style={{ fontSize:26, fontWeight:900, color:s.color, fontFamily:'JetBrains Mono,monospace' }}>{s.value}</div>
            <div style={{ fontSize:11, color:'rgba(255,255,255,0.4)', marginTop:4, fontWeight:600, textTransform:'uppercase', letterSpacing:'0.04em' }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Create Subject Form */}
      {showForm && (
        <div className="card" style={{ marginBottom:20 }}>
          <h3 style={{ fontWeight:800, fontSize:15, marginBottom:18 }}>➕ Create New Subject</h3>
          <form onSubmit={handleCreate}>
            <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(200px,1fr))', gap:16 }}>
              <div className="form-group">
                <label>Subject Name *</label>
                <input className="form-control" value={form.name} onChange={e => setForm({...form, name:e.target.value})} placeholder="e.g. Data Structures" required />
              </div>
              <div className="form-group">
                <label>Subject Code *</label>
                <input className="form-control" value={form.code} onChange={e => setForm({...form, code:e.target.value.toUpperCase()})} placeholder="e.g. CS301" required />
              </div>
              <div className="form-group">
                <label>Department *</label>
                <select className="form-control" value={form.departmentId} onChange={e => setForm({...form, departmentId:e.target.value})} required>
                  <option value="">— Select Department —</option>
                  {depts.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Semester</label>
                <select className="form-control" value={form.semester} onChange={e => setForm({...form, semester:Number(e.target.value)})}>
                  {[1,2,3,4,5,6,7,8].map(n => <option key={n} value={n}>Semester {n}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Credits</label>
                <input type="number" min="1" max="6" className="form-control" value={form.credits} onChange={e => setForm({...form, credits:e.target.value})} />
              </div>
            </div>
            <div style={{ display:'flex', gap:8, marginTop:4 }}>
              <button type="submit" className="btn btn-primary">📚 Create Subject</button>
              <button type="button" className="btn btn-outline" onClick={() => setShowForm(false)}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      {/* Assign Faculty Form */}
      {showAssign && (
        <div className="card" style={{ marginBottom:20 }}>
          <h3 style={{ fontWeight:800, fontSize:15, marginBottom:18 }}>🔗 Assign Faculty to Subject</h3>
          <form onSubmit={handleAssign}>
            <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(200px,1fr))', gap:16 }}>
              <div className="form-group">
                <label>Subject *</label>
                <select className="form-control" value={assignForm.subjectId} onChange={e => setAssignForm({...assignForm, subjectId:e.target.value})} required>
                  <option value="">— Select Subject —</option>
                  {subjects.map(s => <option key={s.id} value={s.id}>{s.name} ({s.code}) · Sem {s.semester}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Faculty *</label>
                <select className="form-control" value={assignForm.facultyId} onChange={e => setAssignForm({...assignForm, facultyId:e.target.value})} required>
                  <option value="">— Select Faculty —</option>
                  {faculty.map(f => <option key={f.id} value={f.id}>{f.name} ({f.generatedId || f.email})</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Section</label>
                <select className="form-control" value={assignForm.section} onChange={e => setAssignForm({...assignForm, section:e.target.value})}>
                  {['A','B','C','D'].map(s => <option key={s} value={s}>Section {s}</option>)}
                </select>
              </div>
            </div>
            <div style={{ display:'flex', gap:8, marginTop:4 }}>
              <button type="submit" className="btn btn-success">🔗 Assign Faculty</button>
              <button type="button" className="btn btn-outline" onClick={() => setShowAssign(false)}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      {/* Subjects Table */}
      {loading ? (
        <div className="card"><div className="empty-state"><div className="es-icon">⏳</div><h3>Loading...</h3></div></div>
      ) : subjects.length === 0 ? (
        <div className="card"><div className="empty-state"><div className="es-icon">📚</div><h3>No subjects yet</h3><p>Create subjects for your department.</p></div></div>
      ) : (
        <div className="card" style={{ overflowX:'auto' }}>
          <table className="table">
            <thead>
              <tr><th>#</th><th>Subject</th><th>Code</th><th>Department</th><th>Sem</th><th>Credits</th><th>Assigned Faculty</th><th>Section</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {subjects.map((s, i) => {
                const assignees = assignments.filter(a =>
                  String(a.subjectId) === String(s.id) || String(a.subject?.id) === String(s.id)
                );
                return (
                  <tr key={s.id}>
                    <td style={{ color:'rgba(255,255,255,0.3)', fontSize:12 }}>{i + 1}</td>
                    <td style={{ fontWeight:700 }}>{s.name}</td>
                    <td><span className="chip chip-purple" style={{ fontSize:11 }}>{s.code}</span></td>
                    <td style={{ fontSize:12, color:'rgba(255,255,255,0.5)' }}>{s.department?.name || '—'}</td>
                    <td><span className="chip chip-cyan" style={{ fontSize:11 }}>Sem {s.semester}</span></td>
                    <td style={{ textAlign:'center', fontWeight:600 }}>{s.credits}</td>
                    <td>
                      {assignees.length === 0 ? (
                        <span style={{ fontSize:12, color:'var(--role-student)', fontWeight:600 }}>⚠ Not Assigned</span>
                      ) : (
                        assignees.map(a => (
                          <div key={a.id} style={{ fontSize:12, color:'var(--role-faculty)', fontWeight:600 }}>👤 {a.faculty?.name || '—'}</div>
                        ))
                      )}
                    </td>
                    <td>
                      {assignees.map(a => (
                        <span key={a.id} className="chip chip-green" style={{ fontSize:11, display:'block', marginBottom:2 }}>Sec {a.section}</span>
                      ))}
                    </td>
                    <td>
                      {assignees.map(a => (
                        <button key={a.id} className="btn btn-danger btn-sm" style={{ fontSize:10, padding:'3px 7px', marginBottom:2 }}
                          onClick={() => handleRemoveAssign(s.id, a.faculty?.id)}>
                          Remove
                        </button>
                      ))}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
