import api from './api';

export const getConversations = async () => {
  const response = await api.get('/chat/conversations');
  return response.data;
};

export const getMessagesWithUser = async (userId) => {
  const response = await api.get(`/chat/messages/${userId}`);
  return response.data;
};

export const sendMessageRest = async (userId, content) => {
  const response = await api.post(`/chat/messages/${userId}`, { content });
  return response.data;
};

