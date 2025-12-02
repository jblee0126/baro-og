import React, { useState, useRef, useEffect } from 'react';
import { User as UserIcon, LogOut, Settings, ChevronDown, UserCog } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { logout } from '../../services/authService';
import { useNavigate } from 'react-router-dom';
import { ProfileEditModal } from './ProfileEditModal';

export const UserMenu: React.FC = () => {
  const { user, userProfile } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (error) {
      console.error("Logout failed", error);
    }
  };

  if (!user) return null;

  // Display Name Logic
  const displayName = userProfile?.name || user.displayName || user.email?.split('@')[0] || 'User';
  const initial = displayName.charAt(0).toUpperCase();

  return (
    <>
      <div className="relative" ref={menuRef}>
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center gap-2 p-1.5 pl-3 pr-2 rounded-full hover:bg-gray-100 transition-colors border border-transparent hover:border-gray-200 group"
        >
          <div className="text-right hidden sm:block">
            <p className="text-sm font-bold text-gray-700 leading-none">{displayName}</p>
            <p className="text-xs text-gray-500 font-medium leading-none mt-1">
                {userProfile?.position || userProfile?.team || 'Team Member'}
            </p>
          </div>
          {userProfile?.photoURL ? (
              <img 
                src={userProfile.photoURL} 
                alt="Profile" 
                className="w-9 h-9 rounded-full object-cover shadow-sm ring-2 ring-white group-hover:ring-blue-50 transition-all"
                onError={(e) => { e.currentTarget.style.display='none'; e.currentTarget.nextElementSibling?.classList.remove('hidden');}}
              />
          ) : null}
          <div className={`w-9 h-9 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold shadow-sm ring-2 ring-white group-hover:ring-blue-50 transition-all ${userProfile?.photoURL ? 'hidden' : ''}`}>
            {initial}
          </div>
          <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
        </button>

        {isOpen && (
          <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-xl shadow-xl border border-gray-100 overflow-hidden py-1 z-[100] animate-fade-in origin-top-right">
            <div className="px-4 py-3 border-b border-gray-50 bg-gray-50/30">
                <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Signed in as</p>
                <p className="text-sm font-bold text-gray-900 truncate">{user.email}</p>
            </div>
            
            <div className="p-1">
                <button
                    onClick={() => {
                        setIsOpen(false);
                        setIsEditModalOpen(true);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 rounded-lg transition-colors text-left"
                >
                    <UserCog className="w-4 h-4 text-gray-500" />
                    <span>내 정보 수정</span>
                </button>
            </div>

            <div className="border-t border-gray-100 p-1">
                <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors text-left font-medium"
                >
                    <LogOut className="w-4 h-4" />
                    <span>로그아웃</span>
                </button>
            </div>
          </div>
        )}
      </div>

      <ProfileEditModal 
        isOpen={isEditModalOpen} 
        onClose={() => setIsEditModalOpen(false)} 
      />
    </>
  );
};
