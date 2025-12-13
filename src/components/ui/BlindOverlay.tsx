"use client";

import React, { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { EyeOff, Clock, AlertTriangle } from "lucide-react";
import { GlitchText } from "@/components/ui";

interface BlindOverlayProps {
  isEnabled: boolean;
  countdownSeconds?: number;
  onBlindStart?: () => void;
  children: React.ReactNode;
  className?: string;
}

export function BlindOverlay({
  isEnabled,
  countdownSeconds = 10,
  onBlindStart,
  children,
  className = "",
}: BlindOverlayProps) {
  const [countdown, setCountdown] = useState(countdownSeconds);
  const [isBlinded, setIsBlinded] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);

  // Start countdown when enabled
  useEffect(() => {
    if (!isEnabled || hasStarted) {
      console.log("[BlindOverlay] NOT starting - isEnabled:", isEnabled, "hasStarted:", hasStarted);
      return;
    }
    console.log("[BlindOverlay] ✓ Starting countdown - isEnabled:", isEnabled, "countdownSeconds:", countdownSeconds);
    setHasStarted(true);
    setCountdown(countdownSeconds);
  }, [isEnabled, countdownSeconds, hasStarted]);

  // Countdown timer - FIX: Remove countdown from dependencies!
  useEffect(() => {
    if (!hasStarted || isBlinded) {
      console.log("[BlindOverlay] Timer NOT running - hasStarted:", hasStarted, "isBlinded:", isBlinded);
      return;
    }

    console.log("[BlindOverlay] ✓ Timer starting from:", countdown);

    const timer = setInterval(() => {
      setCountdown((prev) => {
        console.log("[BlindOverlay] Tick:", prev);
        if (prev <= 1) {
          console.log("[BlindOverlay] 🔴 BLINDING NOW!");
          setIsBlinded(true);
          onBlindStart?.();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      console.log("[BlindOverlay] Clearing timer");
      clearInterval(timer);
    };
  }, [hasStarted, isBlinded, onBlindStart]);

  // Log current state
  useEffect(() => {
    console.log("[BlindOverlay] State:", { isEnabled, hasStarted, isBlinded, countdown });
  }, [isEnabled, hasStarted, isBlinded, countdown]);

  // Reset when disabled
  useEffect(() => {
    if (!isEnabled) {
      console.log("[BlindOverlay] Resetting - isEnabled is false");
      setIsBlinded(false);
      setHasStarted(false);
      setCountdown(countdownSeconds);
    }
  }, [isEnabled, countdownSeconds]);

  return (
    <div className={`relative ${className}`}>
      {/* Debug Badge */}
      <div className="fixed top-2 right-2 z-[9999] bg-black/80 text-white px-3 py-1 rounded text-xs font-mono border border-white/20">
        <div>Blind: {isEnabled ? "ON" : "OFF"}</div>
        <div>Started: {hasStarted ? "YES" : "NO"}</div>
        <div>Blinded: {isBlinded ? "YES" : "NO"}</div>
        <div>Countdown: {countdown}s</div>
      </div>

      {children}

      {/* Countdown Warning - FIXED positioning to appear above everything */}
      <AnimatePresence>
        {isEnabled && hasStarted && !isBlinded && countdown > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[500]"
          >
            <div className="flex items-center gap-3 px-6 py-3 bg-neon-orange/20 border border-neon-orange rounded-lg backdrop-blur-sm">
              <AlertTriangle className="w-5 h-5 text-neon-orange animate-pulse" />
              <div className="text-center">
                <div className="text-sm text-neon-orange font-medium">
                  BLIND MODE ACTIVATING
                </div>
                <div className="text-2xl font-bold text-white tabular-nums">
                  {countdown}s
                </div>
              </div>
              <Clock className="w-5 h-5 text-neon-orange animate-pulse" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Blind Overlay - FIXED positioning to cover entire screen */}
      <AnimatePresence>
        {isEnabled && isBlinded && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
            className="fixed inset-0 z-[400] flex flex-col items-center justify-center bg-black/90 backdrop-blur-md"
          >
            <motion.div
              animate={{
                scale: [1, 1.1, 1],
                opacity: [0.5, 1, 0.5],
              }}
              transition={{
                duration: 2,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className="mb-4"
            >
              <EyeOff className="w-16 h-16 text-neon-red" />
            </motion.div>

            <GlitchText
              text="BLIND MODE"
              as="h2"
              className="text-2xl md:text-3xl text-neon-red mb-2"
            />

            <p className="text-foreground/50 text-center max-w-xs">
              Khu vực này đã bị ẩn.
              <br />
              Hãy chơi bằng trí nhớ!
            </p>

            {/* Glitchy scanlines effect */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-lg">
              <div className="absolute inset-0 bg-gradient-to-b from-transparent via-neon-red/5 to-transparent animate-pulse" />
              {[...Array(20)].map((_, i) => (
                <div
                  key={i}
                  className="absolute w-full h-px bg-neon-red/10"
                  style={{
                    top: `${i * 5}%`,
                    animation: `scanline ${2 + Math.random()}s infinite`,
                    animationDelay: `${Math.random() * 2}s`,
                  }}
                />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <style jsx>{`
        @keyframes scanline {
          0%,
          100% {
            opacity: 0.1;
          }
          50% {
            opacity: 0.3;
          }
        }
      `}</style>
    </div>
  );
}

// Hook to get blind mode settings
// Priority: localStorage (team choice) > admin settings
export function useBlindMode() {
  const [settings, setSettings] = useState<{
    isEnabled: boolean;
    countdownSeconds: number;
    isLoading: boolean;
  }>({
    isEnabled: true,
    countdownSeconds: 10,
    isLoading: true,
  });

  useEffect(() => {
    async function loadSettings() {
      console.log("[BlindMode] Loading settings...");
      try {
        // First check localStorage for team's choice to DISABLE (only on client)
        let disableBlindMode: string | null = null;
        if (typeof window !== "undefined") {
          disableBlindMode = localStorage.getItem("blind_mode_disabled");
          console.log("[BlindMode] localStorage blind_mode_disabled:", disableBlindMode);
        }
        
        // Load admin settings for countdown seconds
        const { EventSettingsService } = await import("@/lib/supabase-service");
        const eventSettings = await EventSettingsService.get();
        console.log("[BlindMode] Admin settings:", {
          single_player_blind: (eventSettings as any)?.single_player_blind,
          blind_countdown_seconds: (eventSettings as any)?.blind_countdown_seconds,
        });
        
        const countdownSeconds = (eventSettings as any)?.blind_countdown_seconds ?? 10;
        
        // Priority: localStorage to disable > admin setting to disable > DEFAULT ENABLED
        if (disableBlindMode === "true") {
          console.log("[BlindMode] Using localStorage - DISABLED");
          setSettings({
            isEnabled: false,
            countdownSeconds,
            isLoading: false,
          });
        } else if ((eventSettings as any)?.single_player_blind === false) {
          // Admin explicitly disabled it
          console.log("[BlindMode] Using admin setting - DISABLED");
          setSettings({
            isEnabled: false,
            countdownSeconds,
            isLoading: false,
          });
        } else {
          // Default: ENABLED
          console.log("[BlindMode] Using default - ENABLED");
          setSettings({
            isEnabled: true,
            countdownSeconds,
            isLoading: false,
          });
        }
      } catch (error) {
        console.error("[BlindMode] Failed to load settings:", error);
        // Fallback: check localStorage to disable, otherwise ENABLED
        if (typeof window !== "undefined") {
          const disableBlindMode = localStorage.getItem("blind_mode_disabled");
          const isEnabled = disableBlindMode !== "true";
          console.log("[BlindMode] Error fallback - isEnabled:", isEnabled);
          setSettings({
            isEnabled,
            countdownSeconds: 10,
            isLoading: false,
          });
        } else {
          console.log("[BlindMode] Error fallback - enabled (default)");
          setSettings(prev => ({ ...prev, isLoading: false }));
        }
      }
    }
    loadSettings();
  }, []);

  return settings;
}
