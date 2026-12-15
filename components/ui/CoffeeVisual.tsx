"use client";

import { useState } from "react";
import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import { CoffeeCupIllustration } from "@/components/landing/CoffeeCupIllustration";
import type { CoffeeCategory } from "@/data/coffees";
import { cn } from "@/lib/cn";
import { getCoffeeImageSrc } from "@/lib/coffee-images";

type VisualSize = "sm" | "md" | "book" | "lg";

export interface CoffeeVisualProps {
  slug: string;
  category: CoffeeCategory;
  name: string;
  size?: VisualSize;
  priority?: boolean;
  className?: string;
}

const SIZE_CONFIG: Record<
  VisualSize,
  { px: number; boxClass: string }
> = {
  sm: { px: 112, boxClass: "h-24 w-24 sm:h-28 sm:w-28" },
  md: { px: 168, boxClass: "h-36 w-36 sm:h-40 sm:w-40" },
  book: { px: 176, boxClass: "h-[148px] w-[148px] sm:h-[176px] sm:w-[176px]" },
  lg: { px: 256, boxClass: "h-52 w-52 sm:h-60 sm:w-60" },
};

export function CoffeeVisual({
  slug,
  category,
  name,
  size = "md",
  priority = false,
  className,
}: CoffeeVisualProps) {
  return (
    <CoffeeVisualInner
      key={`${slug}-${category}`}
      slug={slug}
      category={category}
      name={name}
      size={size}
      priority={priority}
      className={className}
    />
  );
}

function CoffeeVisualInner({
  slug,
  category,
  name,
  size,
  priority,
  className,
}: Required<Pick<CoffeeVisualProps, "slug" | "category" | "name" | "size" | "priority">> & {
  className?: string;
}) {
  const prefersReducedMotion = useReducedMotion() ?? false;
  const resolved = getCoffeeImageSrc(slug, category);
  const [stage, setStage] = useState<"slug" | "default" | "svg">(
    resolved.initialStage,
  );

  const { px, boxClass } = SIZE_CONFIG[size];

  if (stage === "svg") {
    return (
      <div className={cn("mx-auto flex items-center justify-center", boxClass, className)}>
        <CoffeeCupIllustration />
      </div>
    );
  }

  const src =
    stage === "slug"
      ? `/images/coffees/${slug}.png`
      : `/images/coffees/default-${category}.png`;

  return (
    <motion.div
      animate={prefersReducedMotion ? undefined : { y: [0, -4, 0] }}
      transition={
        prefersReducedMotion
          ? undefined
          : { duration: 4.4, repeat: Infinity, ease: "easeInOut" }
      }
      whileHover={prefersReducedMotion ? undefined : { scale: 1.03, y: -2 }}
      className={cn(
        "relative mx-auto flex aspect-square shrink-0 items-center justify-center select-none",
        boxClass,
        className,
      )}
    >
      <Image
        src={src}
        alt={`Editorial watercolor illustration of ${name}`}
        width={px}
        height={px}
        unoptimized
        priority={priority}
        loading={priority ? undefined : "eager"}
        decoding="async"
        onError={() => {
          setStage((prev) => (prev === "slug" ? "default" : "svg"));
        }}
        className="h-full w-full object-contain drop-shadow-sm"
      />
    </motion.div>
  );
}
