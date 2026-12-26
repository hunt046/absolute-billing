'use client';

import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

export function BackgroundBeams({ className }) {
  return (
    <div className={cn('pointer-events-none fixed inset-0 overflow-hidden', className)}>
      <div className="app-grid-bg absolute inset-0 opacity-85 dark:opacity-100" />
      <motion.div
        animate={{ opacity: [0.3, 0.55, 0.3], scale: [1, 1.07, 1] }}
        transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -top-28 left-1/2 h-72 w-[420px] -translate-x-1/2 rounded-full bg-blue-500/20 blur-[105px] dark:bg-blue-600/20"
      />
      <div className="absolute bottom-0 left-0 right-0 h-40 bg-gradient-to-t from-background via-background/85 to-transparent" />
    </div>
  );
}
