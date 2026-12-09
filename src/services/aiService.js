import api from './api';

export const getAiStatus = async () => {
  const response = await api.get('/ai/status');
  return response.data;
};

export const summarizeTask = async (payload) => {
  const response = await api.post('/ai/summarize', payload);
  return response.data;
};

export const askDocuments = async (payload) => {
  const response = await api.post('/ai/ask', payload);
  return response.data;
};

