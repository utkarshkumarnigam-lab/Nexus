import React from 'react';
import { Calendar, Settings } from 'lucide-react';

interface PlaceholderPageProps {
  icon: React.FC<{ size?: number; className?: string }>;
  title: string;
  description: string;
  phase: string;
}

const PlaceholderPage: React.FC<PlaceholderPageProps> = ({
  icon: Icon,
  title,
  description,
  phase,
}) => (
  <div className="flex items-center justify-center min-h-[calc(100vh-60px)] p-6 animate-fade-in">
    <div className="text-center max-w-sm">
      <div className="w-16 h-16 rounded-2xl bg-[var(--surface-el)] border border-[var(--border)] flex items-center justify-center mx-auto mb-5">
        <Icon size={28} className="text-[var(--accent)]" />
      </div>
      <h1 className="text-xl font-bold text-[var(--txt)] mb-2">{title}</h1>
      <p className="text-sm text-[var(--txt-2)] mb-4 leading-relaxed">{description}</p>
      <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[var(--accent-s)] border border-[var(--accent)]/20">
        <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent)] animate-pulse" />
        <span className="text-xs font-semibold text-[var(--accent)]">
          Coming in {phase}
        </span>
      </div>
    </div>
  </div>
);

export const CalendarPage: React.FC = () => (
  <PlaceholderPage
    icon={Calendar}
    title="Calendar"
    description="Interactive calendar with deadline visualization, event scheduling and iCal export."
    phase="Phase 5"
  />
);

export const SettingsPage: React.FC = () => (
  <PlaceholderPage
    icon={Settings}
    title="Settings"
    description="Workspace settings, integrations, billing, notifications, and account preferences."
    phase="Phase 5"
  />
);
