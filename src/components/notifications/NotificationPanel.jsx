import { useEffect, useState } from 'react';
import { getFriendRequests } from '@/api/friends';
import FriendRequestNotification from './FriendRequestNotification';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Bell } from 'lucide-react';
import { useSocket } from '@/context/SocketContext';
import { useNavigate } from 'react-router-dom';

const NotificationPanel = ({ onFriendAccepted }) => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const { socket } = useSocket();
  const navigate = useNavigate();

  useEffect(() => {
    fetchRequests();
    
    // Listen for new friend requests via socket
    if (socket) {
      socket.on('newFriendRequest', (request) => {
        setRequests((prev) => [request, ...prev]);
      });
    }

    return () => {
      if (socket) {
        socket.off('newFriendRequest');
      }
    };
  }, [socket]);

  const fetchRequests = async () => {
    try {
      setLoading(true);
      const response = await getFriendRequests();
      setRequests(response.data || []);
    } catch (error) {
      console.error('Error fetching friend requests:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAccept = (request) => {
    setRequests(requests.filter((r) => r._id !== request._id));
    if (onFriendAccepted) {
      onFriendAccepted(request.from._id);
    }
    // Refresh the page to update friend status
    setTimeout(() => {
      window.location.reload();
    }, 500);
  };

  const handleReject = (requestId) => {
    setRequests(requests.filter((r) => r._id !== requestId));
  };

  if (loading) {
    return null;
  }

  if (requests.length === 0) {
    return null;
  }

  return (
    <div className="fixed top-20 right-4 z-50 max-w-md w-full space-y-2 max-h-[calc(100vh-6rem)] overflow-y-auto">
      {requests.map((request) => (
        <FriendRequestNotification
          key={request._id}
          request={request}
          onAccept={handleAccept}
          onReject={handleReject}
        />
      ))}
    </div>
  );
};

export default NotificationPanel;
