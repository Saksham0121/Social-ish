import { apiRequest } from '../lib/api';

const persistSession = ({ token, user }) => {
  localStorage.setItem('socialish_token', token);
  localStorage.setItem('socialish_user', JSON.stringify(user));
  return user;
};

export const getStoredUser = () => {
  const raw = localStorage.getItem('socialish_user');
  return raw ? JSON.parse(raw) : null;
};

export const clearSession = () => {
  localStorage.removeItem('socialish_token');
  localStorage.removeItem('socialish_user');
};

export const signup = async (payload) => {
  const data = await apiRequest('/api/auth/signup', {
    method: 'POST',
    body: JSON.stringify(payload)
  });

  return persistSession(data);
};

export const login = async (payload) => {
  const data = await apiRequest('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload)
  });

  return persistSession(data);
};

export const loginWithGoogle = async (credential) => {
  const data = await apiRequest('/api/auth/google', {
    method: 'POST',
    body: JSON.stringify({ credential })
  });

  return persistSession(data);
};

export const fetchCurrentUser = async () => {
  const data = await apiRequest('/api/auth/me');
  localStorage.setItem('socialish_user', JSON.stringify(data.user));
  return data.user;
};

export const updateCurrentUser = async (payload) => {
  const data = await apiRequest('/api/users/me', {
    method: 'PUT',
    body: JSON.stringify(payload)
  });
  localStorage.setItem('socialish_user', JSON.stringify(data.user));
  return data.user;
};

export const requestPasswordReset = async (email) =>
  apiRequest('/api/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email })
  });

export const resetPassword = async ({ token, password }) =>
  apiRequest('/api/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify({ token, password })
  });
