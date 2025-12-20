"use client";

import React from "react";
import { cn, formatTime } from "@/lib/utils";
import { motion } from "framer-motion";

interface TimerProps {
  seconds: number;
  maxSeconds?: number;
  size?: "sm" | "md" | "lg" | "xl";
  showProgress?: boolean;
  variant?: "default" | "danger" | "warning";
  hidden?: boolean;
  className?: string;
}

const sizeStyles = {
  sm: "text-2xl",
  md: "text-4xl",
  lg: "text-6xl",
  xl: "text-8xl",
};

export function Timer({
  seconds,
  maxSeconds,
  size = "md",
  showProgress = true,
  variant = "default",
  hidden = false,
  className,
}: TimerProps) {
  const progress = maxSeconds ? (seconds / maxSeconds) * 100 : 100;

  const getVariant = () => {
    if (variant !== "default") return variant;
    if (maxSeconds) {
      if (progress <= 20) return "danger";
      if (progress <= 40) return "warning";
    }
    return "default";
  };

  const currentVariant = getVariant();

  const colorStyles = {
    default: "text-neon-cyan",
    warning: "text-neon-yellow",
    danger: "text-neon-red animate-pulse",
  };

  const glowStyles = {
    default: "text-glow-cyan",
    warning: "[text-shadow:0_0_10px_#FFFF00,0_0_20px_rgba(255,255,0,0.5)]",
    danger: "text-glow-red",
  };

  if (hidden) {
    return (
      <div className={cn("flex flex-col items-center gap-4", className)}>
        <div
          className={cn(
            "font-[family-name:var(--font-orbitron)] tabular-nums tracking-wider",
            sizeStyles[size],
            "text-border/50"
          )}
        >
          --:--
        </div>
        <p className="text-xs text-foreground/50">Timer Hidden</p>
      </div>
    );
  }

  return (
    <div className={cn("flex flex-col items-center gap-4", className)}>
      <motion.div
        key={seconds}
        initial={{ scale: seconds <= 10 ? 1.1 : 1 }}
        animate={{ scale: 1 }}
        transition={{ duration: 0.1 }}
        className={cn(
          "font-[family-name:var(--font-orbitron)] tabular-nums tracking-wider",
          sizeStyles[size],
          colorStyles[currentVariant],
          glowStyles[currentVariant]
        )}
      >
        {formatTime(seconds)}
      </motion.div>

      {showProgress && maxSeconds && (
        <div className="w-full max-w-xs h-2 bg-background-secondary rounded-full overflow-hidden border border-border">
          <motion.div
            initial={{ width: "100%" }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.5 }}
            className={cn(
              "h-full rounded-full transition-colors duration-300",
              currentVariant === "danger" && "bg-neon-red",
              currentVariant === "warning" && "bg-neon-yellow",
              currentVariant === "default" && "bg-neon-cyan"
            )}
          />
        </div>
      )}
    </div>
  );
}

interface BigTimerProps {
  initialTime: number; // Initial time in seconds
  autoStart?: boolean;
  isRunning?: boolean; // External control for running state
  onTimeChange?: (time: number) => void;
  onComplete?: () => void;
  variant?: "cyan" | "green" | "red" | "yellow" | "orange" | "purple";
  size?: "sm" | "md" | "lg";
  className?: string;
}

const bigTimerSizes = {
  sm: "text-4xl md:text-5xl",
  md: "text-6xl md:text-7xl",
  lg: "text-8xl md:text-9xl",
};

const bigTimerColors = {
  cyan: "text-neon-cyan text-glow-cyan",
  green: "text-neon-green text-glow-green",
  red: "text-neon-red text-glow-red",
  yellow: "text-neon-yellow",
  orange: "text-neon-orange",
  purple: "text-neon-purple text-glow-purple",
};

export function BigTimer({
  initialTime,
  autoStart = false,
  isRunning: externalIsRunning,
  onTimeChange,
  onComplete,
  variant = "cyan",
  size = "lg",
  className,
}: BigTimerProps) {
  const [seconds, setSeconds] = React.useState(initialTime);
  const [internalIsRunning, setInternalIsRunning] = React.useState(autoStart);

  // Use external isRunning if provided, otherwise use internal state
  const isRunning =
    externalIsRunning !== undefined ? externalIsRunning : internalIsRunning;

  // Memoize callbacks to prevent unnecessary re-renders
  const memoizedOnTimeChange = React.useCallback(
    (newTime: number) => {
      onTimeChange?.(newTime);
    },
    [onTimeChange]
  );

  const memoizedOnComplete = React.useCallback(() => {
    onComplete?.();
  }, [onComplete]);

  React.useEffect(() => {
    setSeconds(initialTime);
  }, [initialTime]);

  React.useEffect(() => {
    if (!isRunning) return;

    const interval = setInterval(() => {
      setSeconds((prev) => {
        const newTime = Math.max(0, prev - 1);
        memoizedOnTimeChange(newTime);
        if (newTime === 0) {
          setInternalIsRunning(false);
          memoizedOnComplete();
        }
        return newTime;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isRunning, memoizedOnTimeChange, memoizedOnComplete]);

  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  const sizeClass = bigTimerSizes[size];
  const colorClass = bigTimerColors[variant];
  const colonSize =
    size === "lg"
      ? "text-6xl md:text-7xl"
      : size === "md"
      ? "text-4xl md:text-5xl"
      : "text-2xl md:text-3xl";

  return (
    <div
      className={cn("flex flex-col items-center gap-4 min-w-fit", className)}
    >
      <div
        className={cn(
          "flex items-center gap-2 font-[family-name:var(--font-orbitron)]",
          colorClass
        )}
      >
        <div className="flex flex-col items-center min-w-[60px]">
          <span className={cn(sizeClass, "tabular-nums w-full text-center")}>
            {hours.toString().padStart(2, "0")}
          </span>
          <span className="text-xs text-foreground/50 uppercase tracking-widest whitespace-nowrap">
            Hours
          </span>
        </div>
        <span className={cn(colonSize, "animate-pulse")}>:</span>
        <div className="flex flex-col items-center min-w-[80px]">
          <span className={cn(sizeClass, "tabular-nums w-full text-center")}>
            {minutes.toString().padStart(2, "0")}
          </span>
          <span className="text-xs text-foreground/50 uppercase tracking-widest whitespace-nowrap">
            Minutes
          </span>
        </div>
        <span className={cn(colonSize, "animate-pulse")}>:</span>
        <div className="flex flex-col items-center min-w-[80px]">
          <span className={cn(sizeClass, "tabular-nums w-full text-center")}>
            {secs.toString().padStart(2, "0")}
          </span>
          <span className="text-xs text-foreground/50 uppercase tracking-widest whitespace-nowrap">
            Seconds
          </span>
        </div>
      </div>

      {isRunning && (
        <motion.div
          animate={{ opacity: [1, 0.5, 1] }}
          transition={{ duration: 1, repeat: Infinity }}
          className="flex items-center gap-2 text-neon-green"
        >
          <div className="w-3 h-3 rounded-full bg-neon-green animate-pulse" />
          <span className="text-sm uppercase tracking-widest">Running</span>
        </motion.div>
      )}
    </div>
  );
}
