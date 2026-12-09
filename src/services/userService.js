import api from './api';

export const getAllUsers = async (params = {}) => {
  const response = await api.get('/users', { params });
  return response.data;
};

export const getUserDirectory = async () => {
  const response = await api.get('/users/directory');
  return response.data;
};

export const getUserById = async (id) => {
  const response = await api.get(`/users/${id}`);
  return response.data;
};

export const updateUserRole = async (id, role) => {
  const response = await api.patch(`/users/${id}/role`, { role });
  return response.data;
};

export const updateUserStatus = async (id, isActive) => {
  const response = await api.patch(`/users/${id}/status`, { isActive });
  return response.data;
};

export const updateOwnProfile = async (payload) => {
  const response = await api.put('/users/profile', payload);
  return response.data;
};

export const changeOwnPassword = async (payload) => {
  const response = await api.put('/users/change-password', payload);
  return response.data;
};

