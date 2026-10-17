import axios, { type AxiosError } from 'axios';
import type { ApiResponse } from '@/types';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api/v1',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiResponse>) => {
    // If unauthorized and not on login/register/landing, we can handle or pass error
    const message =
      error.response?.data?.message ||
      error.message ||
      'An unexpected error occurred. Please try again.';
    
    return Promise.reject(new Error(message));
  }
);

export default api;
