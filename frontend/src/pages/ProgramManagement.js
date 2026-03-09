/**
 * ProgramManagement.js — Academic Structure Setup
 * Admin / HOD page for:
 *   1. Creating & managing Programs (B.Tech CSE, BBA, etc.)
 *   2. Mapping subjects → specific semester within a program
 *   3. Assigning faculty to those subjects
 *   4. Viewing full program structure (all semesters at a glance)
 */
import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { adminService } from '../services/adminService';
import api from '../services/api';
import { PageLoader, EmptyState, Alert, Modal, Badge, StatusBadge } from '../components/UI';

const SEM_LABEL = n => (['','1st','2nd','3rd','4th','5th','6th','7th','8th','9th','10th'][n] || `${n}th`);
const TYPE_COLOR = { CORE:'badge-primary', LAB:'badge-cyan', ELECTIVE:'badge-warning' };
const TYPE_ICON  = { CORE:'📘', LAB:'🔬', ELECTIVE:'🎯' };

/* ── Small inline icon ── */
const Ico = ({ ch, style }) => <span style={{ fontSize:14, ...style }}>{ch}</span>;

export default function ProgramManagement() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  // ── Data state ───────────────────────────────────────────────
  const [programs, setPrograms]   = useState([]);
  const [subjects, setSubjects]   = useState([]);
  const [faculty,  setFaculty]    = useState([]);
  const [depts,    setDepts]      = useState([]);
  const [loading,  setLoading]    = useState(true);
  const [msg,      setMsg]        = useState(null); // { type, text }

  // ── Active program ───────────────────────────────────────────
  const [activeProgramId, setActiveProgramId] = useState(null);
  const [structure, setStructure]             = useState(null); // { 1:[...], 2:[...] }
  const [structureLoading, setStructureLoading] = useState(false);
  const [activeSem, setActiveSem]             = useState(1);

  // ── Modals ───────────────────────────────────────────────────
  const [showCreateProgram, setShowCreateProgram] = useState(false);
  const [showEditProgram,   setShowEditProgram]   = useState(null); // program object
  const [showMapSubject,    setShowMapSubject]     = useState(false);
  const [showAssignFaculty, setShowAssignFaculty] = useState(null); // programSubject object
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(null); // { type, id, name, extra }

  // ── Forms ────────────────────────────────────────────────────
  const emptyProgForm = { name:'', code:'', description:'', totalSemesters:8, duration:'4 Years', departmentId:'' };
  const [progForm, setProgForm]     = useState(emptyProgForm);
  const [progSaving, setProgSaving] = useState(false);

  const emptyMapForm = { subjectId:'', semester:1, subjectType:'CORE' };
  const [mapForm, setMapForm]       = useState(emptyMapForm);
  const [mapSaving, setMapSaving]   = useState(false);

  const [assignFacultyId,   setAssignFacultyId]   = useState('');
  const [assignSection,     setAssignSection]     = useState('A');
  const [assignSaving,      setAssignSaving]      = useState(false);
  const [subjectFaculty,    setSubjectFaculty]    = useState([]); // current faculty for the selected ps

  // ── Search / filter ──────────────────────────────────────────
  const [subjectSearch, setSubjectSearch] = useState('');
  const [typeFilter,    setTypeFilter]    = useState('');

  // ── Load base data ───────────────────────────────────────────
  const loadBase = useCallback(async () => {
    setLoading(true);
    try {
      const [pRes, sRes, fRes, dRes] = await Promise.all([
        adminService.getPrograms(),
        adminService.getAllSubjects(),
        api.get('/admin/users/FACULTY').catch(() => api.get('/hod/users/FACULTY')),
        isAdmin ? api.get('/admin/departments') : api.get('/hod/departments'),
      ]);
      const pList = pRes.data.data || [];
      setPrograms(pList);
      setSubjects(sRes.data.data || []);
      setFaculty(fRes.data.data || []);
      setDepts(dRes.data.data || []);
      if (pList.length > 0 && !activeProgramId) {
        setActiveProgramId(pList[0].id);
      }
    } catch (e) {
      console.error(e);
    } finally { setLoading(false); }
  }, [isAdmin, activeProgramId]);

  useEffect(() => { loadBase(); }, []); // eslint-disable-line

  // ── Load structure when active program changes ───────────────
  useEffect(() => {
    if (!activeProgramId) return;
    setStructureLoading(true);
    adminService.getProgramStructure(activeProgramId)
      .then(r => {
        setStructure(r.data.data || {});
        setActiveSem(1);
      })
      .catch(() => setStructure({}))
      .finally(() => setStructureLoading(false));
  }, [activeProgramId]);

  const activeProgram = programs.find(p => p.id === activeProgramId);

  const flash = (type, text) => {
    setMsg({ type, text });
    setTimeout(() => setMsg(null), 4000);
  };

  // ── Program CRUD ─────────────────────────────────────────────
  const handleCreateProgram = async (e) => {
    e.preventDefault();
    setProgSaving(true);
    try {
      await adminService.createProgram({
        ...progForm,
        totalSemesters: Number(progForm.totalSemesters),
        departmentId: progForm.departmentId ? Number(progForm.departmentId) : null,
      });
      flash('success', `✅ Program "${progForm.name}" created!`);
      setProgForm(emptyProgForm);
      setShowCreateProgram(false);
      await loadBase();
    } catch (err) {
      flash('error', err.response?.data?.message || 'Failed to create program');
    } finally { setProgSaving(false); }
  };

  const handleUpdateProgram = async (e) => {
    e.preventDefault();
    setProgSaving(true);
    try {
      await adminService.updateProgram(showEditProgram.id, {
        ...progForm,
        totalSemesters: Number(progForm.totalSemesters),
        departmentId: progForm.departmentId ? Number(progForm.departmentId) : null,
      });
      flash('success', '✅ Program updated!');
      setShowEditProgram(null);
      await loadBase();
    } catch (err) {
      flash('error', err.response?.data?.message || 'Failed to update program');
    } finally { setProgSaving(false); }
  };

  const handleDeleteProgram = async () => {
    try {
      await adminService.deleteProgram(showDeleteConfirm.id);
      flash('success', '✅ Program deactivated');
      setShowDeleteConfirm(null);
      setActiveProgramId(null);
      await loadBase();
    } catch (err) {
      flash('error', 'Failed to delete program');
    }
  };

  // ── Subject Mapping ──────────────────────────────────────────
  const handleMapSubject = async (e) => {
    e.preventDefault();
    setMapSaving(true);
    try {
      await adminService.mapSubjectToProgram(activeProgramId, {
        subjectId: Number(mapForm.subjectId),
        semester: Number(mapForm.semester),
        subjectType: mapForm.subjectType,
      });
      flash('success', '✅ Subject mapped to semester!');
      setMapForm(emptyMapForm);
      setShowMapSubject(false);
      // Reload structure
      const r = await adminService.getProgramStructure(activeProgramId);
      setStructure(r.data.data || {});
    } catch (err) {
      flash('error', err.response?.data?.message || 'Failed to map subject');
    } finally { setMapSaving(false); }
  };

  const handleUnmapSubject = async (subjectId) => {
    try {
      await adminService.unmapSubject(activeProgramId, subjectId);
      flash('success', '✅ Subject removed from program');
      const r = await adminService.getProgramStructure(activeProgramId);
      setStructure(r.data.data || {});
    } catch (err) {
      flash('error', 'Failed to remove subject');
    }
  };

  // ── Faculty Assignment ───────────────────────────────────────
  const openAssignFaculty = async (ps) => {
    setShowAssignFaculty(ps);
    setAssignFacultyId('');
    setAssignSection('A');
    // Load existing faculty for this ps
    try {
      const r = await adminService.getFacultyForProgramSubject(ps.id);
      setSubjectFaculty(r.data.data || []);
    } catch { setSubjectFaculty([]); }
  };

  const handleAssignFaculty = async () => {
    if (!assignFacultyId) return;
    setAssignSaving(true);
    try {
      await adminService.assignFacultyToProgramSubject(
        activeProgramId, showAssignFaculty.id, Number(assignFacultyId), assignSection
      );
      flash('success', '✅ Faculty assigned!');
      const r = await adminService.getFacultyForProgramSubject(showAssignFaculty.id);
      setSubjectFaculty(r.data.data || []);
      setAssignFacultyId('');
      // Reload structure
      const sr = await adminService.getProgramStructure(activeProgramId);
      setStructure(sr.data.data || {});
    } catch (err) {
      flash('error', err.response?.data?.message || 'Failed to assign faculty');
    } finally { setAssignSaving(false); }
  };

  const handleRemoveFaculty = async (facultyId) => {
    try {
      await adminService.removeFacultyFromProgramSubject(activeProgramId, showAssignFaculty.id, facultyId);
      const r = await adminService.getFacultyForProgramSubject(showAssignFaculty.id);
      setSubjectFaculty(r.data.data || []);
      const sr = await adminService.getProgramStructure(activeProgramId);
      setStructure(sr.data.data || {});
      flash('success', 'Faculty removed');
    } catch { flash('error', 'Failed to remove faculty'); }
  };

  // ── Computed ─────────────────────────────────────────────────
  const semSubjects = (structure && activeSem && structure[activeSem]) ? structure[activeSem] : [];

  const filteredSemSubjects = semSubjects.filter(ps => {
    const matchSearch = !subjectSearch || ps.subject?.name?.toLowerCase().includes(subjectSearch.toLowerCase())
      || ps.subject?.code?.toLowerCase().includes(subjectSearch.toLowerCase());
    const matchType = !typeFilter || ps.subjectType === typeFilter;
    return matchSearch && matchType;
  });

  const alreadyMappedIds = new Set(
    Object.values(structure || {}).flat().map(ps => ps.subject?.id)
  );

  const unmappedSubjects = subjects.filter(s => !alreadyMappedIds.has(s.id));

  if (loading) return <PageLoader text="Loading academic structure…" />;

  return (
    <div className="animate-fade-up">

      {/* ── Page Header ── */}
      <div className="page-header">
        <div className="page-title-group">
          <h1 className="page-title">Program Management</h1>
          <p className="page-subtitle">
            Configure academic programs, map subjects to semesters, and assign faculty
          </p>
        </div>
        <div className="page-actions">
          {isAdmin && (
            <button className="btn btn-primary" onClick={() => {
              setProgForm(emptyProgForm);
              setShowCreateProgram(true);
            }}>
              + New Program
            </button>
          )}
        </div>
      </div>

      {/* ── Flash message ── */}
      {msg && (
        <Alert type={msg.type === 'success' ? 'success' : 'error'} onClose={() => setMsg(null)}>
          {msg.text}
        </Alert>
      )}

      {programs.length === 0 ? (
        <div className="card">
          <EmptyState
            icon="🎓"
            title="No programs yet"
            desc="Create your first academic program to start mapping subjects and semesters."
            action={isAdmin && (
              <button className="btn btn-primary" onClick={() => setShowCreateProgram(true)}>
                + Create First Program
              </button>
            )}
          />
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '260px 1fr', gap: 16, alignItems: 'start' }}>

          {/* ── LEFT: Program List ── */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-tertiary)', padding: '0 4px 6px', fontFamily: 'JetBrains Mono, monospace' }}>
              Programs ({programs.length})
            </div>
            {programs.map(p => (
              <div
                key={p.id}
                className="card"
                style={{
                  padding: '12px 14px',
                  cursor: 'pointer',
                  borderColor: activeProgramId === p.id ? 'var(--accent)' : undefined,
                  background: activeProgramId === p.id ? 'var(--accent-subtle)' : undefined,
                  boxShadow: activeProgramId === p.id ? `0 0 0 2px var(--accent-ring), var(--shadow-card)` : undefined,
                  transition: 'all 0.15s',
                }}
                onClick={() => setActiveProgramId(p.id)}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: activeProgramId === p.id ? 'var(--accent-dark)' : 'var(--text-primary)', marginBottom: 2, lineHeight: 1.3 }}>
                      {p.name}
                    </div>
                    <div style={{ fontSize: 10.5, fontFamily: 'JetBrains Mono, monospace', color: 'var(--text-tertiary)', marginBottom: 4 }}>
                      {p.code}
                    </div>
                    <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                      <span className="badge badge-gray">{p.totalSemesters} sem</span>
                      {p.duration && <span className="badge badge-gray">{p.duration}</span>}
                    </div>
                  </div>
                  {isAdmin && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 3, flexShrink: 0 }}>
                      <button className="btn btn-ghost btn-icon-sm" title="Edit" onClick={e => {
                        e.stopPropagation();
                        setProgForm({
                          name: p.name, code: p.code, description: p.description || '',
                          totalSemesters: p.totalSemesters, duration: p.duration || '',
                          departmentId: p.department?.id || '',
                        });
                        setShowEditProgram(p);
                      }}>✏️</button>
                      <button className="btn btn-ghost btn-icon-sm" title="Delete" onClick={e => {
                        e.stopPropagation();
                        setShowDeleteConfirm({ type: 'program', id: p.id, name: p.name });
                      }}>🗑️</button>
                    </div>
                  )}
                </div>
                {p.department && (
                  <div style={{ fontSize: 11, color: 'var(--text-tertiary)', marginTop: 6, paddingTop: 6, borderTop: '1px solid var(--border-subtle)' }}>
                    {p.department.name}
                  </div>
                )}
              </div>
            ))}
            {isAdmin && (
              <button className="btn btn-outline w-full" style={{ marginTop: 4 }} onClick={() => {
                setProgForm(emptyProgForm);
                setShowCreateProgram(true);
              }}>
                + Add Program
              </button>
            )}
          </div>

          {/* ── RIGHT: Program Detail ── */}
          <div style={{ minWidth: 0 }}>
            {!activeProgram ? (
              <div className="card">
                <EmptyState icon="👈" title="Select a program" desc="Click a program on the left to view its structure." />
              </div>
            ) : (
              <>
                {/* Program Info Banner */}
                <div className="card" style={{ marginBottom: 14, padding: '16px 20px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, flexShrink: 0 }}>
                          🎓
                        </div>
                        <div>
                          <div style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-primary)', letterSpacing: '-0.01em' }}>
                            {activeProgram.name}
                          </div>
                          <div style={{ fontSize: 11.5, color: 'var(--text-tertiary)', marginTop: 1 }}>
                            {activeProgram.code}
                            {activeProgram.department ? ` · ${activeProgram.department.name}` : ''}
                            {activeProgram.duration ? ` · ${activeProgram.duration}` : ''}
                          </div>
                        </div>
                      </div>
                      {activeProgram.description && (
                        <p style={{ fontSize: 12.5, color: 'var(--text-tertiary)', marginTop: 8, lineHeight: 1.5 }}>
                          {activeProgram.description}
                        </p>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                      {Object.values(structure || {}).flat().length > 0 && (
                        <span className="badge badge-success">
                          {Object.values(structure || {}).flat().length} subjects mapped
                        </span>
                      )}
                      <span className="badge badge-primary">{activeProgram.totalSemesters} Semesters</span>
                      <button className="btn btn-primary btn-sm" onClick={() => {
                        setMapForm({ ...emptyMapForm, semester: activeSem });
                        setShowMapSubject(true);
                      }}>
                        + Map Subject
                      </button>
                    </div>
                  </div>
                </div>

                {/* Semester Tabs */}
                {structureLoading ? (
                  <div className="card" style={{ padding: 40, textAlign: 'center' }}>
                    <div className="spinner" style={{ margin: '0 auto 10px' }} />
                    <div style={{ fontSize: 13, color: 'var(--text-tertiary)' }}>Loading structure…</div>
                  </div>
                ) : (
                  <>
                    {/* Semester picker + stats */}
                    <div style={{ display: 'flex', gap: 8, marginBottom: 14, overflowX: 'auto', paddingBottom: 4 }}>
                      {Array.from({ length: activeProgram.totalSemesters }, (_, i) => i + 1).map(sem => {
                        const count = (structure?.[sem] || []).length;
                        const isActive = activeSem === sem;
                        return (
                          <button
                            key={sem}
                            onClick={() => setActiveSem(sem)}
                            style={{
                              padding: '7px 12px',
                              borderRadius: 'var(--r-md)',
                              border: isActive ? '1.5px solid var(--accent)' : '1px solid var(--border-medium)',
                              background: isActive ? 'var(--accent-subtle)' : 'var(--bg-card)',
                              color: isActive ? 'var(--accent-dark)' : 'var(--text-secondary)',
                              fontWeight: isActive ? 600 : 400,
                              fontSize: 12.5,
                              cursor: 'pointer',
                              transition: 'all 0.15s',
                              whiteSpace: 'nowrap',
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              gap: 2,
                              fontFamily: 'inherit',
                              minWidth: 60,
                            }}
                          >
                            <span>{SEM_LABEL(sem)} Sem</span>
                            <span style={{ fontSize: 10, fontFamily: 'JetBrains Mono, monospace', opacity: 0.7 }}>
                              {count} subj
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Search + filter for current semester */}
                    <div style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap', alignItems: 'center' }}>
                      <div className="search-bar" style={{ flex: 1, minWidth: 200 }}>
                        <span className="search-icon">🔍</span>
                        <input
                          placeholder="Search subjects…"
                          value={subjectSearch}
                          onChange={e => setSubjectSearch(e.target.value)}
                        />
                        {subjectSearch && <button onClick={() => setSubjectSearch('')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-tertiary)', fontSize: 12 }}>✕</button>}
                      </div>
                      <select
                        className="form-control"
                        style={{ width: 'auto' }}
                        value={typeFilter}
                        onChange={e => setTypeFilter(e.target.value)}
                      >
                        <option value="">All Types</option>
                        <option value="CORE">Core</option>
                        <option value="LAB">Lab</option>
                        <option value="ELECTIVE">Elective</option>
                      </select>
                      <button className="btn btn-primary btn-sm" onClick={() => {
                        setMapForm({ ...emptyMapForm, semester: activeSem });
                        setShowMapSubject(true);
                      }}>
                        + Map to Sem {activeSem}
                      </button>
                    </div>

                    {/* Subject cards for current semester */}
                    {filteredSemSubjects.length === 0 ? (
                      <div className="card">
                        <EmptyState
                          icon="📚"
                          title={semSubjects.length === 0 ? `No subjects in Semester ${activeSem}` : 'No subjects match filters'}
                          desc={semSubjects.length === 0 ? 'Map subjects from the pool to this semester to build the curriculum.' : ''}
                          action={semSubjects.length === 0 && (
                            <button className="btn btn-primary btn-sm" onClick={() => {
                              setMapForm({ ...emptyMapForm, semester: activeSem });
                              setShowMapSubject(true);
                            }}>
                              Map First Subject
                            </button>
                          )}
                        />
                      </div>
                    ) : (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 12 }}>
                        {filteredSemSubjects.map((ps, idx) => (
                          <SubjectCard
                            key={ps.id}
                            ps={ps}
                            idx={idx}
                            onAssignFaculty={() => openAssignFaculty(ps)}
                            onUnmap={() => handleUnmapSubject(ps.subject.id)}
                            isAdmin={isAdmin}
                          />
                        ))}
                      </div>
                    )}

                    {/* Semester overview stats */}
                    {structure && (
                      <div style={{ marginTop: 20, padding: '14px 18px', background: 'var(--bg-inset)', borderRadius: 'var(--r-lg)', border: '1px solid var(--border-light)' }}>
                        <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--text-tertiary)', marginBottom: 12, fontFamily: 'JetBrains Mono, monospace' }}>
                          Program Overview
                        </div>
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                          {Array.from({ length: activeProgram.totalSemesters }, (_, i) => i + 1).map(sem => {
                            const list = structure[sem] || [];
                            const cores = list.filter(p => p.subjectType === 'CORE').length;
                            const labs  = list.filter(p => p.subjectType === 'LAB').length;
                            const elec  = list.filter(p => p.subjectType === 'ELECTIVE').length;
                            return (
                              <div
                                key={sem}
                                onClick={() => setActiveSem(sem)}
                                style={{
                                  padding: '8px 12px',
                                  background: activeSem === sem ? 'var(--accent-subtle)' : 'var(--bg-card)',
                                  border: `1px solid ${activeSem === sem ? 'var(--accent-ring)' : 'var(--border-light)'}`,
                                  borderRadius: 'var(--r-md)',
                                  cursor: 'pointer',
                                  transition: 'all 0.15s',
                                  minWidth: 80,
                                }}
                              >
                                <div style={{ fontSize: 10.5, fontWeight: 600, color: activeSem === sem ? 'var(--accent)' : 'var(--text-secondary)', marginBottom: 4 }}>
                                  Sem {sem}
                                </div>
                                <div style={{ fontSize: 18, fontWeight: 600, fontFamily: 'JetBrains Mono, monospace', color: 'var(--text-primary)', lineHeight: 1 }}>
                                  {list.length}
                                </div>
                                <div style={{ fontSize: 9.5, color: 'var(--text-tertiary)', marginTop: 3 }}>
                                  {cores > 0 && `${cores}C `}{labs > 0 && `${labs}L `}{elec > 0 && `${elec}E`}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                        <div style={{ marginTop: 10, fontSize: 11, color: 'var(--text-tertiary)' }}>
                          C = Core · L = Lab · E = Elective
                        </div>
                      </div>
                    )}
                  </>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════
          MODALS
      ═══════════════════════════════════════════════════════ */}

      {/* Create Program Modal */}
      <Modal
        open={showCreateProgram}
        onClose={() => setShowCreateProgram(false)}
        title="Create New Program"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setShowCreateProgram(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleCreateProgram} disabled={progSaving}>
              {progSaving ? '⏳ Creating…' : '+ Create Program'}
            </button>
          </>
        }
      >
        <ProgramForm form={progForm} onChange={setProgForm} depts={depts} />
      </Modal>

      {/* Edit Program Modal */}
      <Modal
        open={!!showEditProgram}
        onClose={() => setShowEditProgram(null)}
        title="Edit Program"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setShowEditProgram(null)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleUpdateProgram} disabled={progSaving}>
              {progSaving ? '⏳ Saving…' : 'Save Changes'}
            </button>
          </>
        }
      >
        <ProgramForm form={progForm} onChange={setProgForm} depts={depts} />
      </Modal>

      {/* Map Subject Modal */}
      <Modal
        open={showMapSubject}
        onClose={() => setShowMapSubject(false)}
        title={`Map Subject → ${activeProgram?.name || 'Program'}`}
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setShowMapSubject(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleMapSubject} disabled={mapSaving || !mapForm.subjectId}>
              {mapSaving ? '⏳ Mapping…' : 'Map Subject'}
            </button>
          </>
        }
      >
        <div className="form-group">
          <label className="form-label">Subject <span className="req">*</span></label>
          <select
            className="form-control"
            value={mapForm.subjectId}
            onChange={e => setMapForm(p => ({ ...p, subjectId: e.target.value }))}
          >
            <option value="">— Select subject —</option>
            {unmappedSubjects.map(s => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.code}) — {s.department?.name}
              </option>
            ))}
          </select>
          {unmappedSubjects.length === 0 && (
            <p className="form-hint">All subjects are already mapped. Create more subjects in Subject Management.</p>
          )}
        </div>
        <div className="form-row-2">
          <div className="form-group">
            <label className="form-label">Semester <span className="req">*</span></label>
            <select
              className="form-control"
              value={mapForm.semester}
              onChange={e => setMapForm(p => ({ ...p, semester: Number(e.target.value) }))}
            >
              {Array.from({ length: activeProgram?.totalSemesters || 8 }, (_, i) => i + 1).map(s => (
                <option key={s} value={s}>{SEM_LABEL(s)} Semester</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Subject Type</label>
            <select
              className="form-control"
              value={mapForm.subjectType}
              onChange={e => setMapForm(p => ({ ...p, subjectType: e.target.value }))}
            >
              <option value="CORE">📘 Core</option>
              <option value="LAB">🔬 Lab</option>
              <option value="ELECTIVE">🎯 Elective</option>
            </select>
          </div>
        </div>
        {mapForm.subjectId && (
          <div style={{ padding: '10px 14px', background: 'var(--accent-subtle)', border: '1px solid var(--accent-ring)', borderRadius: 'var(--r-md)' }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--accent-dark)', marginBottom: 4 }}>Preview</div>
            <div style={{ fontSize: 13, color: 'var(--text-primary)' }}>
              {activeProgram?.name} → {SEM_LABEL(mapForm.semester)} Semester →{' '}
              {subjects.find(s => String(s.id) === String(mapForm.subjectId))?.name} ({mapForm.subjectType})
            </div>
          </div>
        )}
      </Modal>

      {/* Assign Faculty Modal */}
      <Modal
        open={!!showAssignFaculty}
        onClose={() => setShowAssignFaculty(null)}
        title={`Assign Faculty — ${showAssignFaculty?.subject?.name || ''}`}
        size="lg"
      >
        {showAssignFaculty && (
          <div>
            {/* Subject info */}
            <div style={{ padding: '10px 14px', background: 'var(--bg-inset)', borderRadius: 'var(--r-md)', marginBottom: 18, display: 'flex', gap: 12, alignItems: 'center' }}>
              <span style={{ fontSize: 22 }}>{TYPE_ICON[showAssignFaculty.subjectType] || '📚'}</span>
              <div>
                <div style={{ fontWeight: 600, fontSize: 13.5, color: 'var(--text-primary)' }}>{showAssignFaculty.subject?.name}</div>
                <div style={{ fontSize: 11.5, color: 'var(--text-tertiary)' }}>
                  {showAssignFaculty.subject?.code} · {SEM_LABEL(showAssignFaculty.semester)} Semester ·{' '}
                  <span className={`badge ${TYPE_COLOR[showAssignFaculty.subjectType]}`}>{showAssignFaculty.subjectType}</span>
                </div>
              </div>
            </div>

            {/* Current faculty */}
            <div style={{ marginBottom: 18 }}>
              <div style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-tertiary)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.06em', fontFamily: 'JetBrains Mono, monospace' }}>
                Current Faculty ({subjectFaculty.length})
              </div>
              {subjectFaculty.length === 0 ? (
                <div style={{ padding: '14px', background: 'var(--bg-inset)', borderRadius: 'var(--r-md)', fontSize: 13, color: 'var(--text-tertiary)', textAlign: 'center' }}>
                  No faculty assigned yet
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {subjectFaculty.map(fs => (
                    <div key={fs.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', background: 'var(--bg-card)', border: '1px solid var(--border-light)', borderRadius: 'var(--r-md)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'linear-gradient(135deg, #0369a1, #0d9488)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, color: 'white', flexShrink: 0 }}>
                          {fs.faculty?.name?.charAt(0)}
                        </div>
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)' }}>{fs.faculty?.name}</div>
                          <div style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>{fs.faculty?.email} · Section {fs.section || 'A'}</div>
                        </div>
                      </div>
                      <button
                        className="btn btn-danger-soft btn-sm"
                        onClick={() => handleRemoveFaculty(fs.faculty?.id)}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Assign new */}
            <div style={{ padding: '16px', background: 'var(--bg-inset)', borderRadius: 'var(--r-lg)', border: '1px solid var(--border-light)' }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 12 }}>Assign Faculty</div>
              <div className="form-row-2" style={{ marginBottom: 10 }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Faculty Member</label>
                  <select className="form-control" value={assignFacultyId} onChange={e => setAssignFacultyId(e.target.value)}>
                    <option value="">— Select faculty —</option>
                    {faculty
                      .filter(f => !subjectFaculty.find(sf => sf.faculty?.id === f.id))
                      .map(f => (
                        <option key={f.id} value={f.id}>{f.name} ({f.email})</option>
                      ))}
                  </select>
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Section</label>
                  <select className="form-control" value={assignSection} onChange={e => setAssignSection(e.target.value)}>
                    {['A','B','C','D','E'].map(s => <option key={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <button
                className="btn btn-primary"
                disabled={!assignFacultyId || assignSaving}
                onClick={handleAssignFaculty}
              >
                {assignSaving ? '⏳ Assigning…' : 'Assign Faculty'}
              </button>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
              <button className="btn btn-secondary" onClick={() => setShowAssignFaculty(null)}>Done</button>
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Confirm */}
      <Modal
        open={!!showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(null)}
        title="Confirm Deletion"
        size="sm"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setShowDeleteConfirm(null)}>Cancel</button>
            <button className="btn btn-danger" onClick={handleDeleteProgram}>
              Delete Program
            </button>
          </>
        }
      >
        <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
          Are you sure you want to deactivate <strong>{showDeleteConfirm?.name}</strong>?
          This will hide the program and all its subject mappings.
        </p>
      </Modal>
    </div>
  );
}

/* ── Program form (used in create & edit modals) ── */
function ProgramForm({ form, onChange, depts }) {
  const f = (k, v) => onChange(p => ({ ...p, [k]: v }));
  return (
    <>
      <div className="form-row-2">
        <div className="form-group">
          <label className="form-label">Program Name <span className="req">*</span></label>
          <input className="form-control" placeholder="e.g. B.Tech Computer Science"
            value={form.name} onChange={e => f('name', e.target.value)} required />
        </div>
        <div className="form-group">
          <label className="form-label">Program Code <span className="req">*</span></label>
          <input className="form-control" placeholder="e.g. BTCSE"
            value={form.code} onChange={e => f('code', e.target.value.toUpperCase())} required />
        </div>
      </div>
      <div className="form-row-2">
        <div className="form-group">
          <label className="form-label">Total Semesters <span className="req">*</span></label>
          <select className="form-control" value={form.totalSemesters} onChange={e => f('totalSemesters', e.target.value)}>
            {[2,4,6,8,10].map(n => <option key={n} value={n}>{n} Semesters</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Duration</label>
          <input className="form-control" placeholder="e.g. 4 Years"
            value={form.duration} onChange={e => f('duration', e.target.value)} />
        </div>
      </div>
      <div className="form-group">
        <label className="form-label">Department</label>
        <select className="form-control" value={form.departmentId} onChange={e => f('departmentId', e.target.value)}>
          <option value="">— No specific department —</option>
          {depts.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
      </div>
      <div className="form-group">
        <label className="form-label">Description</label>
        <textarea className="form-control" rows={2} placeholder="Optional description"
          value={form.description} onChange={e => f('description', e.target.value)} />
      </div>
    </>
  );
}

/* ── Subject card in semester view ── */
function SubjectCard({ ps, idx, onAssignFaculty, onUnmap, isAdmin }) {
  const [facList, setFacList] = useState([]);

  useEffect(() => {
    adminService.getFacultyForProgramSubject(ps.id)
      .then(r => setFacList(r.data.data || []))
      .catch(() => {});
  }, [ps.id]);

  return (
    <div
      className="card animate-fade-up"
      style={{
        borderLeft: `3px solid ${
          ps.subjectType === 'CORE' ? 'var(--accent)' :
          ps.subjectType === 'LAB'  ? 'var(--info)' : 'var(--warning)'
        }`,
        animationDelay: `${idx * 0.03}s`,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 3 }}>
            <span style={{ fontSize: 14 }}>{TYPE_ICON[ps.subjectType]}</span>
            <span style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text-primary)', lineHeight: 1.3 }}>
              {ps.subject?.name}
            </span>
          </div>
          <div style={{ fontSize: 10.5, fontFamily: 'JetBrains Mono, monospace', color: 'var(--text-tertiary)' }}>
            {ps.subject?.code}
          </div>
        </div>
        {isAdmin && (
          <button
            className="btn btn-ghost btn-icon-sm"
            title="Remove from program"
            onClick={onUnmap}
            style={{ flexShrink: 0 }}
          >
            ✕
          </button>
        )}
      </div>

      <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginBottom: 12 }}>
        <span className={`badge ${TYPE_COLOR[ps.subjectType]}`}>{ps.subjectType}</span>
        {ps.subject?.credits > 0 && (
          <span className="badge badge-gray">{ps.subject.credits} cr</span>
        )}
        {ps.subject?.department && (
          <span className="badge badge-gray" style={{ fontSize: 10 }}>{ps.subject.department.name}</span>
        )}
      </div>

      {/* Faculty assigned */}
      <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 10 }}>
        <div style={{ fontSize: 10.5, fontWeight: 600, color: 'var(--text-tertiary)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.05em', fontFamily: 'JetBrains Mono, monospace' }}>
          Faculty
        </div>
        {facList.length === 0 ? (
          <div style={{ fontSize: 12, color: 'var(--text-tertiary)', fontStyle: 'italic' }}>Not assigned</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {facList.map(fs => (
              <div key={fs.id} style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <div style={{ width: 20, height: 20, borderRadius: '50%', background: 'linear-gradient(135deg, #0369a1, #0d9488)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 9, fontWeight: 700, color: 'white', flexShrink: 0 }}>
                  {fs.faculty?.name?.charAt(0)}
                </div>
                <span style={{ fontSize: 12, color: 'var(--text-primary)', fontWeight: 500 }}>
                  {fs.faculty?.name}
                </span>
                {fs.section && (
                  <span className="badge badge-gray" style={{ fontSize: 9.5 }}>Sec {fs.section}</span>
                )}
              </div>
            ))}
          </div>
        )}
        <button
          className="btn btn-outline btn-sm"
          style={{ marginTop: 8, width: '100%' }}
          onClick={onAssignFaculty}
        >
          {facList.length === 0 ? '+ Assign Faculty' : '✏️ Manage Faculty'}
        </button>
      </div>
    </div>
  );
}
