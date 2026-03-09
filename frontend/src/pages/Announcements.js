import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { commonService } from '../services/commonService';
import api from '../services/api';
import { PageLoader, EmptyState, Alert, Modal } from '../components/UI';

const TYPE_OPTIONS = ['GENERAL','ACADEMIC','URGENT','EVENT'];
const TYPE_COLORS  = { GENERAL:'badge-gray', ACADEMIC:'badge-info', URGENT:'badge-danger', EVENT:'badge-success' };

export default function Announcements() {
  const { user } = useAuth();
  const [list, setList]         = useState([]);
  const [depts, setDepts]       = useState([]);
  const [loading, setLoading]   = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [msg, setMsg]           = useState({ type:'', text:'' });
  const [search, setSearch]     = useState('');
  const [filterType, setFilterType] = useState('');
  const [form, setForm]         = useState({ title:'', content:'', type:'GENERAL', global:true, departmentId:'' });
  const [submitting, setSubmitting] = useState(false);

  const canPost   = ['ADMIN','HOD','FACULTY'].includes(user?.role);
  const canDelete = ['ADMIN','HOD'].includes(user?.role);

  // Role-aware department endpoint
  const getDeptEndpoint = () => {
    if (user?.role === 'ADMIN') return '/admin/departments';
    if (user?.role === 'HOD')   return '/hod/departments';
    return null;
  };

  const load = () => {
    const deptEp = getDeptEndpoint();
    Promise.allSettled([
      api.get('/announcements'),
      deptEp ? api.get(deptEp) : Promise.resolve({ data:{ data:[] } }),
    ]).then(([aRes, dRes]) => {
      setList(aRes.status==='fulfilled' ? (aRes.value.data.data || []) : []);
      setDepts(dRes.status==='fulfilled' ? (dRes.value.data.data || []) : []);
    }).finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []); // eslint-disable-line

  const handleSubmit = async () => {
    if (!form.title.trim() || !form.content.trim()) return;
    setSubmitting(true);
    try {
      const payload = {
        title:        form.title.trim(),
        content:      form.content.trim(),
        type:         form.type,
        global:       form.global,
        departmentId: form.global ? null : (form.departmentId ? Number(form.departmentId) : null),
      };
      await api.post('/announcements', payload);
      setMsg({ type:'success', text:'Announcement posted successfully.' });
      setShowForm(false);
      setForm({ title:'', content:'', type:'GENERAL', global:true, departmentId:'' });
      load();
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data?.error || 'Failed to post announcement.';
      setMsg({ type:'error', text: msg });
    } finally { setSubmitting(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this announcement?')) return;
    try {
      await api.delete(`/announcements/${id}`);
      setList(prev => prev.filter(a => a.id !== id));
      setMsg({ type:'success', text:'Announcement deleted.' });
    } catch {
      setMsg({ type:'error', text:'Failed to delete.' });
    }
  };

  if (loading) return <PageLoader text="Loading announcements…" />;

  const filtered = list.filter(a => {
    const matchSearch = !search
      || a.title?.toLowerCase().includes(search.toLowerCase())
      || a.content?.toLowerCase().includes(search.toLowerCase());
    const matchType = !filterType || a.type === filterType;
    return matchSearch && matchType;
  });

  return (
    <div className="animate-fade-up">
      <div className="page-header">
        <div className="page-title-group">
          <h1 className="page-title">Announcements</h1>
          <p className="page-subtitle">
            {list.length} announcement{list.length !== 1 ? 's' : ''} · Latest updates and notices
          </p>
        </div>
        {canPost && (
          <div className="page-actions">
            <button className="btn btn-primary" onClick={() => setShowForm(true)}>📢 Post Announcement</button>
          </div>
        )}
      </div>

      {msg.text && (
        <Alert type={msg.type} onClose={() => setMsg({ type:'', text:'' })}>{msg.text}</Alert>
      )}

      {/* Filters */}
      <div style={{ display:'flex', gap:12, marginBottom:20, flexWrap:'wrap' }}>
        <div className="search-bar" style={{ flex:1, minWidth:200 }}>
          <span className="search-icon">🔍</span>
          <input
            placeholder="Search announcements…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <select
          className="form-control"
          style={{ width:'auto', minWidth:160 }}
          value={filterType}
          onChange={e => setFilterType(e.target.value)}
        >
          <option value="">All Types</option>
          {TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="card">
          <EmptyState icon="📢" title="No announcements found" desc="Try adjusting your search or filters." />
        </div>
      ) : (
        <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
          {filtered.map((a, i) => (
            <div
              key={a.id}
              className="card animate-fade-up"
              style={{
                animationDelay: `${i * 0.03}s`,
                borderLeft: a.type === 'URGENT'
                  ? '4px solid var(--brand-danger)'
                  : a.type === 'ACADEMIC'
                  ? '4px solid var(--brand-info)'
                  : '4px solid var(--border-light)',
              }}
            >
              <div style={{ display:'flex', alignItems:'flex-start', gap:16 }}>
                <div style={{ fontSize:28, flexShrink:0, lineHeight:1, marginTop:2 }}>
                  {a.type==='URGENT' ? '🚨' : a.type==='ACADEMIC' ? '📚' : a.type==='EVENT' ? '🎉' : '📢'}
                </div>
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ display:'flex', alignItems:'center', gap:10, flexWrap:'wrap', marginBottom:6 }}>
                    <h3 style={{ fontSize:15, fontWeight:700, color:'var(--text-primary)' }}>{a.title}</h3>
                    <span className={`badge ${TYPE_COLORS[a.type] || 'badge-gray'}`}>{a.type}</span>
                    {(a.global || a.isGlobal) && <span className="badge badge-cyan">Global</span>}
                    {!(a.global || a.isGlobal) && a.department?.name && (
                      <span className="badge badge-purple">{a.department.name}</span>
                    )}
                  </div>
                  <p style={{ fontSize:13, color:'var(--text-secondary)', lineHeight:1.6, marginBottom:10 }}>
                    {a.content}
                  </p>
                  <div style={{ display:'flex', alignItems:'center', gap:12, fontSize:12, color:'var(--text-tertiary)' }}>
                    <span>👤 {a.postedBy?.name || a.authorName || 'System'}</span>
                    <span>·</span>
                    <span>
                      📅 {a.createdAt
                        ? new Date(a.createdAt).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' })
                        : ''}
                    </span>
                  </div>
                </div>
                {canDelete && (
                  <button
                    className="btn btn-ghost btn-icon"
                    onClick={() => handleDelete(a.id)}
                    title="Delete"
                  >🗑️</button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Post Modal */}
      {showForm && (
        <div className="modal-backdrop" onClick={e => e.target === e.currentTarget && setShowForm(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">📢 New Announcement</h3>
              <button className="modal-close" onClick={() => setShowForm(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title <span style={{ color:'var(--brand-danger)' }}>*</span></label>
                <input
                  className="form-control"
                  placeholder="Announcement title"
                  value={form.title}
                  onChange={e => setForm({...form, title:e.target.value})}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Type</label>
                <select
                  className="form-control"
                  value={form.type}
                  onChange={e => setForm({...form, type:e.target.value})}
                >
                  {TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Content <span style={{ color:'var(--brand-danger)' }}>*</span></label>
                <textarea
                  className="form-control"
                  placeholder="Announcement content…"
                  rows={5}
                  value={form.content}
                  onChange={e => setForm({...form, content:e.target.value})}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Audience</label>
                <div style={{ display:'flex', gap:8 }}>
                  <button
                    type="button"
                    className={`btn ${form.global ? 'btn-primary' : 'btn-ghost'}`}
                    onClick={() => setForm({...form, global:true, departmentId:''})}
                  >🌍 All Users</button>
                  <button
                    type="button"
                    className={`btn ${!form.global ? 'btn-primary' : 'btn-ghost'}`}
                    onClick={() => setForm({...form, global:false})}
                  >🏛️ Department</button>
                </div>
              </div>
              {!form.global && (
                <div className="form-group">
                  <label className="form-label">Select Department</label>
                  <select
                    className="form-control"
                    value={form.departmentId}
                    onChange={e => setForm({...form, departmentId:e.target.value})}
                  >
                    <option value="">— All Departments —</option>
                    {depts.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
              <button
                className="btn btn-primary"
                onClick={handleSubmit}
                disabled={submitting || !form.title.trim() || !form.content.trim()}
              >
                {submitting ? '⏳ Posting…' : '📢 Post Announcement'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
