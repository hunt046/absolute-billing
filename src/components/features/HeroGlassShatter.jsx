'use client';

import { useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

const DEFAULT_IMPACT = [50, 44];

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

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

function buildShards(impact) {
  const inner = OUTER_RING.map(([ox, oy], idx) => {
    const f = INNER_FACTORS[idx];
    return [
      Number((impact[0] + (ox - impact[0]) * f).toFixed(2)),
      Number((impact[1] + (oy - impact[1]) * f).toFixed(2))
    ];
  });

  const shards = [];
  const count = OUTER_RING.length;

  for (let i = 0; i < count; i++) {
    const next = (i + 1) % count;
    shards.push(makeShard([impact, inner[i], inner[next]], i, true, impact));
    shards.push(makeShard([inner[i], OUTER_RING[i], OUTER_RING[next], inner[next]], i, false, impact));
  }

  return { shards, inner };
}

function makeShard(pts, idx, isInner, impact) {
  const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length;
  const cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;

  const dxRaw = cx - impact[0];
  const dyRaw = cy - impact[1];
  const dist = Math.hypot(dxRaw, dyRaw) || 1;
  const ux = dxRaw / dist;
  const uy = dyRaw / dist;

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
    delay: isInner ? 0.06 + (idx % 3) * 0.02 : 0.11 + (idx % 4) * 0.02,
    duration: isInner ? 0.68 : 0.76
  };
}

/**
 * Production-grade first-tap tempered glass shatter reveal.
 * Renders a sleek non-blocking translucent glass layer until the visitor's
 * first tap/click anywhere on screen (or scroll fallback), cracks outward
 * from their exact finger/cursor point, and unmounts cleanly once scattered.
 */
export function HeroGlassShatter() {
  const prefersReduced = useReducedMotion();
  const [phase, setPhase] = useState('idle'); // 'idle' | 'shattering' | 'done'
  const [impact, setImpact] = useState(DEFAULT_IMPACT);

  const { shards, inner } = useMemo(() => buildShards(impact), [impact]);

  useEffect(() => {
    if (prefersReduced) {
      setPhase('done');
      return;
    }
    if (phase !== 'idle') return;

    const triggerAt = (xPct, yPct) => {
      setImpact([clamp(xPct, 12, 88), clamp(yPct, 12, 88)]);
      setPhase('shattering');
    };

    const onPointerDown = (e) => {
      const vw = window.innerWidth || 1;
      const vh = window.innerHeight || 1;
      triggerAt((e.clientX / vw) * 100, (e.clientY / vh) * 100);
    };

    const onScroll = () => {
      if (window.scrollY > 110) {
        triggerAt(DEFAULT_IMPACT[0], DEFAULT_IMPACT[1]);
      }
    };

    window.addEventListener('pointerdown', onPointerDown, { passive: true, once: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('scroll', onScroll);
    };
  }, [prefersReduced, phase]);

  useEffect(() => {
    if (phase !== 'shattering') return;
    const timer = setTimeout(() => setPhase('done'), 960);
    return () => clearTimeout(timer);
  }, [phase]);

  if (prefersReduced || phase === 'done') return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
    >
      {phase === 'idle' && (
        <div
          className="fixed inset-0 flex items-end justify-center pb-8 sm:pb-10"
          style={{
            background:
              'linear-gradient(135deg, rgba(15, 23, 42, 0.36) 0%, rgba(30, 58, 138, 0.22) 52%, rgba(186, 230, 253, 0.12) 100%)',
            boxShadow: 'inset 0 0 0 1px rgba(186, 230, 253, 0.22)'
          }}
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-sky-300/40 bg-slate-950/80 px-4 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-sky-200 shadow-lg backdrop-blur-md">
            <span className="h-2 w-2 animate-pulse rounded-full bg-sky-400" />
            Tap anywhere to shatter glass
          </span>
        </div>
      )}

      {phase === 'shattering' && (
        <>
          {/* Center impact shockwave at exact tap coordinates */}
          <motion.div
            initial={{ opacity: 0.95, scale: 0.6 }}
            animate={{ opacity: 0, scale: 1.5 }}
            transition={{ duration: 0.34, ease: 'easeOut' }}
            style={{ left: `${impact[0]}%`, top: `${impact[1]}%` }}
            className="absolute h-56 w-56 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(224,242,254,0.85)_0%,rgba(56,189,248,0.34)_42%,transparent_72%)]"
          />

          <motion.svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            initial={{ opacity: 1 }}
            animate={{ opacity: 0 }}
            transition={{ duration: 0.32, delay: 0.04, ease: 'easeOut' }}
            className="absolute inset-0 h-full w-full"
          >
            {OUTER_RING.map(([ox, oy], idx) => (
              <line
                key={`ray-${idx}`}
                x1={impact[0]}
                y1={impact[1]}
                x2={ox}
                y2={oy}
                stroke="rgba(224, 242, 254, 0.9)"
                strokeWidth="0.24"
              />
            ))}
            <polygon
              points={inner.map(([x, y]) => `${x},${y}`).join(' ')}
              fill="none"
              stroke="rgba(186, 230, 253, 0.8)"
              strokeWidth="0.22"
            />
          </motion.svg>

          {/* 24 Dynamic Geometric Shards Centered at Tap Point */}
          {shards.map((s) => (
            <motion.div
              key={s.id}
              initial={{ x: 0, y: 0, rotate: 0, scale: 1, opacity: 1 }}
              animate={{
                x: s.tx,
                y: s.ty,
                rotate: s.rotate,
                scale: s.isInner ? 0.84 : 0.92,
                opacity: [1, 0.9, 0]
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
                  stroke="rgba(224, 242, 254, 0.55)"
                  strokeWidth="0.24"
                />
              </svg>
            </motion.div>
          ))}
        </>
      )}
    </div>
  );
}
