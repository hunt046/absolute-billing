'use client';

import { useRef, useState } from 'react';
import { cn } from '@/lib/utils';

export function SpotlightCard({
  children,
  className,
  spotlightColor = 'rgba(37, 99, 235, 0.16)'
}) {
  const ref = useRef(null);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [opacity, setOpacity] = useState(0);

  const handleMove = (e) => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    setPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMove}
      onMouseEnter={() => setOpacity(1)}
      onMouseLeave={() => setOpacity(0)}
      className={cn(
        'relative overflow-hidden rounded-2xl border border-border/90 bg-card/95 shadow-[0_12px_32px_-16px_rgba(29,78,216,0.22)] backdrop-blur-xl transition-colors dark:shadow-[0_16px_40px_-16px_rgba(0,0,0,0.8)]',
        className
      )}
    >
      <div
        className="pointer-events-none absolute -inset-px transition-opacity duration-300"
        style={{
          opacity,
          background: `radial-gradient(360px circle at ${pos.x}px ${pos.y}px, ${spotlightColor}, transparent 65%)`
        }}
      />
      <div className="relative z-10">{children}</div>
    </div>
  );
}
