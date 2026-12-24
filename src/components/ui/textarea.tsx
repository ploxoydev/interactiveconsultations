'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, label, error, id, ...props }, ref) => {
    const textareaId = id ?? label?.toLowerCase().replace(/\s+/g, '-');
    return (
      <div className="flex flex-col gap-1.5 w-full">
        {label && (
          <label htmlFor={textareaId} className="text-sm font-medium text-[#b6c2d1]">
            {label}
          </label>
        )}
        <textarea
          id={textareaId}
          ref={ref}
          className={cn(
            'flex min-h-[84px] w-full rounded-lg border bg-[#0b0f14] px-3 py-2 text-sm text-slate-100 placeholder:text-[#8494a7] transition-colors',
            'focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500',
            'disabled:cursor-not-allowed disabled:opacity-50',
            error ? 'border-rose-500' : 'border-[#232c38] hover:border-[#323f50]',
            className
          )}
          {...props}
        />
        {error && <p className="text-xs text-rose-400">{error}</p>}
      </div>
    );
  }
);
Textarea.displayName = 'Textarea';

export { Textarea };
