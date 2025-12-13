"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

interface GlitchTextProps {
  text: string;
  className?: string;
  as?: "h1" | "h2" | "h3" | "h4" | "p" | "span";
  glitchOnHover?: boolean;
  animate?: boolean;
}

export function GlitchText({
  text,
  className,
  as: Component = "span",
  glitchOnHover = false,
  animate = false,
}: GlitchTextProps) {
  const [isGlitching, setIsGlitching] = React.useState(animate);

  React.useEffect(() => {
    if (animate) {
      const interval = setInterval(() => {
        setIsGlitching(true);
        setTimeout(() => setIsGlitching(false), 300);
      }, 5000);
      return () => clearInterval(interval);
    }
  }, [animate]);

  return (
    <Component
      className={cn(
        "font-[family-name:var(--font-orbitron)] relative inline-block",
        isGlitching && "glitch-text",
        glitchOnHover && "hover:glitch-text",
        className
      )}
      data-text={text}
      onMouseEnter={() => glitchOnHover && setIsGlitching(true)}
      onMouseLeave={() => glitchOnHover && setIsGlitching(false)}
    >
      {text}
    </Component>
  );
}

interface TypewriterTextProps {
  text: string;
  className?: string;
  speed?: number;
  onComplete?: () => void;
}

export function TypewriterText({
  text,
  className,
  speed = 50,
  onComplete,
}: TypewriterTextProps) {
  const [displayedText, setDisplayedText] = React.useState("");
  const [currentIndex, setCurrentIndex] = React.useState(0);

  React.useEffect(() => {
    if (currentIndex < text.length) {
      const timeout = setTimeout(() => {
        setDisplayedText((prev) => prev + text[currentIndex]);
        setCurrentIndex((prev) => prev + 1);
      }, speed);
      return () => clearTimeout(timeout);
    } else if (onComplete) {
      onComplete();
    }
  }, [currentIndex, text, speed, onComplete]);

  return (
    <span className={cn("font-[family-name:var(--font-jetbrains)]", className)}>
      {displayedText}
      <span className="animate-pulse text-neon-cyan">|</span>
    </span>
  );
}

interface AnimatedCounterProps {
  value: number;
  className?: string;
  duration?: number;
}

export function AnimatedCounter({
  value,
  className,
  duration = 1,
}: AnimatedCounterProps) {
  const [displayValue, setDisplayValue] = React.useState(0);

  React.useEffect(() => {
    const startTime = Date.now();
    const startValue = displayValue;
    const diff = value - startValue;

    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / (duration * 1000), 1);
      const easeProgress = 1 - Math.pow(1 - progress, 3); // Ease out cubic
      setDisplayValue(Math.round(startValue + diff * easeProgress));

      if (progress < 1) {
        requestAnimationFrame(animate);
      }
    };

    requestAnimationFrame(animate);
  }, [value, duration]);

  return (
    <motion.span
      key={value}
      initial={{ scale: 1.2, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className={cn(
        "font-[family-name:var(--font-orbitron)] tabular-nums",
        className
      )}
    >
      {displayValue}
    </motion.span>
  );
}
