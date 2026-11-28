import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  FolderKanban,
  CheckSquare,
  Calendar,
  Users,
  BarChart3,
  Settings,
  ChevronLeft,
  ChevronRight,
  Zap,
  X,
  LayoutGrid,
  Bot,
} from 'lucide-react';
import { useSidebarStore } from '@/stores';
import { useIsMobile } from '@/hooks/useMediaQuery';
import { cn } from '@/utils';

interface NavItem {
  id: string;
  label: string;
  icon: React.FC<{ size?: number }>;
  path: string;
  badge?: number;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, path: '/' },
  { id: 'projects', label: 'Projects', icon: FolderKanban, path: '/projects' },
  { id: 'tasks', label: 'My Tasks', icon: CheckSquare, path: '/tasks', badge: 8 },
  { id: 'kanban', label: 'Kanban', icon: LayoutGrid, path: '/kanban' },
  { id: 'calendar', label: 'Calendar', icon: Calendar, path: '/calendar' },
  { id: 'team', label: 'Team', icon: Users, path: '/team' },
  { id: 'analytics', label: 'Analytics', icon: BarChart3, path: '/analytics' },
  { id: 'ai', label: 'AI Assistant', icon: Bot, path: '/ai' },
  { id: 'settings', label: 'Settings', icon: Settings, path: '/settings' },
];

export const Sidebar: React.FC = () => {
  const { collapsed, toggleCollapsed, mobileOpen, setMobileOpen } = useSidebarStore();
  const isMobile = useIsMobile();
  const location = useLocation();

  const handleNavClick = () => {
    if (isMobile) setMobileOpen(false);
  };

  const sidebarContent = (
    <aside
      className={cn(
        'flex flex-col h-full bg-[var(--surface)] border-r border-[var(--border)]',
        'transition-all duration-300 overflow-hidden',
        collapsed && !isMobile ? 'w-16' : 'w-[240px]'
      )}
    >
      {/* Logo */}
      <div className={cn(
        'flex items-center gap-3 border-b border-[var(--border)]',
        collapsed && !isMobile ? 'px-3 py-4 justify-center' : 'px-5 py-4'
      )}>
        <div className="w-8 h-8 rounded-xl bg-[var(--accent)] flex items-center justify-center shrink-0 shadow-md">
          <Zap size={16} className="text-white" />
        </div>
        {(!collapsed || isMobile) && (
          <div className="animate-fade-in">
            <span className="text-sm font-bold text-[var(--txt)] tracking-tight">Nexus</span>
            <span className="block text-[10px] text-[var(--txt-m)] font-medium -mt-0.5">Project Hub</span>
          </div>
        )}
        {isMobile && (
          <button
            className="ml-auto text-[var(--txt-m)] hover:text-[var(--txt)] transition-colors"
            onClick={() => setMobileOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-4 px-2 space-y-0.5 overflow-y-auto" aria-label="Main navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;

          return (
            <NavLink
              key={item.id}
              to={item.path}
              onClick={handleNavClick}
              className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium',
                'transition-all duration-150 group relative',
                collapsed && !isMobile ? 'justify-center px-2' : '',
                isActive
                  ? 'bg-[var(--accent-s)] text-[var(--accent)]'
                  : 'text-[var(--txt-2)] hover:bg-[var(--surface-el)] hover:text-[var(--txt)]'
              )}
              aria-current={isActive ? 'page' : undefined}
            >
              {/* Active indicator */}
              {isActive && (
                <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 bg-[var(--accent)] rounded-r-full" />
              )}
              <Icon size={17} />
              {(!collapsed || isMobile) && (
                <span className="animate-fade-in flex-1">{item.label}</span>
              )}
              {(!collapsed || isMobile) && item.badge !== undefined && (
                <span className="animate-fade-in ml-auto text-[10px] font-semibold bg-[var(--accent)] text-white rounded-full w-4 h-4 flex items-center justify-center">
                  {item.badge}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Collapse toggle (desktop only) */}
      {!isMobile && (
        <div className="p-3 border-t border-[var(--border)]">
          <button
            onClick={toggleCollapsed}
            className={cn(
              'w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium',
              'text-[var(--txt-m)] hover:text-[var(--txt)] hover:bg-[var(--surface-el)]',
              'transition-all duration-150',
              collapsed ? 'justify-center' : ''
            )}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight size={15} /> : (
              <>
                <ChevronLeft size={15} />
                <span>Collapse</span>
              </>
            )}
          </button>
        </div>
      )}
    </aside>
  );

  if (isMobile) {
    return (
      <>
        {/* Backdrop */}
        {mobileOpen && (
          <div
            className="fixed inset-0 z-30 bg-black/50 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
        )}
        {/* Drawer */}
        <div
          className={cn(
            'fixed left-0 top-0 h-full z-40 transition-transform duration-300',
            mobileOpen ? 'translate-x-0' : '-translate-x-full'
          )}
        >
          {sidebarContent}
        </div>
      </>
    );
  }

  return (
    <div className="fixed left-0 top-0 h-screen z-20 flex">
      {sidebarContent}
    </div>
  );
};
