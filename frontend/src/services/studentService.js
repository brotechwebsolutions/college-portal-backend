import api from './api';

export const studentService = {
  markAttendance:       (data)      => api.post('/student/attendance/mark', data),
  getAttendanceStats:   ()          => api.get('/student/attendance/stats'),
  getMarks:             ()          => api.get('/student/marks'),
  getAnnouncements:     ()          => api.get('/student/announcements'),
  // Leave
  applyLeave:           (data)      => api.post('/leave/apply', data),
  getMyLeaves:          ()          => api.get('/leave/my'),
  // Fees
  getFees:              ()          => api.get('/fees/my'),
  // Library
  getMyBooks:           ()          => api.get('/library/my-issues'),
  // Events
  getEvents:            ()          => api.get('/events'),
  // Assignments
  getMyAssignments:     ()          => api.get('/assignments/my'),
  submitAssignment:     (id, data)  => api.post(`/assignments/${id}/submit`, data),
  // Program & Subjects
  getMyProgram:         ()          => api.get('/student/my-program'),
  getMySubjects:        ()          => api.get('/student/my-subjects'),
  // Electives
  getMyElectives:       ()          => api.get('/student/electives'),
  enrollElective:       (psId)      => api.post(`/student/electives/${psId}/enroll`),
  dropElective:         (psId)      => api.delete(`/student/electives/${psId}/drop`),
  // Subjects by program+semester (public)
  getSubjectsForSemester: (programId, semester) =>
    api.get(`/programs/${programId}/semester/${semester}/subjects`),
  // Attendance report for download (date range)
  getAttendanceReport:  (params)    => api.get('/student/attendance/report', { params }),
  // Daily slot-wise attendance for calendar view
  getDailyAttendance:   (date)      => api.get(`/student/attendance/daily?date=${date}`),
  // Monthly calendar data (coloured dots per day)
  getCalendarData:      (year, month) => api.get(`/student/attendance/calendar?year=${year}&month=${month}`),
};
