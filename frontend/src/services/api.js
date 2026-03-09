import axios from 'axios';

/**
 * Dynamically resolve backend base URL.
 * - localhost / 127.0.0.1 → http://localhost:8080/api
 * - LAN / port-forward     → http://<same-host>:8080/api
 * NEVER use a relative path like "api/..." — that hits the React dev server, not Spring Boot.
 */
const getBaseURL = () => {
  const host = window.location.hostname;
  if (host === 'localhost' || host === '127.0.0.1') {
    return 'http://localhost:8080/api';
  }
  return `http://${host}:8080/api`;
};

const api = axios.create({
  baseURL: getBaseURL(),
  headers: { 'Content-Type': 'application/json' },
  timeout: 20000,
});

/* Attach JWT to every request */
api.interceptors.request.use(
  config => {
    const token = localStorage.getItem('token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  error => Promise.reject(error)
);

/* Handle 401 (expired/invalid token) — clear storage and redirect to login */
api.interceptors.response.use(
  response => response,
  error => {
    if (error.response?.status === 401) {
      // Token expired or invalid — force re-login
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      // Avoid redirect loop if already on login page
      if (!window.location.pathname.includes('/login')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;
