import api from './axios';

// Send friend request
export const sendFriendRequest = async (userId) => {
  const response = await api.post(`/friends/request/${userId}`);
  return response.data;
};

// Accept friend request
export const acceptFriendRequest = async (requestId) => {
  const response = await api.put(`/friends/accept/${requestId}`);
  return response.data;
};

// Reject friend request
export const rejectFriendRequest = async (requestId) => {
  const response = await api.put(`/friends/reject/${requestId}`);
  return response.data;
};

// Get friend requests (received)
export const getFriendRequests = async () => {
  const response = await api.get('/friends/requests');
  return response.data;
};

// Get all friend requests (sent and received, all statuses)
export const getAllFriendRequests = async () => {
  const response = await api.get('/friends/requests/all');
  return response.data;
};

// Get friends list
export const getFriends = async () => {
  const response = await api.get('/friends');
  return response.data;
};

// Check if friends
export const checkFriendship = async (userId) => {
  const response = await api.get(`/friends/check/${userId}`);
  return response.data;
};

