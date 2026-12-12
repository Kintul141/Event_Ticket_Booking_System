// Configured Axios HTTP client with base API URL and JWT Bearer token injection.
import axios from 'axios';

export const TOKEN_STORAGE_KEY = 'eventpass_token';
export const USER_STORAGE_KEY = 'eventpass_user';

export const API_BASE_URL =
  import.meta.env.VITE_API_URL?.trim() || 'http://localhost:5000/api';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});
