'use client';

import { cva } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide transition-colors',
  {
    variants: {
      variant: {
        default: 'border-border bg-secondary text-secondary-foreground',
        gold: 'border-amber-400/35 bg-amber-400/15 text-amber-600 dark:text-amber-300',
        success: 'border-emerald-500/30 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
        warning: 'border-orange-500/35 bg-orange-500/15 text-orange-600 dark:text-orange-300',
        destructive: 'border-red-500/35 bg-red-500/15 text-red-600 dark:text-red-400',
        outline: 'border-border text-muted-foreground'
      }
    },
    defaultVariants: {
      variant: 'default'
    }
  }
);

export function Badge({ className, variant, ...props }) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
