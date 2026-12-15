"use client";

import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";

const HOUR_TICKS = Array.from({ length: 12 }, (_, idx) => {
  const angle = (idx * 30 - 90) * (Math.PI / 180);
  const r = 32;
  return {
    cx: Number((40 + r * Math.cos(angle)).toFixed(2)),
    cy: Number((40 + r * Math.sin(angle)).toFixed(2)),
    major: idx % 3 === 0,
  };
});

export function CoffeeScrollClock() {
  const prefersReducedMotion = useReducedMotion() ?? false;
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 130,
    damping: 24,
    restDelta: 0.001,
  });
  const rotateDeg = useTransform(smoothProgress, [0, 1], [0, 360]);

  return (
    <div
      aria-hidden="true"
      className="liquid-glass pointer-events-none fixed bottom-4 right-4 z-30 flex h-14 w-14 select-none items-center justify-center rounded-full border border-accent-border shadow-lg sm:bottom-6 sm:right-6 sm:h-20 sm:w-20"
    >
      <svg viewBox="0 0 80 80" className="h-full w-full p-1">
        {/* Background dial track */}
        <circle
          cx="40"
          cy="40"
          r="36"
          fill="none"
          stroke="var(--border)"
          strokeWidth="1.5"
        />

        {/* Scroll progress arc */}
        <motion.circle
          cx="40"
          cy="40"
          r="36"
          fill="none"
          stroke="var(--accent)"
          strokeWidth="2.5"
          strokeLinecap="round"
          pathLength={prefersReducedMotion ? 1 : undefined}
          style={
            prefersReducedMotion
              ? { rotate: -90, transformOrigin: "40px 40px" }
              : {
                  pathLength: smoothProgress,
                  rotate: -90,
                  transformOrigin: "40px 40px",
                }
          }
        />

        {/* Coffee-bean / roast dot hour ticks */}
        {HOUR_TICKS.map((tick, index) => (
          <circle
            key={index}
            cx={tick.cx}
            cy={tick.cy}
            r={tick.major ? 2.1 : 1.25}
            fill={tick.major ? "var(--accent-text)" : "var(--fg-muted)"}
            opacity={tick.major ? 0.9 : 0.55}
          />
        ))}

        {/* Rotating iced latte cup + tilted straw clock hand */}
        <motion.g
          style={
            prefersReducedMotion
              ? { transformOrigin: "40px 40px" }
              : { rotate: rotateDeg, transformOrigin: "40px 40px" }
          }
        >
          {/* Tilted straw pointing upward like clock hand */}
          <line
            x1="40"
            y1="38"
            x2="45"
            y2="13"
            stroke="var(--accent-text)"
            strokeWidth="2.2"
            strokeLinecap="round"
          />

          {/* Minimalist iced latte cup */}
          <path
            d="M32 28 H48 L45.5 46 C45.2 47.5 44 48.5 42.5 48.5 H37.5 C36 48.5 34.8 47.5 34.5 46 Z"
            fill="var(--cup-foam)"
            stroke="var(--fg)"
            strokeWidth="1.4"
          />
          <path
            d="M33.2 34 H46.8 L45.5 45.6 C45.2 47 44.1 47.8 42.6 47.8 H37.4 C35.9 47.8 34.8 47 34.5 45.6 Z"
            fill="var(--cup-crema)"
            opacity="0.85"
          />
          {/* Tiny ice cube highlights */}
          <rect
            x="35.5"
            y="29.5"
            width="4"
            height="3.5"
            rx="0.8"
            fill="var(--cup-ceramic)"
            opacity="0.9"
          />
          <rect
            x="40.5"
            y="30"
            width="3.8"
            height="3.4"
            rx="0.8"
            fill="var(--cup-ceramic)"
            opacity="0.85"
          />

          {/* Center coffee-bean pivot */}
          <ellipse
            cx="40"
            cy="40"
            rx="3.4"
            ry="2.5"
            fill="var(--cup-espresso)"
            stroke="var(--accent)"
            strokeWidth="1"
          />
        </motion.g>
      </svg>
    </div>
  );
}
