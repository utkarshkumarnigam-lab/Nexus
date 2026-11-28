import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppLayout } from '@/layouts/AppLayout';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';

// Eagerly load the Overview page (critical path)
import { OverviewPage } from '@/pages/OverviewPage';

// Lazy-load all other routes for code splitting
const ProjectsPage = lazy(() => import('@/pages/ProjectsPage').then(m => ({ default: m.ProjectsPage })));
const ProjectDetailPage = lazy(() => import('@/pages/ProjectDetailPage').then(m => ({ default: m.ProjectDetailPage })));
const TasksPage = lazy(() => import('@/pages/TasksPage').then(m => ({ default: m.TasksPage })));
const KanbanPage = lazy(() => import('@/pages/KanbanPage').then(m => ({ default: m.KanbanPage })));
const TeamPage = lazy(() => import('@/pages/TeamPage').then(m => ({ default: m.TeamPage })));
const MemberProfilePage = lazy(() => import('@/pages/MemberProfilePage').then(m => ({ default: m.MemberProfilePage })));
const AnalyticsPage = lazy(() => import('@/pages/AnalyticsPage').then(m => ({ default: m.AnalyticsPage })));
const AIPage = lazy(() => import('@/pages/AIPage').then(m => ({ default: m.AIPage })));
const CalendarPage = lazy(() => import('@/pages/PlaceholderPages').then(m => ({ default: m.CalendarPage })));
const SettingsPage = lazy(() => import('@/pages/PlaceholderPages').then(m => ({ default: m.SettingsPage })));

// Page-level loading fallback
const PageLoader: React.FC = () => (
  <div className="flex items-center justify-center min-h-[400px]" role="status" aria-label="Loading page">
    <div className="flex flex-col items-center gap-3">
      <div
        className="w-8 h-8 rounded-full border-2 border-[var(--border)] border-t-[var(--accent)] animate-spin"
        aria-hidden="true"
      />
      <span className="text-sm text-[var(--txt-m)]">Loading…</span>
    </div>
  </div>
);

const App: React.FC = () => {
  return (
    <BrowserRouter>
      <ErrorBoundary>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/" element={<OverviewPage />} />
            <Route path="/projects" element={
              <ErrorBoundary>
                <Suspense fallback={<PageLoader />}>
                  <ProjectsPage />
                </Suspense>
              </ErrorBoundary>
            } />
            <Route path="/projects/:id" element={
              <ErrorBoundary>
                <Suspense fallback={<PageLoader />}>
                  <ProjectDetailPage />
                </Suspense>
              </ErrorBoundary>
            } />
            <Route path="/tasks" element={
              <ErrorBoundary>
                <Suspense fallback={<PageLoader />}>
                  <TasksPage />
                </Suspense>
              </ErrorBoundary>
            } />
            <Route path="/kanban" element={
              <ErrorBoundary>
                <Suspense fallback={<PageLoader />}>
                  <KanbanPage />
                </Suspense>
              </ErrorBoundary>
            } />
            <Route path="/team" element={
              <ErrorBoundary>
                <Suspense fallback={<PageLoader />}>
                  <TeamPage />
                </Suspense>
              </ErrorBoundary>
            } />
            <Route path="/team/:id" element={
              <ErrorBoundary>
                <Suspense fallback={<PageLoader />}>
                  <MemberProfilePage />
                </Suspense>
              </ErrorBoundary>
            } />
            <Route path="/analytics" element={
              <ErrorBoundary>
                <Suspense fallback={<PageLoader />}>
                  <AnalyticsPage />
                </Suspense>
              </ErrorBoundary>
            } />
            <Route path="/calendar" element={
              <ErrorBoundary>
                <Suspense fallback={<PageLoader />}>
                  <CalendarPage />
                </Suspense>
              </ErrorBoundary>
            } />
            <Route path="/settings" element={
              <ErrorBoundary>
                <Suspense fallback={<PageLoader />}>
                  <SettingsPage />
                </Suspense>
              </ErrorBoundary>
            } />
            <Route path="/ai" element={
              <ErrorBoundary>
                <Suspense fallback={<PageLoader />}>
                  <AIPage />
                </Suspense>
              </ErrorBoundary>
            } />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </ErrorBoundary>
    </BrowserRouter>
  );
};

export default App;
