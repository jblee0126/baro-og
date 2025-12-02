import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, Loader2, CheckCircle2 } from 'lucide-react';
import { verifyResetCode, confirmReset } from '../../services/authService';

export const ResetPasswordPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const actionCode = searchParams.get('oobCode'); // Firebase auth code

  const [email, setEmail] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(true);
  const [verifyError, setVerifyError] = useState<string | null>(null);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!actionCode) {
      setVerifyError('유효하지 않은 접근입니다. 이메일 링크를 다시 확인해주세요.');
      setIsVerifying(false);
      return;
    }

    // Verify the code on mount
    verifyResetCode(actionCode)
      .then((userEmail) => {
        setEmail(userEmail);
        setIsVerifying(false);
      })
      .catch((error) => {
        console.error(error);
        setVerifyError('링크가 만료되었거나 이미 사용되었습니다. 비밀번호 찾기를 다시 시도해주세요.');
        setIsVerifying(false);
      });
  }, [actionCode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actionCode) return;

    if (newPassword.length < 8) {
        setSubmitError('비밀번호는 8자 이상이어야 합니다.');
        return;
    }
    if (newPassword !== confirmPassword) {
        setSubmitError('비밀번호가 일치하지 않습니다.');
        return;
    }

    setLoading(true);
    setSubmitError(null);

    try {
      await confirmReset(actionCode, newPassword);
      setSuccess(true);
      setTimeout(() => {
          navigate('/login');
      }, 3000);
    } catch (error: any) {
      console.error(error);
      setSubmitError('비밀번호 재설정 중 오류가 발생했습니다. 다시 시도해주세요.');
    } finally {
      setLoading(false);
    }
  };

  if (isVerifying) {
      return (
          <div className="min-h-screen flex items-center justify-center bg-gray-50">
              <div className="flex flex-col items-center gap-4">
                  <Loader2 className="w-10 h-10 text-blue-600 animate-spin" />
                  <p className="text-gray-500">링크를 확인하는 중입니다...</p>
              </div>
          </div>
      );
  }

  if (verifyError) {
      return (
          <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
              <div className="bg-white p-8 rounded-xl shadow-lg max-w-md w-full text-center">
                  <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <span className="text-2xl">⚠️</span>
                  </div>
                  <h2 className="text-xl font-bold text-gray-900 mb-2">오류 발생</h2>
                  <p className="text-gray-600 mb-6">{verifyError}</p>
                  <button 
                    onClick={() => navigate('/login')}
                    className="w-full py-2.5 bg-gray-900 text-white rounded-lg font-medium hover:bg-black transition-colors"
                  >
                      로그인 화면으로 돌아가기
                  </button>
              </div>
          </div>
      );
  }

  if (success) {
      return (
          <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
              <div className="bg-white p-8 rounded-xl shadow-lg max-w-md w-full text-center animate-fade-in">
                  <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
                      <CheckCircle2 className="w-8 h-8" />
                  </div>
                  <h2 className="text-xl font-bold text-gray-900 mb-2">비밀번호 변경 완료</h2>
                  <p className="text-gray-600 mb-6">비밀번호가 성공적으로 변경되었습니다.<br/>잠시 후 로그인 페이지로 이동합니다.</p>
                  <button 
                    onClick={() => navigate('/login')}
                    className="w-full py-2.5 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
                  >
                      로그인하러 가기
                  </button>
              </div>
          </div>
      );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8 bg-white dark:bg-gray-800 p-8 rounded-xl shadow-lg">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">새 비밀번호 설정</h2>
          <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
            계정({email})의 새로운 비밀번호를 입력해주세요.
          </p>
        </div>

        {submitError && (
            <div className="p-3 bg-red-50 text-red-600 rounded-lg text-sm border border-red-200">
              {submitError}
            </div>
        )}

        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          <div className="space-y-4">
            <div>
              <label htmlFor="new-password" class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                새 비밀번호
              </label>
              <div className="relative">
                <input
                  id="new-password"
                  type={showPassword ? "text" : "password"}
                  required
                  className="appearance-none relative block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 placeholder-gray-500 text-gray-900 dark:text-white rounded-lg focus:outline-none focus:ring-blue-500 focus:border-blue-500 focus:z-10 sm:text-sm dark:bg-gray-700 pr-10"
                  placeholder="8자 이상, 영문/숫자"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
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

            <div>
              <label htmlFor="confirm-password" class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                새 비밀번호 확인
              </label>
              <input
                id="confirm-password"
                type="password"
                required
                className="appearance-none relative block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 placeholder-gray-500 text-gray-900 dark:text-white rounded-lg focus:outline-none focus:ring-blue-500 focus:border-blue-500 focus:z-10 sm:text-sm dark:bg-gray-700"
                placeholder="비밀번호를 한 번 더 입력하세요"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="group relative w-full flex justify-center py-2.5 px-4 border border-transparent text-sm font-medium rounded-lg text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  변경 중...
                </>
            ) : (
                '비밀번호 변경하기'
            )}
          </button>
        </form>
      </div>
    </div>
  );
};
