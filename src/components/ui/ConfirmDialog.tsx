import React from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/utils';

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'default';
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
  loading = false,
  onConfirm,
  onCancel,
}) => {
  if (!isOpen) return null;

  return (
    <>
      <div
        className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm animate-fade-in"
        onClick={onCancel}
        aria-hidden="true"
      />
      <div className="fixed inset-0 z-[70] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
        <div className="card w-full max-w-sm animate-scale-in shadow-xl p-6">
          <div className="flex items-start gap-4">
            <div className={cn(
              'w-10 h-10 rounded-xl flex items-center justify-center shrink-0',
              variant === 'danger' ? 'bg-[#1c0505] text-[var(--danger)]' : 'bg-[var(--accent-s)] text-[var(--accent)]'
            )}>
              <AlertTriangle size={18} />
            </div>
            <div className="flex-1">
              <h3 id="confirm-title" className="text-sm font-semibold text-[var(--txt)] mb-1">{title}</h3>
              <p className="text-sm text-[var(--txt-2)] leading-relaxed">{description}</p>
            </div>
            <button onClick={onCancel} className="text-[var(--txt-m)] hover:text-[var(--txt)] transition-colors" aria-label="Close">
              <X size={16} />
            </button>
          </div>
          <div className="flex items-center gap-3 mt-6">
            <Button variant="secondary" size="sm" className="flex-1" onClick={onCancel} disabled={loading}>
              {cancelLabel}
            </Button>
            <Button
              variant={variant === 'danger' ? 'danger' : 'primary'}
              size="sm"
              className="flex-1"
              onClick={onConfirm}
              loading={loading}
            >
              {confirmLabel}
            </Button>
          </div>
        </div>
      </div>
    </>
  );
};
