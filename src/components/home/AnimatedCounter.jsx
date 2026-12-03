'use client';

import { useEffect, useRef, useState } from 'react';
import { animate, useInView, useReducedMotion } from 'framer-motion';

export default function AnimatedCounter({
  value,
  target,
  suffix = '',
  duration = 1.4,
  className = '',
}) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, amount: 0.3 });
  const prefersReducedMotion = useReducedMotion();

  // Support either explicit target+suffix or parsing strings like "500+" / "94%" / "100%"
  let numericTarget = typeof target === 'number' ? target : null;
  let resolvedSuffix = suffix;
  if (numericTarget === null && typeof value === 'string') {
    const match = value.trim().match(/^(\d+(?:\.\d+)?)(.*)$/);
    if (match) {
      numericTarget = Number(match[1]);
      resolvedSuffix = match[2] || suffix;
    }
  }

  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (numericTarget === null) return;
    if (prefersReducedMotion) {
      setDisplay(numericTarget);
      return;
    }
    if (!isInView) return;

    const controls = animate(0, numericTarget, {
      duration,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (latest) => setDisplay(Math.round(latest)),
    });

    return () => controls.stop();
  }, [isInView, numericTarget, duration, prefersReducedMotion]);

  if (numericTarget === null) {
    return (
      <span ref={ref} className={className}>
        {value}
      </span>
    );
  }

  return (
    <span ref={ref} className={className}>
      {display}
      {resolvedSuffix}
    </span>
  );
}
