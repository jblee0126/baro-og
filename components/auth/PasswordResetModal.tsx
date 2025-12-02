import React, { useState, useEffect } from 'react';
import { X, Loader2 } from 'lucide-react';
import { resetPassword } from '../../services/authService';

interface PasswordResetModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PasswordResetModal: React.FC<PasswordResetModalProps> = ({ isOpen, onClose }) => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (isOpen) {
        setEmail('');
        setMessage(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
        setMessage({ type: 'error', text: '이메일을 입력해주세요.' });
        return;
    }
    
    setLoading(true);
    setMessage(null);
    
    try {
      await resetPassword(email);
      setMessage({ type: 'success', text: '비밀번호 재설정 이메일이 발송되었습니다. 메일함을 확인해주세요.' });
    } catch (error: any) {
      if (error.code === 'auth/user-not-found') {
        setMessage({ type: 'error', text: '가입되지 않은 이메일입니다.' });
      } else if (error.code === 'auth/invalid-email') {
         setMessage({ type: 'error', text: '올바른 이메일 형식이 아닙니다.' });
      } else {
        setMessage({ type: 'error', text: '오류가 발생했습니다. 다시 시도해주세요.' });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl w-full max-w-md overflow-hidden">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">비밀번호 찾기</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6">
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">
            가입하신 이메일을 입력하시면 비밀번호 재설정 링크를 보내드립니다.
          </p>
          
          {message && (
             <div className={`mb-4 p-3 rounded-lg text-sm border ${
                 message.type === 'success' 
                 ? 'bg-green-50 text-green-600 border-green-200' 
                 : 'bg-red-50 text-red-600 border-red-200'
             }`}>
              {message.text}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                이메일
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                placeholder="example@company.com"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2.5 rounded-lg transition-colors flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  전송중...
                </>
              ) : (
                '이메일 전송'
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
