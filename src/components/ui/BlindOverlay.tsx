"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { EyeOff, Clock, AlertTriangle } from "lucide-react";
import { GlitchText } from "@/components/ui";

interface BlindOverlayProps {
  isEnabled: boolean;
  countdownSeconds?: number;
  isLoading?: boolean;
  gameStarted?: boolean;
  gameEnded?: boolean;
  onBlindStart?: () => void;
  children: React.ReactNode;
  className?: string;
}

export function BlindOverlay({
  isEnabled,
  countdownSeconds = 10,
  isLoading = false,
  gameStarted = false,
  gameEnded = false,
  onBlindStart,
  children,
  className = "",
}: BlindOverlayProps) {
  const [countdown, setCountdown] = useState(countdownSeconds);
  const [isBlinded, setIsBlinded] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Start countdown when enabled AND not loading AND game started - triggers timer
  useEffect(() => {
    if (isLoading || !gameStarted || !isEnabled || hasStarted || gameEnded) {
      return;
    }
    setHasStarted(true);
    setCountdown(countdownSeconds);
  }, [
    isEnabled,
    countdownSeconds,
    isLoading,
    gameStarted,
    hasStarted,
    gameEnded,
  ]);

  // Countdown timer - runs when hasStarted becomes true
  useEffect(() => {
    // Clear any existing timer
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    if (!hasStarted || isBlinded || gameEnded) {
      console.log(
        "[BlindOverlay] Timer NOT running - hasStarted:",
        hasStarted,
        "isBlinded:",
        isBlinded,
        "gameEnded:",
        gameEnded
      );
      return;
    }

    console.log("[BlindOverlay] ✓ Starting timer from:", countdown);

    timerRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          setIsBlinded(true);
          onBlindStart?.();
          if (timerRef.current) {
            clearInterval(timerRef.current);
            timerRef.current = null;
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [hasStarted, isBlinded, gameEnded, onBlindStart]);

  // Reset when disabled or game ended
  useEffect(() => {
    if (!isEnabled || gameEnded) {
      setIsBlinded(false);
      setHasStarted(false);
      setCountdown(countdownSeconds);
    }
  }, [isEnabled, gameEnded, countdownSeconds]);

  return (
    <>
      <div className={`relative ${className}`}>
        {children}

        {/* Countdown Warning - Only show when game not ended */}
        <AnimatePresence>
          {isEnabled &&
            hasStarted &&
            !isBlinded &&
            !gameEnded &&
            countdown > 0 && (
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

        {/* Blind Overlay - Only covers the children area (game), not entire screen */}
        <AnimatePresence>
          {isEnabled && isBlinded && !gameEnded && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.5 }}
              className="absolute inset-0 z-[400] flex flex-col items-center justify-center pointer-events-none"
              style={{ backgroundColor: "rgba(0, 0, 0, 0.92)" }}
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
    </>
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
    isEnabled: false, // Start with false until we load
    countdownSeconds: 10,
    isLoading: true,
  });

  useEffect(() => {
    async function loadSettings() {
      console.log("[BlindMode] Loading settings...");
      try {
        // First check localStorage for team's choice to ENABLE (only on client)
        let enableBlindMode: string | null = null;
        if (typeof window !== "undefined") {
          enableBlindMode = localStorage.getItem("blind_mode_enabled");
          console.log(
            "[BlindMode] localStorage blind_mode_enabled:",
            enableBlindMode
          );
        }

        // Load admin settings for countdown seconds
        const { EventSettingsService } = await import("@/lib/supabase-service");
        const eventSettings = await EventSettingsService.get();
        console.log("[BlindMode] Admin settings:", {
          single_player_blind: (eventSettings as any)?.single_player_blind,
          blind_countdown_seconds: (eventSettings as any)
            ?.blind_countdown_seconds,
        });

        const countdownSeconds =
          (eventSettings as any)?.blind_countdown_seconds ?? 10;

        // Priority: localStorage to enable > admin setting > DEFAULT DISABLED
        if (enableBlindMode === "true") {
          console.log("[BlindMode] ✓ Using localStorage - ENABLED");
          setSettings({
            isEnabled: true,
            countdownSeconds,
            isLoading: false,
          });
        } else if ((eventSettings as any)?.single_player_blind === true) {
          // Admin explicitly enabled it
          console.log("[BlindMode] ✓ Using admin setting - ENABLED");
          setSettings({
            isEnabled: true,
            countdownSeconds,
            isLoading: false,
          });
        } else {
          // Default: DISABLED
          console.log("[BlindMode] ❌ Using default - DISABLED");
          setSettings({
            isEnabled: false,
            countdownSeconds,
            isLoading: false,
          });
        }
      } catch (error) {
        // Fallback: check localStorage to enable, otherwise DISABLED
        if (typeof window !== "undefined") {
          const enableBlindMode = localStorage.getItem("blind_mode_enabled");
          const isEnabled = enableBlindMode === "true";
          setSettings({
            isEnabled,
            countdownSeconds: 10,
            isLoading: false,
          });
        } else {
          setSettings((prev) => ({ ...prev, isLoading: false }));
        }
      }
    }
    loadSettings();

    // Listen for storage changes (when localStorage is updated in another tab or component)
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === "blind_mode_enabled") {
        console.log(
          "[BlindMode] Storage changed - blind_mode_enabled:",
          e.newValue
        );
        const isEnabled = e.newValue === "true";
        setSettings((prev) => ({
          ...prev,
          isEnabled,
        }));
      }
    };

    // Also listen for custom event (for same-tab changes)
    const handleCustomStorageChange = () => {
      console.log("[BlindMode] Custom storage event triggered");
      const enableBlindMode = localStorage.getItem("blind_mode_enabled");
      const isEnabled = enableBlindMode === "true";
      console.log("[BlindMode] Updated isEnabled:", isEnabled);
      setSettings((prev) => ({
        ...prev,
        isEnabled,
      }));
    };

    if (typeof window !== "undefined") {
      window.addEventListener("storage", handleStorageChange);
      window.addEventListener("blindModeChanged", handleCustomStorageChange);
    }

    return () => {
      if (typeof window !== "undefined") {
        window.removeEventListener("storage", handleStorageChange);
        window.removeEventListener(
          "blindModeChanged",
          handleCustomStorageChange
        );
      }
    };
  }, []);

  return settings;
}
