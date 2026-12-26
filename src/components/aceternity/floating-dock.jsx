'use client';

import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

export function FloatingDock({ items, active, onSelect }) {
  return (
    <nav className="safe-bottom fixed bottom-0 left-0 right-0 z-40 mx-auto w-full max-w-md px-3 pb-2">
      <div className="grid grid-cols-4 gap-1 rounded-3xl border border-border/90 bg-card/90 p-1.5 shadow-[0_12px_36px_-8px_rgba(29,78,216,0.22)] backdrop-blur-2xl dark:bg-card/85 dark:shadow-[0_16px_44px_-8px_rgba(0,0,0,0.8)]">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = active === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item.id)}
              className={cn(
                'relative flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-2xl py-2 text-[11px] font-semibold transition-colors active:scale-95',
                isActive ? 'text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {isActive && (
                <motion.span
                  layoutId="floating-dock-pill"
                  transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                  className="absolute inset-0 rounded-2xl bg-primary shadow-[0_6px_18px_-3px_rgba(37,99,235,0.55)]"
                />
              )}
              <Icon className="relative z-10 h-4 w-4 shrink-0" strokeWidth={isActive ? 2.4 : 2} />
              <span className="relative z-10 truncate leading-none">{item.label}</span>
              {item.badge > 0 && !isActive && (
                <span className="absolute right-2.5 top-1.5 z-10 h-2 w-2 rounded-full bg-red-500 ring-2 ring-card" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
