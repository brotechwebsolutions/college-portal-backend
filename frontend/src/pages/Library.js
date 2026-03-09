import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { PageLoader, EmptyState, Alert, SearchInput, StatusBadge, StatCard } from '../components/UI';

export default function Library() {
  const { user } = useAuth();
  const [books, setBooks]     = useState([]);
  const [issues, setIssues]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab]         = useState('browse');
  const [search, setSearch]   = useState('');
  const [msg, setMsg]         = useState({ type:'', text:'' });
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm]       = useState({ title:'', author:'', isbn:'', totalCopies:1, category:'' });
  const [submitting, setSubmitting] = useState(false);

  const isManager = ['ADMIN','HOD'].includes(user?.role);

  const load = () => {
    Promise.allSettled([
      api.get('/library/books'),
      api.get('/library/my-issues'),
    ]).then(([bRes, iRes]) => {
      setBooks(bRes.status==='fulfilled' ? (bRes.value.data.data||[]) : []);
      setIssues(iRes.status==='fulfilled' ? (iRes.value.data.data||[]) : []);
    }).finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleIssue = async (bookId) => {
    try {
      await api.post(`/library/books/${bookId}/issue`);
      setMsg({ type:'success', text:'Book issued successfully!' });
      load();
    } catch (e) { setMsg({ type:'error', text: e.response?.data?.message || 'Failed to issue book.' }); }
  };

  const handleReturn = async (issueId) => {
    try { await api.post(`/library/issues/${issueId}/return`); setMsg({ type:'success', text:'Book returned.' }); load(); }
    catch { setMsg({ type:'error', text:'Failed to return book.' }); }
  };

  const handleAddBook = async () => {
    if (!form.title.trim() || !form.author.trim()) return;
    setSubmitting(true);
    try {
      await api.post('/library/books', { ...form, totalCopies: Number(form.totalCopies) });
      setMsg({ type:'success', text:'Book added to library.' });
      setShowAdd(false);
      setForm({ title:'', author:'', isbn:'', totalCopies:1, category:'' });
      load();
    } catch { setMsg({ type:'error', text:'Failed to add book.' }); }
    finally { setSubmitting(false); }
  };

  if (loading) return <PageLoader text="Loading library…" />;

  const totalBooks = books.length;
  const available  = books.filter(b => (b.availableCopies ?? b.available ?? (b.totalCopies - (b.issuedCopies||0))) > 0).length;
  const myIssued   = issues.filter(i => !i.returnedDate && !i.returnDate && i.status !== 'RETURNED').length;

  const filteredBooks = books.filter(b =>
    !search ||
    b.title?.toLowerCase().includes(search.toLowerCase()) ||
    b.author?.toLowerCase().includes(search.toLowerCase()) ||
    b.isbn?.toLowerCase().includes(search.toLowerCase()) ||
    b.category?.toLowerCase().includes(search.toLowerCase())
  );

  const getCopies = (b) => b.availableCopies ?? b.available ?? Math.max(0, (b.totalCopies||0) - (b.issuedCopies||0));
  const isIssuedByMe = (bookId) => issues.some(i => (i.book?.id || i.bookId) === bookId && !i.returnedDate && !i.returnDate && i.status !== 'RETURNED');

  const CATEGORIES = [...new Set(books.map(b => b.category).filter(Boolean))];

  return (
    <div className="animate-fade-up">
      <div className="page-header">
        <div className="page-title-group">
          <h1 className="page-title">Library</h1>
          <p className="page-subtitle">Browse and borrow books from our collection</p>
        </div>
        {isManager && (
          <div className="page-actions">
            <button className="btn btn-primary" onClick={() => setShowAdd(true)}>+ Add Book</button>
          </div>
        )}
      </div>

      {msg.text && <Alert type={msg.type} onClose={() => setMsg({ type:'', text:'' })}>{msg.text}</Alert>}

      <div className="stat-grid" style={{ gridTemplateColumns:'repeat(3,1fr)' }}>
        <StatCard icon="📚" label="Total Books"    value={totalBooks} color="var(--brand-primary)" delay="0s" />
        <StatCard icon="✅" label="Available"      value={available}  color="var(--role-faculty)" delay="0.05s" />
        <StatCard icon="📖" label="My Borrowed"    value={myIssued}   color="var(--role-student)" delay="0.1s" />
      </div>

      <div className="tabs">
        <button className={`tab-btn ${tab==='browse'?'active':''}`} onClick={()=>setTab('browse')}>📚 Browse Books ({books.length})</button>
        <button className={`tab-btn ${tab==='my'?'active':''}`} onClick={()=>setTab('my')}>📖 My Borrowed ({issues.length})</button>
      </div>

      {tab === 'browse' && (
        <>
          <div style={{ marginBottom:16 }}>
            <SearchInput value={search} onChange={setSearch} placeholder="Search by title, author, ISBN, category…" />
          </div>
          {filteredBooks.length === 0 ? (
            <div className="card"><EmptyState icon="📚" title="No books found" desc="Try a different search term." /></div>
          ) : (
            <div className="grid grid-auto" style={{ gap:12 }}>
              {filteredBooks.map((b, i) => {
                const avail = getCopies(b);
                const issuedByMe = isIssuedByMe(b.id);
                return (
                  <div key={b.id} className="card animate-fade-up" style={{ animationDelay:`${i*0.02}s` }}>
                    <div style={{ display:'flex', gap:12, marginBottom:12 }}>
                      <div style={{ width:48, height:64, borderRadius:'var(--r-sm)', background:'linear-gradient(135deg,var(--brand-primary),var(--role-hod))', display:'flex', alignItems:'center', justifyContent:'center', fontSize:24, flexShrink:0 }}>📚</div>
                      <div style={{ flex:1, minWidth:0 }}>
                        <div style={{ fontWeight:700, fontSize:13, color:'var(--text-primary)', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', marginBottom:3 }}>{b.title}</div>
                        <div style={{ fontSize:12, color:'var(--text-secondary)' }}>{b.author}</div>
                        {b.category && <span className="badge badge-info" style={{ marginTop:4, fontSize:10 }}>{b.category}</span>}
                      </div>
                    </div>
                    {b.isbn && <div style={{ fontSize:11, color:'var(--text-tertiary)', marginBottom:8 }}>ISBN: {b.isbn}</div>}
                    <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginTop:'auto' }}>
                      <span style={{ fontSize:12 }}>
                        {avail > 0
                          ? <span style={{ color:'var(--brand-success)', fontWeight:600 }}>✅ {avail} available</span>
                          : <span style={{ color:'var(--brand-danger)', fontWeight:600 }}>❌ Not available</span>}
                      </span>
                      {issuedByMe
                        ? <span className="badge badge-warning">Already borrowed</span>
                        : avail > 0
                        ? <button className="btn btn-primary btn-sm" onClick={() => handleIssue(b.id)}>Borrow</button>
                        : null}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {tab === 'my' && (
        issues.length === 0 ? (
          <div className="card"><EmptyState icon="📖" title="No borrowed books" desc="Browse the catalog to borrow books." action={<button className="btn btn-primary" onClick={()=>setTab('browse')}>Browse Books</button>} /></div>
        ) : (
          <div className="card p-0">
            <div className="table-wrapper" style={{ border:'none', borderRadius:0 }}>
              <table className="table">
                <thead><tr><th>Book</th><th>Issued</th><th>Due Date</th><th>Status</th><th>Action</th></tr></thead>
                <tbody>
                  {issues.map(issue => {
                    const returned = issue.returnedDate || issue.returnDate || issue.status === 'RETURNED';
                    return (
                      <tr key={issue.id}>
                        <td>
                          <div style={{ fontWeight:600, fontSize:13 }}>{issue.bookTitle || issue.book?.title || '—'}</div>
                          <div style={{ fontSize:11, color:'var(--text-tertiary)' }}>{issue.book?.author || ''}</div>
                        </td>
                        <td style={{ fontSize:12, color:'var(--text-secondary)' }}>{issue.issuedDate || issue.issueDate ? new Date(issue.issuedDate || issue.issueDate).toLocaleDateString() : '—'}</td>
                        <td style={{ fontSize:12, color:'var(--text-secondary)' }}>{issue.dueDate ? new Date(issue.dueDate).toLocaleDateString() : '—'}</td>
                        <td><StatusBadge status={returned ? 'RETURNED' : 'ISSUED'} /></td>
                        <td>
                          {!returned && (
                            <button className="btn btn-secondary btn-sm" onClick={() => handleReturn(issue.id)}>↩️ Return</button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )
      )}

      {/* Add book modal */}
      {showAdd && (
        <div className="modal-backdrop" onClick={e => e.target === e.currentTarget && setShowAdd(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">📚 Add New Book</h3>
              <button className="modal-close" onClick={() => setShowAdd(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Title <span>*</span></label>
                  <input className="form-control" placeholder="Book title" value={form.title} onChange={e => setForm({...form,title:e.target.value})} />
                </div>
                <div className="form-group">
                  <label className="form-label">Author <span>*</span></label>
                  <input className="form-control" placeholder="Author name" value={form.author} onChange={e => setForm({...form,author:e.target.value})} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">ISBN</label>
                  <input className="form-control" placeholder="ISBN number" value={form.isbn} onChange={e => setForm({...form,isbn:e.target.value})} />
                </div>
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <input className="form-control" placeholder="e.g. Science, History" value={form.category} onChange={e => setForm({...form,category:e.target.value})} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Total Copies</label>
                <input type="number" min="1" className="form-control" value={form.totalCopies} onChange={e => setForm({...form,totalCopies:e.target.value})} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setShowAdd(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAddBook} disabled={submitting || !form.title.trim() || !form.author.trim()}>
                {submitting ? '⏳ Adding…' : '+ Add Book'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
