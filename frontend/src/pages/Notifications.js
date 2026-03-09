import React, { useEffect, useState } from 'react';
import { commonService } from '../services/commonService';
import { PageLoader, EmptyState } from '../components/UI';

export default function Notifications() {
  const [notifs, setNotifs]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter]   = useState('all');

  const load = () => {
    commonService.getNotifications()
      .then(r => setNotifs(r.data.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const markAllRead = async () => {
    try { await commonService.markAllRead(); load(); } catch {}
  };

  if (loading) return <PageLoader text="Loading notifications…" />;

  const unread = notifs.filter(n => !n.read);
  const displayed = filter === 'unread' ? unread : notifs;

  const typeIcon = (type) => {
    const map = { ATTENDANCE:'✅', MARKS:'📝', LEAVE:'🏖️', FEE:'💰', LIBRARY:'📖', ANNOUNCEMENT:'📢', PROFILE:'👤', ASSIGNMENT:'📌' };
    return map[type] || '🔔';
  };

  const typeColor = (type) => {
    const map = { ATTENDANCE:'var(--role-faculty)', MARKS:'var(--role-admin)', LEAVE:'var(--role-hod)', FEE:'#ef4444', LIBRARY:'#0891b2', ANNOUNCEMENT:'var(--role-student)', PROFILE:'#ec4899', ASSIGNMENT:'var(--brand-primary)' };
    return map[type] || 'var(--brand-primary)';
  };

  return (
    <div className="animate-fade-up">
      <div className="page-header">
        <div className="page-title-group">
          <h1 className="page-title">Notifications</h1>
          <p className="page-subtitle">{unread.length} unread notification{unread.length !== 1 ? 's' : ''}</p>
        </div>
        {unread.length > 0 && (
          <div className="page-actions">
            <button className="btn btn-secondary" onClick={markAllRead}>✓ Mark All Read</button>
          </div>
        )}
      </div>

      {/* Filter tabs */}
      <div className="tabs-pill">
        <button className={`tab-pill ${filter==='all'?'active':''}`} onClick={() => setFilter('all')}>
          All ({notifs.length})
        </button>
        <button className={`tab-pill ${filter==='unread'?'active':''}`} onClick={() => setFilter('unread')}>
          Unread ({unread.length})
        </button>
      </div>

      <div className="card p-0">
        {displayed.length === 0 ? (
          <EmptyState icon="🔔" title="No notifications" desc={filter === 'unread' ? "You're all caught up!" : "No notifications yet."} />
        ) : (
          <div style={{ display:'flex', flexDirection:'column' }}>
            {displayed.map((n, i) => (
              <div
                key={n.id}
                className={`notif-item ${!n.read ? 'unread' : ''}`}
                style={{ borderBottom: i < displayed.length - 1 ? '1px solid var(--border-light)' : 'none', borderRadius: 0 }}
              >
                <div style={{ width:40, height:40, borderRadius:'var(--r-md)', background: typeColor(n.type) + '18', display:'flex', alignItems:'center', justifyContent:'center', fontSize:18, flexShrink:0 }}>
                  {typeIcon(n.type)}
                </div>
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', gap:8 }}>
                    <div style={{ fontWeight: n.read ? 500 : 700, fontSize:14, color:'var(--text-primary)', flex:1 }}>{n.title || n.message}</div>
                    <div style={{ display:'flex', alignItems:'center', gap:8, flexShrink:0 }}>
                      {!n.read && <div className="notif-dot" />}
                      <span style={{ fontSize:11, color:'var(--text-tertiary)', whiteSpace:'nowrap' }}>
                        {n.createdAt ? new Date(n.createdAt).toLocaleDateString('en-IN', { day:'numeric', month:'short', hour:'2-digit', minute:'2-digit' }) : ''}
                      </span>
                    </div>
                  </div>
                  {n.message && n.title && (
                    <div style={{ fontSize:12, color:'var(--text-secondary)', marginTop:3, lineHeight:1.5 }}>{n.message}</div>
                  )}
                  {n.type && (
                    <span className="badge badge-gray" style={{ marginTop:6, fontSize:10 }}>{n.type}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
