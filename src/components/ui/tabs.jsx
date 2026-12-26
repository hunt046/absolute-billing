'use client';

import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

export function PillTabs({ items, value, onChange, layoutId = 'pill-tab', className }) {
  return (
    <div
      className={cn(
        'inline-flex w-full items-center gap-1 rounded-2xl border border-border/80 bg-secondary/70 p-1 backdrop-blur-sm',
        className
      )}
    >
      {items.map((item) => {
        const active = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            onClick={() => onChange(item.value)}
            className={cn(
              'relative flex-1 rounded-xl px-2.5 py-2 text-xs font-semibold transition-colors',
              active ? 'text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
            )}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                className="absolute inset-0 rounded-xl bg-primary shadow-sm"
              />
            )}
            <span className="relative z-10 flex items-center justify-center gap-1.5">
              {item.icon}
              {item.label}
              {item.count !== undefined && (
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.2 text-[10px]',
                    active ? 'bg-black/15 text-primary-foreground' : 'bg-background/60 text-muted-foreground'
                  )}
                >
                  {item.count}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}
