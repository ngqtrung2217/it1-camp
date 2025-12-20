"use client";

import React, { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Play,
  Pause,
  RotateCcw,
  Trophy,
  Target,
  Zap,
  Flame,
  Grid3x3,
  Eye,
  Brain,
} from "lucide-react";
import { NeonButton, NeonCard, BigTimer } from "@/components/ui";
import { cn, playSound } from "@/lib/utils";

// ================
// Types
// ================
interface PatternEngineProps {
  taskId: string;
  timeLimit: number;
  targetTime?: number;
  difficulty?: "easy" | "medium" | "hard";
  onSubmit: (time: number, correctCount: number) => void;
  onTimeUp?: () => void;
  onCorrect?: (points: number, level: number, streak: number) => void;
}

interface Cell {
  id: number;
  active: boolean;
}

// ================
// Helper Functions
// ================
const getGridSize = (difficulty: "easy" | "medium" | "hard") => {
  return difficulty === "easy" ? 3 : difficulty === "medium" ? 4 : 5;
};

const getPatternLengthStart = (difficulty: "easy" | "medium" | "hard") => {
  return difficulty === "easy" ? 2 : difficulty === "medium" ? 3 : 4;
};

// ================
// Constants
// ================
const PATTERN_LENGTH_INCREMENT = 1;
const SHOW_TIME = 2000; // ms to show pattern

// ================
// Pattern Memory Game
// ================
export function PatternEngine({
  taskId,
  timeLimit,
  targetTime = 60,
  difficulty = "medium",
  onSubmit,
  onTimeUp,
  onCorrect,
}: PatternEngineProps) {
  // Difficulty-based settings
  const GRID_SIZE = getGridSize(difficulty);
  const TOTAL_CELLS = GRID_SIZE * GRID_SIZE;
  const PATTERN_LENGTH_START = getPatternLengthStart(difficulty);

  const [gameState, setGameState] = useState<
    "idle" | "showing" | "playing" | "checking" | "complete"
  >("idle");
  const [isPaused, setIsPaused] = useState(false);
  const [currentLevel, setCurrentLevel] = useState(1);
  const [patternLength, setPatternLength] = useState(PATTERN_LENGTH_START);
  const [pattern, setPattern] = useState<number[]>([]);
  const [userPattern, setUserPattern] = useState<number[]>([]);
  const [showingIndex, setShowingIndex] = useState(-1);
  const [correctCount, setCorrectCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [mistakesInStreak, setMistakesInStreak] = useState(0);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [timeRemaining, setTimeRemaining] = useState(timeLimit);
  const [grid, setGrid] = useState<Cell[]>(() =>
    Array.from({ length: TOTAL_CELLS }, (_, i) => ({ id: i, active: false }))
  );

  // Allowed mistakes based on difficulty
  const MAX_MISTAKES =
    difficulty === "easy" ? 1 : difficulty === "medium" ? 2 : 3;

  // Calculate points for current level with streak bonus and difficulty
  const calculatePoints = useCallback(
    (level: number, currentStreak: number, patternLen: number) => {
      // Difficulty multiplier
      const difficultyMultiplier =
        difficulty === "easy" ? 1 : difficulty === "medium" ? 1.5 : 2;
      // Base points: 15 + (level - 1) * 10 (scales faster since patterns get harder)
      const basePoints = (15 + (level - 1) * 10) * difficultyMultiplier;
      // Pattern length bonus: +5 per cell above base
      const lengthBonus =
        Math.max(0, (patternLen - PATTERN_LENGTH_START) * 5) *
        difficultyMultiplier;
      // Streak bonus: +3 per streak (max 30)
      const streakBonus = Math.min(currentStreak * 3, 30);
      return Math.floor(basePoints + lengthBonus + streakBonus);
    },
    [difficulty, PATTERN_LENGTH_START]
  );

  // Track elapsed time
  useEffect(() => {
    if (gameState === "idle" || gameState === "complete" || isPaused) return;

    const timer = setInterval(() => {
      setElapsedTime((prev) => prev + 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [gameState, isPaused]);

  // Check time limit - auto-complete when time is up
  useEffect(() => {
    if (
      timeRemaining <= 0 &&
      gameState !== "idle" &&
      gameState !== "complete"
    ) {
      setGameState("complete");
      playSound?.("error");
      onSubmit(elapsedTime, correctCount);
      if (onTimeUp) {
        onTimeUp();
      }
    }
  }, [
    timeRemaining,
    gameState,
    correctCount,
    elapsedTime,
    onSubmit,
    onTimeUp,
    playSound,
  ]);

  // Generate new pattern
  const generatePattern = useCallback(() => {
    const newPattern: number[] = [];
    for (let i = 0; i < patternLength; i++) {
      let randomCell;
      do {
        randomCell = Math.floor(Math.random() * TOTAL_CELLS);
      } while (newPattern.includes(randomCell));
      newPattern.push(randomCell);
    }
    return newPattern;
  }, [patternLength, TOTAL_CELLS]);

  // Start game
  const handleStart = useCallback(() => {
    const newPattern = generatePattern();
    setPattern(newPattern);
    setUserPattern([]);
    setGameState("showing");
    setShowingIndex(0);
    playSound?.("start");
  }, [generatePattern, playSound]);

  // Show pattern sequence
  useEffect(() => {
    if (gameState !== "showing" || isPaused) return;

    if (showingIndex >= pattern.length) {
      // Finished showing pattern
      setTimeout(() => {
        setGameState("playing");
        setGrid((prevGrid) =>
          prevGrid.map((cell) => ({ ...cell, active: false }))
        );
      }, 500);
      return;
    }

    // Show current cell in pattern
    const cellId = pattern[showingIndex];
    setGrid((prevGrid) =>
      prevGrid.map((cell) => ({ ...cell, active: cell.id === cellId }))
    );

    const timer = setTimeout(() => {
      setGrid((prevGrid) =>
        prevGrid.map((cell) => ({ ...cell, active: false }))
      );
      setTimeout(() => {
        setShowingIndex((prev) => prev + 1);
      }, 300);
    }, 800);

    return () => clearTimeout(timer);
  }, [gameState, showingIndex, pattern, isPaused]);

  // Handle cell click
  const handleCellClick = useCallback(
    (cellId: number) => {
      if (gameState !== "playing" || isPaused) return;

      const newUserPattern = [...userPattern, cellId];
      setUserPattern(newUserPattern);

      // Flash cell
      setGrid((prevGrid) =>
        prevGrid.map((cell) => ({ ...cell, active: cell.id === cellId }))
      );
      setTimeout(() => {
        setGrid((prevGrid) =>
          prevGrid.map((cell) => ({ ...cell, active: false }))
        );
      }, 200);

      // Check if pattern matches so far
      const isCorrect = pattern[newUserPattern.length - 1] === cellId;

      if (!isCorrect) {
        // Wrong answer - check if we exceeded mistake limit
        playSound?.("error");
        const newMistakes = mistakesInStreak + 1;

        if (newMistakes > MAX_MISTAKES) {
          // Too many mistakes - reset to level 1
          setGameState("checking");
          setStreak(0);
          setMistakesInStreak(0);
          setCurrentLevel(1);
          setPatternLength(PATTERN_LENGTH_START);
          setTimeout(() => {
            setGameState("idle");
          }, 1500);
        } else {
          // Still have mistakes left - just mark mistake and continue
          setMistakesInStreak(newMistakes);
          setGameState("checking");
          setTimeout(() => {
            handleStart();
          }, 1000);
        }
        return;
      }

      // Check if pattern complete
      if (newUserPattern.length === pattern.length) {
        // Correct!
        playSound?.("success");
        const newStreak = streak + 1;
        setCorrectCount((prev) => prev + 1);
        setStreak(newStreak);
        setMistakesInStreak(0); // Reset mistakes on correct answer
        setGameState("checking");

        // Calculate and award points immediately
        const points = calculatePoints(currentLevel, newStreak, patternLength);
        onCorrect?.(points, currentLevel, newStreak);

        setTimeout(() => {
          // Next level
          setCurrentLevel((prev) => prev + 1);
          if (currentLevel % 3 === 0) {
            setPatternLength((prev) => prev + PATTERN_LENGTH_INCREMENT);
          }
          handleStart();
        }, 1000);
      }
    },
    [
      gameState,
      isPaused,
      userPattern,
      pattern,
      playSound,
      currentLevel,
      handleStart,
      streak,
      patternLength,
      onCorrect,
      calculatePoints,
      PATTERN_LENGTH_START,
      mistakesInStreak,
      MAX_MISTAKES,
    ]
  );

  // Handle pause/resume
  const togglePause = () => {
    setIsPaused(!isPaused);
  };

  // Handle reset
  const handleReset = () => {
    setGameState("idle");
    setCurrentLevel(1);
    setPatternLength(PATTERN_LENGTH_START);
    setPattern([]);
    setUserPattern([]);
    setCorrectCount(0);
    setStreak(0);
    setMistakesInStreak(0);
    setElapsedTime(0);
    setGrid(
      Array.from({ length: TOTAL_CELLS }, (_, i) => ({ id: i, active: false }))
    );
  };

  // Handle complete
  const handleComplete = () => {
    setGameState("complete");
    onSubmit(elapsedTime, correctCount);
  };

  return (
    <div className="h-full flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex-1 min-w-0">
          <h2 className="text-xl font-bold text-neon-orange font-[family-name:var(--font-orbitron)]">
            Pattern Memory Challenge
          </h2>
          <p className="text-sm text-foreground/60 mt-1">
            Watch the pattern and repeat it from memory
          </p>
        </div>
        {gameState !== "idle" && gameState !== "complete" && (
          <BigTimer
            initialTime={timeLimit}
            onTimeChange={setTimeRemaining}
            autoStart={false}
            isRunning={true}
            className="scale-75 flex-shrink-0 w-[240px]"
            size="md"
            variant="orange"
          />
        )}
      </div>

      {/* Game area */}
      <div className="flex-1 grid lg:grid-cols-3 gap-4">
        {/* Left: Stats */}
        <div className="space-y-4">
          <NeonCard className="p-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-foreground/60 text-sm">Level</span>
                <span className="text-3xl font-bold text-neon-orange">
                  {currentLevel}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-foreground/60 text-sm">
                  Pattern Length
                </span>
                <span className="text-xl font-bold text-neon-cyan">
                  {patternLength}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-foreground/60 text-sm flex items-center gap-1">
                  <Trophy className="w-5 h-5" /> Correct
                </span>
                <span className="text-xl font-bold text-neon-green">
                  {correctCount}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-foreground/60 text-sm flex items-center gap-1">
                  <Flame className="w-5 h-5" /> Streak
                </span>
                <span className="text-xl font-bold text-neon-red">
                  {streak}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-neon-cyan/20 pt-2 mt-2">
                <span className="text-foreground/60 text-sm flex items-center gap-1">
                  <Zap className="w-5 h-5" /> Next Pattern
                </span>
                <span className="text-lg font-bold text-neon-yellow">
                  +{calculatePoints(currentLevel, streak + 1, patternLength)}{" "}
                  pts
                </span>
              </div>
            </div>
          </NeonCard>

          {/* Instructions */}
          <NeonCard className="p-4">
            <h3 className="text-sm font-bold text-neon-orange mb-2 flex items-center gap-2">
              <Brain className="w-4 h-4" /> How to Play
            </h3>
            <div className="space-y-2 text-xs text-foreground/60">
              <p>1. Watch the highlighted pattern</p>
              <p>2. Wait for your turn</p>
              <p>3. Click cells in the same order</p>
              <p>4. Pattern gets longer each 3 levels</p>
            </div>
          </NeonCard>
        </div>

        {/* Center: Game Grid */}
        <div className="lg:col-span-2 flex flex-col items-center justify-center">
          <div className="relative">
            {/* Game State Indicator */}
            <AnimatePresence>
              {gameState === "showing" && (
                <motion.div
                  initial={{ opacity: 0, y: -20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 20 }}
                  className="absolute -top-12 left-1/2 -translate-x-1/2 flex items-center gap-2 text-neon-cyan"
                >
                  <Eye className="w-6 h-6" />
                  <span className="font-bold">WATCH CAREFULLY</span>
                </motion.div>
              )}
              {gameState === "playing" && (
                <motion.div
                  initial={{ opacity: 0, y: -20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 20 }}
                  className="absolute -top-12 left-1/2 -translate-x-1/2 flex items-center gap-2 text-neon-green"
                >
                  <Target className="w-6 h-6" />
                  <span className="font-bold">
                    YOUR TURN ({userPattern.length}/{pattern.length})
                  </span>
                </motion.div>
              )}
              {gameState === "checking" &&
                userPattern.length < pattern.length && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    className="absolute -top-12 left-1/2 -translate-x-1/2 text-neon-red font-bold text-xl"
                  >
                    WRONG!
                  </motion.div>
                )}
              {gameState === "checking" &&
                userPattern.length === pattern.length && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    className="absolute -top-12 left-1/2 -translate-x-1/2 text-neon-green font-bold text-xl"
                  >
                    CORRECT! +1
                  </motion.div>
                )}
            </AnimatePresence>

            {/* Grid */}
            <div
              className={cn(
                "grid gap-3 p-6 rounded-lg border-2",
                isPaused ? "opacity-50" : ""
              )}
              style={{
                gridTemplateColumns: `repeat(${GRID_SIZE}, 1fr)`,
                borderColor: "var(--neon-orange)",
              }}
            >
              {grid.map((cell) => (
                <motion.button
                  key={cell.id}
                  onClick={() => handleCellClick(cell.id)}
                  disabled={gameState !== "playing" || isPaused}
                  whileHover={
                    gameState === "playing" && !isPaused ? { scale: 1.05 } : {}
                  }
                  whileTap={
                    gameState === "playing" && !isPaused ? { scale: 0.95 } : {}
                  }
                  className={cn(
                    "w-20 h-20 sm:w-24 sm:h-24 md:w-28 md:h-28 lg:w-32 lg:h-32 rounded-lg transition-all duration-200",
                    "border-2",
                    cell.active
                      ? "bg-neon-orange border-neon-orange shadow-[0_0_20px_var(--neon-orange)]"
                      : "bg-background-secondary border-border hover:border-neon-orange/50",
                    gameState !== "playing" && "cursor-not-allowed"
                  )}
                />
              ))}
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center gap-3 mt-6">
            {gameState === "idle" && (
              <>
                <NeonButton variant="primary" size="lg" onClick={handleStart}>
                  <Play className="w-5 h-5 mr-2" />
                  Start Game
                </NeonButton>
                <NeonButton variant="primary" onClick={handleComplete}>
                  <Trophy className="w-5 h-5 mr-2" />
                  Submit Score
                </NeonButton>
              </>
            )}
            {(gameState === "showing" ||
              gameState === "playing" ||
              gameState === "checking") && (
              <>
                <NeonButton variant="secondary" onClick={togglePause}>
                  {isPaused ? (
                    <Play className="w-5 h-5" />
                  ) : (
                    <Pause className="w-5 h-5" />
                  )}
                </NeonButton>
                <NeonButton variant="outline" onClick={handleReset}>
                  <RotateCcw className="w-5 h-5 mr-2" />
                  Reset
                </NeonButton>
                <NeonButton variant="primary" onClick={handleComplete}>
                  <Trophy className="w-5 h-5 mr-2" />
                  Submit Score
                </NeonButton>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default PatternEngine;
