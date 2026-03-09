import React, { useEffect, useState } from 'react';
import { commonService } from '../services/commonService';
import { useAuth } from '../context/AuthContext';

export default function ProfileRequests() {
  const { user } = useAuth();
  const [requests, setRequests] = useState([]);
  const [pictures, setPictures] = useState([]);
  const [tab, setTab] = useState('profile');
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const [rRes, pRes] = await Promise.allSettled([
        commonService.getPendingRequests(),
        commonService.getPendingPictures(),
      ]);
      setRequests(rRes.status === 'fulfilled' ? (rRes.value?.data?.data || []) : []);
      setPictures(pRes.status === 'fulfilled' ? (pRes.value?.data?.data || []) : []);
    } catch(e) { setRequests([]); setPictures([]); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const handleRequest = async (id, action) => {
    setMsg('');
    try {
      if (action === 'approve') await commonService.approveRequest(id);
      else await commonService.rejectRequest(id);
      setMsg(`✅ Request ${action}d!`);
      load();
    } catch(e) { setMsg('❌ ' + (e.response?.data?.message || 'Failed')); }
  };

  const handlePicture = async (userId, action) => {
    setMsg('');
    try {
      if (action === 'approve') await commonService.approvePicture(userId);
      else await commonService.rejectPicture(userId);
      setMsg(`✅ Picture ${action}d!`);
      load();
    } catch(e) { setMsg('❌ ' + (e.response?.data?.message || 'Failed')); }
  };

  return (
    <div style={{ animation:'fadeUp 0.4s ease' }}>
      <style>{`@keyframes fadeUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}`}</style>
      <div className="page-header">
        <h1>📋 Profile Requests</h1>
        <p>Review and approve profile update requests</p>
      </div>

      {msg && <div className={`alert ${msg.startsWith('✅') ? 'alert-success' : 'alert-error'}`} style={{ marginBottom:16, display:'flex', justifyContent:'space-between', alignItems:'center' }}>
        <span>{msg}</span><button onClick={() => setMsg('')} style={{ background:'none', border:'none', cursor:'pointer', color:'inherit', fontSize:16 }}>×</button>
      </div>}

      <div className="tabs" style={{ marginBottom:20 }}>
        <button className={`tab-btn${tab==='profile'?' active':''}`} onClick={() => setTab('profile')}>📝 Info Updates ({requests.length})</button>
        <button className={`tab-btn${tab==='picture'?' active':''}`} onClick={() => setTab('picture')}>🖼️ Photo Requests ({pictures.length})</button>
      </div>

      {loading ? (
        <div className="card"><div className="empty-state"><div className="es-icon">⏳</div><h3>Loading...</h3></div></div>
      ) : tab === 'profile' ? (
        requests.length === 0 ? (
          <div className="card"><div className="empty-state"><div className="es-icon">✅</div><h3>No pending profile requests</h3></div></div>
        ) : (
          <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
            {requests.map(req => (
              <div key={req?.id} className="card">
                <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', gap:16, flexWrap:'wrap' }}>
                  <div style={{ flex:1 }}>
                    <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:8 }}>
                      <div style={{ width:36, height:36, borderRadius:'50%', background:'linear-gradient(135deg,var(--role-admin),var(--brand-primary))', display:'flex', alignItems:'center', justifyContent:'center', fontWeight:800, fontSize:14, color:'#fff', flexShrink:0 }}>
                        {req?.user?.name?.charAt(0) || '?'}
                      </div>
                      <div>
                        <div style={{ fontWeight:700, fontSize:14 }}>{req?.user?.name || '—'}</div>
                        <div style={{ fontSize:11, color:'rgba(255,255,255,0.4)' }}>{req?.user?.email}</div>
                      </div>
                    </div>
                    <div style={{ display:'flex', gap:10, alignItems:'center', flexWrap:'wrap' }}>
                      <span className="chip chip-amber" style={{ fontSize:11 }}>Field: {req?.fieldName}</span>
                      <span style={{ fontSize:13, color:'rgba(255,255,255,0.55)' }}>→ <strong style={{ color:'#f0f4ff' }}>{req?.newValue}</strong></span>
                    </div>
                    {req?.createdAt && <div style={{ fontSize:11, color:'rgba(255,255,255,0.3)', marginTop:6 }}>Requested: {new Date(req.createdAt).toLocaleString('en-IN')}</div>}
                  </div>
                  <div style={{ display:'flex', gap:8 }}>
                    <button className="btn btn-success btn-sm" onClick={() => handleRequest(req?.id, 'approve')}>✅ Approve</button>
                    <button className="btn btn-danger btn-sm" onClick={() => handleRequest(req?.id, 'reject')}>❌ Reject</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        pictures.length === 0 ? (
          <div className="card"><div className="empty-state"><div className="es-icon">🖼️</div><h3>No pending photo requests</h3></div></div>
        ) : (
          <div className="grid-auto">
            {pictures.map(pic => (
              <div key={pic?.userId || pic?.id} className="card" style={{ textAlign:'center' }}>
                <div style={{ width:80, height:80, borderRadius:'50%', overflow:'hidden', margin:'0 auto 12px', border:'2px solid rgba(255,255,255,0.15)' }}>
                  {pic?.profilePicturePending
                    ? <img src={pic.profilePicturePending} alt="pending" style={{ width:'100%', height:'100%', objectFit:'cover' }}/>
                    : <div style={{ width:'100%', height:'100%', background:'rgba(124,58,237,0.2)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:28 }}>👤</div>
                  }
                </div>
                <div style={{ fontWeight:700, fontSize:14, marginBottom:2 }}>{pic?.name || '—'}</div>
                <div style={{ fontSize:12, color:'rgba(255,255,255,0.4)', marginBottom:12 }}>{pic?.email}</div>
                <div style={{ display:'flex', gap:8 }}>
                  <button className="btn btn-success btn-sm" onClick={() => handlePicture(pic?.userId || pic?.id, 'approve')} style={{ flex:1 }}>✅ Approve</button>
                  <button className="btn btn-danger btn-sm" onClick={() => handlePicture(pic?.userId || pic?.id, 'reject')} style={{ flex:1 }}>❌ Reject</button>
                </div>
              </div>
            ))}
          </div>
        )
      )}
    </div>
  );
}
