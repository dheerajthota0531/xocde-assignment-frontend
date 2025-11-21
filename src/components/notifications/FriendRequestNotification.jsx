import { useState } from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Check, X } from 'lucide-react';
import { acceptFriendRequest, rejectFriendRequest } from '@/api/friends';
import { toast } from 'sonner';

const FriendRequestNotification = ({ request, onAccept, onReject }) => {
  const [loading, setLoading] = useState(false);

  const handleAccept = async () => {
    try {
      setLoading(true);
      await acceptFriendRequest(request._id);
      toast.success('Friend request accepted!');
      if (onAccept) {
        onAccept(request);
      }
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to accept request');
    } finally {
      setLoading(false);
    }
  };

  const handleReject = async () => {
    try {
      setLoading(true);
      await rejectFriendRequest(request._id);
      toast.success('Friend request rejected');
      if (onReject) {
        onReject(request._id);
      }
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to reject request');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="bg-white border-gray-200 shadow-sm">
      <CardHeader className="pb-3">
        <div className="flex items-center space-x-3">
          <Avatar>
            <AvatarImage src={request.from.profilePhoto} alt={request.from.name} />
            <AvatarFallback>
              {request.from.name?.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <p className="font-semibold text-gray-900">{request.from.name}</p>
            <p className="text-sm text-gray-600">wants to connect with you</p>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex space-x-2">
          <Button
            onClick={handleAccept}
            disabled={loading}
            className="flex-1 bg-[#0077b5] hover:bg-[#005885] text-white"
            size="sm"
          >
            <Check className="h-4 w-4 mr-2" />
            Accept
          </Button>
          <Button
            onClick={handleReject}
            disabled={loading}
            variant="outline"
            className="flex-1 border-gray-300 text-gray-700 hover:bg-gray-50"
            size="sm"
          >
            <X className="h-4 w-4 mr-2" />
            Reject
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default FriendRequestNotification;

