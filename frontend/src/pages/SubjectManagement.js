import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { adminService } from '../services/adminService';
import { hodService } from '../services/hodService';

const SEM = n => (['','1st','2nd','3rd','4th','5th','6th','7th','8th'][n] || `${n}th`);

const TABS = [
  { key:'subjects', label:'📚 All Subjects' },
  { key:'create',   label:'➕ Create Subject' },
  { key:'assign',   label:'🔗 Assign to Faculty' },
  { key:'overview', label:'👨‍🏫 Faculty Overview' },
];

export default function SubjectManagement() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const svc = isAdmin ? adminService : hodService;

  const [tab, setTab]               = useState('subjects');
  const [depts, setDepts]           = useState([]);
  const [subjects, setSubjects]     = useState([]);
  const [faculty, setFaculty]       = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading]       = useState(true);
  const [msg, setMsg]               = useState('');

  // Create subject form
  const [createForm, setCreateForm] = useState({ name:'', code:'', semester:1, credits:3, departmentId:'' });
  const [creating, setCreating]     = useState(false);

  // Assign subject form
  const [assignForm, setAssignForm] = useState({ subjectId:'', facultyId:'', section:'A' });
  const [assigning, setAssigning]   = useState(false);

  const loadAssignments = useCallback(async (subjList) => {
    if (!subjList.length) { setAssignments([]); return; }
    const all = [];
    await Promise.allSettled(
      subjList.map(s =>
        hodService.getSubjectAssignments(s.id)
          .then(r => all.push(...(r.data.data || [])))
          .catch(() => {})
      )
    );
    setAssignments(all);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const deptEndpoint = isAdmin ? adminService.getDepartments() : hodService.getDepartments();
      const subjEndpoint = isAdmin ? adminService.getAllSubjects() : hodService.getAllSubjects();
      const facEndpoint  = isAdmin ? adminService.getUsers('FACULTY') : hodService.getFaculty();
      const [dRes, sRes, fRes] = await Promise.all([deptEndpoint, subjEndpoint, facEndpoint]);
      const sList = sRes.data.data || [];
      setDepts(dRes.data.data || []);
      setSubjects(sList);
      setFaculty(fRes.data.data || []);
      await loadAssignments(sList);
    } catch(e) {
      console.error(e);
    } finally { setLoading(false); }
  }, [isAdmin, loadAssignments]);

  useEffect(() => { load(); }, [load]);

  const handleCreate = async (e) => {
    e.preventDefault(); setMsg('');
    if (!createForm.departmentId) { setMsg('❌ Please select a department'); return; }
    setCreating(true);
    try {
      const createFn = isAdmin ? adminService.createSubject : hodService.createSubject;
      await createFn({
        name: createForm.name,
        code: createForm.code.toUpperCase(),
        semester: Number(createForm.semester),
        credits: Number(createForm.credits),
        departmentId: Number(createForm.departmentId),
      });
      setMsg('✅ Subject created successfully!');
      setCreateForm({ name:'', code:'', semester:1, credits:3, departmentId:'' });
      setTab('subjects');
      load();
    } catch(err) {
      setMsg('❌ ' + (err.response?.data?.message || 'Failed to create subject'));
    } finally { setCreating(false); }
  };

  const handleAssign = async (e) => {
    e.preventDefault(); setMsg('');
    if (!assignForm.subjectId || !assignForm.facultyId) { setMsg('❌ Please select subject and faculty'); return; }
    setAssigning(true);
    try {
      const assignFn = isAdmin ? adminService.assignSubject : hodService.assignSubject;
      await assignFn(assignForm.subjectId, assignForm.facultyId, assignForm.section || 'A');
      setMsg('✅ Subject assigned successfully!');
      setAssignForm({ subjectId:'', facultyId:'', section:'A' });
      await loadAssignments(subjects);
    } catch(err) {
      setMsg('❌ ' + (err.response?.data?.message || 'Assignment failed'));
    } finally { setAssigning(false); }
  };

  const color = isAdmin ? 'var(--role-admin)' : 'var(--role-hod)';

  return (
    <div style={{animation:'fadeUp 0.4s ease'}}>
      <div className="page-header">
        <h1>📚 Subject Management</h1>
        <p>Create subjects, assign to faculty members, and track all assignments</p>
      </div>

      {msg && (
        <div className={`alert ${msg.startsWith('✅') ? 'alert-success' : 'alert-error'}`}
          style={{marginBottom:20,display:'flex',justifyContent:'space-between',alignItems:'center'}}>
          <span>{msg}</span>
          <button onClick={() => setMsg('')} style={{background:'none',border:'none',cursor:'pointer',color:'inherit',fontSize:18,padding:0}}>×</button>
        </div>
      )}

      {/* Stats */}
      <div className="grid-4" style={{marginBottom:24}}>
        {[
          {icon:'📚', label:'Total Subjects', value:subjects.length, color:'var(--role-admin)'},
          {icon:'🏛',  label:'Departments',   value:depts.length,    color:'var(--role-hod)'},
          {icon:'👨‍🏫', label:'Faculty',      value:faculty.length,  color:'var(--role-faculty)'},
          {icon:'🔗',  label:'Assignments',   value:assignments.length, color:'var(--role-student)'},
        ].map(s => (
          <div key={s.label} className="stat-card" style={{borderTop:`2px solid ${s.color}30`,cursor:'default'}}>
            <div style={{fontSize:26,marginBottom:8}}>{s.icon}</div>
            <div style={{fontSize:32,fontWeight:900,color:s.color,fontFamily:'JetBrains Mono,monospace',lineHeight:1}}>{s.value}</div>
            <div style={{fontSize:12,color:'rgba(255,255,255,0.45)',marginTop:6,fontWeight:600,textTransform:'uppercase',letterSpacing:'0.04em'}}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div style={{display:'flex',gap:4,marginBottom:20,background:'rgba(255,255,255,0.04)',borderRadius:14,padding:4,border:'1px solid rgba(255,255,255,0.07)'}}>
        {TABS.map(t => (
          <button key={t.key} onClick={() => setTab(t.key)} style={{
            flex:1,padding:'10px 8px',border:'none',borderRadius:10,cursor:'pointer',
            fontWeight:tab===t.key?700:500,fontSize:13,fontFamily:'Plus Jakarta Sans,sans-serif',
            background:tab===t.key?`linear-gradient(135deg,${color}cc,${color}88)`:'transparent',
            color:tab===t.key?'#fff':'rgba(255,255,255,0.45)',
            boxShadow:tab===t.key?`0 4px 16px ${color}40`:'none',
            transition:'all 0.2s',
          }}>{t.label}</button>
        ))}
      </div>

      {loading ? (
        <div style={{textAlign:'center',padding:80,color:'rgba(255,255,255,0.3)'}}>
          <div style={{fontSize:40,marginBottom:12}}>⏳</div>
          <p>Loading subjects...</p>
        </div>
      ) : (
        <>
          {/* SUBJECTS LIST */}
          {tab === 'subjects' && (
            <div className="card">
              <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:20}}>
                <h3 style={{fontWeight:800,fontSize:16}}>📚 All Subjects ({subjects.length})</h3>
              </div>
              {subjects.length === 0 ? (
                <div style={{textAlign:'center',padding:60,color:'rgba(255,255,255,0.3)'}}>
                  <div style={{fontSize:48,marginBottom:12}}>📭</div>
                  <p>No subjects yet. Use "Create Subject" tab to add one.</p>
                </div>
              ) : (
                <div style={{overflowX:'auto'}}>
                  <table className="table">
                    <thead>
                      <tr>
                        <th>#</th><th>Subject Name</th><th>Code</th><th>Department</th>
                        <th>Semester</th><th>Credits</th><th>Assigned Faculty</th>
                      </tr>
                    </thead>
                    <tbody>
                      {subjects.map((s, i) => {
                        const assignees = assignments.filter(a => String(a.subject?.id) === String(s.id));
                        return (
                          <tr key={s.id}>
                            <td style={{color:'rgba(255,255,255,0.3)',fontSize:12}}>{i+1}</td>
                            <td style={{fontWeight:700}}>{s.name}</td>
                            <td>
                              <span style={{background:`${color}20`,color,padding:'3px 10px',borderRadius:20,fontSize:12,fontWeight:700}}>{s.code}</span>
                            </td>
                            <td style={{color:'rgba(255,255,255,0.5)',fontSize:13}}>{s.department?.name || '—'}</td>
                            <td>
                              <span style={{background:'rgba(245,158,11,0.15)',color:'var(--role-student)',padding:'3px 10px',borderRadius:20,fontSize:12,fontWeight:600}}>Sem {s.semester}</span>
                            </td>
                            <td style={{textAlign:'center',fontWeight:700}}>{s.credits}</td>
                            <td>
                              {assignees.length === 0 ? (
                                <span style={{fontSize:12,color:'var(--role-student)',fontWeight:600}}>⚠ Not assigned</span>
                              ) : (
                                <div style={{display:'flex',flexWrap:'wrap',gap:4}}>
                                  {assignees.map(a => (
                                    <span key={a.id} style={{background:'rgba(16,185,129,0.15)',color:'var(--role-faculty)',padding:'3px 8px',borderRadius:20,fontSize:11,fontWeight:600}}>
                                      👤 {a.faculty?.name} · {a.section}
                                    </span>
                                  ))}
                                </div>
                              )}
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

          {/* CREATE SUBJECT */}
          {tab === 'create' && (
            <div className="card" style={{maxWidth:700}}>
              <h3 style={{fontWeight:800,fontSize:16,marginBottom:24}}>➕ Create New Subject</h3>
              <form onSubmit={handleCreate}>
                <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:16}}>
                  <div className="form-group">
                    <label>Subject Name *</label>
                    <input className="form-control" placeholder="e.g. Data Structures"
                      value={createForm.name} onChange={e => setCreateForm({...createForm, name:e.target.value})} required />
                  </div>
                  <div className="form-group">
                    <label>Subject Code *</label>
                    <input className="form-control" placeholder="e.g. CS301"
                      value={createForm.code} onChange={e => setCreateForm({...createForm, code:e.target.value.toUpperCase()})} required />
                  </div>
                  <div className="form-group">
                    <label>Department *</label>
                    <select className="form-control" value={createForm.departmentId}
                      onChange={e => setCreateForm({...createForm, departmentId:e.target.value})} required>
                      <option value="">— Select Department —</option>
                      {depts.map(d => <option key={d.id} value={d.id}>{d.name} ({d.code})</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Semester</label>
                    <select className="form-control" value={createForm.semester}
                      onChange={e => setCreateForm({...createForm, semester:e.target.value})}>
                      {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s}>{SEM(s)} Semester</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Credits</label>
                    <select className="form-control" value={createForm.credits}
                      onChange={e => setCreateForm({...createForm, credits:e.target.value})}>
                      {[1,2,3,4,5,6].map(c => <option key={c} value={c}>{c} Credits</option>)}
                    </select>
                  </div>
                </div>
                <button type="submit" className="btn btn-primary" disabled={creating} style={{marginTop:8}}>
                  {creating ? '⏳ Creating...' : '✅ Create Subject'}
                </button>
              </form>
            </div>
          )}

          {/* ASSIGN SUBJECT */}
          {tab === 'assign' && (
            <div className="card" style={{maxWidth:700}}>
              <h3 style={{fontWeight:800,fontSize:16,marginBottom:24}}>🔗 Assign Subject to Faculty</h3>
              {subjects.length === 0 ? (
                <div style={{textAlign:'center',padding:40,color:'rgba(255,255,255,0.3)'}}>No subjects available. Create subjects first.</div>
              ) : faculty.length === 0 ? (
                <div style={{textAlign:'center',padding:40,color:'rgba(255,255,255,0.3)'}}>No faculty available. Create faculty first.</div>
              ) : (
                <form onSubmit={handleAssign}>
                  <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:16}}>
                    <div className="form-group">
                      <label>Subject *</label>
                      <select className="form-control" value={assignForm.subjectId}
                        onChange={e => setAssignForm({...assignForm, subjectId:e.target.value})} required>
                        <option value="">— Select Subject —</option>
                        {subjects.map(s => <option key={s.id} value={s.id}>{s.name} ({s.code}) · Sem {s.semester}</option>)}
                      </select>
                    </div>
                    <div className="form-group">
                      <label>Faculty *</label>
                      <select className="form-control" value={assignForm.facultyId}
                        onChange={e => setAssignForm({...assignForm, facultyId:e.target.value})} required>
                        <option value="">— Select Faculty —</option>
                        {faculty.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
                      </select>
                    </div>
                    <div className="form-group">
                      <label>Section</label>
                      <input className="form-control" value={assignForm.section} maxLength={5}
                        onChange={e => setAssignForm({...assignForm, section:e.target.value.toUpperCase()})} placeholder="A" />
                    </div>
                  </div>
                  <button type="submit" className="btn btn-primary" disabled={assigning} style={{marginTop:8}}>
                    {assigning ? '⏳ Assigning...' : '🔗 Assign Subject'}
                  </button>
                </form>
              )}
            </div>
          )}

          {/* FACULTY OVERVIEW */}
          {tab === 'overview' && (
            <div>
              <div style={{marginBottom:16}}>
                <h3 style={{fontWeight:800,fontSize:16}}>👨‍🏫 Faculty Subject Assignments ({faculty.length} faculty)</h3>
              </div>
              {faculty.length === 0 ? (
                <div className="card" style={{textAlign:'center',padding:60,color:'rgba(255,255,255,0.3)'}}>No faculty found.</div>
              ) : (
                <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(300px,1fr))',gap:16}}>
                  {faculty.map(f => {
                    const mine = assignments.filter(a => String(a.faculty?.id) === String(f.id));
                    return (
                      <div key={f.id} className="card" style={{borderTop:`2px solid ${mine.length>0?'var(--role-faculty)':'rgba(255,255,255,0.05)'}`}}>
                        <div style={{display:'flex',alignItems:'center',gap:12,marginBottom:14}}>
                          <div style={{width:42,height:42,borderRadius:'50%',background:mine.length>0?'linear-gradient(135deg,var(--role-faculty),#059669)':'rgba(255,255,255,0.08)',display:'flex',alignItems:'center',justifyContent:'center',fontWeight:800,fontSize:16,color:'#fff',flexShrink:0}}>
                            {(f.name||'?').charAt(0).toUpperCase()}
                          </div>
                          <div style={{flex:1,minWidth:0}}>
                            <div style={{fontWeight:700,fontSize:14,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{f.name}</div>
                            <div style={{fontSize:11,color:'rgba(255,255,255,0.4)',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{f.email}</div>
                          </div>
                          <span style={{background:mine.length>0?'rgba(16,185,129,0.15)':'rgba(255,255,255,0.05)',color:mine.length>0?'var(--role-faculty)':'rgba(255,255,255,0.3)',padding:'3px 10px',borderRadius:20,fontSize:12,fontWeight:700,flexShrink:0}}>
                            {mine.length} subj
                          </span>
                        </div>
                        {mine.length > 0 ? (
                          <div style={{display:'flex',flexDirection:'column',gap:6}}>
                            {mine.map(a => (
                              <div key={a.id} style={{background:'rgba(255,255,255,0.04)',borderRadius:8,padding:'8px 12px',display:'flex',justifyContent:'space-between',alignItems:'center',border:'1px solid rgba(255,255,255,0.07)'}}>
                                <div>
                                  <span style={{fontWeight:600,fontSize:13}}>{a.subject?.name}</span>
                                  <span style={{color:'rgba(255,255,255,0.3)',fontSize:11,marginLeft:6}}>({a.subject?.code})</span>
                                </div>
                                <span style={{background:`${color}20`,color,padding:'2px 8px',borderRadius:20,fontSize:11,fontWeight:700}}>Sec {a.section}</span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p style={{fontSize:12,color:'rgba(255,255,255,0.25)',textAlign:'center',padding:'8px 0',margin:0}}>No subjects assigned</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
