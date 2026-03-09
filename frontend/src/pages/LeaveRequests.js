/* Leave Requests v9 */
import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { PageLoader, Card, EmptyState, Alert, Modal, Tabs, StatusBadge, TableWrapper } from '../components/UI';

const LEAVE_TYPES = ['SICK','CASUAL','EMERGENCY','OTHER'];

export default function LeaveRequests() {
  const { user } = useAuth();
  const isManager = ['ADMIN','HOD'].includes(user?.role);
  const [tab, setTab] = useState(isManager ? 'pending' : 'apply');
  const [myLeaves, setMyLeaves] = useState([]);
  const [allLeaves, setAllLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ leaveType:'SICK', fromDate:'', toDate:'', reason:'' });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      if (!isManager || user?.role === 'HOD') {
        const myRes = await api.get('/leave/my');
        setMyLeaves(myRes.data?.data || []);
      }
      if (isManager) {
        const allRes = await api.get('/leave/all');
        setAllLeaves(allRes.data?.data || []);
      }
    } catch {} finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleApply = async (e) => {
    e.preventDefault();
    setSaving(true); setMsg(null);
    try {
      await api.post('/leave/apply', form);
      setMsg({ type:'success', text:'Leave request submitted!' });
      setForm({ leaveType:'SICK', fromDate:'', toDate:'', reason:'' });
      load();
    } catch (err) {
      setMsg({ type:'error', text: err.response?.data?.message || 'Submission failed.' });
    } finally { setSaving(false); }
  };

  const handleAction = async (id, action) => {
    try {
      await api.post(`/leave/${id}/${action}`);
      setAllLeaves(prev => prev.map(l => l.id === id ? { ...l, status: action === 'approve' ? 'APPROVED' : 'REJECTED' } : l));
    } catch { alert('Action failed'); }
  };

  if (loading) return <PageLoader />;

  const pending = allLeaves.filter(l => l.status === 'PENDING');
  const allOther = allLeaves.filter(l => l.status !== 'PENDING');

  const MANAGER_TABS = [
    { value:'pending', label:`Pending (${pending.length})`, icon:'⏳' },
    { value:'all',     label:'All Requests', icon:'📋' },
    ...(user?.role === 'HOD' ? [{ value:'apply', label:'Apply Leave', icon:'➕' }] : []),
  ];

  const STUDENT_FACULTY_TABS = [
    { value:'apply',   label:'Apply Leave',  icon:'➕' },
    { value:'history', label:'My Requests',  icon:'📋' },
  ];

  const LeaveRow = ({ l, showActions }) => (
    <tr key={l.id}>
      {isManager && (
        <td>
          <div style={{ fontWeight:600, fontSize:13.5 }}>{l.userName || l.applicantName || '—'}</div>
          <div style={{ fontSize:11.5, color:'var(--text-secondary)' }}>{l.userRole || ''}</div>
        </td>
      )}
      <td><span className="badge badge-info">{l.leaveType}</span></td>
      <td style={{ fontSize:13 }}>{l.fromDate} → {l.toDate}</td>
      <td style={{ fontSize:13, color:'var(--text-secondary)', maxWidth:200, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{l.reason}</td>
      <td><StatusBadge status={l.status} /></td>
      {showActions && l.status === 'PENDING' && (
        <td>
          <div style={{ display:'flex', gap:6 }}>
            <button className="btn btn-success btn-xs" onClick={() => handleAction(l.id,'approve')}>✓ Approve</button>
            <button className="btn btn-danger btn-xs" onClick={() => handleAction(l.id,'reject')}>✗ Reject</button>
          </div>
        </td>
      )}
      {showActions && l.status !== 'PENDING' && <td />}
    </tr>
  );

  return (
    <div className="animate-fade-up">
      <div className="page-header">
        <div>
          <h1>Leave Requests</h1>
          <p className="page-header-sub">{isManager ? 'Manage leave requests' : 'Apply and track your leaves'}</p>
        </div>
      </div>

      <div style={{ marginBottom:18 }}>
        <Tabs tabs={isManager ? MANAGER_TABS : STUDENT_FACULTY_TABS} active={tab} onChange={setTab} />
      </div>

      {msg && <div style={{ marginBottom:16 }}><Alert type={msg?.type} onClose={() => setMsg(null)}>{msg?.text}</Alert></div>}

      {/* Apply form */}
      {tab === 'apply' && (
        <Card title="Submit Leave Request" style={{ maxWidth:560 }}>
          <form onSubmit={handleApply}>
            <div className="form-group">
              <label className="form-label">Leave Type</label>
              <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
                {LEAVE_TYPES.map(t => (
                  <button key={t} type="button"
                    className={`btn btn-sm ${form.leaveType === t ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setForm({...form, leaveType:t})}
                  >{t}</button>
                ))}
              </div>
            </div>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Start Date <span className="req">*</span></label>
                <input type="date" className="form-control" value={form.fromDate}
                  onChange={e => setForm({...form, fromDate:e.target.value})} required />
              </div>
              <div className="form-group">
                <label className="form-label">End Date <span className="req">*</span></label>
                <input type="date" className="form-control" value={form.toDate}
                  onChange={e => setForm({...form, toDate:e.target.value})} required />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Reason <span className="req">*</span></label>
              <textarea className="form-control" rows={3} placeholder="Explain your reason for leave…"
                value={form.reason} onChange={e => setForm({...form, reason:e.target.value})} required />
            </div>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Submitting…' : 'Submit Leave Request'}
            </button>
          </form>
        </Card>
      )}

      {/* Manager: Pending */}
      {tab === 'pending' && (
        <Card title={`Pending Requests (${pending.length})`}>
          {pending.length === 0 ? (
            <EmptyState icon="✅" title="No pending requests" desc="All leave requests have been reviewed." />
          ) : (
            <TableWrapper>
              <table className="table">
                <thead><tr><th>Applicant</th><th>Type</th><th>Duration</th><th>Reason</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>{pending.map(l => <LeaveRow key={l.id} l={l} showActions />)}</tbody>
              </table>
            </TableWrapper>
          )}
        </Card>
      )}

      {/* Manager: All */}
      {tab === 'all' && (
        <Card title={`All Leave Requests (${allLeaves.length})`}>
          {allLeaves.length === 0 ? (
            <EmptyState icon="📋" title="No requests yet" />
          ) : (
            <TableWrapper>
              <table className="table">
                <thead><tr><th>Applicant</th><th>Type</th><th>Duration</th><th>Reason</th><th>Status</th><th></th></tr></thead>
                <tbody>{allLeaves.map(l => <LeaveRow key={l.id} l={l} showActions />)}</tbody>
              </table>
            </TableWrapper>
          )}
        </Card>
      )}

      {/* Student/Faculty: History */}
      {tab === 'history' && (
        <Card title="My Leave History">
          {myLeaves.length === 0 ? (
            <EmptyState icon="📋" title="No leave requests" desc="Your submitted requests will appear here." />
          ) : (
            <TableWrapper>
              <table className="table">
                <thead><tr><th>Type</th><th>Duration</th><th>Reason</th><th>Status</th></tr></thead>
                <tbody>
                  {myLeaves.map(l => (
                    <tr key={l.id}>
                      <td><span className="badge badge-info">{l.leaveType}</span></td>
                      <td style={{ fontSize:13 }}>{l.fromDate} → {l.toDate}</td>
                      <td style={{ fontSize:13, color:'var(--text-secondary)', maxWidth:200 }}>{l.reason}</td>
                      <td><StatusBadge status={l.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrapper>
          )}
        </Card>
      )}
    </div>
  );
}
