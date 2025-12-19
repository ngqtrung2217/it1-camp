"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Play,
  Pause,
  RotateCcw,
  Trophy,
  Zap,
  Target,
  Keyboard,
  CheckCircle,
  XCircle,
  TrendingUp,
  Timer,
} from "lucide-react";
import { NeonButton, NeonCard } from "@/components/ui";
import { cn, playSound } from "@/lib/utils";

// ================
// Types
// ================
interface TypingEngineProps {
  taskId: string;
  textContent: string;
  language?: string;
  difficulty?: "easy" | "medium" | "hard";
  timeLimit: number; // in seconds
  onSubmit: (wpm: number, accuracy: number, time: number) => void;
  onTimeUp?: () => void;
}

interface Stats {
  wpm: number; // words per minute
  accuracy: number; // percentage
  correctChars: number;
  incorrectChars: number;
  totalChars: number;
  timeElapsed: number;
}

// ================
// Typing Speed Challenge Engine
// ================
export function TypingEngine({
  taskId,
  textContent,
  language = "javascript",
  difficulty = "medium",
  timeLimit,
  onSubmit,
  onTimeUp,
}: TypingEngineProps) {
  const [gameState, setGameState] = useState<"ready" | "playing" | "complete">(
    "ready"
  );
  const [userInput, setUserInput] = useState("");
  const [startTime, setStartTime] = useState<number | null>(null);
  const [timeElapsed, setTimeElapsed] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [currentCharIndex, setCurrentCharIndex] = useState(0);
  const [errors, setErrors] = useState<number[]>([]);
  const [stats, setStats] = useState<Stats>({
    wpm: 0,
    accuracy: 100,
    correctChars: 0,
    incorrectChars: 0,
    totalChars: 0,
    timeElapsed: 0,
  });

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const displayRef = useRef<HTMLPreElement>(null);

  // Calculate stats
  const calculateStats = useCallback(
    (input: string, elapsed: number): Stats => {
      const correctChars = input
        .split("")
        .filter((char, i) => char === textContent[i]).length;
      const incorrectChars = input.length - correctChars;
      const totalChars = input.length;

      // WPM = (correct characters / 5) / (time in minutes)
      const minutes = elapsed / 60;
      const wpm = minutes > 0 ? Math.round(correctChars / 5 / minutes) : 0;

      // Accuracy = (correct / total) * 100
      const accuracy =
        totalChars > 0 ? Math.round((correctChars / totalChars) * 100) : 100;

      return {
        wpm,
        accuracy,
        correctChars,
        incorrectChars,
        totalChars,
        timeElapsed: elapsed,
      };
    },
    [textContent]
  );

  // Timer for elapsed time and stats update
  useEffect(() => {
    if (gameState !== "playing" || isPaused || !startTime) return;

    timerRef.current = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startTime) / 1000);
      setTimeElapsed(elapsed);

      // Update stats in real-time
      const newStats = calculateStats(userInput, elapsed);
      setStats(newStats);

      // Check time limit - auto-complete when time is up
      if (elapsed >= timeLimit) {
        if (timerRef.current) {
          clearInterval(timerRef.current);
        }
        setStats(newStats);
        setGameState("complete");
        playSound("error");
        // Auto-submit when time is up
        onSubmit(newStats.wpm, newStats.accuracy, elapsed);
        if (onTimeUp) {
          onTimeUp();
        }
      }
    }, 100);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [gameState, isPaused, startTime, userInput, calculateStats]);

  // Auto-scroll to current character with lookahead
  useEffect(() => {
    if (displayRef.current && currentCharIndex > 0) {
      // Scroll to a position ahead of current character for better UX
      // Show ~50 characters ahead when possible
      const lookaheadIndex = Math.min(
        currentCharIndex + 50,
        textContent.length - 1
      );
      
      const targetChar = displayRef.current.querySelector(
        `[data-index="${lookaheadIndex}"]`
      );
      
      if (targetChar) {
        // Scroll so the lookahead character is near the bottom of viewport
        targetChar.scrollIntoView({ behavior: "smooth", block: "end" });
      } else {
        // Fallback to current character if lookahead not found
        const currentChar = displayRef.current.querySelector(
          `[data-index="${currentCharIndex}"]`
        );
        if (currentChar) {
          currentChar.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      }
    }
  }, [currentCharIndex, textContent.length]);

  // Handle input change
  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    if (gameState !== "playing" || isPaused) return;

    const value = e.target.value;
    setUserInput(value);
    setCurrentCharIndex(value.length);

    // Track errors
    const newErrors: number[] = [];
    for (let i = 0; i < value.length; i++) {
      if (value[i] !== textContent[i]) {
        newErrors.push(i);
      }
    }
    setErrors(newErrors);

    // Play sound for correct/incorrect
    if (value.length > userInput.length) {
      const lastIndex = value.length - 1;
      if (value[lastIndex] === textContent[lastIndex]) {
        playSound("tick");
      } else {
        playSound("error");
      }
    }

    // Check if completed (reached end of text, even with errors)
    if (value.length >= textContent.length) {
      handleComplete();
    }
  };

  // Start game
  const handleStart = () => {
    setGameState("playing");
    setStartTime(Date.now());
    setUserInput("");
    setCurrentCharIndex(0);
    setErrors([]);
    setTimeElapsed(0);
    playSound("start");

    // Focus textarea
    setTimeout(() => textareaRef.current?.focus(), 100);
  };

  // Complete game
  const handleComplete = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }

    const finalElapsed = startTime
      ? Math.floor((Date.now() - startTime) / 1000)
      : timeElapsed;
    const finalStats = calculateStats(userInput, finalElapsed);
    setStats(finalStats);
    setGameState("complete");
    playSound("success");

    // Submit results
    onSubmit(finalStats.wpm, finalStats.accuracy, finalElapsed);
  };

  // Reset game
  const handleReset = () => {
    setGameState("ready");
    setUserInput("");
    setCurrentCharIndex(0);
    setErrors([]);
    setTimeElapsed(0);
    setStartTime(null);
    setStats({
      wpm: 0,
      accuracy: 100,
      correctChars: 0,
      incorrectChars: 0,
      totalChars: 0,
      timeElapsed: 0,
    });
  };

  // Render character with styling
  const renderChar = (char: string, index: number) => {
    const isTyped = index < userInput.length;
    const isCorrect = isTyped && userInput[index] === char;
    const isIncorrect = isTyped && userInput[index] !== char;
    const isCurrent = index === currentCharIndex;

    return (
      <span
        key={index}
        data-index={index}
        className={cn(
          "transition-colors",
          isCurrent && "bg-neon-yellow/20 animate-pulse",
          isCorrect && "text-neon-green",
          isIncorrect && "text-neon-red bg-neon-red/10",
          !isTyped && "text-foreground/50"
        )}
      >
        {char === "\n" ? "↵\n" : char === " " ? "·" : char}
      </span>
    );
  };

  return (
    <div className="h-full flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-neon-yellow font-[family-name:var(--font-orbitron)]">
            Typing Speed Challenge
          </h2>
          <p className="text-sm text-foreground/60 mt-1">
            {language === "vietnamese"
              ? "Tiếng Việt"
              : language === "english"
              ? "English"
              : language.charAt(0).toUpperCase() + language.slice(1)}{" "}
            • Type{" "}
            {language === "vietnamese" || language === "english"
              ? "the text"
              : "the code"}{" "}
            exactly
          </p>
        </div>

        <div className="flex items-center gap-3">
          <NeonButton
            variant="outline"
            size="sm"
            onClick={() => setIsPaused(!isPaused)}
            disabled={gameState !== "playing"}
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
          <div className="text-xs text-foreground/50 mb-1">WPM</div>
          <div className="text-2xl font-bold text-neon-cyan flex items-center justify-center gap-1">
            <Zap className="w-5 h-5" />
            {stats.wpm}
          </div>
        </NeonCard>
        <NeonCard className="p-3 text-center">
          <div className="text-xs text-foreground/50 mb-1">Accuracy</div>
          <div className="text-2xl font-bold text-neon-green">
            {stats.accuracy}%
          </div>
        </NeonCard>
        <NeonCard className="p-3 text-center">
          <div className="text-xs text-foreground/50 mb-1">Progress</div>
          <div className="text-2xl font-bold text-neon-yellow">
            {Math.round((userInput.length / textContent.length) * 100)}%
          </div>
        </NeonCard>
        <NeonCard className="p-3 text-center">
          <div className="text-xs text-foreground/50 mb-1">Errors</div>
          <div className="text-2xl font-bold text-neon-red">
            {errors.length}
          </div>
        </NeonCard>
      </div>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-h-0">
        {gameState === "ready" && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex-1 flex items-center justify-center"
          >
            <div className="text-center">
              <Keyboard className="w-20 h-20 text-neon-yellow mx-auto mb-6" />
              <h3 className="text-2xl font-bold text-neon-yellow mb-4">
                Ready to Type?
              </h3>
              <p className="text-foreground/60 mb-2 max-w-md">
                Type the{" "}
                {language === "vietnamese" || language === "english"
                  ? "text"
                  : "code snippet"}{" "}
                as fast and accurately as you can.
              </p>
              <p className="text-sm text-foreground/40 mb-8">
                • Spaces shown as <span className="text-neon-cyan">·</span>
                <br />• Enter/newlines shown as{" "}
                <span className="text-neon-cyan">↵</span>
                <br />• Green = correct, Red = error
              </p>
              <NeonButton variant="primary" size="lg" onClick={handleStart}>
                <Play className="w-5 h-5 mr-2" />
                Start Typing
              </NeonButton>
            </div>
          </motion.div>
        )}

        {gameState === "complete" && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex-1 flex items-center justify-center"
          >
            <div className="text-center">
              <Trophy className="w-16 h-16 text-neon-yellow mx-auto mb-6" />
              <h3 className="text-2xl font-bold text-neon-green mb-4">
                {stats.accuracy === 100 ? "Perfect!" : "Challenge Complete!"}
              </h3>

              <div className="grid grid-cols-3 gap-4 mb-8 max-w-2xl mx-auto">
                <NeonCard variant="cyan" className="p-4">
                  <Zap className="w-8 h-8 text-neon-cyan mx-auto mb-2" />
                  <div className="text-3xl font-bold">{stats.wpm}</div>
                  <div className="text-xs text-foreground/50">Words/Min</div>
                </NeonCard>
                <NeonCard variant="green" className="p-4">
                  <Target className="w-8 h-8 text-neon-green mx-auto mb-2" />
                  <div className="text-3xl font-bold">{stats.accuracy}%</div>
                  <div className="text-xs text-foreground/50">Accuracy</div>
                </NeonCard>
                <NeonCard variant="purple" className="p-4">
                  <Timer className="w-8 h-8 text-neon-purple mx-auto mb-2" />
                  <div className="text-3xl font-bold">{stats.timeElapsed}s</div>
                  <div className="text-xs text-foreground/50">Time</div>
                </NeonCard>
              </div>

              <div className="flex gap-4 justify-center">
                <NeonButton variant="secondary" onClick={handleReset}>
                  <RotateCcw className="w-4 h-4 mr-2" />
                  Try Again
                </NeonButton>
                <NeonButton
                  variant="primary"
                  onClick={() =>
                    onSubmit(stats.wpm, stats.accuracy, stats.timeElapsed)
                  }
                >
                  <Trophy className="w-4 h-4 mr-2" />
                  Submit Score
                </NeonButton>
              </div>
            </div>
          </motion.div>
        )}

        {gameState === "playing" && (
          <div className="flex-1 flex flex-col gap-4">
            {/* Target text display */}
            <NeonCard className="flex-1 p-6 overflow-auto">
              <h3 className="text-sm font-bold text-neon-yellow mb-3 flex items-center gap-2">
                <Target className="w-4 h-4" />
                Target{" "}
                {language === "vietnamese" || language === "english"
                  ? "Text"
                  : "Code"}
                :
              </h3>
              <pre
                ref={displayRef}
                className={cn(
                  "text-lg md:text-xl leading-relaxed whitespace-pre-wrap",
                  language === "vietnamese" || language === "english"
                    ? "font-sans"
                    : "font-mono"
                )}
              >
                {textContent.split("").map((char, i) => renderChar(char, i))}
              </pre>
            </NeonCard>

            {/* User input area */}
            <NeonCard className="p-4">
              <h3 className="text-sm font-bold text-neon-cyan mb-2 flex items-center gap-2">
                <Keyboard className="w-4 h-4" />
                Your Input:
              </h3>
              <textarea
                ref={textareaRef}
                value={userInput}
                onChange={handleInputChange}
                disabled={isPaused}
                className="w-full h-40 md:h-48 px-4 py-3 bg-black/50 border border-border rounded-lg focus:border-neon-cyan font-mono text-lg md:text-xl resize-none outline-none"
                placeholder="Start typing here..."
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
              />
            </NeonCard>
          </div>
        )}
      </div>

      {/* Instructions */}
      {gameState === "playing" && (
        <NeonCard className="p-3">
          <div className="flex items-center gap-6 justify-center text-sm text-foreground/60">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-neon-green" />
              <span>Correct chars: {stats.correctChars}</span>
            </div>
            <div className="flex items-center gap-2">
              <XCircle className="w-4 h-4 text-neon-red" />
              <span>Errors: {errors.length}</span>
            </div>
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-neon-cyan" />
              <span>Live WPM: {stats.wpm}</span>
            </div>
          </div>
        </NeonCard>
      )}
    </div>
  );
}

export default TypingEngine;
