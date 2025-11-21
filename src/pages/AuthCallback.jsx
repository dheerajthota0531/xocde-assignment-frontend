import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const AuthCallback = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { isAuthenticated, loading } = useAuth();

  useEffect(() => {
    const error = searchParams.get('error');

    if (error) {
      console.error('OAuth error:', error);
      navigate('/login?error=auth_failed', { replace: true });
      return;
    }

    // AuthContext handles the token processing
    // Once authenticated, redirect to feed
    if (!loading && isAuthenticated) {
      navigate('/feed', { replace: true });
    } else if (!loading && !isAuthenticated) {
      // No token or auth failed, redirect to login
      navigate('/login', { replace: true });
    }
  }, [searchParams, navigate, isAuthenticated, loading]);

  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white mx-auto mb-4"></div>
        <p className="text-gray-400">Completing sign in...</p>
      </div>
    </div>
  );
};

export default AuthCallback;

