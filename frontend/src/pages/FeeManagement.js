import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { PageLoader, EmptyState, Alert, StatusBadge, StatCard } from '../components/UI';
import { downloadFeeReceiptPDF } from '../utils/reportUtils';

const safeNum = v => (isNaN(Number(v)) ? 0 : Number(v));

export default function FeeManagement() {
  const { user } = useAuth();
  const [fees, setFees]     = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg]       = useState({ type:'', text:'' });
  const [showForm, setShowForm] = useState(false);
  const [form, setForm]     = useState({ studentId:'', amount:'', description:'', dueDate:'' });
  const [submitting, setSubmitting] = useState(false);
  const [tab, setTab]       = useState('all');
  const [downloadingReceipt, setDownloadingReceipt] = useState(null); // fee id being downloaded
  const [studentProfile, setStudentProfile] = useState(null);

  const isManager = ['ADMIN','HOD'].includes(user?.role);

  // Load student profile for receipt
  useEffect(() => {
    if (!isManager) {
      api.get('/student/my-program').then(r => setStudentProfile(r.data.data || null)).catch(() => {});
    }
  }, [isManager]);

  const handleDownloadReceipt = (fee) => {
    const studentInfo = {
      name:       fee.student?.name  || user?.name       || 'Student',
      email:      fee.student?.email || user?.email      || '—',
      rollNumber: studentProfile?.rollNumber             || '—',
      program:    studentProfile?.program?.name          || '—',
    };
    downloadFeeReceiptPDF(fee, studentInfo);
  };

  const load = () => {
    const ep = isManager ? '/fees/all' : '/fees/my';
    Promise.allSettled([
      api.get(ep),
      isManager
        ? (user?.role === 'ADMIN'
            ? api.get('/admin/users/STUDENT')
            : api.get('/hod/users/STUDENT'))
        : Promise.resolve({ data:{ data:[] } }),
    ]).then(([fRes, sRes]) => {
      setFees(fRes.status==='fulfilled' ? (fRes.value.data.data||[]) : []);
      setStudents(sRes.status==='fulfilled' ? (sRes.value.data.data||[]) : []);
    }).finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async () => {
    if (!form.studentId || !form.amount) return;
    setSubmitting(true);
    try {
      await api.post('/fees', { ...form, amount: safeNum(form.amount) });
      setMsg({ type:'success', text:'Fee record created.' });
      setShowForm(false);
      setForm({ studentId:'', amount:'', description:'', dueDate:'' });
      load();
    } catch { setMsg({ type:'error', text:'Failed to create fee.' }); }
    finally { setSubmitting(false); }
  };

  const handleMarkPaid = async (id) => {
    try { await api.post(`/fees/${id}/mark-paid`); load(); } catch { setMsg({ type:'error', text:'Failed to update.' }); }
  };

  const handlePay = async (id) => {
    try { await api.post(`/fees/${id}/pay`); load(); setMsg({ type:'success', text:'Payment recorded.' }); } catch { setMsg({ type:'error', text:'Payment failed.' }); }
  };

  if (loading) return <PageLoader text="Loading fees…" />;

  const total   = fees.reduce((s, f) => s + safeNum(f.amount), 0);
  const paid    = fees.filter(f => f.status === 'PAID').reduce((s, f) => s + safeNum(f.amount), 0);
  const pending = fees.filter(f => f.status !== 'PAID').reduce((s, f) => s + safeNum(f.amount), 0);

  const tabFees = tab === 'all' ? fees : tab === 'pending' ? fees.filter(f => f.status !== 'PAID') : fees.filter(f => f.status === 'PAID');

  return (
    <div className="animate-fade-up">
      <div className="page-header">
        <div className="page-title-group">
          <h1 className="page-title">{isManager ? 'Fee Management' : 'My Fees'}</h1>
          <p className="page-subtitle">{isManager ? 'Manage student fee records' : 'View and pay your fee records'}</p>
        </div>
        <div className="page-actions">
          {isManager && (
            <button className="btn btn-primary" onClick={() => setShowForm(true)}>+ Create Fee</button>
          )}
          {!isManager && fees.filter(f => f.status === 'PAID').length > 0 && (
            <div style={{ fontSize: 12, color: 'var(--text-tertiary)', display: 'flex', alignItems: 'center', gap: 6 }}>
              <span>📄 Click</span>
              <strong style={{ color: 'var(--text-secondary)' }}>Receipt</strong>
              <span>on any paid fee to download</span>
            </div>
          )}
        </div>
      </div>

      {msg.text && <Alert type={msg.type} onClose={() => setMsg({ type:'', text:'' })}>{msg.text}</Alert>}

      {/* Stats */}
      <div className="stat-grid" style={{ gridTemplateColumns:'repeat(3,1fr)' }}>
        <StatCard icon="💰" label="Total" value={`₹${(total/1000).toFixed(1)}K`} color="var(--brand-primary)" delay="0s" />
        <StatCard icon="✅" label="Collected" value={`₹${(paid/1000).toFixed(1)}K`} color="var(--role-faculty)" delay="0.05s" />
        <StatCard icon="⏳" label="Pending" value={`₹${(pending/1000).toFixed(1)}K`} color={pending>0?"#ef4444":"var(--role-faculty)"} delay="0.1s" />
      </div>

      {/* Tabs */}
      <div className="tabs">
        {[['all','All'], ['pending','Pending'], ['paid','Paid']].map(([v,l]) => (
          <button key={v} className={`tab-btn ${tab===v?'active':''}`} onClick={() => setTab(v)}>
            {l} ({v==='all'?fees.length:v==='pending'?fees.filter(f=>f.status!=='PAID').length:fees.filter(f=>f.status==='PAID').length})
          </button>
        ))}
      </div>

      <div className="card p-0">
        {tabFees.length === 0 ? (
          <EmptyState icon="💰" title="No fee records" desc="No fees found for this filter." />
        ) : (
          <div className="table-wrapper" style={{ border:'none', borderRadius:0 }}>
            <table className="table">
              <thead>
                <tr>
                  {isManager && <th>Student</th>}
                  <th>Description</th>
                  <th>Amount</th>
                  <th>Due Date</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {tabFees.map(f => (
                  <tr key={f.id}>
                    {isManager && (
                      <td>
                        <div>
                          <div style={{ fontWeight:600, fontSize:13 }}>{f.student?.name || f.studentName || '—'}</div>
                          <div style={{ fontSize:11, color:'var(--text-tertiary)' }}>{f.student?.email || ''}</div>
                        </div>
                      </td>
                    )}
                    <td style={{ fontWeight:500 }}>{f.description || f.feeType || 'Fee'}</td>
                    <td>
                      <span className="font-mono" style={{ fontWeight:700, color:'var(--text-primary)' }}>
                        ₹{safeNum(f.amount).toLocaleString()}
                      </span>
                    </td>
                    <td style={{ fontSize:12, color:'var(--text-secondary)' }}>
                      {f.dueDate ? new Date(f.dueDate).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' }) : '—'}
                    </td>
                    <td><StatusBadge status={f.status} /></td>
                    <td>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                        {isManager && f.status !== 'PAID' && (
                          <button className="btn btn-success btn-sm" onClick={() => handleMarkPaid(f.id)}>✅ Mark Paid</button>
                        )}
                        {!isManager && f.status !== 'PAID' && (
                          <button className="btn btn-primary btn-sm" onClick={() => handlePay(f.id)}>💳 Pay Now</button>
                        )}
                        {f.status === 'PAID' && <span className="badge badge-success">✅ Paid</span>}
                        {f.status === 'PAID' && (
                          <button
                            className="btn btn-outline btn-sm"
                            onClick={() => handleDownloadReceipt(f)}
                            disabled={downloadingReceipt === f.id}
                            title="Download fee receipt PDF"
                            style={{ display: 'flex', alignItems: 'center', gap: 4 }}
                          >
                            <span>📄</span>
                            <span>{downloadingReceipt === f.id ? '…' : 'Receipt'}</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create modal */}
      {showForm && (
        <div className="modal-backdrop" onClick={e => e.target === e.currentTarget && setShowForm(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">💰 Create Fee Record</h3>
              <button className="modal-close" onClick={() => setShowForm(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Student <span>*</span></label>
                <select className="form-control" value={form.studentId} onChange={e => setForm({...form,studentId:e.target.value})}>
                  <option value="">Select student</option>
                  {students.map(s => <option key={s.id} value={s.id}>{s.name} — {s.email}</option>)}
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Amount (₹) <span>*</span></label>
                  <input type="number" className="form-control" placeholder="0.00" value={form.amount} onChange={e => setForm({...form,amount:e.target.value})} />
                </div>
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input type="date" className="form-control" value={form.dueDate} onChange={e => setForm({...form,dueDate:e.target.value})} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <input className="form-control" placeholder="e.g. Tuition fee, Exam fee" value={form.description} onChange={e => setForm({...form,description:e.target.value})} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting || !form.studentId || !form.amount}>
                {submitting ? '⏳ Creating…' : '+ Create Fee'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
