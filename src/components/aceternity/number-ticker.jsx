'use client';

import { useEffect, useState } from 'react';
import { animate } from 'framer-motion';

export function NumberTicker({ value = 0, prefix = '₹', className }) {
  const [display, setDisplay] = useState(Number(value) || 0);

  useEffect(() => {
    const target = Number(value) || 0;
    const controls = animate(display, target, {
      duration: 0.55,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (latest) => setDisplay(Math.round(latest))
    });
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const formatted = Number(display || 0).toLocaleString('en-IN');
  return (
    <span className={className}>
      {prefix}
      {formatted}
    </span>
  );
}
