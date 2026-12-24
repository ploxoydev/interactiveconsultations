import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium transition-colors',
  {
    variants: {
      variant: {
        default: 'bg-emerald-500/12 text-emerald-300 border border-emerald-500/25',
        secondary: 'bg-[#171e27] text-[#b6c2d1] border border-[#232c38]',
        destructive: 'bg-rose-500/12 text-rose-300 border border-rose-500/25',
        outline: 'border border-[#323f50] text-[#b6c2d1] bg-transparent',
        amber: 'bg-amber-500/12 text-amber-300 border border-amber-500/25',
      },
    },
    defaultVariants: {
      variant: 'secondary',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
