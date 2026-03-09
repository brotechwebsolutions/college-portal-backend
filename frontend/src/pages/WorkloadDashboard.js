/**
 * WorkloadDashboard.js — HOD / Admin view of faculty teaching load
 * Faculty: own workload summary
 */
import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

const loadColor = n => n>=5?'var(--danger)':n>=3?'var(--warning)':'var(--success)';

// ── Faculty detail drawer ─────────────────────────────────────────────────────
function FacultyDrawer({ faculty, onClose }) {
  if (!faculty) return null;
  return (
    <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,.5)',zIndex:1000,display:'flex',justifyContent:'flex-end'}}
      onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div style={{width:'100%',maxWidth:420,background:'var(--bg-card)',height:'100%',overflowY:'auto',boxShadow:'var(--shadow-xl)',borderLeft:'1px solid var(--border-medium)'}}>
        <div style={{padding:'20px 22px',borderBottom:'1px solid var(--border-subtle)',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
          <div>
            <div style={{fontWeight:800,fontSize:16,color:'var(--text-primary)'}}>{faculty.name}</div>
            <div style={{fontSize:12,color:'var(--text-tertiary)',marginTop:2}}>{faculty.designation||'Faculty'} · {faculty.employeeId||'—'}</div>
          </div>
          <button onClick={onClose} style={{background:'var(--bg-muted)',border:'none',borderRadius:'var(--r-md)',width:28,height:28,cursor:'pointer',fontSize:14,display:'flex',alignItems:'center',justifyContent:'center'}}>✕</button>
        </div>

        <div style={{padding:'18px 22px'}}>
          {/* Stats */}
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10,marginBottom:20}}>
            {[
              {icon:'📚',label:'Subjects',value:faculty.subjectCount,color:'var(--accent)'},
              {icon:'⭐',label:'Credits',value:faculty.totalCredits,color:'var(--warning)'},
              {icon:'🗓',label:'Slots/Week',value:faculty.weeklySlots,color:'var(--success)'},
              {icon:'📋',label:'Sessions (mo.)',value:faculty.sessionsThisMonth,color:'#0369a1'},
            ].map(s=>(
              <div key={s.label} style={{padding:'12px',background:'var(--bg-inset)',borderRadius:'var(--r-md)',border:`1px solid ${s.color}30`,borderTop:`3px solid ${s.color}`,textAlign:'center'}}>
                <div style={{fontSize:18,marginBottom:4}}>{s.icon}</div>
                <div style={{fontSize:22,fontWeight:900,color:s.color,fontFamily:'JetBrains Mono,monospace'}}>{s.value}</div>
                <div style={{fontSize:10.5,color:'var(--text-tertiary)',fontWeight:600,textTransform:'uppercase',letterSpacing:'.04em',marginTop:3}}>{s.label}</div>
              </div>
            ))}
          </div>

          <div style={{fontSize:12,fontWeight:700,color:'var(--text-tertiary)',textTransform:'uppercase',letterSpacing:'.07em',marginBottom:10}}>Assigned Subjects</div>
          <div style={{display:'flex',flexDirection:'column',gap:8}}>
            {faculty.subjects?.map(s=>(
              <div key={s.id} style={{padding:'10px 14px',background:'var(--bg-inset)',borderRadius:'var(--r-md)',border:'1px solid var(--border-subtle)'}}>
                <div style={{fontWeight:700,fontSize:13.5,color:'var(--text-primary)',marginBottom:3}}>{s.name}</div>
                <div style={{fontSize:11.5,color:'var(--text-tertiary)',display:'flex',gap:10,flexWrap:'wrap'}}>
                  <span style={{fontFamily:'JetBrains Mono,monospace'}}>{s.code}</span>
                  <span>Sem {s.semester}</span>
                  {s.section&&<span>Sec {s.section}</span>}
                  <span style={{fontWeight:600,color:'var(--accent)'}}>{s.credits} cr</span>
                </div>
              </div>
            ))}
            {!faculty.subjects?.length && <div style={{textAlign:'center',padding:24,color:'var(--text-tertiary)',fontSize:13}}>No subjects assigned</div>}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function WorkloadDashboard() {
  const { user } = useAuth();
  const isManager = ['ADMIN','HOD'].includes(user?.role);
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(true);
  const [selected,setSelected]= useState(null);
  const [sort,    setSort]    = useState('name');
  const [depts,   setDepts]   = useState([]);
  const [deptId,  setDeptId]  = useState('');

  useEffect(()=>{
    const ep = isManager ? `/workload/department${deptId?`?departmentId=${deptId}`:''}` : '/workload/my';
    api.get(ep).then(r=>setData(r.data.data)).catch(()=>{}).finally(()=>setLoading(false));
  },[deptId]);

  useEffect(()=>{
    if (isManager) {
      Promise.allSettled([api.get('/admin/departments'), api.get('/hod/departments')])
        .then(([aR, hR]) => {
          const list = aR.status==='fulfilled' && (aR.value.data.data||[]).length>0
            ? aR.value.data.data : (hR.status==='fulfilled' ? hR.value.data.data||[] : []);
          setDepts(list);
        });
    }
  },[]);

  if (loading) return <div className="card" style={{textAlign:'center',padding:60}}><div className="spinner" style={{margin:'0 auto 14px'}}/><div style={{color:'var(--text-tertiary)'}}>Loading workload data…</div></div>;

  // ── Faculty own view ────────────────────────────────────────────────────────
  if (!isManager) {
    const d = data;
    return (
      <div className="animate-fade-up">
        <div className="page-header">
          <div className="page-title-group">
            <h1 className="page-title">My Workload</h1>
            <p className="page-subtitle">Your teaching assignments this semester</p>
          </div>
        </div>
        <div className="stat-grid" style={{marginBottom:20}}>
          {[
            {icon:'📚',label:'Subjects',value:d?.subjectCount,color:'var(--accent)'},
            {icon:'⭐',label:'Total Credits',value:d?.totalCredits,color:'var(--warning)'},
            {icon:'📋',label:'Sessions Total',value:d?.totalSessions,color:'var(--success)'},
            {icon:'🗓',label:'This Month',value:d?.sessionsThisMonth,color:'#0369a1'},
          ].map(s=>(
            <div key={s.label} className="stat-card" style={{borderTop:`2px solid ${s.color}30`,textAlign:'center'}}>
              <div style={{fontSize:22,marginBottom:8}}>{s.icon}</div>
              <div style={{fontSize:28,fontWeight:900,color:s.color,fontFamily:'JetBrains Mono,monospace'}}>{s.value||0}</div>
              <div style={{fontSize:11,color:'var(--text-tertiary)',marginTop:4,fontWeight:600,textTransform:'uppercase',letterSpacing:'.04em'}}>{s.label}</div>
            </div>
          ))}
        </div>
        <div style={{display:'flex',flexDirection:'column',gap:10}}>
          {d?.subjects?.map(s=>(
            <div key={s.id} className="card" style={{padding:'14px 18px',borderLeft:'3px solid var(--accent)'}}>
              <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',flexWrap:'wrap',gap:8}}>
                <div>
                  <div style={{fontWeight:700,fontSize:15,color:'var(--text-primary)',marginBottom:4}}>{s.name}</div>
                  <div style={{fontSize:12,color:'var(--text-tertiary)',display:'flex',gap:10}}>
                    <span style={{fontFamily:'JetBrains Mono,monospace'}}>{s.code}</span>
                    <span>Sem {s.semester}</span>
                    {s.section&&<span>Sec {s.section}</span>}
                  </div>
                </div>
                <div style={{display:'flex',gap:12}}>
                  <div style={{textAlign:'center'}}><div style={{fontSize:18,fontWeight:800,color:'var(--accent)',fontFamily:'JetBrains Mono,monospace'}}>{s.credits}</div><div style={{fontSize:10.5,color:'var(--text-tertiary)'}}>credits</div></div>
                  <div style={{textAlign:'center'}}><div style={{fontSize:18,fontWeight:800,color:'var(--success)',fontFamily:'JetBrains Mono,monospace'}}>{s.sessionsConducted}</div><div style={{fontSize:10.5,color:'var(--text-tertiary)'}}>sessions</div></div>
                </div>
              </div>
            </div>
          ))}
          {!d?.subjects?.length && <div className="card"><div className="empty-state"><div className="es-icon">📚</div><h3>No assignments yet</h3><p>Subjects assigned to you will appear here.</p></div></div>}
        </div>
      </div>
    );
  }

  // ── Manager (HOD / Admin) view ───────────────────────────────────────────────
  const faculty = [...(data?.faculty||[])].sort((a,b)=>{
    if (sort==='subjects') return b.subjectCount-a.subjectCount;
    if (sort==='credits')  return b.totalCredits-a.totalCredits;
    if (sort==='sessions') return b.sessionsThisMonth-a.sessionsThisMonth;
    return a.name.localeCompare(b.name);
  });

  const chartData = faculty.map(f=>({name:f.name.split(' ')[0],subjects:f.subjectCount,credits:f.totalCredits}));

  return (
    <div className="animate-fade-up">
      <div className="page-header">
        <div className="page-title-group">
          <h1 className="page-title">Faculty Workload</h1>
          <p className="page-subtitle">Teaching load distribution across the department</p>
        </div>
        {depts.length>0 && (
          <select className="form-control" style={{width:'auto',minWidth:180}} value={deptId} onChange={e=>setDeptId(e.target.value)}>
            <option value="">All Departments</option>
            {depts.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        )}
      </div>

      {/* Summary stats */}
      <div className="stat-grid" style={{marginBottom:20}}>
        {[
          {icon:'👩‍🏫',label:'Faculty',value:data?.totalFaculty,color:'var(--accent)'},
          {icon:'📚',label:'Subject Slots',value:data?.totalSubjectSlots,color:'var(--warning)'},
          {icon:'📊',label:'Avg Load',value:data?.avgSubjectsPerFaculty,color:'var(--success)',suffix:' subj'},
        ].map(s=>(
          <div key={s.label} className="stat-card" style={{borderTop:`2px solid ${s.color}30`,textAlign:'center'}}>
            <div style={{fontSize:22,marginBottom:8}}>{s.icon}</div>
            <div style={{fontSize:28,fontWeight:900,color:s.color,fontFamily:'JetBrains Mono,monospace'}}>{s.value||0}{s.suffix||''}</div>
            <div style={{fontSize:11,color:'var(--text-tertiary)',marginTop:4,fontWeight:600,textTransform:'uppercase',letterSpacing:'.04em'}}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Bar chart */}
      {chartData.length>0 && (
        <div className="card" style={{marginBottom:20}}>
          <div style={{fontWeight:700,fontSize:14,marginBottom:16,color:'var(--text-primary)'}}>Subjects per Faculty</div>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={chartData} margin={{top:4,right:16,bottom:20,left:0}}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)"/>
              <XAxis dataKey="name" tick={{fill:'var(--text-tertiary)',fontSize:11}}/>
              <YAxis tick={{fill:'var(--text-tertiary)',fontSize:11}} allowDecimals={false}/>
              <Tooltip contentStyle={{background:'var(--bg-card)',border:'1px solid var(--border-medium)',borderRadius:8,fontSize:12}}/>
              <Bar dataKey="subjects" radius={[4,4,0,0]}>
                {chartData.map((d,i)=><Cell key={i} fill={loadColor(d.subjects)}/>)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          <div style={{display:'flex',gap:14,justifyContent:'center',marginTop:8}}>
            {[['var(--success)','1–2 subjects'],['var(--warning)','3–4 subjects'],['var(--danger)','5+ subjects']].map(([c,l])=>(
              <div key={l} style={{display:'flex',alignItems:'center',gap:5,fontSize:11.5,color:'var(--text-tertiary)'}}>
                <div style={{width:10,height:10,borderRadius:2,background:c}}/>{l}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Sort bar */}
      <div style={{display:'flex',gap:6,marginBottom:14,alignItems:'center'}}>
        <span style={{fontSize:12,color:'var(--text-tertiary)',fontWeight:600}}>Sort by:</span>
        {[['name','Name'],['subjects','Subjects ↓'],['credits','Credits ↓'],['sessions','Sessions ↓']].map(([k,l])=>(
          <button key={k} onClick={()=>setSort(k)} style={{
            padding:'4px 11px',borderRadius:20,border:'1.5px solid',fontSize:12,fontWeight:600,cursor:'pointer',fontFamily:'inherit',
            background:sort===k?'var(--accent)':'transparent',color:sort===k?'#fff':'var(--text-secondary)',
            borderColor:sort===k?'var(--accent)':'var(--border-medium)',transition:'all .15s',
          }}>{l}</button>
        ))}
      </div>

      {/* Faculty table */}
      {faculty.length===0 ? (
        <div className="card"><div className="empty-state"><div className="es-icon">👩‍🏫</div><h3>No faculty found</h3><p>Assign faculty to subjects to see workload data.</p></div></div>
      ) : (
        <div className="card p-0">
          <div className="table-wrapper" style={{border:'none'}}>
            <table className="table">
              <thead>
                <tr>
                  <th>Faculty</th><th style={{textAlign:'center'}}>Subjects</th>
                  <th style={{textAlign:'center'}}>Credits</th><th style={{textAlign:'center'}}>Sessions (mo.)</th>
                  <th style={{textAlign:'center'}}>Weekly Slots</th><th>Load</th><th></th>
                </tr>
              </thead>
              <tbody>
                {faculty.map(f=>{
                  const lc = loadColor(f.subjectCount);
                  return (
                    <tr key={f.facultyId} style={{cursor:'pointer'}} onClick={()=>setSelected(f)}>
                      <td>
                        <div style={{display:'flex',alignItems:'center',gap:10}}>
                          <div style={{width:32,height:32,borderRadius:'50%',background:'var(--accent-subtle)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:13,fontWeight:700,color:'var(--accent-dark)',flexShrink:0}}>
                            {f.name?.[0]?.toUpperCase()||'?'}
                          </div>
                          <div>
                            <div style={{fontWeight:600,fontSize:13.5}}>{f.name}</div>
                            <div style={{fontSize:11,color:'var(--text-tertiary)'}}>{f.designation||'Faculty'}</div>
                          </div>
                        </div>
                      </td>
                      <td style={{textAlign:'center',fontWeight:700,fontFamily:'JetBrains Mono,monospace',color:lc}}>{f.subjectCount}</td>
                      <td style={{textAlign:'center',fontFamily:'JetBrains Mono,monospace'}}>{f.totalCredits}</td>
                      <td style={{textAlign:'center',fontFamily:'JetBrains Mono,monospace'}}>{f.sessionsThisMonth}</td>
                      <td style={{textAlign:'center',fontFamily:'JetBrains Mono,monospace'}}>{f.weeklySlots}</td>
                      <td>
                        <div style={{display:'flex',alignItems:'center',gap:6}}>
                          <div style={{flex:1,height:6,background:'var(--bg-muted)',borderRadius:3,overflow:'hidden',minWidth:60}}>
                            <div style={{height:'100%',width:`${Math.min(f.subjectCount/6*100,100)}%`,background:lc,borderRadius:3}}/>
                          </div>
                          <span style={{fontSize:10.5,fontWeight:700,color:lc}}>{f.subjectCount>=5?'High':f.subjectCount>=3?'Medium':'Low'}</span>
                        </div>
                      </td>
                      <td><button className="btn btn-ghost btn-sm">Details →</button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <FacultyDrawer faculty={selected} onClose={()=>setSelected(null)}/>
    </div>
  );
}
