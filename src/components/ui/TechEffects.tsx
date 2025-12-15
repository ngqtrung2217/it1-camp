"use client";

import React, { useEffect, useRef } from "react";
import { motion } from "framer-motion";

// ================
// Matrix Rain Effect
// ================
export function MatrixRain({ opacity = 0.3 }: { opacity?: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const chars = "01アイウエオカキクケコサシスセソタチツテト";
    const fontSize = 14;
    const columns = Math.floor(canvas.width / fontSize);
    const drops: number[] = Array(columns).fill(1);

    const draw = () => {
      ctx.fillStyle = "rgba(0, 0, 0, 0.05)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.fillStyle = "rgba(0, 229, 255, 0.3)";
      ctx.font = `${fontSize}px monospace`;

      for (let i = 0; i < drops.length; i++) {
        const text = chars[Math.floor(Math.random() * chars.length)];
        ctx.fillText(text, i * fontSize, drops[i] * fontSize);

        if (drops[i] * fontSize > canvas.height && Math.random() > 0.975) {
          drops[i] = 0;
        }
        drops[i]++;
      }
    };

    const interval = setInterval(draw, 50);

    const handleResize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", handleResize);

    return () => {
      clearInterval(interval);
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none"
      style={{ opacity }}
    />
  );
}

// ================
// Scan Line Effect
// ================
export function ScanLines() {
  return (
    <div className="fixed inset-0 pointer-events-none z-10">
      <div
        className="absolute inset-0 opacity-[0.02]"
        style={{
          backgroundImage:
            "repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0, 229, 255, 0.1) 2px, rgba(0, 229, 255, 0.1) 4px)",
        }}
      />
      <motion.div
        className="absolute inset-x-0 h-[2px] bg-neon-cyan/20"
        animate={{
          top: ["0%", "100%"],
        }}
        transition={{
          duration: 4,
          repeat: Infinity,
          ease: "linear",
        }}
      />
    </div>
  );
}

// ================
// Circuit Pattern
// ================
export function CircuitPattern() {
  return (
    <div className="fixed inset-0 pointer-events-none opacity-[0.03]">
      <svg className="w-full h-full">
        <defs>
          <pattern
            id="circuit"
            x="0"
            y="0"
            width="100"
            height="100"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M10 10 h30 v30 h20 v-20 h30"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
              className="text-neon-cyan"
            />
            <path
              d="M70 70 h20 v-30 h-40 v20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
              className="text-neon-cyan"
            />
            <circle cx="10" cy="10" r="3" className="fill-neon-cyan" />
            <circle cx="70" cy="70" r="3" className="fill-neon-cyan" />
            <circle cx="40" cy="40" r="2" className="fill-neon-cyan" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#circuit)" />
      </svg>
    </div>
  );
}

// ================
// Grid Background
// ================
export function TechGrid() {
  return (
    <div className="fixed inset-0 pointer-events-none">
      <div
        className="absolute inset-0 opacity-[0.05]"
        style={{
          backgroundImage: `
            linear-gradient(rgba(0, 229, 255, 0.5) 1px, transparent 1px),
            linear-gradient(90deg, rgba(0, 229, 255, 0.5) 1px, transparent 1px)
          `,
          backgroundSize: "50px 50px",
        }}
      />
    </div>
  );
}

// ================
// Hex Grid
// ================
export function HexGrid() {
  return (
    <div className="fixed inset-0 pointer-events-none opacity-[0.03]">
      <svg className="w-full h-full">
        <defs>
          <pattern
            id="hexagon"
            x="0"
            y="0"
            width="56"
            height="100"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M28,0 L56,15 L56,45 L28,60 L0,45 L0,15 Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
              className="text-neon-cyan"
            />
            <path
              d="M28,60 L56,75 L56,100 L28,115 L0,100 L0,75 Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
              className="text-neon-cyan"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#hexagon)" />
      </svg>
    </div>
  );
}

// ================
// Data Stream Effect
// ================
export function DataStream({ count = 20 }: { count?: number }) {
  const streams = Array.from({ length: count }, (_, i) => ({
    id: i,
    left: Math.random() * 100,
    delay: Math.random() * 5,
    duration: Math.random() * 3 + 2,
    height: Math.random() * 30 + 10,
  }));

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden">
      {streams.map((stream) => (
        <motion.div
          key={stream.id}
          className="absolute w-[1px] bg-neon-cyan/20"
          style={{
            left: `${stream.left}%`,
            height: `${stream.height}%`,
          }}
          animate={{
            top: ["-30%", "130%"],
            opacity: [0, 0.5, 0],
          }}
          transition={{
            duration: stream.duration,
            delay: stream.delay,
            repeat: Infinity,
            ease: "linear",
          }}
        />
      ))}
    </div>
  );
}

// ================
// Corner Decorations
// ================
export function CornerDecorations() {
  return (
    <>
      <div className="fixed top-4 left-4 w-24 h-24 border-l border-t border-neon-cyan/20 pointer-events-none" />
      <div className="fixed top-4 right-4 w-24 h-24 border-r border-t border-neon-cyan/20 pointer-events-none" />
      <div className="fixed bottom-4 left-4 w-24 h-24 border-l border-b border-neon-cyan/20 pointer-events-none" />
      <div className="fixed bottom-4 right-4 w-24 h-24 border-r border-b border-neon-cyan/20 pointer-events-none" />
    </>
  );
}

// ================
// Vignette Effect
// ================
export function Vignette() {
  return (
    <div className="fixed inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_center,_transparent_0%,_rgba(0,0,0,0.4)_100%)]" />
  );
}

// ================
// Status Bar
// ================
export function StatusBar({
  left,
  right,
}: {
  left: React.ReactNode;
  right: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between text-xs font-mono text-foreground/40 mb-6 pb-4 border-b border-foreground/10">
      <span className="flex items-center gap-2">{left}</span>
      <span className="flex items-center gap-2">{right}</span>
    </div>
  );
}

// ================
// Hologram Effect
// ================
export function HologramOverlay() {
  return (
    <div className="fixed inset-0 pointer-events-none">
      <motion.div
        className="absolute inset-0 bg-neon-cyan/5"
        animate={{
          opacity: [0.02, 0.05, 0.02],
        }}
        transition={{
          duration: 2,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      />
      {/* Horizontal lines */}
      {Array.from({ length: 5 }).map((_, i) => (
        <motion.div
          key={i}
          className="absolute inset-x-0 h-[1px] bg-neon-cyan/10"
          style={{ top: `${20 + i * 15}%` }}
          animate={{
            opacity: [0, 0.3, 0],
            scaleX: [0.5, 1, 0.5],
          }}
          transition={{
            duration: 3,
            delay: i * 0.5,
            repeat: Infinity,
          }}
        />
      ))}
    </div>
  );
}

// ================
// Glitch Lines
// ================
export function GlitchLines() {
  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden">
      {[...Array(3)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute inset-x-0 h-[2px] bg-neon-cyan/30"
          initial={{ top: "-10%" }}
          animate={{
            top: ["−10%", "110%"],
            opacity: [0, 1, 0],
          }}
          transition={{
            duration: 0.5,
            delay: i * 2 + Math.random() * 5,
            repeat: Infinity,
            repeatDelay: 5,
          }}
        />
      ))}
    </div>
  );
}

// ================
// Pulse Ring
// ================
export function PulseRing({
  color = "neon-cyan",
  size = 400,
}: {
  color?: string;
  size?: number;
}) {
  return (
    <motion.div
      className={`absolute rounded-full border-2 border-${color}/20`}
      style={{
        width: size,
        height: size,
        left: "50%",
        top: "50%",
        transform: "translate(-50%, -50%)",
      }}
      animate={{
        scale: [1, 1.5, 1],
        opacity: [0.3, 0, 0.3],
      }}
      transition={{
        duration: 3,
        repeat: Infinity,
        ease: "easeInOut",
      }}
    />
  );
}

// ================
// Binary Background
// ================
export function BinaryBackground({ density = 50 }: { density?: number }) {
  const chars = Array.from({ length: density }, (_, i) => ({
    id: i,
    char: Math.random() > 0.5 ? "1" : "0",
    left: Math.random() * 100,
    top: Math.random() * 100,
    delay: Math.random() * 5,
  }));

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden font-mono text-xs text-neon-cyan/10">
      {chars.map((c) => (
        <motion.span
          key={c.id}
          className="absolute"
          style={{ left: `${c.left}%`, top: `${c.top}%` }}
          animate={{ opacity: [0.05, 0.2, 0.05] }}
          transition={{
            duration: 2,
            delay: c.delay,
            repeat: Infinity,
          }}
        >
          {c.char}
        </motion.span>
      ))}
    </div>
  );
}
