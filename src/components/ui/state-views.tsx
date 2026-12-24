import * as React from 'react';
import { AlertCircle, Inbox, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface EmptyStateProps {
  icon?: React.ComponentType<{ className?: string }>;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center text-center rounded-xl border border-[#232c38] bg-[#11161d] px-6 py-10 gap-3',
        className
      )}
    >
      <div className="h-10 w-10 rounded-lg bg-[#171e27] border border-[#232c38] flex items-center justify-center">
        <Icon className="h-5 w-5 text-[#8494a7]" />
      </div>
      <div className="space-y-1 max-w-md">
        <h3 className="text-sm font-semibold text-slate-100">{title}</h3>
        {description && <p className="text-sm text-[#b6c2d1]">{description}</p>}
      </div>
      {action && <div className="pt-1">{action}</div>}
    </div>
  );
}

interface ErrorStateProps {
  title?: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}

export function ErrorState({
  title = 'Не удалось загрузить данные',
  description,
  action,
  className,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3',
        className
      )}
    >
      <div className="flex items-start gap-2.5">
        <AlertCircle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <p className="text-sm font-medium text-rose-200">{title}</p>
          <p className="text-xs text-rose-200/80">{description}</p>
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

interface LoadingStateProps {
  label?: string;
  className?: string;
}

export function LoadingState({
  label = 'Загрузка данных...',
  className,
}: LoadingStateProps) {
  return (
    <div
      className={cn(
        'flex items-center justify-center gap-2.5 rounded-xl border border-[#232c38] bg-[#11161d] px-4 py-8 text-sm text-[#b6c2d1]',
        className
      )}
    >
      <Loader2 className="h-4 w-4 animate-spin text-[#8494a7]" />
      <span>{label}</span>
    </div>
  );
}
