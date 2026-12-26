'use client';

import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

export function BackgroundBeams({ className }) {
  return (
    <div className={cn('pointer-events-none fixed inset-0 overflow-hidden', className)}>
      <div className="app-grid-bg absolute inset-0 opacity-75 dark:opacity-100" />
      <motion.div
        animate={{ opacity: [0.35, 0.6, 0.35], scale: [1, 1.06, 1] }}
        transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -top-28 left-1/2 h-72 w-[420px] -translate-x-1/2 rounded-full bg-amber-400/15 blur-[100px]"
      />
      <div className="absolute bottom-0 left-0 right-0 h-40 bg-gradient-to-t from-background via-background/80 to-transparent" />
    </div>
  );
}
