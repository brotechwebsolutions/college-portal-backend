import api from './api';

export const facultyService = {
  // Attendance
  startAttendance:      (subjectId, section, slotStartTime, slotEndTime) => {
    const params = new URLSearchParams({ subjectId, section });
    if (slotStartTime) params.append('slotStartTime', slotStartTime);
    if (slotEndTime)   params.append('slotEndTime',   slotEndTime);
    return api.post(`/faculty/attendance/start?${params.toString()}`);
  },
  closeSession:         (sessionId) => api.post(`/faculty/attendance/${sessionId}/close`),
  getSessionAttendance: (sessionId) => api.get(`/faculty/attendance/session/${sessionId}`),
  getAttendanceSessions:()          => api.get('/faculty/attendance/sessions'),
  // Manual attendance (roster-based, used when clicking timetable slot)
  manualAttendance:     (subjectId, section, entries) =>
    api.post(`/faculty/attendance/manual?subjectId=${subjectId}&section=${encodeURIComponent(section)}`, entries),
  // Subjects
  getMySubjects:        ()          => api.get('/faculty/subjects'),
  getStudentsForSubject:(subjectId) => api.get(`/faculty/subjects/${subjectId}/students`),
  // Marks
  enterMarks:           (data)      => api.post('/faculty/marks', data),
  getSubjectMarks:      (subjectId) => api.get(`/faculty/marks/subject/${subjectId}`),
  // Leave
  applyLeave:           (data)      => api.post('/leave/apply', data),
  getMyLeaves:          ()          => api.get('/leave/my'),
  // Assignments
  createAssignment:     (data)      => api.post('/assignments', data),
  getMyAssignments:     ()          => api.get('/assignments/faculty'),
  getSubmissions:       (id)        => api.get(`/assignments/${id}/submissions`),
  gradeSubmission:      (id, grade) => api.post(`/assignments/submissions/${id}/grade`, { grade }),
};
