import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { commonService } from '../services/commonService';
import { PageLoader, Alert, Modal, StatusBadge } from '../components/UI';

const ROLE_COLORS = { ADMIN:'var(--role-admin)', HOD:'var(--role-hod)', FACULTY:'var(--role-faculty)', STUDENT:'var(--role-student)' };
const ROLE_NAMES  = { ADMIN:'Administrator', HOD:'Head of Department', FACULTY:'Faculty Member', STUDENT:'Student' };

export default function Profile() {
  const { user } = useAuth();
  const [profile, setProfile]   = useState(null);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [tab, setTab]           = useState('info');
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [updating, setUpdating] = useState(false);
  const [msg, setMsg]           = useState({ type:'', text:'' });
  const [editModal, setEditModal] = useState(false);
  const [editForm, setEditForm] = useState({});

  const rc = ROLE_COLORS[user?.role] || 'var(--brand-primary)';

  const load = () => {
    Promise.allSettled([
      commonService.getProfile(),
      commonService.getUpdateRequests(),
    ]).then(([pRes, rRes]) => {
      if (pRes.status === 'fulfilled') setProfile(pRes.value.data.data);
      if (rRes.status === 'fulfilled') setRequests(rRes.value.data.data || []);
    }).finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoFile(file);
    const reader = new FileReader();
    reader.onload = ev => setPhotoPreview(ev.target?.result);
    reader.readAsDataURL(file);
  };

  const handlePhotoUpload = async () => {
    if (!photoFile) return;
    setUpdating(true);
    try {
      // Backend expects JSON { image: base64string }
      const reader = new FileReader();
      reader.onload = async (ev) => {
        try {
          const base64 = ev.target?.result; // data:image/...;base64,...
          await commonService.uploadPicture({ image: base64 });
          setMsg({ type:'success', text:'Photo update submitted for approval.' });
          setPhotoFile(null); setPhotoPreview(null);
          load();
        } catch {
          setMsg({ type:'error', text:'Failed to submit photo update.' });
        } finally { setUpdating(false); }
      };
      reader.onerror = () => {
        setMsg({ type:'error', text:'Failed to read image file.' });
        setUpdating(false);
      };
      reader.readAsDataURL(photoFile);
    } catch {
      setMsg({ type:'error', text:'Failed to submit photo update.' });
      setUpdating(false);
    }
  };

  const handleUpdateRequest = async () => {
    const filtered = Object.entries(editForm).filter(([, v]) => v?.trim?.());
    if (filtered.length === 0) return;
    setUpdating(true);
    try {
      // Send one request per changed field: { fieldName, newValue }
      await Promise.all(
        filtered.map(([fieldName, newValue]) =>
          commonService.requestProfileUpdate({ fieldName, newValue: newValue.trim() })
        )
      );
      setMsg({ type:'success', text:'Profile update request submitted for approval.' });
      setEditModal(false);
      load();
    } catch {
      setMsg({ type:'error', text:'Failed to submit update request.' });
    } finally { setUpdating(false); }
  };

  if (loading) return <PageLoader text="Loading profile…" />;

  const initials = (profile?.name || user?.name || '?').charAt(0).toUpperCase();
  const displayPic = photoPreview || profile?.profilePicture;

  const infoFields = [
    { label:'Full Name',    value: profile?.name || user?.name },
    { label:'Email',        value: profile?.email || user?.email },
    { label:'Role',         value: ROLE_NAMES[user?.role] },
    { label:'ID',           value: profile?.generatedId },
    { label:'Phone',        value: profile?.phone },
    { label:'Address',      value: profile?.address },
    { label:'Department',   value: profile?.department?.name || profile?.departmentName },
    ...(user?.role === 'FACULTY' || user?.role === 'HOD' ? [
      { label:'Designation',   value: profile?.designation },
      { label:'Qualification', value: profile?.qualification },
    ] : []),
    ...(user?.role === 'STUDENT' ? [
      { label:'Section',    value: profile?.section },
      { label:'Semester',   value: profile?.semester ? `Semester ${profile?.semester}` : undefined },
    ] : []),
  ].filter(f => f.value);

  return (
    <div className="animate-fade-up">
      <div className="page-header">
        <div className="page-title-group">
          <h1 className="page-title">My Profile</h1>
          <p className="page-subtitle">Manage your personal information and settings</p>
        </div>
      </div>

      {msg.text && (
        <Alert type={msg.type} onClose={() => setMsg({ type:'', text:'' })}>
          {msg.text}
        </Alert>
      )}

      {/* Profile card */}
      <div className="card card-lg animate-fade-up stagger-1" style={{ marginBottom:24 }}>
        <div style={{ display:'flex', gap:24, alignItems:'flex-start', flexWrap:'wrap' }}>
          {/* Avatar */}
          <div style={{ position:'relative', flexShrink:0 }}>
            <div style={{ width:96, height:96, borderRadius:'50%', overflow:'hidden', background: rc, display:'flex', alignItems:'center', justifyContent:'center', fontSize:36, fontWeight:800, color:'white', border:`3px solid ${rc}40`, boxShadow:`0 4px 20px ${rc}30` }}>
              {displayPic ? <img src={displayPic} alt="Profile" style={{ width:'100%', height:'100%', objectFit:'cover' }} /> : initials}
            </div>
            <label style={{ position:'absolute', bottom:0, right:0, width:28, height:28, borderRadius:'50%', background:'var(--brand-primary)', color:'white', display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer', fontSize:12, border:'2px solid white', boxShadow:'var(--shadow-sm)' }}>
              📷
              <input type="file" accept="image/*" style={{ display:'none' }} onChange={handlePhotoChange} />
            </label>
          </div>

          <div style={{ flex:1, minWidth:0 }}>
            <div style={{ display:'flex', alignItems:'center', gap:12, flexWrap:'wrap', marginBottom:6 }}>
              <h2 style={{ fontSize:22, fontWeight:800, color:'var(--text-primary)', letterSpacing:'-0.02em' }}>
                {profile?.name || user?.name}
              </h2>
              <span className="badge badge-primary" style={{ background: rc + '18', color: rc }}>{ROLE_NAMES[user?.role]}</span>
            </div>
            <p style={{ fontSize:13, color:'var(--text-secondary)', marginBottom:4 }}>{profile?.email || user?.email}</p>
            {profile?.generatedId && (
              <p style={{ fontSize:12 }}>ID: <span className="code-text">{profile?.generatedId}</span></p>
            )}
            {profile?.department?.name && (
              <p style={{ fontSize:12, color:'var(--text-secondary)', marginTop:4 }}>🏛️ {profile?.department.name}</p>
            )}
          </div>

          <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
            {photoFile && (
              <button className="btn btn-success btn-sm" onClick={handlePhotoUpload} disabled={updating}>
                {updating ? '⏳' : '✅'} Submit Photo
              </button>
            )}
            {photoFile && (
              <button className="btn btn-ghost btn-sm" onClick={() => { setPhotoFile(null); setPhotoPreview(null); }}>
                Cancel
              </button>
            )}
            <button className="btn btn-primary btn-sm" onClick={() => { setEditForm({}); setEditModal(true); }}>
              ✏️ Edit Profile
            </button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs">
        <button className={`tab-btn ${tab==='info'?'active':''}`} onClick={()=>setTab('info')}>Personal Info</button>
        <button className={`tab-btn ${tab==='requests'?'active':''}`} onClick={()=>setTab('requests')}>
          Update Requests {requests.length > 0 ? `(${requests.length})` : ''}
        </button>
      </div>

      {tab === 'info' && (
        <div className="card animate-fade-up">
          <div className="card-header">
            <div className="card-title">Personal Information</div>
            <button className="btn btn-ghost btn-sm" onClick={() => { setEditForm({}); setEditModal(true); }}>✏️ Request Update</button>
          </div>
          {infoFields.length === 0 ? (
            <p style={{ fontSize:13, color:'var(--text-tertiary)', textAlign:'center', padding:'24px 0' }}>No profile information available yet.</p>
          ) : (
            infoFields.map(f => (
              <div key={f.label} className="info-row">
                <span className="info-label">{f.label}</span>
                <span className="info-value">{f.value}</span>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'requests' && (
        <div className="card animate-fade-up">
          <div className="card-header">
            <div className="card-title">Update Requests</div>
          </div>
          {requests.length === 0 ? (
            <div style={{ textAlign:'center', padding:'40px 0', color:'var(--text-tertiary)' }}>
              <div style={{ fontSize:40, marginBottom:12 }}>📋</div>
              <div>No update requests yet</div>
            </div>
          ) : (
            <div className="table-wrapper" style={{ border:'none' }}>
              <table className="table">
                <thead><tr><th>Type</th><th>Details</th><th>Status</th><th>Date</th></tr></thead>
                <tbody>
                  {requests.map(r => (
                    <tr key={r.id}>
                      <td><span className="badge badge-info">{r.requestType || r.type || 'Info Update'}</span></td>
                      <td style={{ fontSize:12, color:'var(--text-secondary)', maxWidth:300 }}>
                        {r.requestData ? (() => { try { return Object.entries(JSON.parse(r.requestData)).map(([k,v]) => `${k}: ${v}`).join(' · '); } catch { return r.requestData; } })() : r.notes || '—'}
                      </td>
                      <td><StatusBadge status={r.status} /></td>
                      <td style={{ fontSize:12, color:'var(--text-tertiary)' }}>{r.createdAt ? new Date(r.createdAt).toLocaleDateString() : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Edit Modal */}
      {editModal && (
        <div className="modal-backdrop" onClick={e => e.target === e.currentTarget && setEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">✏️ Request Profile Update</h3>
              <button className="modal-close" onClick={() => setEditModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <p style={{ fontSize:13, color:'var(--text-secondary)', marginBottom:20 }}>
                Fill in the fields you want to update. Changes require admin approval.
              </p>
              {[
                { key:'phone', label:'Phone Number', type:'tel' },
                { key:'address', label:'Address', type:'text' },
                ...(user?.role==='FACULTY'||user?.role==='HOD' ? [
                  { key:'designation', label:'Designation', type:'text' },
                  { key:'qualification', label:'Qualification', type:'text' },
                ] : []),
              ].map(f => (
                <div key={f.key} className="form-group">
                  <label className="form-label">{f.label}</label>
                  <input
                    type={f.type}
                    className="form-control"
                    placeholder={`Enter ${f.label.toLowerCase()}`}
                    value={editForm[f.key] || ''}
                    onChange={e => setEditForm({ ...editForm, [f.key]: e.target.value })}
                  />
                </div>
              ))}
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdateRequest} disabled={updating}>
                {updating ? '⏳ Submitting…' : '📤 Submit Request'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
