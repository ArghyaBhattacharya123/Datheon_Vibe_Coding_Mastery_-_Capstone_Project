import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

type GlassCardElement = "div" | "section" | "article" | "aside";
type GlassCardPadding = "none" | "sm" | "md" | "lg";

export interface GlassCardProps extends HTMLAttributes<HTMLElement> {
  as?: GlassCardElement;
  padding?: GlassCardPadding;
  interactive?: boolean;
}

const paddingClasses: Record<GlassCardPadding, string> = {
  none: "",
  sm: "p-3.5 sm:p-4",
  md: "p-4 sm:p-6",
  lg: "p-5 sm:p-8",
};

export function GlassCard({
  as: Component = "div",
  padding = "md",
  interactive = false,
  className,
  children,
  ...props
}: GlassCardProps) {
  return (
    <Component
      className={cn(
        "liquid-glass rounded-3xl text-fg",
        interactive &&
          "liquid-glass-interactive transition-colors duration-200 motion-reduce:transition-none",
        paddingClasses[padding],
        className,
      )}
      {...props}
    >
      {children}
    </Component>
  );
}
