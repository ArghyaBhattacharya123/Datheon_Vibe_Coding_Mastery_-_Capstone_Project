"use client";

import { useSyncExternalStore } from "react";
import { useTheme } from "next-themes";

const emptySubscribe = () => () => {};

export function SunToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  const isDark = mounted && resolvedTheme === "dark";
  const nextTheme = isDark ? "light" : "dark";
  const ariaLabel = !mounted
    ? "Toggle color theme"
    : isDark
      ? "Switch to light morning theme"
      : "Switch to dark night theme";

  return (
    <button
      type="button"
      onClick={() => setTheme(nextTheme)}
      aria-label={ariaLabel}
      title={ariaLabel}
      className="relative inline-flex h-9 w-16 shrink-0 cursor-pointer items-center overflow-hidden rounded-full border border-border shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
    >
      {/* Sky gradient layers crossfade via opacity only */}
      <span
        aria-hidden="true"
        className="toggle-sky-day pointer-events-none absolute inset-0 opacity-100 transition-opacity duration-[600ms] ease-out motion-reduce:transition-none dark:opacity-0"
      />
      <span
        aria-hidden="true"
        className="toggle-sky-night pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-[600ms] ease-out motion-reduce:transition-none dark:opacity-100"
      />

      {/* Sun: sets below the horizon when switching to dark */}
      <span
        aria-hidden="true"
        className="toggle-sun pointer-events-none absolute left-2.5 top-1.5 h-4 w-4 rounded-full opacity-100 translate-y-0 scale-100 transition-[transform,opacity] duration-[600ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none dark:translate-y-6 dark:scale-75 dark:opacity-0"
      />

      {/* Moon + stars: rise above the horizon when switching to dark */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 translate-y-6 scale-90 opacity-0 transition-[transform,opacity] duration-[600ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none dark:translate-y-0 dark:scale-100 dark:opacity-100"
      >
        <span className="toggle-star absolute left-2.5 top-2 h-1 w-1 rounded-full opacity-90" />
        <span className="toggle-star absolute left-5 top-3.5 h-0.5 w-0.5 rounded-full opacity-75" />
        <span className="toggle-star absolute left-7 top-1.5 h-1 w-1 rounded-full opacity-85" />
        <svg
          viewBox="0 0 16 16"
          fill="currentColor"
          className="toggle-moon absolute right-2.5 top-1.5 h-4 w-4"
        >
          <path d="M10.8 1.9a5.8 5.8 0 1 0 3.3 9.7 5.2 5.2 0 0 1-3.3-9.7Z" />
        </svg>
      </span>

      {/* Horizon line */}
      <span
        aria-hidden="true"
        className="toggle-horizon pointer-events-none absolute inset-x-0 bottom-0 h-2"
      />
    </button>
  );
}
