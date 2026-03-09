/**
 * StudentSubjects.js
 * Shows the student their:
 * - Current program + semester info
 * - All subjects mapped to their semester (CORE + LAB)
 * - Available electives + their chosen electives
 */
import React, { useEffect, useState } from 'react';
import { studentService } from '../services/studentService';
import { useAuth } from '../context/AuthContext';
import { PageLoader, EmptyState, Alert, Badge } from '../components/UI';
import api from '../services/api';

const TYPE_COLOR = { CORE: 'badge-primary', LAB: 'badge-cyan', ELECTIVE: 'badge-warning' };
const TYPE_ICON  = { CORE: '📘', LAB: '🔬', ELECTIVE: '🎯' };
const SEM_LABEL  = n => (['','1st','2nd','3rd','4th','5th','6th','7th','8th','9th','10th'][n] || `${n}th`);

export default function StudentSubjects() {
  const { user } = useAuth();

  const [programInfo, setProgramInfo] = useState(null);
  const [loading, setLoading]         = useState(true);
  const [tab, setTab]                 = useState('subjects'); // subjects | electives
  const [msg, setMsg]                 = useState(null);
  const [enrolling, setEnrolling]     = useState(null); // programSubjectId being enrolled/dropped

  const load = async () => {
    setLoading(true);
    try {
      const r = await studentService.getMyProgram();
      setProgramInfo(r.data.data || null);
    } catch { setProgramInfo(null); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const flash = (type, text) => {
    setMsg({ type, text });
    setTimeout(() => setMsg(null), 4000);
  };

  const handleEnroll = async (psId) => {
    setEnrolling(psId);
    try {
      await studentService.enrollElective(psId);
      flash('success', '✅ Enrolled in elective!');
      await load();
    } catch (err) {
      flash('error', err.response?.data?.message || 'Failed to enroll');
    } finally { setEnrolling(null); }
  };

  const handleDrop = async (psId) => {
    if (!window.confirm('Drop this elective?')) return;
    setEnrolling(psId);
    try {
      await studentService.dropElective(psId);
      flash('success', 'Elective dropped.');
      await load();
    } catch (err) {
      flash('error', 'Failed to drop elective');
    } finally { setEnrolling(null); }
  };

  if (loading) return <PageLoader text="Loading your subjects…" />;

  const { program, semester, section, rollNumber, batch, subjects = [], electives = [] } = programInfo || {};
  const enrolledIds = new Set(electives.map(e => e.programSubject?.id));

  const coreSubjects     = subjects.filter(s => s.subjectType !== 'ELECTIVE');
  const electiveSubjects = subjects.filter(s => s.subjectType === 'ELECTIVE');

  return (
    <div className="animate-fade-up">

      {/* ── Page Header ── */}
      <div className="page-header">
        <div className="page-title-group">
          <h1 className="page-title">My Subjects</h1>
          <p className="page-subtitle">
            {program
              ? `${program.name} · ${SEM_LABEL(semester)} Semester${section ? ` · Section ${section}` : ''}`
              : 'Your enrolled subjects for this semester'}
          </p>
        </div>
        {program && (
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <span className="badge badge-primary">{program.code}</span>
            <span className="badge badge-gray">Sem {semester}</span>
            {section && <span className="badge badge-gray">Sec {section}</span>}
            {rollNumber && <span className="badge badge-gray" style={{ fontFamily: 'JetBrains Mono, monospace' }}>{rollNumber}</span>}
            {batch && <span className="badge badge-gray">Batch {batch}</span>}
          </div>
        )}
      </div>

      {msg && <Alert type={msg.type === 'success' ? 'success' : 'error'} onClose={() => setMsg(null)}>{msg.text}</Alert>}

      {!program ? (
        <div className="card">
          <EmptyState
            icon="🎓"
            title="No program assigned"
            desc="You haven't been assigned to a program yet. Contact your HOD or Admin."
          />
        </div>
      ) : (
        <>
          {/* ── Program Info Card ── */}
          <div className="card" style={{ marginBottom: 20, padding: '18px 20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
              <div style={{ width: 44, height: 44, borderRadius: 12, background: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, flexShrink: 0 }}>
                🎓
              </div>
              <div style={{ flex: 1, minWidth: 200 }}>
                <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)', letterSpacing: '-0.01em' }}>
                  {program.name}
                </div>
                <div style={{ fontSize: 12.5, color: 'var(--text-tertiary)', marginTop: 2 }}>
                  {program.description || `${program.totalSemesters}-semester program${program.duration ? ` · ${program.duration}` : ''}`}
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '6px 20px', textAlign: 'center' }}>
                {[
                  { label: 'Total Sems', value: program.totalSemesters },
                  { label: 'Current',    value: `Sem ${semester}` },
                  { label: 'Subjects',   value: coreSubjects.length + electives.length },
                ].map(s => (
                  <div key={s.label}>
                    <div style={{ fontSize: 18, fontWeight: 600, fontFamily: 'JetBrains Mono, monospace', color: 'var(--text-primary)', lineHeight: 1 }}>{s.value}</div>
                    <div style={{ fontSize: 10.5, color: 'var(--text-tertiary)', marginTop: 2 }}>{s.label}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Semester progress bar */}
            <div style={{ marginTop: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, color: 'var(--text-tertiary)', marginBottom: 6 }}>
                <span>Semester Progress</span>
                <span style={{ fontFamily: 'JetBrains Mono, monospace', fontWeight: 500 }}>
                  {semester}/{program.totalSemesters}
                </span>
              </div>
              <div style={{ height: 6, background: 'var(--bg-muted)', borderRadius: 3, overflow: 'hidden' }}>
                <div style={{
                  height: '100%', borderRadius: 3,
                  background: 'linear-gradient(90deg, var(--accent), var(--accent-light))',
                  width: `${(semester / program.totalSemesters) * 100}%`,
                  transition: 'width 0.6s ease',
                }} />
              </div>
            </div>
          </div>

          {/* ── Tabs ── */}
          <div className="tabs" style={{ marginBottom: 20 }}>
            <button
              className={`tab-btn ${tab === 'subjects' ? 'active' : ''}`}
              onClick={() => setTab('subjects')}
            >
              My Subjects ({coreSubjects.length})
            </button>
            {(electiveSubjects.length > 0 || electives.length > 0) && (
              <button
                className={`tab-btn ${tab === 'electives' ? 'active' : ''}`}
                onClick={() => setTab('electives')}
              >
                Electives ({electives.length} enrolled)
              </button>
            )}
          </div>

          {/* ── Subjects Tab ── */}
          {tab === 'subjects' && (
            <>
              {coreSubjects.length === 0 ? (
                <div className="card">
                  <EmptyState
                    icon="📚"
                    title="No subjects for this semester"
                    desc="Your admin hasn't mapped subjects to your current semester yet. Check back later."
                  />
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: 14 }}>
                  {coreSubjects.map((ps, i) => (
                    <SubjectCard key={ps.id} ps={ps} idx={i} />
                  ))}
                </div>
              )}
            </>
          )}

          {/* ── Electives Tab ── */}
          {tab === 'electives' && (
            <>
              {/* Enrolled electives */}
              {electives.length > 0 && (
                <div style={{ marginBottom: 24 }}>
                  <div style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-tertiary)', marginBottom: 10, textTransform: 'uppercase', letterSpacing: '0.06em', fontFamily: 'JetBrains Mono, monospace' }}>
                    My Enrolled Electives ({electives.length})
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: 12 }}>
                    {electives.map((e, i) => (
                      <SubjectCard
                        key={e.id}
                        ps={e.programSubject}
                        idx={i}
                        isEnrolled
                        onDrop={() => handleDrop(e.programSubject?.id)}
                        dropping={enrolling === e.programSubject?.id}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Available electives to enroll */}
              {electiveSubjects.length > 0 && (
                <>
                  <div style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-tertiary)', marginBottom: 10, textTransform: 'uppercase', letterSpacing: '0.06em', fontFamily: 'JetBrains Mono, monospace' }}>
                    Available Electives
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: 12 }}>
                    {electiveSubjects.map((ps, i) => {
                      const isEnrolled = enrolledIds.has(ps.id);
                      return (
                        <SubjectCard
                          key={ps.id}
                          ps={ps}
                          idx={i}
                          isEnrolled={isEnrolled}
                          onEnroll={!isEnrolled ? () => handleEnroll(ps.id) : undefined}
                          onDrop={isEnrolled ? () => handleDrop(ps.id) : undefined}
                          enrolling={enrolling === ps.id}
                        />
                      );
                    })}
                  </div>
                </>
              )}

              {electiveSubjects.length === 0 && electives.length === 0 && (
                <div className="card">
                  <EmptyState
                    icon="🎯"
                    title="No electives available"
                    desc="No elective subjects have been mapped to your current semester yet."
                  />
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}

/* ── Individual subject card ── */
function SubjectCard({ ps, idx, isEnrolled, onEnroll, onDrop, enrolling, dropping }) {
  const [facList, setFacList] = useState([]);

  useEffect(() => {
    if (!ps?.id) return;
    api.get(`/programs/subjects/${ps.id}/faculty`)
      .then(r => setFacList(r.data.data || []))
      .catch(() => {});
  }, [ps?.id]);

  if (!ps) return null;

  const typeColor = TYPE_COLOR[ps.subjectType] || 'badge-gray';
  const typeIcon  = TYPE_ICON[ps.subjectType]  || '📚';

  return (
    <div
      className="card animate-fade-up"
      style={{
        borderLeft: `3px solid ${
          ps.subjectType === 'CORE'     ? 'var(--accent)'   :
          ps.subjectType === 'LAB'      ? 'var(--info)'     :
          isEnrolled                    ? 'var(--success)'  : 'var(--warning)'
        }`,
        animationDelay: `${idx * 0.04}s`,
      }}
    >
      {/* Subject name + code */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 3 }}>
            <span style={{ fontSize: 15 }}>{typeIcon}</span>
            <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', lineHeight: 1.3 }}>
              {ps.subject?.name}
            </span>
          </div>
          <div style={{ fontSize: 11, fontFamily: 'JetBrains Mono, monospace', color: 'var(--text-tertiary)' }}>
            {ps.subject?.code}
            {ps.subject?.department && ` · ${ps.subject.department.name}`}
          </div>
        </div>
        {isEnrolled && (
          <span style={{ fontSize: 15, flexShrink: 0 }}>✅</span>
        )}
      </div>

      {/* Tags */}
      <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginBottom: 12 }}>
        <span className={`badge ${typeColor}`}>{ps.subjectType}</span>
        {ps.subject?.credits > 0 && (
          <span className="badge badge-gray">{ps.subject.credits} credits</span>
        )}
        {ps.subject?.semester > 0 && (
          <span className="badge badge-gray">Sem {ps.subject.semester}</span>
        )}
      </div>

      {/* Faculty */}
      <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 10 }}>
        <div style={{ fontSize: 10.5, fontWeight: 600, color: 'var(--text-tertiary)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.05em', fontFamily: 'JetBrains Mono, monospace' }}>
          Faculty
        </div>
        {facList.length === 0 ? (
          <div style={{ fontSize: 12, color: 'var(--text-tertiary)', fontStyle: 'italic' }}>
            Not yet assigned
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            {facList.map(fs => (
              <div key={fs.id} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ width: 24, height: 24, borderRadius: '50%', background: 'linear-gradient(135deg, #0369a1, #0d9488)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 700, color: 'white', flexShrink: 0 }}>
                  {fs.faculty?.name?.charAt(0)}
                </div>
                <div>
                  <div style={{ fontSize: 12.5, fontWeight: 500, color: 'var(--text-primary)' }}>{fs.faculty?.name}</div>
                  {fs.section && <div style={{ fontSize: 10.5, color: 'var(--text-tertiary)' }}>Section {fs.section}</div>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Elective enroll/drop button */}
      {(onEnroll || onDrop) && (
        <div style={{ marginTop: 12, paddingTop: 10, borderTop: '1px solid var(--border-subtle)' }}>
          {onEnroll && (
            <button
              className="btn btn-success btn-sm w-full"
              disabled={enrolling}
              onClick={onEnroll}
            >
              {enrolling ? '⏳ Enrolling…' : '+ Enroll in this Elective'}
            </button>
          )}
          {onDrop && (
            <button
              className="btn btn-danger-soft btn-sm w-full"
              disabled={dropping}
              onClick={onDrop}
            >
              {dropping ? '⏳ Dropping…' : 'Drop Elective'}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
