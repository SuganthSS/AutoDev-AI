import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { X, CheckCircle2, AlertCircle, Info, AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';

// ── Types ─────────────────────────────────────────────────────────────────────

type ToastVariant = 'success' | 'error' | 'info' | 'warning';

interface ToastItem {
  id: string;
  message: string;
  title?: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  success: (message: string, title?: string) => void;
  error: (message: string, title?: string) => void;
  info: (message: string, title?: string) => void;
  warning: (message: string, title?: string) => void;
}

// ── Context ───────────────────────────────────────────────────────────────────

const ToastContext = createContext<ToastContextValue | null>(null);

// ── Hook ──────────────────────────────────────────────────────────────────────

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used inside <ToastProvider>');
  }
  return ctx;
}

// ── Individual Toast ──────────────────────────────────────────────────────────

const VARIANT_STYLES: Record<ToastVariant, { border: string; icon: React.ReactNode }> = {
  success: {
    border: 'border-[#00FF9C]/30',
    icon: <CheckCircle2 className="w-4 h-4 text-[#00FF9C] shrink-0" />,
  },
  error: {
    border: 'border-[#FF4560]/30',
    icon: <AlertCircle className="w-4 h-4 text-[#FF4560] shrink-0" />,
  },
  info: {
    border: 'border-[#00D9FF]/30',
    icon: <Info className="w-4 h-4 text-[#00D9FF] shrink-0" />,
  },
  warning: {
    border: 'border-[#FFB800]/30',
    icon: <AlertTriangle className="w-4 h-4 text-[#FFB800] shrink-0" />,
  },
};

interface ToastItemProps {
  toast: ToastItem;
  onClose: (id: string) => void;
}

function ToastEntry({ toast, onClose }: ToastItemProps) {
  const [visible, setVisible] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    // Trigger slide-in
    requestAnimationFrame(() => setVisible(true));

    timerRef.current = setTimeout(() => {
      setVisible(false);
      setTimeout(() => onClose(toast.id), 300);
    }, 4000);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [toast.id, onClose]);

  const styles = VARIANT_STYLES[toast.variant];

  return (
    <div
      className={cn(
        'flex items-start gap-3 w-80 bg-[#0F0F1A] border rounded-xl px-4 py-3 shadow-2xl',
        'transition-all duration-300 ease-out',
        styles.border,
        visible
          ? 'translate-x-0 opacity-100'
          : 'translate-x-full opacity-0'
      )}
    >
      {styles.icon}
      <div className="flex-1 min-w-0">
        {toast.title && (
          <p className="text-sm font-semibold text-[#E8E8F0] truncate">{toast.title}</p>
        )}
        <p className="text-sm text-[#6E6E8A] leading-relaxed break-words">{toast.message}</p>
      </div>
      <button
        onClick={() => {
          setVisible(false);
          setTimeout(() => onClose(toast.id), 300);
        }}
        className="text-[#6E6E8A] hover:text-[#E8E8F0] transition-colors shrink-0 mt-0.5"
        aria-label="Close notification"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

// ── Provider ──────────────────────────────────────────────────────────────────

const MAX_TOASTS = 3;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const remove = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const push = useCallback(
    (variant: ToastVariant, message: string, title?: string) => {
      const id = crypto.randomUUID();
      setToasts((prev) => {
        const next = [...prev, { id, message, title, variant }];
        // Cap at MAX_TOASTS by dropping oldest
        return next.slice(-MAX_TOASTS);
      });
    },
    []
  );

  const ctx: ToastContextValue = {
    success: (msg, title) => push('success', msg, title),
    error: (msg, title) => push('error', msg, title),
    info: (msg, title) => push('info', msg, title),
    warning: (msg, title) => push('warning', msg, title),
  };

  return (
    <ToastContext.Provider value={ctx}>
      {children}

      {/* Toast stack — bottom-right */}
      <div
        className="fixed bottom-6 right-6 z-[200] flex flex-col gap-3 items-end pointer-events-none"
        aria-live="polite"
        aria-label="Notifications"
      >
        {toasts.map((t) => (
          <div key={t.id} className="pointer-events-auto">
            <ToastEntry toast={t} onClose={remove} />
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
