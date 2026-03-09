import api from './api';

export const commonService = {
  // ── Notifications ────────────────────────────────
  getNotifications:      ()       => api.get('/notifications'),
  getUnreadCount:        ()       => api.get('/notifications/unread-count'),
  markAllRead:           ()       => api.post('/notifications/mark-read'),
  markRead:              (id)     => api.post(`/notifications/${id}/read`),

  // ── Profile ──────────────────────────────────────
  getProfile:            ()       => api.get('/profile'),

  // Submit a profile field-update request (alias: requestProfileUpdate)
  submitUpdateRequest:   (data)   => api.post('/profile/update-request', data),
  submitUpdateReq:       (data)   => api.post('/profile/update-request', data),   // legacy alias
  requestProfileUpdate:  (data)   => api.post('/profile/update-request', data),   // alias used by Profile.js

  // Fetch this user's own update requests (alias: getUpdateRequests)
  getMyRequests:         ()       => api.get('/profile/my-requests'),
  getUpdateRequests:     ()       => api.get('/profile/my-requests'),              // alias used by Profile.js

  // Admin: pending + approve/reject update requests
  getPendingRequests:    ()       => api.get('/profile/pending-requests'),
  approveRequest:        (id)     => api.post(`/profile/requests/${id}/approve`),
  rejectRequest:         (id)     => api.post(`/profile/requests/${id}/reject`),

  // ── Profile Picture ───────────────────────────────
  // Upload photo as FormData (alias: requestPhotoUpdate)
  uploadPicture:         (body) => api.post('/profile/picture/upload', body),  // body = { image: base64 }
  requestPhotoUpdate:    (body) => api.post('/profile/picture/upload', body),  // alias

  // Admin: pending picture approvals
  getPendingPictures:    ()       => api.get('/profile/picture/pending'),
  approvePicture:        (userId) => api.post(`/profile/picture/${userId}/approve`),
  rejectPicture:         (userId) => api.post(`/profile/picture/${userId}/reject`),

  // ── Announcements ─────────────────────────────────
  getAnnouncements:      ()       => api.get('/announcements/global'),
  createAnnouncement:    (data)   => api.post('/announcements', data),
  deleteAnnouncement:    (id)     => api.delete(`/announcements/${id}`),
};
