import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { initiateGoogleAuth } from '@/api/auth';
import { Chrome } from 'lucide-react';

const Login = () => {
  const handleGoogleLogin = () => {
    initiateGoogleAuth();
  };

  return (
    <Card className="w-full max-w-md bg-transparent border-transparent shadow-none">
      <CardHeader className="space-y-1 text-center">
        <CardTitle className="text-3xl font-bold text-white drop-shadow-lg">Welcome</CardTitle>
        <CardDescription className="text-lg text-white/90 drop-shadow-md">
          Sign in with your Google account to continue
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Button
          onClick={handleGoogleLogin}
          className="w-full h-12 text-base bg-white/10 hover:bg-white/20 text-white backdrop-blur-sm border border-white/20 shadow-lg transition-all"
          size="lg"
        >
          <Chrome className="mr-2 h-5 w-5" />
          Continue with Google
        </Button>
      </CardContent>
    </Card>
  );
};

export default Login;

