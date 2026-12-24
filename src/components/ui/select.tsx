'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
}

const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, label, error, id, children, ...props }, ref) => {
    const selectId = id ?? label?.toLowerCase().replace(/\s+/g, '-');
    return (
      <div className="flex flex-col gap-1.5 w-full">
        {label && (
          <label htmlFor={selectId} className="text-sm font-medium text-[#b6c2d1]">
            {label}
          </label>
        )}
        <select
          id={selectId}
          ref={ref}
          className={cn(
            'flex h-9 w-full rounded-lg border bg-[#0b0f14] px-3 py-1.5 text-sm text-slate-100 transition-colors cursor-pointer',
            'focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500',
            'disabled:cursor-not-allowed disabled:opacity-50',
            error ? 'border-rose-500' : 'border-[#232c38] hover:border-[#323f50]',
            className
          )}
          {...props}
        >
          {children}
        </select>
        {error && <p className="text-xs text-rose-400">{error}</p>}
      </div>
    );
  }
);
Select.displayName = 'Select';

export { Select };
