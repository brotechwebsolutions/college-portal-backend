import React, { useEffect, useState } from 'react';
import { facultyService } from '../services/facultyService';
import { PageLoader, EmptyState } from '../components/UI';

export default function FacultySubjects() {
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    facultyService.getMySubjects()
      .then(r => setSubjects(r.data.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageLoader text="Loading subjects…" />;

  return (
    <div className="animate-fade-up">
      <div className="page-header">
        <div className="page-title-group">
          <h1 className="page-title">My Subjects</h1>
          <p className="page-subtitle">All subjects assigned to you by HOD or Admin</p>
        </div>
        <div className="page-actions">
          <span className="badge badge-gray">{subjects.length} subject{subjects.length !== 1 ? 's' : ''}</span>
        </div>
      </div>

      {subjects.length === 0 ? (
        <div className="card">
          <EmptyState
            icon="📚"
            title="No subjects assigned"
            desc="Contact your HOD to get subjects assigned to you."
          />
        </div>
      ) : (
        <div className="grid-auto">
          {subjects.map((fs, i) => (
            <div
              key={fs.id}
              className="card card-hoverable animate-fade-up"
              style={{
                borderLeft: '3px solid var(--role-faculty)',
                animationDelay: `${i * 0.04}s`,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
                <div style={{ flex: 1, marginRight: 10 }}>
                  <div style={{ fontSize: 14.5, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 3, lineHeight: 1.3 }}>
                    {fs.subject?.name}
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-tertiary)' }}>
                    {fs.subject?.department?.name}
                  </div>
                </div>
                <span className="badge badge-success" style={{ flexShrink: 0, fontFamily: 'JetBrains Mono, monospace' }}>
                  {fs.subject?.code}
                </span>
              </div>

              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <span className="badge badge-purple">Sem {fs.subject?.semester}</span>
                <span className="badge badge-warning">Section {fs.section}</span>
                <span className="badge badge-info">{fs.subject?.credits} Credits</span>
              </div>

              {fs.subject?.description && (
                <p style={{ fontSize: 12, color: 'var(--text-tertiary)', marginTop: 12, lineHeight: 1.5, borderTop: '1px solid var(--border-subtle)', paddingTop: 12 }}>
                  {fs.subject.description}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
