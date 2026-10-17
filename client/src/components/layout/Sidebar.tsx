import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  BarChart2,
  Mic,
  GraduationCap,
  Crown,
  Settings,
  LogOut,
} from 'lucide-react';
import { Logo } from '@/components/common/Logo';
import { cn } from '@/lib/utils';
import { useAuth } from '@/features/auth/AuthContext';

interface SidebarProps {
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
  className?: string;
}

export const Sidebar: React.FC<SidebarProps> = ({
  className,
}) => {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const navItems = [
    { name: 'Dashboard', to: '/dashboard', icon: BarChart2 },
    { name: 'Take Interview', to: '/interview/new', icon: Mic },
    { name: 'Interview History', to: '/history', icon: GraduationCap },
    { name: 'Performance & Analytics', to: '/analytics', icon: Crown },
  ];

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  return (
    <aside
      className={cn(
        'relative flex flex-col items-center justify-between py-6 px-3 w-20 bg-white border-r border-[#EDF2F9] select-none z-30 shrink-0 h-full shadow-[2px_0_12px_rgba(40,90,200,0.02)]',
        className
      )}
    >
      {/* Top Brand Logo */}
      <div className="flex flex-col items-center">
        <NavLink
          to="/dashboard"
          className="flex items-center justify-center transition-transform hover:scale-105 active:scale-95"
          title="InterviewIQ Dashboard"
        >
          <Logo iconOnly size="md" />
        </NavLink>
      </div>

      {/* Center Nav Items */}
      <nav className="flex flex-col items-center space-y-7 my-auto">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              cn(
                'group relative flex items-center justify-center w-12 h-12 rounded-2xl transition-all duration-200',
                isActive
                  ? 'text-[#2662F0] bg-[#EDF3FF] shadow-xs'
                  : 'text-[#8B98B0] hover:text-[#2662F0] hover:bg-[#F4F7FE]'
              )
            }
            title={item.name}
          >
            {({ isActive }) => (
              <>
                <item.icon
                  className={cn(
                    'h-6 w-6 transition-transform duration-200 group-hover:scale-110',
                    isActive ? 'stroke-[2.5px]' : 'stroke-[1.8px]'
                  )}
                />
                {/* Active Indicator Pip */}
                {isActive && (
                  <span className="absolute -left-3 top-1/2 -translate-y-1/2 w-1.5 h-6 bg-[#2662F0] rounded-r-full" />
                )}
                {/* Modern Hover Tooltip */}
                <span className="pointer-events-none absolute left-16 z-50 whitespace-nowrap rounded-xl bg-[#1B254B] px-3 py-1.5 text-xs font-bold text-white opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100">
                  {item.name}
                </span>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Bottom Actions: Settings & Logout */}
      <div className="flex flex-col items-center space-y-5">
        <NavLink
          to="/profile"
          className={({ isActive }) =>
            cn(
              'group relative flex items-center justify-center w-12 h-12 rounded-2xl transition-all duration-200',
              isActive
                ? 'text-[#2662F0] bg-[#EDF3FF]'
                : 'text-[#8B98B0] hover:text-[#2662F0] hover:bg-[#F4F7FE]'
            )
          }
          title="Settings & Profile"
        >
          <Settings className="h-6 w-6 stroke-[1.8px] transition-transform duration-200 group-hover:rotate-45" />
          <span className="pointer-events-none absolute left-16 z-50 whitespace-nowrap rounded-xl bg-[#1B254B] px-3 py-1.5 text-xs font-bold text-white opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100">
            Settings & Profile
          </span>
        </NavLink>

        <button
          onClick={handleLogout}
          className="group relative flex items-center justify-center w-12 h-12 rounded-2xl text-[#8B98B0] hover:text-[#E04F4F] hover:bg-[#FEECEE] transition-all duration-200 cursor-pointer"
          title="Log out"
        >
          <LogOut className="h-6 w-6 stroke-[1.8px] transition-transform duration-200 group-hover:-translate-x-0.5" />
          <span className="pointer-events-none absolute left-16 z-50 whitespace-nowrap rounded-xl bg-[#E04F4F] px-3 py-1.5 text-xs font-bold text-white opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100">
            Log Out
          </span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
