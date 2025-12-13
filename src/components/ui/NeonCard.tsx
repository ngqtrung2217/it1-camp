"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

interface NeonCardProps {
  children: React.ReactNode;
  className?: string;
  variant?: "default" | "cyan" | "green" | "red" | "purple";
  hover?: boolean;
  glow?: boolean;
}

const variantStyles = {
  default: "border-border",
  cyan: "border-neon-cyan/50",
  green: "border-neon-green/50",
  red: "border-neon-red/50",
  purple: "border-neon-purple/50",
};

const glowStyles = {
  default: "",
  cyan: "shadow-[0_0_20px_rgba(0,229,255,0.15)]",
  green: "shadow-[0_0_20px_rgba(57,255,20,0.15)]",
  red: "shadow-[0_0_20px_rgba(255,7,58,0.15)]",
  purple: "shadow-[0_0_20px_rgba(191,0,255,0.15)]",
};

const hoverGlowStyles = {
  default: "hover:border-neon-cyan/30",
  cyan: "hover:shadow-[0_0_30px_rgba(0,229,255,0.25)] hover:border-neon-cyan",
  green: "hover:shadow-[0_0_30px_rgba(57,255,20,0.25)] hover:border-neon-green",
  red: "hover:shadow-[0_0_30px_rgba(255,7,58,0.25)] hover:border-neon-red",
  purple:
    "hover:shadow-[0_0_30px_rgba(191,0,255,0.25)] hover:border-neon-purple",
};

export function NeonCard({
  children,
  className,
  variant = "default",
  hover = true,
  glow = false,
}: NeonCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={cn(
        "relative rounded-lg border bg-background-card/80 backdrop-blur-md p-6",
        variantStyles[variant],
        glow && glowStyles[variant],
        hover && "transition-all duration-300",
        hover && hoverGlowStyles[variant],
        className
      )}
    >
      {children}
    </motion.div>
  );
}
