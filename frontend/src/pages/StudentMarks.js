import React, { useEffect, useState } from 'react';
import { studentService } from '../services/studentService';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

const getGrade = p => p>=90?'A+':p>=80?'A':p>=70?'B':p>=60?'C':p>=50?'D':'F';
const getGradeColor = p => p>=75?'#059669':p>=50?'var(--role-student)':'#dc2626';

export default function StudentMarks() {
  const [marks, setMarks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('cards'); // 'cards' | 'chart'

  useEffect(() => {
    studentService.getMarks()
      .then(r => setMarks(r.data.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div style={{ textAlign:'center', padding:60, color:'rgba(255,255,255,0.4)' }}>⏳ Loading marks...</div>;

  const grouped = marks.reduce((acc, m) => {
    const key = m.subject?.name || 'Unknown';
    if (!acc[key]) acc[key] = { code: m.subject?.code, entries: [] };
    acc[key].entries.push(m);
    return acc;
  }, {});

  // Compute subject-level averages for chart
  const chartData = Object.entries(grouped).map(([name, g]) => {
    const avg = g.entries.reduce((s,m) => s + (m.totalMarks>0?(m.marksObtained/m.totalMarks)*100:0), 0) / g.entries.length;
    return { name: name.length>12 ? name.substring(0,12)+'…' : name, avg: Math.round(avg), fill: getGradeColor(avg) };
  });

  const totalMarks = marks.length;
  const avgPct = marks.length > 0
    ? (marks.reduce((s,m) => s + (m.totalMarks>0?(m.marksObtained/m.totalMarks)*100:0), 0) / marks.length).toFixed(1)
    : 0;
  const bestSubject = chartData.sort((a,b)=>b.avg-a.avg)[0]?.name || '—';

  return (
    <div>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:24 }}>
        <div>
          <h1 style={{ fontSize:24, fontWeight:700, marginBottom:4 }}>📝 My Marks</h1>
          <p style={{ color:'rgba(255,255,255,0.4)', fontSize:14 }}>View your examination results and performance.</p>
        </div>
        <div style={{ display:'flex', gap:4, background:'rgba(255,255,255,0.05)', borderRadius:10, padding:3 }}>
          {[{key:'cards',icon:'🗂️'},{key:'chart',icon:'📊'}].map(v => (
            <button key={v.key} onClick={() => setViewMode(v.key)}
              style={{ padding:'7px 16px', border:'none', borderRadius:8, cursor:'pointer', fontSize:13,
                background: viewMode===v.key?'white':'transparent',
                color: viewMode===v.key?'var(--brand-primary)':'#64748b',
                boxShadow: viewMode===v.key?'0 1px 4px rgba(0,0,0,0.08)':'none',
                fontWeight: viewMode===v.key?600:400 }}>
              {v.icon} {v.key.charAt(0).toUpperCase()+v.key.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {marks.length === 0 ? (
        <div className="card" style={{ textAlign:'center', padding:60 }}>
          <div style={{ fontSize:48, marginBottom:12 }}>📭</div>
          <h2 style={{ fontSize:18, fontWeight:600 }}>No marks recorded yet</h2>
          <p style={{ color:'rgba(255,255,255,0.4)', marginTop:8 }}>Your faculty will enter marks after examinations.</p>
        </div>
      ) : (
        <>
          {/* Stats */}
          <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:14, marginBottom:24 }}>
            {[
              { icon:'📊', label:'Overall Average', value:`${avgPct}%`, color:getGradeColor(Number(avgPct)), bg:getGradeColor(Number(avgPct))+'20' },
              { icon:'🏆', label:'Best Subject', value:bestSubject, color:'var(--role-student)', bg:'#fef9c3' },
              { icon:'📝', label:'Records', value:totalMarks, color:'#818cf8', bg:'#ede9fe' },
            ].map(s => (
              <div key={s.label} className="card" style={{ display:'flex', alignItems:'center', gap:14, padding:16 }}>
                <div style={{ width:44,height:44,borderRadius:12,background:s.bg,display:'flex',alignItems:'center',justifyContent:'center',fontSize:20,flexShrink:0 }}>{s.icon}</div>
                <div>
                  <div style={{ fontSize:20,fontWeight:800,color:s.color }}>{s.value}</div>
                  <div style={{ fontSize:12,color:'rgba(255,255,255,0.4)',marginTop:2 }}>{s.label}</div>
                </div>
              </div>
            ))}
          </div>

          {viewMode === 'chart' && (
            <div className="card" style={{ marginBottom:24 }}>
              <h3 style={{ fontWeight:700, fontSize:15, marginBottom:16 }}>📊 Performance by Subject</h3>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={chartData} barSize={52}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9"/>
                  <XAxis dataKey="name" tick={{ fontSize:11 }}/>
                  <YAxis domain={[0,100]} tick={{ fontSize:11 }} tickFormatter={v=>`${v}%`}/>
                  <Tooltip formatter={v=>[`${v}%`,'Avg Score']}/>
                  <Bar dataKey="avg" radius={[6,6,0,0]}>
                    {chartData.map((d,i) => <Cell key={i} fill={d.fill}/>)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
              {/* 75% line annotation */}
              <div style={{ fontSize:12, color:'rgba(255,255,255,0.4)', textAlign:'center', marginTop:6 }}>
                <span style={{ color:'#059669' }}>● Good (≥75%)</span>&nbsp;&nbsp;
                <span style={{ color:'var(--role-student)' }}>● Average (50–74%)</span>&nbsp;&nbsp;
                <span style={{ color:'#dc2626' }}>● Below (50%)</span>
              </div>
            </div>
          )}

          {/* Subject cards */}
          {Object.entries(grouped).map(([subj, g]) => {
            const overallPct = g.entries.reduce((s,m)=>s+(m.totalMarks>0?(m.marksObtained/m.totalMarks)*100:0),0)/g.entries.length;
            return (
              <div key={subj} className="card" style={{ marginBottom:16, borderLeft:`4px solid ${getGradeColor(overallPct)}` }}>
                <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:14 }}>
                  <div>
                    <h3 style={{ fontSize:16, fontWeight:700 }}>{subj}</h3>
                    {g.code && <span style={{ background:'#dbeafe',color:'#1d4ed8',padding:'2px 8px',borderRadius:8,fontSize:12,fontWeight:700 }}>{g.code}</span>}
                  </div>
                  <div style={{ textAlign:'right' }}>
                    <div style={{ fontSize:24,fontWeight:800,color:getGradeColor(overallPct) }}>{getGrade(overallPct)}</div>
                    <div style={{ fontSize:12,color:'rgba(255,255,255,0.4)' }}>Avg {overallPct.toFixed(1)}%</div>
                  </div>
                </div>
                <div style={{ overflowX:'auto' }}>
                  <table className="table">
                    <thead><tr><th>Exam</th><th>Obtained</th><th>Total</th><th>Percentage</th><th>Grade</th></tr></thead>
                    <tbody>
                      {g.entries.map(m => {
                        const pct = m.totalMarks>0?(m.marksObtained/m.totalMarks)*100:0;
                        const gc = getGradeColor(pct);
                        return (
                          <tr key={m.id}>
                            <td><span style={{ background:'#ede9fe',color:'#6d28d9',padding:'2px 10px',borderRadius:8,fontSize:12,fontWeight:600 }}>{m.examType}</span></td>
                            <td style={{ fontWeight:700,fontSize:16,color:gc }}>{m.marksObtained}</td>
                            <td style={{ color:'rgba(255,255,255,0.4)' }}>{m.totalMarks}</td>
                            <td>
                              <div style={{ display:'flex',alignItems:'center',gap:8 }}>
                                <div style={{ flex:1,background:'#e2e8f0',borderRadius:4,height:8,overflow:'hidden',minWidth:80 }}>
                                  <div style={{ width:`${Math.min(pct,100)}%`,background:gc,height:'100%',borderRadius:4,transition:'width 0.6s ease' }}/>
                                </div>
                                <span style={{ fontSize:13,fontWeight:700,color:gc,minWidth:50 }}>{pct.toFixed(1)}%</span>
                              </div>
                            </td>
                            <td><span style={{ background:gc+'20',color:gc,padding:'3px 12px',borderRadius:20,fontSize:13,fontWeight:800 }}>{getGrade(pct)}</span></td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
        </>
      )}
    </div>
  );
}
