/**
 * ExamSchedule.js
 * Admin/HOD: create & publish exam schedules
 * Faculty/Student: view their upcoming exams + download Hall Ticket PDF
 */
import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const TYPE_COLOR = {
  MIDTERM:   { bg:'#dbeafe', color:'#1d4ed8', label:'Mid-Term' },
  FINAL:     { bg:'#fee2e2', color:'#dc2626', label:'Final'    },
  INTERNAL:  { bg:'#d1fae5', color:'#065f46', label:'Internal' },
  PRACTICAL: { bg:'#fef3c7', color:'#92400e', label:'Practical'},
};

function hallTicketHTML(exams, student, profile) {
  const rows = exams.map((e,i) => `
    <tr>
      <td style="padding:9px 12px;border-bottom:1px solid #e5e7eb;text-align:center">${i+1}</td>
      <td style="padding:9px 12px;border-bottom:1px solid #e5e7eb;font-weight:600">${e.subject?.name||'—'}</td>
      <td style="padding:9px 12px;border-bottom:1px solid #e5e7eb;font-family:monospace;font-size:12px">${e.subject?.code||'—'}</td>
      <td style="padding:9px 12px;border-bottom:1px solid #e5e7eb">${e.examType}</td>
      <td style="padding:9px 12px;border-bottom:1px solid #e5e7eb;font-weight:600">${new Date(e.examDate+'T00:00:00').toLocaleDateString('en-IN',{weekday:'short',day:'2-digit',month:'short',year:'numeric'})}</td>
      <td style="padding:9px 12px;border-bottom:1px solid #e5e7eb">${e.startTime||'—'} – ${e.endTime||'—'}</td>
      <td style="padding:9px 12px;border-bottom:1px solid #e5e7eb">${e.hallNumber||'—'}</td>
      <td style="padding:9px 12px;border-bottom:1px solid #e5e7eb;text-align:center">${e.maxMarks||100}</td>
    </tr>`).join('');

  return `<!DOCTYPE html><html><head><title>Hall Ticket</title>
  <style>*{box-sizing:border-box;margin:0;padding:0}body{font-family:'Segoe UI',Arial,sans-serif;padding:32px 40px;color:#1a1a1a}
  .header{background:#0f766e;color:#fff;padding:18px 24px;border-radius:8px;margin-bottom:22px;display:flex;justify-content:space-between;align-items:center}
  .header h1{font-size:20px;font-weight:800}.header p{font-size:12px;opacity:.8;margin-top:3px}
  .ticket-no{font-size:22px;font-weight:900;font-family:monospace;opacity:.9}
  .info-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:22px}
  .info-box{border:1px solid #e5e7eb;border-radius:6px;padding:10px 14px;background:#fafaf9}
  .info-label{font-size:10px;font-weight:700;color:#888;text-transform:uppercase;letter-spacing:.06em;margin-bottom:3px}
  .info-value{font-size:14px;font-weight:600;color:#1a1a1a}
  h2{font-size:13px;font-weight:700;color:#0f766e;text-transform:uppercase;letter-spacing:.06em;margin-bottom:10px}
  table{width:100%;border-collapse:collapse;font-size:12.5px}
  thead{background:#0f766e;color:#fff}
  thead th{padding:9px 12px;text-align:left;font-size:11px;text-transform:uppercase;letter-spacing:.06em}
  .notice{margin-top:22px;padding:12px 16px;background:#fef3c7;border:1px solid #fde68a;border-radius:6px;font-size:12px;color:#92400e}
  .notice strong{display:block;margin-bottom:4px}
  .sig-row{display:flex;justify-content:space-between;margin-top:40px}
  .sig-box{text-align:center;width:160px}
  .sig-line{border-top:1px solid #ccc;padding-top:6px;font-size:11px;color:#888}
  .footer{margin-top:20px;font-size:10px;color:#aaa;text-align:right;border-top:1px solid #e5e7eb;padding-top:10px}
  @media print{button{display:none!important}}</style></head>
  <body>
  <div class="header">
    <div><h1>EduPortal — Hall Ticket</h1><p>${exams[0]?.title||'Examination'}</p></div>
    <div class="ticket-no">HT-${String(profile?.rollNumber||'000').padStart(6,'0')}</div>
  </div>
  <div class="info-grid">
    <div class="info-box"><div class="info-label">Student Name</div><div class="info-value">${student?.name||'—'}</div></div>
    <div class="info-box"><div class="info-label">Roll Number</div><div class="info-value">${profile?.rollNumber||'—'}</div></div>
    <div class="info-box"><div class="info-label">Program</div><div class="info-value">${profile?.program?.name||'—'}</div></div>
    <div class="info-box"><div class="info-label">Semester / Section</div><div class="info-value">Sem ${profile?.semester||'—'} · Section ${profile?.section||'—'}</div></div>
  </div>
  <h2>Exam Schedule</h2>
  <table><thead><tr><th>#</th><th>Subject</th><th>Code</th><th>Type</th><th>Date</th><th>Time</th><th>Hall</th><th>Max Marks</th></tr></thead>
  <tbody>${rows}</tbody></table>
  <div class="notice"><strong>Important Instructions:</strong>
    1. Carry this Hall Ticket to the examination hall. &nbsp; 2. Report 30 minutes before the exam. &nbsp;
    3. Mobile phones and electronic devices are strictly prohibited. &nbsp; 4. College ID card is mandatory.
  </div>
  <div class="sig-row">
    <div class="sig-box"><div class="sig-line">Student Signature</div></div>
    <div class="sig-box"><div class="sig-line">Controller of Examinations</div></div>
  </div>
  <div class="footer">EduPortal · Generated: ${new Date().toLocaleString('en-IN')} · This is a computer-generated document.</div>
  </body></html>`;
}

export default function ExamSchedule() {
  const { user } = useAuth();
  const isManager = ['ADMIN','HOD'].includes(user?.role);
  const isStudent = user?.role === 'STUDENT';

  const [exams,    setExams]    = useState([]);
  const [depts,    setDepts]    = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [profile,  setProfile]  = useState(null);
  const [msg,      setMsg]      = useState({ type:'', text:'' });
  const [showForm, setShowForm] = useState(false);
  const [filter,   setFilter]   = useState('ALL');
  const [form, setForm] = useState({
    title:'', examType:'MIDTERM', examDate:'', startTime:'09:00', endTime:'12:00',
    hallNumber:'', semester:1, section:'A', maxMarks:100, departmentId:'', subjectId:'', isPublished:false,
  });
  const sf = (k,v) => setForm(p=>({...p,[k]:v}));

  const load = () => {
    const ep = isStudent ? '/exams/my' : '/exams';
    // Load subjects: try /admin/subjects (ADMIN), fallback to /hod/subjects/all (HOD)
    const subjectsPromise = isManager
      ? Promise.allSettled([api.get('/admin/subjects'), api.get('/hod/subjects/all')])
          .then(([aR, hR]) =>
            aR.status==='fulfilled' && (aR.value.data.data||[]).length>0
              ? aR.value.data.data
              : (hR.status==='fulfilled' ? hR.value.data.data||[] : []))
      : Promise.resolve([]);

    Promise.allSettled([
      api.get(ep),
      isManager
        ? Promise.allSettled([api.get('/admin/departments'), api.get('/hod/departments')])
            .then(([aR, hR]) => aR.status==='fulfilled' && (aR.value.data.data||[]).length>0
              ? aR.value.data.data : (hR.status==='fulfilled' ? hR.value.data.data||[] : []))
        : Promise.resolve([]),
      subjectsPromise,
      isStudent ? api.get('/student/my-program') : Promise.resolve({data:{data:null}}),
    ]).then(([eR,dR,sR,pR]) => {
      setExams(eR.status==='fulfilled' ? (eR.value.data.data||[]) : []);
      // dR.value may be a plain array (resolved from inner Promise.allSettled) or axios response
      if (dR.status==='fulfilled') {
        const v = dR.value;
        setDepts(Array.isArray(v) ? v : (v?.data?.data||[]));
      }
      // sR.value is a plain array resolved from subjectsPromise
      if (sR.status==='fulfilled') {
        const v = sR.value;
        setSubjects(Array.isArray(v) ? v : (v?.data?.data||[]));
      }
      setProfile(pR.status==='fulfilled' ? (pR.value.data?.data||null) : null);
    }).finally(()=>setLoading(false));
  };
  useEffect(()=>{ load(); },[]);

  const handleCreate = async () => {
    if (!form.title || !form.examDate) { setMsg({type:'error',text:'Title and date are required.'}); return; }
    try {
      await api.post('/exams', { ...form, semester:Number(form.semester), maxMarks:Number(form.maxMarks), departmentId:form.departmentId?Number(form.departmentId):null, subjectId:form.subjectId?Number(form.subjectId):null });
      setMsg({type:'success',text:'Exam schedule created.'}); setShowForm(false); load();
    } catch(e) { setMsg({type:'error',text:e.response?.data?.message||'Failed.'}); }
  };

  const handlePublish = async (id) => {
    await api.post(`/exams/${id}/publish`); load();
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this exam entry?')) return;
    await api.delete(`/exams/${id}`); load();
  };

  const downloadHallTicket = () => {
    const html = hallTicketHTML(exams, user, profile);
    const win = window.open('','_blank','width=900,height=700');
    win.document.write(html); win.document.close(); win.focus();
    setTimeout(()=>win.print(),600);
  };

  const types = ['ALL','MIDTERM','FINAL','INTERNAL','PRACTICAL'];
  const filtered = filter==='ALL' ? exams : exams.filter(e=>e.examType===filter);
  const upcoming = exams.filter(e=>new Date(e.examDate+'T00:00:00')>=new Date());
  const today    = new Date().toISOString().slice(0,10);

  if (loading) return <div className="card" style={{textAlign:'center',padding:48}}><div className="spinner" style={{margin:'0 auto 12px'}}/><div style={{color:'var(--text-tertiary)',fontSize:13}}>Loading…</div></div>;

  return (
    <div className="animate-fade-up">
      <div className="page-header">
        <div className="page-title-group">
          <h1 className="page-title">Exam Schedule</h1>
          <p className="page-subtitle">{isStudent ? 'Your upcoming examinations and hall ticket' : 'Create and manage examination schedules'}</p>
        </div>
        <div style={{display:'flex',gap:8}}>
          {isStudent && exams.length>0 && (
            <button className="btn btn-primary" onClick={downloadHallTicket} style={{display:'flex',alignItems:'center',gap:6}}>
              🎫 Download Hall Ticket
            </button>
          )}
          {isManager && (
            <button className="btn btn-primary" onClick={()=>setShowForm(s=>!s)}>{showForm?'✕ Cancel':'+ Add Exam'}</button>
          )}
        </div>
      </div>

      {msg.text && <div className={`alert ${msg.type==='success'?'alert-success':'alert-error'}`} style={{marginBottom:16}}>{msg.text}<button onClick={()=>setMsg({type:'',text:''})} style={{float:'right',background:'none',border:'none',cursor:'pointer'}}>✕</button></div>}

      {/* Summary stats */}
      {exams.length>0 && (
        <div className="stat-grid" style={{marginBottom:20}}>
          {[
            {icon:'📋',label:'Total',value:exams.length,color:'var(--accent)'},
            {icon:'⏰',label:'Upcoming',value:upcoming.length,color:'var(--warning)'},
            {icon:'📅',label:'This Month',value:exams.filter(e=>e.examDate?.slice(0,7)===today.slice(0,7)).length,color:'var(--success)'},
          ].map(s=>(
            <div key={s.label} className="stat-card" style={{borderTop:`2px solid ${s.color}30`}}>
              <div style={{fontSize:22,marginBottom:8}}>{s.icon}</div>
              <div style={{fontSize:28,fontWeight:900,color:s.color,fontFamily:'JetBrains Mono,monospace'}}>{s.value}</div>
              <div style={{fontSize:11,color:'var(--text-tertiary)',marginTop:4,fontWeight:600,textTransform:'uppercase',letterSpacing:'.04em'}}>{s.label}</div>
            </div>
          ))}
        </div>
      )}

      {/* Add form */}
      {showForm && isManager && (
        <div className="card animate-fade-up" style={{marginBottom:20,borderLeft:'3px solid var(--accent)'}}>
          <div style={{fontWeight:700,fontSize:15,marginBottom:16,color:'var(--text-primary)'}}>📋 New Exam Entry</div>
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(200px,1fr))',gap:14}}>
            <div className="form-group" style={{gridColumn:'1/-1'}}>
              <label className="form-label">Exam Title *</label>
              <input className="form-control" placeholder="e.g. Mid-Semester Exam – Nov 2026" value={form.title} onChange={e=>sf('title',e.target.value)}/>
            </div>
            <div className="form-group">
              <label className="form-label">Exam Type</label>
              <select className="form-control" value={form.examType} onChange={e=>sf('examType',e.target.value)}>
                {['MIDTERM','FINAL','INTERNAL','PRACTICAL'].map(t=><option key={t}>{t}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Subject</label>
              <select className="form-control" value={form.subjectId} onChange={e=>sf('subjectId',e.target.value)}>
                <option value="">— Select subject —</option>
                {subjects.map(s=><option key={s.id} value={s.id}>{s.name} ({s.code})</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Department</label>
              <select className="form-control" value={form.departmentId} onChange={e=>sf('departmentId',e.target.value)}>
                <option value="">— Select dept —</option>
                {depts.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Exam Date *</label>
              <input type="date" className="form-control" value={form.examDate} onChange={e=>sf('examDate',e.target.value)}/>
            </div>
            <div className="form-group">
              <label className="form-label">Start Time</label>
              <input type="time" className="form-control" value={form.startTime} onChange={e=>sf('startTime',e.target.value)}/>
            </div>
            <div className="form-group">
              <label className="form-label">End Time</label>
              <input type="time" className="form-control" value={form.endTime} onChange={e=>sf('endTime',e.target.value)}/>
            </div>
            <div className="form-group">
              <label className="form-label">Hall / Room</label>
              <input className="form-control" placeholder="e.g. Hall A, Room 201" value={form.hallNumber} onChange={e=>sf('hallNumber',e.target.value)}/>
            </div>
            <div className="form-group">
              <label className="form-label">Semester</label>
              <select className="form-control" value={form.semester} onChange={e=>sf('semester',e.target.value)}>
                {[1,2,3,4,5,6,7,8].map(s=><option key={s} value={s}>Sem {s}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Section</label>
              <select className="form-control" value={form.section} onChange={e=>sf('section',e.target.value)}>
                {['A','B','C','D','All'].map(s=><option key={s}>{s}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Max Marks</label>
              <input type="number" className="form-control" value={form.maxMarks} onChange={e=>sf('maxMarks',e.target.value)}/>
            </div>
            <div className="form-group" style={{display:'flex',alignItems:'center',gap:10,paddingTop:22}}>
              <input type="checkbox" id="pub" checked={form.isPublished} onChange={e=>sf('isPublished',e.target.checked)} style={{width:16,height:16,accentColor:'var(--accent)'}}/>
              <label htmlFor="pub" style={{fontSize:13,fontWeight:600,color:'var(--text-primary)',cursor:'pointer'}}>Publish immediately</label>
            </div>
          </div>
          <div style={{display:'flex',gap:10,marginTop:16}}>
            <button className="btn btn-primary" onClick={handleCreate}>💾 Save</button>
            <button className="btn btn-ghost" onClick={()=>setShowForm(false)}>Cancel</button>
          </div>
        </div>
      )}

      {/* Filter pills */}
      {exams.length>0 && (
        <div style={{display:'flex',gap:6,marginBottom:16,flexWrap:'wrap'}}>
          {types.map(t=>(
            <button key={t} onClick={()=>setFilter(t)} style={{
              padding:'5px 14px',borderRadius:20,border:'1.5px solid',fontSize:12.5,fontWeight:600,cursor:'pointer',fontFamily:'inherit',
              background:filter===t?'var(--accent)':'transparent',
              color:filter===t?'#fff':'var(--text-secondary)',
              borderColor:filter===t?'var(--accent)':'var(--border-medium)',
              transition:'all .15s',
            }}>
              {t==='ALL'?'All Types':TYPE_COLOR[t]?.label||t}
            </button>
          ))}
        </div>
      )}

      {/* Exam list */}
      {filtered.length===0 ? (
        <div className="card"><div className="empty-state"><div className="es-icon">📋</div>
          <h3>No exams scheduled</h3>
          <p>{isManager?'Add exam entries using the button above.':'Your exam schedule will appear here once published.'}</p>
        </div></div>
      ) : (
        <div style={{display:'flex',flexDirection:'column',gap:10}}>
          {filtered.sort((a,b)=>a.examDate?.localeCompare(b.examDate)).map(e=>{
            const tc = TYPE_COLOR[e.examType]||{bg:'#f3f4f6',color:'#374151',label:e.examType};
            const isPast = e.examDate < today;
            const isToday = e.examDate === today;
            return (
              <div key={e.id} className="card animate-fade-up" style={{
                padding:'16px 20px',
                borderLeft:`4px solid ${isPast?'var(--border-medium)':isToday?'var(--warning)':'var(--accent)'}`,
                opacity:isPast?0.65:1,
              }}>
                <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',flexWrap:'wrap',gap:10}}>
                  <div style={{flex:1}}>
                    <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:4,flexWrap:'wrap'}}>
                      <span style={{padding:'3px 10px',borderRadius:20,fontSize:11,fontWeight:700,background:tc.bg,color:tc.color}}>{tc.label}</span>
                      {!e.isPublished && <span className="badge badge-warning">Draft</span>}
                      {isToday && <span className="badge badge-warning" style={{animation:'pulse 1.5s infinite'}}>📢 Today</span>}
                      {isPast && <span className="badge" style={{background:'var(--bg-muted)',color:'var(--text-tertiary)'}}>Completed</span>}
                    </div>
                    <div style={{fontWeight:700,fontSize:15,color:'var(--text-primary)',marginBottom:4}}>{e.title}</div>
                    <div style={{fontSize:12,color:'var(--text-secondary)',fontWeight:600,marginBottom:4}}>{e.subject?.name||'—'} <span style={{fontFamily:'JetBrains Mono,monospace',fontSize:11,color:'var(--text-tertiary)'}}>{e.subject?.code}</span></div>
                    <div style={{display:'flex',gap:16,flexWrap:'wrap',fontSize:12,color:'var(--text-tertiary)'}}>
                      <span>📅 {new Date(e.examDate+'T00:00:00').toLocaleDateString('en-IN',{weekday:'short',day:'2-digit',month:'short',year:'numeric'})}</span>
                      <span>🕐 {e.startTime} – {e.endTime}</span>
                      {e.hallNumber && <span>🏛 {e.hallNumber}</span>}
                      {e.semester && <span>📚 Sem {e.semester}{e.section&&e.section!=='All'?' · Sec '+e.section:''}</span>}
                      <span>✏️ Max: {e.maxMarks} marks</span>
                    </div>
                  </div>
                  {isManager && (
                    <div style={{display:'flex',gap:6}}>
                      <button className={`btn btn-sm ${e.isPublished?'btn-outline':'btn-primary'}`} onClick={()=>handlePublish(e.id)}>
                        {e.isPublished?'Unpublish':'Publish'}
                      </button>
                      <button className="btn btn-ghost btn-sm" style={{color:'var(--danger)'}} onClick={()=>handleDelete(e.id)}>Delete</button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
