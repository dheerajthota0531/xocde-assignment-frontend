import { useState, useEffect, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { X, Send } from 'lucide-react';
import { getMessages, sendMessage as sendMessageApi } from '@/api/chat';
import { useSocket } from '@/context/SocketContext';
import { useAuth } from '@/context/AuthContext';
import { toast } from 'sonner';

const ChatWindow = ({ userId, userName, userPhoto, isOpen, onClose }) => {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef(null);
  const { socket, isUserOnline } = useSocket();
  const { user } = useAuth();

  useEffect(() => {
    if (isOpen && userId) {
      fetchMessages();
    }
  }, [isOpen, userId]);

  useEffect(() => {
    if (socket && isOpen) {
      // Listen for new messages
      socket.on('newMessage', (message) => {
        if (
          (message.sender._id === userId && message.receiver._id === user._id) ||
          (message.receiver._id === userId && message.sender._id === user._id)
        ) {
          setMessages((prev) => {
            // Prevent duplicates
            const exists = prev.some((m) => m._id === message._id);
            if (exists) return prev;
            return [...prev, message];
          });
        }
      });

      return () => {
        socket.off('newMessage');
      };
    }
  }, [socket, isOpen, userId, user._id]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const fetchMessages = async () => {
    try {
      setLoading(true);
      const response = await getMessages(userId);
      setMessages(response.data || []);
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to load messages');
    } finally {
      setLoading(false);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    const messageText = newMessage.trim();
    setNewMessage('');

    try {
      setSending(true);
      
      // Send via API (for database storage)
      const response = await sendMessageApi(userId, messageText);
      
      // Also emit via socket for real-time
      if (socket) {
        socket.emit('sendMessage', {
          receiver: userId,
          text: messageText,
        });
      }

      // Add message to local state (will also come via socket, but prevent duplicate)
      setMessages((prev) => {
        const exists = prev.some((m) => m._id === response.data._id);
        if (exists) return prev;
        return [...prev, response.data];
      });
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to send message');
      setNewMessage(messageText); // Restore message on error
    } finally {
      setSending(false);
    }
  };

  const isOnline = isUserOnline(userId);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-white border-gray-200 max-w-2xl h-[600px] flex flex-col p-0">
        <DialogHeader className="px-4 py-3 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="relative">
                <Avatar>
                  <AvatarImage src={userPhoto} alt={userName} />
                  <AvatarFallback>
                    {userName?.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                {isOnline ? (
                  <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white z-10" />
                ) : (
                  <div className="absolute bottom-0 right-0 w-3 h-3 bg-gray-400 rounded-full border-2 border-white z-10" />
                )}
              </div>
              <div>
                <DialogTitle className="text-gray-900">{userName}</DialogTitle>
                <p className="text-xs text-gray-500">
                  {isOnline ? 'Online' : 'Offline'}
                </p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              className="text-gray-600 hover:text-[#0077b5] hover:bg-gray-100"
            >
              <X className="h-5 w-5 text-[#0077b5]" />
            </Button>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <p className="text-gray-500">Loading messages...</p>
            </div>
          ) : messages.length === 0 ? (
            <div className="flex items-center justify-center h-full">
              <p className="text-gray-500">No messages yet. Start the conversation!</p>
            </div>
          ) : (
            messages.map((message) => {
              const isOwn = message.sender._id === user._id;
              return (
                <div
                  key={message._id}
                  className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[70%] rounded-lg px-4 py-2 ${
                        isOwn
                        ? 'bg-[#0077b5] text-white'
                        : 'bg-gray-100 text-gray-900'
                    }`}
                  >
                    <p className="text-sm">{message.text}</p>
                    <p className="text-xs mt-1 opacity-70">
                      {new Date(message.createdAt).toLocaleTimeString('en-US', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        <form onSubmit={handleSend} className="px-4 py-3 border-t border-gray-200">
          <div className="flex space-x-2">
            <Input
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder="Type a message..."
              className="bg-gray-50 border-gray-300 text-gray-900"
              disabled={sending}
            />
            <Button
              type="submit"
              disabled={sending || !newMessage.trim()}
              className="bg-[#0077b5] hover:bg-[#005885] text-white"
            >
              <Send className="h-4 w-4 text-white" />
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default ChatWindow;

