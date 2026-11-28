import React from 'react';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';
import { useToastStore, type ToastVariant } from '@/stores';
import { cn } from '@/utils';

const VARIANT_CONFIG: Record<ToastVariant, {
  icon: React.FC<{ size?: number; className?: string }>;
  bg: string;
  border: string;
  iconClass: string;
}> = {
  success: { icon: CheckCircle2, bg: 'bg-[var(--surface-el)]', border: 'border-l-4 border-l-[var(--success)]', iconClass: 'text-[var(--success)]' },
  error:   { icon: AlertCircle,  bg: 'bg-[var(--surface-el)]', border: 'border-l-4 border-l-[var(--danger)]',  iconClass: 'text-[var(--danger)]' },
  warning: { icon: AlertTriangle,bg: 'bg-[var(--surface-el)]', border: 'border-l-4 border-l-[var(--warning)]', iconClass: 'text-[var(--warning)]' },
  info:    { icon: Info,         bg: 'bg-[var(--surface-el)]', border: 'border-l-4 border-l-[var(--accent)]',  iconClass: 'text-[var(--accent)]' },
};

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useToastStore();

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-6 right-6 z-[200] flex flex-col gap-2"
      aria-live="polite"
      aria-atomic="false"
    >
      {toasts.map((toast) => {
        const cfg = VARIANT_CONFIG[toast.variant];
        const Icon = cfg.icon;
        return (
          <div
            key={toast.id}
            className={cn(
              'flex items-start gap-3 px-4 py-3 rounded-xl shadow-lg min-w-[280px] max-w-sm',
              'border border-[var(--border)] animate-slide-in',
              cfg.bg,
              cfg.border
            )}
            role="alert"
          >
            <span className={cn('mt-0.5 shrink-0', cfg.iconClass)}>
              <Icon size={16} />
            </span>
            <p className="text-sm text-[var(--txt)] flex-1 leading-snug">{toast.message}</p>
            <button
              onClick={() => dismissToast(toast.id)}
              className="text-[var(--txt-m)] hover:text-[var(--txt)] transition-colors shrink-0"
              aria-label="Dismiss"
            >
              <X size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
};
