import React, { useEffect, useState } from 'react';
import { facultyService } from '../services/facultyService';
import api from '../services/api';

export default function AttendanceHistory() {
  const [subjects, setSubjects] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState('');
  const [sessions, setSessions] = useState([]);
  const [expandedSession, setExpandedSession] = useState(null);
  const [sessionStudents, setSessionStudents] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    facultyService.getMySubjects().then(r => setSubjects(r.data.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (!selectedSubject) return;
    setLoading(true);
    api.get(`/faculty/attendance/history/${selectedSubject}`)
      .then(r => setSessions(r.data.data || []))
      .catch(() => setSessions([]))
      .finally(() => setLoading(false));
  }, [selectedSubject]);

  const loadSessionStudents = async (sessionId) => {
    if (sessionStudents[sessionId]) return;
    try {
      const r = await facultyService.getSessionAttendance(sessionId);
      setSessionStudents(p => ({ ...p, [sessionId]: r.data.data || [] }));
    } catch {}
  };

  const toggleSession = (id) => {
    if (expandedSession === id) { setExpandedSession(null); return; }
    setExpandedSession(id);
    loadSessionStudents(id);
  };

  const subjectName = subjects.find(s => String(s.subject?.id) === String(selectedSubject))?.subject?.name || '';

  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 24 }}>📋 Attendance History</h1>

      <div className="card" style={{ marginBottom: 20 }}>
        <div className="form-group" style={{ margin: 0, maxWidth: 400 }}>
          <label>Select Subject</label>
          <select className="form-control" value={selectedSubject}
            onChange={e => { setSelectedSubject(e.target.value); setSessions([]); setExpandedSession(null); }}>
            <option value="">— Choose Subject —</option>
            {subjects.map(fs => (
              <option key={fs.id} value={fs.subject?.id}>
                {fs.subject?.name} ({fs.subject?.code}) · Sec {fs.section}
              </option>
            ))}
          </select>
        </div>
      </div>

      {!selectedSubject ? (
        <div className="card" style={{ textAlign: 'center', padding: 60 }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>📋</div>
          <p style={{ color: 'rgba(255,255,255,0.4)' }}>Select a subject to view attendance history</p>
        </div>
      ) : loading ? (
        <div className="card" style={{ textAlign: 'center', padding: 60 }}>
          <div style={{ fontSize: 36 }}>⏳</div>
        </div>
      ) : sessions.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 60 }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>📭</div>
          <p style={{ color: 'rgba(255,255,255,0.4)' }}>No attendance sessions found for {subjectName}</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="card" style={{ padding: '12px 20px', background: '#f8fafc' }}>
            <div style={{ fontWeight: 700, color: '#f0f4ff' }}>{subjectName}</div>
            <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.4)', marginTop: 2 }}>
              {sessions.length} session{sessions.length !== 1 ? 's' : ''} recorded
            </div>
          </div>
          {sessions.map(s => {
            const isOpen = expandedSession === s.id;
            const students = sessionStudents[s.id] || [];
            const date = s.startTime ? new Date(s.startTime) : null;
            return (
              <div key={s.id} style={{ background: 'rgba(255,255,255,0.04)', borderRadius: 12, border: '1px solid rgba(255,255,255,0.08)', overflow: 'hidden' }}>
                <div
                  onClick={() => toggleSession(s.id)}
                  style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '14px 20px', cursor: 'pointer',
                    background: isOpen ? '#f0f9ff' : 'white', transition: 'background 0.15s' }}>
                  <div style={{ width: 42, height: 42, borderRadius: 10, background: s.status === 'CLOSED' ? '#dcfce7' : s.status === 'EXPIRED' ? '#fee2e2' : '#dbeafe',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, flexShrink: 0 }}>
                    {s.status === 'CLOSED' ? '✅' : s.status === 'EXPIRED' ? '⛔' : '🔵'}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>
                      {date ? date.toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'short', day: 'numeric' }) : '—'}
                    </div>
                    <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.4)', marginTop: 2 }}>
                      {date ? date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : ''}
                      {s.section ? ` · Section ${s.section}` : ''}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span style={{
                      padding: '3px 12px', borderRadius: 20, fontSize: 12, fontWeight: 700,
                      background: s.status === 'CLOSED' ? '#dcfce7' : s.status === 'EXPIRED' ? '#fee2e2' : '#dbeafe',
                      color: s.status === 'CLOSED' ? '#15803d' : s.status === 'EXPIRED' ? '#dc2626' : '#1d4ed8'
                    }}>{s.status}</span>
                  </div>
                  <div style={{ fontSize: 18, color: '#94a3b8', marginLeft: 8 }}>
                    {isOpen ? '▲' : '▼'}
                  </div>
                </div>
                {isOpen && (
                  <div style={{ padding: '0 20px 16px', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                    {students.length === 0 ? (
                      <p style={{ color: '#94a3b8', fontSize: 13, padding: '12px 0' }}>No students marked present in this session.</p>
                    ) : (
                      <>
                        <div style={{ fontSize: 13, fontWeight: 600, color: '#059669', padding: '12px 0 8px' }}>
                          ✅ {students.length} student{students.length !== 1 ? 's' : ''} marked present
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 8 }}>
                          {students.map((a, idx) => (
                            <div key={a.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px',
                              background: '#f0fdf4', borderRadius: 8, border: '1px solid #bbf7d0' }}>
                              <div style={{ width: 26, height: 26, borderRadius: '50%', background: '#059669', color: 'white',
                                display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, flexShrink: 0 }}>
                                {idx + 1}
                              </div>
                              <div style={{ minWidth: 0 }}>
                                <div style={{ fontSize: 13, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                  {a.student?.name}
                                </div>
                                <div style={{ fontSize: 11, color: '#16a34a' }}>
                                  {a.timestamp ? new Date(a.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : ''}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
