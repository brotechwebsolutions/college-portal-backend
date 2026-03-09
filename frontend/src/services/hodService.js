import api from './api';

export const hodService = {
  getDepartments:        ()          => api.get('/hod/departments'),
  createSubject:         (data)      => api.post('/hod/subjects', data),
  getSubjectsByDept:     (deptId)    => api.get(`/hod/subjects/${deptId}`),
  getSubjects:           (deptId)    => api.get(`/hod/subjects/${deptId}`),
  getAllSubjects:         ()          => api.get('/hod/subjects/all'),
  getSubjectAssignments: (subjectId) => api.get(`/hod/subjects/${subjectId}/assignments`),
  assignSubject:         (sId,fId,sec) => api.post(`/hod/subjects/${sId}/assign/${fId}?section=${encodeURIComponent(sec)}`),
  removeAssignment:      (sId,fId)   => api.delete(`/hod/subjects/${sId}/assign/${fId}`),
  getFaculty:            ()          => api.get('/hod/users/FACULTY'),
  getUsersByRole:        (role)      => api.get(`/hod/users/${role}`),
  getStudents:           ()          => api.get('/hod/users/STUDENT'),
  createFaculty:         (data)      => api.post('/hod/users/faculty', data),
  createStudent:         (data)      => api.post('/hod/users/student', data),
  deleteUser:            (id)        => api.delete(`/hod/users/${id}`),
  resetPassword:         (id)        => api.post(`/hod/users/${id}/reset-password`),
  postAnnouncement:      (data)      => api.post('/hod/announcements', data),
  // HOD acting on behalf of a faculty member
  getFacultySubjects:    (facultyId) => api.get(`/hod/faculty/${facultyId}/subjects`),
  getStudentsForSubject: (subjectId) => api.get(`/hod/faculty/subjects/${subjectId}/students`),
};
