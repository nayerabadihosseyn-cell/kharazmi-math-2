import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { IconAlertTriangle, IconCheckCircle, IconClose, IconInfoCircle, IconXCircle } from './icons';
import styles from './Toast.module.css';

export type ToastTone = 'ok' | 'warn' | 'danger' | 'info';

export interface ToastInput {
  tone: ToastTone;
  title: string;
  message?: string;
}

interface ToastItem extends ToastInput {
  id: number;
}

interface ToastContextValue {
  push: (toast: ToastInput) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const AUTO_DISMISS_MS = 5000;

const TONE_ICONS: Record<ToastTone, typeof IconCheckCircle> = {
  ok: IconCheckCircle,
  warn: IconAlertTriangle,
  danger: IconXCircle,
  info: IconInfoCircle,
};

const TONE_LABELS: Record<ToastTone, string> = {
  ok: 'موفقیت',
  warn: 'هشدار',
  danger: 'خطا',
  info: 'اطلاع',
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(1);
  const timers = useRef(new Map<number, number>());

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
    const timer = timers.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      timers.current.delete(id);
    }
  }, []);

  const push = useCallback(
    (input: ToastInput) => {
      const id = nextId.current;
      nextId.current += 1;
      setToasts((current) => [...current, { ...input, id }]);
      const timer = window.setTimeout(() => dismiss(id), AUTO_DISMISS_MS);
      timers.current.set(id, timer);
    },
    [dismiss],
  );

  useEffect(() => {
    const pending = timers.current;
    return () => {
      pending.forEach((timer) => window.clearTimeout(timer));
      pending.clear();
    };
  }, []);

  const value = useMemo(() => ({ push }), [push]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      {createPortal(
        <div className={styles.stack} role="status" aria-live="polite" aria-label="اعلان‌ها">
          {toasts.map((toast) => {
            const ToneIcon = TONE_ICONS[toast.tone];
            return (
              <div key={toast.id} className={`${styles.toast} ${styles[toast.tone]}`}>
                <span className={styles.icon} aria-hidden="true">
                  <ToneIcon />
                </span>
                <div className={styles.content}>
                  <p className={styles.title}>
                    <span className="sr-only">{TONE_LABELS[toast.tone]}: </span>
                    {toast.title}
                  </p>
                  {toast.message && <p className={styles.message}>{toast.message}</p>}
                </div>
                <button
                  type="button"
                  className={styles.close}
                  aria-label="بستن اعلان"
                  onClick={() => dismiss(toast.id)}
                >
                  <IconClose size="sm" />
                </button>
              </div>
            );
          })}
        </div>,
        document.body,
      )}
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (context === null) {
    throw new Error('useToast باید داخل ToastProvider استفاده شود');
  }
  return context;
}
