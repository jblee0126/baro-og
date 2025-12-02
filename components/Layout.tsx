import React from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { LayoutDashboard, Sparkles, Bot, BarChart3, Settings, Archive, ShieldCheck } from './Icons';
import { UserMenu } from './auth/UserMenu';
import { useAuth } from '../contexts/AuthContext';

interface NavButtonProps {
    icon: React.ReactNode;
    label: string;
    to?: string;
    onClick?: () => void;
}

const NavButton: React.FC<NavButtonProps> = ({ icon, label, to, onClick }) => {
    const baseClass = "w-full flex items-center justify-center lg:justify-start px-4 py-3 rounded-full transition-all duration-200 group relative";
    const activeClass = "bg-blue-100/50 text-blue-700 font-medium";
    const inactiveClass = "text-gray-500 hover:bg-gray-100 hover:text-gray-900";

    if (to) {
        return (
            <NavLink
                to={to}
                className={({ isActive }) => `${baseClass} ${isActive ? activeClass : inactiveClass}`}
            >
                {({ isActive }) => (
                    <>
                         {React.cloneElement(icon as React.ReactElement<any>, { className: `w-5 h-5 ${isActive ? 'text-blue-600' : 'text-gray-400 group-hover:text-gray-600'}` })}
                         <span className="ml-3 text-sm">{label}</span>
                    </>
                )}
            </NavLink>
        );
    }
    
    return (
      <button 
        onClick={onClick}
        className={`${baseClass} ${inactiveClass}`}
      >
         {React.cloneElement(icon as React.ReactElement<any>, { className: "w-5 h-5 text-gray-400 group-hover:text-gray-600" })}
         <span className="ml-3 text-sm">{label}</span>
      </button>
    );
};


export const Layout: React.FC = () => {
  const { userProfile } = useAuth(); // Get userProfile

  return (
    <div className="min-h-screen flex font-sans bg-white text-gray-900">
      {/* Sidebar */}
      <aside className="w-20 lg:w-64 border-r border-gray-200 flex flex-col bg-gray-50/80 backdrop-blur-md fixed h-full z-20">
        <div className="h-20 flex items-center justify-center lg:justify-start lg:px-8">
          <div className="flex items-center gap-2.5">
              <img src="/logo.png" alt="Baro.ai Logo" className="w-auto h-8 object-contain" />
          </div>
        </div>

        <nav className="flex-1 py-6 px-3 space-y-1">
          <NavButton 
              icon={<BarChart3 />} 
              label="인사이트" 
              to="/insights"
          />
          <NavButton 
              icon={<LayoutDashboard />} 
              label="보드" 
              to="/"
          />
          <NavButton 
              icon={<Bot />} 
              label="Gemini Pro" 
              to="/gemini"
          />
          <NavButton 
              icon={<Archive />} 
              label="보관함" 
              to="/trash"
          />
          
          <div className="pt-4 pb-2">
               <div className="h-px bg-gray-200 mx-2"></div>
          </div>
          
          <div className="pt-2"></div>
          
          {/* Admin Menu - Only visible to admins */}
          {userProfile?.isAdmin && (
              <NavButton 
                  icon={<ShieldCheck />} 
                  label="관리자" 
                  to="/admin"
              />
          )}
          
          <NavButton 
              icon={<Settings />} 
              label="설정" 
              to="/settings"
          />
        </nav>

        <div className="p-6 border-t border-gray-100">
           <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm">
              <div className="flex items-center gap-2 mb-3">
                  <Sparkles className="w-4 h-4 text-blue-600" />
                  <p className="text-xs font-semibold text-gray-600">AI 크레딧</p>
              </div>
              <div className="w-full bg-gray-100 rounded-full h-1.5 mb-2">
                 <div className="bg-blue-600 h-1.5 rounded-full w-[45%]"></div>
              </div>
              <div className="flex justify-between text-[10px] text-gray-500 font-medium">
                 <span>450 사용</span>
                 <span>1000 한도</span>
              </div>
           </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 ml-20 lg:ml-64 flex flex-col h-screen overflow-hidden relative">
          {/* Top Bar for User Menu - z-index increased */}
          <div className="absolute top-4 right-8 z-[30]">
            <UserMenu />
          </div>

          <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-blue-50 rounded-full blur-3xl opacity-60 -translate-y-1/2 translate-x-1/3 pointer-events-none"></div>
          <Outlet />
      </main>
    </div>
  );
};

export default Layout;
