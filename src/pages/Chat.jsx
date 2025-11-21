import { useState, useEffect, useRef } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Send, Search, Users, MessageSquare, UserCheck, UserX, Clock } from 'lucide-react';
import { getConversations, getMessages, sendMessage as sendMessageApi } from '@/api/chat';
import { getFriends, getAllFriendRequests } from '@/api/friends';
import { useSocket } from '@/context/SocketContext';
import { useAuth } from '@/context/AuthContext';
import { toast } from 'sonner';

const Chat = () => {
  const [conversations, setConversations] = useState([]);
  const [friends, setFriends] = useState([]);
  const [friendRequests, setFriendRequests] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('conversations'); // conversations, friends, requests
  const messagesEndRef = useRef(null);
  const { socket, isUserOnline, onlineUsers, setOnlineUsers } = useSocket();
  const { user } = useAuth();

  // Fetch initial data
  useEffect(() => {
    fetchData();
  }, []);

  // Listen for real-time updates
  useEffect(() => {
    if (socket) {
      // Listen for new messages
      socket.on('newMessage', (message) => {
        if (
          (message.sender._id === selectedUser?._id && message.receiver._id === user._id) ||
          (message.receiver._id === selectedUser?._id && message.sender._id === user._id)
        ) {
          // Add message if viewing this conversation
          setMessages((prev) => {
            // Prevent duplicates
            const exists = prev.some((m) => m._id === message._id);
            if (exists) return prev;
            return [...prev, message];
          });
        }
        
        // Update conversations list
        updateConversationsList(message);
      });

      // Listen for new friend requests
      socket.on('newFriendRequest', (request) => {
        setFriendRequests((prev) => {
          const exists = prev.some((r) => r._id === request._id);
          if (exists) return prev;
          return [request, ...prev];
        });
      });

      // Listen for friend request accepted
      socket.on('friendRequestAccepted', (data) => {
        setFriendRequests((prev) => prev.map((r) => 
          r._id === data.requestId ? { ...r, status: 'accepted' } : r
        ));
        fetchData(); // Refresh friends and conversations
      });

      // Listen for online/offline status changes
      socket.on('userOnline', (data) => {
        // Update conversations and friends lists
        setConversations((prev) => prev.map((conv) =>
          conv.user._id === data.userId ? { ...conv, user: { ...conv.user, isOnline: true } } : conv
        ));
        setFriends((prev) => prev.map((friend) =>
          friend._id === data.userId ? { ...friend, isOnline: true } : friend
        ));
      });

      socket.on('userOffline', (data) => {
        setConversations((prev) => prev.map((conv) =>
          conv.user._id === data.userId ? { ...conv, user: { ...conv.user, isOnline: false } } : conv
        ));
        setFriends((prev) => prev.map((friend) =>
          friend._id === data.userId ? { ...friend, isOnline: false } : friend
        ));
      });

      return () => {
        socket.off('newMessage');
        socket.off('newFriendRequest');
        socket.off('friendRequestAccepted');
        socket.off('userOnline');
        socket.off('userOffline');
      };
    }
  }, [socket, selectedUser, user._id, setOnlineUsers]);

  // Fetch messages when user is selected
  useEffect(() => {
    if (selectedUser) {
      fetchMessages(selectedUser._id);
    }
  }, [selectedUser]);

  // Scroll to bottom when messages change
  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [conversationsRes, friendsRes, requestsRes] = await Promise.all([
        getConversations(),
        getFriends(),
        getAllFriendRequests(),
      ]);
      
      // Use online status from fetched data (includes isOnline from database)
      const conversations = conversationsRes.data || [];
      const friends = friendsRes.data || [];
      
      // Update onlineUsers set with friends who are online from database
      if (friends.length > 0 && setOnlineUsers) {
        const onlineFriendIds = friends
          .filter(friend => friend.isOnline)
          .map(friend => friend._id.toString());
        if (onlineFriendIds.length > 0) {
          setOnlineUsers(prev => {
            const newSet = new Set(prev);
            onlineFriendIds.forEach(id => newSet.add(id));
            return newSet;
          });
        }
      }
      
      setConversations(conversations);
      setFriends(friends);
      setFriendRequests(requestsRes.data || []);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Failed to load chat data');
    } finally {
      setLoading(false);
    }
  };

  const fetchMessages = async (userId) => {
    try {
      const response = await getMessages(userId);
      setMessages(response.data || []);
    } catch (error) {
      toast.error('Failed to load messages');
    }
  };

  const updateConversationsList = (newMessage) => {
    setConversations((prev) => {
      const partnerId = newMessage.sender._id === user._id 
        ? newMessage.receiver._id 
        : newMessage.sender._id;
      
      const existingIndex = prev.findIndex(
        (c) => c.user._id === partnerId
      );

      if (existingIndex >= 0) {
        const updated = [...prev];
        updated[existingIndex] = {
          ...updated[existingIndex],
          lastMessage: newMessage,
          unreadCount: newMessage.receiver._id === user._id && !newMessage.isRead
            ? updated[existingIndex].unreadCount + 1
            : updated[existingIndex].unreadCount,
        };
        // Move to top
        const [moved] = updated.splice(existingIndex, 1);
        return [moved, ...updated];
      } else {
        // New conversation
        return [{
          user: newMessage.sender._id === user._id ? newMessage.receiver : newMessage.sender,
          lastMessage: newMessage,
          unreadCount: newMessage.receiver._id === user._id && !newMessage.isRead ? 1 : 0,
        }, ...prev];
      }
    });
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedUser) return;

    const messageText = newMessage.trim();
    setNewMessage('');

    try {
      setSending(true);
      
      // Send via API
      const response = await sendMessageApi(selectedUser._id, messageText);
      
      // Add to local state (will also come via socket)
      setMessages((prev) => {
        const exists = prev.some((m) => m._id === response.data._id);
        if (exists) return prev;
        return [...prev, response.data];
      });

      // Update conversations
      updateConversationsList(response.data);
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to send message');
      setNewMessage(messageText); // Restore on error
    } finally {
      setSending(false);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const getTotalUnreadCount = () => {
    return conversations.reduce((sum, conv) => sum + (conv.unreadCount || 0), 0);
  };

  const filteredConversations = conversations.filter((conv) =>
    conv.user.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredFriends = friends.filter((friend) =>
    friend.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Stats
  const stats = {
    totalConversations: conversations.length,
    totalFriends: friends.length,
    pendingRequests: friendRequests.filter((r) => r.status === 'pending').length,
    acceptedRequests: friendRequests.filter((r) => r.status === 'accepted').length,
    rejectedRequests: friendRequests.filter((r) => r.status === 'rejected').length,
    sentRequests: friendRequests.filter((r) => r.from._id === user._id).length,
  };

  return (
    <div className="flex flex-col md:flex-row h-[calc(100vh-5rem)] bg-gray-50">
      {/* Sidebar */}
      <div className={`w-full md:w-80 bg-white border-r border-gray-200 flex flex-col shadow-sm ${selectedUser ? 'hidden md:flex' : 'flex'}`}>
        {/* Header */}
        <div className="p-4 border-b border-gray-200">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Messages</h2>
          
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-gray-50 border-gray-300 text-gray-900"
            />
          </div>

          {/* Tabs */}
          <div className="flex mt-4 space-x-2">
            <Button
              variant="default"
              size="sm"
              onClick={() => setActiveTab('conversations')}
              className="flex-1 bg-[#0077b5] hover:bg-[#005885] text-white"
            >
              <MessageSquare className="h-4 w-4 mr-2 text-white" />
              Chats
            </Button>
            <Button
              variant="default"
              size="sm"
              onClick={() => setActiveTab('friends')}
              className="flex-1 bg-[#0077b5] hover:bg-[#005885] text-white"
            >
              <Users className="h-4 w-4 mr-2 text-white" />
              Friends
            </Button>
            <Button
              variant="default"
              size="sm"
              onClick={() => setActiveTab('requests')}
              className="flex-1 bg-[#0077b5] hover:bg-[#005885] text-white"
            >
              <UserCheck className="h-4 w-4 mr-2 text-white" />
              Requests
            </Button>
          </div>
        </div>

        {/* Stats */}
        {activeTab === 'requests' && (
          <div className="p-4 border-b border-gray-200 bg-gray-50">
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div>
                <p className="text-gray-600">Pending</p>
                <p className="text-gray-900 font-semibold">{stats.pendingRequests}</p>
              </div>
              <div>
                <p className="text-gray-600">Accepted</p>
                <p className="text-gray-900 font-semibold">{stats.acceptedRequests}</p>
              </div>
              <div>
                <p className="text-gray-600">Rejected</p>
                <p className="text-gray-900 font-semibold">{stats.rejectedRequests}</p>
              </div>
              <div>
                <p className="text-gray-600">Sent</p>
                <p className="text-gray-900 font-semibold">{stats.sentRequests}</p>
              </div>
            </div>
          </div>
        )}

        {/* Content */}
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="p-4 text-center text-gray-500">Loading...</div>
          ) : activeTab === 'conversations' ? (
            filteredConversations.length === 0 ? (
              <div className="p-4 text-center text-gray-500">No conversations yet</div>
            ) : (
              filteredConversations.map((conv) => (
                <div
                  key={conv.user._id}
                  onClick={() => setSelectedUser(conv.user)}
                  className={`p-4 border-b border-gray-200 cursor-pointer hover:bg-gray-50 transition-colors ${
                    selectedUser?._id === conv.user._id ? 'bg-gray-50' : ''
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <div className="relative">
                      <Avatar>
                        <AvatarImage src={conv.user.profilePhoto} alt={conv.user.name} />
                        <AvatarFallback>
                          {conv.user.name?.charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      {isUserOnline(conv.user._id) ? (
                        <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white z-10" />
                      ) : (
                        <div className="absolute bottom-0 right-0 w-3 h-3 bg-gray-400 rounded-full border-2 border-white z-10" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <p className="text-gray-900 font-semibold truncate">{conv.user.name}</p>
                        {conv.unreadCount > 0 && (
                          <Badge className="bg-[#0077b5]">{conv.unreadCount}</Badge>
                        )}
                      </div>
                      <p className="text-sm text-gray-600 truncate">
                        {conv.lastMessage?.text || 'No messages'}
                      </p>
                    </div>
                  </div>
                </div>
              ))
            )
          ) : activeTab === 'friends' ? (
            filteredFriends.length === 0 ? (
              <div className="p-4 text-center text-gray-500">No friends yet</div>
            ) : (
              filteredFriends.map((friend) => (
                <div
                  key={friend._id}
                  onClick={() => setSelectedUser(friend)}
                  className={`p-4 border-b border-gray-200 cursor-pointer hover:bg-gray-50 transition-colors ${
                    selectedUser?._id === friend._id ? 'bg-gray-50' : ''
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <div className="relative">
                      <Avatar>
                        <AvatarImage src={friend.profilePhoto} alt={friend.name} />
                        <AvatarFallback>
                          {friend.name?.charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      {isUserOnline(friend._id) ? (
                        <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white z-10" />
                      ) : (
                        <div className="absolute bottom-0 right-0 w-3 h-3 bg-gray-400 rounded-full border-2 border-white z-10" />
                      )}
                    </div>
                    <div className="flex-1">
                      <p className="text-white font-semibold">{friend.name}</p>
                      <p className="text-xs text-gray-400">
                        {isUserOnline(friend._id) ? 'Online' : 'Offline'}
                      </p>
                    </div>
                  </div>
                </div>
              ))
            )
          ) : (
            <div className="p-4 space-y-2">
              {friendRequests.length === 0 ? (
                <div className="text-center text-gray-500">No friend requests</div>
              ) : (
                friendRequests.map((request) => (
                  <Card key={request._id} className="bg-white border-gray-200">
                    <CardContent className="p-3">
                      <div className="flex items-center space-x-3">
                        <Avatar>
                          <AvatarImage src={request.from.profilePhoto} alt={request.from.name} />
                          <AvatarFallback>
                            {request.from.name?.charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1">
                          <p className="text-gray-900 font-semibold text-sm">{request.from.name}</p>
                          <p className="text-xs text-gray-500">
                            {request.status === 'pending' && <Clock className="inline h-3 w-3 mr-1" />}
                            {request.status === 'accepted' && <UserCheck className="inline h-3 w-3 mr-1" />}
                            {request.status === 'rejected' && <UserX className="inline h-3 w-3 mr-1" />}
                            {request.status}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 flex flex-col bg-white hidden md:flex">
        {selectedUser ? (
          <>
            {/* Chat Header */}
            <div className="p-4 border-b border-gray-200 bg-gray-50">
              <div className="flex items-center space-x-3">
                <div className="relative">
                  <Avatar>
                    <AvatarImage src={selectedUser.profilePhoto} alt={selectedUser.name} />
                    <AvatarFallback>
                      {selectedUser.name?.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  {isUserOnline(selectedUser._id) ? (
                        <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white z-10" />
                      ) : (
                        <div className="absolute bottom-0 right-0 w-3 h-3 bg-gray-400 rounded-full border-2 border-white z-10" />
                      )}
                </div>
                <div>
                  <p className="text-gray-900 font-semibold">{selectedUser.name}</p>
                  <p className="text-xs text-gray-500">
                    {isUserOnline(selectedUser._id) ? 'Online' : 'Offline'}
                  </p>
                </div>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.length === 0 ? (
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

            {/* Message Input */}
            <form onSubmit={handleSend} className="p-4 border-t border-gray-200 bg-gray-50">
              <div className="flex space-x-2">
                <Input
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Type a message..."
                  className="bg-white border-gray-300 text-gray-900"
                  disabled={sending}
                />
                <Button
                  type="submit"
                  disabled={sending || !newMessage.trim()}
                  className="bg-[#0077b5] hover:bg-[#005885] text-white"
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </form>
          </>
        ) : (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <MessageSquare className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500 text-lg">Select a conversation to start chatting</p>
            </div>
          </div>
        )}
      </div>

      {/* Mobile Chat View - Show when user is selected */}
      {selectedUser && (
        <div className="md:hidden flex-1 flex flex-col bg-white fixed inset-0 z-50 pt-20">
          {/* Mobile Chat Header */}
          <div className="p-4 border-b border-gray-200 bg-gray-50 flex items-center">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSelectedUser(null)}
              className="mr-2 text-[#0077b5]"
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </Button>
            <div className="flex items-center space-x-3 flex-1">
              <div className="relative">
                <Avatar>
                  <AvatarImage src={selectedUser.profilePhoto} alt={selectedUser.name} />
                  <AvatarFallback>
                    {selectedUser.name?.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                {isUserOnline(selectedUser._id) ? (
                  <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white z-10" />
                ) : (
                  <div className="absolute bottom-0 right-0 w-3 h-3 bg-gray-400 rounded-full border-2 border-white z-10" />
                )}
              </div>
              <div>
                <p className="text-gray-900 font-semibold">{selectedUser.name}</p>
                <p className="text-xs text-gray-500">
                  {isUserOnline(selectedUser._id) ? 'Online' : 'Offline'}
                </p>
              </div>
            </div>
          </div>

          {/* Mobile Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.length === 0 ? (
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

          {/* Mobile Message Input */}
          <form onSubmit={handleSend} className="p-4 border-t border-gray-200 bg-gray-50">
            <div className="flex space-x-2">
              <Input
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Type a message..."
                className="bg-white border-gray-300 text-gray-900"
                disabled={sending}
              />
              <Button
                type="submit"
                disabled={sending || !newMessage.trim()}
                className="bg-[#0077b5] hover:bg-[#005885] text-white"
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default Chat;

