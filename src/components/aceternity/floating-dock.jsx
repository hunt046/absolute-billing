'use client';

import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

export function FloatingDock({ items, active, onSelect }) {
  return (
    <nav className="safe-bottom fixed bottom-0 left-0 right-0 z-40 mx-auto max-w-md px-3 pb-2">
      <div className="flex items-center justify-between gap-1 rounded-3xl border border-border/80 bg-card/85 p-1.5 shadow-[0_12px_40px_-8px_rgba(0,0,0,0.45)] backdrop-blur-2xl">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = active === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item.id)}
              className={cn(
                'relative flex flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl py-2 text-[11px] font-semibold transition-colors active:scale-95',
                isActive ? 'text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {isActive && (
                <motion.span
                  layoutId="floating-dock-pill"
                  transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                  className="absolute inset-0 rounded-2xl bg-primary shadow-[0_4px_18px_-2px_rgba(250,204,21,0.55)]"
                />
              )}
              <Icon className="relative z-10 h-4 w-4" strokeWidth={isActive ? 2.4 : 2} />
              <span className="relative z-10 leading-none">{item.label}</span>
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
