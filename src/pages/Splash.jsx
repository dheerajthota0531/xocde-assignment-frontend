import { useState, useEffect } from 'react';
import DecryptedText from '@/components/DecryptedText';
import Threads from '@/components/Threads';
import Login from './Login';

const Splash = () => {
  const [showDecryptedText, setShowDecryptedText] = useState(true);
  const [showThreads, setShowThreads] = useState(false);
  const [showLogin, setShowLogin] = useState(false);

  useEffect(() => {
    // Show Threads immediately
    setShowThreads(true);
    
    // Show DecryptedText first
    const timer1 = setTimeout(() => {
      setShowDecryptedText(false);
    }, 4000); // Show text for 2 seconds

    // Show Login after text animation
    const timer2 = setTimeout(() => {
      setShowLogin(true);
    }, 5000); // Show login shortly after text finishes

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
    };
  }, []);

  return (
    <div className="relative w-full h-screen overflow-hidden bg-black">
      {/* Threads background */}
      <div className="absolute inset-0 z-0">
        <Threads 
          color={[1, 1, 1]} 
          amplitude={1} 
          distance={0.3}
          enableMouseInteraction={true}
          className="w-full h-full"
        />
      </div>

      {/* DecryptedText overlay */}
      {showDecryptedText && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/80 ">
          <div className="text-center">
            <DecryptedText
              text="Xcode Assignment Done By- Dheeraj"
              speed={100}
              maxIterations={30}
              sequential={true}
              revealDirection="start"
              className="text-white"
              encryptedClassName="text-gray-500"
              parentClassName="text-5xl font-bold whitespace-pre-line"
              animateOn="view"
            />
          </div>
        </div>
      )}

      {/* Login integrated into Threads */}
      {showLogin && (
        <div className="absolute inset-0 z-10 flex items-center justify-center">
          <div className="w-full max-w-md px-4">
            <Login />
          </div>
        </div>
      )}
    </div>
  );
};

export default Splash;

