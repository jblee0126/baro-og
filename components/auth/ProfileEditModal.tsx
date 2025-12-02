import React, { useState, useEffect, useRef } from 'react';
import { X, Loader2, Save, Eye, EyeOff, Camera } from 'lucide-react';
import { doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { updatePassword, updateProfile } from 'firebase/auth';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../../services/firebase';
import { useAuth } from '../../contexts/AuthContext';
import { ORGANIZATION } from '../../constants';

interface ProfileEditModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ProfileEditModal: React.FC<ProfileEditModalProps> = ({ isOpen, onClose }) => {
  const { user, userProfile, refreshProfile } = useAuth();
  const [formData, setFormData] = useState({
    name: '',
    division: '',
    team: '',
    position: '',
    title: ''
  });

  // Image Upload State
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  
  // Password Change State
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [passwords, setPasswords] = useState({
    newPassword: '',
    confirmPassword: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && userProfile) {
      setFormData({
        name: userProfile.name || '',
        division: userProfile.division || '',
        team: userProfile.team || '',
        position: userProfile.position || '',
        title: userProfile.title || ''
      });
      // Reset image state
      setImageFile(null);
      setImagePreview(userProfile.photoURL || null);
      // Reset password state
      setIsChangingPassword(false);
      setPasswords({ newPassword: '', confirmPassword: '' });
      setError(null);
      setSuccessMsg(null);
    }
  }, [isOpen, userProfile]);

  if (!isOpen) return null;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    // Division and Team are read-only in this modal
    if (name !== 'division' && name !== 'team') {
        setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setPasswords(prev => ({ ...prev, [name]: value }));
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      // Basic validation (e.g., file type, size)
      if (!file.type.startsWith('image/')) {
          setError('이미지 파일만 업로드할 수 있습니다.');
          return;
      }
      if (file.size > 5 * 1024 * 1024) { // 5MB limit
          setError('이미지 크기는 5MB를 초과할 수 없습니다.');
          return;
      }
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
      setError(null); // Clear previous errors
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    
    if (!formData.name.trim()) {
        setError('이름은 필수 입력 항목입니다.');
        return;
    }

    // Password Validation if changing
    if (isChangingPassword) {
        if (passwords.newPassword.length < 8) {
            setError('비밀번호는 8자 이상이어야 합니다.');
            return;
        }
        if (passwords.newPassword !== passwords.confirmPassword) {
            setError('비밀번호가 일치하지 않습니다.');
            return;
        }
        const hasLetter = /[a-zA-Z]/.test(passwords.newPassword);
        const hasNumber = /\d/.test(passwords.newPassword);
        if (!hasLetter || !hasNumber) {
            setError('비밀번호는 영문과 숫자를 조합해야 합니다.');
            return;
        }
    }

    setLoading(true);
    setError(null);
    setSuccessMsg(null);

    try {
      let photoURL = userProfile?.photoURL;

      // 1. Upload new image if selected
      if (imageFile) {
        setIsUploading(true);
        const imageRef = ref(storage, `profile_images/${user.uid}/${imageFile.name}`);
        const snapshot = await uploadBytes(imageRef, imageFile);
        photoURL = await getDownloadURL(snapshot.ref);
        setIsUploading(false);
      }
      
      // 2. Update Profile in Auth
      await updateProfile(user, {
          displayName: formData.name,
          photoURL: photoURL, // This updates auth user photoURL
      });

      // 3. Update Profile in Firestore
      const userRef = doc(db, 'users', user.uid);
      await updateDoc(userRef, {
        name: formData.name,
        // division: formData.division, // Removed to prevent updates
        // team: formData.team,         // Removed to prevent updates
        position: formData.position || null,
        title: formData.title || null,
        photoURL: photoURL || null,
        updatedAt: serverTimestamp()
      });

      // 4. Update Password in Auth (if requested)
      if (isChangingPassword && user.providerData[0]?.providerId === 'password') {
          await updatePassword(user, passwords.newPassword);
      }

      await refreshProfile(); // Refresh context
      setSuccessMsg('정보가 성공적으로 수정되었습니다.');
      
      setTimeout(() => {
          onClose();
      }, 1000);

    } catch (err: any) {
      console.error(err);
      if (err.code === 'auth/requires-recent-login') {
          setError('보안을 위해 다시 로그인한 후 비밀번호를 변경해주세요.');
      } else {
          setError('수정 중 오류가 발생했습니다.');
      }
    } finally {
      setLoading(false);
      setIsUploading(false);
    }
  };

  const isEmailUser = user?.providerData[0]?.providerId === 'password';

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg overflow-hidden border border-gray-100 max-h-[90vh] flex flex-col">
        <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
          <div>
              <h2 className="text-lg font-bold text-gray-900">내 정보 수정</h2>
              <p className="text-xs text-gray-500 mt-1">프로필 및 계정 정보를 관리합니다.</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700 transition-colors p-1 hover:bg-gray-100 rounded-full">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto custom-scrollbar">
          {error && (
            <div className="mb-4 p-3 bg-red-50 text-red-600 rounded-lg text-sm border border-red-200">
              {error}
            </div>
          )}
          {successMsg && (
            <div className="mb-4 p-3 bg-green-50 text-green-600 rounded-lg text-sm border border-green-200">
              {successMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">

            {/* Profile Image Section */}
            <div className='flex items-center justify-center py-4'>
                <div className='relative'>
                    <img 
                        src={imagePreview || '/default-profile.png'} 
                        alt="Profile" 
                        className='w-28 h-28 rounded-full object-cover border-4 border-white shadow-md'
                        onError={(e) => { e.currentTarget.src = '/default-profile.png'; }} // Fallback for broken image links
                    />
                    <input 
                        type="file" 
                        ref={fileInputRef} 
                        onChange={handleImageChange} 
                        accept="image/*" 
                        className="hidden" 
                    />
                     <button 
                        type="button" 
                        onClick={() => fileInputRef.current?.click()} 
                        className='absolute bottom-0 right-0 bg-blue-600 text-white p-2 rounded-full hover:bg-blue-700 transition-all duration-200 shadow-md border-2 border-white'
                        aria-label="Change profile picture"
                        disabled={loading}
                    >
                        <Camera size={16}/>
                    </button>
                </div>
            </div>
             
             {/* Basic Info Section */}
             <div className="space-y-4">
                <h3 className="text-sm font-bold text-gray-900 border-b pb-2">기본 정보</h3>
                
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                    이메일
                  </label>
                  <input
                    type="email"
                    value={user?.email || ''}
                    disabled
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg bg-gray-100 text-gray-500 text-sm cursor-not-allowed"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                    이름 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                    placeholder="이름 입력"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                      본부
                    </label>
                    <input
                      type="text"
                      name="division"
                      value={formData.division}
                      disabled
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg bg-gray-100 text-gray-500 text-sm cursor-not-allowed"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                      팀
                    </label>
                    <input
                      type="text"
                      name="team"
                      value={formData.team}
                      disabled
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg bg-gray-100 text-gray-500 text-sm cursor-not-allowed"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                      직급
                    </label>
                    <input
                      type="text"
                      name="position"
                      value={formData.position}
                      onChange={handleChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                      placeholder="예: 책임"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                      직책
                    </label>
                    <input
                      type="text"
                      name="title"
                      value={formData.title}
                      onChange={handleChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                      placeholder="예: 팀장"
                    />
                  </div>
                </div>
             </div>

             {/* Password Change Section (Only for Email Provider) */}
             {isEmailUser && (
                 <div className="space-y-4 pt-2">
                    <div className="flex items-center justify-between border-b pb-2">
                        <h3 className="text-sm font-bold text-gray-900">비밀번호 변경</h3>
                        <div className="flex items-center">
                            <input 
                                id="change-pw" 
                                type="checkbox" 
                                checked={isChangingPassword} 
                                onChange={(e) => setIsChangingPassword(e.target.checked)}
                                className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500 cursor-pointer"
                            />
                            <label htmlFor="change-pw" className="ml-2 text-xs text-gray-600 cursor-pointer select-none">변경하기</label>
                        </div>
                    </div>

                    {isChangingPassword && (
                        <div className="space-y-3 bg-gray-50 p-4 rounded-lg border border-gray-200 animate-fade-in">
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">새 비밀번호</label>
                                <div className="relative">
                                    <input
                                        type={showPassword ? "text" : "password"}
                                        name="newPassword"
                                        value={passwords.newPassword}
                                        onChange={handlePasswordChange}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm pr-10"
                                        placeholder="8자 이상, 영문/숫자"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                    >
                                        {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                                    </button>
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">새 비밀번호 확인</label>
                                <div className="relative">
                                    <input
                                        type={showConfirmPassword ? "text" : "password"}
                                        name="confirmPassword"
                                        value={passwords.confirmPassword}
                                        onChange={handlePasswordChange}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm pr-10"
                                        placeholder="한 번 더 입력"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                    >
                                        {showConfirmPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                 </div>
             )}

            <div className="pt-4 flex justify-end gap-2 border-t border-gray-100 mt-4">
                <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm font-medium transition-colors"
                >
                    취소
                </button>
                <button
                    type="submit"
                    disabled={loading}
                    className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-bold transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    {isUploading ? '업로드 중...' : '저장하기'}
                </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
