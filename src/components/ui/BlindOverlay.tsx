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
    if (!isEnabled || hasStarted) return;
    setHasStarted(true);
    setCountdown(countdownSeconds);
  }, [isEnabled, countdownSeconds, hasStarted]);

  // Countdown timer
  useEffect(() => {
    if (!hasStarted || isBlinded || countdown <= 0) return;

    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          setIsBlinded(true);
          onBlindStart?.();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [hasStarted, isBlinded, countdown, onBlindStart]);

  // Reset when disabled
  useEffect(() => {
    if (!isEnabled) {
      setIsBlinded(false);
      setHasStarted(false);
      setCountdown(countdownSeconds);
    }
  }, [isEnabled, countdownSeconds]);

  return (
    <div className={`relative ${className}`}>
      {children}

      {/* Countdown Warning */}
      <AnimatePresence>
        {isEnabled && hasStarted && !isBlinded && countdown > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="absolute top-4 left-1/2 -translate-x-1/2 z-50"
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

      {/* Blind Overlay */}
      <AnimatePresence>
        {isEnabled && isBlinded && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
            className="absolute inset-0 z-40 flex flex-col items-center justify-center bg-background/95 backdrop-blur-md border-2 border-neon-red/50 rounded-lg"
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
    isEnabled: false,
    countdownSeconds: 10,
    isLoading: true,
  });

  useEffect(() => {
    async function loadSettings() {
      try {
        // First check localStorage for team's choice (only on client)
        let localBlindMode: string | null = null;
        if (typeof window !== "undefined") {
          localBlindMode = localStorage.getItem("blind_mode_enabled");
        }
        
        // Load admin settings for countdown seconds
        const { EventSettingsService } = await import("@/lib/supabase-service");
        const eventSettings = await EventSettingsService.get();
        
        const countdownSeconds = (eventSettings as any)?.blind_countdown_seconds ?? 10;
        
        // If localStorage has a value, use it (team choice takes priority)
        if (localBlindMode !== null) {
          console.log("[BlindMode] Using localStorage value:", localBlindMode);
          setSettings({
            isEnabled: localBlindMode === "true",
            countdownSeconds,
            isLoading: false,
          });
        } else {
          // Fallback to admin setting
          console.log("[BlindMode] Using admin setting:", (eventSettings as any)?.single_player_blind);
          setSettings({
            isEnabled: (eventSettings as any)?.single_player_blind ?? false,
            countdownSeconds,
            isLoading: false,
          });
        }
      } catch (error) {
        console.error("Failed to load blind mode settings:", error);
        // Fallback to localStorage only
        if (typeof window !== "undefined") {
          const localBlindMode = localStorage.getItem("blind_mode_enabled");
          setSettings({
            isEnabled: localBlindMode === "true",
            countdownSeconds: 10,
            isLoading: false,
          });
        } else {
          setSettings(prev => ({ ...prev, isLoading: false }));
        }
      }
    }
    loadSettings();
  }, []);

  return settings;
}
