import { useEffect, useState } from 'react';
import { getPosts } from '@/api/posts';
import PostCard from '@/components/posts/PostCard';
import CreatePost from '@/components/posts/CreatePost';
import { useAuth } from '@/context/AuthContext';
import { Loader2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

const Feed = () => {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [acceptedFriendId, setAcceptedFriendId] = useState(null);
  const { user } = useAuth();

  useEffect(() => {
    fetchPosts();
    
    // Listen for friend acceptance
    const handleFriendAccepted = (event) => {
      setAcceptedFriendId(event.detail);
      setTimeout(() => setAcceptedFriendId(null), 100);
    };
    
    window.addEventListener('friendAccepted', handleFriendAccepted);
    return () => {
      window.removeEventListener('friendAccepted', handleFriendAccepted);
    };
  }, []);

  const fetchPosts = async () => {
    try {
      setLoading(true);
      const response = await getPosts();
      setPosts(response.data || []);
    } catch (error) {
      console.error('Error fetching posts:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePostCreated = (newPost) => {
    setPosts([newPost, ...posts]);
  };

  const handlePostUpdated = (updatedPost) => {
    setPosts(posts.map((p) => (p._id === updatedPost._id ? updatedPost : p)));
  };

  const handlePostDeleted = (postId) => {
    setPosts(posts.filter((p) => p._id !== postId));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-5rem)] bg-gray-50 py-8">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Feed</h1>
          <p className="text-gray-600">Share your thoughts and connect with others</p>
        </div>

        <CreatePost onPostCreated={handlePostCreated} />
        
        <div className="space-y-6">
          {posts.length === 0 ? (
            <Card className="bg-white border-gray-200 shadow-sm">
              <CardContent className="p-12 text-center">
                <p className="text-gray-600 text-lg mb-2">No posts yet</p>
                <p className="text-gray-500">Be the first to share something!</p>
              </CardContent>
            </Card>
          ) : (
            posts.map((post) => (
              <PostCard
                key={post._id}
                post={post}
                currentUserId={user?._id}
                onPostUpdated={handlePostUpdated}
                onPostDeleted={handlePostDeleted}
                onFriendAccepted={acceptedFriendId}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default Feed;

