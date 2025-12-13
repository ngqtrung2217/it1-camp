"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { Check, X } from "lucide-react";

interface ToggleSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const sizeStyles = {
  sm: {
    switch: "w-10 h-5",
    thumb: "w-4 h-4",
    translate: "translate-x-5",
  },
  md: {
    switch: "w-12 h-6",
    thumb: "w-5 h-5",
    translate: "translate-x-6",
  },
  lg: {
    switch: "w-14 h-7",
    thumb: "w-6 h-6",
    translate: "translate-x-7",
  },
};

export function ToggleSwitch({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  size = "md",
  className,
}: ToggleSwitchProps) {
  const styles = sizeStyles[size];

  return (
    <label
      className={cn(
        "flex items-center gap-3 cursor-pointer",
        disabled && "opacity-50 cursor-not-allowed",
        className
      )}
    >
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => !disabled && onChange(!checked)}
        className={cn(
          "relative inline-flex shrink-0 rounded-full border-2 transition-all duration-200",
          styles.switch,
          checked
            ? "bg-neon-cyan/20 border-neon-cyan shadow-[0_0_10px_rgba(0,229,255,0.3)]"
            : "bg-background-secondary border-border"
        )}
      >
        <motion.span
          initial={false}
          animate={{
            x: checked
              ? parseInt(styles.translate.replace("translate-x-", "")) * 4
              : 0,
          }}
          transition={{ type: "spring", stiffness: 500, damping: 30 }}
          className={cn(
            "pointer-events-none inline-flex items-center justify-center rounded-full shadow-lg",
            styles.thumb,
            checked ? "bg-neon-cyan" : "bg-border"
          )}
        >
          {checked ? (
            <Check className="w-3 h-3 text-background" />
          ) : (
            <X className="w-3 h-3 text-foreground/50" />
          )}
        </motion.span>
      </button>

      {(label || description) && (
        <div className="flex flex-col">
          {label && (
            <span className="text-sm font-medium text-foreground">{label}</span>
          )}
          {description && (
            <span className="text-xs text-foreground/60">{description}</span>
          )}
        </div>
      )}
    </label>
  );
}
