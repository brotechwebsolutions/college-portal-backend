import axios from 'axios';
import * as SecureStore from 'expo-secure-store';

// Change to your machine's IP for physical device testing
// Android emulator: 10.0.2.2  |  iOS simulator: localhost  |  Physical device: your LAN IP
const BASE_URL = 'http://10.0.2.2:8080/api';

const api = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
});

api.interceptors.request.use(async (config) => {
  try {
    const token = await SecureStore.getItemAsync('token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
  } catch (e) {}
  return config;
});

api.interceptors.response.use(r => r, async (error) => {
  if (error.response?.status === 401) {
    try {
      await SecureStore.deleteItemAsync('token');
      await SecureStore.deleteItemAsync('user');
    } catch (e) {}
  }
  return Promise.reject(error);
});

export default api;
export { BASE_URL };
