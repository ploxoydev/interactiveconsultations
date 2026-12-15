'use client';

import * as React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X, CheckCircle2, AlertCircle, Info } from 'lucide-react';
import { cn } from '@/lib/utils';

type ToastVariant = 'success' | 'error' | 'info';

interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  toasts: ToastItem[];
  addToast: (toast: Omit<ToastItem, 'id'>) => void;
  removeToast: (id: string) => void;
}

const ToastContext = React.createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<ToastItem[]>([]);

  const addToast = React.useCallback((toast: Omit<ToastItem, 'id'>) => {
    const id = Math.random().toString(36).slice(2);
    setToasts((prev) => [...prev, { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5000);
  }, []);

  const removeToast = React.useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ toasts, addToast, removeToast }}>
      {children}
      <ToastContainer />
    </ToastContext.Provider>
  );
}

function ToastContainer() {
  const ctx = React.useContext(ToastContext);
  if (!ctx) return null;
  const { toasts, removeToast } = ctx;

  return (
    <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 w-full max-w-sm">
      <AnimatePresence mode="popLayout">
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onDismiss={() => removeToast(toast.id)} />
        ))}
      </AnimatePresence>
    </div>
  );
}

const variantConfig: Record<ToastVariant, { icon: React.ReactNode; border: string }> = {
  success: {
    icon: <CheckCircle2 className="h-4 w-4 text-emerald-400 flex-shrink-0" />,
    border: 'border-emerald-500/30',
  },
  error: {
    icon: <AlertCircle className="h-4 w-4 text-rose-400 flex-shrink-0" />,
    border: 'border-rose-500/30',
  },
  info: {
    icon: <Info className="h-4 w-4 text-blue-400 flex-shrink-0" />,
    border: 'border-blue-500/30',
  },
};

function ToastItem({ toast, onDismiss }: { toast: ToastItem; onDismiss: () => void }) {
  const { icon, border } = variantConfig[toast.variant];
  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -10, scale: 0.95 }}
      transition={{ duration: 0.2 }}
      className={cn(
        'relative flex items-start gap-3 rounded-lg border bg-slate-900 p-4 shadow-xl',
        border
      )}
    >
      {icon}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-slate-100">{toast.title}</p>
        {toast.description && (
          <p className="mt-0.5 text-xs text-slate-400">{toast.description}</p>
        )}
      </div>
      <button onClick={onDismiss} className="text-slate-500 hover:text-slate-300 transition-colors">
        <X className="h-4 w-4" />
      </button>
    </motion.div>
  );
}

export function useToast() {
  const ctx = React.useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');

  return {
    toast: (opts: Omit<ToastItem, 'id'>) => ctx.addToast(opts),
    success: (title: string, description?: string) =>
      ctx.addToast({ variant: 'success', title, description }),
    error: (title: string, description?: string) =>
      ctx.addToast({ variant: 'error', title, description }),
    info: (title: string, description?: string) =>
      ctx.addToast({ variant: 'info', title, description }),
  };
}
