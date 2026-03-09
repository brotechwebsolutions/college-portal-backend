import React, { useEffect, useState } from 'react';
import { facultyService } from '../services/facultyService';
import { hodService } from '../services/hodService';
import { useAuth } from '../context/AuthContext';

const EXAM_TYPES = [
  { value:'MID1',     label:'Mid Exam 1',  color:'#0891b2' },
  { value:'MID2',     label:'Mid Exam 2',  color:'#6d28d9' },
  { value:'FINAL',    label:'Final Exam',  color:'#dc2626' },
  { value:'INTERNAL', label:'Internal',    color:'#059669' },
  { value:'QUIZ',     label:'Quiz',        color:'#d97706' },
];

export default function FacultyMarks() {
  const { user } = useAuth();
  const isHod = user?.role === 'HOD';

  // HOD-specific state
  const [facultyList, setFacultyList]   = useState([]);
  const [selectedFaculty, setSelectedFaculty] = useState('');

  // Shared state
  const [subjects, setSubjects]         = useState([]);
  const [students, setStudents]         = useState([]);
  const [existingMarks, setExistingMarks] = useState([]);
  const [tab, setTab]                   = useState('enter');
  const [form, setForm] = useState({
    studentId: '', subjectId: '', examType: 'MID1',
    marksObtained: '', totalMarks: '100'
  });
  const [msg, setMsg]                   = useState('');
  const [error, setError]               = useState('');
  const [loading, setLoading]           = useState(false);
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [subjectsLoading, setSubjectsLoading] = useState(false);

  // Load faculty list for HOD
  useEffect(() => {
    if (!isHod) return;
    hodService.getFaculty()
      .then(r => setFacultyList(r.data.data || []))
      .catch(() => {});
  }, [isHod]);

  // Load subjects — for FACULTY: own subjects; for HOD: selected faculty's subjects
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
    // Reset subject/student selection when faculty changes
    setForm(f => ({ ...f, subjectId: '', studentId: '' }));
    setStudents([]);
  }, [isHod, selectedFaculty]);

  // Load students when subject changes
  useEffect(() => {
    if (!form.subjectId) { setStudents([]); return; }
    setStudentsLoading(true);
    const fetch = isHod
      ? hodService.getStudentsForSubject(form.subjectId)
      : facultyService.getStudentsForSubject(form.subjectId);
    fetch
      .then(r => setStudents(r.data.data || []))
      .catch(() => setStudents([]))
      .finally(() => setStudentsLoading(false));
    // Load existing marks
    facultyService.getSubjectMarks(form.subjectId)
      .then(r => setExistingMarks(r.data.data || []))
      .catch(() => setExistingMarks([]));
  }, [form.subjectId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMsg(''); setError(''); setLoading(true);
    try {
      const payload = {
        studentId: Number(form.studentId),
        subjectId: Number(form.subjectId),
        examType: form.examType,
        marksObtained: Number(form.marksObtained),
        totalMarks: Number(form.totalMarks),
      };
      if (!payload.studentId || !payload.subjectId) {
        setError('Please select a subject and student.'); setLoading(false); return;
      }
      if (payload.marksObtained > payload.totalMarks) {
        setError('Marks obtained cannot exceed total marks.'); setLoading(false); return;
      }
      await facultyService.enterMarks(payload);
      const student = students.find(s => String(s.id) === String(form.studentId));
      setMsg(`Marks saved for ${student?.name || 'student'} — ${form.examType}`);
      setForm(f => ({ ...f, studentId: '', marksObtained: '' }));
      facultyService.getSubjectMarks(form.subjectId)
        .then(r => setExistingMarks(r.data.data || []))
        .catch(() => {});
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save marks');
    } finally { setLoading(false); }
  };

  const pct = form.marksObtained && form.totalMarks
    ? ((Number(form.marksObtained) / Number(form.totalMarks)) * 100).toFixed(1)
    : null;
  const grade = pct
    ? (pct >= 90 ? 'A+' : pct >= 80 ? 'A' : pct >= 70 ? 'B' : pct >= 60 ? 'C' : pct >= 50 ? 'D' : 'F')
    : null;

  const selectedSubjObj = subjects.find(fs => String(fs.subject?.id) === String(form.subjectId));
  const selectedFacultyObj = facultyList.find(f => String(f.id) === String(selectedFaculty));

  return (
    <div className="animate-fade-up">
      <div className="page-header">
        <div className="page-title-group">
          <h1 className="page-title">Marks Management</h1>
          <p className="page-subtitle">
            {isHod
              ? 'Enter marks on behalf of faculty in your department'
              : 'Enter examination marks for students in your subjects'}
          </p>
        </div>
      </div>

      {/* HOD: Faculty selector banner */}
      {isHod && (
        <div className="hod-context-banner">
          <div className="hod-context-label">Acting on behalf of</div>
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
              Select a faculty member to see their subjects and students
            </span>
          )}
        </div>
      )}

      <div className="tabs">
        {[{ k:'enter', label:'Enter Marks' }, { k:'view', label:'View Marks' }].map(t => (
          <button key={t.k} className={`tab-btn ${tab === t.k ? 'active' : ''}`} onClick={() => setTab(t.k)}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'enter' && (
        <div className="grid-2">
          {/* Form */}
          <div className="card">
            <div className="card-header">
              <div>
                <div className="card-title">Enter Marks</div>
                {selectedSubjObj && (
                  <div className="card-subtitle">{selectedSubjObj.subject?.name} · Sec {selectedSubjObj.section}</div>
                )}
              </div>
            </div>

            {msg   && <div className="alert alert-success" style={{ marginBottom: 14 }}>{msg}</div>}
            {error && <div className="alert alert-error"   style={{ marginBottom: 14 }}>{error}</div>}

            <form onSubmit={handleSubmit}>
              {/* Subject */}
              <div className="form-group">
                <label className="form-label">Subject <span>*</span></label>
                {subjectsLoading ? (
                  <div style={{ fontSize: 13, color: 'var(--text-tertiary)', padding: '9px 0' }}>Loading subjects…</div>
                ) : (
                  <select
                    className="form-control"
                    value={form.subjectId}
                    onChange={e => setForm({ ...form, subjectId: e.target.value, studentId: '' })}
                    required
                    disabled={isHod && !selectedFaculty}
                  >
                    <option value="">
                      {isHod && !selectedFaculty
                        ? '— Select a faculty first —'
                        : subjects.length === 0
                          ? '— No subjects available —'
                          : '— Select Subject —'}
                    </option>
                    {subjects.map(fs => (
                      <option key={fs.id} value={fs.subject?.id}>
                        {fs.subject?.name} ({fs.subject?.code}) — Sec {fs.section}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Student */}
              <div className="form-group">
                <label className="form-label">Student <span>*</span></label>
                {studentsLoading ? (
                  <div style={{ fontSize: 13, color: 'var(--text-tertiary)', padding: '9px 0' }}>Loading students…</div>
                ) : (
                  <select
                    className="form-control"
                    value={form.studentId}
                    onChange={e => setForm({ ...form, studentId: e.target.value })}
                    required
                    disabled={!form.subjectId}
                  >
                    <option value="">
                      {!form.subjectId ? '— Select subject first —' : '— Select Student —'}
                    </option>
                    {students.map(s => (
                      <option key={s.id} value={s.id}>
                        {s.name}{s.rollNumber ? ` (${s.rollNumber})` : ''}{s.section ? ` · Sec ${s.section}` : ''}
                      </option>
                    ))}
                  </select>
                )}
                {form.subjectId && !studentsLoading && students.length === 0 && (
                  <div className="form-hint" style={{ color: 'var(--warning)' }}>
                    No students found for this subject's department and semester. Ensure students have matching department and semester in their profile.
                  </div>
                )}
              </div>

              {/* Exam Type */}
              <div className="form-group">
                <label className="form-label">Exam Type <span>*</span></label>
                <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap', marginTop: 6 }}>
                  {EXAM_TYPES.map(et => (
                    <button
                      key={et.value}
                      type="button"
                      onClick={() => setForm({ ...form, examType: et.value })}
                      style={{
                        padding: '7px 13px',
                        border: `1.5px solid ${form.examType === et.value ? et.color : 'var(--border-medium)'}`,
                        borderRadius: 'var(--r-md)',
                        cursor: 'pointer',
                        fontSize: 12,
                        fontWeight: 600,
                        background: form.examType === et.value ? `${et.color}12` : 'var(--bg-card)',
                        color: form.examType === et.value ? et.color : 'var(--text-tertiary)',
                        transition: 'all 0.15s',
                        fontFamily: 'inherit',
                      }}
                    >
                      {et.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Marks */}
              <div className="form-row-2">
                <div className="form-group">
                  <label className="form-label">Marks Obtained <span>*</span></label>
                  <input
                    type="number" min="0" className="form-control"
                    value={form.marksObtained}
                    onChange={e => setForm({ ...form, marksObtained: e.target.value })}
                    required placeholder="0"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Total Marks <span>*</span></label>
                  <input
                    type="number" min="1" className="form-control"
                    value={form.totalMarks}
                    onChange={e => setForm({ ...form, totalMarks: e.target.value })}
                    required placeholder="100"
                  />
                </div>
              </div>

              {pct && (
                <div style={{
                  background: Number(pct) >= 50 ? 'var(--success-subtle)' : 'var(--danger-subtle)',
                  border: `1px solid ${Number(pct) >= 50 ? 'var(--success-border)' : 'var(--danger-border)'}`,
                  borderRadius: 'var(--r-md)', padding: '10px 14px', marginBottom: 14,
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center'
                }}>
                  <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Percentage</span>
                  <span style={{ fontWeight: 700, fontSize: 17, color: Number(pct) >= 50 ? 'var(--success)' : 'var(--danger)', fontFamily: 'var(--font-mono, monospace)' }}>
                    {pct}% — {grade}
                  </span>
                </div>
              )}

              <button
                type="submit"
                className="btn btn-primary btn-full"
                disabled={loading || (isHod && !selectedFaculty)}
              >
                {loading ? 'Saving…' : 'Save Marks'}
              </button>
            </form>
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
            ) : subjects.map(fs => (
              <div
                key={fs.id}
                onClick={() => setForm(f => ({ ...f, subjectId: String(fs.subject?.id), studentId: '' }))}
                className="data-item"
                style={{
                  marginBottom: 6, cursor: 'pointer',
                  background: String(fs.subject?.id) === String(form.subjectId) ? 'var(--accent-subtle)' : undefined,
                  borderColor: String(fs.subject?.id) === String(form.subjectId) ? 'var(--accent-ring)' : undefined,
                }}
              >
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: 13, color: 'var(--text-primary)' }}>{fs.subject?.name}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-tertiary)', marginTop: 3, display: 'flex', gap: 6 }}>
                    <span className="badge badge-purple" style={{ fontSize: 10 }}>{fs.subject?.code}</span>
                    <span className="badge badge-info"   style={{ fontSize: 10 }}>Sec {fs.section}</span>
                    <span className="badge badge-gray"   style={{ fontSize: 10 }}>Sem {fs.subject?.semester}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'view' && (
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Marks Records</div>
              <div className="card-subtitle">Select a subject to view all recorded marks</div>
            </div>
            <select
              className="form-control"
              style={{ maxWidth: 300 }}
              value={form.subjectId}
              onChange={e => setForm(f => ({ ...f, subjectId: e.target.value }))}
              disabled={isHod && !selectedFaculty}
            >
              <option value="">— Select Subject —</option>
              {subjects.map(fs => (
                <option key={fs.id} value={fs.subject?.id}>
                  {fs.subject?.name} ({fs.subject?.code})
                </option>
              ))}
            </select>
          </div>

          {isHod && !selectedFaculty ? (
            <div className="empty-state"><div className="empty-icon">👨‍🏫</div><div className="empty-title">Select a faculty first</div></div>
          ) : !form.subjectId ? (
            <div className="empty-state"><div className="empty-icon">📊</div><div className="empty-title">Select a subject</div></div>
          ) : existingMarks.length === 0 ? (
            <div className="empty-state"><div className="empty-icon">📭</div><div className="empty-title">No marks entered yet</div></div>
          ) : (
            <div className="table-wrapper">
              <table className="table">
                <thead>
                  <tr><th>Student</th><th>Exam</th><th>Obtained</th><th>Total</th><th>%</th><th>Grade</th></tr>
                </thead>
                <tbody>
                  {existingMarks.map(m => {
                    if (!m) return null;
                    const p = m.totalMarks ? ((m.marksObtained / m.totalMarks) * 100).toFixed(1) : 0;
                    const g = p >= 90 ? 'A+' : p >= 80 ? 'A' : p >= 70 ? 'B' : p >= 60 ? 'C' : p >= 50 ? 'D' : 'F';
                    const color = p >= 50 ? 'var(--success)' : 'var(--danger)';
                    return (
                      <tr key={m.id}>
                        <td style={{ fontWeight: 600 }}>{m.student?.name || '—'}</td>
                        <td><span className="badge badge-purple">{m.examType}</span></td>
                        <td style={{ fontWeight: 700, color }}>{m.marksObtained}</td>
                        <td style={{ color: 'var(--text-tertiary)' }}>{m.totalMarks}</td>
                        <td style={{ fontWeight: 700, color }}>{p}%</td>
                        <td>
                          <span className={`badge ${p >= 50 ? 'badge-success' : 'badge-danger'}`}>{g}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
