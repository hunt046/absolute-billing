'use client';

import React from 'react';
import { cn } from '@/lib/utils';

export const Label = React.forwardRef(({ className, ...props }, ref) => (
  <label
    ref={ref}
    className={cn('mb-1.5 block text-xs font-semibold tracking-wide text-muted-foreground', className)}
    {...props}
  />
));
Label.displayName = 'Label';

const controlClasses =
  'flex h-11 w-full min-w-0 max-w-full rounded-xl border border-input bg-background/80 px-3 py-2 text-base sm:text-sm text-foreground ring-offset-background placeholder:text-muted-foreground/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-shadow';

export const Input = React.forwardRef(({ className, ...props }, ref) => (
  <input ref={ref} className={cn(controlClasses, className)} {...props} />
));
Input.displayName = 'Input';

export const Select = React.forwardRef(({ className, children, ...props }, ref) => (
  <select ref={ref} className={cn(controlClasses, 'pr-7', className)} {...props}>
    {children}
  </select>
));
Select.displayName = 'Select';

export const Textarea = React.forwardRef(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      'flex min-h-[88px] w-full min-w-0 rounded-xl border border-input bg-background/80 px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
      className
    )}
    {...props}
  />
));
Textarea.displayName = 'Textarea';
