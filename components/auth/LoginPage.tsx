import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { signInWithEmail, signInWithGoogle, handleGoogleUserProfile } from '../../services/authService';
import { SignUpModal } from './SignUpModal';
import { PasswordResetModal } from './PasswordResetModal';
import { GoogleProfileModal } from './GoogleProfileModal';
import { User } from 'firebase/auth';

export const LoginPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [isSignUpOpen, setIsSignUpOpen] = useState(false);
  const [isResetOpen, setIsResetOpen] = useState(false);
  const [googleUser, setGoogleUser] = useState<User | null>(null);
  const [isGoogleProfileOpen, setIsGoogleProfileOpen] = useState(false);

  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
        setError('이메일과 비밀번호를 입력해주세요.');
        return;
    }

    setLoading(true);
    setError(null);
    try {
      await signInWithEmail(email, password);
      navigate('/'); // Redirect to dashboard
    } catch (err: any) {
       console.error(err);
      if (err.code === 'auth/invalid-credential' || err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password') {
        setError('이메일 또는 비밀번호가 일치하지 않습니다.');
      } else if (err.code === 'auth/invalid-email') {
         setError('올바른 이메일 형식이 아닙니다.');
      } else if (err.code === 'auth/configuration-not-found' || err.code === 'auth/operation-not-allowed') {
         setError('Firebase Console에서 이메일 로그인이 활성화되지 않았습니다. Authentication 설정을 확인해주세요.');
      } else {
        setError('로그인 중 오류가 발생했습니다. 다시 시도해주세요.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError(null);
    try {
      const user = await signInWithGoogle();
      const result = await handleGoogleUserProfile(user);
      
      if (result.status === 'needs_completion') {
        setGoogleUser(user);
        setIsGoogleProfileOpen(true);
      } else {
        navigate('/');
      }
    } catch (err: any) {
        console.error(err);
        if (err.code === 'auth/popup-closed-by-user') {
            return;
        }
        if (err.code === 'auth/configuration-not-found' || err.code === 'auth/operation-not-allowed') {
            setError('Google 로그인이 설정되지 않았습니다.\nFirebase Console > Authentication > Sign-in method 탭에서 Google 로그인을 활성화해주세요.');
        } else if (err.code === 'auth/unauthorized-domain') {
            setError('현재 도메인이 승인되지 않았습니다.\nFirebase Console > Authentication > Settings > Authorized domains에 현재 도메인을 추가해주세요.');
        } else {
            setError(`Google 로그인 중 오류가 발생했습니다 (${err.code}).\n관리자에게 문의하세요.`);
        }
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <img
          className="mx-auto h-12 w-auto"
          src="/logo.png"
          alt="Nexus AI"
        />
        <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900 dark:text-white">
          Nexus AI Task Manager
        </h2>
        <p className="mt-2 text-center text-sm text-gray-600 dark:text-gray-400">
          Sign in to your account to continue
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white dark:bg-gray-800 py-8 px-4 shadow sm:rounded-lg sm:px-10">
          {error && (
             <div className="mb-4 p-3 bg-red-50 text-red-600 rounded-lg text-sm border border-red-200 whitespace-pre-line">
              {error}
            </div>
          )}

          <form className="space-y-6" onSubmit={handleLogin}>
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Email address
              </label>
              <div className="mt-1">
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="appearance-none block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm dark:bg-gray-700 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Password
              </label>
              <div className="mt-1 relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="appearance-none block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm dark:bg-gray-700 dark:text-white pr-10"
                />
                 <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="text-sm">
                <button
                  type="button"
                  onClick={() => setIsResetOpen(true)}
                  className="font-medium text-blue-600 hover:text-blue-500"
                >
                  Forgot your password?
                </button>
              </div>
              <div className="text-sm">
                 <button
                  type="button"
                  onClick={() => setIsSignUpOpen(true)}
                  className="font-medium text-blue-600 hover:text-blue-500"
                >
                  Sign Up
                </button>
              </div>
            </div>

            <div>
              <button
                type="submit"
                disabled={loading}
                className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? <Loader2 className="animate-spin h-5 w-5" /> : 'Sign in'}
              </button>
            </div>
          </form>

          <div className="mt-6">
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-300 dark:border-gray-600" />
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-white dark:bg-gray-800 text-gray-500">
                  Or continue with
                </span>
              </div>
            </div>

            <div className="mt-6">
               <button
                onClick={handleGoogleLogin}
                className="w-full flex justify-center py-2 px-4 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                 <img className="h-5 w-5 mr-2" src="https://www.svgrepo.com/show/475656/google-color.svg" alt="Google logo" />
                 Sign in with Google
              </button>
            </div>
          </div>
        </div>
      </div>
      
      <SignUpModal 
        isOpen={isSignUpOpen} 
        onClose={() => setIsSignUpOpen(false)}
        onSuccess={() => {
             navigate('/');
        }}
      />
      
      <PasswordResetModal
        isOpen={isResetOpen}
        onClose={() => setIsResetOpen(false)}
      />

      {googleUser && (
        <GoogleProfileModal
          user={googleUser}
          isOpen={isGoogleProfileOpen}
          onSuccess={() => {
             setIsGoogleProfileOpen(false);
             navigate('/');
          }}
        />
      )}

    </div>
  );
};
