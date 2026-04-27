import { io } from 'socket.io-client';
import { createDemoSocket, demoRequest } from './demoApi';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001';

// Demo builds (VITE_DEMO=true) run on sample data in the browser and need no backend.
export const DEMO = import.meta.env.VITE_DEMO === 'true';

export const connectSocket = () => (DEMO ? createDemoSocket() : io(API_BASE_URL));

export const getAuthToken = () => localStorage.getItem('socialish_token');

export const apiRequest = async (path, options = {}) => {
  if (DEMO) return demoRequest(path, options);
  const token = getAuthToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers
  });

  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json')
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const message = typeof payload === 'object' && payload?.message
      ? payload.message
      : 'Something went wrong.';
    throw new Error(message);
  }

  return payload;
};

export default API_BASE_URL;
