"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Play,
  Pause,
  RotateCcw,
  Trophy,
  Box,
  Timer,
  CheckCircle,
  AlertCircle,
  Zap,
  Hand,
  Shuffle,
} from "lucide-react";
import { NeonButton, NeonCard } from "@/components/ui";
import { cn, playSound } from "@/lib/utils";

// ================
// Types
// ================
interface RubikEngineProps {
  taskId: string;
  timeLimit: number; // in seconds
  targetTime?: number; // bonus time to beat
  onSubmit: (time: number, moves: number) => void;
  onTimeUp?: () => void;
}

// Generate random scramble
function generateScramble(length: number = 20): string[] {
  const scramble: string[] = [];
  const faces = ["U", "D", "R", "L", "F", "B"];
  const modifiers = ["", "'", "2"];
  const opposites: Record<string, string> = {
    U: "D",
    D: "U",
    R: "L",
    L: "R",
    F: "B",
    B: "F",
  };
  let lastFace = "";
  let secondLastFace = "";

  for (let i = 0; i < length; i++) {
    let face: string;
    do {
      face = faces[Math.floor(Math.random() * faces.length)];
    } while (
      face === lastFace ||
      (face === opposites[lastFace] && face === secondLastFace)
    );

    const modifier = modifiers[Math.floor(Math.random() * modifiers.length)];
    scramble.push(face + modifier);

    secondLastFace = lastFace;
    lastFace = face;
  }

  return scramble;
}

// ================
// Rubik's Cube Timer Game
// ================
export function RubikEngine({
  taskId,
  timeLimit,
  targetTime = 60,
  onSubmit,
  onTimeUp,
}: RubikEngineProps) {
  // Game state
  const [gameState, setGameState] = useState<
    "scramble" | "inspection" | "solving" | "complete"
  >("scramble");
  const [scramble, setScramble] = useState<string[]>([]);
  const [solveTime, setSolveTime] = useState(0);
  const [inspectionTime, setInspectionTime] = useState(15);
  const [solveTimes, setSolveTimes] = useState<number[]>([]);
  const [currentAttempt, setCurrentAttempt] = useState(1);
  const [totalAttempts] = useState(5);
  const [isPaused, setIsPaused] = useState(false);
  const [holdingSpace, setHoldingSpace] = useState(false);
  const [readyToStart, setReadyToStart] = useState(false);
  const [penalty, setPenalty] = useState<"+2" | "DNF" | null>(null);
  const [totalElapsedTime, setTotalElapsedTime] = useState(0);

  const solveTimerRef = useRef<NodeJS.Timeout | null>(null);
  const inspectionTimerRef = useRef<NodeJS.Timeout | null>(null);
  const holdStartRef = useRef<number>(0);
  const totalTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Track total elapsed time and check time limit
  useEffect(() => {
    if (gameState === "complete" || isPaused) return;

    totalTimerRef.current = setInterval(() => {
      setTotalElapsedTime((prev) => {
        const newTime = prev + 1;
        // Check time limit - auto-complete when time is up
        if (newTime >= timeLimit) {
          // Stop all timers
          if (solveTimerRef.current) clearInterval(solveTimerRef.current);
          if (inspectionTimerRef.current) clearInterval(inspectionTimerRef.current);
          setGameState("complete");
          playSound("error");
          // Auto-submit with current results
          const avgTime = solveTimes.length > 0
            ? solveTimes.reduce((a, b) => a + b, 0) / solveTimes.length
            : 0;
          onSubmit(newTime, avgTime);
          if (onTimeUp) {
            onTimeUp();
          }
        }
        return newTime;
      });
    }, 1000);

    return () => {
      if (totalTimerRef.current) {
        clearInterval(totalTimerRef.current);
      }
    };
  }, [gameState, isPaused, timeLimit, solveTimes, onSubmit, onTimeUp]);

  // Generate new scramble
  const newScramble = useCallback(() => {
    setScramble(generateScramble(20));
    setGameState("scramble");
    setSolveTime(0);
    setInspectionTime(15);
    setPenalty(null);
    setHoldingSpace(false);
    setReadyToStart(false);
  }, []);

  // Initialize on mount
  useEffect(() => {
    newScramble();
  }, [newScramble]);

  // Start solving
  const startSolving = useCallback(() => {
    if (inspectionTimerRef.current) {
      clearInterval(inspectionTimerRef.current);
    }
    setGameState("solving");
    setSolveTime(0);
  }, []);

  // Inspection timer
  useEffect(() => {
    if (gameState !== "inspection" || isPaused) return;

    inspectionTimerRef.current = setInterval(() => {
      setInspectionTime((prev) => {
        if (prev <= 1) {
          setPenalty("+2");
          startSolving();
          return 0;
        }
        if (prev <= 8) {
          playSound("tick");
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (inspectionTimerRef.current) {
        clearInterval(inspectionTimerRef.current);
      }
    };
  }, [gameState, isPaused, startSolving]);

  // Solve timer
  useEffect(() => {
    if (gameState !== "solving" || isPaused) return;

    solveTimerRef.current = setInterval(() => {
      setSolveTime((prev) => prev + 0.01);
    }, 10);

    return () => {
      if (solveTimerRef.current) {
        clearInterval(solveTimerRef.current);
      }
    };
  }, [gameState, isPaused]);

  // Stop solving
  const stopSolving = useCallback(() => {
    if (solveTimerRef.current) {
      clearInterval(solveTimerRef.current);
    }

    let finalTime = solveTime;
    if (penalty === "+2") {
      finalTime += 2;
    }

    const newTimes = [...solveTimes, finalTime];
    setSolveTimes(newTimes);
    playSound("success");

    if (currentAttempt < totalAttempts) {
      setCurrentAttempt((prev) => prev + 1);
      setTimeout(() => newScramble(), 1500);
    } else {
      setGameState("complete");
    }
  }, [
    solveTime,
    penalty,
    solveTimes,
    currentAttempt,
    totalAttempts,
    newScramble,
  ]);

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space" && !isPaused) {
        e.preventDefault();

        if (gameState === "scramble") {
          setGameState("inspection");
          playSound("tick");
        } else if (gameState === "inspection") {
          if (!holdingSpace) {
            setHoldingSpace(true);
            holdStartRef.current = Date.now();
          }
        } else if (gameState === "solving") {
          // Start holding to stop
          if (!holdingSpace) {
            setHoldingSpace(true);
            holdStartRef.current = Date.now();
          }
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Space" && !isPaused) {
        e.preventDefault();

        if (gameState === "inspection" && holdingSpace) {
          const holdDuration = Date.now() - holdStartRef.current;
          if (holdDuration >= 500) {
            startSolving();
          }
          setHoldingSpace(false);
          setReadyToStart(false);
        } else if (gameState === "solving" && holdingSpace) {
          // Only stop if held long enough
          const holdDuration = Date.now() - holdStartRef.current;
          if (holdDuration >= 500) {
            stopSolving();
          }
          setHoldingSpace(false);
          setReadyToStart(false);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [gameState, isPaused, holdingSpace, startSolving, stopSolving]);

  // Check if holding long enough
  useEffect(() => {
    if (holdingSpace && (gameState === "inspection" || gameState === "solving")) {
      const checkHold = setTimeout(() => {
        setReadyToStart(true);
        playSound("success");
      }, 500);

      return () => clearTimeout(checkHold);
    }
  }, [holdingSpace, gameState]);

  // Calculate average (remove best and worst for Ao5)
  const calculateAverage = (times: number[]): number | null => {
    if (times.length < 3) return null;

    const sorted = [...times].sort((a, b) => a - b);
    if (times.length >= 5) {
      const middle = sorted.slice(1, -1);
      return middle.reduce((a, b) => a + b, 0) / middle.length;
    }
    return times.reduce((a, b) => a + b, 0) / times.length;
  };

  const bestTime = solveTimes.length > 0 ? Math.min(...solveTimes) : null;
  const average = calculateAverage(solveTimes);

  // Format time
  const formatTime = (time: number): string => {
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    const ms = Math.floor((time % 1) * 100);

    if (minutes > 0) {
      return `${minutes}:${seconds.toString().padStart(2, "0")}.${ms
        .toString()
        .padStart(2, "0")}`;
    }
    return `${seconds}.${ms.toString().padStart(2, "0")}`;
  };

  // Handle manual start
  const handleManualStart = () => {
    if (isPaused) return;

    if (gameState === "scramble") {
      setGameState("inspection");
      playSound("tick");
    }
  };

  const handleTouchStart = () => {
    if (gameState === "inspection" && !isPaused) {
      setHoldingSpace(true);
      holdStartRef.current = Date.now();
    }
  };

  const handleTouchEnd = () => {
    if (gameState === "inspection" && holdingSpace) {
      const holdDuration = Date.now() - holdStartRef.current;
      if (holdDuration >= 500) {
        startSolving();
      }
      setHoldingSpace(false);
      setReadyToStart(false);
    } else if (gameState === "solving" && !isPaused) {
      stopSolving();
    }
  };

  // Submit final results
  const handleSubmit = () => {
    const avgTime =
      average ||
      (solveTimes.length > 0
        ? solveTimes.reduce((a, b) => a + b, 0) / solveTimes.length
        : 0);
    onSubmit(avgTime, solveTimes.length);
  };

  // Reset all
  const handleReset = () => {
    setSolveTimes([]);
    setCurrentAttempt(1);
    newScramble();
  };

  return (
    <div className="h-full flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-neon-purple font-[family-name:var(--font-orbitron)]">
            Rubik's Cube Challenge
          </h2>
          <p className="text-sm text-foreground/60 mt-1">
            Attempt {currentAttempt}/{totalAttempts} • Speedcubing Timer
          </p>
        </div>

        <div className="flex items-center gap-3">
          <NeonButton
            variant="outline"
            size="sm"
            onClick={() => setIsPaused(!isPaused)}
          >
            {isPaused ? (
              <Play className="w-4 h-4" />
            ) : (
              <Pause className="w-4 h-4" />
            )}
          </NeonButton>
        </div>
      </div>

      {/* Stats bar */}
      <div className="grid grid-cols-4 gap-4">
        <NeonCard className="p-3 text-center">
          <div className="text-xs text-foreground/50 mb-1">Best</div>
          <div className="text-xl font-bold text-neon-green">
            {bestTime !== null ? formatTime(bestTime) : "--"}
          </div>
        </NeonCard>
        <NeonCard className="p-3 text-center">
          <div className="text-xs text-foreground/50 mb-1">Average</div>
          <div className="text-xl font-bold text-neon-cyan">
            {average !== null ? formatTime(average) : "--"}
          </div>
        </NeonCard>
        <NeonCard className="p-3 text-center">
          <div className="text-xs text-foreground/50 mb-1">Solves</div>
          <div className="text-xl font-bold text-neon-yellow">
            {solveTimes.length}/{totalAttempts}
          </div>
        </NeonCard>
        <NeonCard className="p-3 text-center">
          <div className="text-xs text-foreground/50 mb-1">Attempt</div>
          <div className="text-xl font-bold text-neon-purple">
            #{currentAttempt}
          </div>
        </NeonCard>
      </div>

      {/* Main game area */}
      <div className="flex-1 flex flex-col items-center justify-center">
        {gameState === "complete" ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center"
          >
            <Trophy className="w-16 h-16 text-neon-yellow mx-auto mb-6" />
            <h3 className="text-2xl font-bold text-neon-green mb-4">
              Session Complete!
            </h3>

            <div className="grid grid-cols-2 gap-4 mb-6 max-w-md mx-auto">
              <NeonCard variant="green" className="p-4">
                <Zap className="w-8 h-8 text-neon-green mx-auto mb-2" />
                <div className="text-3xl font-bold font-mono">
                  {bestTime !== null ? formatTime(bestTime) : "--"}
                </div>
                <div className="text-xs text-foreground/50">Best Time</div>
              </NeonCard>
              <NeonCard variant="cyan" className="p-4">
                <Timer className="w-8 h-8 text-neon-cyan mx-auto mb-2" />
                <div className="text-3xl font-bold font-mono">
                  {average !== null ? formatTime(average) : "--"}
                </div>
                <div className="text-xs text-foreground/50">Ao5 Average</div>
              </NeonCard>
            </div>

            <div className="flex gap-2 justify-center mb-8">
              {solveTimes.map((time, i) => (
                <div
                  key={i}
                  className={cn(
                    "px-3 py-1 rounded text-sm font-mono",
                    time === bestTime
                      ? "bg-neon-green/20 text-neon-green"
                      : "bg-foreground/10 text-foreground/70"
                  )}
                >
                  {formatTime(time)}
                </div>
              ))}
            </div>

            <div className="flex gap-4 justify-center">
              <NeonButton variant="secondary" onClick={handleReset}>
                <RotateCcw className="w-4 h-4 mr-2" />
                New Session
              </NeonButton>
              <NeonButton variant="primary" onClick={handleSubmit}>
                <Trophy className="w-4 h-4 mr-2" />
                Submit Results
              </NeonButton>
            </div>
          </motion.div>
        ) : (
          <div
            className="w-full max-w-2xl flex flex-col items-center gap-6"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            onMouseDown={handleTouchStart}
            onMouseUp={handleTouchEnd}
          >
            {/* Timer display */}
            <div className="relative">
              {gameState === "inspection" && (
                <motion.div
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="text-center"
                >
                  <div
                    className={cn(
                      "text-9xl font-mono font-bold mb-6",
                      inspectionTime <= 3
                        ? "text-neon-red"
                        : inspectionTime <= 8
                        ? "text-neon-yellow"
                        : "text-neon-cyan"
                    )}
                  >
                    {inspectionTime}
                  </div>
                  <p className="text-foreground/60 mb-4">Inspection Time</p>

                  <motion.div
                    className={cn(
                      "py-4 px-8 rounded-xl text-lg font-bold transition-colors",
                      readyToStart
                        ? "bg-neon-green/20 text-neon-green"
                        : holdingSpace
                        ? "bg-neon-yellow/20 text-neon-yellow"
                        : "bg-foreground/10 text-foreground/50"
                    )}
                    animate={holdingSpace ? { scale: [1, 1.02, 1] } : {}}
                    transition={{ repeat: Infinity, duration: 0.3 }}
                  >
                    {readyToStart ? (
                      <span className="flex items-center gap-2 justify-center">
                        <CheckCircle className="w-5 h-5" /> Release to Start!
                      </span>
                    ) : holdingSpace ? (
                      <span className="flex items-center gap-2 justify-center">
                        <Hand className="w-5 h-5" /> Hold...
                      </span>
                    ) : (
                      <span className="flex items-center gap-2 justify-center">
                        <Hand className="w-5 h-5" /> Hold Space to Start
                      </span>
                    )}
                  </motion.div>
                </motion.div>
              )}

              {gameState === "solving" && (
                <motion.div
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="text-center"
                >
                  <div className="text-9xl font-mono font-bold text-neon-green mb-6">
                    {formatTime(solveTime)}
                  </div>
                  {penalty && (
                    <div className="text-neon-yellow text-xl mb-2">
                      {penalty} penalty
                    </div>
                  )}
                  <p className="text-foreground/60 mb-4">Solving...</p>
                  <div className="py-4 px-8 rounded-xl bg-neon-red/20 text-neon-red text-lg font-bold">
                    Press Space to Stop
                  </div>
                </motion.div>
              )}

              {gameState === "scramble" && (
                <motion.div
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="text-center"
                >
                  <Box className="w-24 h-24 text-neon-purple mx-auto mb-8" />
                  <h3 className="text-3xl font-bold text-neon-yellow mb-6">
                    Ready Your Cube!
                  </h3>
                  <p className="text-foreground/60 text-lg mb-10 max-w-md">
                    Scramble your physical cube, then press Space to start
                    inspection.
                  </p>
                  <NeonButton
                    variant="primary"
                    size="lg"
                    onClick={handleManualStart}
                    disabled={isPaused}
                  >
                    <Play className="w-5 h-5 mr-2" />
                    Start Inspection
                  </NeonButton>
                </motion.div>
              )}
            </div>

            {/* Previous times */}
            {solveTimes.length > 0 && (
              <div className="flex gap-2 justify-center">
                <span className="text-foreground/50 text-sm mr-2">Times:</span>
                {solveTimes.map((time, i) => (
                  <span
                    key={i}
                    className={cn(
                      "px-2 py-0.5 rounded text-sm font-mono",
                      time === bestTime
                        ? "bg-neon-green/20 text-neon-green"
                        : "bg-foreground/10 text-foreground/70"
                    )}
                  >
                    {formatTime(time)}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Instructions */}
      {gameState !== "complete" && (
        <NeonCard className="p-3">
          <div className="flex items-center gap-6 justify-center text-sm text-foreground/60">
            <div className="flex items-center gap-2">
              <kbd className="px-2 py-1 bg-black/50 rounded border border-border font-mono">
                Space
              </kbd>
              <span>Hold to start / Stop timer</span>
            </div>
            <div className="flex items-center gap-2">
              <Timer className="w-4 h-4" />
              <span>15s inspection time</span>
            </div>
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-neon-yellow" />
              <span>+2 penalty if over inspection</span>
            </div>
          </div>
        </NeonCard>
      )}
    </div>
  );
}

export default RubikEngine;
