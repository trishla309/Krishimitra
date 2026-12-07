'use client';

import { useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

export default function SpotlightCard({ children, variants, className = '' }) {
  const ref = useRef(null);
  const prefersReducedMotion = useReducedMotion();
  const [pos, setPos] = useState({ x: 0, y: 0, visible: false });

  const handleMouseMove = (e) => {
    if (prefersReducedMotion || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    setPos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      visible: true,
    });
  };

  const handleMouseLeave = () => {
    setPos((prev) => ({ ...prev, visible: false }));
  };

  return (
    <motion.div
      ref={ref}
      variants={variants}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`relative overflow-hidden rounded-2xl border border-stone-200/80 bg-white/90 p-5 transition-colors hover:border-[#B8E93E]/70 ${className}`}
    >
      {!prefersReducedMotion && (
        <div
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            opacity: pos.visible ? 1 : 0,
            background: `radial-gradient(280px circle at ${pos.x}px ${pos.y}px, rgba(184, 233, 62, 0.12), transparent 70%)`,
          }}
          aria-hidden="true"
        />
      )}
      <div className="relative z-10">{children}</div>
    </motion.div>
  );
}
