'use client';

import { useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

const IMPACT = [50, 44];

const OUTER_RING = [
  [0, 0],
  [36, 0],
  [70, 0],
  [100, 0],
  [100, 38],
  [100, 74],
  [100, 100],
  [64, 100],
  [28, 100],
  [0, 100],
  [0, 68],
  [0, 32]
];

const INNER_FACTORS = [0.36, 0.31, 0.39, 0.33, 0.37, 0.32, 0.38, 0.3, 0.36, 0.33, 0.39, 0.31];

function buildShards() {
  const inner = OUTER_RING.map(([ox, oy], idx) => {
    const f = INNER_FACTORS[idx];
    return [
      Number((IMPACT[0] + (ox - IMPACT[0]) * f).toFixed(2)),
      Number((IMPACT[1] + (oy - IMPACT[1]) * f).toFixed(2))
    ];
  });

  const shards = [];
  const count = OUTER_RING.length;

  for (let i = 0; i < count; i++) {
    const next = (i + 1) % count;

    // Inner triangular dagger shard radiating from impact point
    const tri = [IMPACT, inner[i], inner[next]];
    shards.push(makeShard(tri, i, true));

    // Outer beveled perimeter shard peeling away a beat later
    const quad = [inner[i], OUTER_RING[i], OUTER_RING[next], inner[next]];
    shards.push(makeShard(quad, i, false));
  }

  return { shards, inner };
}

function makeShard(pts, idx, isInner) {
  const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length;
  const cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;

  const dxRaw = cx - IMPACT[0];
  const dyRaw = cy - IMPACT[1];
  const dist = Math.hypot(dxRaw, dyRaw) || 1;
  const ux = dxRaw / dist;
  const uy = dyRaw / dist;

  // Radial scatter + mild gravity fall; inner daggers fly faster, outer panes peel wide
  const speed = isInner ? 28 + (idx % 3) * 8 : 34 + (idx % 4) * 7;
  const tx = `${(ux * speed).toFixed(1)}vw`;
  const ty = `${(uy * speed + (isInner ? 9 : 12)).toFixed(1)}vh`;
  const rotSign = idx % 2 === 0 ? 1 : -1;
  const rotate = rotSign * (isInner ? 16 + (idx % 4) * 6 : 9 + (idx % 3) * 5);

  const clipPath = `polygon(${pts.map(([x, y]) => `${x}% ${y}%`).join(', ')})`;
  const svgPoints = pts.map(([x, y]) => `${x},${y}`).join(' ');
  const angle = (idx * 37) % 360;

  return {
    id: `${isInner ? 'in' : 'out'}-${idx}`,
    isInner,
    cx: Number(cx.toFixed(1)),
    cy: Number(cy.toFixed(1)),
    clipPath,
    svgPoints,
    angle,
    tx,
    ty,
    rotate,
    delay: isInner ? 0.14 + (idx % 3) * 0.025 : 0.2 + (idx % 4) * 0.025,
    duration: isInner ? 0.72 : 0.8
  };
}

/**
 * Production-grade non-blocking geometric tempered-glass shatter intro.
 * Leaves Hero SSR HTML completely visible for bots, never blocks clicks,
 * respects `prefers-reduced-motion`, and unmounts cleanly once finished.
 */
export function HeroGlassShatter() {
  const prefersReduced = useReducedMotion();
  const [done, setDone] = useState(false);

  const { shards, inner } = useMemo(() => buildShards(), []);

  useEffect(() => {
    if (prefersReduced) {
      setDone(true);
      return;
    }
    const timer = setTimeout(() => setDone(true), 1150);
    return () => clearTimeout(timer);
  }, [prefersReduced]);

  if (prefersReduced || done) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
    >
      {/* Initial center impact flash & spiderweb fracture lines */}
      <motion.div
        initial={{ opacity: 0.9, scale: 0.88 }}
        animate={{ opacity: 0, scale: 1.35 }}
        transition={{ duration: 0.34, delay: 0.08, ease: 'easeOut' }}
        style={{ left: `${IMPACT[0]}%`, top: `${IMPACT[1]}%` }}
        className="absolute h-56 w-56 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(186,230,253,0.75)_0%,rgba(56,189,248,0.28)_42%,transparent_72%)]"
      />

      <motion.svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 1, 0] }}
        transition={{ duration: 0.34, times: [0, 0.32, 1], ease: 'easeOut' }}
        className="absolute inset-0 h-full w-full"
      >
        {OUTER_RING.map(([ox, oy], idx) => (
          <line
            key={`ray-${idx}`}
            x1={IMPACT[0]}
            y1={IMPACT[1]}
            x2={ox}
            y2={oy}
            stroke="rgba(224, 242, 254, 0.85)"
            strokeWidth="0.22"
          />
        ))}
        <polygon
          points={inner.map(([x, y]) => `${x},${y}`).join(' ')}
          fill="none"
          stroke="rgba(186, 230, 253, 0.72)"
          strokeWidth="0.2"
        />
      </motion.svg>

      {/* 24 Zero-Gap Tessellated Tempered Glass Shards */}
      {shards.map((s) => (
        <motion.div
          key={s.id}
          initial={{ x: 0, y: 0, rotate: 0, scale: 1, opacity: 1 }}
          animate={{
            x: s.tx,
            y: s.ty,
            rotate: s.rotate,
            scale: s.isInner ? 0.84 : 0.92,
            opacity: [1, 0.88, 0]
          }}
          transition={{
            delay: s.delay,
            duration: s.duration,
            times: [0, 0.42, 1],
            ease: [0.16, 1, 0.3, 1]
          }}
          style={{
            clipPath: s.clipPath,
            transformOrigin: `${s.cx}% ${s.cy}%`,
            background: `linear-gradient(${s.angle}deg, rgba(15, 23, 42, 0.62) 0%, rgba(30, 58, 138, 0.42) 52%, rgba(186, 230, 253, 0.22) 100%)`
          }}
          className="fixed inset-0 will-change-transform"
        >
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="h-full w-full"
          >
            <polygon
              points={s.svgPoints}
              fill="none"
              stroke="rgba(224, 242, 254, 0.5)"
              strokeWidth="0.24"
            />
          </svg>
        </motion.div>
      ))}
    </div>
  );
}
