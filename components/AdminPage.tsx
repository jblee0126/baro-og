import React, { useState, useEffect } from 'react';
import { Users, FileClock, ShieldCheck, Search, Loader2, Save, X, RefreshCw, ArrowRight } from './Icons';
import { getAllUsers, UserData, updateUserByAdmin } from '../services/authService';
import { taskService } from '../services/taskService';
import { useAuth } from '../contexts/AuthContext';
import { ORGANIZATION } from '../constants';
import { ActivityLog } from '../types';

type AdminTab = 'USERS' | 'LOGS';

export const AdminPage: React.FC = () => {
  const { userProfile } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>('USERS');
  
  // User Management State
  const [users, setUsers] = useState<UserData[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [editingUser, setEditingUser] = useState<UserData | null>(null);

  // Activity Log State
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [logLoading, setLogLoading] = useState(false);

  useEffect(() => {
      if (activeTab === 'USERS') {
          fetchUsers();
      } else if (activeTab === 'LOGS') {
          fetchLogs();
      }
  }, [activeTab]);

  const fetchUsers = async () => {
      setLoading(true);
      const data = await getAllUsers();
      setUsers(data);
      setLoading(false);
  };

  const fetchLogs = async () => {
      setLogLoading(true);
      try {
        const data = await taskService.getActivityLogs(50);
        setLogs(data);
      } catch (e) {
          console.error("Failed to load logs", e);
      } finally {
          setLogLoading(false);
      }
  }

  const filteredUsers = users.filter(u => 
      u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Edit Handlers
  const handleEditClick = (user: UserData) => {
      setEditingUser({ ...user });
  };

  const handleSaveUser = async () => {
      if (!editingUser || !editingUser.uid) return;
      try {
          await updateUserByAdmin(editingUser.uid, {
              division: editingUser.division,
              team: editingUser.team,
              position: editingUser.position,
              title: editingUser.title,
              isAdmin: editingUser.isAdmin
          });
          // Update local state
          setUsers(prev => prev.map(u => u.uid === editingUser.uid ? editingUser : u));
          setEditingUser(null);
          alert('사용자 정보가 수정되었습니다.');
      } catch (e) {
          console.error(e);
          alert('수정 중 오류가 발생했습니다.');
      }
  };

  const handleEditChange = (field: keyof UserData, value: any) => {
      if (editingUser) {
          setEditingUser({ ...editingUser, [field]: value });
      }
  };

  // Division Change specifically to reset team
  const handleDivisionChange = (division: string) => {
      if (editingUser) {
          setEditingUser({ ...editingUser, division, team: '' });
      }
  }

  // Access Control (Simple Check)
  if (userProfile && !userProfile.isAdmin) {
      return (
          <div className="flex flex-col items-center justify-center h-full text-gray-500">
              <ShieldCheck className="w-16 h-16 mb-4 text-red-500 opacity-50" />
              <h2 className="text-xl font-bold text-gray-900">접근 권한이 없습니다.</h2>
              <p className="mt-2">관리자 계정으로 로그인해주세요.</p>
          </div>
      );
  }

  return (
    <div className="h-full flex flex-col bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-8 py-5 flex items-center gap-3 shrink-0">
        <div className="w-10 h-10 bg-gray-900 rounded-xl flex items-center justify-center text-white shadow-lg">
            <ShieldCheck className="w-6 h-6" />
        </div>
        <div>
            <h1 className="text-xl font-bold text-gray-900">Admin Console</h1>
            <p className="text-xs text-gray-500">System Management & Logs</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="px-8 mt-6 shrink-0">
          <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-gray-200 w-fit shadow-sm">
              <button
                  onClick={() => setActiveTab('USERS')}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-bold transition-all
                      ${activeTab === 'USERS' 
                          ? 'bg-gray-100 text-gray-900 shadow-sm' 
                          : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'}`}
              >
                  <Users className="w-4 h-4" />
                  User Management
              </button>
              <button
                  onClick={() => setActiveTab('LOGS')}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-bold transition-all
                      ${activeTab === 'LOGS' 
                          ? 'bg-gray-100 text-gray-900 shadow-sm' 
                          : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'}`}
              >
                  <FileClock className="w-4 h-4" />
                  Activity Logs
              </button>
          </div>
      </div>
      
      {/* Content */}
      <div className="flex-1 p-8 overflow-hidden">
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm h-full flex flex-col overflow-hidden">
              {activeTab === 'USERS' && (
                  <div className="flex flex-col h-full">
                      {/* Toolbar */}
                      <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-white">
                          <div className="relative w-72">
                              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                              <input 
                                  type="text" 
                                  placeholder="이름, 이메일 검색..." 
                                  value={searchQuery}
                                  onChange={(e) => setSearchQuery(e.target.value)}
                                  className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                              />
                          </div>
                          <button onClick={fetchUsers} className="p-2 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100 transition-colors" title="새로고침">
                              <Loader2 className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
                          </button>
                      </div>

                      {/* Table */}
                      <div className="flex-1 overflow-auto">
                          <table className="w-full text-left border-collapse">
                              <thead className="bg-gray-50 sticky top-0 z-10">
                                  <tr>
                                      <th className="px-6 py-3 text-xs font-bold text-gray-500 uppercase tracking-wider border-b border-gray-100">사용자</th>
                                      <th className="px-6 py-3 text-xs font-bold text-gray-500 uppercase tracking-wider border-b border-gray-100">조직</th>
                                      <th className="px-6 py-3 text-xs font-bold text-gray-500 uppercase tracking-wider border-b border-gray-100">직급/직책</th>
                                      <th className="px-6 py-3 text-xs font-bold text-gray-500 uppercase tracking-wider border-b border-gray-100">권한</th>
                                      <th className="px-6 py-3 text-xs font-bold text-gray-500 uppercase tracking-wider border-b border-gray-100 text-right">관리</th>
                                  </tr>
                              </thead>
                              <tbody className="divide-y divide-gray-100">
                                  {filteredUsers.map(user => (
                                      <tr key={user.uid} className="hover:bg-gray-50/50 transition-colors group">
                                          <td className="px-6 py-4">
                                              <div className="flex items-center gap-3">
                                                  <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center text-xs font-bold text-gray-500 overflow-hidden">
                                                      {user.photoURL ? <img src={user.photoURL} alt={user.name} className="w-full h-full object-cover" /> : user.name[0]}
                                                  </div>
                                                  <div>
                                                      <p className="text-sm font-bold text-gray-900">{user.name}</p>
                                                      <p className="text-xs text-gray-500">{user.email}</p>
                                                  </div>
                                              </div>
                                          </td>
                                          <td className="px-6 py-4">
                                              <p className="text-sm text-gray-700">{user.division || '-'}</p>
                                              <p className="text-xs text-gray-500">{user.team || '-'}</p>
                                          </td>
                                          <td className="px-6 py-4 text-sm text-gray-600">
                                              {user.position || ''} {user.title ? `/ ${user.title}` : ''}
                                          </td>
                                          <td className="px-6 py-4">
                                              {user.isAdmin ? (
                                                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                                                      Admin
                                                  </span>
                                              ) : (
                                                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                                                      User
                                                  </span>
                                              )}
                                          </td>
                                          <td className="px-6 py-4 text-right">
                                              <button 
                                                  onClick={() => handleEditClick(user)}
                                                  className="text-blue-600 hover:text-blue-800 text-sm font-medium hover:underline opacity-0 group-hover:opacity-100 transition-opacity"
                                              >
                                                  수정
                                              </button>
                                          </td>
                                      </tr>
                                  ))}
                              </tbody>
                          </table>
                      </div>
                  </div>
              )}
              
              {activeTab === 'LOGS' && (
                  <div className="flex flex-col h-full">
                       <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-white">
                           <h3 className="font-bold text-gray-900">Recent Activity</h3>
                           <button onClick={fetchLogs} className="p-2 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100 transition-colors" title="새로고침">
                                <RefreshCw className={`w-5 h-5 ${logLoading ? 'animate-spin' : ''}`} />
                           </button>
                       </div>
                       <div className="flex-1 overflow-auto bg-gray-50 p-6">
                            {logs.length === 0 ? (
                                <div className="flex flex-col items-center justify-center h-full text-gray-400">
                                    <FileClock className="w-16 h-16 mb-4 opacity-20" />
                                    <p className="text-sm">기록된 활동 로그가 없습니다.</p>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {logs.map((log) => (
                                        <div key={log.id} className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex items-start gap-4 hover:shadow-md transition-shadow">
                                            <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 mt-1
                                                ${log.action === 'CREATE' ? 'bg-green-100 text-green-600' : 
                                                  log.action === 'UPDATE' ? 'bg-blue-100 text-blue-600' :
                                                  log.action === 'DELETE' ? 'bg-red-100 text-red-600' :
                                                  'bg-purple-100 text-purple-600'}`}>
                                                {log.action === 'CREATE' && <span className="font-bold text-xs">NEW</span>}
                                                {log.action === 'UPDATE' && <RefreshCw className="w-5 h-5" />}
                                                {log.action === 'DELETE' && <X className="w-5 h-5" />}
                                                {log.action === 'STATUS_CHANGE' && <span className="font-bold text-xs">ST</span>}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="flex justify-between items-start">
                                                    <div>
                                                        <p className="font-bold text-gray-900 text-sm">
                                                            {log.userName}
                                                            <span className="font-normal text-gray-500 mx-1">
                                                                {log.action === 'CREATE' ? 'created' : 
                                                                 log.action === 'UPDATE' ? 'updated' :
                                                                 log.action === 'DELETE' ? 'deleted' :
                                                                 'changed status of'}
                                                            </span>
                                                            <span className="text-blue-600 font-medium">{log.taskTitle}</span>
                                                        </p>
                                                        
                                                        {/* Details or Change Log */}
                                                        <div className="mt-1">
                                                            {log.changes ? (
                                                                <div className="space-y-1">
                                                                    {log.changes.map((change, idx) => (
                                                                        <div key={idx} className="flex items-center gap-2 text-xs bg-gray-50 px-2 py-1 rounded border border-gray-100 w-fit">
                                                                            <span className="font-semibold text-gray-600 uppercase tracking-wider text-[10px]">{change.field}</span>
                                                                            <span className="text-gray-500 line-through truncate max-w-[100px]">{String(change.oldValue)}</span>
                                                                            <ArrowRight className="w-3 h-3 text-gray-400" />
                                                                            <span className="text-gray-900 font-medium truncate max-w-[150px]">{String(change.newValue)}</span>
                                                                        </div>
                                                                    ))}
                                                                </div>
                                                            ) : (
                                                                log.details && (
                                                                    <p className="text-xs text-gray-500 bg-gray-50 p-1.5 rounded inline-block border border-gray-100">
                                                                        {log.details}
                                                                    </p>
                                                                )
                                                            )}
                                                        </div>
                                                    </div>
                                                    <span className="text-xs text-gray-400 whitespace-nowrap ml-2 shrink-0">
                                                        {new Date(log.timestamp).toLocaleString()}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                       </div>
                  </div>
              )}
          </div>
      </div>

      {/* Edit User Modal */}
      {editingUser && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-sm">
              <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden border border-gray-100 animate-in fade-in zoom-in-95 duration-200">
                  <div className="p-5 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                      <h3 className="font-bold text-gray-900">사용자 정보 수정</h3>
                      <button onClick={() => setEditingUser(null)}><X className="w-5 h-5 text-gray-400 hover:text-gray-600" /></button>
                  </div>
                  <div className="p-6 space-y-4">
                      <div>
                          <label className="block text-xs font-bold text-gray-500 uppercase mb-1">이름 (수정 불가)</label>
                          <input type="text" value={editingUser.name} disabled className="w-full px-3 py-2 bg-gray-100 border border-gray-200 rounded-lg text-sm text-gray-500 cursor-not-allowed" />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                          <div>
                              <label className="block text-xs font-bold text-gray-500 uppercase mb-1">본부</label>
                              <select 
                                  value={editingUser.division || ''} 
                                  onChange={(e) => handleDivisionChange(e.target.value)}
                                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                              >
                                  <option value="">선택</option>
                                  {Object.keys(ORGANIZATION).map(div => <option key={div} value={div}>{div}</option>)}
                              </select>
                          </div>
                          <div>
                              <label className="block text-xs font-bold text-gray-500 uppercase mb-1">팀</label>
                              <select 
                                  value={editingUser.team || ''} 
                                  onChange={(e) => handleEditChange('team', e.target.value)}
                                  disabled={!editingUser.division}
                                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none disabled:bg-gray-50 disabled:text-gray-400"
                              >
                                  <option value="">선택</option>
                                  {editingUser.division && ORGANIZATION[editingUser.division]?.map(team => <option key={team} value={team}>{team}</option>)}
                              </select>
                          </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                          <div>
                              <label className="block text-xs font-bold text-gray-500 uppercase mb-1">직급</label>
                              <input 
                                  type="text" 
                                  value={editingUser.position || ''} 
                                  onChange={(e) => handleEditChange('position', e.target.value)}
                                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" 
                              />
                          </div>
                          <div>
                              <label className="block text-xs font-bold text-gray-500 uppercase mb-1">직책</label>
                              <input 
                                  type="text" 
                                  value={editingUser.title || ''} 
                                  onChange={(e) => handleEditChange('title', e.target.value)}
                                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" 
                              />
                          </div>
                      </div>
                      <div className="pt-2 border-t border-gray-100">
                          <label className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors border border-transparent hover:border-gray-200">
                              <input 
                                  type="checkbox" 
                                  checked={editingUser.isAdmin || false} 
                                  onChange={(e) => handleEditChange('isAdmin', e.target.checked)}
                                  className="w-5 h-5 text-purple-600 rounded border-gray-300 focus:ring-purple-500"
                              />
                              <div>
                                  <span className="text-sm font-bold text-gray-900 block">관리자 권한 부여</span>
                                  <span className="text-xs text-gray-500 block">시스템 설정 및 사용자 관리가 가능합니다.</span>
                              </div>
                          </label>
                      </div>
                  </div>
                  <div className="p-5 border-t border-gray-100 bg-gray-50 flex justify-end gap-2">
                      <button onClick={() => setEditingUser(null)} className="px-4 py-2 text-gray-600 hover:bg-gray-200 rounded-lg text-sm font-medium transition-colors">취소</button>
                      <button onClick={handleSaveUser} className="px-4 py-2 bg-blue-600 text-white hover:bg-blue-700 rounded-lg text-sm font-bold shadow-sm transition-colors flex items-center gap-2">
                          <Save className="w-4 h-4" /> 저장
                      </button>
                  </div>
              </div>
          </div>
      )}
    </div>
  );
};
