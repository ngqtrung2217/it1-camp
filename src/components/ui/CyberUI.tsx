"use client";

import React from "react";
import { motion } from "framer-motion";
import {
  TechGrid,
  DataStream,
  Vignette,
  CornerDecorations,
  CircuitPattern,
  HexGrid,
} from "./TechEffects";

// ================
// Game Background Wrapper
// ================
export function GameBackground({
  children,
  variant = "default",
  showGrid = true,
  showDataStream = true,
  showCircuit = false,
  showHex = false,
}: {
  children: React.ReactNode;
  variant?: "default" | "matrix" | "cyber" | "minimal";
  showGrid?: boolean;
  showDataStream?: boolean;
  showCircuit?: boolean;
  showHex?: boolean;
}) {
  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* Background Effects */}
      <div className="fixed inset-0 pointer-events-none">
        {showGrid && <TechGrid />}
        {showDataStream && <DataStream count={8} />}
        {showCircuit && <CircuitPattern />}
        {showHex && <HexGrid />}
        <Vignette />
      </div>

      {/* Animated corner brackets */}
      <CornerDecorations />

      {/* Subtle animated lines */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <motion.div
          className="absolute top-0 left-0 right-0 h-[1px] bg-neon-cyan/20"
          animate={{ scaleX: [0, 1, 0], x: ["0%", "0%", "100%"] }}
          transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
        />
        <motion.div
          className="absolute bottom-0 left-0 right-0 h-[1px] bg-neon-cyan/20"
          animate={{ scaleX: [0, 1, 0], x: ["100%", "0%", "0%"] }}
          transition={{
            duration: 4,
            repeat: Infinity,
            ease: "linear",
            delay: 2,
          }}
        />
      </div>

      {/* Content */}
      <div className="relative z-10">{children}</div>
    </div>
  );
}

// ================
// Cyber Panel - A styled container with tech aesthetics
// ================
export function CyberPanel({
  children,
  title,
  status,
  className,
  glowColor = "cyan",
}: {
  children: React.ReactNode;
  title?: string;
  status?: string;
  className?: string;
  glowColor?: "cyan" | "green" | "purple" | "yellow" | "red";
}) {
  const glowClasses = {
    cyan: "border-neon-cyan/30 shadow-[0_0_20px_rgba(0,229,255,0.1)]",
    green: "border-neon-green/30 shadow-[0_0_20px_rgba(57,255,20,0.1)]",
    purple: "border-neon-purple/30 shadow-[0_0_20px_rgba(191,64,191,0.1)]",
    yellow: "border-neon-yellow/30 shadow-[0_0_20px_rgba(255,215,0,0.1)]",
    red: "border-neon-red/30 shadow-[0_0_20px_rgba(255,0,0,0.1)]",
  };

  const dotColor = {
    cyan: "bg-neon-cyan",
    green: "bg-neon-green",
    purple: "bg-neon-purple",
    yellow: "bg-neon-yellow",
    red: "bg-neon-red",
  };

  return (
    <div className={`relative ${className}`}>
      {/* Main panel */}
      <div
        className={`
        relative rounded-lg border bg-background/80 backdrop-blur-sm overflow-hidden
        ${glowClasses[glowColor]}
      `}
      >
        {/* Corner accents */}
        <div className="absolute top-0 left-0 w-6 h-6 border-l-2 border-t-2 border-current" />
        <div className="absolute top-0 right-0 w-6 h-6 border-r-2 border-t-2 border-current" />
        <div className="absolute bottom-0 left-0 w-6 h-6 border-l-2 border-b-2 border-current" />
        <div className="absolute bottom-0 right-0 w-6 h-6 border-r-2 border-b-2 border-current" />

        {/* Header bar */}
        {(title || status) && (
          <div className="flex items-center justify-between px-4 py-2 border-b border-current/20 bg-black/30">
            <div className="flex items-center gap-2">
              <motion.div
                className={`w-2 h-2 rounded-full ${dotColor[glowColor]}`}
                animate={{ opacity: [1, 0.3, 1] }}
                transition={{ duration: 1.5, repeat: Infinity }}
              />
              {title && (
                <span className="text-xs font-mono uppercase tracking-widest text-foreground/60">
                  {title}
                </span>
              )}
            </div>
            {status && (
              <span className="text-xs font-mono text-foreground/40">
                {status}
              </span>
            )}
          </div>
        )}

        {/* Content */}
        <div className="relative">{children}</div>

        {/* Scan line effect */}
        <motion.div
          className={`absolute left-0 right-0 h-[1px] ${dotColor[glowColor]} opacity-10`}
          animate={{ top: ["0%", "100%"] }}
          transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
        />
      </div>
    </div>
  );
}

// ================
// Holographic Display
// ================
export function HolographicDisplay({
  children,
  label,
}: {
  children: React.ReactNode;
  label?: string;
}) {
  return (
    <div className="relative">
      {/* Glow behind */}
      <div className="absolute inset-0 bg-neon-cyan/5 blur-xl rounded-full" />

      {/* Main display */}
      <div className="relative p-6 rounded-xl border-2 border-neon-cyan/30 bg-black/40 backdrop-blur-md">
        {/* Hologram lines */}
        <div className="absolute inset-0 overflow-hidden rounded-xl">
          {[...Array(10)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute inset-x-0 h-[1px] bg-neon-cyan/10"
              style={{ top: `${i * 10}%` }}
              animate={{
                opacity: [0.1, 0.3, 0.1],
                scaleX: [0.8, 1, 0.8],
              }}
              transition={{
                duration: 2,
                delay: i * 0.1,
                repeat: Infinity,
              }}
            />
          ))}
        </div>

        {/* Content */}
        <div className="relative z-10">
          {label && (
            <p className="text-xs font-mono uppercase tracking-widest text-neon-cyan/60 mb-2">
              {label}
            </p>
          )}
          {children}
        </div>

        {/* Corner decorations */}
        <svg className="absolute top-2 left-2 w-4 h-4 text-neon-cyan/50">
          <path
            d="M0 4 L0 0 L4 0"
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
          />
        </svg>
        <svg className="absolute top-2 right-2 w-4 h-4 text-neon-cyan/50">
          <path
            d="M0 0 L4 0 L4 4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
          />
        </svg>
        <svg className="absolute bottom-2 left-2 w-4 h-4 text-neon-cyan/50">
          <path
            d="M0 0 L0 4 L4 4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
          />
        </svg>
        <svg className="absolute bottom-2 right-2 w-4 h-4 text-neon-cyan/50">
          <path
            d="M4 0 L4 4 L0 4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
          />
        </svg>
      </div>
    </div>
  );
}

// ================
// Animated Tech Orb
// ================
export function TechOrb({
  size = 200,
  color = "cyan",
  pulseSpeed = 2,
}: {
  size?: number;
  color?: "cyan" | "green" | "purple";
  pulseSpeed?: number;
}) {
  const colorClasses = {
    cyan: "from-neon-cyan/20 to-transparent border-neon-cyan/30",
    green: "from-neon-green/20 to-transparent border-neon-green/30",
    purple: "from-neon-purple/20 to-transparent border-neon-purple/30",
  };

  return (
    <div className="relative" style={{ width: size, height: size }}>
      {/* Outer pulse rings */}
      {[0, 1, 2].map((i) => (
        <motion.div
          key={i}
          className={`absolute inset-0 rounded-full border ${
            colorClasses[color].split(" ")[1]
          }`}
          animate={{
            scale: [1, 1.5 + i * 0.2],
            opacity: [0.5, 0],
          }}
          transition={{
            duration: pulseSpeed,
            delay: i * (pulseSpeed / 3),
            repeat: Infinity,
            ease: "easeOut",
          }}
        />
      ))}

      {/* Main orb */}
      <div
        className={`
        absolute inset-4 rounded-full 
        bg-gradient-radial ${colorClasses[color]}
        border border-current/20
        flex items-center justify-center
      `}
      >
        {/* Inner glow */}
        <motion.div
          className="w-1/2 h-1/2 rounded-full bg-white/10"
          animate={{
            scale: [0.8, 1, 0.8],
            opacity: [0.3, 0.6, 0.3],
          }}
          transition={{
            duration: pulseSpeed,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
      </div>

      {/* Rotating ring */}
      <motion.div
        className="absolute inset-0"
        animate={{ rotate: 360 }}
        transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
      >
        <svg className="w-full h-full" viewBox="0 0 100 100">
          <circle
            cx="50"
            cy="50"
            r="45"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.5"
            strokeDasharray="10 5"
            className="text-neon-cyan/30"
          />
        </svg>
      </motion.div>
    </div>
  );
}

// ================
// Loading Screen
// ================
export function CyberLoading({ text = "LOADING" }: { text?: string }) {
  return (
    <div className="fixed inset-0 flex items-center justify-center bg-background z-50">
      <TechGrid />
      <Vignette />

      <div className="relative z-10 text-center">
        {/* Loading spinner */}
        <div className="relative w-24 h-24 mx-auto mb-6">
          <motion.div
            className="absolute inset-0 border-2 border-neon-cyan/30 rounded-full"
            animate={{ rotate: 360 }}
            transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
          />
          <motion.div
            className="absolute inset-2 border-2 border-transparent border-t-neon-cyan rounded-full"
            animate={{ rotate: -360 }}
            transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
          />
          <motion.div
            className="absolute inset-4 border border-neon-cyan/20 rounded-full"
            animate={{ scale: [1, 1.1, 1] }}
            transition={{ duration: 1, repeat: Infinity }}
          />
        </div>

        {/* Loading text */}
        <motion.p
          className="text-neon-cyan font-mono tracking-[0.5em] text-sm"
          animate={{ opacity: [1, 0.5, 1] }}
          transition={{ duration: 1.5, repeat: Infinity }}
        >
          {text}
        </motion.p>

        {/* Progress dots */}
        <div className="flex justify-center gap-2 mt-4">
          {[0, 1, 2].map((i) => (
            <motion.div
              key={i}
              className="w-2 h-2 rounded-full bg-neon-cyan"
              animate={{ opacity: [0.2, 1, 0.2] }}
              transition={{
                duration: 1,
                delay: i * 0.2,
                repeat: Infinity,
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
