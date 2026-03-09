import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, Tooltip, ResponsiveContainer } from 'recharts';

function StarRating({ value, onChange, label }) {
  const [hover, setHover] = useState(0);
  return (
    <div style={{ marginBottom:14 }}>
      <div style={{ fontSize:12, fontWeight:600, color:'var(--text-secondary)', marginBottom:6 }}>{label}</div>
      <div style={{ display:'flex', gap:6 }}>
        {[1,2,3,4,5].map(n => (
          <button key={n} type="button"
            onMouseEnter={() => setHover(n)} onMouseLeave={() => setHover(0)} onClick={() => onChange(n)}
            style={{ fontSize:24, background:'none', border:'none', cursor:'pointer', color:(hover||value)>=n?'#f59e0b':'var(--border-medium)', transition:'color .1s', lineHeight:1, padding:0 }}>
            ★
          </button>
        ))}
        <span style={{ fontSize:12, color:'var(--text-tertiary)', marginLeft:6, alignSelf:'center', fontWeight:600 }}>
          {value ? ['','Poor','Fair','Good','Very Good','Excellent'][value] : '—'}
        </span>
      </div>
    </div>
  );
}

function FeedbackForm({ assignment, alreadyReviewed, onDone }) {
  const [form, setForm] = useState({ ratingTeaching:0, ratingKnowledge:0, ratingCommunication:0, ratingAvailability:0, ratingOverall:0, comments:'' });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const sf = (k,v) => setForm(p => ({ ...p, [k]:v }));

  const isComplete = Object.entries(form).filter(([k]) => k.startsWith('rating')).every(([,v]) => v > 0);

  const handleSubmit = async () => {
    setSaving(true);
    try {
      await api.post('/feedback', { ...form, facultyId: assignment.faculty.id, subjectId: assignment.subject.id });
      onDone();
    } catch(e) { setMsg(e.response?.data?.message || 'Failed to submit.'); }
    finally { setSaving(false); }
  };

  if (alreadyReviewed) return (
    <div style={{ padding:'12px 16px', background:'var(--success-subtle)', borderRadius:'var(--r-md)', border:'1px solid var(--success-ring)', fontSize:13, color:'var(--success)', fontWeight:600, display:'flex', alignItems:'center', gap:8 }}>
      ✓ Feedback submitted for this faculty this year
    </div>
  );

  return (
    <div style={{ padding:'16px', background:'var(--bg-inset)', borderRadius:'var(--r-lg)', border:'1px solid var(--border-subtle)' }}>
      <StarRating label="Teaching Effectiveness" value={form.ratingTeaching} onChange={v => sf('ratingTeaching', v)} />
      <StarRating label="Subject Knowledge" value={form.ratingKnowledge} onChange={v => sf('ratingKnowledge', v)} />
      <StarRating label="Communication Skills" value={form.ratingCommunication} onChange={v => sf('ratingCommunication', v)} />
      <StarRating label="Availability & Support" value={form.ratingAvailability} onChange={v => sf('ratingAvailability', v)} />
      <StarRating label="Overall Rating" value={form.ratingOverall} onChange={v => sf('ratingOverall', v)} />
      <div className="form-group" style={{ marginBottom:12 }}>
        <label className="form-label">Additional Comments (optional, anonymous)</label>
        <textarea className="form-control" rows={3} value={form.comments} onChange={e => sf('comments', e.target.value)} placeholder="Any specific feedback you'd like to share…" style={{ resize:'vertical' }}/>
      </div>
      {msg && <div className="alert alert-error" style={{ marginBottom:10, padding:'8px 12px' }}>{msg}</div>}
      <button className="btn btn-primary" onClick={handleSubmit} disabled={!isComplete || saving}>
        {saving ? 'Submitting…' : '📤 Submit Feedback'}
      </button>
      <div style={{ fontSize:11, color:'var(--text-tertiary)', marginTop:8 }}>🔒 Your feedback is completely anonymous</div>
    </div>
  );
}

function RatingBar({ label, value }) {
  const color = value >= 4 ? 'var(--success)' : value >= 3 ? 'var(--warning)' : 'var(--danger)';
  return (
    <div style={{ marginBottom:10 }}>
      <div style={{ display:'flex', justifyContent:'space-between', fontSize:12.5, marginBottom:4 }}>
        <span style={{ color:'var(--text-secondary)', fontWeight:600 }}>{label}</span>
        <span style={{ fontWeight:700, color, fontFamily:'JetBrains Mono,monospace' }}>{value?.toFixed(1)} / 5</span>
      </div>
      <div style={{ height:8, background:'var(--bg-muted)', borderRadius:4, overflow:'hidden' }}>
        <div style={{ height:'100%', width:`${(value/5)*100}%`, background:color, borderRadius:4, transition:'width .6s ease' }}/>
      </div>
    </div>
  );
}

export default function FacultyFeedback() {
  const { user } = useAuth();
  const isManager = ['ADMIN','HOD'].includes(user?.role);
  const isStudent = user?.role === 'STUDENT';

  const [assignments, setAssignments] = useState([]);   // student's subject assignments
  const [myFeedback,  setMyFeedback]  = useState([]);   // already submitted
  const [summary,     setSummary]     = useState([]);   // HOD summary
  const [selected,    setSelected]    = useState(null); // faculty for HOD report
  const [report,      setReport]      = useState(null);
  const [loading,     setLoading]     = useState(true);
  const [expanded,    setExpanded]    = useState(null);

  useEffect(() => {
    if (isStudent) {
      Promise.allSettled([
        api.get('/student/my-subjects'),
        api.get('/feedback/my'),
      ]).then(([aR, fR]) => {
        // my-subjects returns ProgramSubject; we need FacultySubject pairings
        // Use faculty/subjects endpoint to get faculty-subject assignments
        api.get('/faculty/subjects').then(r => {
          setAssignments(r.data.data || []);
        }).catch(() => {});
        setMyFeedback(fR.status === 'fulfilled' ? fR.value.data.data || [] : []);
      }).finally(() => setLoading(false));
    } else if (isManager) {
      api.get('/feedback/summary').then(r => setSummary(r.data.data || [])).catch(() => {}).finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const loadReport = async (facultyId) => {
    setSelected(facultyId);
    const r = await api.get(`/feedback/faculty/${facultyId}`);
    setReport(r.data.data);
  };

  const alreadyReviewed = (facultyId, subjectId) =>
    myFeedback.some(f => f.faculty?.id === facultyId && f.subject?.id === subjectId);

  if (loading) return <div className="card" style={{ textAlign:'center', padding:60 }}><div className="spinner" style={{ margin:'0 auto 14px' }}/></div>;

  // ── HOD / ADMIN view ─────────────────────────────────────────────────────────
  if (isManager) {
    const radarData = report ? [
      { dim:'Teaching', value:report.avgTeaching||0 },
      { dim:'Knowledge', value:report.avgKnowledge||0 },
      { dim:'Communication', value:report.avgCommunication||0 },
      { dim:'Availability', value:report.avgAvailability||0 },
      { dim:'Overall', value:report.avgOverall||0 },
    ] : [];

    return (
      <div className="animate-fade-up">
        <div className="page-header">
          <div className="page-title-group">
            <h1 className="page-title">Faculty Feedback</h1>
            <p className="page-subtitle">Anonymous student ratings — current academic year</p>
          </div>
        </div>

        <div style={{ display:'grid', gridTemplateColumns:'300px 1fr', gap:20, alignItems:'flex-start' }}>
          {/* Faculty list */}
          <div className="card" style={{ padding:0, overflow:'hidden' }}>
            <div style={{ padding:'12px 16px', borderBottom:'1px solid var(--border-subtle)', fontWeight:700, fontSize:13, color:'var(--text-primary)' }}>All Faculty</div>
            {summary.length === 0 ? (
              <div style={{ padding:24, textAlign:'center', fontSize:13, color:'var(--text-tertiary)' }}>No feedback data yet.</div>
            ) : (
              summary.map(f => {
                const avg = f.avgOverall;
                const color = avg ? (avg >= 4 ? 'var(--success)' : avg >= 3 ? 'var(--warning)' : 'var(--danger)') : 'var(--text-tertiary)';
                return (
                  <div key={f.facultyId} onClick={() => loadReport(f.facultyId)}
                    style={{ padding:'12px 16px', cursor:'pointer', borderBottom:'1px solid var(--border-subtle)', display:'flex', justifyContent:'space-between', alignItems:'center', background:selected===f.facultyId?'var(--accent-subtle)':'transparent', transition:'background .15s' }}>
                    <div>
                      <div style={{ fontWeight:600, fontSize:13.5, color:'var(--text-primary)' }}>{f.name}</div>
                      <div style={{ fontSize:11, color:'var(--text-tertiary)', marginTop:1 }}>{f.responseCount} responses</div>
                    </div>
                    <div style={{ fontWeight:800, fontSize:16, fontFamily:'JetBrains Mono,monospace', color }}>
                      {avg ? avg.toFixed(1) : '—'}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Report panel */}
          <div>
            {!report ? (
              <div className="card" style={{ textAlign:'center', padding:48 }}>
                <div style={{ fontSize:40, marginBottom:12 }}>📊</div>
                <div style={{ fontWeight:700, fontSize:15 }}>Select a faculty member</div>
                <div style={{ fontSize:13, color:'var(--text-tertiary)', marginTop:4 }}>Click any name on the left to see their feedback report.</div>
              </div>
            ) : report.responseCount === 0 ? (
              <div className="card" style={{ textAlign:'center', padding:48 }}>
                <div style={{ fontSize:40, marginBottom:12 }}>📭</div>
                <div style={{ fontWeight:700, fontSize:15 }}>{report.faculty}</div>
                <div style={{ fontSize:13, color:'var(--text-tertiary)', marginTop:4 }}>No feedback received yet this year.</div>
              </div>
            ) : (
              <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
                <div className="card">
                  <div style={{ fontWeight:800, fontSize:16, marginBottom:4 }}>{report.facultyName}</div>
                  <div style={{ fontSize:12, color:'var(--text-tertiary)', marginBottom:16 }}>{report.responseCount} student responses · {report.academicYear}</div>
                  <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:20 }}>
                    <div>
                      <RatingBar label="Teaching" value={report.avgTeaching} />
                      <RatingBar label="Knowledge" value={report.avgKnowledge} />
                      <RatingBar label="Communication" value={report.avgCommunication} />
                      <RatingBar label="Availability" value={report.avgAvailability} />
                      <RatingBar label="Overall" value={report.avgOverall} />
                    </div>
                    <div>
                      <ResponsiveContainer width="100%" height={200}>
                        <RadarChart data={radarData}>
                          <PolarGrid stroke="var(--border-medium)"/>
                          <PolarAngleAxis dataKey="dim" tick={{ fill:'var(--text-tertiary)', fontSize:11 }}/>
                          <Radar dataKey="value" stroke="var(--accent)" fill="var(--accent)" fillOpacity={0.25} strokeWidth={2}/>
                          <Tooltip contentStyle={{ background:'var(--bg-card)', border:'1px solid var(--border-medium)', fontSize:12 }} formatter={v => [v.toFixed(1) + ' / 5', '']}/>
                        </RadarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
                {/* Rating distribution */}
                <div className="card">
                  <div style={{ fontWeight:700, fontSize:14, marginBottom:12 }}>Overall Rating Distribution</div>
                  {Object.entries(report.overallDistribution || {}).reverse().map(([star, count]) => (
                    <div key={star} style={{ display:'flex', alignItems:'center', gap:10, marginBottom:6 }}>
                      <span style={{ fontSize:12, fontWeight:700, color:'var(--text-secondary)', width:12 }}>{star}★</span>
                      <div style={{ flex:1, height:10, background:'var(--bg-muted)', borderRadius:5, overflow:'hidden' }}>
                        <div style={{ height:'100%', width:`${report.responseCount > 0 ? (count/report.responseCount)*100 : 0}%`, background:'#f59e0b', borderRadius:5, transition:'width .5s' }}/>
                      </div>
                      <span style={{ fontSize:11.5, color:'var(--text-tertiary)', width:20, textAlign:'right' }}>{count}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ── Student view ─────────────────────────────────────────────────────────────
  return (
    <div className="animate-fade-up">
      <div className="page-header">
        <div className="page-title-group">
          <h1 className="page-title">Faculty Feedback</h1>
          <p className="page-subtitle">Rate your faculty anonymously — helps improve teaching quality</p>
        </div>
      </div>

      {assignments.length === 0 ? (
        <div className="card"><div className="empty-state"><div className="es-icon">📝</div><h3>No subjects assigned yet</h3><p>Your faculty feedback forms will appear here once subjects are assigned.</p></div></div>
      ) : (
        <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
          {assignments.map(a => {
            const reviewed = alreadyReviewed(a.faculty?.id, a.subject?.id);
            const isOpen = expanded === a.id;
            return (
              <div key={a.id} className="card" style={{ padding:0, overflow:'hidden' }}>
                <div style={{ padding:'14px 18px', display:'flex', justifyContent:'space-between', alignItems:'center', cursor:'pointer', borderLeft:`4px solid ${reviewed ? 'var(--success)' : 'var(--accent)'}` }}
                  onClick={() => setExpanded(isOpen ? null : a.id)}>
                  <div>
                    <div style={{ fontWeight:700, fontSize:14.5 }}>{a.faculty?.name || '—'}</div>
                    <div style={{ fontSize:12, color:'var(--text-tertiary)', marginTop:2 }}>
                      {a.subject?.name} <span style={{ fontFamily:'JetBrains Mono,monospace' }}>({a.subject?.code})</span>
                    </div>
                  </div>
                  <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                    {reviewed && <span style={{ fontSize:11, fontWeight:700, color:'var(--success)', background:'var(--success-subtle)', padding:'2px 8px', borderRadius:20 }}>✓ Submitted</span>}
                    <span style={{ fontSize:12, color:'var(--text-tertiary)', transform:isOpen?'rotate(180deg)':'none', transition:'transform .2s' }}>▼</span>
                  </div>
                </div>
                {isOpen && (
                  <div style={{ padding:'0 18px 16px' }}>
                    <FeedbackForm
                      assignment={a}
                      alreadyReviewed={reviewed}
                      onDone={() => {
                        api.get('/feedback/my').then(r => setMyFeedback(r.data.data || []));
                        setExpanded(null);
                      }}
                    />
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
