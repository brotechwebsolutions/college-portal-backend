import React, { useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function Assignments() {
  const { user } = useAuth();
  const role = user?.role || '';
  const isFaculty = ['FACULTY','HOD','ADMIN'].includes(role);

  const [tab, setTab]               = useState('list');
  const [assignments, setAssignments] = useState([]);
  const [subjects, setSubjects]     = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [selectedAsgn, setSelectedAsgn] = useState(null);
  const [form, setForm]             = useState({ title:'', description:'', subjectId:'', dueDate:'', totalMarks:100 });
  const [submitText, setSubmitText] = useState({});
  const [gradeInputs, setGradeInputs] = useState({});
  const [msg, setMsg]               = useState('');
  const [loading, setLoading]       = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      if (isFaculty) {
        const [aRes, sRes] = await Promise.allSettled([
          api.get('/assignments/faculty'),
          api.get('/faculty/subjects'),
        ]);
        setAssignments(aRes.status==='fulfilled' ? (aRes.value?.data?.data || []) : []);
        setSubjects(sRes.status==='fulfilled' ? (sRes.value?.data?.data || []) : []);
      } else {
        const r = await api.get('/assignments/my');
        setAssignments(Array.isArray(r.data.data) ? r.data.data : []);
      }
    } catch(e) { setAssignments([]); } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []); // eslint-disable-line

  const handleCreate = async (e) => {
    e.preventDefault(); setMsg('');
    if (!form.subjectId) { setMsg('❌ Please select a subject'); return; }
    try {
      await api.post('/assignments', { ...form, totalMarks: Number(form.totalMarks), subjectId: Number(form.subjectId) });
      setMsg('✅ Assignment created!');
      setForm({ title:'', description:'', subjectId:'', dueDate:'', totalMarks:100 });
      setTab('list'); load();
    } catch(e) { setMsg('❌ ' + (e.response?.data?.message || 'Failed')); }
  };

  const handleSubmit = async (assignmentId) => {
    const text = submitText[assignmentId] || '';
    if (!text.trim()) { setMsg('❌ Please write something before submitting.'); return; }
    setMsg('');
    try {
      await api.post(`/assignments/${assignmentId}/submit`, { content: text });
      setMsg('✅ Assignment submitted!');
      setSubmitText(p => ({...p, [assignmentId]: ''}));
      load();
    } catch(e) { setMsg('❌ ' + (e.response?.data?.message || 'Failed')); }
  };

  const loadSubmissions = async (asgnId) => {
    try {
      const r = await api.get(`/assignments/${asgnId}/submissions`);
      setSubmissions(r.data.data || []);
      setSelectedAsgn(asgnId);
      setTab('submissions');
    } catch(e) { setMsg('❌ Failed to load submissions'); }
  };

  const handleGrade = async (subId) => {
    const grade = gradeInputs[subId];
    if (!grade && grade !== 0) { setMsg('❌ Enter a grade'); return; }
    try {
      await api.post(`/assignments/submissions/${subId}/grade`, { grade: Number(grade) });
      setMsg('✅ Grade saved!');
      setGradeInputs(p => ({...p, [subId]: ''}));
      if (selectedAsgn) loadSubmissions(selectedAsgn);
    } catch(e) { setMsg('❌ ' + (e.response?.data?.message || 'Failed')); }
  };

  const facultyTabs = [
    { k:'list',        l:`📋 All (${assignments.length})` },
    { k:'create',      l:'➕ Create' },
    ...(selectedAsgn ? [{ k:'submissions', l:'📥 Submissions' }] : []),
  ];
  const studentTabs = [
    { k:'list',    l:'📋 Assignments' },
    { k:'submitted', l:'✅ Submitted' },
  ];
  const tabs = isFaculty ? facultyTabs : studentTabs;

  const submitted = assignments.filter(a => a?.submitted || a?.submittedAt);
  const pending   = assignments.filter(a => !a?.submitted && !a?.submittedAt);

  return (
    <div style={{ animation:'fadeUp 0.4s ease' }}>
      <style>{`@keyframes fadeUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}`}</style>
      <div className="page-header">
        <h1>📌 Assignments</h1>
        <p>{isFaculty ? 'Create and manage assignments, review submissions' : 'View and submit your assignments'}</p>
      </div>

      {msg && <div className={`alert ${msg.startsWith('✅') ? 'alert-success' : 'alert-error'}`} style={{ marginBottom:16, display:'flex', justifyContent:'space-between', alignItems:'center' }}>
        <span>{msg}</span><button onClick={() => setMsg('')} style={{ background:'none', border:'none', cursor:'pointer', color:'inherit', fontSize:16 }}>×</button>
      </div>}

      <div className="tabs" style={{ marginBottom:20 }}>
        {tabs.map(t => <button key={t.k} className={`tab-btn${tab===t.k?' active':''}`} onClick={() => setTab(t.k)}>{t.l}</button>)}
      </div>

      {/* Faculty Create Form */}
      {tab === 'create' && isFaculty && (
        <div className="card">
          <h3 style={{ fontWeight:800, fontSize:16, marginBottom:20 }}>Create Assignment</h3>
          <form onSubmit={handleCreate}>
            <div className="grid-2">
              <div className="form-group" style={{ gridColumn:'1/-1' }}><label>Title *</label><input className="form-control" value={form.title} onChange={e => setForm({...form, title:e.target.value})} placeholder="Assignment title" required /></div>
              <div className="form-group"><label>Subject *</label>
                <select className="form-control" value={form.subjectId} onChange={e => setForm({...form, subjectId:e.target.value})} required>
                  <option value="">— Select Subject —</option>
                  {subjects.map(fs => <option key={fs?.id} value={fs?.subject?.id}>{fs?.subject?.name} ({fs?.subject?.code}) · Sec {fs?.section}</option>)}
                </select>
              </div>
              <div className="form-group"><label>Due Date</label><input className="form-control" type="date" value={form.dueDate} onChange={e => setForm({...form, dueDate:e.target.value})} /></div>
              <div className="form-group"><label>Total Marks</label><input className="form-control" type="number" min="1" value={form.totalMarks} onChange={e => setForm({...form, totalMarks:e.target.value})} /></div>
              <div className="form-group" style={{ gridColumn:'1/-1' }}><label>Description</label><textarea className="form-control" rows={4} value={form.description} onChange={e => setForm({...form, description:e.target.value})} placeholder="Assignment details and instructions..." /></div>
            </div>
            <button className="btn btn-primary" type="submit">📤 Create Assignment</button>
          </form>
        </div>
      )}

      {/* Assignment List */}
      {tab === 'list' && (
        loading ? <div className="card"><div className="empty-state"><div className="es-icon">⏳</div><h3>Loading...</h3></div></div>
        : assignments.length === 0 ? <div className="card"><div className="empty-state"><div className="es-icon">📌</div><h3>No assignments</h3><p>{isFaculty ? 'Create an assignment to get started.' : 'No assignments assigned yet.'}</p></div></div>
        : (
          <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
            {(isFaculty ? assignments : pending).map(asgn => {
              const isDue = asgn?.dueDate && new Date(asgn.dueDate) < new Date();
              return (
                <div key={asgn?.id} className="card" style={{ borderLeft:`3px solid ${isDue ? '#ef4444' : 'var(--role-admin)'}` }}>
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', gap:12, flexWrap:'wrap' }}>
                    <div style={{ flex:1 }}>
                      <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:6, flexWrap:'wrap' }}>
                        <h3 style={{ fontWeight:800, fontSize:16 }}>{asgn?.title}</h3>
                        {isDue && <span style={{ fontSize:10, fontWeight:700, color:'#ef4444', background:'rgba(239,68,68,0.1)', padding:'2px 8px', borderRadius:20, border:'1px solid rgba(239,68,68,0.2)' }}>Past Due</span>}
                      </div>
                      {asgn?.description && <p style={{ color:'rgba(255,255,255,0.5)', fontSize:13, lineHeight:1.5, marginBottom:8 }}>{asgn.description}</p>}
                      <div style={{ display:'flex', gap:10, flexWrap:'wrap' }}>
                        {asgn?.subject?.name && <span className="chip chip-purple" style={{ fontSize:11 }}>{asgn.subject.name}</span>}
                        {asgn?.dueDate && <span className={`chip ${isDue?'chip-red':'chip-amber'}`} style={{ fontSize:11 }}>Due: {asgn.dueDate}</span>}
                        {asgn?.totalMarks && <span className="chip chip-green" style={{ fontSize:11 }}>{asgn.totalMarks} marks</span>}
                      </div>
                    </div>
                    <div style={{ display:'flex', gap:8, flexShrink:0 }}>
                      {isFaculty && (
                        <button className="btn btn-outline btn-sm" onClick={() => loadSubmissions(asgn?.id)}>
                          📥 Submissions
                        </button>
                      )}
                    </div>
                  </div>
                  {!isFaculty && !asgn?.submitted && (
                    <div style={{ marginTop:14, borderTop:'1px solid rgba(255,255,255,0.06)', paddingTop:14 }}>
                      <textarea className="form-control" rows={3} placeholder="Write your submission here..." value={submitText[asgn?.id] || ''}
                        onChange={e => setSubmitText(p => ({...p, [asgn?.id]: e.target.value}))} style={{ marginBottom:8 }} />
                      <button className="btn btn-primary btn-sm" onClick={() => handleSubmit(asgn?.id)}>📤 Submit</button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )
      )}

      {/* Student Submitted */}
      {tab === 'submitted' && !isFaculty && (
        submitted.length === 0
          ? <div className="card"><div className="empty-state"><div className="es-icon">✅</div><h3>No submitted assignments</h3></div></div>
          : (
            <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
              {submitted.map(asgn => (
                <div key={asgn?.id} className="card" style={{ borderLeft:'3px solid var(--role-faculty)' }}>
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                    <div>
                      <h3 style={{ fontWeight:700, fontSize:15, marginBottom:4 }}>{asgn?.title}</h3>
                      {asgn?.subject?.name && <span className="chip chip-purple" style={{ fontSize:11 }}>{asgn.subject.name}</span>}
                    </div>
                    <div style={{ textAlign:'right' }}>
                      <span className="badge badge-success">Submitted</span>
                      {asgn?.grade != null && <div style={{ fontSize:14, fontWeight:800, color:'var(--role-faculty)', marginTop:4 }}>{asgn.grade}/{asgn.totalMarks}</div>}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )
      )}

      {/* Faculty Submissions */}
      {tab === 'submissions' && isFaculty && (
        <div className="card">
          <h3 style={{ fontWeight:800, fontSize:15, marginBottom:16 }}>Submissions ({submissions.length})</h3>
          {submissions.length === 0 ? (
            <div className="empty-state"><div className="es-icon">📥</div><h3>No submissions yet</h3></div>
          ) : (
            <div style={{ overflowX:'auto' }}>
              <table className="table">
                <thead><tr><th>Student</th><th>Submission</th><th>Submitted At</th><th>Grade</th><th>Action</th></tr></thead>
                <tbody>
                  {submissions.map(sub => (
                    <tr key={sub?.id}>
                      <td><div style={{ fontWeight:700, fontSize:13 }}>{sub?.student?.name || '—'}</div></td>
                      <td style={{ maxWidth:200, fontSize:12, color:'rgba(255,255,255,0.55)', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{sub?.content || sub?.text || '—'}</td>
                      <td style={{ fontSize:12, color:'rgba(255,255,255,0.4)' }}>{sub?.submittedAt ? new Date(sub.submittedAt).toLocaleString('en-IN') : '—'}</td>
                      <td>{sub?.grade != null ? <span style={{ fontWeight:700, color:'var(--role-faculty)' }}>{sub.grade}</span> : <span style={{ color:'rgba(255,255,255,0.3)' }}>Not graded</span>}</td>
                      <td>
                        <div style={{ display:'flex', gap:6, alignItems:'center' }}>
                          <input className="form-control" style={{ width:70, padding:'6px 8px' }} type="number" placeholder="Grade"
                            value={gradeInputs[sub?.id] || ''} onChange={e => setGradeInputs(p => ({...p, [sub?.id]: e.target.value}))} />
                          <button className="btn btn-success btn-sm" onClick={() => handleGrade(sub?.id)}>✓</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <button className="btn btn-outline btn-sm" style={{ marginTop:12 }} onClick={() => { setTab('list'); setSelectedAsgn(null); }}>← Back to List</button>
        </div>
      )}
    </div>
  );
}
