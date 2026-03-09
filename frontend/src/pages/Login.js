import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ROLES = [
  { v: 'ADMIN',   l: 'Administrator', i: '🛡️', c: '#7209b7' },
  { v: 'HOD',     l: 'Head of Dept',  i: '🎓', c: '#4361ee' },
  { v: 'FACULTY', l: 'Faculty',       i: '👨‍🏫', c: '#06d6a0' },
  { v: 'STUDENT', l: 'Student',       i: '👨‍🎓', c: '#ffb703' },
];

const FEATURES = [
  { icon: '✅', text: 'Role-based access control for all users' },
  { icon: '📱', text: 'QR code attendance with GPS verification' },
  { icon: '📊', text: 'Real-time grade & analytics dashboard' },
  { icon: '💳', text: 'Fee management & library system' },
];

export default function Login() {
  const [form, setForm]         = useState({ email: '', password: '', role: 'ADMIN' });
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState('');
  const [showPass, setShowPass] = useState(false);
  const [mounted, setMounted]   = useState(false);
  const { login }               = useAuth();
  const navigate                = useNavigate();

  useEffect(() => { const t = setTimeout(() => setMounted(true), 80); return () => clearTimeout(t); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      const user = await login(form);
      navigate(user.firstLogin ? '/change-password' : '/dashboard');
    } catch (err) {
      if (!err.response) setError('Cannot connect to server. Ensure the backend (port 8080) is running.');
      else setError(err.response?.data?.message || 'Invalid credentials or wrong role selected.');
    } finally { setLoading(false); }
  };

  const selectedRole = ROLES.find(r => r.v === form.role);

  return (
    <div className="login-page">
      {/* ── Left Panel ── */}
      <div className="login-left">
        <div
          className="login-left-inner"
          style={{ opacity: mounted ? 1 : 0, transform: mounted ? 'none' : 'translateY(20px)', transition: 'all 0.65s ease 0.1s' }}
        >
          <div className="login-left-logo">🎓</div>
          <div className="login-left-title">College ERP<br />Portal</div>
          <p className="login-left-desc">
            Your unified academic management platform — connecting students, faculty, and administration.
          </p>
          <div className="login-features">
            {FEATURES.map((f, i) => (
              <div
                key={i}
                className="login-feature"
                style={{ opacity: mounted ? 1 : 0, transform: mounted ? 'none' : 'translateX(-16px)', transition: `all 0.5s ease ${0.3 + i * 0.08}s` }}
              >
                <div className="login-feature-icon">{f.icon}</div>
                <span>{f.text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Right Panel ── */}
      <div className="login-right">
        <div
          className="login-form-container"
          style={{ opacity: mounted ? 1 : 0, transform: mounted ? 'none' : 'translateY(16px)', transition: 'all 0.55s ease 0.2s' }}
        >
          {/* Brand */}
          <div className="login-brand">
            <div className="login-brand-icon">🎓</div>
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>EduPortal</div>
              <div style={{ fontSize: 11, color: 'var(--text-tertiary)', marginTop: 1 }}>College Management System</div>
            </div>
          </div>

          <h2 className="login-form-title">Welcome back</h2>
          <p className="login-form-sub">Sign in to access your dashboard</p>

          {/* Error */}
          {error && (
            <div className="alert alert-error" style={{ marginBottom: 20 }}>
              <span className="alert-icon">⚠️</span>
              <div className="alert-content">{error}</div>
              <button onClick={() => setError('')} style={{ background:'none',border:'none',cursor:'pointer',fontSize:13,opacity:0.5,padding:0,flexShrink:0 }}>✕</button>
            </div>
          )}

          {/* Role selector */}
          <div style={{ marginBottom: 22 }}>
            <label className="form-label">Select your role</label>
            <div className="role-grid">
              {ROLES.map(r => (
                <button
                  key={r.v}
                  type="button"
                  className={`role-btn ${form.role === r.v ? 'active' : ''}`}
                  style={{ '--rc': r.c }}
                  onClick={() => setForm(p => ({ ...p, role: r.v }))}
                >
                  <span style={{ fontSize: 16 }}>{r.i}</span>
                  <span>{r.l}</span>
                  {form.role === r.v && (
                    <span style={{ marginLeft:'auto', width:7, height:7, borderRadius:'50%', background: r.c, flexShrink:0 }} />
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Email address</label>
              <div className="input-wrapper">
                <span className="input-icon">✉️</span>
                <input
                  type="email"
                  className="form-control input-with-icon"
                  placeholder="you@college.edu"
                  value={form.email}
                  onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
                  required
                  autoComplete="email"
                />
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: 24 }}>
              <label className="form-label">Password</label>
              <div className="input-wrapper" style={{ position:'relative' }}>
                <span className="input-icon">🔒</span>
                <input
                  type={showPass ? 'text' : 'password'}
                  className="form-control input-with-icon"
                  style={{ paddingRight: 44 }}
                  placeholder="Enter your password"
                  value={form.password}
                  onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
                  required
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(v => !v)}
                  style={{ position:'absolute', right:14, top:'50%', transform:'translateY(-50%)', background:'none', border:'none', cursor:'pointer', fontSize:16, color:'var(--text-tertiary)', padding:0 }}
                >
                  {showPass ? '🙈' : '👁️'}
                </button>
              </div>
            </div>

            {/* Role indicator */}
            {selectedRole && (
              <div style={{
                display:'flex', alignItems:'center', gap:10, padding:'10px 14px',
                borderRadius:'var(--r-md)', marginBottom:20,
                background: selectedRole.c + '10',
                border: `1px solid ${selectedRole.c}25`,
              }}>
                <span style={{ fontSize:18 }}>{selectedRole.i}</span>
                <div>
                  <div style={{ fontSize:12, fontWeight:700, color: selectedRole.c }}>Signing in as {selectedRole.l}</div>
                  <div style={{ fontSize:11, color:'var(--text-tertiary)' }}>Make sure you selected the correct role</div>
                </div>
              </div>
            )}

            <button
              type="submit"
              className="btn btn-primary btn-full btn-lg"
              disabled={loading}
            >
              {loading ? (
                <>
                  <div className="spinner spinner-sm" style={{ borderTopColor:'white' }} />
                  <span>Signing in…</span>
                </>
              ) : (
                <>
                  <span>Sign In</span>
                  <span style={{ fontSize:16 }}>→</span>
                </>
              )}
            </button>
          </form>

          <p style={{ textAlign:'center', fontSize:12, color:'var(--text-tertiary)', marginTop:28 }}>
            Default admin: <span style={{ fontFamily:'monospace', fontWeight:600 }}>admin@college.edu</span> / <span style={{ fontFamily:'monospace', fontWeight:600 }}>Admin@123</span>
          </p>
        </div>
      </div>
    </div>
  );
}
