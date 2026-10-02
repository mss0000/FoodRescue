// Central axios instance — every other service.ts file should import this instead of
// raw axios, so base URL / auth header / error handling stay in one place.
import axios from 'axios';

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000/api',
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('sp_token'); // TODO: move to a safer store (memory + refresh flow)
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// TODO: response interceptor -> on 401, clear token and redirect to /login
