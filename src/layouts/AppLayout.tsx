import React from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from '@/components/layout/Sidebar';
import { Topbar } from '@/components/layout/Topbar';
import { ToastContainer } from '@/components/ui/Toast';
import { useSidebarStore } from '@/stores';
import { useIsMobile } from '@/hooks/useMediaQuery';
import { useTheme } from '@/hooks/useTheme';

export const AppLayout: React.FC = () => {
  const { collapsed } = useSidebarStore();
  const isMobile = useIsMobile();
  useTheme(); // Apply theme class to <html>

  const sidebarWidth = isMobile ? 0 : collapsed ? 64 : 240;

  return (
    <div className="min-h-screen bg-[var(--bg)]" style={{ display: 'flex' }}>
      {/* Skip-to-main for keyboard / screen-reader users */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[999] focus:px-4 focus:py-2 focus:bg-[var(--accent)] focus:text-white focus:rounded-lg focus:text-sm focus:font-medium focus:outline-2 focus:outline-white"
      >
        Skip to main content
      </a>
      <Sidebar />
      <div
        className="flex flex-col min-h-screen flex-1 min-w-0 transition-all duration-300"
        style={{ marginLeft: isMobile ? 0 : sidebarWidth }}
      >
        <Topbar sidebarWidth={sidebarWidth} />
        <main
          className="flex-1 overflow-y-auto overflow-x-hidden"
          style={{ paddingTop: 60 }}
          id="main-content"
          tabIndex={-1}
          aria-label="Main content"
        >
          <Outlet />
        </main>
      </div>
      <ToastContainer />
    </div>
  );
};
