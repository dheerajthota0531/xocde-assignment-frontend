import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/context/AuthContext';
import { LogOut, MessageSquare } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { getConversations } from '@/api/chat';
import NotificationPanel from './notifications/NotificationPanel';
import PillNav from './PillNav';

const Layout = ({ children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [unreadCount, setUnreadCount] = useState(0);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const isLoginPage = location.pathname === '/login';
  const isSplashPage = location.pathname === '/';
  const isAuthCallback = location.pathname === '/auth/callback';

  // Fetch unread message count and listen for real-time updates
  useEffect(() => {
    if (user && !isLoginPage && !isSplashPage && !isAuthCallback) {
      const fetchUnreadCount = async () => {
        try {
          const response = await getConversations();
          const totalUnread = (response.data || []).reduce(
            (sum, conv) => sum + (conv.unreadCount || 0),
            0
          );
          setUnreadCount(totalUnread);
        } catch (error) {
          console.error('Error fetching unread count:', error);
        }
      };

      fetchUnreadCount();
      // Refresh every 10 seconds for real-time feel
      const interval = setInterval(fetchUnreadCount, 10000);
      return () => clearInterval(interval);
    }
  }, [user, isLoginPage, isSplashPage, isAuthCallback]);

  if (isLoginPage || isSplashPage || isAuthCallback) {
    return <>{children}</>;
  }

  const navItems = [
    {
      label: 'Home',
      href: '/feed',
    },
    {
      label: 'Feed',
      href: '/feed',
    },
    {
      label: 'Chat',
      href: '/chat',
    },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white border-b border-gray-200 sticky top-0 z-40 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-20">
            {/* PillNav */}
            <div className="flex-1 flex items-center">
              <PillNav
                logo="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%230077b5'%3E%3Cpath d='M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z'/%3E%3C/svg%3E"
                logoAlt="LinkedIn"
                items={navItems}
                activeHref={location.pathname}
                baseColor="#0077b5"
                pillColor="#fff"
                hoveredPillTextColor="#0077b5"
                pillTextColor="#666"
                initialLoadAnimation={false}
              />
            </div>

            {/* User Info and Logout */}
            {user && (
              <div className="flex items-center space-x-4">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => navigate('/chat')}
                  className="bg-[#0077b5] hover:bg-[#005885] text-white relative"
                >
                  <MessageSquare className="h-5 w-5 text-white" />
                  {unreadCount > 0 && (
                    <Badge className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 bg-red-600 text-white text-xs">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </Badge>
                  )}
                </Button>
                <div className="text-right hidden sm:block">
                  <p className="text-sm font-medium text-gray-900">{user.name}</p>
                  <p className="text-xs text-gray-500">{user.email}</p>
                </div>
                <div className="w-10 h-10 rounded-full bg-[#0077b5] flex items-center justify-center overflow-hidden border-2 border-[#0077b5]">
                  {user.profilePhoto ? (
                    <img
                      src={user.profilePhoto}
                      alt={user.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-white font-semibold">
                      {user.name?.charAt(0).toUpperCase()}
                    </span>
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleLogout}
                  className="bg-[#0077b5] hover:bg-[#005885] text-white"
                >
                  <LogOut className="h-5 w-5 text-white" />
                </Button>
              </div>
            )}
          </div>
        </div>
      </nav>

      <main className="min-h-[calc(100vh-5rem)]">{children}</main>

      <NotificationPanel onFriendAccepted={(userId) => {
        // This will be handled by Feed component
        window.dispatchEvent(new CustomEvent('friendAccepted', { detail: userId }));
      }} />
    </div>
  );
};

export default Layout;

