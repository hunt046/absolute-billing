'use client';

import { cn } from '@/lib/utils';

export function BackgroundBeams({ className }) {
  return (
    <div className={cn('pointer-events-none fixed inset-0 overflow-hidden', className)}>
      <div className="app-grid-bg absolute inset-0 opacity-85 dark:opacity-100" />
      <div
        className="absolute -top-36 left-1/2 h-[340px] w-[560px] -translate-x-1/2 rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(37, 99, 235, 0.2) 0%, rgba(56, 189, 248, 0.08) 42%, transparent 72%)'
        }}
      />
      <div className="absolute bottom-0 left-0 right-0 h-40 bg-gradient-to-t from-background via-background/85 to-transparent" />
    </div>
  );
}
