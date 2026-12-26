'use client';

import { cva } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide transition-colors',
  {
    variants: {
      variant: {
        default: 'border-border bg-secondary text-secondary-foreground',
        brand: 'border-blue-500/30 bg-blue-500/12 text-blue-700 dark:text-blue-300',
        gold: 'border-blue-500/30 bg-blue-500/12 text-blue-700 dark:text-blue-300',
        success: 'border-emerald-500/30 bg-emerald-500/12 text-emerald-700 dark:text-emerald-400',
        warning: 'border-amber-500/35 bg-amber-500/12 text-amber-700 dark:text-amber-300',
        destructive: 'border-red-500/35 bg-red-500/12 text-red-700 dark:text-red-400',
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
