"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

type BadgeVariant =
  | "default"
  | "success"
  | "warning"
  | "error"
  | "info"
  | "pending";

interface StatusBadgeProps {
  status: string;
  variant?: BadgeVariant;
  pulse?: boolean;
  size?: "sm" | "md";
  className?: string;
}

const variantStyles: Record<BadgeVariant, string> = {
  default: "bg-border/20 text-foreground border-border",
  success: "bg-neon-green/10 text-neon-green border-neon-green/50",
  warning: "bg-neon-yellow/10 text-neon-yellow border-neon-yellow/50",
  error: "bg-neon-red/10 text-neon-red border-neon-red/50",
  info: "bg-neon-cyan/10 text-neon-cyan border-neon-cyan/50",
  pending: "bg-neon-orange/10 text-neon-orange border-neon-orange/50",
};

const pulseStyles: Record<BadgeVariant, string> = {
  default: "bg-foreground",
  success: "bg-neon-green",
  warning: "bg-neon-yellow",
  error: "bg-neon-red",
  info: "bg-neon-cyan",
  pending: "bg-neon-orange",
};

const sizeStyles = {
  sm: "px-2 py-0.5 text-xs",
  md: "px-3 py-1 text-sm",
};

export function StatusBadge({
  status,
  variant = "default",
  pulse = false,
  size = "md",
  className,
}: StatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border font-medium font-[family-name:var(--font-jetbrains)]",
        variantStyles[variant],
        sizeStyles[size],
        className
      )}
    >
      {pulse && (
        <span className="relative flex h-2 w-2">
          <span
            className={cn(
              "animate-ping absolute inline-flex h-full w-full rounded-full opacity-75",
              pulseStyles[variant]
            )}
          />
          <span
            className={cn(
              "relative inline-flex rounded-full h-2 w-2",
              pulseStyles[variant]
            )}
          />
        </span>
      )}
      {status}
    </span>
  );
}

// Helper function to get variant from status string
export function getStatusVariant(status: string): BadgeVariant {
  const statusLower = status.toLowerCase();

  if (
    [
      "approved",
      "active",
      "success",
      "completed",
      "online",
      "playing",
    ].includes(statusLower)
  ) {
    return "success";
  }
  if (["pending", "waiting", "processing"].includes(statusLower)) {
    return "pending";
  }
  if (
    ["blocked", "error", "failed", "cancelled", "offline"].includes(statusLower)
  ) {
    return "error";
  }
  if (["warning", "caution"].includes(statusLower)) {
    return "warning";
  }
  if (["info", "submitted"].includes(statusLower)) {
    return "info";
  }

  return "default";
}
