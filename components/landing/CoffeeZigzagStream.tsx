"use client";

import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";

const STREAM_PATH =
  "M 180 60 C 620 260, 1060 360, 980 620 C 900 880, 160 940, 220 1220 C 280 1500, 1020 1540, 940 1820 C 860 2100, 220 2120, 620 2340";

const SPLASH_POINTS = [
  { cx: 970, cy: 615, threshold: 0.2, dx: 26, dy: -18 },
  { cx: 225, cy: 1215, threshold: 0.45, dx: -24, dy: 20 },
  { cx: 935, cy: 1815, threshold: 0.7, dx: 28, dy: 16 },
  { cx: 595, cy: 2320, threshold: 0.88, dx: -20, dy: -22 },
] as const;

function SplashDroplet({
  cx,
  cy,
  dx,
  dy,
  threshold,
  progress,
  reducedMotion,
}: {
  cx: number;
  cy: number;
  dx: number;
  dy: number;
  threshold: number;
  progress: ReturnType<typeof useSpring>;
  reducedMotion: boolean;
}) {
  const opacity = useTransform(
    progress,
    [Math.max(0, threshold - 0.06), threshold + 0.06],
    [0, 0.55],
  );
  const scale = useTransform(
    progress,
    [Math.max(0, threshold - 0.06), threshold + 0.06],
    [0.5, 1],
  );

  return (
    <motion.g
      style={
        reducedMotion
          ? { opacity: 0.42 }
          : {
              opacity,
              scale,
              transformOrigin: `${cx}px ${cy}px`,
            }
      }
    >
      <circle cx={cx + dx} cy={cy + dy} r="9" fill="url(#coffee-stream-grad)" />
      <circle
        cx={cx + dx * 1.6}
        cy={cy + dy * 1.4}
        r="5"
        fill="url(#coffee-stream-grad)"
      />
      <circle
        cx={cx - dx * 0.7}
        cy={cy - dy * 0.9}
        r="4"
        fill="url(#coffee-stream-grad)"
      />
    </motion.g>
  );
}

export function CoffeeZigzagStream() {
  const prefersReducedMotion = useReducedMotion() ?? false;
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 110,
    damping: 26,
    restDelta: 0.001,
  });

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden select-none"
    >
      <svg
        viewBox="0 0 1200 2400"
        preserveAspectRatio="none"
        className="h-full w-full"
      >
        <defs>
          <linearGradient
            id="coffee-stream-grad"
            x1="0%"
            y1="0%"
            x2="0%"
            y2="100%"
          >
            <stop offset="0%" stopColor="var(--stream-stop-1)" />
            <stop offset="100%" stopColor="var(--stream-stop-2)" />
          </linearGradient>
          <filter
            id="coffee-stream-glow"
            x="-10%"
            y="-5%"
            width="120%"
            height="110%"
          >
            <feGaussianBlur stdDeviation="8" />
          </filter>
        </defs>

        {/* Soft glowing pour trail */}
        <motion.path
          d={STREAM_PATH}
          fill="none"
          stroke="var(--stream-glow)"
          strokeWidth="22"
          strokeLinecap="round"
          filter="url(#coffee-stream-glow)"
          pathLength={prefersReducedMotion ? 1 : undefined}
          style={
            prefersReducedMotion
              ? { opacity: 0.5 }
              : { pathLength: smoothProgress, opacity: 0.5 }
          }
        />

        {/* Crisp glossy espresso stream */}
        <motion.path
          d={STREAM_PATH}
          fill="none"
          stroke="url(#coffee-stream-grad)"
          strokeWidth="6"
          strokeLinecap="round"
          pathLength={prefersReducedMotion ? 1 : undefined}
          style={
            prefersReducedMotion
              ? { opacity: 0.36 }
              : { pathLength: smoothProgress, opacity: 0.36 }
          }
        />

        {SPLASH_POINTS.map((pt) => (
          <SplashDroplet
            key={`${pt.cx}-${pt.cy}`}
            cx={pt.cx}
            cy={pt.cy}
            dx={pt.dx}
            dy={pt.dy}
            threshold={pt.threshold}
            progress={smoothProgress}
            reducedMotion={prefersReducedMotion}
          />
        ))}
      </svg>
    </div>
  );
}
