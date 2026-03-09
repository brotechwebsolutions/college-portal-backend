import React, { useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const TYPE_CONFIG = {
  ACADEMIC:  { c:'var(--brand-light)', label:'📚 Academic' },
  CULTURAL:  { c:'#ec4899', label:'🎭 Cultural' },
  SPORTS:    { c:'var(--role-faculty)', label:'🏆 Sports' },
  TECHNICAL: { c:'var(--role-hod)', label:'💻 Technical' },
  OTHER:     { c:'var(--role-student)', label:'🎉 Other' },
};

export default function Events() {
  const { user } = useAuth();
  const role = user?.role || '';
  const canManage = role === 'ADMIN' || role === 'HOD';

  const [events, setEvents]   = useState([]);
  const [tab, setTab]         = useState('upcoming');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm]       = useState({ title:'', description:'', eventDate:'', venue:'', eventType:'ACADEMIC', isImportant:false });
  const [msg, setMsg]         = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const r = await api.get('/events');
      setEvents(Array.isArray(r.data.data) ? r.data.data : []);
    } catch(e) { setEvents([]); } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const handleCreate = async (e) => {
    e.preventDefault(); setMsg('');
    if (!form.title || !form.eventDate) { setMsg('❌ Title and date are required.'); return; }
    try {
      await api.post('/events', form);
      setMsg('✅ Event created!');
      setForm({ title:'', description:'', eventDate:'', venue:'', eventType:'ACADEMIC', isImportant:false });
      setShowForm(false); load();
    } catch(e) { setMsg('❌ ' + (e.response?.data?.message || 'Failed')); }
  };

  const handleRegister = async (id) => {
    try { await api.post(`/events/${id}/register`); setMsg('✅ Registered for event!'); }
    catch(e) { setMsg('❌ ' + (e.response?.data?.message || 'Registration failed')); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this event?')) return;
    try { await api.delete(`/events/${id}`); setMsg('✅ Event deleted!'); load(); }
    catch(e) { setMsg('❌ ' + (e.response?.data?.message || 'Failed')); }
  };

  const today = new Date().toISOString().split('T')[0];
  const upcoming = events.filter(e => e?.eventDate >= today);
  const past     = events.filter(e => e?.eventDate < today);
  const displayed = tab === 'upcoming' ? upcoming : tab === 'past' ? past : events;

  return (
    <div style={{ animation:'fadeUp 0.4s ease' }}>
      <style>{`@keyframes fadeUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}`}</style>
      <div className="page-header flex-between">
        <div><h1>🎉 Events</h1><p>College events and activities</p></div>
        {canManage && (
          <button className="btn btn-primary" onClick={() => setShowForm(s => !s)}>
            {showForm ? '✕ Cancel' : '+ Create Event'}
          </button>
        )}
      </div>

      {msg && <div className={`alert ${msg.startsWith('✅') ? 'alert-success' : 'alert-error'}`} style={{ marginBottom:16, display:'flex', justifyContent:'space-between', alignItems:'center' }}>
        <span>{msg}</span><button onClick={() => setMsg('')} style={{ background:'none', border:'none', cursor:'pointer', color:'inherit', fontSize:16 }}>×</button>
      </div>}

      {showForm && canManage && (
        <div className="card" style={{ marginBottom:24, borderLeft:'3px solid var(--role-faculty)' }}>
          <h3 style={{ fontWeight:800, fontSize:16, marginBottom:20 }}>Create New Event</h3>
          <form onSubmit={handleCreate}>
            <div className="grid-2">
              <div className="form-group"><label>Title *</label><input className="form-control" value={form.title} onChange={e => setForm({...form, title:e.target.value})} placeholder="Event title" required /></div>
              <div className="form-group"><label>Date *</label><input className="form-control" type="date" value={form.eventDate} onChange={e => setForm({...form, eventDate:e.target.value})} required /></div>
              <div className="form-group"><label>Venue</label><input className="form-control" value={form.venue} onChange={e => setForm({...form, venue:e.target.value})} placeholder="e.g. Main Auditorium" /></div>
              <div className="form-group"><label>Type</label>
                <select className="form-control" value={form.eventType} onChange={e => setForm({...form, eventType:e.target.value})}>
                  {Object.entries(TYPE_CONFIG).map(([k,v]) => <option key={k} value={k}>{v.label}</option>)}
                </select>
              </div>
              <div className="form-group" style={{ gridColumn:'1/-1' }}><label>Description</label>
                <textarea className="form-control" rows={3} value={form.description} onChange={e => setForm({...form, description:e.target.value})} placeholder="Event description..." />
              </div>
            </div>
            <label style={{ display:'flex', alignItems:'center', gap:8, marginBottom:16, cursor:'pointer', fontSize:14, color:'rgba(255,255,255,0.6)', fontWeight:500 }}>
              <input type="checkbox" checked={form.isImportant} onChange={e => setForm({...form, isImportant:e.target.checked})} style={{ width:18, height:18, accentColor:'var(--role-student)' }} />
              ⭐ Mark as Important
            </label>
            <div style={{ display:'flex', gap:10 }}>
              <button className="btn btn-primary" type="submit">🎉 Create Event</button>
              <button className="btn btn-outline" type="button" onClick={() => setShowForm(false)}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      {/* Tabs */}
      <div className="tabs" style={{ marginBottom:20 }}>
        {[
          { k:'upcoming', l:`📅 Upcoming (${upcoming.length})` },
          { k:'all',      l:`🗂️ All (${events.length})` },
          { k:'past',     l:`🕰️ Past (${past.length})` },
        ].map(t => (
          <button key={t.k} className={`tab-btn${tab===t.k?' active':''}`} onClick={() => setTab(t.k)}>{t.l}</button>
        ))}
      </div>

      {loading ? (
        <div className="card"><div className="empty-state"><div className="es-icon">⏳</div><h3>Loading...</h3></div></div>
      ) : displayed.length === 0 ? (
        <div className="card"><div className="empty-state"><div className="es-icon">🎉</div><h3>No events</h3><p>{canManage ? 'Create the first event!' : 'No events scheduled.'}</p></div></div>
      ) : (
        <div className="grid-auto">
          {displayed.map(ev => {
            const tc = TYPE_CONFIG[ev?.eventType] || TYPE_CONFIG.OTHER;
            const isPast = ev?.eventDate < today;
            return (
              <div key={ev?.id} className="card" style={{ borderTop:`3px solid ${tc.c}`, opacity: isPast ? 0.7 : 1 }}>
                <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:10 }}>
                  <span style={{ fontSize:11, fontWeight:700, color:tc.c, background:`${tc.c}15`, padding:'3px 10px', borderRadius:20, border:`1px solid ${tc.c}30` }}>{tc.label}</span>
                  <div style={{ display:'flex', gap:4, alignItems:'center' }}>
                    {ev?.isImportant && <span title="Important" style={{ fontSize:14 }}>⭐</span>}
                    {canManage && (
                      <button className="btn btn-danger btn-sm" onClick={() => handleDelete(ev?.id)} title="Delete">🗑</button>
                    )}
                  </div>
                </div>
                <h3 style={{ fontWeight:800, fontSize:16, marginBottom:6, lineHeight:1.3 }}>{ev?.title}</h3>
                {ev?.description && <p style={{ color:'rgba(255,255,255,0.5)', fontSize:13, lineHeight:1.5, marginBottom:10 }}>{ev.description}</p>}
                <div style={{ display:'flex', flexDirection:'column', gap:4, fontSize:12, color:'rgba(255,255,255,0.45)', marginBottom:12 }}>
                  {ev?.eventDate && <span>📅 {new Date(ev.eventDate).toLocaleDateString('en-IN', { weekday:'long', year:'numeric', month:'long', day:'numeric' })}</span>}
                  {ev?.venue && <span>📍 {ev.venue}</span>}
                  {ev?.createdByName && <span>👤 By {ev.createdByName}</span>}
                </div>
                {!isPast && role === 'STUDENT' && (
                  <button className="btn btn-primary btn-sm" onClick={() => handleRegister(ev?.id)} style={{ width:'100%' }}>
                    Register →
                  </button>
                )}
                {isPast && <div style={{ textAlign:'center', fontSize:12, color:'rgba(255,255,255,0.3)', fontWeight:700 }}>Event Completed</div>}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
