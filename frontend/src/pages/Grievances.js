import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const CATEGORY_COLOR = {
  ACADEMIC:       { bg:'#dbeafe', color:'#1d4ed8' },
  FACILITY:       { bg:'#d1fae5', color:'#065f46' },
  HARASSMENT:     { bg:'#fee2e2', color:'#dc2626' },
  ADMINISTRATION: { bg:'#ede9fe', color:'#5b21b6' },
  OTHER:          { bg:'#f3f4f6', color:'#374151' },
};
const PRIORITY_COLOR = { LOW:'var(--success)', MEDIUM:'var(--warning)', HIGH:'var(--danger)', URGENT:'#7c2d12' };
const STATUS_STEPS = ['OPEN','IN_PROGRESS','RESOLVED','CLOSED'];
const STATUS_COLOR = { OPEN:'var(--warning)', IN_PROGRESS:'#0369a1', RESOLVED:'var(--success)', CLOSED:'var(--text-tertiary)', REJECTED:'var(--danger)' };

function StatusBadge({ status }) {
  return <span style={{ padding:'3px 10px', borderRadius:20, fontSize:11, fontWeight:700, background:`${STATUS_COLOR[status]}20`, color:STATUS_COLOR[status] }}>{status.replace('_',' ')}</span>;
}

function GrievanceDetail({ id, isManager, onClose, onRefresh }) {
  const [g, setG] = useState(null);
  const [note, setNote] = useState('');
  const [status, setStatus] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/grievances').then(r => {
      const found = (r.data.data || []).find(x => x.id === id);
      setG(found); setStatus(found?.status || '');
    });
  }, [id]);

  const handleUpdate = async () => {
    setSaving(true);
    try { await api.put(`/grievances/${id}/status`, { status, resolutionNote: note }); onRefresh(); onClose(); }
    finally { setSaving(false); }
  };

  if (!g) return null;
  const cat = CATEGORY_COLOR[g.category] || CATEGORY_COLOR.OTHER;

  return (
    <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,.55)', zIndex:1000, display:'flex', alignItems:'center', justifyContent:'center', padding:16 }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{ background:'var(--bg-card)', borderRadius:'var(--r-xl)', width:'100%', maxWidth:520, boxShadow:'var(--shadow-xl)', border:'1px solid var(--border-medium)', maxHeight:'90vh', overflowY:'auto' }}>
        <div style={{ padding:'18px 22px', borderBottom:'1px solid var(--border-subtle)', display:'flex', justifyContent:'space-between', alignItems:'flex-start', gap:10 }}>
          <div>
            <div style={{ display:'flex', gap:6, marginBottom:6, flexWrap:'wrap' }}>
              <span style={{ fontFamily:'JetBrains Mono,monospace', fontSize:11, color:'var(--text-tertiary)' }}>{g.ticketNumber}</span>
              <span style={{ padding:'2px 8px', borderRadius:20, fontSize:10.5, fontWeight:700, background:cat.bg, color:cat.color }}>{g.category}</span>
              <span style={{ padding:'2px 8px', borderRadius:20, fontSize:10.5, fontWeight:700, color:PRIORITY_COLOR[g.priority] }}>{g.priority}</span>
            </div>
            <div style={{ fontWeight:800, fontSize:16 }}>{g.title}</div>
            <div style={{ fontSize:12, color:'var(--text-tertiary)', marginTop:3 }}>By {g.submittedBy?.name} · {new Date(g.createdAt).toLocaleDateString('en-IN')}</div>
          </div>
          <button onClick={onClose} style={{ background:'var(--bg-muted)', border:'none', borderRadius:'var(--r-md)', width:28, height:28, cursor:'pointer', fontSize:14, flexShrink:0 }}>✕</button>
        </div>
        <div style={{ padding:'18px 22px' }}>
          <p style={{ fontSize:13.5, color:'var(--text-secondary)', lineHeight:1.7, whiteSpace:'pre-wrap', marginBottom:16 }}>{g.description}</p>

          {/* Status stepper */}
          <div style={{ display:'flex', alignItems:'center', gap:0, marginBottom:16 }}>
            {STATUS_STEPS.map((s, i) => (
              <React.Fragment key={s}>
                <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:3 }}>
                  <div style={{ width:24, height:24, borderRadius:'50%', background:STATUS_STEPS.indexOf(g.status) >= i ? 'var(--accent)' : 'var(--bg-muted)', border:`2px solid ${STATUS_STEPS.indexOf(g.status) >= i ? 'var(--accent)' : 'var(--border-medium)'}`, display:'flex', alignItems:'center', justifyContent:'center', fontSize:10, color:STATUS_STEPS.indexOf(g.status) >= i ? '#fff' : 'var(--text-tertiary)', fontWeight:700 }}>{STATUS_STEPS.indexOf(g.status) >= i ? '✓' : i+1}</div>
                  <div style={{ fontSize:9, color:'var(--text-tertiary)', fontWeight:600, textAlign:'center', maxWidth:60 }}>{s.replace('_',' ')}</div>
                </div>
                {i < STATUS_STEPS.length - 1 && <div style={{ flex:1, height:2, background:STATUS_STEPS.indexOf(g.status) > i ? 'var(--accent)' : 'var(--border-medium)', margin:'0 2px', marginBottom:16 }}/>}
              </React.Fragment>
            ))}
          </div>

          {g.resolutionNote && (
            <div style={{ padding:'12px 14px', background:'var(--bg-inset)', borderRadius:'var(--r-md)', border:'1px solid var(--border-subtle)', marginBottom:14 }}>
              <div style={{ fontSize:10.5, fontWeight:700, color:'var(--text-tertiary)', textTransform:'uppercase', letterSpacing:'.06em', marginBottom:4 }}>Resolution Note</div>
              <div style={{ fontSize:13, color:'var(--text-secondary)' }}>{g.resolutionNote}</div>
            </div>
          )}

          {isManager && (
            <div style={{ borderTop:'1px solid var(--border-subtle)', paddingTop:14, display:'flex', flexDirection:'column', gap:10 }}>
              <div style={{ fontWeight:600, fontSize:13 }}>Update Status</div>
              <select className="form-control" value={status} onChange={e => setStatus(e.target.value)}>
                {['OPEN','IN_PROGRESS','RESOLVED','CLOSED','REJECTED'].map(s => <option key={s} value={s}>{s.replace('_',' ')}</option>)}
              </select>
              <textarea className="form-control" rows={3} placeholder="Resolution / response note…" value={note} onChange={e => setNote(e.target.value)} style={{ resize:'vertical' }}/>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>{saving ? 'Saving…' : 'Update'}</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function Grievances() {
  const { user } = useAuth();
  const isManager = ['ADMIN','HOD'].includes(user?.role);

  const [list,      setList]      = useState([]);
  const [stats,     setStats]     = useState(null);
  const [loading,   setLoading]   = useState(true);
  const [filterStatus,setFilterStatus] = useState('ALL');
  const [selectedId,setSelectedId]= useState(null);
  const [showForm,  setShowForm]  = useState(false);
  const [msg,       setMsg]       = useState({ type:'', text:'' });
  const [form, setForm] = useState({ title:'', description:'', category:'ACADEMIC', priority:'MEDIUM' });
  const sf = (k,v) => setForm(p => ({ ...p, [k]:v }));

  const load = () => {
    const reqs = [api.get(`/grievances${filterStatus !== 'ALL' ? `?status=${filterStatus}` : ''}`)];
    if (isManager) reqs.push(api.get('/grievances/stats'));
    Promise.allSettled(reqs).then(([lR, sR]) => {
      setList(lR.status === 'fulfilled' ? lR.value.data.data || [] : []);
      if (sR) setStats(sR.status === 'fulfilled' ? sR.value.data.data : null);
    }).finally(() => setLoading(false));
  };
  useEffect(() => { setLoading(true); load(); }, [filterStatus]);

  const handleSubmit = async () => {
    if (!form.title.trim() || !form.description.trim()) return;
    try {
      await api.post('/grievances', form);
      setMsg({ type:'success', text:'Grievance submitted. You will receive updates on its progress.' });
      setShowForm(false); setForm({ title:'', description:'', category:'ACADEMIC', priority:'MEDIUM' }); load();
    } catch(e) { setMsg({ type:'error', text: e.response?.data?.message || 'Failed to submit.' }); }
  };

  const statuses = ['ALL','OPEN','IN_PROGRESS','RESOLVED','CLOSED','REJECTED'];
  const fmtDate = d => new Date(d).toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'numeric' });

  return (
    <div className="animate-fade-up">
      <div className="page-header">
        <div className="page-title-group">
          <h1 className="page-title">Grievance Portal</h1>
          <p className="page-subtitle">{isManager ? 'Review and resolve submitted complaints' : 'Submit and track your complaints'}</p>
        </div>
        {!isManager && <button className="btn btn-primary" onClick={() => setShowForm(s => !s)}>{showForm ? '✕ Cancel' : '+ Submit Grievance'}</button>}
      </div>

      {msg.text && <div className={`alert ${msg.type === 'success' ? 'alert-success' : 'alert-error'}`} style={{ marginBottom:16 }}>{msg.text}<button onClick={() => setMsg({ type:'', text:'' })} style={{ float:'right', background:'none', border:'none', cursor:'pointer' }}>✕</button></div>}

      {/* Stats for managers */}
      {isManager && stats && (
        <div className="stat-grid" style={{ marginBottom:20 }}>
          {[
            { icon:'📋', label:'Total', value:stats.total, color:'var(--accent)' },
            { icon:'🔴', label:'Open', value:stats.open||0, color:'var(--danger)' },
            { icon:'🔵', label:'In Progress', value:stats.in_progress||0, color:'#0369a1' },
            { icon:'✅', label:'Resolved', value:stats.resolved||0, color:'var(--success)' },
          ].map(s => (
            <div key={s.label} className="stat-card" style={{ borderTop:`2px solid ${s.color}30`, textAlign:'center' }}>
              <div style={{ fontSize:22, marginBottom:8 }}>{s.icon}</div>
              <div style={{ fontSize:28, fontWeight:900, color:s.color, fontFamily:'JetBrains Mono,monospace' }}>{s.value}</div>
              <div style={{ fontSize:11, color:'var(--text-tertiary)', marginTop:4, fontWeight:600, textTransform:'uppercase', letterSpacing:'.04em' }}>{s.label}</div>
            </div>
          ))}
        </div>
      )}

      {/* Submit form */}
      {showForm && !isManager && (
        <div className="card animate-fade-up" style={{ marginBottom:20, borderLeft:'3px solid var(--accent)' }}>
          <div style={{ fontWeight:700, fontSize:15, marginBottom:14 }}>📝 New Grievance</div>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(200px,1fr))', gap:12 }}>
            <div className="form-group" style={{ gridColumn:'1/-1', marginBottom:0 }}>
              <label className="form-label">Subject *</label>
              <input className="form-control" placeholder="Brief summary of your complaint" value={form.title} onChange={e => sf('title', e.target.value)} />
            </div>
            <div className="form-group" style={{ marginBottom:0 }}>
              <label className="form-label">Category</label>
              <select className="form-control" value={form.category} onChange={e => sf('category', e.target.value)}>
                {Object.keys(CATEGORY_COLOR).map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div className="form-group" style={{ marginBottom:0 }}>
              <label className="form-label">Priority</label>
              <select className="form-control" value={form.priority} onChange={e => sf('priority', e.target.value)}>
                {['LOW','MEDIUM','HIGH','URGENT'].map(p => <option key={p}>{p}</option>)}
              </select>
            </div>
            <div className="form-group" style={{ gridColumn:'1/-1', marginBottom:0 }}>
              <label className="form-label">Description *</label>
              <textarea className="form-control" rows={4} placeholder="Describe your grievance in detail…" value={form.description} onChange={e => sf('description', e.target.value)} style={{ resize:'vertical' }}/>
            </div>
          </div>
          <div style={{ display:'flex', gap:8, marginTop:14 }}>
            <button className="btn btn-primary" onClick={handleSubmit} disabled={!form.title.trim() || !form.description.trim()}>Submit</button>
            <button className="btn btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
          </div>
        </div>
      )}

      {/* Filter pills */}
      <div style={{ display:'flex', gap:6, marginBottom:16, flexWrap:'wrap' }}>
        {statuses.map(s => (
          <button key={s} onClick={() => setFilterStatus(s)} style={{
            padding:'5px 12px', borderRadius:20, border:'1.5px solid', fontSize:12, fontWeight:600, cursor:'pointer', fontFamily:'inherit', transition:'all .15s',
            background:filterStatus===s?'var(--accent)':'transparent', color:filterStatus===s?'#fff':'var(--text-secondary)',
            borderColor:filterStatus===s?'var(--accent)':'var(--border-medium)',
          }}>{s === 'ALL' ? 'All' : s.replace('_',' ')}</button>
        ))}
      </div>

      {/* List */}
      {loading ? (
        <div className="card" style={{ textAlign:'center', padding:48 }}><div className="spinner" style={{ margin:'0 auto 12px' }}/></div>
      ) : list.length === 0 ? (
        <div className="card"><div className="empty-state"><div className="es-icon">📋</div><h3>No grievances</h3><p>{isManager ? 'No complaints submitted yet.' : 'Click "Submit Grievance" above to raise a complaint.'}</p></div></div>
      ) : (
        <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
          {list.map(g => {
            const cat = CATEGORY_COLOR[g.category] || CATEGORY_COLOR.OTHER;
            return (
              <div key={g.id} className="card animate-fade-up" onClick={() => setSelectedId(g.id)}
                style={{ padding:'14px 18px', cursor:'pointer', borderLeft:`4px solid ${STATUS_COLOR[g.status]||'var(--border-medium)'}` }}>
                <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', gap:10, flexWrap:'wrap' }}>
                  <div style={{ flex:1 }}>
                    <div style={{ display:'flex', gap:6, marginBottom:6, flexWrap:'wrap', alignItems:'center' }}>
                      <span style={{ fontFamily:'JetBrains Mono,monospace', fontSize:10.5, color:'var(--text-tertiary)', background:'var(--bg-inset)', padding:'1px 6px', borderRadius:4 }}>{g.ticketNumber}</span>
                      <span style={{ padding:'2px 8px', borderRadius:20, fontSize:10.5, fontWeight:700, background:cat.bg, color:cat.color }}>{g.category}</span>
                      <span style={{ fontSize:11, fontWeight:700, color:PRIORITY_COLOR[g.priority] }}>● {g.priority}</span>
                    </div>
                    <div style={{ fontWeight:700, fontSize:14, color:'var(--text-primary)', marginBottom:3 }}>{g.title}</div>
                    <div style={{ fontSize:11.5, color:'var(--text-tertiary)' }}>
                      {isManager ? `By ${g.submittedBy?.name} · ` : ''}{fmtDate(g.createdAt)}
                    </div>
                  </div>
                  <StatusBadge status={g.status} />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {selectedId && (
        <GrievanceDetail id={selectedId} isManager={isManager} onClose={() => setSelectedId(null)} onRefresh={load} />
      )}
    </div>
  );
}
