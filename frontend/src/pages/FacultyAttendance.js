import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { facultyService } from '../services/facultyService';
import { hodService } from '../services/hodService';
import { useAuth } from '../context/AuthContext';
import { QRCodeCanvas } from 'qrcode.react';

export default function FacultyAttendance() {
  const { user } = useAuth();
  const isHod = user?.role === 'HOD';
  const [searchParams] = useSearchParams();

  // Timetable deep-link params
  const timetableSubjectId   = searchParams.get('subjectId');
  const timetableSection     = searchParams.get('section');
  const timetableSubjectName = searchParams.get('subjectName');
  const fromTimetable        = searchParams.get('fromTimetable') === '1';

  // HOD-specific state
  const [facultyList, setFacultyList]     = useState([]);
  const [selectedFaculty, setSelectedFaculty] = useState('');

  // Shared state
  const [subjects, setSubjects]           = useState([]);
  const [session, setSession]             = useState(null);
  const [attendance, setAttendance]       = useState([]);
  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedSection, setSelectedSection] = useState('A');
  const [timeLeft, setTimeLeft]           = useState(300);
  const [loading, setLoading]             = useState(false);
  const [starting, setStarting]           = useState(false);
  const [msg, setMsg]                     = useState('');
  const [subjectsLoading, setSubjectsLoading] = useState(false);

  // Manual attendance mode (roster-based, no QR)
  const [mode, setMode]                   = useState('qr');   // 'qr' | 'manual'
  const [roster, setRoster]               = useState([]);     // [{id, name, status:'PRESENT'|'ABSENT'}]
  const [rosterLoading, setRosterLoading] = useState(false);
  const [submitting, setSubmitting]       = useState(false);
  const [manualDone, setManualDone]       = useState(false);

  // Load faculty list for HOD
  useEffect(() => {
    if (!isHod) return;
    hodService.getFaculty()
      .then(r => setFacultyList(r.data.data || []))
      .catch(() => {});
  }, [isHod]);

  // Pre-fill from timetable deep-link
  useEffect(() => {
    if (!fromTimetable) return;
    if (timetableSection) setSelectedSection(timetableSection);
  }, [fromTimetable, timetableSection]);

  // When subjects load and we have a timetable subjectId OR subjectName, auto-select it
  useEffect(() => {
    if (!fromTimetable || subjects.length === 0) return;
    // Try by subjectId first
    if (timetableSubjectId) {
      const found = subjects.find(fs => String(fs.subject?.id) === String(timetableSubjectId));
      if (found) { setSelectedSubject(String(found.subject?.id)); return; }
    }
    // Fallback: match by name (case-insensitive)
    if (timetableSubjectName) {
      const found = subjects.find(fs =>
        fs.subject?.name?.toLowerCase() === timetableSubjectName.toLowerCase() ||
        fs.subject?.name?.toLowerCase().includes(timetableSubjectName.toLowerCase())
      );
      if (found) setSelectedSubject(String(found.subject?.id));
    }
  }, [subjects, fromTimetable, timetableSubjectId, timetableSubjectName]);

  // Load roster when manual mode + subject selected
  useEffect(() => {
    if (mode !== 'manual' || !selectedSubject) { setRoster([]); return; }
    setRosterLoading(true);
    facultyService.getStudentsForSubject(selectedSubject)
      .then(r => {
        const students = r.data.data || [];
        setRoster(students.map(s => ({ id: s.id, name: s.name, email: s.email, status: 'PRESENT' })));
      })
      .catch(() => setRoster([]))
      .finally(() => setRosterLoading(false));
  }, [mode, selectedSubject]);

  // Load subjects based on role/selection
  useEffect(() => {
    if (isHod) {
      if (!selectedFaculty) { setSubjects([]); return; }
      setSubjectsLoading(true);
      hodService.getFacultySubjects(selectedFaculty)
        .then(r => setSubjects(r.data.data || []))
        .catch(() => setSubjects([]))
        .finally(() => setSubjectsLoading(false));
    } else {
      setSubjectsLoading(true);
      facultyService.getMySubjects()
        .then(r => setSubjects(r.data.data || []))
        .catch(() => setSubjects([]))
        .finally(() => setSubjectsLoading(false));
    }
    setSelectedSubject('');
  }, [isHod, selectedFaculty]);

  // Live session polling
  useEffect(() => {
    if (!session) return;
    const interval = setInterval(async () => {
      setTimeLeft(t => {
        if (t <= 1) {
          clearInterval(interval);
          setSession(null);
          setMsg('Session expired — students can no longer scan.');
          return 0;
        }
        return t - 1;
      });
      try {
        const r = await facultyService.getSessionAttendance(session?.sessionId);
        setAttendance(r.data.data || []);
      } catch (e) {}
    }, 1000);
    return () => clearInterval(interval);
  }, [session]);

  const startSession = async () => {
    if (!selectedSubject) { setMsg('Please select a subject first.'); return; }
    if (isHod && !selectedFaculty) { setMsg('Please select a faculty member first.'); return; }
    setStarting(true); setMsg('');
    try {
      // Pass timetable slot times if navigated from timetable click
      const slotStart = fromTimetable ? searchParams.get('startTime') : null;
      const slotEnd   = fromTimetable ? searchParams.get('endTime')   : null;
      const r = await facultyService.startAttendance(selectedSubject, selectedSection, slotStart, slotEnd);
      setSession(r.data.data);
      setTimeLeft(300);
      setAttendance([]);
    } catch (e) {
      setMsg(e.response?.data?.message || 'Failed to start attendance session.');
    } finally { setStarting(false); }
  };

  const closeSession = async () => {
    if (!session) return;
    try {
      await facultyService.closeSession(session?.sessionId);
      setSession(null);
      setAttendance([]);
      setMsg('Session closed successfully.');
    } catch (e) {
      setMsg('Failed to close session.');
    }
  };

  const mins = String(Math.floor(timeLeft / 60)).padStart(2, '0');
  const secs = String(timeLeft % 60).padStart(2, '0');
  const timerColor = timeLeft < 60 ? 'var(--danger)' : timeLeft < 120 ? 'var(--warning)' : 'var(--success)';
  const qrPayload = session ? JSON.stringify({ sessionId: session?.sessionId, token: session?.token }) : '';

  const selectedFacultyObj = facultyList.find(f => String(f.id) === String(selectedFaculty));

  // Submit manual roster
  const submitManual = async () => {
    if (!selectedSubject) { setMsg('Please select a subject first.'); return; }
    if (roster.length === 0) { setMsg('No students found for this subject.'); return; }
    setSubmitting(true); setMsg('');
    try {
      const entries = roster.map(s => ({ studentId: s.id, status: s.status }));
      await facultyService.manualAttendance(selectedSubject, selectedSection, entries);
      setManualDone(true);
      setMsg('✅ Attendance submitted successfully!');
    } catch (e) {
      setMsg(e.response?.data?.message || '❌ Failed to submit attendance.');
    } finally { setSubmitting(false); }
  };

  const toggleAll = (status) => setRoster(r => r.map(s => ({ ...s, status })));
  const toggleStudent = (id) => setRoster(r => r.map(s => s.id === id ? { ...s, status: s.status === 'PRESENT' ? 'ABSENT' : 'PRESENT' } : s));

  const presentCount = roster.filter(s => s.status === 'PRESENT').length;
  const absentCount  = roster.length - presentCount;

  return (
    <div className="animate-fade-up">
      <div className="page-header">
        <div className="page-title-group">
          <h1 className="page-title">Take Attendance</h1>
          <p className="page-subtitle">
            {isHod
              ? 'Start attendance sessions on behalf of faculty in your department'
              : fromTimetable && timetableSubjectName
              ? `Opened from timetable: ${timetableSubjectName}`
              : 'Generate QR codes or manually mark student attendance'}
          </p>
        </div>
        {/* Mode toggle — QR vs Manual */}
        {!isHod && !session && (
          <div style={{ display:'flex', gap:3, background:'var(--bg-inset)', border:'1px solid var(--border-medium)', borderRadius:'var(--r-md)', padding:3 }}>
            {[{k:'qr',label:'📱 QR Mode'},{k:'manual',label:'📋 Manual Roster'}].map(v => (
              <button key={v.k} onClick={() => { setMode(v.k); setManualDone(false); setMsg(''); }} style={{ padding:'6px 14px', border:'none', borderRadius:'calc(var(--r-md) - 2px)', cursor:'pointer', fontSize:12.5, fontWeight:600, fontFamily:'inherit', background:mode===v.k?'var(--bg-card)':'transparent', color:mode===v.k?'var(--text-primary)':'var(--text-tertiary)', boxShadow:mode===v.k?'var(--shadow-card)':'none', transition:'all 0.15s' }}>
                {v.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Timetable origin banner */}
      {fromTimetable && timetableSubjectName && (
        <div style={{ display:'flex', alignItems:'center', gap:10, padding:'10px 16px', background:'var(--accent-subtle)', border:'1px solid var(--accent-ring)', borderRadius:'var(--r-lg)', marginBottom:18, fontSize:13 }}>
          <span style={{ fontSize:16 }}>📅</span>
          <div>
            <span style={{ fontWeight:600, color:'var(--accent-dark)' }}>Opened from Timetable</span>
            <span style={{ color:'var(--text-secondary)', marginLeft:6 }}>
              — {timetableSubjectName} · Section {timetableSection || 'A'}
            </span>
          </div>
        </div>
      )}

      {/* Alerts */}
      {msg && (
        <div
          className={`alert ${msg.startsWith('✅') ? 'alert-success' : 'alert-warning'}`}
          style={{ marginBottom: 18 }}
        >
          <span className="alert-icon">{msg.startsWith('✅') ? '✅' : '⚠️'}</span>
          <div className="alert-content">{msg}</div>
          <button onClick={() => setMsg('')} style={{ background:'none', border:'none', cursor:'pointer', opacity:0.5, fontSize:13, padding:0, flexShrink:0 }}>✕</button>
        </div>
      )}

      {/* Timetable deep-link context banner */}
      {fromTimetable && timetableSubjectName && !session && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 12, padding: '10px 16px',
          background: 'linear-gradient(90deg, var(--accent-subtle), transparent)',
          border: '1px solid var(--accent-ring)', borderRadius: 'var(--r-lg)',
          marginBottom: 18,
        }}>
          <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--accent)', flexShrink: 0, animation: 'pulse 1.5s ease-in-out infinite' }} />
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--accent-dark)' }}>
              From Timetable: {timetableSubjectName}
              {timetableSection && ` · Section ${timetableSection}`}
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--text-tertiary)', marginTop: 2 }}>
              {searchParams.get('day') && `${searchParams.get('day')} `}
              {searchParams.get('startTime')} – {searchParams.get('endTime')}
              {' · '}Select matching subject below and start the session
            </div>
          </div>
          <span className="badge badge-primary" style={{ fontSize: 10 }}>Timetable Slot</span>
        </div>
      )}

      {/* HOD: Faculty picker */}
      {isHod && !session && (
        <div className="hod-context-banner">
          <div className="hod-context-label">Starting session for</div>
          <select
            className="form-control"
            style={{ maxWidth: 300, marginBottom: 0 }}
            value={selectedFaculty}
            onChange={e => setSelectedFaculty(e.target.value)}
          >
            <option value="">— Select a faculty member —</option>
            {facultyList.map(f => (
              <option key={f.id} value={f.id}>{f.name} ({f.email})</option>
            ))}
          </select>
          {selectedFacultyObj && (
            <span className="badge badge-primary">{selectedFacultyObj.name}</span>
          )}
          {isHod && !selectedFaculty && (
            <span style={{ fontSize: 11.5, color: 'var(--warning)', fontWeight: 500 }}>
              Select a faculty member to see their subjects
            </span>
          )}
        </div>
      )}

      {!session ? (
        <div className="grid-2">
          {/* Setup card */}
          <div className="card">
            <div className="card-header">
              <div className="card-title">Start Attendance Session</div>
            </div>

            <div className="form-group">
              <label className="form-label">Select Subject <span style={{ color: 'var(--danger)' }}>*</span></label>
              {subjectsLoading ? (
                <div style={{ fontSize: 13, color: 'var(--text-tertiary)', padding: '9px 0' }}>Loading subjects…</div>
              ) : (
                <select
                  className="form-control"
                  value={selectedSubject}
                  onChange={e => setSelectedSubject(e.target.value)}
                  disabled={isHod && !selectedFaculty}
                >
                  <option value="">
                    {isHod && !selectedFaculty
                      ? '— Select a faculty first —'
                      : subjects.length === 0 ? '— No subjects available —'
                      : '— Choose Subject —'}
                  </option>
                  {subjects.map(fs => (
                    <option key={fs.id} value={fs.subject?.id}>
                      {fs.subject?.name} ({fs.subject?.code}) · Sec {fs.section}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="form-group">
              <label className="form-label">Section</label>
              <div style={{ display: 'flex', gap: 8 }}>
                {['A', 'B', 'C', 'D'].map(s => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSelectedSection(s)}
                    style={{
                      flex: 1, padding: '9px',
                      border: `1.5px solid ${selectedSection === s ? 'var(--accent)' : 'var(--border-medium)'}`,
                      borderRadius: 'var(--r-md)',
                      cursor: 'pointer', fontWeight: 700, fontSize: 15,
                      background: selectedSection === s ? 'var(--accent-subtle)' : 'var(--bg-card)',
                      color: selectedSection === s ? 'var(--accent)' : 'var(--text-tertiary)',
                      transition: 'all 0.15s', fontFamily: 'inherit',
                    }}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <button
              className="btn btn-primary btn-full btn-lg"
              onClick={startSession}
              disabled={starting || loading || !selectedSubject || (isHod && !selectedFaculty)}
            >
              {starting ? 'Starting session…' : '📱 Start QR Session'}
            </button>

            {isHod && !selectedFaculty && (
              <p style={{ fontSize: 12, color: 'var(--text-tertiary)', marginTop: 10, textAlign: 'center' }}>
                Select a faculty member above before starting a session.
              </p>
            )}
          </div>

          {/* Subjects list */}
          <div className="card">
            <div className="card-header">
              <div className="card-title">
                {isHod && selectedFacultyObj ? `${selectedFacultyObj.name}'s Subjects` : 'My Subjects'}
              </div>
            </div>

            {isHod && !selectedFaculty ? (
              <div className="empty-state">
                <div className="empty-icon">👨‍🏫</div>
                <div className="empty-title">Select a faculty member</div>
                <p className="empty-desc">Choose a faculty above to see their assigned subjects.</p>
              </div>
            ) : subjectsLoading ? (
              <div className="loading-center"><div className="spinner" /></div>
            ) : subjects.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">📚</div>
                <div className="empty-title">No subjects assigned</div>
                <p className="empty-desc">{isHod ? 'This faculty has no subjects assigned yet.' : 'Ask HOD/Admin to assign subjects.'}</p>
              </div>
            ) : (
              subjects.map(fs => (
                <div
                  key={fs.id}
                  className="data-item"
                  onClick={() => setSelectedSubject(String(fs.subject?.id))}
                  style={{
                    marginBottom: 6, cursor: 'pointer',
                    background: String(fs.subject?.id) === String(selectedSubject) ? 'var(--accent-subtle)' : undefined,
                    borderColor: String(fs.subject?.id) === String(selectedSubject) ? 'var(--accent-ring)' : undefined,
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>{fs.subject?.name}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-tertiary)', marginTop: 3, display: 'flex', gap: 6 }}>
                      <span className="badge badge-purple" style={{ fontSize: 10 }}>{fs.subject?.code}</span>
                      <span className="badge badge-info"   style={{ fontSize: 10 }}>Sec {fs.section}</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      ) : (
        /* Active session view */
        <div className="grid-2">
          {/* QR Panel */}
          <div className="card" style={{ textAlign: 'center' }}>
            <div style={{ marginBottom: 14 }}>
              <span className="badge badge-success" style={{ marginBottom: 8 }}>● Live Session</span>
              <div style={{ fontSize: 17, fontWeight: 700, color: 'var(--text-primary)', marginTop: 6 }}>
                {session?.subjectName}
              </div>
              <div style={{ fontSize: 13, color: 'var(--text-tertiary)', marginTop: 3 }}>
                Section {session?.section} · {session?.subjectCode}
                {isHod && selectedFacultyObj && ` · ${selectedFacultyObj.name}`}
              </div>
            </div>

            {/* QR Code */}
            <div style={{
              display: 'inline-block',
              background: 'white',
              borderRadius: 'var(--r-xl)',
              padding: 16,
              marginBottom: 20,
              boxShadow: '0 0 0 1px var(--border-light), var(--shadow-lg)',
            }}>
              <QRCodeCanvas value={qrPayload} size={200} level="H" includeMargin={false} />
            </div>

            {/* Timer */}
            <div style={{ marginBottom: 18 }}>
              <div style={{
                fontSize: 48, fontWeight: 700,
                fontFamily: 'JetBrains Mono, monospace',
                color: timerColor, lineHeight: 1, marginBottom: 4,
                transition: 'color 0.5s',
              }}>
                {mins}:{secs}
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-tertiary)', fontWeight: 600, letterSpacing: '0.07em', textTransform: 'uppercase' }}>
                Time Remaining
              </div>
              <div className="progress-track" style={{ marginTop: 10 }}>
                <div className="progress-fill" style={{ width: `${(timeLeft / 300) * 100}%`, background: timerColor, transition: 'width 1s linear, background 0.5s' }} />
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
              <div style={{
                background: 'var(--success-subtle)', border: '1px solid var(--success-border)',
                borderRadius: 'var(--r-md)', padding: '8px 16px',
                fontSize: 13, fontWeight: 600, color: 'var(--success)',
              }}>
                ✅ {attendance.length} Present
              </div>
              <button className="btn btn-danger btn-sm" onClick={closeSession}>
                Close Session
              </button>
            </div>
          </div>

          {/* Live attendance list */}
          <div className="card">
            <div className="card-header">
              <div className="card-title">Students Present</div>
              <span className="badge badge-success">{attendance.length}</span>
            </div>

            {attendance.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">📱</div>
                <div className="empty-title">Waiting for scans</div>
                <p className="empty-desc">Ask students to open the portal and scan the QR code.</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 400, overflowY: 'auto' }}>
                {attendance.map((a, i) => (
                  <div
                    key={a.id}
                    className="animate-fade-up"
                    style={{
                      display: 'flex', alignItems: 'center', gap: 10,
                      padding: '10px 12px',
                      background: 'var(--success-subtle)',
                      border: '1px solid var(--success-border)',
                      borderRadius: 'var(--r-md)',
                      animationDelay: `${i * 0.05}s`,
                    }}
                  >
                    <div style={{
                      width: 32, height: 32, borderRadius: '50%',
                      background: 'linear-gradient(135deg, var(--success), #0d9488)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 13, fontWeight: 700, color: '#fff', flexShrink: 0,
                    }}>
                      {a.student?.name?.charAt(0)}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, fontSize: 13 }}>{a.student?.name}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>
                        {a.timestamp ? new Date(a.timestamp).toLocaleTimeString() : ''}
                      </div>
                    </div>
                    <span style={{ fontSize: 16 }}>✅</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ════ MANUAL ROSTER MODE ════ */}
      {mode === 'manual' && !isHod && (
        <div style={{ marginTop: 4 }}>
          {subjectsLoading ? (
            <div className="card" style={{ textAlign:'center', padding:32 }}>
              <div className="spinner" style={{ margin:'0 auto 10px' }} />
              <div style={{ fontSize:13, color:'var(--text-tertiary)' }}>Loading subjects…</div>
            </div>
          ) : subjects.length === 0 ? (
            <div className="card">
              <div className="empty-state"><div className="es-icon">📚</div><h3>No subjects assigned</h3></div>
            </div>
          ) : (
            <>
              <div className="card" style={{ marginBottom:16 }}>
                <div style={{ fontWeight:600, fontSize:14, marginBottom:14 }}>Select Subject &amp; Section</div>
                <div className="form-row-2">
                  <div className="form-group" style={{ marginBottom:0 }}>
                    <label className="form-label">Subject</label>
                    <select className="form-control" value={selectedSubject} onChange={e => { setSelectedSubject(e.target.value); setManualDone(false); }}>
                      <option value="">— Select subject —</option>
                      {subjects.map(fs => <option key={fs.id} value={fs.subject?.id}>{fs.subject?.name} ({fs.subject?.code}) · Sec {fs.section}</option>)}
                    </select>
                  </div>
                  <div className="form-group" style={{ marginBottom:0 }}>
                    <label className="form-label">Section</label>
                    <select className="form-control" value={selectedSection} onChange={e => setSelectedSection(e.target.value)}>
                      {['A','B','C','D','E'].map(s => <option key={s}>Section {s}</option>)}
                    </select>
                  </div>
                </div>
              </div>

              {selectedSubject && (rosterLoading ? (
                <div className="card" style={{ textAlign:'center', padding:32 }}>
                  <div className="spinner" style={{ margin:'0 auto 10px' }} />
                  <div style={{ fontSize:13, color:'var(--text-tertiary)' }}>Loading roster…</div>
                </div>
              ) : roster.length === 0 ? (
                <div className="card"><div className="empty-state"><div className="es-icon">👥</div><h3>No students found</h3></div></div>
              ) : manualDone ? (
                <div className="card" style={{ textAlign:'center', padding:36 }}>
                  <div style={{ fontSize:48, marginBottom:12 }}>✅</div>
                  <h3 style={{ fontWeight:700, fontSize:18, color:'var(--text-primary)', marginBottom:6 }}>Attendance Submitted!</h3>
                  <p style={{ color:'var(--text-tertiary)', fontSize:13 }}>{presentCount} present · {absentCount} absent · {roster.length} total</p>
                  <button className="btn btn-outline" style={{ marginTop:16 }} onClick={() => { setManualDone(false); setRoster(r => r.map(s => ({...s, status:'PRESENT'}))); }}>Take Again</button>
                </div>
              ) : (
                <div className="card">
                  <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:14, flexWrap:'wrap', gap:10 }}>
                    <div>
                      <div style={{ fontWeight:600, fontSize:14, color:'var(--text-primary)' }}>Roster — {roster.length} students</div>
                      <div style={{ fontSize:12, color:'var(--text-tertiary)', marginTop:2 }}>
                        <span style={{ color:'var(--success)', fontWeight:600 }}>{presentCount} Present</span>
                        {" · "}
                        <span style={{ color:'var(--danger)', fontWeight:600 }}>{absentCount} Absent</span>
                      </div>
                    </div>
                    <div style={{ display:'flex', gap:6 }}>
                      <button className="btn btn-success btn-sm" onClick={() => toggleAll('PRESENT')}>✅ All Present</button>
                      <button className="btn btn-danger-soft btn-sm" onClick={() => toggleAll('ABSENT')}>❌ All Absent</button>
                    </div>
                  </div>
                  <div style={{ display:'flex', flexDirection:'column', gap:6, marginBottom:18, maxHeight:440, overflowY:'auto' }}>
                    {roster.map((s, i) => (
                      <div key={s.id} onClick={() => toggleStudent(s.id)} style={{ display:'flex', alignItems:'center', gap:12, padding:'10px 14px', borderRadius:'var(--r-md)', cursor:'pointer', transition:'all 0.12s', background:s.status==='PRESENT'?'var(--success-bg)':'var(--danger-bg)', border:`1px solid ${s.status==='PRESENT'?'var(--success-ring)':'var(--danger-ring)'}` }}>
                        <div style={{ fontSize:11, color:'var(--text-tertiary)', fontFamily:'JetBrains Mono,monospace', width:22, textAlign:'right', flexShrink:0 }}>{i+1}</div>
                        <div style={{ width:30, height:30, borderRadius:'50%', background:s.status==='PRESENT'?'var(--success)':'var(--danger)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:12, fontWeight:700, color:'white', flexShrink:0 }}>
                          {s.name?.charAt(0)}
                        </div>
                        <div style={{ flex:1 }}>
                          <div style={{ fontWeight:600, fontSize:13, color:'var(--text-primary)' }}>{s.name}</div>
                          {s.email && <div style={{ fontSize:11, color:'var(--text-tertiary)' }}>{s.email}</div>}
                        </div>
                        <span style={{ fontSize:13, fontWeight:700, color:s.status==='PRESENT'?'var(--success)':'var(--danger)' }}>
                          {s.status==='PRESENT'?'✅ Present':'❌ Absent'}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div style={{ display:'flex', gap:10, alignItems:'center' }}>
                    <button className="btn btn-primary" disabled={submitting} onClick={submitManual} style={{ minWidth:180 }}>
                      {submitting ? '⏳ Submitting…' : `Submit Attendance (${presentCount}/${roster.length})`}
                    </button>
                    <span style={{ fontSize:12, color:'var(--text-tertiary)' }}>Click any student to toggle</span>
                  </div>
                </div>
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
}
