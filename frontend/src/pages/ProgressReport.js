/**
 * ProgressReport.js — Student full academic progress dashboard
 * GPA, per-subject marks + attendance, printable report
 */
import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer, Tooltip } from 'recharts';

const gradePoint = p => p>=90?10:p>=80?9:p>=70?8:p>=60?7:p>=50?6:p>=45?5:p>=40?4:0;
const gradeLetter = p => p>=90?'A+':p>=80?'A':p>=70?'B':p>=60?'C':p>=50?'D':p>=40?'E':'F';
const gradeColor  = p => p>=75?'var(--success)':p>=50?'var(--warning)':'var(--danger)';

function printReport(data, user, profile) {
  const rows = (data?.subjects||[]).map((s,i)=>`
    <tr>
      <td>${i+1}</td><td>${s.subjectName}</td><td style="font-family:monospace">${s.subjectCode}</td>
      <td style="text-align:center">${s.credits}</td>
      <td style="text-align:center;font-weight:700">${s.marksPct?.toFixed(1)||'—'}%</td>
      <td style="text-align:center">${gradeLetter(s.marksPct||0)}</td>
      <td style="text-align:center">${gradePoint(s.marksPct||0)}</td>
      <td style="text-align:center;color:${s.attendancePct>=75?'#059669':'#dc2626'}">${s.attendancePct!=null?s.attendancePct+'%':'—'}</td>
    </tr>`).join('');

  const html=`<!DOCTYPE html><html><head><title>Progress Report – ${user?.name}</title>
  <style>*{box-sizing:border-box;margin:0;padding:0}body{font-family:'Segoe UI',Arial,sans-serif;padding:32px;color:#1a1a1a}
  .header{background:#0f766e;color:#fff;padding:16px 22px;border-radius:8px;margin-bottom:20px;display:flex;justify-content:space-between;align-items:center}
  .header h1{font-size:18px;font-weight:800}.header p{font-size:11px;opacity:.8;margin-top:3px}
  .gpa-badge{font-size:28px;font-weight:900;font-family:monospace}
  .stats{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:20px}
  .stat{border:1px solid #e5e7eb;border-radius:6px;padding:10px 14px;text-align:center}
  .stat-value{font-size:20px;font-weight:900;color:#0f766e;font-family:monospace}
  .stat-label{font-size:10px;color:#888;text-transform:uppercase;font-weight:600;margin-top:3px;letter-spacing:.05em}
  h2{font-size:12px;font-weight:700;color:#0f766e;text-transform:uppercase;letter-spacing:.07em;margin-bottom:10px}
  table{width:100%;border-collapse:collapse;font-size:12px}
  thead{background:#0f766e;color:#fff}
  thead th{padding:8px 10px;text-align:left;font-size:10.5px;text-transform:uppercase;letter-spacing:.05em}
  tbody tr:nth-child(even){background:#f9fafb}
  tbody td{padding:8px 10px;border-bottom:1px solid #f3f4f6}
  .footer{margin-top:20px;font-size:10px;color:#aaa;text-align:right;border-top:1px solid #e5e7eb;padding-top:10px}
  </style></head><body>
  <div class="header">
    <div><h1>Academic Progress Report</h1><p>${profile?.program?.name||''} · Semester ${profile?.semester||'—'} · Section ${profile?.section||'—'}</p></div>
    <div class="gpa-badge">${data?.gpa?.toFixed(2)||'—'} <span style="font-size:12px;opacity:.8">/ 10</span></div>
  </div>
  <div style="margin-bottom:16px">
    <div style="font-size:13px;font-weight:600">${user?.name||'—'}</div>
    <div style="font-size:11px;color:#888">Roll: ${profile?.rollNumber||'—'} &nbsp;|&nbsp; ${user?.email||''}</div>
  </div>
  <div class="stats">
    <div class="stat"><div class="stat-value">${data?.gpa?.toFixed(2)||'—'}</div><div class="stat-label">SGPA</div></div>
    <div class="stat"><div class="stat-value">${data?.totalCredits||0}</div><div class="stat-label">Credits</div></div>
    <div class="stat"><div class="stat-value">${data?.avgAttendance||0}%</div><div class="stat-label">Avg Attendance</div></div>
    <div class="stat"><div class="stat-value">${data?.subjectCount||0}</div><div class="stat-label">Subjects</div></div>
  </div>
  <h2>Subject-wise Performance</h2>
  <table><thead><tr><th>#</th><th>Subject</th><th>Code</th><th>Credits</th><th>Marks %</th><th>Grade</th><th>GP</th><th>Attendance</th></tr></thead>
  <tbody>${rows}</tbody></table>
  <div class="footer">EduPortal · Generated: ${new Date().toLocaleString('en-IN')} · Official use only</div>
  </body></html>`;
  const w=window.open('','_blank','width=860,height=600');
  w.document.write(html); w.document.close(); w.focus(); setTimeout(()=>w.print(),700);
}

export default function ProgressReport() {
  const { user } = useAuth();
  const [data,    setData]    = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [view,    setView]    = useState('table');

  useEffect(()=>{
    Promise.allSettled([
      api.get('/student/progress'),
      api.get('/student/my-program'),
    ]).then(([dR,pR])=>{
      setData(dR.status==='fulfilled' ? dR.value.data.data : null);
      setProfile(pR.status==='fulfilled' ? pR.value.data.data : null);
    }).finally(()=>setLoading(false));
  },[]);

  const radarData = (data?.subjects||[]).slice(0,8).map(s=>({
    subject: s.subjectCode||s.subjectName?.slice(0,6),
    marks: Math.round(s.marksPct||0),
    attendance: Math.round(s.attendancePct||0),
  }));

  if (loading) return <div className="card" style={{textAlign:'center',padding:60}}><div className="spinner" style={{margin:'0 auto 14px'}}/><div style={{color:'var(--text-tertiary)'}}>Building your report…</div></div>;

  if (!data || !data.subjects?.length) return (
    <div className="animate-fade-up">
      <div className="page-header"><div className="page-title-group"><h1 className="page-title">Progress Report</h1><p className="page-subtitle">Your academic performance overview</p></div></div>
      <div className="card"><div className="empty-state"><div className="es-icon">📊</div><h3>No academic data yet</h3><p>Your marks and attendance will appear here once faculty records them.</p></div></div>
    </div>
  );

  const gpaColor = data.gpa>=8?'var(--success)':data.gpa>=6?'var(--warning)':'var(--danger)';

  return (
    <div className="animate-fade-up">
      <div className="page-header">
        <div className="page-title-group">
          <h1 className="page-title">Progress Report</h1>
          <p className="page-subtitle">{profile?.program?.name} · Semester {profile?.semester}</p>
        </div>
        <button className="btn btn-primary" onClick={()=>printReport(data,user,profile)} style={{display:'flex',alignItems:'center',gap:6}}>
          🖨️ Print Report
        </button>
      </div>

      {/* Top summary cards */}
      <div className="stat-grid" style={{marginBottom:20}}>
        {[
          {icon:'🎓',label:'SGPA',value:data.gpa?.toFixed(2),sub:'/ 10.0',color:gpaColor},
          {icon:'📚',label:'Total Credits',value:data.totalCredits,color:'var(--accent)'},
          {icon:'📋',label:'Avg Attendance',value:`${data.avgAttendance}%`,color:data.avgAttendance>=75?'var(--success)':'var(--danger)'},
          {icon:'📖',label:'Subjects',value:data.subjectCount,color:'var(--accent)'},
        ].map(s=>(
          <div key={s.label} className="stat-card" style={{borderTop:`2px solid ${s.color}30`,textAlign:'center'}}>
            <div style={{fontSize:24,marginBottom:6}}>{s.icon}</div>
            <div style={{fontSize:30,fontWeight:900,color:s.color,fontFamily:'JetBrains Mono,monospace',lineHeight:1}}>{s.value}</div>
            {s.sub && <div style={{fontSize:11,color:'var(--text-tertiary)',marginTop:2}}>{s.sub}</div>}
            <div style={{fontSize:11,color:'var(--text-tertiary)',marginTop:6,fontWeight:600,textTransform:'uppercase',letterSpacing:'.04em'}}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* View toggle */}
      <div style={{display:'flex',gap:3,marginBottom:16,background:'var(--bg-inset)',border:'1px solid var(--border-medium)',borderRadius:'var(--r-md)',padding:3,width:'fit-content'}}>
        {[{k:'table',l:'📋 Table'},{k:'cards',l:'🗂 Cards'},{k:'radar',l:'📡 Radar'}].map(v=>(
          <button key={v.k} onClick={()=>setView(v.k)} style={{
            padding:'6px 14px',border:'none',borderRadius:'calc(var(--r-md) - 2px)',cursor:'pointer',fontSize:12.5,fontFamily:'inherit',fontWeight:view===v.k?700:400,
            background:view===v.k?'var(--bg-card)':'transparent',color:view===v.k?'var(--text-primary)':'var(--text-tertiary)',
            boxShadow:view===v.k?'var(--shadow-card)':'none',transition:'all .15s',
          }}>{v.l}</button>
        ))}
      </div>

      {/* Radar chart */}
      {view==='radar' && (
        <div className="card" style={{marginBottom:16}}>
          <div style={{fontWeight:700,fontSize:14,marginBottom:16,color:'var(--text-primary)'}}>Marks vs Attendance Radar</div>
          <ResponsiveContainer width="100%" height={320}>
            <RadarChart data={radarData} margin={{top:10,right:30,bottom:10,left:30}}>
              <PolarGrid stroke="var(--border-medium)"/>
              <PolarAngleAxis dataKey="subject" tick={{fill:'var(--text-tertiary)',fontSize:11,fontWeight:600}}/>
              <Radar name="Marks %" dataKey="marks" stroke="#0f766e" fill="#0f766e" fillOpacity={0.2} strokeWidth={2}/>
              <Radar name="Attendance %" dataKey="attendance" stroke="#0369a1" fill="#0369a1" fillOpacity={0.1} strokeWidth={2} strokeDasharray="4 2"/>
              <Tooltip contentStyle={{background:'var(--bg-card)',border:'1px solid var(--border-medium)',borderRadius:8,color:'var(--text-primary)',fontSize:12}}/>
            </RadarChart>
          </ResponsiveContainer>
          <div style={{display:'flex',gap:16,justifyContent:'center',marginTop:8}}>
            {[['#0f766e','Marks %'],['#0369a1','Attendance %']].map(([c,l])=>(
              <div key={l} style={{display:'flex',alignItems:'center',gap:5,fontSize:11.5,color:'var(--text-tertiary)'}}>
                <div style={{width:12,height:3,background:c,borderRadius:2}}/>{l}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Table view */}
      {view==='table' && (
        <div className="card p-0">
          <div className="table-wrapper" style={{border:'none'}}>
            <table className="table">
              <thead>
                <tr>
                  <th>Subject</th><th>Code</th><th style={{textAlign:'center'}}>Credits</th>
                  <th style={{textAlign:'center'}}>Marks %</th><th style={{textAlign:'center'}}>Grade</th>
                  <th style={{textAlign:'center'}}>GP</th><th style={{textAlign:'center'}}>Attendance</th>
                  <th>Exams</th>
                </tr>
              </thead>
              <tbody>
                {data.subjects.map(s=>(
                  <tr key={s.subjectId}>
                    <td style={{fontWeight:600}}>{s.subjectName}</td>
                    <td style={{fontFamily:'JetBrains Mono,monospace',fontSize:11.5}}>{s.subjectCode}</td>
                    <td style={{textAlign:'center'}}>{s.credits}</td>
                    <td style={{textAlign:'center',fontWeight:700,color:gradeColor(s.marksPct||0),fontFamily:'JetBrains Mono,monospace'}}>{s.marksPct?.toFixed(1)||'—'}%</td>
                    <td style={{textAlign:'center'}}>
                      <span style={{padding:'2px 8px',borderRadius:20,fontSize:12,fontWeight:700,background:`${gradeColor(s.marksPct||0)}20`,color:gradeColor(s.marksPct||0)}}>
                        {gradeLetter(s.marksPct||0)}
                      </span>
                    </td>
                    <td style={{textAlign:'center',fontWeight:700,fontFamily:'JetBrains Mono,monospace'}}>{gradePoint(s.marksPct||0)}</td>
                    <td style={{textAlign:'center',fontWeight:600,color:s.attendancePct!=null?(s.attendancePct>=75?'var(--success)':'var(--danger)'):'var(--text-tertiary)'}}>
                      {s.attendancePct!=null?`${s.attendancePct}%`:'—'}
                    </td>
                    <td>
                      <div style={{display:'flex',gap:4,flexWrap:'wrap'}}>
                        {s.exams?.map((e,i)=>(
                          <span key={i} style={{fontSize:10.5,padding:'2px 6px',borderRadius:4,background:'var(--bg-inset)',border:'1px solid var(--border-subtle)',color:'var(--text-secondary)',fontFamily:'JetBrains Mono,monospace'}}>
                            {e.examType?.slice(0,3)} {e.obtained}/{e.total}
                          </span>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Cards view */}
      {view==='cards' && (
        <div style={{display:'flex',flexDirection:'column',gap:10}}>
          {data.subjects.map((s,i)=>{
            const mp=s.marksPct||0; const ap=s.attendancePct;
            return (
              <div key={s.subjectId} className="card animate-fade-up" style={{padding:'16px 20px',borderLeft:`4px solid ${gradeColor(mp)}`,animationDelay:`${i*.04}s`}}>
                <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:12,flexWrap:'wrap',gap:8}}>
                  <div>
                    <div style={{fontWeight:700,fontSize:15,color:'var(--text-primary)'}}>{s.subjectName}</div>
                    <div style={{fontSize:11.5,color:'var(--text-tertiary)',marginTop:2,fontFamily:'JetBrains Mono,monospace'}}>{s.subjectCode} · {s.credits} credits</div>
                  </div>
                  <div style={{display:'flex',gap:10,alignItems:'center'}}>
                    <div style={{textAlign:'right'}}>
                      <div style={{fontSize:26,fontWeight:900,color:gradeColor(mp),fontFamily:'JetBrains Mono,monospace',lineHeight:1}}>{mp.toFixed(1)}%</div>
                      <div style={{fontSize:11,color:'var(--text-tertiary)'}}>Marks · GP {gradePoint(mp)}</div>
                    </div>
                    <div style={{width:44,height:44,borderRadius:'50%',border:`3px solid ${gradeColor(mp)}`,display:'flex',alignItems:'center',justifyContent:'center',fontWeight:900,fontSize:14,color:gradeColor(mp)}}>
                      {gradeLetter(mp)}
                    </div>
                  </div>
                </div>
                {/* Dual progress bar */}
                <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10}}>
                  <div>
                    <div style={{display:'flex',justifyContent:'space-between',fontSize:11,color:'var(--text-tertiary)',marginBottom:4}}>
                      <span>Marks</span><span style={{fontWeight:600,color:gradeColor(mp)}}>{mp.toFixed(1)}%</span>
                    </div>
                    <div style={{height:6,background:'var(--bg-muted)',borderRadius:3,overflow:'hidden'}}>
                      <div style={{height:'100%',width:`${Math.min(mp,100)}%`,background:gradeColor(mp),borderRadius:3,transition:'width .6s ease'}}/>
                    </div>
                  </div>
                  <div>
                    <div style={{display:'flex',justifyContent:'space-between',fontSize:11,color:'var(--text-tertiary)',marginBottom:4}}>
                      <span>Attendance</span><span style={{fontWeight:600,color:ap!=null?gradeColor(ap):'var(--text-tertiary)'}}>{ap!=null?`${ap}%`:'—'}</span>
                    </div>
                    <div style={{height:6,background:'var(--bg-muted)',borderRadius:3,overflow:'hidden'}}>
                      <div style={{height:'100%',width:`${Math.min(ap||0,100)}%`,background:ap!=null?gradeColor(ap):'var(--bg-muted)',borderRadius:3,transition:'width .6s ease'}}/>
                    </div>
                  </div>
                </div>
                {/* Exam breakdown */}
                {s.exams?.length>0 && (
                  <div style={{marginTop:10,display:'flex',gap:6,flexWrap:'wrap'}}>
                    {s.exams.map((e,j)=>(
                      <div key={j} style={{padding:'4px 10px',background:'var(--bg-inset)',border:'1px solid var(--border-subtle)',borderRadius:'var(--r-sm)',fontSize:11.5,color:'var(--text-secondary)'}}>
                        <span style={{fontWeight:600}}>{e.examType}</span>: <span style={{fontFamily:'JetBrains Mono,monospace',fontWeight:700,color:gradeColor(e.pct)}}>{e.obtained}/{e.total}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
