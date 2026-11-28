import React, { useRef, useEffect } from 'react';
import { Search, Bell, Menu, X } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { Dropdown } from '@/components/ui/Dropdown';
import { useSidebarStore, useNotificationStore, useUserStore } from '@/stores';
import { useDashboardStore } from '@/stores';
import { useIsMobile } from '@/hooks/useMediaQuery';
import { formatRelativeTime, cn } from '@/utils';
import { LogOut, User, HelpCircle, Keyboard } from 'lucide-react';

interface TopbarProps {
  sidebarWidth: number;
}

export const Topbar: React.FC<TopbarProps> = ({ sidebarWidth }) => {
  const { toggleMobile, mobileOpen } = useSidebarStore();
  const { notifications, unreadCount, markAllRead, markRead } = useNotificationStore();
  const { currentUser } = useUserStore();
  const { searchQuery, setSearchQuery } = useDashboardStore();
  const isMobile = useIsMobile();
  const searchRef = useRef<HTMLInputElement>(null);

  // Keyboard shortcut: Ctrl+K / Cmd+K to focus search
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, []);

  const userMenuItems = [
    {
      id: 'profile',
      label: 'My Profile',
      icon: <User size={14} />,
      onClick: () => {},
    },
    {
      id: 'shortcuts',
      label: 'Keyboard Shortcuts',
      icon: <Keyboard size={14} />,
      onClick: () => {},
    },
    {
      id: 'help',
      label: 'Help & Support',
      icon: <HelpCircle size={14} />,
      onClick: () => {},
    },
    {
      id: 'div',
      label: '',
      divider: true,
      onClick: () => {},
    },
    {
      id: 'logout',
      label: 'Sign Out',
      icon: <LogOut size={14} />,
      danger: true,
      onClick: () => {},
    },
  ];

  return (
    <header
      className="fixed top-0 right-0 z-10 h-[60px] bg-[var(--surface)] border-b border-[var(--border)] flex items-center px-4 gap-3"
      style={{ left: isMobile ? 0 : sidebarWidth }}
    >
      {/* Mobile hamburger */}
      {isMobile && (
        <button
          onClick={toggleMobile}
          className="w-9 h-9 rounded-lg flex items-center justify-center text-[var(--txt-2)] hover:text-[var(--txt)] hover:bg-[var(--surface-el)] transition-colors"
          aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
        >
          {mobileOpen ? <X size={18} /> : <Menu size={18} />}
        </button>
      )}

      {/* Search */}
      <div className="flex-1 max-w-md">
        <div className="relative">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--txt-m)] pointer-events-none"
          />
          <input
            ref={searchRef}
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search tasks, projects, people…"
            aria-label="Search dashboard"
            className={cn(
              'w-full pl-9 pr-14 py-2 rounded-lg text-sm bg-[var(--surface-el)]',
              'border border-[var(--border)] text-[var(--txt)]',
              'placeholder:text-[var(--txt-m)] outline-none',
              'focus:border-[var(--accent)] focus:bg-[var(--bg)] transition-all duration-150'
            )}
          />
          <kbd className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-[var(--txt-m)] bg-[var(--surface)] border border-[var(--border)] rounded px-1.5 py-0.5 font-mono hidden sm:block">
            ⌘K
          </kbd>
        </div>
      </div>

      <div className="flex items-center gap-1 ml-auto">
        {/* Theme Toggle */}
        <ThemeToggle />

        {/* Notifications */}
        <Dropdown
          trigger={
            <div className="relative w-9 h-9 rounded-lg flex items-center justify-center text-[var(--txt-2)] hover:text-[var(--txt)] hover:bg-[var(--surface-el)] transition-colors cursor-pointer">
              <Bell size={16} />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[var(--danger)] rounded-full border border-[var(--surface)]" />
              )}
            </div>
          }
          items={[]}
          contentClassName="w-80 !p-0"
        >
          {/* Custom notification panel rendered via trigger—using raw dropdown instead */}
        </Dropdown>

        {/* Notification Bell (custom panel) */}
        <NotificationBell
          unreadCount={unreadCount}
          notifications={notifications}
          markAllRead={markAllRead}
          markRead={markRead}
        />

        {/* User Menu */}
        <Dropdown
          trigger={
            <div className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-[var(--surface-el)] transition-colors cursor-pointer ml-1">
              <Avatar name={currentUser.name} size="sm" />
              {!isMobile && (
                <div className="text-left hidden lg:block">
                  <p className="text-xs font-medium text-[var(--txt)] leading-none">{currentUser.name}</p>
                  <p className="text-[10px] text-[var(--txt-m)] mt-0.5">{currentUser.role}</p>
                </div>
              )}
            </div>
          }
          items={userMenuItems}
          align="right"
        />
      </div>
    </header>
  );
};

// ─── Notification Bell (self-contained) ──────────────────────────────────────

interface NotifItem {
  id: string;
  title: string;
  description: string;
  timestamp: string;
  read: boolean;
  type: 'info' | 'warning' | 'success' | 'error';
}

interface NotificationBellProps {
  unreadCount: number;
  notifications: NotifItem[];
  markAllRead: () => void;
  markRead: (id: string) => void;
}

const NOTIF_TYPE_COLORS = {
  info: 'bg-[var(--accent)]',
  warning: 'bg-[var(--warning)]',
  success: 'bg-[var(--success)]',
  error: 'bg-[var(--danger)]',
};

function NotificationBell({
  unreadCount,
  notifications,
  markAllRead,
  markRead,
}: NotificationBellProps) {
  const [open, setOpen] = React.useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="relative w-9 h-9 rounded-lg flex items-center justify-center text-[var(--txt-2)] hover:text-[var(--txt)] hover:bg-[var(--surface-el)] transition-colors"
        aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
      >
        <Bell size={16} />
        {unreadCount > 0 && (
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[var(--danger)] rounded-full border-2 border-[var(--surface)]" />
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-80 z-50 bg-[var(--surface-el)] border border-[var(--border)] rounded-xl shadow-xl animate-scale-in overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border)]">
            <span className="text-sm font-semibold text-[var(--txt)]">Notifications</span>
            {unreadCount > 0 && (
              <button
                onClick={markAllRead}
                className="text-xs text-[var(--accent)] hover:text-[var(--accent-h)] transition-colors font-medium"
              >
                Mark all read
              </button>
            )}
          </div>
          <div className="max-h-72 overflow-y-auto">
            {notifications.length === 0 ? (
              <p className="text-sm text-[var(--txt-m)] text-center py-8">No notifications</p>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  onClick={() => markRead(n.id)}
                  className={cn(
                    'flex gap-3 px-4 py-3 cursor-pointer hover:bg-[var(--border)] transition-colors',
                    !n.read && 'bg-[var(--accent-s)]'
                  )}
                >
                  <div className={cn('w-2 h-2 rounded-full mt-1.5 shrink-0', NOTIF_TYPE_COLORS[n.type])} />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-[var(--txt)]">{n.title}</p>
                    <p className="text-xs text-[var(--txt-2)] mt-0.5">{n.description}</p>
                    <p className="text-[10px] text-[var(--txt-m)] mt-1">{formatRelativeTime(n.timestamp)}</p>
                  </div>
                  {!n.read && (
                    <div className="w-1.5 h-1.5 rounded-full bg-[var(--accent)] mt-2 shrink-0" />
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
