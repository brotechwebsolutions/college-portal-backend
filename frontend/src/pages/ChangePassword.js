import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authService } from '../services/authService';
import { useAuth } from '../context/AuthContext';

export default function ChangePassword() {
  const [form, setForm]     = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError]   = useState('');
  const navigate            = useNavigate();
  const { updateUser, user } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.newPassword !== form.confirmPassword) { setError("Passwords don't match"); return; }
    if (form.newPassword.length < 8) { setError("Password must be at least 8 characters"); return; }
    if (form.newPassword === form.currentPassword) { setError("New password must differ from current"); return; }
    setError(''); setLoading(true);
    try {
      await authService.changePassword({ currentPassword: form.currentPassword, newPassword: form.newPassword });
      updateUser({ ...user, firstLogin: false });
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to change password');
    } finally { setLoading(false); }
  };

  const passwordsMatch = form.newPassword && form.confirmPassword && form.newPassword === form.confirmPassword;
  const passwordsMismatch = form.newPassword && form.confirmPassword && form.newPassword !== form.confirmPassword;

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #0d0b1e 0%, #1a0633 40%, #1a3a8c 100%)',
      padding: 20,
      position: 'relative',
      overflow: 'hidden',
    }}>
      {/* Orbs */}
      <div style={{ position:'fixed', top:'-15%', left:'-10%', width:500, height:500, borderRadius:'50%', background:'radial-gradient(circle,rgba(67,97,238,0.2) 0%,transparent 70%)', pointerEvents:'none' }} />
      <div style={{ position:'fixed', bottom:'-15%', right:'-10%', width:450, height:450, borderRadius:'50%', background:'radial-gradient(circle,rgba(76,201,240,0.15) 0%,transparent 70%)', pointerEvents:'none' }} />

      <div style={{ width:'100%', maxWidth:440, position:'relative', zIndex:1 }} className="animate-scale-in">
        {/* Header */}
        <div style={{ textAlign:'center', marginBottom:32 }}>
          <div style={{
            width:72, height:72,
            borderRadius:20,
            background:'linear-gradient(135deg, #4361ee, #4cc9f0)',
            display:'flex', alignItems:'center', justifyContent:'center',
            fontSize:32, margin:'0 auto 18px',
            boxShadow:'0 0 36px rgba(67,97,238,0.45)',
          }}>🔐</div>
          <h1 style={{ fontSize:26, fontWeight:800, color:'#ffffff', letterSpacing:'-0.03em', marginBottom:8 }}>
            Set New Password
          </h1>
          <p style={{ color:'rgba(255,255,255,0.5)', fontSize:14, lineHeight:1.6 }}>
            Welcome, <strong style={{ color:'rgba(255,255,255,0.8)' }}>{user?.name?.split(' ')[0] || 'there'}</strong>! 
            Please set a new password to continue.
          </p>
        </div>

        {/* Card */}
        <div style={{
          background:'rgba(255,255,255,0.06)',
          backdropFilter:'blur(24px)',
          border:'1px solid rgba(255,255,255,0.1)',
          borderRadius:24,
          padding:32,
          boxShadow:'0 32px 64px rgba(0,0,0,0.4)',
        }}>
          {error && (
            <div className="alert alert-error" style={{ marginBottom:20 }}>
              <span className="alert-icon">⚠️</span>
              <div className="alert-content">{error}</div>
              <button onClick={() => setError('')} style={{ background:'none',border:'none',cursor:'pointer',fontSize:13,opacity:0.5 }}>✕</button>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {[
              { key:'currentPassword', label:'Current (Temporary) Password', placeholder:'Enter your temp password' },
              { key:'newPassword', label:'New Password', placeholder:'Min. 8 characters' },
              { key:'confirmPassword', label:'Confirm New Password', placeholder:'Repeat new password' },
            ].map(f => (
              <div className="form-group" key={f.key}>
                <label style={{ display:'block', fontSize:13, fontWeight:600, color:'rgba(255,255,255,0.75)', marginBottom:7 }}>
                  {f.label}
                </label>
                <input
                  type="password"
                  style={{
                    display:'block', width:'100%',
                    padding:'11px 14px',
                    border:'1.5px solid rgba(255,255,255,0.12)',
                    borderRadius:12,
                    background:'rgba(255,255,255,0.06)',
                    color:'white',
                    fontSize:14,
                    fontFamily:'inherit',
                    outline:'none',
                    transition:'all 150ms ease',
                  }}
                  onFocus={e => e.target.style.borderColor='rgba(67,97,238,0.7)'}
                  onBlur={e => e.target.style.borderColor='rgba(255,255,255,0.12)'}
                  placeholder={f.placeholder}
                  value={form[f.key]}
                  onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))}
                  required
                />
              </div>
            ))}

            {/* Match indicator */}
            {(passwordsMatch || passwordsMismatch) && (
              <div
                className={`alert ${passwordsMatch ? 'alert-success' : 'alert-error'}`}
                style={{ marginBottom:16, padding:'8px 14px', fontSize:13 }}
              >
                {passwordsMatch ? '✓ Passwords match' : '✗ Passwords do not match'}
              </div>
            )}

            <button
              type="submit"
              style={{
                width:'100%', padding:'13px', fontSize:15, fontWeight:700,
                border:'none', borderRadius:12, cursor:'pointer',
                background:'linear-gradient(135deg, #4361ee, #4cc9f0)',
                color:'white', transition:'all 150ms ease',
                boxShadow:'0 4px 20px rgba(67,97,238,0.4)',
                display:'flex', alignItems:'center', justifyContent:'center', gap:8,
                opacity: (loading || passwordsMismatch) ? 0.6 : 1,
                fontFamily:'inherit',
              }}
              disabled={loading || !!passwordsMismatch}
            >
              {loading ? (
                <><div className="spinner spinner-sm" style={{ borderTopColor:'white' }} /> Changing…</>
              ) : (
                <><span>🔐</span> Set Password &amp; Continue</>
              )}
            </button>
          </form>

          <div style={{ marginTop:20, padding:12, background:'rgba(255,183,3,0.08)', border:'1px solid rgba(255,183,3,0.2)', borderRadius:10, fontSize:12, color:'rgba(255,210,100,0.85)', lineHeight:1.5 }}>
            💡 Your temporary password was sent in your welcome notification. Check Notifications if needed.
          </div>
        </div>
      </div>
    </div>
  );
}
