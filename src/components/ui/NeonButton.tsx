"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { motion, HTMLMotionProps } from "framer-motion";
import { Loader2 } from "lucide-react";

export interface NeonButtonProps {
  children: React.ReactNode;
  variant?:
    | "cyan"
    | "green"
    | "red"
    | "purple"
    | "outline"
    | "primary"
    | "secondary"
    | "orange";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
  glow?: boolean;
  icon?: React.ReactNode;
  className?: string;
  disabled?: boolean;
  onClick?: () => void;
  type?: "button" | "submit" | "reset";
  title?: string;
}

const variantStyles = {
  cyan: "bg-neon-cyan/10 text-neon-cyan border-neon-cyan hover:bg-neon-cyan/20",
  green:
    "bg-neon-green/10 text-neon-green border-neon-green hover:bg-neon-green/20",
  red: "bg-neon-red/10 text-neon-red border-neon-red hover:bg-neon-red/20",
  purple:
    "bg-neon-purple/10 text-neon-purple border-neon-purple hover:bg-neon-purple/20",
  orange:
    "bg-neon-orange/10 text-neon-orange border-neon-orange hover:bg-neon-orange/20",
  outline:
    "bg-transparent text-foreground border-border hover:border-neon-cyan hover:text-neon-cyan",
  primary:
    "bg-neon-cyan/10 text-neon-cyan border-neon-cyan hover:bg-neon-cyan/20",
  secondary:
    "bg-transparent text-foreground border-border hover:border-neon-cyan hover:text-neon-cyan",
};

const glowStyles = {
  cyan: "hover:shadow-[0_0_20px_rgba(0,229,255,0.4)]",
  green: "hover:shadow-[0_0_20px_rgba(57,255,20,0.4)]",
  red: "hover:shadow-[0_0_20px_rgba(255,7,58,0.4)]",
  purple: "hover:shadow-[0_0_20px_rgba(191,0,255,0.4)]",
  orange: "hover:shadow-[0_0_20px_rgba(255,165,0,0.4)]",
  outline: "hover:shadow-[0_0_20px_rgba(0,229,255,0.2)]",
  primary: "hover:shadow-[0_0_20px_rgba(0,229,255,0.4)]",
  secondary: "hover:shadow-[0_0_20px_rgba(0,229,255,0.2)]",
};

const sizeStyles = {
  sm: "px-3 py-1.5 text-xs",
  md: "px-4 py-2 text-sm",
  lg: "px-6 py-3 text-base",
};

export function NeonButton({
  children,
  variant = "cyan",
  size = "md",
  loading = false,
  glow = true,
  icon,
  className,
  disabled,
  onClick,
  type = "button",
  title,
}: NeonButtonProps) {
  return (
    <motion.button
      title={title}
      whileHover={{ scale: disabled || loading ? 1 : 1.02 }}
      whileTap={{ scale: disabled || loading ? 1 : 0.98 }}
      className={cn(
        "relative inline-flex items-center justify-center gap-2 rounded-md border font-medium transition-all duration-200",
        "disabled:opacity-50 disabled:cursor-not-allowed",
        "font-mono",
        variantStyles[variant],
        sizeStyles[size],
        glow && glowStyles[variant],
        className
      )}
      disabled={disabled || loading}
      onClick={onClick}
      type={type}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        icon && <span className="shrink-0">{icon}</span>
      )}
      {children}
    </motion.button>
  );
}
