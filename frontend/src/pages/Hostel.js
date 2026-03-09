import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const TYPE_COLOR = { SINGLE:'#d1fae5', DOUBLE:'#dbeafe', TRIPLE:'#fef3c7' };
const STATUS_COLOR = { AVAILABLE:'var(--success)', FULL:'var(--danger)', MAINTENANCE:'var(--warning)' };

function RoomCard({ room, isManager, students, onAllocate, onVacate, onStatusChange }) {
  const [showOccupants, setShowOccupants] = useState(false);
  const pct = Math.round((room.occupied / room.capacity) * 100);

  return (
    <div className="card" style={{ padding:'16px', borderTop:`3px solid ${STATUS_COLOR[room.status]}` }}>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:10 }}>
        <div>
          <div style={{ fontWeight:800, fontSize:16, color:'var(--text-primary)', fontFamily:'JetBrains Mono,monospace' }}>{room.roomNumber}</div>
          <div style={{ fontSize:11.5, color:'var(--text-tertiary)', marginTop:2 }}>Block {room.block}{room.floor ? ` · Floor ${room.floor}` : ''}</div>
        </div>
        <div style={{ display:'flex', gap:6, flexDirection:'column', alignItems:'flex-end' }}>
          <span style={{ padding:'2px 9px', borderRadius:20, fontSize:11, fontWeight:700, background:`${STATUS_COLOR[room.status]}20`, color:STATUS_COLOR[room.status] }}>{room.status}</span>
          <span style={{ padding:'2px 9px', borderRadius:20, fontSize:11, fontWeight:600, background:TYPE_COLOR[room.type]||'#f3f4f6', color:'#374151' }}>{room.type}</span>
        </div>
      </div>

      {/* Occupancy bar */}
      <div style={{ marginBottom:10 }}>
        <div style={{ display:'flex', justifyContent:'space-between', fontSize:11.5, color:'var(--text-tertiary)', marginBottom:4 }}>
          <span>Occupancy</span><span style={{ fontWeight:700, color:'var(--text-primary)' }}>{room.occupied} / {room.capacity}</span>
        </div>
        <div style={{ height:6, background:'var(--bg-muted)', borderRadius:3, overflow:'hidden' }}>
          <div style={{ height:'100%', width:`${pct}%`, borderRadius:3, background:pct>=100?'var(--danger)':pct>60?'var(--warning)':'var(--success)', transition:'width .5s ease' }}/>
        </div>
      </div>

      {room.amenities && (
        <div style={{ display:'flex', gap:4, flexWrap:'wrap', marginBottom:10 }}>
          {room.amenities.split(',').map(a => (
            <span key={a} style={{ fontSize:10.5, padding:'1px 6px', borderRadius:4, background:'var(--bg-inset)', border:'1px solid var(--border-subtle)', color:'var(--text-tertiary)' }}>{a.trim()}</span>
          ))}
        </div>
      )}

      {room.monthlyFee && <div style={{ fontSize:12, color:'var(--accent)', fontWeight:700, marginBottom:10 }}>₹{room.monthlyFee.toLocaleString()} / month</div>}

      {isManager && (
        <div style={{ display:'flex', gap:6, flexWrap:'wrap' }}>
          {room.status !== 'MAINTENANCE' && room.occupied < room.capacity && (
            <button className="btn btn-primary btn-sm" onClick={() => onAllocate(room)}>+ Allocate</button>
          )}
          <button className="btn btn-ghost btn-sm" onClick={() => setShowOccupants(s => !s)}>👤 {room.occupied}</button>
          <select className="form-control" style={{ padding:'4px 8px', fontSize:12, height:'auto', width:'auto' }}
            value={room.status} onChange={e => onStatusChange(room.id, e.target.value)}>
            {['AVAILABLE','FULL','MAINTENANCE'].map(s => <option key={s}>{s}</option>)}
          </select>
        </div>
      )}

      {showOccupants && room.occupied > 0 && (
        <OccupantList roomId={room.id} onVacate={onVacate} isManager={isManager} />
      )}
    </div>
  );
}

function OccupantList({ roomId, onVacate, isManager }) {
  const [occupants, setOccupants] = useState([]);
  useEffect(() => {
    api.get(`/hostel/rooms/${roomId}/occupants`).then(r => setOccupants(r.data.data || []));
  }, [roomId]);

  return (
    <div style={{ marginTop:10, borderTop:'1px solid var(--border-subtle)', paddingTop:10 }}>
      {occupants.map(o => (
        <div key={o.id} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'6px 0', borderBottom:'1px solid var(--border-subtle)', fontSize:12.5 }}>
          <div>
            <div style={{ fontWeight:600, color:'var(--text-primary)' }}>{o.student?.name}</div>
            <div style={{ fontSize:11, color:'var(--text-tertiary)' }}>Since {o.allocatedFrom}</div>
          </div>
          {isManager && <button className="btn btn-ghost btn-sm" style={{ color:'var(--danger)', fontSize:11 }} onClick={() => onVacate(o.id)}>Vacate</button>}
        </div>
      ))}
    </div>
  );
}

function AllocateModal({ room, onClose, onDone }) {
  const [students, setStudents] = useState([]);
  const [studentId, setStudentId] = useState('');
  const [allocatedTo, setAllocatedTo] = useState('');
  const [remarks, setRemarks] = useState('');
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');

  useEffect(() => {
    (user?.role === 'ADMIN' ? api.get('/admin/users/STUDENT') : api.get('/hod/users/STUDENT')).then(r => setStudents(r.data.data || []));
  }, []);

  const filtered = students.filter(s => s.name?.toLowerCase().includes(search.toLowerCase()) || s.email?.toLowerCase().includes(search.toLowerCase()));

  const handleSave = async () => {
    if (!studentId) return;
    setSaving(true);
    try {
      await api.post('/hostel/allocate', { studentId: Number(studentId), roomId: room.id, allocatedTo: allocatedTo || null, remarks });
      onDone();
    } catch(e) { alert(e.response?.data?.message || 'Allocation failed'); }
    finally { setSaving(false); }
  };

  return (
    <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,.55)', zIndex:1000, display:'flex', alignItems:'center', justifyContent:'center', padding:16 }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{ background:'var(--bg-card)', borderRadius:'var(--r-xl)', width:'100%', maxWidth:440, boxShadow:'var(--shadow-xl)', border:'1px solid var(--border-medium)', padding:'22px 24px' }}>
        <div style={{ fontWeight:800, fontSize:16, marginBottom:4 }}>Allocate Room {room.roomNumber}</div>
        <div style={{ fontSize:12, color:'var(--text-tertiary)', marginBottom:16 }}>Block {room.block} · {room.type} · {room.available} bed(s) remaining</div>
        <div className="form-group">
          <label className="form-label">Search Student</label>
          <input className="form-control" placeholder="Name or email…" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div className="form-group">
          <label className="form-label">Select Student *</label>
          <select className="form-control" value={studentId} onChange={e => setStudentId(e.target.value)}>
            <option value="">— Select —</option>
            {filtered.slice(0, 50).map(s => <option key={s.id} value={s.id}>{s.name} ({s.email})</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Valid Until (optional)</label>
          <input type="date" className="form-control" value={allocatedTo} onChange={e => setAllocatedTo(e.target.value)} />
        </div>
        <div className="form-group">
          <label className="form-label">Remarks</label>
          <input className="form-control" placeholder="Optional note…" value={remarks} onChange={e => setRemarks(e.target.value)} />
        </div>
        <div style={{ display:'flex', gap:8, marginTop:4 }}>
          <button className="btn btn-primary" onClick={handleSave} disabled={!studentId || saving}>{saving ? 'Saving…' : 'Allocate'}</button>
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
        </div>
      </div>
    </div>
  );
}

export default function Hostel() {
  const { user } = useAuth();
  const isManager = ['ADMIN', 'HOD'].includes(user?.role);
  const isStudent = user?.role === 'STUDENT';

  const [rooms,      setRooms]      = useState([]);
  const [myAlloc,    setMyAlloc]    = useState(null);
  const [loading,    setLoading]    = useState(true);
  const [filterBlock,setFilterBlock]= useState('ALL');
  const [filterType, setFilterType] = useState('ALL');
  const [allocTarget,setAllocTarget]= useState(null);
  const [showAddRoom,setShowAddRoom]= useState(false);
  const [msg,        setMsg]        = useState({ type:'', text:'' });
  const [newRoom,    setNewRoom]    = useState({ roomNumber:'', block:'A', type:'DOUBLE', capacity:2, floor:'', amenities:'', monthlyFee:'' });
  const nr = (k, v) => setNewRoom(p => ({ ...p, [k]: v }));

  const load = () => {
    const reqs = [api.get('/hostel/rooms')];
    if (isStudent) reqs.push(api.get('/hostel/my'));
    Promise.allSettled(reqs).then(([rR, mR]) => {
      setRooms(rR.status === 'fulfilled' ? rR.value.data.data || [] : []);
      if (mR) setMyAlloc(mR.status === 'fulfilled' ? mR.value.data.data : null);
    }).finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  const handleVacate = async (id) => {
    if (!window.confirm('Vacate this allocation?')) return;
    await api.post(`/hostel/allocations/${id}/vacate`); load();
  };

  const handleStatusChange = async (id, status) => {
    await api.put(`/hostel/rooms/${id}/status?status=${status}`); load();
  };

  const handleAddRoom = async () => {
    try { await api.post('/hostel/rooms', { ...newRoom, capacity: Number(newRoom.capacity), monthlyFee: newRoom.monthlyFee || null }); setShowAddRoom(false); load(); setMsg({ type:'success', text:'Room added.' }); }
    catch (e) { setMsg({ type:'error', text: e.response?.data?.message || 'Failed.' }); }
  };

  const blocks = ['ALL', ...new Set(rooms.map(r => r.block))].sort();
  const types  = ['ALL', ...new Set(rooms.map(r => r.type))];
  const filtered = rooms.filter(r =>
    (filterBlock === 'ALL' || r.block === filterBlock) &&
    (filterType  === 'ALL' || r.type  === filterType)
  );

  const totalBeds      = rooms.reduce((s, r) => s + r.capacity, 0);
  const occupiedBeds   = rooms.reduce((s, r) => s + r.occupied, 0);
  const availableBeds  = totalBeds - occupiedBeds;
  const maintenanceRms = rooms.filter(r => r.status === 'MAINTENANCE').length;

  if (loading) return <div className="card" style={{ textAlign:'center', padding:60 }}><div className="spinner" style={{ margin:'0 auto 14px' }}/><div style={{ color:'var(--text-tertiary)' }}>Loading hostel data…</div></div>;

  return (
    <div className="animate-fade-up">
      <div className="page-header">
        <div className="page-title-group">
          <h1 className="page-title">Hostel Management</h1>
          <p className="page-subtitle">{isManager ? 'Manage rooms and student allocations' : 'Your hostel room details'}</p>
        </div>
        {isManager && (
          <button className="btn btn-primary" onClick={() => setShowAddRoom(s => !s)}>{showAddRoom ? '✕ Cancel' : '+ Add Room'}</button>
        )}
      </div>

      {msg.text && <div className={`alert ${msg.type === 'success' ? 'alert-success' : 'alert-error'}`} style={{ marginBottom:16 }}>{msg.text}<button onClick={() => setMsg({ type:'', text:'' })} style={{ float:'right', background:'none', border:'none', cursor:'pointer' }}>✕</button></div>}

      {/* Student: my room card */}
      {isStudent && (
        <div className="card" style={{ marginBottom:20, borderLeft:'4px solid var(--accent)', padding:'18px 22px' }}>
          <div style={{ fontWeight:700, fontSize:14, color:'var(--text-tertiary)', textTransform:'uppercase', letterSpacing:'.06em', marginBottom:10 }}>My Room</div>
          {myAlloc ? (
            <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(160px,1fr))', gap:14 }}>
              {[
                ['Room', myAlloc.room?.roomNumber],
                ['Block', `Block ${myAlloc.room?.block}`],
                ['Type', myAlloc.room?.type],
                ['Floor', myAlloc.room?.floor || '—'],
                ['Allocated From', myAlloc.allocatedFrom],
                ['Valid Until', myAlloc.allocatedTo || 'Open-ended'],
              ].map(([l, v]) => (
                <div key={l}>
                  <div style={{ fontSize:10.5, fontWeight:700, color:'var(--text-tertiary)', textTransform:'uppercase', letterSpacing:'.05em', marginBottom:3 }}>{l}</div>
                  <div style={{ fontSize:14, fontWeight:700, color:'var(--text-primary)', fontFamily:l==='Room'?'JetBrains Mono,monospace':'inherit' }}>{v}</div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ color:'var(--text-tertiary)', fontSize:13 }}>No hostel room allocated. Contact the administration office.</div>
          )}
        </div>
      )}

      {/* Add room form */}
      {showAddRoom && isManager && (
        <div className="card animate-fade-up" style={{ marginBottom:20, borderLeft:'3px solid var(--accent)' }}>
          <div style={{ fontWeight:700, fontSize:15, marginBottom:14 }}>🏠 Add New Room</div>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(180px,1fr))', gap:12 }}>
            {[['roomNumber','Room Number','A-101'],['block','Block','A'],['floor','Floor','Ground']].map(([k,l,p]) => (
              <div key={k} className="form-group" style={{ marginBottom:0 }}>
                <label className="form-label">{l}</label>
                <input className="form-control" placeholder={p} value={newRoom[k]} onChange={e => nr(k, e.target.value)} />
              </div>
            ))}
            <div className="form-group" style={{ marginBottom:0 }}>
              <label className="form-label">Type</label>
              <select className="form-control" value={newRoom.type} onChange={e => nr('type', e.target.value)}>
                {['SINGLE','DOUBLE','TRIPLE'].map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div className="form-group" style={{ marginBottom:0 }}>
              <label className="form-label">Capacity</label>
              <input type="number" className="form-control" value={newRoom.capacity} onChange={e => nr('capacity', e.target.value)} min={1} max={4} />
            </div>
            <div className="form-group" style={{ marginBottom:0 }}>
              <label className="form-label">Monthly Fee (₹)</label>
              <input type="number" className="form-control" placeholder="e.g. 5000" value={newRoom.monthlyFee} onChange={e => nr('monthlyFee', e.target.value)} />
            </div>
            <div className="form-group" style={{ marginBottom:0, gridColumn:'1/-1' }}>
              <label className="form-label">Amenities (comma-separated)</label>
              <input className="form-control" placeholder="AC, WiFi, Attached Bath, Hot Water" value={newRoom.amenities} onChange={e => nr('amenities', e.target.value)} />
            </div>
          </div>
          <div style={{ display:'flex', gap:8, marginTop:14 }}>
            <button className="btn btn-primary" onClick={handleAddRoom} disabled={!newRoom.roomNumber || !newRoom.block}>💾 Save Room</button>
            <button className="btn btn-ghost" onClick={() => setShowAddRoom(false)}>Cancel</button>
          </div>
        </div>
      )}

      {/* Stats */}
      {isManager && (
        <div className="stat-grid" style={{ marginBottom:20 }}>
          {[
            { icon:'🏠', label:'Total Beds',      value:totalBeds,       color:'var(--accent)' },
            { icon:'👤', label:'Occupied',         value:occupiedBeds,    color:'var(--danger)' },
            { icon:'✅', label:'Available',         value:availableBeds,   color:'var(--success)' },
            { icon:'🔧', label:'Maintenance',       value:maintenanceRms,  color:'var(--warning)' },
          ].map(s => (
            <div key={s.label} className="stat-card" style={{ borderTop:`2px solid ${s.color}30`, textAlign:'center' }}>
              <div style={{ fontSize:22, marginBottom:8 }}>{s.icon}</div>
              <div style={{ fontSize:28, fontWeight:900, color:s.color, fontFamily:'JetBrains Mono,monospace' }}>{s.value}</div>
              <div style={{ fontSize:11, color:'var(--text-tertiary)', marginTop:4, fontWeight:600, textTransform:'uppercase', letterSpacing:'.04em' }}>{s.label}</div>
            </div>
          ))}
        </div>
      )}

      {/* Filters */}
      {rooms.length > 0 && (
        <div style={{ display:'flex', gap:8, marginBottom:16, flexWrap:'wrap', alignItems:'center' }}>
          <div style={{ display:'flex', gap:4 }}>
            {blocks.map(b => (
              <button key={b} onClick={() => setFilterBlock(b)} style={{
                padding:'5px 12px', borderRadius:20, border:'1.5px solid', fontSize:12, fontWeight:600, cursor:'pointer', fontFamily:'inherit', transition:'all .15s',
                background:filterBlock===b?'var(--accent)':'transparent', color:filterBlock===b?'#fff':'var(--text-secondary)',
                borderColor:filterBlock===b?'var(--accent)':'var(--border-medium)',
              }}>{b === 'ALL' ? 'All Blocks' : `Block ${b}`}</button>
            ))}
          </div>
          <div style={{ width:1, height:20, background:'var(--border-medium)', margin:'0 4px' }}/>
          <div style={{ display:'flex', gap:4 }}>
            {types.map(t => (
              <button key={t} onClick={() => setFilterType(t)} style={{
                padding:'5px 12px', borderRadius:20, border:'1.5px solid', fontSize:12, fontWeight:600, cursor:'pointer', fontFamily:'inherit', transition:'all .15s',
                background:filterType===t?'var(--bg-inset)':'transparent', color:filterType===t?'var(--text-primary)':'var(--text-secondary)',
                borderColor:filterType===t?'var(--border-medium)':'var(--border-subtle)',
              }}>{t === 'ALL' ? 'All Types' : t}</button>
            ))}
          </div>
        </div>
      )}

      {/* Room grid */}
      {filtered.length === 0 ? (
        <div className="card"><div className="empty-state"><div className="es-icon">🏠</div><h3>No rooms found</h3><p>{isManager ? 'Add rooms using the button above.' : 'Hostel room data will appear here.'}</p></div></div>
      ) : (
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(280px,1fr))', gap:14 }}>
          {filtered.map(room => (
            <RoomCard key={room.id} room={room} isManager={isManager}
              onAllocate={setAllocTarget}
              onVacate={handleVacate}
              onStatusChange={handleStatusChange} />
          ))}
        </div>
      )}

      {allocTarget && (
        <AllocateModal room={allocTarget} onClose={() => setAllocTarget(null)} onDone={() => { setAllocTarget(null); load(); setMsg({ type:'success', text:'Room allocated successfully.' }); }} />
      )}
    </div>
  );
}
