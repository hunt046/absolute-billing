'use client';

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
        'group relative inline-flex shrink-0 overflow-hidden rounded-xl p-[1.5px] whitespace-nowrap active:scale-[0.97] transition-transform',
        containerClassName
      )}
    >
      <span
        aria-hidden="true"
        className="absolute inset-[-120%] animate-[spin_5s_linear_infinite] bg-[conic-gradient(from_90deg_at_50%_50%,#60A5FA_0%,#1E3A8A_35%,#38BDF8_50%,#1E3A8A_80%,#60A5FA_100%)]"
      />
      <span
        className={cn(
          'relative inline-flex h-10 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-[10.5px] bg-primary px-3.5 text-xs sm:text-sm font-bold text-primary-foreground shadow-sm',
          className
        )}
      >
        {children}
      </span>
    </button>
  );
}
