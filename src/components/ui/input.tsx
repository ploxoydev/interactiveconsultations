'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: string;
  label?: string;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, error, label, id, ...props }, ref) => {
    const inputId = id ?? label?.toLowerCase().replace(/\s+/g, '-');
    return (
      <div className="flex flex-col gap-1.5 w-full">
        {label && (
          <label htmlFor={inputId} className="text-sm font-medium text-[#b6c2d1]">
            {label}
          </label>
        )}
        <input
          id={inputId}
          type={type}
          className={cn(
            'flex h-9 w-full rounded-lg border bg-[#0b0f14] px-3 py-1.5 text-sm text-slate-100 placeholder:text-[#8494a7] transition-colors',
            'file:border-0 file:bg-transparent file:text-sm file:font-medium',
            'focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500',
            'disabled:cursor-not-allowed disabled:opacity-50',
            error
              ? 'border-rose-500 focus:ring-rose-500/40 focus:border-rose-500'
              : 'border-[#232c38] hover:border-[#323f50]',
            className
          )}
          ref={ref}
          {...props}
        />
        {error && <p className="text-xs text-rose-400">{error}</p>}
      </div>
    );
  }
);
Input.displayName = 'Input';

export { Input };
