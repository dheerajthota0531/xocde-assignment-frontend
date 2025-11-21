import api from './axios';

// Send message
export const sendMessage = async (receiver, text) => {
  const response = await api.post('/chat/message', { receiver, text });
  return response.data;
};

// Get messages with a user
export const getMessages = async (userId) => {
  const response = await api.get(`/chat/messages/${userId}`);
  return response.data;
};

// Get all conversations
export const getConversations = async () => {
  const response = await api.get('/chat/conversations');
  return response.data;
};

