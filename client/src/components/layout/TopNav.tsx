import React from 'react';
import { useLocation, Link, useNavigate } from 'react-router-dom';
import { Menu, Bell, ChevronRight, PlusCircle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/features/auth/AuthContext';

interface TopNavProps {
  onOpenMobileMenu: () => void;
}

export const TopNav: React.FC<TopNavProps> = ({ onOpenMobileMenu }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();

  // Generate breadcrumb title
  const getPageTitle = (pathname: string) => {
    if (pathname.startsWith('/dashboard')) return { title: 'Dashboard', parent: null };
    if (pathname.startsWith('/interview/new')) return { title: 'Setup Interview', parent: 'Interviews' };
    if (pathname.includes('/session')) return { title: 'Live Interview Workspace', parent: 'Interviews' };
    if (pathname.includes('/results')) return { title: 'Interview Evaluation', parent: 'Interviews' };
    if (pathname.startsWith('/history')) return { title: 'Interview History', parent: null };
    if (pathname.startsWith('/analytics')) return { title: 'Performance Analytics', parent: null };
    if (pathname.startsWith('/profile')) return { title: 'Profile & Settings', parent: null };
    return { title: 'Overview', parent: null };
  };

  const { title, parent } = getPageTitle(location.pathname);

  return (
    <header className="sticky top-0 z-20 flex h-16 w-full items-center justify-between border-b border-[#EDF2F9] bg-[#F4F7FE]/80 px-6 backdrop-blur-md">
      {/* Left: Mobile Toggle & Breadcrumbs */}
      <div className="flex items-center gap-4">
        <button
          onClick={onOpenMobileMenu}
          className="md:hidden p-2 text-[#8B98B0] hover:bg-white rounded-xl"
          title="Open Menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2 text-sm">
          {parent && (
            <>
              <span className="font-semibold text-[#8B98B0]">{parent}</span>
              <ChevronRight className="h-4 w-4 text-[#CBD5E1]" />
            </>
          )}
          <span className="font-display font-bold text-[#1B254B] tracking-tight text-base sm:text-lg">
            {title}
          </span>
        </div>
      </div>

      {/* Right: Quick Actions & Profile */}
      <div className="flex items-center gap-3">
        <Button
          size="sm"
          onClick={() => navigate('/interview/new')}
          className="hidden sm:inline-flex gap-1.5 shadow-sm text-xs font-bold rounded-xl"
        >
          <PlusCircle className="h-4 w-4" />
          <span>New Mock</span>
        </Button>

        {/* Notifications badge */}
        <div className="relative">
          <button
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-white border border-[#EDF2F9] text-[#8B98B0] hover:text-[#2662F0] hover:border-[#2662F0]/30 transition-colors shadow-xs"
            title="Notifications"
          >
            <Bell className="h-4 w-4" />
            <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#2662F0] ring-2 ring-white" />
          </button>
        </div>

        {/* User Mini Avatar */}
        <Link
          to="/profile"
          className="flex items-center gap-2 rounded-2xl bg-white border border-[#EDF2F9] py-1.5 px-3 hover:border-[#2662F0]/30 transition-colors shadow-xs"
          title="Go to profile"
        >
          <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-[#2662F0] text-white font-display text-xs font-bold shadow-xs">
            {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
          </div>
          <span className="hidden md:inline-block text-xs font-bold text-[#1B254B]">
            {user?.name?.split(' ')[0] || 'User'}
          </span>
        </Link>
      </div>
    </header>
  );
};

export default TopNav;
