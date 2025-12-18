"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Trophy,
  Zap,
  Timer,
  Target,
  Flame,
  Brain,
  Shield,
  Cpu,
  Activity,
  ChevronRight,
  AlertTriangle,
  CheckCircle,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";

// ================
// Game Frame - Wraps all game content
// ================
export function GameFrame({
  children,
  title,
  variant = "cyan",
  className,
}: {
  children: React.ReactNode;
  title?: string;
  variant?: "cyan" | "green" | "purple" | "yellow";
  className?: string;
}) {
  const colorClasses = {
    cyan: "border-neon-cyan/30 shadow-neon-cyan/10",
    green: "border-neon-green/30 shadow-neon-green/10",
    purple: "border-neon-purple/30 shadow-neon-purple/10",
    yellow: "border-neon-yellow/30 shadow-neon-yellow/10",
  };

  const accentColor = {
    cyan: "bg-neon-cyan",
    green: "bg-neon-green",
    purple: "bg-neon-purple",
    yellow: "bg-neon-yellow",
  };

  return (
    <div
      className={cn(
        "relative rounded-xl border-2 bg-background/80 backdrop-blur-sm overflow-hidden",
        colorClasses[variant],
        className
      )}
    >
      {/* Tech corner accents */}
      <div className="absolute top-0 left-0 w-8 h-8 border-l-2 border-t-2 border-current opacity-50" />
      <div className="absolute top-0 right-0 w-8 h-8 border-r-2 border-t-2 border-current opacity-50" />
      <div className="absolute bottom-0 left-0 w-8 h-8 border-l-2 border-b-2 border-current opacity-50" />
      <div className="absolute bottom-0 right-0 w-8 h-8 border-r-2 border-b-2 border-current opacity-50" />

      {/* Animated scan line */}
      <motion.div
        className={cn(
          "absolute top-0 left-0 right-0 h-[2px] opacity-30",
          accentColor[variant]
        )}
        animate={{ top: ["0%", "100%", "0%"] }}
        transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
      />

      {/* Title bar */}
      {title && (
        <div className="flex items-center justify-between px-4 py-2 border-b border-current/20 bg-black/20">
          <div className="flex items-center gap-2">
            <motion.div
              className={cn("w-2 h-2 rounded-full", accentColor[variant])}
              animate={{ opacity: [1, 0.3, 1] }}
              transition={{ duration: 1.5, repeat: Infinity }}
            />
            <span className="text-xs font-mono text-foreground/60 tracking-widest uppercase">
              {title}
            </span>
          </div>
          <div className="flex items-center gap-1">
            {[1, 2, 3].map((i) => (
              <motion.div
                key={i}
                className="w-1.5 h-1.5 rounded-full bg-foreground/30"
                animate={{ opacity: [0.3, 1, 0.3] }}
                transition={{ duration: 1, delay: i * 0.2, repeat: Infinity }}
              />
            ))}
          </div>
        </div>
      )}

      <div className="relative z-10">{children}</div>
    </div>
  );
}

// ================
// Game Stats Display
// ================
interface StatItemProps {
  icon: React.ElementType;
  label: string;
  value: number | string;
  color?: "cyan" | "green" | "yellow" | "red" | "purple";
  animate?: boolean;
}

export function GameStat({
  icon: Icon,
  label,
  value,
  color = "cyan",
  animate = false,
}: StatItemProps) {
  const colorClasses = {
    cyan: "text-neon-cyan border-neon-cyan/30 bg-neon-cyan/5",
    green: "text-neon-green border-neon-green/30 bg-neon-green/5",
    yellow: "text-neon-yellow border-neon-yellow/30 bg-neon-yellow/5",
    red: "text-neon-red border-neon-red/30 bg-neon-red/5",
    purple: "text-neon-purple border-neon-purple/30 bg-neon-purple/5",
  };

  return (
    <motion.div
      className={cn(
        "flex items-center gap-3 px-4 py-3 rounded-lg border",
        colorClasses[color]
      )}
      animate={animate ? { scale: [1, 1.05, 1] } : {}}
      transition={{ duration: 0.3 }}
    >
      <div className="p-2 rounded-lg bg-black/30">
        <Icon className="w-5 h-5" />
      </div>
      <div>
        <p className="text-xs uppercase tracking-wider opacity-60">{label}</p>
        <p className="text-xl font-bold font-mono">{value}</p>
      </div>
    </motion.div>
  );
}

// ================
// Cyber Timer Component
// ================
export function CyberTimer({
  timeRemaining,
  totalTime,
  isPaused = false,
  showWarning = true,
}: {
  timeRemaining: number;
  totalTime: number;
  isPaused?: boolean;
  showWarning?: boolean;
}) {
  const percentage = (timeRemaining / totalTime) * 100;
  const isWarning = showWarning && percentage < 20;
  const isCritical = showWarning && percentage < 10;

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs
      .toString()
      .padStart(2, "0")}`;
  };

  return (
    <motion.div
      className={cn(
        "relative p-4 rounded-xl border-2 bg-black/30 backdrop-blur-sm overflow-hidden",
        isCritical
          ? "border-neon-red/50"
          : isWarning
          ? "border-neon-yellow/50"
          : "border-neon-cyan/30"
      )}
      animate={isCritical ? { scale: [1, 1.02, 1] } : {}}
      transition={{ duration: 0.5, repeat: isCritical ? Infinity : 0 }}
    >
      {/* Progress bar background */}
      <div className="absolute inset-0 bg-black/50" />

      {/* Animated progress fill */}
      <motion.div
        className={cn(
          "absolute inset-y-0 left-0",
          isCritical
            ? "bg-neon-red/20"
            : isWarning
            ? "bg-neon-yellow/20"
            : "bg-neon-cyan/20"
        )}
        initial={{ width: "100%" }}
        animate={{ width: `${percentage}%` }}
        transition={{ duration: 0.3 }}
      />

      {/* Content */}
      <div className="relative z-10 flex items-center gap-4">
        <motion.div
          animate={!isPaused ? { rotate: 360 } : {}}
          transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
        >
          <Timer
            className={cn(
              "w-8 h-8",
              isCritical
                ? "text-neon-red"
                : isWarning
                ? "text-neon-yellow"
                : "text-neon-cyan"
            )}
          />
        </motion.div>

        <div className="flex-1">
          <p className="text-xs uppercase tracking-wider text-foreground/50">
            Time Remaining
          </p>
          <motion.p
            className={cn(
              "text-3xl font-bold font-mono",
              isCritical
                ? "text-neon-red"
                : isWarning
                ? "text-neon-yellow"
                : "text-neon-cyan"
            )}
            animate={isCritical ? { opacity: [1, 0.5, 1] } : {}}
            transition={{ duration: 0.5, repeat: Infinity }}
          >
            {formatTime(timeRemaining)}
          </motion.p>
        </div>

        {isPaused && (
          <motion.div
            className="px-3 py-1 rounded bg-neon-yellow/20 border border-neon-yellow/50"
            animate={{ opacity: [1, 0.5, 1] }}
            transition={{ duration: 1, repeat: Infinity }}
          >
            <span className="text-xs font-mono text-neon-yellow">PAUSED</span>
          </motion.div>
        )}
      </div>

      {/* Scan line effect */}
      <motion.div
        className="absolute inset-x-0 h-[1px] bg-white/10"
        animate={{ top: ["0%", "100%"] }}
        transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
      />
    </motion.div>
  );
}

// ================
// Score Display with Animation
// ================
export function ScoreDisplay({
  score,
  label = "SCORE",
  color = "cyan",
  size = "normal",
}: {
  score: number;
  label?: string;
  color?: "cyan" | "green" | "yellow" | "purple";
  size?: "normal" | "large";
}) {
  const [displayScore, setDisplayScore] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);

  useEffect(() => {
    if (score !== displayScore) {
      setIsAnimating(true);
      const duration = 500;
      const startScore = displayScore;
      const diff = score - startScore;
      const startTime = Date.now();

      const animate = () => {
        const elapsed = Date.now() - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3); // Ease out cubic

        setDisplayScore(Math.round(startScore + diff * eased));

        if (progress < 1) {
          requestAnimationFrame(animate);
        } else {
          setIsAnimating(false);
        }
      };

      requestAnimationFrame(animate);
    }
  }, [score, displayScore]);

  const colorClasses = {
    cyan: "text-neon-cyan border-neon-cyan",
    green: "text-neon-green border-neon-green",
    yellow: "text-neon-yellow border-neon-yellow",
    purple: "text-neon-purple border-neon-purple",
  };

  const bgClasses = {
    cyan: "bg-neon-cyan/10",
    green: "bg-neon-green/10",
    yellow: "bg-neon-yellow/10",
    purple: "bg-neon-purple/10",
  };

  return (
    <motion.div
      className={cn(
        "relative rounded-xl border-2 overflow-hidden",
        colorClasses[color],
        bgClasses[color]
      )}
      animate={isAnimating ? { scale: [1, 1.05, 1] } : {}}
      transition={{ duration: 0.2 }}
    >
      {/* Tech pattern overlay */}
      <div className="absolute inset-0 opacity-5">
        <svg className="w-full h-full">
          <pattern
            id="scoreGrid"
            x="0"
            y="0"
            width="20"
            height="20"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 20 0 L 0 0 0 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="0.5"
            />
          </pattern>
          <rect width="100%" height="100%" fill="url(#scoreGrid)" />
        </svg>
      </div>

      <div
        className={cn(
          "relative z-10 text-center",
          size === "large" ? "p-6" : "p-4"
        )}
      >
        <p className="text-xs font-mono uppercase tracking-widest opacity-60 mb-1">
          {label}
        </p>
        <motion.p
          className={cn(
            "font-bold font-mono",
            size === "large" ? "text-5xl" : "text-3xl"
          )}
          animate={
            isAnimating
              ? {
                  textShadow: [
                    "0 0 20px currentColor",
                    "0 0 40px currentColor",
                    "0 0 20px currentColor",
                  ],
                }
              : {}
          }
        >
          {displayScore.toLocaleString()}
        </motion.p>
      </div>

      {/* Glow effect */}
      {isAnimating && (
        <motion.div
          className="absolute inset-0 bg-current opacity-10"
          initial={{ opacity: 0.3 }}
          animate={{ opacity: 0 }}
          transition={{ duration: 0.5 }}
        />
      )}
    </motion.div>
  );
}

// ================
// Streak Counter
// ================
export function StreakCounter({
  streak,
  bestStreak,
}: {
  streak: number;
  bestStreak: number;
}) {
  const isOnFire = streak >= 3;

  return (
    <div className="flex items-center gap-4">
      <motion.div
        className={cn(
          "flex items-center gap-2 px-4 py-2 rounded-lg border",
          isOnFire
            ? "bg-neon-orange/10 border-neon-orange/50 text-neon-orange"
            : "bg-foreground/5 border-foreground/20 text-foreground/60"
        )}
        animate={isOnFire ? { scale: [1, 1.1, 1] } : {}}
        transition={{ duration: 0.5, repeat: isOnFire ? Infinity : 0 }}
      >
        <motion.div
          animate={isOnFire ? { rotate: [0, -10, 10, 0] } : {}}
          transition={{ duration: 0.3, repeat: Infinity }}
        >
          <Flame className="w-5 h-5" />
        </motion.div>
        <span className="font-mono font-bold text-xl">{streak}</span>
        {isOnFire && (
          <motion.span
            className="text-xs uppercase"
            animate={{ opacity: [1, 0.5, 1] }}
            transition={{ duration: 0.5, repeat: Infinity }}
          >
            COMBO!
          </motion.span>
        )}
      </motion.div>

      {bestStreak > 0 && (
        <div className="flex items-center gap-1 text-xs text-foreground/40">
          <Trophy className="w-4 h-4 text-neon-yellow" />
          <span>Best: {bestStreak}</span>
        </div>
      )}
    </div>
  );
}

// ================
// Answer Feedback Animation
// ================
export function AnswerFeedback({
  isCorrect,
  show,
}: {
  isCorrect: boolean;
  show: boolean;
}) {
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="fixed inset-0 flex items-center justify-center pointer-events-none z-50"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            className={cn(
              "flex items-center gap-4 px-8 py-6 rounded-2xl border-2",
              isCorrect
                ? "bg-neon-green/20 border-neon-green text-neon-green"
                : "bg-neon-red/20 border-neon-red text-neon-red"
            )}
            initial={{ scale: 0.5, y: 20 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.8, y: -20, opacity: 0 }}
          >
            {isCorrect ? (
              <>
                <CheckCircle className="w-12 h-12" />
                <div>
                  <p className="text-2xl font-bold">CORRECT!</p>
                  <p className="text-sm opacity-60">Keep it up!</p>
                </div>
              </>
            ) : (
              <>
                <XCircle className="w-12 h-12" />
                <div>
                  <p className="text-2xl font-bold">WRONG!</p>
                  <p className="text-sm opacity-60">Try again!</p>
                </div>
              </>
            )}
          </motion.div>

          {/* Burst effect */}
          {isCorrect && (
            <>
              {[...Array(8)].map((_, i) => (
                <motion.div
                  key={i}
                  className="absolute w-3 h-3 bg-neon-green rounded-full"
                  initial={{ scale: 0 }}
                  animate={{
                    scale: [0, 1, 0],
                    x: Math.cos((i / 8) * Math.PI * 2) * 100,
                    y: Math.sin((i / 8) * Math.PI * 2) * 100,
                    opacity: [1, 0],
                  }}
                  transition={{ duration: 0.5, delay: i * 0.05 }}
                />
              ))}
            </>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ================
// Game Progress Bar
// ================
export function GameProgressBar({
  current,
  total,
  label,
}: {
  current: number;
  total: number;
  label?: string;
}) {
  const percentage = (current / total) * 100;

  return (
    <div className="space-y-2">
      {label && (
        <div className="flex items-center justify-between text-xs">
          <span className="text-foreground/60">{label}</span>
          <span className="font-mono text-neon-cyan">
            {current}/{total}
          </span>
        </div>
      )}
      <div className="h-3 bg-black/30 rounded-full overflow-hidden border border-neon-cyan/20">
        <motion.div
          className="h-full bg-neon-cyan relative"
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 0.3 }}
        >
          {/* Shimmer effect */}
          <motion.div
            className="absolute inset-0 bg-white/20"
            animate={{ x: ["-100%", "200%"] }}
            transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
          />
        </motion.div>
      </div>
    </div>
  );
}

// ================
// Game Action Button
// ================
export function GameActionButton({
  onClick,
  children,
  variant = "primary",
  size = "normal",
  disabled = false,
  loading = false,
  icon: Icon,
}: {
  onClick: () => void;
  children: React.ReactNode;
  variant?: "primary" | "secondary" | "success" | "danger";
  size?: "small" | "normal" | "large";
  disabled?: boolean;
  loading?: boolean;
  icon?: React.ElementType;
}) {
  const variantClasses = {
    primary:
      "bg-neon-cyan/10 border-neon-cyan text-neon-cyan hover:bg-neon-cyan/20",
    secondary:
      "bg-foreground/5 border-foreground/30 text-foreground/70 hover:bg-foreground/10",
    success:
      "bg-neon-green/10 border-neon-green text-neon-green hover:bg-neon-green/20",
    danger: "bg-neon-red/10 border-neon-red text-neon-red hover:bg-neon-red/20",
  };

  const sizeClasses = {
    small: "px-3 py-1.5 text-sm",
    normal: "px-5 py-2.5",
    large: "px-8 py-4 text-lg",
  };

  return (
    <motion.button
      onClick={onClick}
      disabled={disabled || loading}
      className={cn(
        "relative font-mono font-bold rounded-lg border-2 transition-all overflow-hidden",
        "disabled:opacity-50 disabled:cursor-not-allowed",
        variantClasses[variant],
        sizeClasses[size]
      )}
      whileHover={{ scale: disabled ? 1 : 1.02 }}
      whileTap={{ scale: disabled ? 1 : 0.98 }}
    >
      {/* Hover glow effect */}
      <motion.div
        className="absolute inset-0 opacity-0"
        whileHover={{ opacity: 0.1 }}
        style={{ background: "currentColor" }}
      />

      <span className="relative z-10 flex items-center justify-center gap-2">
        {loading ? (
          <motion.div
            className="w-5 h-5 border-2 border-current border-t-transparent rounded-full"
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          />
        ) : (
          Icon && <Icon className="w-5 h-5" />
        )}
        {children}
      </span>
    </motion.button>
  );
}

// ================
// Option Button for Quiz Games
// ================
export function OptionButton({
  value,
  selected,
  correct,
  incorrect,
  onClick,
  disabled,
}: {
  value: string | number;
  selected?: boolean;
  correct?: boolean;
  incorrect?: boolean;
  onClick: () => void;
  disabled?: boolean;
}) {
  let stateClasses =
    "bg-black/30 border-foreground/20 text-foreground hover:bg-neon-cyan/10 hover:border-neon-cyan/50";

  if (correct) {
    stateClasses = "bg-neon-green/20 border-neon-green text-neon-green";
  } else if (incorrect) {
    stateClasses = "bg-neon-red/20 border-neon-red text-neon-red";
  } else if (selected) {
    stateClasses = "bg-neon-cyan/20 border-neon-cyan text-neon-cyan";
  }

  return (
    <motion.button
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "relative w-full p-4 rounded-xl border-2 font-mono text-2xl font-bold transition-all",
        "disabled:cursor-not-allowed",
        stateClasses
      )}
      whileHover={{ scale: disabled ? 1 : 1.02 }}
      whileTap={{ scale: disabled ? 1 : 0.98 }}
      animate={
        correct
          ? { scale: [1, 1.1, 1] }
          : incorrect
          ? { x: [0, -5, 5, -5, 5, 0] }
          : {}
      }
      transition={{ duration: 0.3 }}
    >
      {/* Corner accents */}
      <div className="absolute top-0 left-0 w-3 h-3 border-l border-t border-current opacity-50" />
      <div className="absolute top-0 right-0 w-3 h-3 border-r border-t border-current opacity-50" />
      <div className="absolute bottom-0 left-0 w-3 h-3 border-l border-b border-current opacity-50" />
      <div className="absolute bottom-0 right-0 w-3 h-3 border-r border-b border-current opacity-50" />

      {value}

      {correct && (
        <motion.div
          className="absolute right-3 top-1/2 -translate-y-1/2"
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
        >
          <CheckCircle className="w-6 h-6" />
        </motion.div>
      )}
      {incorrect && (
        <motion.div
          className="absolute right-3 top-1/2 -translate-y-1/2"
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
        >
          <XCircle className="w-6 h-6" />
        </motion.div>
      )}
    </motion.button>
  );
}

// ================
// Game Header with Status
// ================
export function GameHeader({
  title,
  subtitle,
  status,
}: {
  title: string;
  subtitle?: string;
  status?: "idle" | "playing" | "paused" | "complete";
}) {
  const statusConfig = {
    idle: { label: "READY", color: "text-neon-yellow", bg: "bg-neon-yellow" },
    playing: { label: "ACTIVE", color: "text-neon-green", bg: "bg-neon-green" },
    paused: {
      label: "PAUSED",
      color: "text-neon-orange",
      bg: "bg-neon-orange",
    },
    complete: {
      label: "COMPLETE",
      color: "text-neon-cyan",
      bg: "bg-neon-cyan",
    },
  };

  const currentStatus = status ? statusConfig[status] : null;

  return (
    <div className="flex items-center justify-between mb-6 pb-4 border-b border-foreground/10">
      <div className="flex items-center gap-4">
        <div className="p-3 rounded-lg bg-neon-cyan/10 border border-neon-cyan/30">
          <Brain className="w-6 h-6 text-neon-cyan" />
        </div>
        <div>
          <h1 className="text-2xl font-bold font-[family-name:var(--font-orbitron)] text-neon-cyan">
            {title}
          </h1>
          {subtitle && <p className="text-sm text-foreground/50">{subtitle}</p>}
        </div>
      </div>

      {currentStatus && (
        <div className="flex items-center gap-2 px-4 py-2 rounded-lg bg-black/30 border border-foreground/10">
          <motion.div
            className={cn("w-2 h-2 rounded-full", currentStatus.bg)}
            animate={{ opacity: [1, 0.3, 1] }}
            transition={{ duration: 1.5, repeat: Infinity }}
          />
          <span className={cn("text-xs font-mono", currentStatus.color)}>
            {currentStatus.label}
          </span>
        </div>
      )}
    </div>
  );
}
