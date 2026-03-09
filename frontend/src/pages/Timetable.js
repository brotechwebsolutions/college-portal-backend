import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

const DAYS  = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const HOURS = ['9:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00'];
const SLOT_COLORS = [
  '#0f766e','#0369a1','#7c3aed','#c2410c','#0891b2','#059669','#b45309','#9333ea',
];

function slotColor(name, map) {
  if (!map[name]) {
    const idx = Object.keys(map).length % SLOT_COLORS.length;
    map[name] = SLOT_COLORS[idx];
  }
  return map[name];
}

function isCurrentSlot(entry) {
  const now  = new Date();
  const days = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  if (days[now.getDay()] !== entry.dayOfWeek) return false;
  const [sh, sm] = (entry.startTime || '00:00').split(':').map(Number);
  const [eh, em] = (entry.endTime   || '00:00').split(':').map(Number);
  const nowMin   = now.getHours() * 60 + now.getMinutes();
  return nowMin >= sh * 60 + sm - 30 && nowMin <= eh * 60 + em + 30;
}

export default function Timetable() {
  const { user }  = useAuth();
  const navigate  = useNavigate();
  const canEdit   = ['ADMIN','HOD'].includes(user?.role);
  const canAttend = ['FACULTY','HOD'].includes(user?.role);

  const [entries,     setEntries]     = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [showForm,    setShowForm]    = useState(false);
  const [view,        setView]        = useState('grid');
  const [subjects,    setSubjects]    = useState([]);
  const [facultyList, setFacultyList] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [dropLoading, setDropLoading] = useState(false);
  const [msg,         setMsg]         = useState('');
  // Searchable dropdown state — stores the display text the user types/selects
  const [subjectSearch,  setSubjectSearch]  = useState('');
  const [facultySearch,  setFacultySearch]  = useState('');
  const [form,        setForm]        = useState({
    dayOfWeek: 'Monday', startTime: '09:00', endTime: '10:00',
    subjectId: '', facultyId: '', room: '', semester: 1, section: 'A', departmentId: null,
  });
  const colorMap = {};

  // ── Load timetable entries ──────────────────────────────────────────────────
  const load = () => {
    api.get('/timetable')
      .then(r => setEntries(r.data.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  // ── Load dropdown data when form opens ─────────────────────────────────────
  // Uses /api/timetable/subjects and /api/timetable/faculty — both allow ADMIN+HOD
  useEffect(() => {
    if (!canEdit || !showForm) return;
    setDropLoading(true);
    Promise.allSettled([
      api.get('/timetable/subjects'),
      api.get('/timetable/faculty'),
      api.get('/timetable/departments'),
    ]).then(([sRes, fRes, dRes]) => {
      if (sRes.status === 'fulfilled') setSubjects(sRes.value.data.data || []);
      if (fRes.status === 'fulfilled') setFacultyList(fRes.value.data.data || []);
      if (dRes.status === 'fulfilled') setDepartments(dRes.value.data.data || []);
    }).finally(() => setDropLoading(false));
  }, [canEdit, showForm]);

  // ── Save entry ──────────────────────────────────────────────────────────────
  const handleSave = async (e) => {
    e.preventDefault();
    setMsg('');
    if (!form.subjectId) { setMsg('❌ Please select a subject'); return; }
    const payload = {
      ...form,
      subjectId:    form.subjectId    ? Number(form.subjectId)    : null,
      facultyId:    form.facultyId    ? Number(form.facultyId)    : null,
      departmentId: form.departmentId ? Number(form.departmentId) : null,
    };
    try {
      await api.post('/timetable', payload);
      setMsg('✅ Entry added!');
      setShowForm(false);
      setForm({ dayOfWeek:'Monday', startTime:'09:00', endTime:'10:00',
                subjectId:'', facultyId:'', room:'', semester:1, section:'A', departmentId:null });
      setSubjectSearch('');
      setFacultySearch('');
      load();
    } catch (err) {
      setMsg('❌ ' + (err.response?.data?.message || 'Failed to save'));
    }
  };

  const handleDelete = async (id, e) => {
    e.stopPropagation();
    try { await api.delete(`/timetable/${id}`); load(); }
    catch { setMsg('❌ Delete failed'); }
  };

  const handleSlotClick = (entry) => {
    if (!canAttend) return;
    const params = new URLSearchParams({
      subjectName: entry.subjectName || '',
      section:     entry.section     || 'A',
      startTime:   entry.startTime   || '',
      endTime:     entry.endTime     || '',
      day:         entry.dayOfWeek   || '',
    });
    navigate(`/faculty/attendance?fromTimetable=1&${params.toString()}`);
  };

  // ── Build grid ──────────────────────────────────────────────────────────────
  const grid = {};
  DAYS.forEach(d => { grid[d] = {}; });
  entries.forEach(e => {
    if (e?.dayOfWeek && grid[e.dayOfWeek]) {
      const key = (e.startTime || '').substring(0,5).replace(/^0/,'');
      if (!grid[e.dayOfWeek][key]) grid[e.dayOfWeek][key] = [];
      grid[e.dayOfWeek][key].push(e);
    }
  });

  const todayName = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][new Date().getDay()];

  // ── Shared slot card style helpers ──────────────────────────────────────────
  const slotCard = (e, clickable) => {
    const bg        = slotColor(e.subjectName, colorMap);
    const isCurrent = isCurrentSlot(e);
    return (
      <div
        key={e.id}
        onClick={() => clickable && handleSlotClick(e)}
        title={clickable ? `Click to start attendance — ${e.subjectName} (Sec ${e.section || 'A'})` : undefined}
        style={{
          background:   `${bg}18`, border: `1px solid ${isCurrent ? bg : bg+'40'}`,
          borderLeft:   `3px solid ${bg}`, borderRadius: 'var(--r-md)',
          padding:      '6px 8px', marginBottom: 4, position: 'relative',
          cursor:       clickable ? 'pointer' : 'default', transition: 'all 0.15s',
          boxShadow:    isCurrent ? `0 0 0 2px ${bg}40,0 2px 8px ${bg}20` : undefined,
        }}
        onMouseEnter={el => { if (clickable) { el.currentTarget.style.background=`${bg}28`; el.currentTarget.style.transform='translateY(-1px)'; el.currentTarget.style.boxShadow=`0 4px 14px ${bg}30`; }}}
        onMouseLeave={el => { if (clickable) { el.currentTarget.style.background=`${bg}18`; el.currentTarget.style.transform=''; el.currentTarget.style.boxShadow=isCurrent?`0 0 0 2px ${bg}40,0 2px 8px ${bg}20`:''; }}}
      >
        {isCurrent && <span style={{ position:'absolute', top:4, right:4, width:6, height:6, borderRadius:'50%', background:bg, animation:'pulse 1.5s ease-in-out infinite' }} />}
        <div style={{ fontSize:11.5, fontWeight:700, color:bg, lineHeight:1.3 }}>{e.subjectName}</div>
        {e.facultyName && <div style={{ fontSize:10, color:'var(--text-tertiary)', marginTop:1 }}>{e.facultyName}</div>}
        {e.room && <div style={{ fontSize:10, color:'var(--text-tertiary)' }}>📍 {e.room}</div>}
        {e.section && <span style={{ fontSize:9.5, fontFamily:'JetBrains Mono,monospace', color:bg+'cc' }}>Sec {e.section}</span>}
        {clickable && <div style={{ marginTop:4, fontSize:9, color:bg, fontWeight:600, opacity:0.8 }}>▶ Start attendance</div>}
        {canEdit && (
          <button onClick={ev => handleDelete(e.id, ev)}
            style={{ position:'absolute', top:3, right:canAttend?14:3, background:'none', border:'none', cursor:'pointer', fontSize:11, color:'var(--text-tertiary)', padding:0, lineHeight:1 }}
            onMouseEnter={ev => ev.currentTarget.style.color='var(--danger)'}
            onMouseLeave={ev => ev.currentTarget.style.color='var(--text-tertiary)'}
            title="Delete entry">✕</button>
        )}
      </div>
    );
  };

  return (
    <div className="animate-fade-up">

      {/* ── Header ── */}
      <div className="page-header">
        <div className="page-title-group">
          <h1 className="page-title">Timetable</h1>
          <p className="page-subtitle">
            Class schedule{canAttend && ' · Click a slot to start attendance'}
          </p>
        </div>
        <div style={{ display:'flex', gap:8, alignItems:'center' }}>
          {canAttend && (
            <div style={{ padding:'6px 12px', background:'var(--accent-subtle)', border:'1px solid var(--accent-ring)', borderRadius:'var(--r-md)', fontSize:11.5, color:'var(--accent-dark)', fontWeight:500, display:'flex', alignItems:'center', gap:6 }}>
              <span style={{ width:7, height:7, borderRadius:'50%', background:'var(--accent)', display:'inline-block', animation:'pulse 1.5s ease-in-out infinite' }} />
              Click slot → Start Attendance
            </div>
          )}
          <div style={{ display:'flex', gap:3, background:'var(--bg-inset)', border:'1px solid var(--border-light)', borderRadius:'var(--r-lg)', padding:3 }}>
            {[{k:'grid',i:'⊞'},{k:'list',i:'☰'}].map(v => (
              <button key={v.k} onClick={() => setView(v.k)} style={{
                padding:'6px 14px', border:'none', borderRadius:'var(--r-md)', cursor:'pointer',
                fontSize:13, fontWeight: view===v.k?600:400, fontFamily:'inherit',
                background: view===v.k?'var(--accent)':'transparent',
                color: view===v.k?'white':'var(--text-secondary)', transition:'all 0.15s',
              }}>{v.i}</button>
            ))}
          </div>
          {canEdit && (
            <button className="btn btn-primary" onClick={() => { setShowForm(s => !s); if (showForm) { setSubjectSearch(''); setFacultySearch(''); } }}>
              {showForm ? '✕ Cancel' : '+ Add Entry'}
            </button>
          )}
        </div>
      </div>

      {/* ── Alert ── */}
      {msg && (
        <div className={`alert ${msg.startsWith('✅') ? 'alert-success' : 'alert-error'}`}
          style={{ marginBottom:16, display:'flex', justifyContent:'space-between', alignItems:'center' }}>
          <span>{msg}</span>
          <button onClick={() => setMsg('')} style={{ background:'none', border:'none', cursor:'pointer', color:'inherit', fontSize:16 }}>×</button>
        </div>
      )}

      {/* ── Add Entry Form ── */}
      {showForm && canEdit && (
        <div className="card" style={{ marginBottom:24, borderLeft:'3px solid var(--accent)' }}>
          <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:18 }}>
            <h3 style={{ fontWeight:700, fontSize:15, color:'var(--text-primary)', margin:0 }}>
              Add Timetable Entry
            </h3>
            {dropLoading && (
              <span style={{ fontSize:11.5, color:'var(--text-tertiary)', display:'flex', alignItems:'center', gap:6 }}>
                <span style={{ width:10, height:10, border:'2px solid var(--accent)', borderTopColor:'transparent', borderRadius:'50%', display:'inline-block', animation:'spin 0.7s linear infinite' }} />
                Loading subjects &amp; faculty…
              </span>
            )}
          </div>

          <form onSubmit={handleSave}>
            <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(210px, 1fr))', gap:14 }}>

              {/* ── Subject — searchable combo ── */}
              <div className="form-group">
                <label className="form-label">
                  Subject <span style={{ color:'var(--danger)' }}>*</span>
                </label>
                <input
                  className="form-control"
                  list="subject-list"
                  placeholder={dropLoading ? 'Loading subjects…' : 'Type or select subject…'}
                  value={subjectSearch}
                  disabled={dropLoading}
                  required
                  autoComplete="off"
                  onChange={e => {
                    const txt = e.target.value;
                    setSubjectSearch(txt);
                    // Match by display label "Name (CODE)" or just name
                    const match = subjects.find(s =>
                      `${s.name}${s.code ? ` (${s.code})` : ''}` === txt ||
                      s.name === txt
                    );
                    setForm(f => ({ ...f, subjectId: match ? match.id : '' }));
                  }}
                  style={{ color: form.subjectId ? 'var(--text-primary)' : undefined }}
                />
                <datalist id="subject-list">
                  {subjects.map(s => (
                    <option key={s.id} value={`${s.name}${s.code ? ` (${s.code})` : ''}`} />
                  ))}
                </datalist>
                {!dropLoading && subjects.length === 0 && (
                  <p style={{ fontSize:11, color:'var(--warning)', marginTop:4, marginBottom:0 }}>
                    ⚠ No subjects found. Add subjects first.
                  </p>
                )}
                {subjectSearch && !form.subjectId && subjects.length > 0 && (
                  <p style={{ fontSize:11, color:'var(--warning)', marginTop:4, marginBottom:0 }}>
                    ⚠ No match — pick from the list.
                  </p>
                )}
              </div>

              {/* ── Faculty — searchable combo ── */}
              <div className="form-group">
                <label className="form-label">Faculty (Instructor)</label>
                <input
                  className="form-control"
                  list="faculty-list"
                  placeholder={dropLoading ? 'Loading faculty…' : 'Type or select faculty…'}
                  value={facultySearch}
                  disabled={dropLoading}
                  autoComplete="off"
                  onChange={e => {
                    const txt = e.target.value;
                    setFacultySearch(txt);
                    const match = facultyList.find(f =>
                      `${f.name}${f.email ? ` — ${f.email}` : ''}` === txt ||
                      f.name === txt
                    );
                    setForm(f => ({ ...f, facultyId: match ? match.id : '' }));
                  }}
                  style={{ color: form.facultyId ? 'var(--text-primary)' : undefined }}
                />
                <datalist id="faculty-list">
                  {facultyList.map(f => (
                    <option key={f.id} value={`${f.name}${f.email ? ` — ${f.email}` : ''}`} />
                  ))}
                </datalist>
                {!dropLoading && facultyList.length === 0 && (
                  <p style={{ fontSize:11, color:'var(--warning)', marginTop:4, marginBottom:0 }}>
                    ⚠ No faculty found. Add faculty from User Management.
                  </p>
                )}
              </div>

              {/* Day */}
              <div className="form-group">
                <label className="form-label">Day <span style={{ color:'var(--danger)' }}>*</span></label>
                <select className="form-control" value={form.dayOfWeek}
                  onChange={e => setForm({ ...form, dayOfWeek: e.target.value })}>
                  {DAYS.map(d => <option key={d}>{d}</option>)}
                </select>
              </div>

              {/* Start Time */}
              <div className="form-group">
                <label className="form-label">Start Time</label>
                <input className="form-control" type="time" value={form.startTime}
                  onChange={e => setForm({ ...form, startTime: e.target.value })} />
              </div>

              {/* End Time */}
              <div className="form-group">
                <label className="form-label">End Time</label>
                <input className="form-control" type="time" value={form.endTime}
                  onChange={e => setForm({ ...form, endTime: e.target.value })} />
              </div>

              {/* Room */}
              <div className="form-group">
                <label className="form-label">Room</label>
                <input className="form-control" value={form.room}
                  onChange={e => setForm({ ...form, room: e.target.value })}
                  placeholder="e.g. Room 101" />
              </div>

              {/* Semester */}
              <div className="form-group">
                <label className="form-label">Semester</label>
                <select className="form-control" value={form.semester}
                  onChange={e => setForm({ ...form, semester: Number(e.target.value) })}>
                  {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s}>Semester {s}</option>)}
                </select>
              </div>

              {/* Section */}
              <div className="form-group">
                <label className="form-label">Section</label>
                <select className="form-control" value={form.section}
                  onChange={e => setForm({ ...form, section: e.target.value })}>
                  {['A','B','C','D'].map(s => <option key={s}>{s}</option>)}
                </select>
              </div>

              {/* Department — ADMIN only */}
              {user?.role === 'ADMIN' && departments.length > 0 && (
                <div className="form-group">
                  <label className="form-label">Department</label>
                  <select className="form-control" value={form.departmentId || ''}
                    onChange={e => setForm({ ...form, departmentId: e.target.value ? Number(e.target.value) : null })}>
                    <option value="">— Auto-assign —</option>
                    {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </div>
              )}

            </div>

            <div style={{ display:'flex', gap:10, marginTop:18 }}>
              <button className="btn btn-primary" type="submit" disabled={dropLoading}>
                💾 Save Entry
              </button>
              <button className="btn btn-outline" type="button" onClick={() => { setShowForm(false); setSubjectSearch(''); setFacultySearch(''); }}>
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ── Timetable body ── */}
      {loading ? (
        <div className="card"><div className="empty-state"><div className="es-icon">⏳</div><h3>Loading…</h3></div></div>
      ) : entries.length === 0 ? (
        <div className="card"><div className="empty-state"><div className="es-icon">📅</div><h3>No timetable entries</h3><p>{canEdit ? 'Click "+ Add Entry" to get started.' : 'Timetable will appear here once created.'}</p></div></div>
      ) : view === 'grid' ? (

        /* ── GRID VIEW ── */
        <div className="card" style={{ overflowX:'auto', padding:0 }}>
          <table style={{ width:'100%', borderCollapse:'collapse', minWidth:700 }}>
            <thead>
              <tr>
                <th style={{ padding:'12px 16px', background:'var(--bg-inset)', borderBottom:'1px solid var(--border-medium)', fontSize:10.5, fontWeight:700, color:'var(--text-tertiary)', letterSpacing:'0.07em', textTransform:'uppercase', textAlign:'left', width:70, fontFamily:'JetBrains Mono,monospace' }}>
                  Time
                </th>
                {DAYS.map(d => (
                  <th key={d} style={{
                    padding:'12px 10px',
                    background: d===todayName ? 'var(--accent-subtle)' : 'var(--bg-inset)',
                    borderBottom: `2px solid ${d===todayName ? 'var(--accent)' : 'var(--border-medium)'}`,
                    fontSize:11.5, fontWeight:700,
                    color: d===todayName ? 'var(--accent-dark)' : 'var(--text-secondary)',
                    letterSpacing:'0.05em', textTransform:'uppercase', textAlign:'center',
                    borderLeft:'1px solid var(--border-subtle)',
                  }}>
                    {d.substring(0,3)}
                    {d===todayName && <span style={{ display:'block', fontSize:9, marginTop:2, fontWeight:500, letterSpacing:'0.1em', color:'var(--accent)' }}>TODAY</span>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {HOURS.map(hour => (
                <tr key={hour} style={{ borderBottom:'1px solid var(--border-subtle)' }}>
                  <td style={{ padding:'8px 16px', fontSize:11.5, fontWeight:600, color:'var(--text-tertiary)', fontFamily:'JetBrains Mono,monospace', whiteSpace:'nowrap' }}>{hour}</td>
                  {DAYS.map(day => {
                    const cellEntries = grid[day]?.[hour] || [];
                    return (
                      <td key={day} style={{ padding:'5px', verticalAlign:'top', borderLeft:'1px solid var(--border-subtle)', minWidth:100, background: day===todayName ? 'color-mix(in srgb,var(--accent-subtle) 40%,transparent)' : undefined }}>
                        {cellEntries.map(e => slotCard(e, canAttend))}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

      ) : (

        /* ── LIST VIEW ── */
        <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
          {DAYS.map(day => {
            const dayEntries = entries.filter(e => e?.dayOfWeek === day);
            if (!dayEntries.length) return null;
            const isToday = day === todayName;
            return (
              <div key={day} className="card" style={{ borderLeft: isToday ? '3px solid var(--accent)' : undefined }}>
                <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:12 }}>
                  <h3 style={{ fontWeight:700, fontSize:15, color: isToday ? 'var(--accent-dark)' : 'var(--text-primary)', margin:0 }}>{day}</h3>
                  {isToday && <span className="badge badge-primary" style={{ fontSize:9.5 }}>TODAY</span>}
                  <span className="badge badge-gray" style={{ fontSize:10 }}>{dayEntries.length} classes</span>
                </div>
                <div style={{ display:'flex', flexDirection:'column', gap:6 }}>
                  {dayEntries.sort((a,b) => (a.startTime||'').localeCompare(b.startTime||'')).map(e => {
                    const bg = slotColor(e.subjectName, colorMap);
                    const isCurrent = isCurrentSlot(e);
                    return (
                      <div key={e.id}
                        onClick={() => canAttend && handleSlotClick(e)}
                        style={{
                          display:'flex', alignItems:'center', gap:12, padding:'11px 14px',
                          background: isCurrent ? `${bg}20` : `${bg}0d`,
                          borderRadius:'var(--r-md)', border:`1px solid ${isCurrent?bg+'60':bg+'25'}`,
                          cursor: canAttend ? 'pointer' : 'default', transition:'all 0.15s',
                          boxShadow: isCurrent ? `0 0 0 2px ${bg}30` : undefined,
                        }}
                        onMouseEnter={el => { if (canAttend) el.currentTarget.style.background=`${bg}22`; }}
                        onMouseLeave={el => { if (canAttend) el.currentTarget.style.background=isCurrent?`${bg}20`:`${bg}0d`; }}
                      >
                        <div style={{ width:3, height:40, borderRadius:2, background:bg, flexShrink:0 }} />
                        <div style={{ flex:1, minWidth:0 }}>
                          <div style={{ fontWeight:700, fontSize:14, color:bg }}>{e.subjectName}</div>
                          <div style={{ fontSize:12, color:'var(--text-tertiary)', marginTop:2 }}>
                            {e.startTime} – {e.endTime}
                            {e.room && ` · 📍 ${e.room}`}
                            {e.facultyName && ` · ${e.facultyName}`}
                          </div>
                        </div>
                        <div style={{ display:'flex', gap:5, flexShrink:0, alignItems:'center' }}>
                          {isCurrent && <span style={{ width:8, height:8, borderRadius:'50%', background:bg, animation:'pulse 1.5s infinite', flexShrink:0 }} />}
                          {e.semester && <span className="badge badge-warning" style={{ fontSize:10 }}>Sem {e.semester}</span>}
                          {e.section  && <span className="badge badge-cyan"    style={{ fontSize:10 }}>Sec {e.section}</span>}
                          {canAttend  && <span style={{ fontSize:11, color:bg, fontWeight:600 }}>▶ Attend</span>}
                          {canEdit    && <button className="btn btn-ghost btn-sm" onClick={ev => handleDelete(e.id, ev)}>🗑</button>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <style>{`
        @keyframes pulse { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:.5;transform:scale(.9)} }
        @keyframes spin  { to{transform:rotate(360deg)} }
      `}</style>
    </div>
  );
}
