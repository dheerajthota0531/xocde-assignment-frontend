import { useState, useRef, useEffect } from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { MessageCircle, Edit, Trash2, MoreVertical } from 'lucide-react';
import { deletePost, updatePost } from '@/api/posts';
import { checkFriendship, sendFriendRequest } from '@/api/friends';
import { toast } from 'sonner';
import EditPostDialog from './EditPostDialog';
import ChatWindow from '@/components/chat/ChatWindow';

const PostCard = ({ post, currentUserId, onPostUpdated, onPostDeleted, onFriendAccepted }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const videoRef = useRef(null);
  const postRef = useRef(null);
  const isOwner = post.user._id === currentUserId;

  // Video autoplay on scroll
  useEffect(() => {
    if (!post.video || !videoRef.current) return;

    const video = videoRef.current;
    
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.8) {
            // Video is fully in viewport (80% visible)
            video.play().catch((error) => {
              // Autoplay was prevented, user interaction required
              console.log('Autoplay prevented:', error);
            });
          } else {
            // Video is out of viewport or less than 80% visible
            video.pause();
          }
        });
      },
      {
        threshold: [0, 0.8, 1.0], // Multiple thresholds for better control
        rootMargin: '0px',
      }
    );

    if (postRef.current) {
      observer.observe(postRef.current);
    }

    return () => {
      if (postRef.current) {
        observer.unobserve(postRef.current);
      }
      // Pause video on unmount
      if (video) {
        video.pause();
      }
    };
  }, [post.video]);

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this post?')) return;

    try {
      setIsDeleting(true);
      await deletePost(post._id);
      toast.success('Post deleted successfully');
      if (onPostDeleted) {
        onPostDeleted(post._id);
      }
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to delete post');
    } finally {
      setIsDeleting(false);
      setShowMenu(false);
    }
  };

  const handleChatClick = async () => {
    try {
      // Check if users are friends
      const response = await checkFriendship(post.user._id);
      
      if (response.data.isFriends) {
        // Open chat window
        setShowChat(true);
      } else {
        // Send friend request
        await sendFriendRequest(post.user._id);
        toast.success(`Friend request sent to ${post.user.name}. They need to accept to start chatting.`, {
          duration: 4000,
        });
      }
    } catch (error) {
      if (error.response?.data?.error?.includes('already exists')) {
        toast.info('Friend request already sent. Waiting for acceptance...', {
          duration: 3000,
        });
      } else {
        toast.error(error.response?.data?.error || 'Failed to send friend request');
      }
    }
  };

  // Handle friend acceptance from notification
  useEffect(() => {
    if (onFriendAccepted && onFriendAccepted === post.user._id) {
      setShowChat(true);
    }
  }, [onFriendAccepted, post.user._id]);

  const handleUpdate = (updatedPost) => {
    if (onPostUpdated) {
      onPostUpdated(updatedPost);
    }
    setIsEditing(false);
  };

  return (
    <>
      <Card ref={postRef} className="bg-white border-gray-200 shadow-sm">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Avatar>
                <AvatarImage src={post.user.profilePhoto} alt={post.user.name} />
                <AvatarFallback>
                  {post.user.name?.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="font-semibold text-gray-900">{post.user.name}</p>
                <p className="text-sm text-gray-500">
                  {new Date(post.createdAt).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
              </div>
            </div>

            {isOwner && (
              <div className="relative">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowMenu(!showMenu)}
                  className="text-[#0077b5] hover:text-[#005885]"
                >
                  <MoreVertical className="h-5 w-5 text-[#0077b5]" />
                </Button>
                {showMenu && (
                  <div className="absolute right-0 top-10 bg-white rounded-lg shadow-lg border border-gray-200 z-10 min-w-[120px]">
                    <Button
                      variant="ghost"
                      className="w-full justify-start text-[#0077b5] hover:text-[#005885] hover:bg-gray-50"
                      onClick={() => {
                        setIsEditing(true);
                        setShowMenu(false);
                      }}
                    >
                      <Edit className="h-4 w-4 mr-2 text-[#0077b5]" />
                      Edit
                    </Button>
                    <Button
                      variant="ghost"
                      className="w-full justify-start text-red-600 hover:text-red-700 hover:bg-gray-50"
                      onClick={handleDelete}
                      disabled={isDeleting}
                    >
                      <Trash2 className="h-4 w-4 mr-2" style={{ color: '#dc2626' }} />
                      Delete
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {post.text && (
            <p className="text-gray-900 whitespace-pre-wrap">{post.text}</p>
          )}

          {post.image && (
            <div className="rounded-lg overflow-hidden">
              <img
                src={post.image}
                alt="Post"
                className="w-full max-h-96 object-contain"
              />
            </div>
          )}

          {post.video && (
            <div className="rounded-lg overflow-hidden bg-gray-900">
              <video
                ref={videoRef}
                src={post.video}
                controls
                className="w-full max-h-96"
                playsInline
                muted
                loop
              />
            </div>
          )}

          <div className="flex items-center space-x-4 pt-2 border-t border-gray-200">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleChatClick}
              className="bg-[#0077b5] hover:bg-[#005885] text-white"
            >
              <MessageCircle className="h-5 w-5 mr-2 text-white" />
              Chat
            </Button>
          </div>
        </CardContent>
      </Card>

      {isEditing && (
        <EditPostDialog
          post={post}
          onClose={() => setIsEditing(false)}
          onUpdate={handleUpdate}
        />
      )}

      {showChat && (
        <ChatWindow
          userId={post.user._id}
          userName={post.user.name}
          userPhoto={post.user.profilePhoto}
          isOpen={showChat}
          onClose={() => setShowChat(false)}
        />
      )}
    </>
  );
};

export default PostCard;
