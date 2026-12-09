import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.API_URL || 'https://pulseworkbackend.onrender.com/',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const checkSystemHealth = async () => {
  const response = await api.get('/health');
  return response.data;
};

export default api;

