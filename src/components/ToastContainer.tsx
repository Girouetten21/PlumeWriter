import React from 'react';
import { useToastStore, ToastItem } from '../stores/useToast';
import { CheckCircle2, Info, AlertTriangle, AlertCircle, X } from 'lucide-react';
import { useTranslation } from '../i18n/translations';

export const ToastContainer: React.FC = () => {
  const toasts = useToastStore((s) => s.toasts);
  const removeToast = useToastStore((s) => s.removeToast);

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2 max-w-sm w-full pointer-events-none"
    >
      {toasts.map((t) => (
        <ToastCard key={t.id} toast={t} onClose={() => removeToast(t.id)} />
      ))}
    </div>
  );
};

const ToastCard: React.FC<{ toast: ToastItem; onClose: () => void }> = ({ toast, onClose }) => {
  const { t } = useTranslation();
  const { type, title, message } = toast;

  const config = {
    success: {
      icon: <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />,
      border: 'border-emerald-500/30',
      badge: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
    },
    info: {
      icon: <Info className="w-4 h-4 text-[#C86D51] shrink-0" />,
      border: 'border-[#C86D51]/30',
      badge: 'bg-[#C86D51]/10 text-[#C86D51]',
    },
    warning: {
      icon: <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />,
      border: 'border-amber-500/30',
      badge: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
    },
    error: {
      icon: <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />,
      border: 'border-rose-500/30',
      badge: 'bg-rose-500/10 text-rose-600 dark:text-rose-400',
    },
  }[type];

  return (
    <div
      className={`pointer-events-auto bg-[var(--bg-surface-elevated)] border ${config.border} rounded-2xl p-3 shadow-2xl backdrop-blur-md flex items-start gap-3 text-xs text-[var(--text-primary)] transition-all duration-200 animate-in slide-in-from-bottom-2 fade-in font-sans`}
      style={{
        boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.3), 0 8px 10px -6px rgba(0, 0, 0, 0.2)',
      }}
    >
      <div className="mt-0.5">{config.icon}</div>

      <div className="flex-1 min-w-0 pr-1">
        {title && (
          <div className="font-serif font-bold text-xs text-[var(--text-primary)] mb-0.5">
            {title}
          </div>
        )}
        <div className="text-[11px] text-[var(--text-secondary)] leading-snug break-words">
          {message}
        </div>
      </div>

      <button
        onClick={onClose}
        className="p-1 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-colors cursor-pointer shrink-0 -mt-0.5 -mr-0.5"
        title={t.close}
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};

