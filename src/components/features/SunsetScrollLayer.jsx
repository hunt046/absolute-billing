'use client';

import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion';

/**
 * Ambient GPU-composited "Twilight Iron" sunset scroll backdrop + top horizon bar.
 * Transitions seamlessly from Cobalt Floodlight -> Warm Amber Dusk -> Deep Twilight Indigo
 * while keeping full readability in both Day and Night themes.
 */
export function SunsetScrollLayer() {
  const prefersReduced = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const smooth = useSpring(scrollYProgress, {
    stiffness: 110,
    damping: 26,
    restDelta: 0.001
  });

  // Scroll-linked opacity stages (pure GPU composite, zero layout/paint churn)
  const dawnOpacity = useTransform(smooth, [0, 0.35, 0.72], [1, 0.32, 0.06]);
  const duskOpacity = useTransform(smooth, [0.06, 0.38, 0.68, 0.96], [0, 0.95, 0.68, 0.14]);
  const nightOpacity = useTransform(smooth, [0.44, 0.76, 1], [0, 0.55, 1]);

  // Descending horizon sun halo
  const sunY = useTransform(smooth, [0, 0.55, 1], ['-14vh', '30vh', '62vh']);
  const sunScale = useTransform(smooth, [0, 0.45, 1], [0.85, 1.15, 0.92]);
  const sunOpacity = useTransform(smooth, [0, 0.18, 0.52, 0.88, 1], [0.25, 0.85, 1, 0.55, 0.18]);

  return (
    <>
      {/* Sleek Top Horizon Progress Hairline */}
      <motion.div
        aria-hidden="true"
        style={{ scaleX: prefersReduced ? 0 : smooth }}
        className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[3px] origin-left bg-gradient-to-r from-sky-400 via-amber-400 to-indigo-500 shadow-[0_0_12px_rgba(251,191,36,0.55)]"
      />

      {/* Ambient Atmospheric Sunset Layers */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        {/* Stage 1: Floodlight Cobalt (Top of page) */}
        <motion.div
          style={{ opacity: prefersReduced ? 0.5 : dawnOpacity }}
          className="absolute inset-0 bg-[radial-gradient(ellipse_90%_55%_at_50%_0%,rgba(56,189,248,0.16),transparent_70%)] dark:bg-[radial-gradient(ellipse_90%_55%_at_50%_0%,rgba(37,99,235,0.28),transparent_72%)]"
        />

        {/* Stage 2: Warm Golden-Amber & Copper Dusk (Middle scroll chapters) */}
        <motion.div
          style={{ opacity: prefersReduced ? 0.25 : duskOpacity }}
          className="absolute inset-0 bg-[radial-gradient(ellipse_95%_62%_at_50%_46%,rgba(245,158,11,0.14),rgba(234,88,12,0.08)_42%,transparent_75%)] dark:bg-[radial-gradient(ellipse_95%_62%_at_50%_46%,rgba(245,158,11,0.16),rgba(234,88,12,0.11)_44%,transparent_76%)]"
        />

        {/* Stage 3: Deep Twilight Midnight (Pricing, Contact & Footer) */}
        <motion.div
          style={{ opacity: prefersReduced ? 0.2 : nightOpacity }}
          className="absolute inset-0 bg-[radial-gradient(ellipse_95%_65%_at_50%_100%,rgba(37,99,235,0.15),rgba(49,46,129,0.1)_46%,transparent_78%)] dark:bg-[radial-gradient(ellipse_95%_65%_at_50%_100%,rgba(59,130,246,0.22),rgba(30,27,75,0.36)_46%,transparent_78%)]"
        />

        {/* Soft Descending Horizon Glow Orb */}
        {!prefersReduced && (
          <motion.div
            style={{ y: sunY, scale: sunScale, opacity: sunOpacity }}
            className="absolute left-1/2 top-0 h-[32rem] w-[32rem] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(251,191,36,0.2)_0%,rgba(249,115,22,0.1)_42%,transparent_72%)] blur-3xl dark:bg-[radial-gradient(circle,rgba(251,191,36,0.16)_0%,rgba(234,88,12,0.09)_44%,transparent_72%)] sm:h-[42rem] sm:w-[42rem]"
          />
        )}
      </div>
    </>
  );
}

/**
 * Stagger-friendly scroll reveal wrapper with GPU-only transform + opacity.
 */
export function SunsetReveal({ children, delay = 0, y = 22, className = '' }) {
  const prefersReduced = useReducedMotion();
  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.14 }}
      transition={{ duration: 0.56, delay, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Target-scoped vertical parallax layer for showcase & hero photography.
 */
export function SunsetParallax({ children, offset = 18, className = '' }) {
  const ref = useRef(null);
  const prefersReduced = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start']
  });
  const y = useTransform(scrollYProgress, [0, 1], [-offset, offset]);

  return (
    <div ref={ref} className={className}>
      <motion.div style={{ y: prefersReduced ? 0 : y }} className="h-full w-full">
        {children}
      </motion.div>
    </div>
  );
}
