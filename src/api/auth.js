import api from './axios';

// Initiate Google OAuth
export const initiateGoogleAuth = () => {
  window.location.href = `${import.meta.env.VITE_API_URL || 'http://localhost:5001/api/v1'}/auth/google`;
};

// Get current user
export const getCurrentUser = async () => {
  const response = await api.get('/auth/me');
  return response.data;
};

// Logout
export const logout = async () => {
  const response = await api.post('/auth/logout');
  return response.data;
};

