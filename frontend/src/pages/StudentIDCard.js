/**
 * StudentIDCard.js
 * Full-featured student ID card with photo, all academic details, and
 * a printable popup that looks like a real laminated college ID.
 *
 * Profile picture is always fetched fresh from /api/profile (base64 LONGTEXT)
 * rather than from the auth context, which doesn't store the photo after login.
 */
import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

// ─── Printable HTML generator ─────────────────────────────────────────────────
function buildPrintHTML({ user, profile, photo }) {
  const name    = user?.name      || '—';
  const email   = user?.email     || '—';
  const roll    = profile?.rollNumber  || '—';
  const program = profile?.program?.name  || profile?.programName  || '—';
  const dept    = profile?.department?.name || profile?.departmentName || '—';
  const sem     = profile?.semester ? `Semester ${profile.semester}` : '—';
  const section = profile?.section  || '—';
  const batch   = profile?.batch    || '—';
  const year    = new Date().getFullYear();
  const idNum   = `EDU-${String(user?.id || '0').padStart(6, '0')}`;
  const digits  = (roll + String(user?.id || '')).replace(/\D/g, '').padEnd(14, '01234567').slice(0, 14);
  const barHTML = digits.split('').map(d =>
    `<div style="display:inline-block;width:${1 + Number(d) % 3}px;height:32px;background:#1a1a1a;margin:0 0.5px;border-radius:1px;vertical-align:bottom"></div>`
  ).join('');
  const photoTag = photo
    ? `<img src="${photo}" alt="Photo" style="width:100%;height:100%;object-fit:cover;display:block;">`
    : `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:40px;color:#9ca3af;background:#f3f4f6;">&#128100;</div>`;

  return `<!DOCTYPE html>
<html><head><meta charset="UTF-8"><title>ID Card - ${name}</title>
<style>
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:'Segoe UI',Arial,sans-serif;background:#e5e7eb;min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;padding:40px 20px;gap:28px}
h2.ph{font-size:12px;color:#6b7280;font-weight:700;letter-spacing:.1em;text-transform:uppercase}
.stack{display:flex;gap:22px;flex-wrap:wrap;justify-content:center}
.card{width:356px;border-radius:18px;overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,.25),0 4px 16px rgba(0,0,0,.1);background:#fff;flex-shrink:0}
.hdr{background:linear-gradient(135deg,#0f766e,#0891b2);padding:18px 22px 15px;color:#fff;position:relative}
.hdr .logo{font-size:20px;margin-bottom:3px}
.hdr .uname{font-size:13.5px;font-weight:800;letter-spacing:.02em}
.hdr .usub{font-size:9.5px;opacity:.72;margin-top:2px}
.hdr .badge{position:absolute;top:16px;right:18px;background:rgba(255,255,255,.18);border:1px solid rgba(255,255,255,.32);padding:3px 10px;border-radius:20px;font-size:9px;font-weight:700;letter-spacing:.08em;text-transform:uppercase}
.stripe{height:4px;background:linear-gradient(90deg,#f59e0b,#fbbf24,#f59e0b)}
.body{display:flex;gap:16px;padding:18px 22px 12px;align-items:flex-start}
.photo{width:90px;height:104px;border-radius:10px;overflow:hidden;border:3px solid #0f766e;flex-shrink:0;background:#f3f4f6;box-shadow:0 4px 14px rgba(15,118,110,.22)}
.info{flex:1;min-width:0;padding-top:2px}
.sname{font-size:16px;font-weight:800;color:#0f766e;line-height:1.2;margin-bottom:5px;word-break:break-word}
.role{display:inline-block;font-size:9.5px;font-weight:700;background:#d1fae5;color:#065f46;padding:2px 10px;border-radius:20px;letter-spacing:.04em;text-transform:uppercase;margin-bottom:9px}
.roll{font-family:'Courier New',monospace;font-size:18px;font-weight:900;color:#111827;letter-spacing:.1em}
table.dt{width:100%;padding:0 22px 12px;border-collapse:collapse}
table.dt td{padding:5px 0;font-size:11px;vertical-align:top;border-bottom:1px solid #f3f4f6}
table.dt .lb{color:#9ca3af;font-weight:700;font-size:9.5px;text-transform:uppercase;letter-spacing:.05em;width:88px;padding-top:6px}
table.dt .vl{font-weight:600;color:#111827}
table.dt .hl .vl{color:#dc2626;font-weight:800}
.bc{padding:10px 22px 13px;border-top:1px dashed #e5e7eb;text-align:center}
.bcn{font-family:'Courier New',monospace;font-size:9.5px;color:#9ca3af;letter-spacing:.18em;margin-top:4px}
.ftr{background:linear-gradient(135deg,#0f766e,#0891b2);padding:8px 22px;display:flex;justify-content:space-between;font-size:9.5px;color:rgba(255,255,255,.8)}
/* Back */
.bk{background:linear-gradient(160deg,#1a1814,#2d2a24);color:#fff}
.bk-hdr{padding:22px 22px 15px;text-align:center;border-bottom:1px solid rgba(255,255,255,.1)}
.bk-hdr h2{font-size:14px;font-weight:800;color:#0f766e}
.bk-hdr p{font-size:10px;color:rgba(255,255,255,.4);margin-top:3px}
.rules{padding:15px 22px}
.rules h3{font-size:9.5px;font-weight:700;color:rgba(255,255,255,.35);text-transform:uppercase;letter-spacing:.07em;margin-bottom:9px}
.rules ol{padding-left:16px}
.rules li{font-size:10.5px;color:rgba(255,255,255,.65);line-height:1.6;margin-bottom:5px}
.emrg{padding:10px 22px;border-top:1px solid rgba(255,255,255,.1);font-size:9.5px;color:rgba(255,255,255,.4);display:flex;justify-content:space-between}
.pbtn{position:fixed;bottom:26px;right:26px;padding:13px 26px;background:linear-gradient(135deg,#0f766e,#0891b2);color:#fff;border:none;border-radius:14px;font-size:14px;font-weight:700;cursor:pointer;box-shadow:0 6px 20px rgba(15,118,110,.45)}
@media print{.pbtn{display:none!important}body{background:#fff;padding:8mm;gap:10mm}.card{box-shadow:none;border:1px solid #e5e7eb;page-break-inside:avoid}@page{margin:6mm;size:A4}}
</style></head><body>
<h2 class="ph">Student Identity Card &mdash; ${year}&ndash;${year+1}</h2>
<div class="stack">
<div class="card">
  <div class="hdr">
    <div class="logo">&#127963;</div>
    <div class="uname">EduPortal University</div>
    <div class="usub">Accredited &middot; Established 2000 &middot; Excellence in Education</div>
    <div class="badge">Student ID</div>
  </div>
  <div class="stripe"></div>
  <div class="body">
    <div class="photo">${photoTag}</div>
    <div class="info">
      <div class="sname">${name}</div>
      <span class="role">Student</span>
      <div class="roll">${roll}</div>
    </div>
  </div>
  <table class="dt">
    <tr><td class="lb">Programme</td><td class="vl">${program}</td></tr>
    <tr><td class="lb">Department</td><td class="vl">${dept}</td></tr>
    <tr><td class="lb">Semester</td><td class="vl">${sem} &nbsp;&bull;&nbsp; Section ${section}</td></tr>
    <tr><td class="lb">Batch</td><td class="vl">${batch}</td></tr>
    <tr><td class="lb">Email</td><td class="vl" style="font-size:10px;word-break:break-all">${email}</td></tr>
    <tr class="hl"><td class="lb">Valid Until</td><td class="vl">June ${year+1}</td></tr>
  </table>
  <div class="bc"><div>${barHTML}</div><div class="bcn">${digits}</div></div>
  <div class="ftr"><span>&#127963; EduPortal University</span><span>${idNum}</span></div>
</div>
<div class="card bk">
  <div class="stripe"></div>
  <div class="bk-hdr"><h2>EduPortal University</h2><p>Student Identity Card &middot; ${year}&ndash;${year+1}</p></div>
  <div class="rules">
    <h3>Rules &amp; Regulations</h3>
    <ol>
      <li>This card is the property of EduPortal University and must be returned on demand by any authorised official.</li>
      <li>If found, please return to the college administration office or the nearest security post.</li>
      <li>Cardholders must carry this ID at all times while on campus.</li>
      <li>This card is strictly non-transferable. Misuse is a punishable offence under institution rules.</li>
      <li>Loss must be reported immediately. A duplicate card fee will apply.</li>
      <li>Required for entry to library, labs, exam halls, and all campus events.</li>
    </ol>
  </div>
  <div class="emrg"><span>&#128222; Campus Security: +91-XXXX-XXXXXX</span><span>&#127760; eduportal.edu.in</span></div>
  <div class="ftr" style="background:transparent;border-top:1px solid rgba(255,255,255,.1)"><span>Controller of Examinations</span><span>${year}&ndash;${year+1}</span></div>
</div>
</div>
<button class="pbtn" onclick="window.print()">&#128424; Print / Save as PDF</button>
</body></html>`;
}

// ─── Live preview card ────────────────────────────────────────────────────────
function IDCardPreview({ user, profile, photo }) {
  const name    = user?.name     || '—';
  const roll    = profile?.rollNumber  || '—';
  const program = profile?.program?.name  || profile?.programName  || '—';
  const dept    = profile?.department?.name || profile?.departmentName || '—';
  const sem     = profile?.semester || '—';
  const section = profile?.section  || '—';
  const batch   = profile?.batch    || '—';
  const year    = new Date().getFullYear();
  const idNum   = `EDU-${String(user?.id || '0').padStart(6, '0')}`;
  const digits  = (roll + String(user?.id || '')).replace(/\D/g, '').padEnd(14, '01234567').slice(0, 14);

  const ROWS = [
    ['Programme', program],
    ['Department', dept],
    ['Semester', `Semester ${sem} · Section ${section}`],
    ['Batch', batch],
    ['Email', user?.email || '—'],
  ];

  return (
    <div style={{ width:340, borderRadius:18, overflow:'hidden', boxShadow:'0 24px 64px rgba(0,0,0,0.2),0 4px 16px rgba(0,0,0,0.08)', background:'var(--bg-card)', border:'1px solid var(--border-light)', flexShrink:0 }}>
      {/* Header */}
      <div style={{ background:'linear-gradient(135deg,#0f766e,#0891b2)', padding:'16px 20px 13px', color:'#fff', position:'relative' }}>
        <div style={{ fontSize:19, marginBottom:2 }}>🏛</div>
        <div style={{ fontSize:13, fontWeight:800, letterSpacing:'.02em' }}>EduPortal University</div>
        <div style={{ fontSize:9.5, opacity:.72, marginTop:2 }}>Accredited · Est. 2000 · Excellence in Education</div>
        <div style={{ position:'absolute', top:14, right:16, background:'rgba(255,255,255,.18)', border:'1px solid rgba(255,255,255,.3)', padding:'2px 9px', borderRadius:20, fontSize:8.5, fontWeight:700, letterSpacing:'.08em', textTransform:'uppercase' }}>STUDENT ID</div>
      </div>
      {/* Gold stripe */}
      <div style={{ height:3, background:'linear-gradient(90deg,#f59e0b,#fbbf24,#f59e0b)' }} />
      {/* Photo + name */}
      <div style={{ display:'flex', gap:15, padding:'17px 20px 11px', alignItems:'flex-start' }}>
        <div style={{ width:86, height:100, borderRadius:10, overflow:'hidden', border:'3px solid #0f766e', flexShrink:0, background:'var(--bg-inset)', boxShadow:'0 4px 14px rgba(15,118,110,.22)', display:'flex', alignItems:'center', justifyContent:'center' }}>
          {photo
            ? <img src={photo} alt="Student" style={{ width:'100%', height:'100%', objectFit:'cover', display:'block' }} />
            : <span style={{ fontSize:34 }}>👤</span>}
        </div>
        <div style={{ flex:1, minWidth:0, paddingTop:2 }}>
          <div style={{ fontSize:15, fontWeight:800, color:'#0f766e', lineHeight:1.25, marginBottom:5, wordBreak:'break-word' }}>{name}</div>
          <span style={{ display:'inline-block', fontSize:9.5, fontWeight:700, background:'#d1fae5', color:'#065f46', padding:'2px 9px', borderRadius:20, letterSpacing:'.04em', textTransform:'uppercase', marginBottom:8 }}>Student</span>
          <div style={{ fontFamily:'JetBrains Mono,monospace', fontSize:15, fontWeight:900, color:'var(--text-primary)', letterSpacing:'.09em' }}>{roll}</div>
        </div>
      </div>
      {/* Detail rows */}
      <div style={{ padding:'0 20px 10px' }}>
        {ROWS.map(([lbl, val]) => (
          <div key={lbl} style={{ display:'grid', gridTemplateColumns:'86px 1fr', gap:'0 8px', padding:'4px 0', borderBottom:'1px solid var(--border-subtle)' }}>
            <span style={{ fontSize:9, fontWeight:700, color:'var(--text-tertiary)', textTransform:'uppercase', letterSpacing:'.05em', paddingTop:4 }}>{lbl}</span>
            <span style={{ fontSize:11, fontWeight:600, color:'var(--text-primary)', wordBreak:'break-all', lineHeight:1.5 }}>{val}</span>
          </div>
        ))}
        <div style={{ display:'grid', gridTemplateColumns:'86px 1fr', gap:'0 8px', padding:'4px 0' }}>
          <span style={{ fontSize:9, fontWeight:700, color:'var(--text-tertiary)', textTransform:'uppercase', letterSpacing:'.05em', paddingTop:4 }}>Valid Until</span>
          <span style={{ fontSize:11.5, fontWeight:800, color:'var(--danger)' }}>June {year + 1}</span>
        </div>
      </div>
      {/* Barcode */}
      <div style={{ borderTop:'1px dashed var(--border-medium)', padding:'9px 20px 11px', textAlign:'center' }}>
        <div style={{ display:'flex', justifyContent:'center', alignItems:'flex-end', gap:1, height:26, marginBottom:4 }}>
          {digits.split('').map((d, i) => (
            <div key={i} style={{ width:1 + Number(d) % 3, height:18 + Number(d) % 9, background:'var(--text-primary)', borderRadius:1 }} />
          ))}
        </div>
        <div style={{ fontFamily:'JetBrains Mono,monospace', fontSize:9, color:'var(--text-tertiary)', letterSpacing:'.16em' }}>{digits}</div>
      </div>
      {/* Footer */}
      <div style={{ background:'linear-gradient(135deg,#0f766e,#0891b2)', padding:'7px 20px', display:'flex', justifyContent:'space-between', fontSize:9.5, color:'rgba(255,255,255,.8)' }}>
        <span>🏛 EduPortal University</span><span>{idNum}</span>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function StudentIDCard() {
  const { user }   = useAuth();
  const [profile,  setProfile]  = useState(null);
  const [photo,    setPhoto]    = useState(null);
  const [loading,  setLoading]  = useState(true);
  const [printing, setPrinting] = useState(false);

  useEffect(() => {
    Promise.allSettled([
      api.get('/student/my-program'),
      api.get('/profile'),
    ]).then(([pR, prR]) => {
      if (pR.status  === 'fulfilled') setProfile(pR.value.data.data || null);
      if (prR.status === 'fulfilled') {
        const pic = prR.value.data.data?.profilePicture;
        if (pic) setPhoto(pic);
      }
    }).finally(() => setLoading(false));
  }, []);

  const handlePrint = () => {
    setPrinting(true);
    const html = buildPrintHTML({ user, profile, photo });
    const win  = window.open('', '_blank', 'width=900,height=700');
    if (win) { win.document.write(html); win.document.close(); win.focus(); }
    setPrinting(false);
  };

  return (
    <div className="animate-fade-up">
      <div className="page-header">
        <div className="page-title-group">
          <h1 className="page-title">Student ID Card</h1>
          <p className="page-subtitle">Your official college identity card — print or save as PDF</p>
        </div>
        <button className="btn btn-primary" onClick={handlePrint} disabled={loading || printing}
          style={{ display:'flex', alignItems:'center', gap:6 }}>
          🖨️ {printing ? 'Opening…' : 'Print / Download'}
        </button>
      </div>

      {loading ? (
        <div className="card" style={{ textAlign:'center', padding:64 }}>
          <div className="spinner" style={{ margin:'0 auto 14px' }} />
          <div style={{ color:'var(--text-tertiary)', fontSize:13 }}>Loading your ID card…</div>
        </div>
      ) : (
        <div style={{ display:'flex', gap:24, alignItems:'flex-start', flexWrap:'wrap' }}>

          <IDCardPreview user={user} profile={profile} photo={photo} />

          <div style={{ flex:1, minWidth:260, display:'flex', flexDirection:'column', gap:14 }}>
            {/* Photo status */}
            <div style={{ padding:'14px 16px', borderRadius:'var(--r-lg)', border:`1.5px solid ${photo ? 'var(--success-ring,#6ee7b7)' : 'var(--border-medium)'}`, background: photo ? 'var(--success-subtle,#ecfdf5)' : 'var(--bg-inset)', display:'flex', alignItems:'center', gap:14 }}>
              <div style={{ width:52, height:52, borderRadius:10, overflow:'hidden', border:`2px solid ${photo ? 'var(--success-ring,#6ee7b7)' : 'var(--border-medium)'}`, background:'var(--bg-muted)', flexShrink:0, display:'flex', alignItems:'center', justifyContent:'center' }}>
                {photo ? <img src={photo} alt="" style={{ width:'100%', height:'100%', objectFit:'cover' }} /> : <span style={{ fontSize:22 }}>👤</span>}
              </div>
              <div>
                <div style={{ fontWeight:700, fontSize:13, color:'var(--text-primary)', marginBottom:3 }}>
                  {photo ? '✅ Photo attached' : '⚠️ No photo uploaded'}
                </div>
                <div style={{ fontSize:12, color:'var(--text-secondary)', lineHeight:1.5 }}>
                  {photo ? 'Your photo will appear on the printed ID card.' : 'Visit your Profile page → upload a photo so it appears on the card.'}
                </div>
              </div>
            </div>

            {[
              { icon:'🪪', title:"What's on the card", body:'Name · Roll Number · Photo · Programme · Department · Semester · Section · Batch · Email · Validity date' },
              { icon:'🖨️', title:'How to save as PDF', body:'Click "Print / Download" → new window opens → press Ctrl+P → select "Save as PDF" as printer → Save.' },
              { icon:'🔒', title:'Official use only', body:'Needed for library access, lab entry, exams, and campus events. Carry it at all times on campus.' },
              { icon:'📸', title:'Update your photo', body:'Go to Profile → upload a clear passport-style photo. The preview here refreshes automatically.' },
            ].map(item => (
              <div key={item.title} className="card" style={{ padding:'13px 15px', display:'flex', gap:12 }}>
                <span style={{ fontSize:20, flexShrink:0 }}>{item.icon}</span>
                <div>
                  <div style={{ fontWeight:700, fontSize:13, color:'var(--text-primary)', marginBottom:3 }}>{item.title}</div>
                  <div style={{ fontSize:12, color:'var(--text-secondary)', lineHeight:1.55 }}>{item.body}</div>
                </div>
              </div>
            ))}

            <button className="btn btn-primary" onClick={handlePrint} disabled={printing}
              style={{ display:'flex', alignItems:'center', gap:6, justifyContent:'center' }}>
              🖨️ Print / Download ID Card
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
