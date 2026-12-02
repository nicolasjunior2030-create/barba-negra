"use client";
import Link from "next/link";
import { motion } from "framer-motion";
import { forwardRef } from "react";

type Variant = "gold" | "outline" | "ghost" | "danger";
const base =
  "group relative inline-flex select-none items-center justify-center gap-2 overflow-hidden rounded-full font-semibold tracking-wide transition-colors duration-300 disabled:cursor-not-allowed disabled:opacity-50";
const sizes = { sm: "h-9 px-4 text-xs", md: "h-12 px-6 text-sm", lg: "h-14 px-8 text-[15px]" };
const variants: Record<Variant, string> = {
  gold: "bg-gradient-to-r from-gold-deep via-gold to-gold-light text-ink shadow-[0_8px_30px_-8px_rgba(201,164,92,.55)] hover:shadow-[0_10px_40px_-6px_rgba(230,201,135,.7)]",
  outline: "border border-white/15 bg-white/[0.03] text-bone hover:border-gold/60 hover:text-gold-light",
  ghost: "text-bone/80 hover:bg-white/5 hover:text-bone",
  danger: "border border-danger/40 bg-danger/10 text-danger hover:bg-danger/20",
};

type Props = {
  href?: string;
  variant?: Variant;
  size?: keyof typeof sizes;
  className?: string;
  children: React.ReactNode;
  external?: boolean;
} & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "onAnimationStart" | "onDrag" | "onDragStart" | "onDragEnd">;

const MotionLink = motion.create(Link);

export const Button = forwardRef<HTMLButtonElement, Props>(function Button(
  { href, variant = "gold", size = "md", className = "", children, external, ...rest },
  ref,
) {
  const cls = `${base} ${sizes[size]} ${variants[variant]} ${className}`;
  const inner = (
    <>
      {variant === "gold" && (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 -skew-x-12 bg-white/40 opacity-0 blur-md transition-all duration-700 group-hover:left-[120%] group-hover:opacity-100"
        />
      )}
      <span className="relative z-10 inline-flex items-center gap-2">{children}</span>
    </>
  );
  const anim = { whileHover: { y: -2 }, whileTap: { scale: 0.97 }, transition: { type: "spring" as const, stiffness: 400, damping: 25 } };
  if (href) {
    if (external)
      return (
        <motion.a href={href} target="_blank" rel="noopener noreferrer" className={cls} {...anim}>
          {inner}
        </motion.a>
      );
    return (
      <MotionLink href={href} className={cls} {...anim}>
        {inner}
      </MotionLink>
    );
  }
  return (
    <motion.button ref={ref} className={cls} {...anim} {...rest}>
      {inner}
    </motion.button>
  );
});
