import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

/* ─── Certificate type config ─────────────────────────────────────────────── */
const CERT_TYPES = {
  BONAFIDE:    { label:'Bonafide Certificate',    icon:'🎓', color:'#0f766e', desc:'Confirms you are a currently enrolled bonafide student', days:2 },
  TRANSFER:    { label:'Transfer Certificate',    icon:'🏛️', color:'#7c3aed', desc:'Required when transferring to another institution',     days:7 },
  CHARACTER:   { label:'Character Certificate',   icon:'⭐', color:'#b45309', desc:'Attests to your good conduct and character',           days:3 },
  MIGRATION:   { label:'Migration Certificate',   icon:'📜', color:'#0369a1', desc:'For university admission and migration purposes',      days:10 },
  INTERNSHIP:  { label:'Internship Certificate',  icon:'💼', color:'#9333ea', desc:'Confirms your internship / industry training period',  days:2 },
  PROVISIONAL: { label:'Provisional Certificate', icon:'📋', color:'#c2410c', desc:'Provisional degree or pass certificate',              days:5 },
};

const STATUS = {
  PENDING:    { color:'#d97706', bg:'#fef3c720', label:'Pending',    icon:'⏳' },
  PROCESSING: { color:'#0369a1', bg:'#dbeafe20', label:'Processing', icon:'⚙️' },
  READY:      { color:'#059669', bg:'#d1fae520', label:'Ready',      icon:'✅' },
  DELIVERED:  { color:'#6b7280', bg:'#f9fafb20', label:'Delivered',  icon:'📦' },
  REJECTED:   { color:'#dc2626', bg:'#fee2e220', label:'Rejected',   icon:'❌' },
};

const fmtDate = d => d ? new Date(d).toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'numeric' }) : '—';
const today   = () => new Date().toLocaleDateString('en-IN', { day:'2-digit', month:'long', year:'numeric' });

/* ─── Certificate PDF generator (pure client-side HTML→print) ─────────────── */
function generateCertificateHTML(certData) {
  const { requestNumber, certType, purpose, readyDate, createdAt,
          student = {}, department = {}, program = {}, approvedBy = {} } = certData;
  const ct = CERT_TYPES[certType] || { label: certType, color: '#0f766e' };
  const issueDate = readyDate
    ? new Date(readyDate).toLocaleDateString('en-IN', { day:'2-digit', month:'long', year:'numeric' })
    : today();
  const studentName   = student.name      || 'Student Name';
  const rollNo        = student.rollNumber || '—';
  const enrollId      = student.enrollmentId || '—';
  const batch         = student.batch     || '—';
  const semester      = student.semester  ? `Semester ${student.semester}` : '—';
  const programName   = program.name      || '—';
  const deptName      = department.name   || '—';
  const hodName       = department.hodName || approvedBy?.name || 'Head of Department';
  const photo         = student.profilePicture || null;
  const purposeText   = purpose || 'general purpose';

  const bodyTexts = {
    BONAFIDE:    `This is to certify that <strong>${studentName}</strong>, bearing Roll No. <strong>${rollNo}</strong>, Enrollment No. <strong>${enrollId}</strong>, is a bonafide student of this institution, currently enrolled in <strong>${programName}</strong> (${deptName}), ${semester}, Batch <strong>${batch}</strong>. This certificate is issued for <em>${purposeText}</em>.`,
    TRANSFER:    `This is to certify that <strong>${studentName}</strong>, bearing Roll No. <strong>${rollNo}</strong>, was a bonafide student of this institution, enrolled in <strong>${programName}</strong> (${deptName}). The student has completed all required formalities for transfer. No dues are outstanding as on date. This certificate is issued to facilitate admission to another institution.`,
    CHARACTER:   `This is to certify that <strong>${studentName}</strong>, bearing Roll No. <strong>${rollNo}</strong>, has been a student of this institution during Batch <strong>${batch}</strong>. During the entire period of study, the student's conduct and character have been found to be <strong>Good</strong>. This certificate is issued for <em>${purposeText}</em>.`,
    MIGRATION:   `This is to certify that <strong>${studentName}</strong>, bearing Enrollment No. <strong>${enrollId}</strong>, was enrolled in <strong>${programName}</strong>, ${deptName}. The student has been granted permission to migrate to pursue further studies. This certificate is issued as required by the university.`,
    INTERNSHIP:  `This is to certify that <strong>${studentName}</strong>, Roll No. <strong>${rollNo}</strong>, a student of <strong>${programName}</strong>, ${deptName}, ${semester}, successfully completed the required internship / industry training programme. The student demonstrated professional conduct and satisfactory performance during the training period.`,
    PROVISIONAL: `This is to certify that <strong>${studentName}</strong>, Enrollment No. <strong>${enrollId}</strong>, has fulfilled the requirements of the <strong>${programName}</strong> programme from the ${deptName}. This provisional certificate is issued pending the award of the final degree. This certificate is issued for <em>${purposeText}</em>.`,
  };

  const bodyText = bodyTexts[certType] || bodyTexts.BONAFIDE;

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<title>${ct.label} — ${studentName}</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Crimson+Pro:ital,wght@0,400;0,600;0,700;1,400&family=EB+Garamond:ital,wght@0,400;0,500;0,700;1,400&display=swap');
  * { margin:0; padding:0; box-sizing:border-box; }
  body { font-family:'Crimson Pro', 'EB Garamond', Georgia, serif; background:#fff; }
  @page { size: A4 landscape; margin: 0; }
  .page { width:297mm; height:210mm; position:relative; overflow:hidden; background:#fff; }

  /* Parchment background */
  .bg-texture {
    position:absolute; inset:0;
    background: linear-gradient(135deg, #fdf8f0 0%, #fef9f2 30%, #fdf6ec 60%, #fdf8f0 100%);
  }
  .bg-texture::before {
    content:''; position:absolute; inset:0;
    background: radial-gradient(ellipse at 20% 20%, rgba(255,215,100,.12) 0%, transparent 50%),
                radial-gradient(ellipse at 80% 80%, rgba(200,150,50,.08) 0%, transparent 50%);
  }

  /* Outer border */
  .border-outer {
    position:absolute; inset:8mm;
    border: 3px solid ${ct.color};
  }
  /* Inner border */
  .border-inner {
    position:absolute; inset:10.5mm;
    border: 1px solid ${ct.color}80;
  }

  /* Corner ornaments */
  .corner { position:absolute; width:16mm; height:16mm; }
  .corner svg { width:100%; height:100%; }
  .c-tl { top:6mm; left:6mm; }
  .c-tr { top:6mm; right:6mm; transform:scaleX(-1); }
  .c-bl { bottom:6mm; left:6mm; transform:scaleY(-1); }
  .c-br { bottom:6mm; right:6mm; transform:scale(-1,-1); }

  /* Content area */
  .content {
    position:absolute; inset:14mm;
    display:flex; flex-direction:column; align-items:center;
  }

  /* Header strip */
  .header { text-align:center; margin-bottom:5mm; width:100%; }
  .institution { font-size:7.5pt; letter-spacing:.25em; text-transform:uppercase; color:${ct.color}; font-weight:700; margin-bottom:1mm; }
  .cert-title { font-size:26pt; font-weight:700; color:#1a1008; letter-spacing:.04em; line-height:1; }
  .cert-subtitle { font-size:8pt; color:#666; letter-spacing:.18em; text-transform:uppercase; margin-top:1mm; }

  /* Divider */
  .divider { width:80mm; height:2px; margin:3mm auto; background:linear-gradient(to right, transparent, ${ct.color}, transparent); }
  .divider-thin { width:120mm; height:1px; margin:2mm auto; background:linear-gradient(to right, transparent, ${ct.color}60, transparent); }

  /* Main body */
  .body-area { display:flex; gap:7mm; width:100%; align-items:flex-start; margin-top:2mm; }
  .body-text { flex:1; }
  .salutation { font-size:9pt; color:#888; text-align:center; margin-bottom:2mm; font-style:italic; }
  .cert-body { font-size:11pt; line-height:1.7; color:#2a1a08; text-align:justify; }
  .cert-body strong { color:#1a1008; font-weight:700; }

  /* Student photo */
  .photo-box {
    width:28mm; flex-shrink:0; display:flex; flex-direction:column; align-items:center; gap:1.5mm;
  }
  .photo {
    width:26mm; height:32mm; object-fit:cover; border:1.5px solid ${ct.color};
    background:#f5efe3;
  }
  .photo-placeholder {
    width:26mm; height:32mm; border:1.5px solid ${ct.color}60;
    background:#f8f3ea; display:flex; align-items:center; justify-content:center;
    font-size:20pt; color:${ct.color}60;
  }
  .photo-label { font-size:6pt; color:#999; text-align:center; letter-spacing:.08em; text-transform:uppercase; }

  /* Details table */
  .details { margin-top:4mm; width:100%; }
  .details-grid { display:grid; grid-template-columns:1fr 1fr; gap:1mm 6mm; }
  .detail-row { display:flex; gap:2mm; font-size:9pt; color:#444; }
  .detail-key { font-weight:600; color:#1a1008; min-width:22mm; }
  .detail-val { color:#555; }

  /* Cert number ribbon */
  .cert-num {
    font-size:7pt; font-family:'Courier New', monospace; color:${ct.color};
    letter-spacing:.1em; text-align:center; margin-top:2mm;
    padding:1mm 4mm; border:1px solid ${ct.color}40; background:${ct.color}08;
    display:inline-block;
  }

  /* Footer area */
  .footer { display:flex; justify-content:space-between; align-items:flex-end; width:100%; margin-top:auto; padding-top:3mm; }
  .seal { width:22mm; height:22mm; border-radius:50%; border:2px solid ${ct.color}50; display:flex; align-items:center; justify-content:center; background:${ct.color}08; }
  .seal-text { font-size:5.5pt; text-align:center; color:${ct.color}; font-weight:700; letter-spacing:.06em; text-transform:uppercase; line-height:1.4; }
  .signature-block { text-align:center; }
  .sig-line { width:40mm; border-top:1.5px solid #333; margin:0 auto 1mm; }
  .sig-name { font-size:9pt; font-weight:700; color:#1a1008; }
  .sig-title { font-size:7pt; color:#666; letter-spacing:.05em; }
  .date-block { text-align:center; }
  .date-label { font-size:7pt; color:#888; text-transform:uppercase; letter-spacing:.08em; }
  .date-val { font-size:9pt; font-weight:600; color:#1a1008; }

  /* Watermark */
  .watermark {
    position:absolute; inset:0; display:flex; align-items:center; justify-content:center;
    pointer-events:none; z-index:0; overflow:hidden;
  }
  .watermark-text {
    font-size:72pt; font-weight:900; color:${ct.color}; opacity:.035;
    transform:rotate(-30deg); letter-spacing:.1em; white-space:nowrap;
  }
  .content { z-index:1; }

  @media print {
    body { print-color-adjust: exact; -webkit-print-color-adjust: exact; }
  }
</style>
</head>
<body>
<div class="page">
  <div class="bg-texture"></div>

  <!-- Watermark -->
  <div class="watermark">
    <div class="watermark-text">OFFICIAL</div>
  </div>

  <!-- Decorative borders -->
  <div class="border-outer"></div>
  <div class="border-inner"></div>

  <!-- Corner ornaments -->
  <div class="corner c-tl"><svg viewBox="0 0 60 60" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M2 2 L2 30 Q2 2 30 2 Z" fill="${ct.color}" opacity=".7"/>
    <path d="M2 2 L2 50 Q2 2 50 2" stroke="${ct.color}" stroke-width="1.5" fill="none"/>
    <circle cx="2" cy="2" r="3" fill="${ct.color}"/>
    <path d="M8 2 L8 18 Q8 8 18 8 L2 8" stroke="${ct.color}" stroke-width="1" fill="none" opacity=".5"/>
  </svg></div>
  <div class="corner c-tr"><svg viewBox="0 0 60 60" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M2 2 L2 30 Q2 2 30 2 Z" fill="${ct.color}" opacity=".7"/>
    <path d="M2 2 L2 50 Q2 2 50 2" stroke="${ct.color}" stroke-width="1.5" fill="none"/>
    <circle cx="2" cy="2" r="3" fill="${ct.color}"/>
    <path d="M8 2 L8 18 Q8 8 18 8 L2 8" stroke="${ct.color}" stroke-width="1" fill="none" opacity=".5"/>
  </svg></div>
  <div class="corner c-bl"><svg viewBox="0 0 60 60" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M2 2 L2 30 Q2 2 30 2 Z" fill="${ct.color}" opacity=".7"/>
    <path d="M2 2 L2 50 Q2 2 50 2" stroke="${ct.color}" stroke-width="1.5" fill="none"/>
    <circle cx="2" cy="2" r="3" fill="${ct.color}"/>
    <path d="M8 2 L8 18 Q8 8 18 8 L2 8" stroke="${ct.color}" stroke-width="1" fill="none" opacity=".5"/>
  </svg></div>
  <div class="corner c-br"><svg viewBox="0 0 60 60" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M2 2 L2 30 Q2 2 30 2 Z" fill="${ct.color}" opacity=".7"/>
    <path d="M2 2 L2 50 Q2 2 50 2" stroke="${ct.color}" stroke-width="1.5" fill="none"/>
    <circle cx="2" cy="2" r="3" fill="${ct.color}"/>
    <path d="M8 2 L8 18 Q8 8 18 8 L2 8" stroke="${ct.color}" stroke-width="1" fill="none" opacity=".5"/>
  </svg></div>

  <!-- Main content -->
  <div class="content">
    <!-- Header -->
    <div class="header">
      <div class="institution">Government College of Technology &amp; Sciences</div>
      <div class="cert-title">${ct.label}</div>
      <div class="cert-subtitle">Issued with authority · Academic Year ${new Date().getFullYear()}-${new Date().getFullYear()+1}</div>
    </div>
    <div class="divider"></div>

    <!-- Body -->
    <div class="body-area">
      <div class="body-text">
        <div class="salutation">To Whom It May Concern</div>
        <div class="cert-body">${bodyText}</div>
        <div class="divider-thin" style="margin-top:4mm;"></div>
        <div class="details">
          <div class="details-grid">
            <div class="detail-row"><span class="detail-key">Student Name</span><span class="detail-val">${studentName}</span></div>
            <div class="detail-row"><span class="detail-key">Roll Number</span><span class="detail-val">${rollNo}</span></div>
            <div class="detail-row"><span class="detail-key">Programme</span><span class="detail-val">${programName}</span></div>
            <div class="detail-row"><span class="detail-key">Department</span><span class="detail-val">${deptName}</span></div>
            <div class="detail-row"><span class="detail-key">Batch</span><span class="detail-val">${batch}</span></div>
            <div class="detail-row"><span class="detail-key">Semester</span><span class="detail-val">${semester}</span></div>
          </div>
        </div>
        <div style="text-align:center;margin-top:3mm;">
          <div class="cert-num">Ref. No: ${requestNumber || 'CERT-' + new Date().getFullYear() + '-XXXX'}</div>
        </div>
      </div>
      <!-- Photo -->
      <div class="photo-box">
        ${photo
          ? `<img src="${photo}" class="photo" alt="Student Photo"/>`
          : `<div class="photo-placeholder">👤</div>`}
        <div class="photo-label">Student Photo</div>
      </div>
    </div>

    <!-- Footer -->
    <div class="footer">
      <div class="date-block">
        <div class="date-label">Date of Issue</div>
        <div class="date-val">${issueDate}</div>
      </div>
      <div class="seal">
        <div class="seal-text">OFFICIAL<br/>SEAL</div>
      </div>
      <div class="signature-block">
        <div class="sig-line"></div>
        <div class="sig-name">${hodName}</div>
        <div class="sig-title">Head of Department / Registrar</div>
      </div>
    </div>
  </div>
</div>
</body>
</html>`;
}

/* ─── Certificate preview modal ──────────────────────────────────────────── */
function CertificatePreviewModal({ certId, onClose }) {
  const [certData, setCertData] = useState(null);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState('');
  const iframeRef = useRef(null);

  useEffect(() => {
    api.get(`/certificates/${certId}/data`)
      .then(r => setCertData(r.data.data))
      .catch(e => setError(e.response?.data?.message || 'Failed to load certificate data'))
      .finally(() => setLoading(false));
  }, [certId]);

  const htmlContent = certData ? generateCertificateHTML(certData) : '';

  const handlePrint = () => {
    if (!iframeRef.current) return;
    iframeRef.current.contentWindow.focus();
    iframeRef.current.contentWindow.print();
  };

  const handleDownload = () => {
    const blob = new Blob([htmlContent], { type: 'text/html' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = `${certData?.requestNumber || 'certificate'}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,.75)', zIndex:1100,
                  display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', padding:16 }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{ background:'var(--bg-card)', borderRadius:'var(--r-xl)', width:'100%', maxWidth:960,
                    maxHeight:'92vh', display:'flex', flexDirection:'column',
                    boxShadow:'0 32px 80px rgba(0,0,0,.5)', border:'1px solid var(--border-medium)' }}>

        {/* Modal header */}
        <div style={{ padding:'16px 20px', borderBottom:'1px solid var(--border-light)',
                      display:'flex', alignItems:'center', justifyContent:'space-between' }}>
          <div>
            <div style={{ fontWeight:800, fontSize:15, color:'var(--text-primary)' }}>
              📜 Certificate Preview
            </div>
            {certData && (
              <div style={{ fontSize:11.5, color:'var(--text-tertiary)', marginTop:2 }}>
                {CERT_TYPES[certData.certType]?.label} · {certData.requestNumber}
              </div>
            )}
          </div>
          <div style={{ display:'flex', gap:8 }}>
            {certData && (
              <>
                <button className="btn btn-outline btn-sm" onClick={handleDownload}>
                  ⬇ Download HTML
                </button>
                <button className="btn btn-primary btn-sm" onClick={handlePrint}>
                  🖨 Print / Save PDF
                </button>
              </>
            )}
            <button className="btn btn-ghost btn-sm" onClick={onClose}>✕</button>
          </div>
        </div>

        {/* Preview area */}
        <div style={{ flex:1, overflow:'auto', padding:16, background:'#374151',
                      display:'flex', alignItems:'flex-start', justifyContent:'center' }}>
          {loading ? (
            <div style={{ padding:60, textAlign:'center', color:'#9ca3af' }}>
              <div className="spinner" style={{ margin:'0 auto 14px', borderColor:'#4b5563', borderTopColor:'#9ca3af' }}/>
              Loading certificate…
            </div>
          ) : error ? (
            <div style={{ padding:40, textAlign:'center', color:'#f87171', background:'#1f2937',
                          borderRadius:8, maxWidth:400 }}>
              <div style={{ fontSize:32, marginBottom:12 }}>⚠️</div>
              <div style={{ fontWeight:700, marginBottom:6 }}>Cannot Generate Certificate</div>
              <div style={{ fontSize:13 }}>{error}</div>
            </div>
          ) : (
            <div style={{ position:'relative', width:'100%', maxWidth:820 }}>
              <div style={{ fontSize:11, color:'#9ca3af', textAlign:'center', marginBottom:8 }}>
                A4 Landscape Preview — use Print to save as PDF
              </div>
              <iframe
                ref={iframeRef}
                srcDoc={htmlContent}
                style={{ width:'100%', height:600, border:'none', borderRadius:4,
                         boxShadow:'0 8px 32px rgba(0,0,0,.4)' }}
                title="Certificate Preview"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ─── Admin update modal ─────────────────────────────────────────────────── */
function AdminUpdateModal({ req, onClose, onDone }) {
  const [status,    setStatus]    = useState(req.status);
  const [remarks,   setRemarks]   = useState(req.adminRemarks || '');
  const [readyDate, setReadyDate] = useState(req.readyDate || '');
  const [saving,    setSaving]    = useState(false);
  const [previewId, setPreviewId] = useState(null);

  const isApproving = status === 'READY' || status === 'PROCESSING';
  const isRejecting = status === 'REJECTED';

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.put(`/certificates/${req.id}/status`, {
        status,
        adminRemarks: remarks,
        readyDate: readyDate || null,
      });
      onDone();
    } catch(e) {
      alert(e.response?.data?.message || 'Save failed');
    } finally { setSaving(false); }
  };

  const ct = CERT_TYPES[req.certType] || { label: req.certType, icon: '📄', color: '#0f766e' };

  return (
    <>
      <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,.55)', zIndex:1000,
                    display:'flex', alignItems:'center', justifyContent:'center', padding:16 }}
        onClick={e => e.target === e.currentTarget && onClose()}>
        <div style={{ background:'var(--bg-card)', borderRadius:'var(--r-xl)', width:'100%', maxWidth:460,
                      boxShadow:'var(--shadow-xl)', border:'1px solid var(--border-medium)', overflow:'hidden' }}>

          {/* Header */}
          <div style={{ padding:'18px 22px 14px', borderBottom:'1px solid var(--border-light)',
                        background:`${ct.color}08` }}>
            <div style={{ display:'flex', gap:10, alignItems:'center' }}>
              <span style={{ fontSize:22 }}>{ct.icon}</span>
              <div>
                <div style={{ fontWeight:800, fontSize:15, color:'var(--text-primary)' }}>{ct.label}</div>
                <div style={{ fontSize:11.5, color:'var(--text-tertiary)', marginTop:1 }}>
                  {req.requestNumber} · {req.student?.name}
                </div>
              </div>
            </div>
          </div>

          <div style={{ padding:'18px 22px' }}>
            {/* Student quick info */}
            <div style={{ padding:'10px 12px', background:'var(--bg-inset)', borderRadius:'var(--r-md)',
                          marginBottom:16, fontSize:12.5 }}>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'4px 16px', color:'var(--text-secondary)' }}>
                <span>👤 {req.student?.name}</span>
                <span>📧 {req.student?.email}</span>
                <span>📋 Copies: {req.copiesRequired}</span>
                {req.purpose && <span style={{ gridColumn:'1/-1' }}>🎯 {req.purpose}</span>}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Update Status</label>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:6 }}>
                {Object.entries(STATUS).map(([k, v]) => (
                  <button key={k} onClick={() => setStatus(k)} style={{
                    padding:'8px 10px', border:`2px solid ${status===k ? v.color : 'var(--border-light)'}`,
                    borderRadius:'var(--r-md)', cursor:'pointer', fontFamily:'inherit',
                    background: status===k ? `${v.color}18` : 'var(--bg-inset)',
                    color: status===k ? v.color : 'var(--text-secondary)',
                    fontSize:12, fontWeight: status===k ? 700 : 500,
                    display:'flex', alignItems:'center', gap:6, transition:'all .15s',
                  }}>
                    <span>{v.icon}</span> {v.label}
                  </button>
                ))}
              </div>
            </div>

            {(isApproving) && (
              <div className="form-group">
                <label className="form-label">Ready for Collection Date</label>
                <input type="date" className="form-control" value={readyDate}
                  onChange={e => setReadyDate(e.target.value)}
                  min={new Date().toISOString().slice(0,10)} />
              </div>
            )}

            <div className="form-group">
              <label className="form-label">{isRejecting ? 'Rejection Reason *' : 'Admin Remarks'}</label>
              <textarea className="form-control" rows={3} value={remarks}
                onChange={e => setRemarks(e.target.value)}
                placeholder={isRejecting ? 'Provide reason for rejection…' : 'Any notes for the student…'}
                style={{ resize:'vertical' }}/>
            </div>

            <div style={{ display:'flex', gap:8, marginTop:4 }}>
              <button className="btn btn-primary" onClick={handleSave}
                disabled={saving || (isRejecting && !remarks.trim())}
                style={{ background: isRejecting ? 'var(--danger)' : undefined }}>
                {saving ? '…' : isRejecting ? '❌ Reject' : isApproving ? '✅ Approve & Notify' : '💾 Update'}
              </button>
              {(status === 'READY' || status === 'DELIVERED') && (
                <button className="btn btn-outline btn-sm" onClick={() => setPreviewId(req.id)}>
                  👁 Preview Certificate
                </button>
              )}
              <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
            </div>
          </div>
        </div>
      </div>
      {previewId && <CertificatePreviewModal certId={previewId} onClose={() => setPreviewId(null)} />}
    </>
  );
}

/* ─── Status timeline ────────────────────────────────────────────────────── */
function StatusTimeline({ status }) {
  const steps = ['PENDING','PROCESSING','READY','DELIVERED'];
  const idx   = steps.indexOf(status);
  const isRej = status === 'REJECTED';
  return (
    <div style={{ display:'flex', alignItems:'center', margin:'10px 0 2px' }}>
      {steps.map((s, i) => {
        const done = !isRej && idx >= i;
        const curr = !isRej && idx === i;
        return (
          <React.Fragment key={s}>
            <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:3 }}>
              <div style={{
                width:24, height:24, borderRadius:'50%',
                background: done ? 'var(--accent)' : 'var(--bg-muted)',
                border:`2px solid ${done ? 'var(--accent)' : 'var(--border-medium)'}`,
                display:'flex', alignItems:'center', justifyContent:'center',
                fontSize:9.5, color: done ? '#fff' : 'var(--text-tertiary)', fontWeight:700,
                boxShadow: curr ? '0 0 0 3px var(--accent-ring)' : 'none',
                transition:'all .2s',
              }}>{done ? '✓' : i+1}</div>
              <div style={{ fontSize:8.5, color: done ? 'var(--accent-dark)' : 'var(--text-tertiary)',
                            fontWeight: curr ? 700 : 500, textAlign:'center', maxWidth:50, lineHeight:1.2 }}>
                {STATUS[s]?.label}
              </div>
            </div>
            {i < steps.length - 1 && (
              <div style={{ flex:1, height:2, margin:'0 2px 14px',
                            background: !isRej && idx > i ? 'var(--accent)' : 'var(--border-medium)',
                            transition:'background .3s' }}/>
            )}
          </React.Fragment>
        );
      })}
      {isRej && (
        <div style={{ marginLeft:'auto', display:'flex', alignItems:'center', gap:6,
                      padding:'3px 10px', borderRadius:20, background:'#fee2e2',
                      color:'#dc2626', fontSize:11.5, fontWeight:700 }}>
          ❌ Rejected
        </div>
      )}
    </div>
  );
}

/* ─── Main Certificates page ─────────────────────────────────────────────── */
export default function Certificates() {
  const { user }   = useAuth();
  const isManager  = ['ADMIN','HOD'].includes(user?.role);

  const [requests,     setRequests]     = useState([]);
  const [stats,        setStats]        = useState(null);
  const [loading,      setLoading]      = useState(true);
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [showForm,     setShowForm]     = useState(false);
  const [editing,      setEditing]      = useState(null);
  const [previewId,    setPreviewId]    = useState(null);
  const [msg,          setMsg]          = useState({ type:'', text:'' });
  const [submitting,   setSubmitting]   = useState(false);
  const [search,       setSearch]       = useState('');
  const [form,         setForm]         = useState({ certType:'BONAFIDE', purpose:'', copiesRequired:1 });

  const load = useCallback(() => {
    const reqs = [api.get(`/certificates${filterStatus !== 'ALL' ? `?status=${filterStatus}` : ''}`)];
    if (isManager) reqs.push(api.get('/certificates/stats'));
    Promise.allSettled(reqs).then(([rR, sR]) => {
      setRequests(rR.status === 'fulfilled' ? rR.value.data.data || [] : []);
      if (sR) setStats(sR.status === 'fulfilled' ? sR.value.data.data : null);
    }).finally(() => setLoading(false));
  }, [filterStatus, isManager]);

  useEffect(() => { setLoading(true); load(); }, [load]);

  const handleSubmit = async () => {
    if (!form.certType) return;
    setSubmitting(true);
    try {
      await api.post('/certificates', { ...form, copiesRequired: Number(form.copiesRequired) });
      setMsg({ type:'success', text:'✅ Request submitted! You\'ll be notified when your certificate is ready.' });
      setShowForm(false);
      setForm({ certType:'BONAFIDE', purpose:'', copiesRequired:1 });
      load();
    } catch(e) {
      setMsg({ type:'error', text: e.response?.data?.message || 'Failed to submit request.' });
    } finally { setSubmitting(false); }
  };

  const filtered = requests.filter(r =>
    !search || r.student?.name?.toLowerCase().includes(search.toLowerCase()) ||
    r.requestNumber?.toLowerCase().includes(search.toLowerCase())
  );

  /* ── Stats bar ── */
  const statsItems = stats ? [
    { icon:'📋', label:'Total',      value:stats.total      || 0, color:'var(--accent)' },
    { icon:'⏳', label:'Pending',    value:stats.pending    || 0, color:'#d97706' },
    { icon:'⚙️', label:'Processing', value:stats.processing || 0, color:'#0369a1' },
    { icon:'✅', label:'Ready',      value:stats.ready      || 0, color:'#059669' },
    { icon:'📦', label:'Delivered',  value:stats.delivered  || 0, color:'#6b7280' },
    { icon:'❌', label:'Rejected',   value:stats.rejected   || 0, color:'#dc2626' },
  ] : [];

  return (
    <div className="animate-fade-up">

      {/* ── Page header ── */}
      <div className="page-header">
        <div className="page-title-group">
          <h1 className="page-title">Certificates</h1>
          <p className="page-subtitle">
            {isManager
              ? 'Review and approve student certificate requests'
              : 'Request official certificates from the college office'}
          </p>
        </div>
        {!isManager && (
          <button className="btn btn-primary" onClick={() => setShowForm(s => !s)}>
            {showForm ? '✕ Cancel' : '+ Request Certificate'}
          </button>
        )}
      </div>

      {/* ── Alert ── */}
      {msg.text && (
        <div className={`alert ${msg.type === 'success' ? 'alert-success' : 'alert-error'}`}
          style={{ marginBottom:16, display:'flex', justifyContent:'space-between', alignItems:'center' }}>
          <span>{msg.text}</span>
          <button onClick={() => setMsg({ type:'', text:'' })}
            style={{ background:'none', border:'none', cursor:'pointer', color:'inherit', fontSize:16 }}>✕</button>
        </div>
      )}

      {/* ── Manager stats ── */}
      {isManager && stats && (
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(110px,1fr))', gap:10, marginBottom:20 }}>
          {statsItems.map(s => (
            <div key={s.label} className="card" style={{ padding:'14px 12px', textAlign:'center',
                                                          borderTop:`3px solid ${s.color}` }}>
              <div style={{ fontSize:20, marginBottom:6 }}>{s.icon}</div>
              <div style={{ fontSize:26, fontWeight:900, color:s.color,
                            fontFamily:'JetBrains Mono,monospace', lineHeight:1 }}>{s.value}</div>
              <div style={{ fontSize:10.5, color:'var(--text-tertiary)', marginTop:5,
                            fontWeight:600, textTransform:'uppercase', letterSpacing:'.06em' }}>{s.label}</div>
            </div>
          ))}
        </div>
      )}

      {/* ── Student: request form ── */}
      {!isManager && showForm && (
        <div className="card animate-fade-up" style={{ marginBottom:20, borderLeft:'3px solid var(--accent)', overflow:'hidden' }}>
          {/* Form header */}
          <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:16 }}>
            <div style={{ width:36, height:36, borderRadius:'var(--r-md)', background:'var(--accent-subtle)',
                          display:'flex', alignItems:'center', justifyContent:'center', fontSize:18 }}>📄</div>
            <div>
              <div style={{ fontWeight:700, fontSize:15, color:'var(--text-primary)' }}>New Certificate Request</div>
              <div style={{ fontSize:11.5, color:'var(--text-tertiary)' }}>Select the type and provide your purpose</div>
            </div>
          </div>

          {/* Certificate type grid */}
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(160px,1fr))', gap:8, marginBottom:16 }}>
            {Object.entries(CERT_TYPES).map(([k, v]) => (
              <div key={k} onClick={() => setForm(p => ({ ...p, certType:k }))}
                style={{
                  padding:'12px', borderRadius:'var(--r-lg)',
                  border:`2px solid ${form.certType===k ? v.color : 'var(--border-light)'}`,
                  cursor:'pointer',
                  background: form.certType===k ? `${v.color}10` : 'var(--bg-inset)',
                  transition:'all .15s',
                  position:'relative', overflow:'hidden',
                }}>
                {form.certType===k && (
                  <div style={{ position:'absolute', top:6, right:6, width:16, height:16, borderRadius:'50%',
                                background:v.color, color:'#fff', fontSize:9, display:'flex',
                                alignItems:'center', justifyContent:'center', fontWeight:700 }}>✓</div>
                )}
                <div style={{ fontSize:22, marginBottom:5 }}>{v.icon}</div>
                <div style={{ fontWeight:700, fontSize:11.5, color: form.certType===k ? v.color : 'var(--text-primary)',
                              lineHeight:1.3, marginBottom:3 }}>{v.label}</div>
                <div style={{ fontSize:10, color:'var(--text-tertiary)', lineHeight:1.4 }}>{v.desc}</div>
                <div style={{ fontSize:10, color:v.color, marginTop:5, fontWeight:600 }}>~{v.days} working days</div>
              </div>
            ))}
          </div>

          {/* Purpose + copies row */}
          <div style={{ display:'grid', gridTemplateColumns:'1fr 160px', gap:12, marginBottom:14 }}>
            <div className="form-group" style={{ marginBottom:0 }}>
              <label className="form-label">Purpose <span style={{ color:'var(--danger)' }}>*</span></label>
              <input className="form-control" value={form.purpose}
                onChange={e => setForm(p => ({ ...p, purpose:e.target.value }))}
                placeholder="e.g. Bank loan, Visa application, Job application…" />
            </div>
            <div className="form-group" style={{ marginBottom:0 }}>
              <label className="form-label">Copies Required</label>
              <select className="form-control" value={form.copiesRequired}
                onChange={e => setForm(p => ({ ...p, copiesRequired:Number(e.target.value) }))}>
                {[1,2,3,4,5].map(n => <option key={n} value={n}>{n} {n===1?'copy':'copies'}</option>)}
              </select>
            </div>
          </div>

          {/* Info note */}
          <div style={{ padding:'10px 14px', background:'var(--accent-subtle)', border:'1px solid var(--accent-ring)',
                        borderRadius:'var(--r-md)', fontSize:12, color:'var(--accent-dark)', marginBottom:14,
                        display:'flex', gap:8, alignItems:'flex-start' }}>
            <span style={{ marginTop:1 }}>ℹ️</span>
            <span>Your request will be reviewed within {CERT_TYPES[form.certType]?.days} working days.
              You'll receive a notification when your certificate is ready. Make sure to upload a profile
              photo for best results — it will appear on the certificate.</span>
          </div>

          <div style={{ display:'flex', gap:8 }}>
            <button className="btn btn-primary" onClick={handleSubmit}
              disabled={submitting || !form.purpose.trim()}>
              {submitting ? '…Submitting' : '📤 Submit Request'}
            </button>
            <button className="btn btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
          </div>
        </div>
      )}

      {/* ── Filters ── */}
      <div style={{ display:'flex', gap:8, marginBottom:16, flexWrap:'wrap', alignItems:'center' }}>
        <div style={{ display:'flex', gap:4, flexWrap:'wrap', flex:1 }}>
          {['ALL', ...Object.keys(STATUS)].map(s => (
            <button key={s} onClick={() => setFilterStatus(s)} style={{
              padding:'5px 13px', borderRadius:20, border:'1.5px solid',
              fontSize:11.5, fontWeight:600, cursor:'pointer', fontFamily:'inherit', transition:'all .15s',
              background: filterStatus===s ? 'var(--accent)' : 'transparent',
              color: filterStatus===s ? '#fff' : 'var(--text-secondary)',
              borderColor: filterStatus===s ? 'var(--accent)' : 'var(--border-medium)',
            }}>
              {s === 'ALL' ? 'All' : `${STATUS[s].icon} ${STATUS[s].label}`}
              {stats && s !== 'ALL' && stats[s.toLowerCase()] > 0 && (
                <span style={{ marginLeft:5, background: filterStatus===s ? 'rgba(255,255,255,.3)' : 'var(--bg-muted)',
                                borderRadius:10, padding:'0 5px', fontSize:10 }}>
                  {stats[s.toLowerCase()]}
                </span>
              )}
            </button>
          ))}
        </div>
        {isManager && (
          <input className="form-control" value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="🔍 Search student or ref…"
            style={{ width:200, height:34, fontSize:12.5 }} />
        )}
      </div>

      {/* ── Request list ── */}
      {loading ? (
        <div className="card" style={{ textAlign:'center', padding:60 }}>
          <div className="spinner" style={{ margin:'0 auto 14px' }} />
          <div style={{ color:'var(--text-tertiary)', fontSize:13 }}>Loading requests…</div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="es-icon">📜</div>
            <h3>{search ? 'No matching requests' : 'No certificate requests'}</h3>
            <p>{isManager
              ? 'No requests found for the selected filter.'
              : 'Click "+ Request Certificate" above to apply for a certificate.'}</p>
          </div>
        </div>
      ) : (
        <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
          {filtered.map(r => {
            const ct = CERT_TYPES[r.certType] || { label:r.certType, icon:'📄', color:'#0f766e' };
            const sc = STATUS[r.status]       || STATUS.PENDING;
            const canDownload = r.status === 'READY' || r.status === 'DELIVERED';

            return (
              <div key={r.id} className="card animate-fade-up"
                style={{ padding:'16px 20px', borderLeft:`4px solid ${ct.color}`,
                         transition:'box-shadow .2s' }}
                onMouseEnter={e => e.currentTarget.style.boxShadow = 'var(--shadow-md)'}
                onMouseLeave={e => e.currentTarget.style.boxShadow = ''}>

                <div style={{ display:'flex', justifyContent:'space-between',
                              alignItems:'flex-start', flexWrap:'wrap', gap:12 }}>

                  {/* Left: info */}
                  <div style={{ flex:1, minWidth:220 }}>
                    {/* Title row */}
                    <div style={{ display:'flex', gap:8, alignItems:'center', marginBottom:6, flexWrap:'wrap' }}>
                      <span style={{ fontSize:20 }}>{ct.icon}</span>
                      <div style={{ fontWeight:800, fontSize:14.5, color:ct.color }}>{ct.label}</div>
                      <span style={{ fontFamily:'JetBrains Mono,monospace', fontSize:10.5,
                                     color:'var(--text-tertiary)', background:'var(--bg-inset)',
                                     padding:'1px 7px', borderRadius:4, border:'1px solid var(--border-light)' }}>
                        {r.requestNumber}
                      </span>
                    </div>

                    {/* Manager: show student info */}
                    {isManager && (
                      <div style={{ fontSize:13, color:'var(--text-secondary)', marginBottom:5,
                                    fontWeight:600, display:'flex', gap:6, alignItems:'center' }}>
                        <span>👤</span>
                        <span>{r.student?.name}</span>
                        <span style={{ color:'var(--text-tertiary)', fontWeight:400, fontSize:12 }}>
                          {r.student?.email}
                        </span>
                      </div>
                    )}

                    {/* Meta row */}
                    <div style={{ fontSize:11.5, color:'var(--text-tertiary)',
                                  display:'flex', gap:14, flexWrap:'wrap', marginBottom:4 }}>
                      <span>📅 Applied {fmtDate(r.createdAt)}</span>
                      <span>📄 {r.copiesRequired} {r.copiesRequired===1?'copy':'copies'}</span>
                      {r.purpose && <span style={{ color:'var(--text-secondary)' }}>🎯 {r.purpose}</span>}
                    </div>

                    {/* Student: timeline */}
                    {!isManager && <StatusTimeline status={r.status} />}

                    {/* Ready date */}
                    {r.readyDate && canDownload && (
                      <div style={{ marginTop:6, fontSize:12, color:'#059669', fontWeight:600,
                                    display:'flex', gap:6, alignItems:'center' }}>
                        <span>✅</span>
                        <span>Ready from {fmtDate(r.readyDate)}</span>
                      </div>
                    )}

                    {/* Admin remarks */}
                    {r.adminRemarks && (
                      <div style={{ marginTop:8, padding:'8px 12px', background:'var(--bg-inset)',
                                    borderRadius:'var(--r-sm)', fontSize:12, color:'var(--text-secondary)',
                                    borderLeft:`3px solid ${sc.color}` }}>
                        <strong>Office note:</strong> {r.adminRemarks}
                      </div>
                    )}
                  </div>

                  {/* Right: status + actions */}
                  <div style={{ display:'flex', flexDirection:'column', gap:8, alignItems:'flex-end',
                                flexShrink:0 }}>
                    <span style={{ padding:'5px 14px', borderRadius:20, fontSize:12, fontWeight:700,
                                   background:sc.bg, color:sc.color, border:`1px solid ${sc.color}40`,
                                   display:'flex', gap:5, alignItems:'center' }}>
                      {sc.icon} {sc.label}
                    </span>

                    <div style={{ display:'flex', gap:6, flexWrap:'wrap', justifyContent:'flex-end' }}>
                      {/* Download/preview button */}
                      {canDownload && (
                        <button className="btn btn-primary btn-sm"
                          onClick={() => setPreviewId(r.id)}
                          style={{ background: ct.color, borderColor: ct.color,
                                   display:'flex', alignItems:'center', gap:5 }}>
                          📜 View Certificate
                        </button>
                      )}

                      {/* Admin: update button */}
                      {isManager && (
                        <button className="btn btn-outline btn-sm" onClick={() => setEditing(r)}>
                          ✏️ Update
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── Modals ── */}
      {editing   && <AdminUpdateModal req={editing}   onClose={() => setEditing(null)}   onDone={() => { setEditing(null); load(); }} />}
      {previewId && <CertificatePreviewModal certId={previewId} onClose={() => setPreviewId(null)} />}

      <style>{`
        @keyframes fadeUp {
          from { opacity:0; transform:translateY(12px); }
          to   { opacity:1; transform:translateY(0); }
        }
      `}</style>
    </div>
  );
}
