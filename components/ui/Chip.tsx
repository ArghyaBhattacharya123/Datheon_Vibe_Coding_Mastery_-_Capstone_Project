import type { ButtonHTMLAttributes, HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

type ChipVariant = "glass" | "accent" | "outline";

interface ChipBaseProps {
  variant?: ChipVariant;
  selected?: boolean;
  className?: string;
}

export type ChipButtonProps = ChipBaseProps &
  ButtonHTMLAttributes<HTMLButtonElement> & {
    onClick: NonNullable<ButtonHTMLAttributes<HTMLButtonElement>["onClick"]>;
  };

export type ChipStaticProps = ChipBaseProps &
  HTMLAttributes<HTMLSpanElement> & {
    onClick?: never;
  };

export type ChipProps = ChipButtonProps | ChipStaticProps;

const variantClasses: Record<ChipVariant, string> = {
  glass: "liquid-glass text-fg",
  accent: "bg-accent-soft text-accent-text border border-accent-border",
  outline: "bg-transparent text-fg-muted border border-border",
};

export function Chip({
  variant = "glass",
  selected = false,
  className,
  children,
  ...props
}: ChipProps) {
  const sharedClasses = cn(
    "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs sm:text-sm font-medium",
    "transition-colors duration-200 motion-reduce:transition-none",
    selected
      ? "bg-accent text-accent-ink border border-accent-border shadow-sm"
      : variantClasses[variant],
    className,
  );

  if ("onClick" in props && typeof props.onClick === "function") {
    const { type = "button", ...buttonProps } = props as ChipButtonProps;
    return (
      <button
        type={type}
        aria-pressed={selected}
        className={cn(
          sharedClasses,
          "min-h-9 cursor-pointer select-none",
          !selected && "hover:bg-accent-soft hover:border-accent-border hover:text-fg",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
          "disabled:pointer-events-none disabled:opacity-50",
        )}
        {...buttonProps}
      >
        {children}
      </button>
    );
  }

  return (
    <span className={sharedClasses} {...(props as HTMLAttributes<HTMLSpanElement>)}>
      {children}
    </span>
  );
}
