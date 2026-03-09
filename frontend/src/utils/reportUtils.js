/**
 * reportUtils.js  —  Zero-dependency report helpers.
 *
 * PDF  → opens a styled print window (browser Save-as-PDF)
 * Excel→ downloads a .csv Blob (opens natively in Excel / Google Sheets)
 * Receipt → opens a styled print window for a single fee receipt
 *
 * No npm packages needed — works in any modern browser.
 */

// ─── helpers ─────────────────────────────────────────────────────────────────

function fmtDate(d) {
  if (!d) return '—';
  try { return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }); }
  catch { return String(d); }
}

function fmtAmount(n) {
  return '₹ ' + Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 });
}

function openPrint(html) {
  const win = window.open('', '_blank', 'width=860,height=720,scrollbars=yes');
  if (!win) { alert('Please allow pop-ups to download the PDF.'); return; }
  win.document.write(html);
  win.document.close();
  win.focus();
  setTimeout(() => { win.print(); }, 600);
}

function downloadCSVBlob(filename, headers, rows) {
  const esc = v => {
    const s = String(v ?? '');
    return (s.includes(',') || s.includes('"') || s.includes('\n'))
      ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [headers.map(esc).join(','), ...rows.map(r => r.map(esc).join(','))];
  const blob  = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url   = URL.createObjectURL(blob);
  const a     = document.createElement('a');
  a.href = url; a.download = filename; document.body.appendChild(a);
  a.click(); document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ─── shared CSS for print windows ────────────────────────────────────────────
const BASE_CSS = `
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Segoe UI', Arial, sans-serif; background: #fff; color: #1a1a1a; padding: 36px 40px; }
  h1  { font-size: 22px; font-weight: 800; color: #0f766e; margin-bottom: 2px; }
  h2  { font-size: 14px; font-weight: 600; color: #0f766e; margin: 20px 0 8px; text-transform: uppercase; letter-spacing: .06em; }
  p   { font-size: 12.5px; color: #555; }
  .header-bar { background: #0f766e; color: #fff; padding: 16px 20px; border-radius: 8px; margin-bottom: 20px; }
  .header-bar h1 { color: #fff; font-size: 20px; }
  .header-bar p  { color: rgba(255,255,255,.75); font-size: 12px; margin-top: 3px; }
  .meta-grid { display: grid; grid-template-columns: repeat(3,1fr); gap: 10px; margin-bottom: 20px; }
  .meta-box  { background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 6px; padding: 10px 14px; }
  .meta-box .label { font-size: 10px; font-weight: 700; color: #047857; text-transform: uppercase; letter-spacing: .06em; margin-bottom: 3px; }
  .meta-box .value { font-size: 14px; font-weight: 600; color: #1a1a1a; }
  table  { width: 100%; border-collapse: collapse; margin-top: 6px; font-size: 12.5px; }
  thead  { background: #0f766e; color: #fff; }
  thead th { padding: 9px 12px; text-align: left; font-size: 11px; text-transform: uppercase; letter-spacing: .06em; font-weight: 700; }
  tbody tr:nth-child(even) td { background: #f8f7f4; }
  tbody td { padding: 9px 12px; border-bottom: 1px solid #e5e7eb; vertical-align: middle; }
  .ok   { color: #059669; font-weight: 700; }
  .warn { color: #b45309; font-weight: 700; }
  .bad  { color: #dc2626; font-weight: 700; }
  .footer { margin-top: 24px; padding-top: 12px; border-top: 1px solid #e5e7eb; font-size: 10.5px; color: #aaa; text-align: right; }
  .badge { display: inline-block; padding: 2px 8px; border-radius: 20px; font-size: 10.5px; font-weight: 600; }
  .badge-ok   { background: #d1fae5; color: #065f46; }
  .badge-warn { background: #fef3c7; color: #92400e; }
  .badge-bad  { background: #fee2e2; color: #991b1b; }
  .summary-row { display: flex; gap: 12px; margin-bottom: 18px; }
  .summary-card { flex: 1; border: 1px solid #e5e7eb; border-radius: 6px; padding: 10px 14px; text-align: center; }
  .summary-card .num { font-size: 22px; font-weight: 800; }
  .summary-card .lbl { font-size: 10px; text-transform: uppercase; letter-spacing: .06em; color: #888; margin-top: 2px; }
  @media print {
    body { padding: 20px; }
    button { display: none !important; }
  }
`;

// ═════════════════════════════════════════════════════════════════════════════
//  ATTENDANCE REPORT  —  PDF (print window)
// ═════════════════════════════════════════════════════════════════════════════
/**
 * @param {object} opts
 *   studentName, rollNumber, program, semester, periodLabel, period, stats[]
 *   stats[]: { subjectName, subjectCode, totalClasses, presentCount, percentage }
 */
export function downloadAttendancePDF(opts) {
  const { studentName = 'Student', rollNumber = '—', program = '—',
          semester = '—', periodLabel = 'All Time', stats = [] } = opts;

  const avg      = stats.length ? (stats.reduce((s, a) => s + a.percentage, 0) / stats.length).toFixed(1) : 0;
  const above75  = stats.filter(s => s.percentage >= 75).length;
  const below75  = stats.filter(s => s.percentage <  75).length;
  const totalCls = stats.reduce((s, a) => s + (a.totalClasses || 0), 0);

  const pctClass = p => p >= 75 ? 'ok' : p >= 60 ? 'warn' : 'bad';
  const badgeCls = p => p >= 75 ? 'badge-ok' : p >= 60 ? 'badge-warn' : 'badge-bad';
  const statusTxt = p => p >= 75 ? 'Good' : p >= 60 ? 'Low' : 'Critical';

  const rows = stats.map((s, i) => {
    const shortfall = s.percentage < 75
      ? Math.max(0, Math.ceil((0.75 * s.totalClasses - s.presentCount) / 0.25))
      : 0;
    return `
      <tr>
        <td>${i + 1}</td>
        <td style="font-weight:600">${s.subjectName}</td>
        <td style="font-family:monospace;font-size:11px">${s.subjectCode}</td>
        <td style="text-align:center">${s.totalClasses}</td>
        <td style="text-align:center;color:#059669;font-weight:600">${s.presentCount}</td>
        <td style="text-align:center;color:#dc2626">${s.totalClasses - s.presentCount}</td>
        <td style="text-align:center" class="${pctClass(s.percentage)}">${s.percentage.toFixed(1)}%</td>
        <td style="text-align:center"><span class="badge ${badgeCls(s.percentage)}">${statusTxt(s.percentage)}</span></td>
        <td style="font-size:11px;color:#666">${shortfall > 0 ? `Need ${shortfall} more` : '✓ OK'}</td>
      </tr>`;
  }).join('');

  const html = `<!DOCTYPE html><html><head>
    <meta charset="utf-8"><title>Attendance Report — ${studentName}</title>
    <style>${BASE_CSS}</style>
  </head><body>
    <div class="header-bar">
      <h1>EduPortal — Attendance Report</h1>
      <p>${periodLabel} &nbsp;·&nbsp; Generated: ${new Date().toLocaleString('en-IN')}</p>
    </div>

    <div class="meta-grid">
      <div class="meta-box"><div class="label">Student</div><div class="value">${studentName}</div></div>
      <div class="meta-box"><div class="label">Roll No</div><div class="value">${rollNumber}</div></div>
      <div class="meta-box"><div class="label">Program / Semester</div><div class="value">${program} · Sem ${semester}</div></div>
    </div>

    <div class="summary-row">
      <div class="summary-card">
        <div class="num" style="color:#0f766e">${stats.length}</div>
        <div class="lbl">Subjects</div>
      </div>
      <div class="summary-card">
        <div class="num" style="color:${Number(avg)>=75?'#059669':Number(avg)>=60?'#b45309':'#dc2626'}">${avg}%</div>
        <div class="lbl">Avg Attendance</div>
      </div>
      <div class="summary-card">
        <div class="num" style="color:#059669">${above75}</div>
        <div class="lbl">Above 75%</div>
      </div>
      <div class="summary-card">
        <div class="num" style="color:${below75>0?'#dc2626':'#059669'}">${below75}</div>
        <div class="lbl">Below 75%</div>
      </div>
      <div class="summary-card">
        <div class="num" style="color:#0369a1">${totalCls}</div>
        <div class="lbl">Total Classes</div>
      </div>
    </div>

    <h2>Subject-wise Attendance</h2>
    <table>
      <thead><tr>
        <th>#</th><th>Subject</th><th>Code</th>
        <th style="text-align:center">Total</th>
        <th style="text-align:center">Present</th>
        <th style="text-align:center">Absent</th>
        <th style="text-align:center">%</th>
        <th style="text-align:center">Status</th>
        <th>Remarks</th>
      </tr></thead>
      <tbody>${rows}</tbody>
    </table>

    ${below75 > 0 ? `<div style="margin-top:16px;padding:10px 14px;background:#fef3c7;border:1px solid #fde68a;border-radius:6px;font-size:12px;color:#92400e;font-weight:600">
      ⚠  ${below75} subject(s) below 75% threshold — please contact your HOD immediately.
    </div>` : ''}

    <div class="footer">
      EduPortal — College Management System &nbsp;·&nbsp; ${new Date().toLocaleDateString('en-IN')}
    </div>
  </body></html>`;

  openPrint(html);
}

// ═════════════════════════════════════════════════════════════════════════════
//  ATTENDANCE REPORT  —  Excel / CSV
// ═════════════════════════════════════════════════════════════════════════════
export function downloadAttendanceExcel(opts) {
  const { studentName = 'Student', rollNumber = '—', program = '—',
          semester = '—', periodLabel = 'All Time', stats = [], period = 'all' } = opts;

  const headers = [
    '#', 'Subject Name', 'Subject Code', 'Total Classes',
    'Present', 'Absent', 'Attendance %', 'Status', 'Remarks',
  ];

  const rows = stats.map((s, i) => {
    const absent    = s.totalClasses - s.presentCount;
    const status    = s.percentage >= 75 ? 'Good' : s.percentage >= 60 ? 'Low' : 'Critical';
    const shortfall = s.percentage < 75
      ? `Need ${Math.max(0, Math.ceil((0.75 * s.totalClasses - s.presentCount) / 0.25))} more class(es)`
      : 'Good standing';
    return [i + 1, s.subjectName, s.subjectCode, s.totalClasses,
            s.presentCount, absent, s.percentage.toFixed(1) + '%', status, shortfall];
  });

  const filename = `Attendance_${studentName.replace(/\s/g,'_')}_${period}_${new Date().toISOString().slice(0,10)}.csv`;
  downloadCSVBlob(filename, headers, rows);
}

// ═════════════════════════════════════════════════════════════════════════════
//  FEE RECEIPT  —  PDF (print window)
// ═════════════════════════════════════════════════════════════════════════════
/**
 * @param {object} fee      { id, feeType, description, amount, dueDate, paidDate, status }
 * @param {object} student  { name, email, rollNumber, program }
 */
export function downloadFeeReceiptPDF(fee, student) {
  const receiptNo  = `RCP-${String(fee.id || 0).padStart(6, '0')}`;
  const isPaid     = fee.status === 'PAID';
  const amountFmt  = fmtAmount(fee.amount);

  const html = `<!DOCTYPE html><html><head>
    <meta charset="utf-8"><title>Fee Receipt ${receiptNo}</title>
    <style>
      ${BASE_CSS}
      .receipt-header { display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:24px; }
      .org-name  { font-size:22px; font-weight:800; color:#0f766e; }
      .org-sub   { font-size:12px; color:#888; margin-top:2px; }
      .receipt-no{ text-align:right; }
      .receipt-no .rno { font-size:18px; font-weight:800; color:#0f766e; font-family:monospace; }
      .receipt-no .rdate { font-size:11px; color:#888; margin-top:3px; }
      .status-stamp { display:inline-block; padding:6px 18px; border-radius:6px; font-size:15px; font-weight:800; letter-spacing:.04em; margin-bottom:20px; }
      .stamp-paid    { background:#d1fae5; color:#065f46; border:2px solid #6ee7b7; }
      .stamp-pending { background:#fee2e2; color:#991b1b; border:2px solid #fca5a5; }
      .info-grid { display:grid; grid-template-columns:1fr 1fr; gap:0; border:1px solid #e5e7eb; border-radius:8px; overflow:hidden; margin-bottom:20px; }
      .info-cell { padding:10px 16px; background:#fafaf9; }
      .info-cell:nth-child(odd) { border-right:1px solid #e5e7eb; }
      .info-cell + .info-cell { border-top:1px solid #e5e7eb; }
      .info-cell:nth-child(1), .info-cell:nth-child(2) { border-top:none; }
      .info-label { font-size:10px; font-weight:700; color:#888; text-transform:uppercase; letter-spacing:.06em; margin-bottom:3px; }
      .info-value { font-size:13px; font-weight:600; color:#1a1a1a; }
      .amount-box { background:#0f766e; color:#fff; border-radius:8px; padding:16px 20px; display:flex; justify-content:space-between; align-items:center; margin-top:16px; }
      .amount-box .alabel { font-size:11px; text-transform:uppercase; letter-spacing:.08em; opacity:.8; }
      .amount-box .avalue { font-size:26px; font-weight:900; font-family:monospace; }
      .sig-row { display:flex; justify-content:space-between; margin-top:40px; }
      .sig-box  { text-align:center; width:160px; }
      .sig-line { border-top:1px solid #ccc; padding-top:6px; font-size:11px; color:#888; }
    </style>
  </head><body>

    <div class="receipt-header">
      <div>
        <div class="org-name">EduPortal</div>
        <div class="org-sub">College Management System</div>
      </div>
      <div class="receipt-no">
        <div style="font-size:11px;color:#888;text-transform:uppercase;letter-spacing:.06em">Receipt No.</div>
        <div class="rno">${receiptNo}</div>
        <div class="rdate">${fmtDate(fee.paidDate || new Date())}</div>
      </div>
    </div>

    <div>
      <span class="status-stamp ${isPaid ? 'stamp-paid' : 'stamp-pending'}">
        ${isPaid ? '✓ PAID' : '⏳ PENDING'}
      </span>
    </div>

    <h2>Student Details</h2>
    <div class="info-grid">
      <div class="info-cell"><div class="info-label">Student Name</div><div class="info-value">${student.name || '—'}</div></div>
      <div class="info-cell"><div class="info-label">Email</div><div class="info-value">${student.email || '—'}</div></div>
      <div class="info-cell"><div class="info-label">Roll Number</div><div class="info-value">${student.rollNumber || '—'}</div></div>
      <div class="info-cell"><div class="info-label">Program</div><div class="info-value">${student.program || '—'}</div></div>
    </div>

    <h2>Fee Details</h2>
    <table>
      <thead><tr>
        <th>Description</th><th>Fee Type</th>
        <th style="text-align:center">Due Date</th>
        <th style="text-align:center">Paid Date</th>
        <th style="text-align:right">Amount</th>
      </tr></thead>
      <tbody><tr>
        <td style="font-weight:600">${fee.description || fee.feeType || 'Fee'}</td>
        <td>${fee.feeType || 'TUITION'}</td>
        <td style="text-align:center">${fmtDate(fee.dueDate)}</td>
        <td style="text-align:center">${fmtDate(fee.paidDate)}</td>
        <td style="text-align:right;font-weight:700;color:#0f766e">${amountFmt}</td>
      </tr></tbody>
    </table>

    <div class="amount-box">
      <div><div class="alabel">Total Amount</div>${isPaid ? `<div style="font-size:11px;opacity:.75;margin-top:2px">Paid on ${fmtDate(fee.paidDate)}</div>` : ''}</div>
      <div class="avalue">${amountFmt}</div>
    </div>

    ${isPaid ? `<div style="margin-top:14px;padding:10px 16px;background:#d1fae5;border:1px solid #6ee7b7;border-radius:6px;font-size:12.5px;color:#065f46;font-weight:600">
      ✓  Payment received successfully. This receipt is your proof of payment.
    </div>` : ''}

    <div class="sig-row">
      <div class="sig-box"><div class="sig-line">Student Signature</div></div>
      <div class="sig-box"><div class="sig-line">Authorised Signatory</div></div>
    </div>

    <div class="footer">
      EduPortal — College Management System &nbsp;·&nbsp;
      Receipt: ${receiptNo} &nbsp;·&nbsp; ${new Date().toLocaleString('en-IN')}
    </div>
  </body></html>`;

  openPrint(html);
}
