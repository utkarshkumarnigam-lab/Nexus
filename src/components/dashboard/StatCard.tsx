import React from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { cn } from '@/utils';
import type { StatCard as StatCardType } from '@/types';

interface StatCardProps {
  card: StatCardType;
  className?: string;
}

const COLOR_CONFIG = {
  accent: {
    icon: 'bg-[var(--accent-s)] text-[var(--accent)]',
    value: 'text-[var(--txt)]',
  },
  success: {
    icon: 'bg-[#052e16] text-[var(--success)]',
    value: 'text-[var(--txt)]',
  },
  warning: {
    icon: 'bg-[#1c1407] text-[var(--warning)]',
    value: 'text-[var(--txt)]',
  },
  danger: {
    icon: 'bg-[#1c0505] text-[var(--danger)]',
    value: 'text-[var(--txt)]',
  },
};

function TrendIcon({ trend }: { trend: StatCardType['trend'] }) {
  if (trend === 'up')
    return <TrendingUp size={12} className="text-[var(--success)]" />;
  if (trend === 'down')
    return <TrendingDown size={12} className="text-[var(--danger)]" />;
  return <Minus size={12} className="text-[var(--txt-m)]" />;
}

export const StatCard: React.FC<StatCardProps> = ({ card, className }) => {
  const colors = COLOR_CONFIG[card.color];
  const isPositive = card.trend === 'up';
  const isNegative = card.trend === 'down';

  return (
    <div
      className={cn(
        'card p-5 hover:border-[var(--accent)]/30 transition-all duration-200 group',
        className
      )}
    >
      <div className="flex items-start justify-between mb-4">
        <div>
          <p className="text-xs font-medium text-[var(--txt-m)] uppercase tracking-wider mb-1">
            {card.label}
          </p>
          <p
            className={cn('text-3xl font-bold tracking-tight', colors.value)}
          >
            {card.value.toLocaleString()}
          </p>
        </div>
        <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center shrink-0', colors.icon)}>
          <CardIcon iconName={card.icon} />
        </div>
      </div>
      <div className="flex items-center gap-1.5">
        <TrendIcon trend={card.trend} />
        <span
          className={cn(
            'text-xs font-semibold',
            isPositive && 'text-[var(--success)]',
            isNegative && 'text-[var(--danger)]',
            !isPositive && !isNegative && 'text-[var(--txt-m)]'
          )}
        >
          {card.change > 0 ? '+' : ''}
          {card.change}%
        </span>
        <span className="text-xs text-[var(--txt-m)]">{card.changeLabel}</span>
      </div>
    </div>
  );
};

function CardIcon({ iconName }: { iconName: string }) {
  // Dynamic icon rendering using Lucide
  const icons: Record<string, React.FC<{ size?: number; strokeWidth?: number }>> = {
    FolderKanban: (p) => (
      <svg {...p} width={p.size ?? 18} height={p.size ?? 18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={p.strokeWidth ?? 2} strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z"/>
        <path d="M8 10v4"/><path d="M12 10v2"/><path d="M16 10v6"/>
      </svg>
    ),
    CheckSquare: (p) => (
      <svg {...p} width={p.size ?? 18} height={p.size ?? 18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={p.strokeWidth ?? 2} strokeLinecap="round" strokeLinejoin="round">
        <polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>
      </svg>
    ),
    Trophy: (p) => (
      <svg {...p} width={p.size ?? 18} height={p.size ?? 18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={p.strokeWidth ?? 2} strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>
      </svg>
    ),
    AlertTriangle: (p) => (
      <svg {...p} width={p.size ?? 18} height={p.size ?? 18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={p.strokeWidth ?? 2} strokeLinecap="round" strokeLinejoin="round">
        <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>
      </svg>
    ),
  };

  const Icon = icons[iconName];
  if (!Icon) return null;
  return <Icon size={18} />;
}
