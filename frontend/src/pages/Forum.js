/**
 * Forum.js — Discussion Board for students, faculty, HOD, admin
 * List view → click post → detail with replies
 */
import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const CAT = {
  GENERAL:      { label:'General',      bg:'#f3f4f6', color:'#374151' },
  DOUBT:        { label:'Doubt',        bg:'#dbeafe', color:'#1d4ed8' },
  RESOURCE:     { label:'Resource',     bg:'#d1fae5', color:'#065f46' },
  ANNOUNCEMENT: { label:'Announcement', bg:'#fef3c7', color:'#92400e' },
  FEEDBACK:     { label:'Feedback',     bg:'#ede9fe', color:'#5b21b6' },
};

const fmtAge = d => {
  if (!d) return '';
  const diff = (Date.now() - new Date(d)) / 1000;
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff/60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff/3600)}h ago`;
  return `${Math.floor(diff/86400)}d ago`;
};

// ── Reply item ────────────────────────────────────────────────────────────────
function ReplyCard({ reply, canModerate, onAccept, onUpvote, onDelete }) {
  return (
    <div style={{
      padding:'14px 16px', borderRadius:'var(--r-lg)',
      background: reply.isAccepted ? 'var(--success-subtle)' : 'var(--bg-inset)',
      border: reply.isAccepted ? '1.5px solid var(--success-ring)' : '1px solid var(--border-subtle)',
      position:'relative',
    }}>
      {reply.isAccepted && (
        <div style={{position:'absolute',top:10,right:12,fontSize:11,fontWeight:700,color:'var(--success)',display:'flex',alignItems:'center',gap:4}}>
          ✓ Accepted Answer
        </div>
      )}
      <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:8}}>
        <div style={{width:28,height:28,borderRadius:'50%',background:'var(--accent-subtle)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:12,fontWeight:700,color:'var(--accent-dark)',flexShrink:0}}>
          {reply.author?.name?.[0]?.toUpperCase()||'?'}
        </div>
        <div>
          <span style={{fontWeight:700,fontSize:13,color:'var(--text-primary)'}}>{reply.author?.name}</span>
          <span style={{fontSize:11,color:'var(--text-tertiary)',marginLeft:8}}>{fmtAge(reply.createdAt)}</span>
        </div>
      </div>
      <p style={{fontSize:13.5,color:'var(--text-secondary)',lineHeight:1.65,whiteSpace:'pre-wrap'}}>{reply.body}</p>
      <div style={{display:'flex',gap:8,marginTop:10,alignItems:'center'}}>
        <button onClick={()=>onUpvote(reply.id)} style={{background:'none',border:'1px solid var(--border-medium)',borderRadius:20,padding:'3px 10px',cursor:'pointer',fontSize:12,color:'var(--text-secondary)',display:'flex',alignItems:'center',gap:4}}>
          ▲ {reply.upvotes}
        </button>
        {canModerate && (
          <>
            <button onClick={()=>onAccept(reply.id)} style={{background:'none',border:'1px solid var(--success-ring)',borderRadius:20,padding:'3px 10px',cursor:'pointer',fontSize:12,color:'var(--success)'}}>
              {reply.isAccepted ? 'Unaccept' : '✓ Accept'}
            </button>
            <button onClick={()=>onDelete(reply.id)} style={{background:'none',border:'none',cursor:'pointer',fontSize:11,color:'var(--danger)',marginLeft:'auto'}}>Delete</button>
          </>
        )}
      </div>
    </div>
  );
}

// ── Post detail modal ─────────────────────────────────────────────────────────
function PostDetail({ postId, currentUser, onClose, onUpdate }) {
  const [post,    setPost]    = useState(null);
  const [loading, setLoading] = useState(true);
  const [reply,   setReply]   = useState('');
  const [sending, setSending] = useState(false);

  const canModerate = ['ADMIN','HOD','FACULTY'].includes(currentUser?.role);
  const isAuthor    = post?.author?.id === currentUser?.id;

  const load = useCallback(() => {
    api.get(`/forum/posts/${postId}`)
      .then(r => setPost(r.data.data))
      .finally(() => setLoading(false));
  }, [postId]);

  useEffect(() => { load(); }, [load]);

  const submitReply = async () => {
    if (!reply.trim()) return;
    setSending(true);
    await api.post(`/forum/posts/${postId}/replies`, { body: reply });
    setReply(''); load(); onUpdate();
    setSending(false);
  };

  const handleUpvoteReply = async id => { await api.post(`/forum/replies/${id}/upvote`); load(); };
  const handleAccept      = async id => { await api.post(`/forum/replies/${id}/accept`); load(); };
  const handleDeleteReply = async id => { await api.delete(`/forum/replies/${id}`); load(); };
  const handleResolve     = async () => { await api.post(`/forum/posts/${postId}/resolve`); load(); onUpdate(); };

  const cat = post ? (CAT[post.category]||CAT.GENERAL) : CAT.GENERAL;

  return (
    <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,.55)',zIndex:1000,display:'flex',alignItems:'flex-start',justifyContent:'center',padding:'24px 16px',overflowY:'auto'}}
      onClick={e => e.target===e.currentTarget && onClose()}>
      <div style={{background:'var(--bg-card)',borderRadius:'var(--r-xl)',width:'100%',maxWidth:680,boxShadow:'var(--shadow-xl)',border:'1px solid var(--border-medium)',marginBottom:24}}>
        {/* Header */}
        <div style={{padding:'18px 22px',borderBottom:'1px solid var(--border-subtle)',display:'flex',justifyContent:'space-between',alignItems:'flex-start',gap:12}}>
          <div style={{flex:1}}>
            {loading ? <div style={{height:20,background:'var(--bg-muted)',borderRadius:4,width:'60%'}}/> : (
              <>
                <div style={{display:'flex',gap:8,alignItems:'center',marginBottom:8,flexWrap:'wrap'}}>
                  <span style={{padding:'3px 10px',borderRadius:20,fontSize:11,fontWeight:700,background:cat.bg,color:cat.color}}>{cat.label}</span>
                  {post?.isResolved && <span style={{padding:'3px 10px',borderRadius:20,fontSize:11,fontWeight:700,background:'#d1fae5',color:'#065f46'}}>✓ Resolved</span>}
                  {post?.isPinned  && <span style={{padding:'3px 10px',borderRadius:20,fontSize:11,fontWeight:700,background:'#fef3c7',color:'#92400e'}}>📌 Pinned</span>}
                </div>
                <h2 style={{fontWeight:800,fontSize:17,color:'var(--text-primary)',marginBottom:4}}>{post?.title}</h2>
                <div style={{fontSize:12,color:'var(--text-tertiary)'}}>
                  {post?.author?.name} · {fmtAge(post?.createdAt)}
                  {post?.subject && <> · <span style={{fontFamily:'JetBrains Mono,monospace'}}>{post.subject.code}</span></>}
                </div>
              </>
            )}
          </div>
          <button onClick={onClose} style={{background:'var(--bg-muted)',border:'none',borderRadius:'var(--r-md)',width:28,height:28,cursor:'pointer',fontSize:14,flexShrink:0,display:'flex',alignItems:'center',justifyContent:'center'}}>✕</button>
        </div>

        <div style={{padding:'20px 22px'}}>
          {!loading && post && (
            <>
              <p style={{fontSize:14,color:'var(--text-secondary)',lineHeight:1.7,whiteSpace:'pre-wrap',marginBottom:16}}>{post.body}</p>
              <div style={{display:'flex',gap:8,marginBottom:20,flexWrap:'wrap'}}>
                {(isAuthor||canModerate) && (
                  <button onClick={handleResolve} className={`btn btn-sm ${post.isResolved?'btn-outline':'btn-primary'}`}>
                    {post.isResolved ? 'Reopen' : '✓ Mark Resolved'}
                  </button>
                )}
                {canModerate && (
                  <button onClick={()=>api.post(`/forum/posts/${postId}/pin`).then(()=>{load();onUpdate();})} className="btn btn-ghost btn-sm">
                    {post.isPinned ? 'Unpin' : '📌 Pin'}
                  </button>
                )}
              </div>

              {/* Replies */}
              <div style={{fontSize:12,fontWeight:700,color:'var(--text-tertiary)',textTransform:'uppercase',letterSpacing:'.07em',marginBottom:12}}>
                {post.replies?.length||0} Replies
              </div>
              <div style={{display:'flex',flexDirection:'column',gap:10,marginBottom:20}}>
                {post.replies?.length===0 && (
                  <div style={{textAlign:'center',padding:'24px 0',fontSize:13,color:'var(--text-tertiary)'}}>No replies yet. Be the first to answer!</div>
                )}
                {post.replies?.map(r => (
                  <ReplyCard key={r.id} reply={r} canModerate={canModerate||isAuthor}
                    onAccept={handleAccept} onUpvote={handleUpvoteReply} onDelete={handleDeleteReply}/>
                ))}
              </div>

              {/* Reply box */}
              <div style={{borderTop:'1px solid var(--border-subtle)',paddingTop:16}}>
                <div style={{fontSize:13,fontWeight:600,color:'var(--text-secondary)',marginBottom:8}}>Add a reply</div>
                <textarea
                  value={reply} onChange={e=>setReply(e.target.value)}
                  placeholder="Write your reply…"
                  rows={3}
                  style={{width:'100%',padding:'10px 12px',borderRadius:'var(--r-md)',border:'1px solid var(--border-medium)',background:'var(--bg-inset)',color:'var(--text-primary)',fontSize:13,fontFamily:'inherit',resize:'vertical',boxSizing:'border-box'}}
                />
                <button className="btn btn-primary" onClick={submitReply} disabled={!reply.trim()||sending}
                  style={{marginTop:8}}>
                  {sending?'Posting…':'Post Reply'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Main Forum page ───────────────────────────────────────────────────────────
export default function Forum() {
  const { user } = useAuth();
  const [posts,      setPosts]      = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [category,   setCategory]   = useState('ALL');
  const [search,     setSearch]     = useState('');
  const [showForm,   setShowForm]   = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [form, setForm] = useState({ title:'', body:'', category:'GENERAL', subjectId:'' });
  const [subjects, setSubjects] = useState([]);
  const sf = (k,v) => setForm(p=>({...p,[k]:v}));

  const load = () => {
    api.get(`/forum/posts${category!=='ALL'?`?category=${category}`:''}`)
      .then(r => setPosts(r.data.data||[]))
      .finally(()=>setLoading(false));
  };

  useEffect(()=>{ setLoading(true); load(); }, [category]);

  useEffect(()=>{
    // Load subjects for post creation - try multiple endpoints by role
    Promise.allSettled([
      api.get('/faculty/subjects'),
      api.get('/hod/subjects/all'),
    ]).then(([facR, hodR]) => {
      const list = facR.status==='fulfilled' && (facR.value.data.data||[]).length>0
        ? facR.value.data.data.map(fs => fs.subject || fs)
        : (hodR.status==='fulfilled' ? hodR.value.data.data||[] : []);
      setSubjects(list.filter(Boolean));
    }).catch(()=>{});
  },[]);

  const handleCreate = async () => {
    if (!form.title.trim()||!form.body.trim()) return;
    await api.post('/forum/posts', {...form, subjectId:form.subjectId||null});
    setForm({title:'',body:'',category:'GENERAL',subjectId:''});
    setShowForm(false); load();
  };

  const handleUpvote = async (id,e) => {
    e.stopPropagation();
    await api.post(`/forum/posts/${id}/upvote`); load();
  };

  const filtered = posts.filter(p =>
    !search || p.title?.toLowerCase().includes(search.toLowerCase()) || p.author?.name?.toLowerCase().includes(search.toLowerCase())
  );

  const cats = ['ALL',...Object.keys(CAT)];

  return (
    <div className="animate-fade-up">
      <div className="page-header">
        <div className="page-title-group">
          <h1 className="page-title">Discussion Forum</h1>
          <p className="page-subtitle">Ask questions, share resources, discuss topics</p>
        </div>
        <button className="btn btn-primary" onClick={()=>setShowForm(s=>!s)}>
          {showForm?'✕ Cancel':'+ New Post'}
        </button>
      </div>

      {/* New post form */}
      {showForm && (
        <div className="card animate-fade-up" style={{marginBottom:20,borderLeft:'3px solid var(--accent)'}}>
          <div style={{fontWeight:700,fontSize:15,marginBottom:14,color:'var(--text-primary)'}}>✏️ New Discussion</div>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12,marginBottom:12}}>
            <div className="form-group" style={{gridColumn:'1/-1',marginBottom:0}}>
              <label className="form-label">Title *</label>
              <input className="form-control" placeholder="What's your question or topic?" value={form.title} onChange={e=>sf('title',e.target.value)}/>
            </div>
            <div className="form-group" style={{marginBottom:0}}>
              <label className="form-label">Category</label>
              <select className="form-control" value={form.category} onChange={e=>sf('category',e.target.value)}>
                {Object.entries(CAT).map(([k,v])=><option key={k} value={k}>{v.label}</option>)}
              </select>
            </div>
            <div className="form-group" style={{marginBottom:0}}>
              <label className="form-label">Related Subject</label>
              <select className="form-control" value={form.subjectId} onChange={e=>sf('subjectId',e.target.value)}>
                <option value="">— Optional —</option>
                {subjects.map(s=><option key={s.id} value={s.id}>{s.name} ({s.code})</option>)}
              </select>
            </div>
            <div className="form-group" style={{gridColumn:'1/-1',marginBottom:0}}>
              <label className="form-label">Body *</label>
              <textarea className="form-control" rows={4} placeholder="Describe your question or share your thoughts…" value={form.body} onChange={e=>sf('body',e.target.value)} style={{resize:'vertical'}}/>
            </div>
          </div>
          <div style={{display:'flex',gap:8}}>
            <button className="btn btn-primary" onClick={handleCreate} disabled={!form.title.trim()||!form.body.trim()}>Post</button>
            <button className="btn btn-ghost" onClick={()=>setShowForm(false)}>Cancel</button>
          </div>
        </div>
      )}

      {/* Filters */}
      <div style={{display:'flex',gap:8,marginBottom:16,flexWrap:'wrap',alignItems:'center'}}>
        <input className="form-control" placeholder="🔍 Search posts…" value={search} onChange={e=>setSearch(e.target.value)} style={{maxWidth:220,marginBottom:0}}/>
        <div style={{display:'flex',gap:4,flexWrap:'wrap'}}>
          {cats.map(c=>(
            <button key={c} onClick={()=>setCategory(c)} style={{
              padding:'5px 12px',borderRadius:20,border:'1.5px solid',fontSize:12,fontWeight:600,cursor:'pointer',fontFamily:'inherit',transition:'all .15s',
              background:category===c?'var(--accent)':'transparent',
              color:category===c?'#fff':'var(--text-secondary)',
              borderColor:category===c?'var(--accent)':'var(--border-medium)',
            }}>{c==='ALL'?'All':(CAT[c]?.label||c)}</button>
          ))}
        </div>
      </div>

      {/* Stats row */}
      {!loading && posts.length>0 && (
        <div style={{display:'flex',gap:12,marginBottom:16,flexWrap:'wrap'}}>
          {[
            {icon:'💬',label:'Total Posts',value:posts.length},
            {icon:'📌',label:'Pinned',value:posts.filter(p=>p.isPinned).length},
            {icon:'✅',label:'Resolved',value:posts.filter(p=>p.isResolved).length},
            {icon:'❓',label:'Open',value:posts.filter(p=>!p.isResolved).length},
          ].map(s=>(
            <div key={s.label} style={{padding:'8px 14px',background:'var(--bg-card)',border:'1px solid var(--border-medium)',borderRadius:'var(--r-md)',display:'flex',gap:8,alignItems:'center'}}>
              <span>{s.icon}</span>
              <span style={{fontWeight:700,fontSize:14,color:'var(--text-primary)'}}>{s.value}</span>
              <span style={{fontSize:12,color:'var(--text-tertiary)'}}>{s.label}</span>
            </div>
          ))}
        </div>
      )}

      {/* Post list */}
      {loading ? (
        <div className="card" style={{textAlign:'center',padding:48}}>
          <div className="spinner" style={{margin:'0 auto 12px'}}/><div style={{color:'var(--text-tertiary)'}}>Loading…</div>
        </div>
      ) : filtered.length===0 ? (
        <div className="card"><div className="empty-state"><div className="es-icon">💬</div>
          <h3>No posts yet</h3><p>Start a discussion with the button above.</p>
        </div></div>
      ) : (
        <div style={{display:'flex',flexDirection:'column',gap:8}}>
          {filtered.map(post=>{
            const cat=CAT[post.category]||CAT.GENERAL;
            return (
              <div key={post.id} onClick={()=>setSelectedId(post.id)}
                className="card animate-fade-up"
                style={{padding:'14px 18px',cursor:'pointer',borderLeft:`3px solid ${post.isPinned?'var(--warning)':post.isResolved?'var(--success)':'var(--border-medium)'}`,transition:'all .15s'}}
                onMouseEnter={e=>e.currentTarget.style.borderLeftColor='var(--accent)'}
                onMouseLeave={e=>e.currentTarget.style.borderLeftColor=post.isPinned?'var(--warning)':post.isResolved?'var(--success)':'var(--border-medium)'}>
                <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',gap:12}}>
                  <div style={{flex:1,minWidth:0}}>
                    <div style={{display:'flex',gap:6,flexWrap:'wrap',marginBottom:6}}>
                      <span style={{padding:'2px 8px',borderRadius:20,fontSize:10.5,fontWeight:700,background:cat.bg,color:cat.color}}>{cat.label}</span>
                      {post.isPinned  && <span style={{padding:'2px 8px',borderRadius:20,fontSize:10.5,fontWeight:700,background:'#fef3c7',color:'#92400e'}}>📌</span>}
                      {post.isResolved&& <span style={{padding:'2px 8px',borderRadius:20,fontSize:10.5,fontWeight:700,background:'#d1fae5',color:'#065f46'}}>✓ Resolved</span>}
                    </div>
                    <div style={{fontWeight:700,fontSize:14,color:'var(--text-primary)',marginBottom:4,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{post.title}</div>
                    <div style={{fontSize:11.5,color:'var(--text-tertiary)',display:'flex',gap:12,flexWrap:'wrap'}}>
                      <span>👤 {post.author?.name}</span>
                      {post.subject && <span style={{fontFamily:'JetBrains Mono,monospace'}}>{post.subject.code}</span>}
                      <span>{fmtAge(post.createdAt)}</span>
                    </div>
                  </div>
                  <div style={{display:'flex',gap:12,alignItems:'center',flexShrink:0}}>
                    <div style={{textAlign:'center'}}>
                      <div style={{fontSize:14,fontWeight:700,color:'var(--text-secondary)'}}>{post.replyCount}</div>
                      <div style={{fontSize:10,color:'var(--text-tertiary)'}}>replies</div>
                    </div>
                    <button onClick={e=>handleUpvote(post.id,e)}
                      style={{background:'var(--bg-inset)',border:'1px solid var(--border-medium)',borderRadius:20,padding:'4px 10px',cursor:'pointer',fontSize:12,color:'var(--text-secondary)',display:'flex',alignItems:'center',gap:4}}>
                      ▲ {post.upvotes}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {selectedId && (
        <PostDetail postId={selectedId} currentUser={user}
          onClose={()=>setSelectedId(null)} onUpdate={load}/>
      )}
    </div>
  );
}
