'use client';

import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

export function MovingBorderButton({
  children,
  onClick,
  className,
  containerClassName,
  type = 'button'
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      className={cn(
        'group relative inline-flex overflow-hidden rounded-2xl p-[1.5px] active:scale-[0.97] transition-transform',
        containerClassName
      )}
    >
      <motion.span
        aria-hidden="true"
        animate={{ rotate: 360 }}
        transition={{ duration: 4.5, repeat: Infinity, ease: 'linear' }}
        className="absolute inset-[-120%] bg-[conic-gradient(from_90deg_at_50%_50%,#FACC15_0%,#111827_35%,#F59E0B_50%,#111827_80%,#FACC15_100%)]"
      />
      <span
        className={cn(
          'relative inline-flex h-full w-full items-center justify-center gap-2 rounded-[14.5px] bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground shadow-inner',
          className
        )}
      >
        {children}
      </span>
    </button>
  );
}
