import api from './axios';

// Create post
export const createPost = async (formData) => {
  const response = await api.post('/posts', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
};

// Get all posts
export const getPosts = async () => {
  const response = await api.get('/posts');
  return response.data;
};

// Get single post
export const getPost = async (postId) => {
  const response = await api.get(`/posts/${postId}`);
  return response.data;
};

// Update post
export const updatePost = async (postId, formData) => {
  const response = await api.put(`/posts/${postId}`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
};

// Delete post
export const deletePost = async (postId) => {
  const response = await api.delete(`/posts/${postId}`);
  return response.data;
};

