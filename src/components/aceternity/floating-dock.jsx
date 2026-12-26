'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

export function FloatingDock({ items, active, onSelect }) {
  const maxWidthClass = items.length > 4 ? 'max-w-lg' : 'max-w-md';

  return (
    <nav className={cn('safe-bottom fixed bottom-0 left-0 right-0 z-40 mx-auto w-full px-3 pb-2', maxWidthClass)}>
      <div
        className="grid gap-1 rounded-3xl border border-border/90 bg-card/90 p-1.5 shadow-[0_12px_36px_-8px_rgba(29,78,216,0.22)] backdrop-blur-2xl dark:bg-card/85 dark:shadow-[0_16px_44px_-8px_rgba(0,0,0,0.8)]"
        style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
      >
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = active === item.id;
          const classes = cn(
            'relative flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-2 font-semibold transition-colors active:scale-95',
            items.length > 4 ? 'text-[9.5px] sm:text-[11px]' : 'text-[10.5px] sm:text-[11px]',
            isActive ? 'text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
          );

          const inner = (
            <>
              {isActive && (
                <motion.span
                  layoutId="floating-dock-pill"
                  transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                  className="absolute inset-0 rounded-2xl bg-primary shadow-[0_6px_18px_-3px_rgba(37,99,235,0.55)]"
                />
              )}
              <Icon className="relative z-10 h-4 w-4 shrink-0" strokeWidth={isActive ? 2.4 : 2} />
              <span className="relative z-10 w-full truncate text-center leading-none">{item.label}</span>
              {item.badge > 0 && !isActive && (
                <span className="absolute right-2 top-1.5 z-10 h-2 w-2 rounded-full bg-red-500 ring-2 ring-card" />
              )}
            </>
          );

          if (item.href) {
            return (
              <Link key={item.id} href={item.href} prefetch={false} className={classes}>
                {inner}
              </Link>
            );
          }

          return (
            <button key={item.id} type="button" onClick={() => onSelect?.(item.id)} className={classes}>
              {inner}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
