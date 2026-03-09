import api from './api';

export const adminService = {
  getDashboard:          ()           => api.get('/admin/dashboard'),
  getDepartments:        ()           => api.get('/admin/departments'),
  createDepartment:      (data)       => api.post('/admin/departments', data),
  assignHod:             (dId,hId)    => api.put(`/admin/departments/${dId}/hod/${hId}`),
  getUsers:              (role)       => api.get(`/admin/users/${role}`),
  createHod:             (data)       => api.post('/admin/users/hod', data),
  createFaculty:         (data)       => api.post('/admin/users/faculty', data),
  createStudent:         (data)       => api.post('/admin/users/student', data),
  deleteUser:            (id)         => api.delete(`/admin/users/${id}`),
  resetPassword:         (id)         => api.post(`/admin/users/${id}/reset-password`),
  // Subject management
  getAllSubjects:         ()           => api.get('/admin/subjects'),
  createSubject:         (data)       => api.post('/admin/subjects', data),
  assignSubject:         (sId,fId,sec)=> api.post(`/admin/subjects/${sId}/assign/${fId}?section=${encodeURIComponent(sec)}`),
  getSubjectAssignments: (subjectId)  => api.get(`/hod/subjects/${subjectId}/assignments`),
  bulkUpload: (file, role) => {
    const fd = new FormData();
    fd.append('file', file); fd.append('role', role);
    return api.post('/admin/bulk/upload', fd, { headers:{ 'Content-Type':'multipart/form-data' } });
  },
  // ── Program Management ──────────────────────────────────────
  getPrograms:           ()            => api.get('/programs'),
  createProgram:         (data)        => api.post('/programs', data),
  updateProgram:         (id, data)    => api.put(`/programs/${id}`, data),
  deleteProgram:         (id)          => api.delete(`/programs/${id}`),
  getProgramStructure:   (id)          => api.get(`/programs/${id}/structure`),
  getProgramSubjects:    (id)          => api.get(`/programs/${id}/subjects`),
  mapSubjectToProgram:   (programId, data) => api.post(`/programs/${programId}/subjects`, data),
  unmapSubject:          (programId, subjectId) => api.delete(`/programs/${programId}/subjects/${subjectId}`),
  updateProgramSubject:  (programId, psId, data) => api.put(`/programs/${programId}/subjects/${psId}`, data),
  assignFacultyToProgramSubject: (programId, psId, facultyId, section) =>
    api.post(`/programs/${programId}/subjects/${psId}/faculty?facultyId=${facultyId}&section=${encodeURIComponent(section || 'A')}`),
  removeFacultyFromProgramSubject: (programId, psId, facultyId) =>
    api.delete(`/programs/${programId}/subjects/${psId}/faculty/${facultyId}`),
  getFacultyForProgramSubject: (psId) => api.get(`/programs/subjects/${psId}/faculty`),
  getSubjectsBySemester: (programId, semester) => api.get(`/programs/${programId}/subjects/semester/${semester}`),
};
