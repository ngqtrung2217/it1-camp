"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Box,
  Trophy,
  Play,
  RefreshCw,
  Eye,
  EyeOff,
  CheckCircle,
  XCircle,
  Star,
  Zap,
} from "lucide-react";
import { NeonCard, NeonButton, GlitchText, StatusBadge, BlindOverlay, useBlindMode } from "@/components/ui";
import { BigTimer } from "@/components/ui/Timer";
import {
  getTasksByType,
  createSession,
  submitSession,
  logActivity,
  type Task,
  type Session,
} from "@/lib/supabase-service";
import toast from "react-hot-toast";

// Color palette for Rubik patterns
const COLORS = [
  { name: "red", value: "#FF073A", glow: "shadow-[0_0_10px_#FF073A]" },
  { name: "green", value: "#39FF14", glow: "shadow-[0_0_10px_#39FF14]" },
  { name: "blue", value: "#00E5FF", glow: "shadow-[0_0_10px_#00E5FF]" },
  { name: "yellow", value: "#FFD700", glow: "shadow-[0_0_10px_#FFD700]" },
  { name: "purple", value: "#BF00FF", glow: "shadow-[0_0_10px_#BF00FF]" },
  { name: "orange", value: "#FF6B35", glow: "shadow-[0_0_10px_#FF6B35]" },
];

interface Cell {
  colorIndex: number;
}

interface GameState {
  round: number;
  totalRounds: number;
  pattern: Cell[];
  userPattern: Cell[];
  phase: "memorize" | "input" | "result";
  isCorrect: boolean | null;
  streak: number;
  memorizeTime: number;
}

const GRID_SIZE = 3;
const TOTAL_CELLS = GRID_SIZE * GRID_SIZE;
const INITIAL_MEMORIZE_TIME = 5; // seconds
const MIN_MEMORIZE_TIME = 2;
const MEMORIZE_DECREASE = 0.3;

export default function RubikChallengePage() {
  const router = useRouter();
  const blindMode = useBlindMode();

  // State
  const [loading, setLoading] = useState(true);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [gameStarted, setGameStarted] = useState(false);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(180);
  const [teamId] = useState<string | null>(null);
  const [gameComplete, setGameComplete] = useState(false);

  // Game state
  const [gameState, setGameState] = useState<GameState>({
    round: 1,
    totalRounds: 10,
    pattern: [],
    userPattern: [],
    phase: "memorize",
    isCorrect: null,
    streak: 0,
    memorizeTime: INITIAL_MEMORIZE_TIME,
  });

  const [selectedColor, setSelectedColor] = useState(0);
  const [showPattern, setShowPattern] = useState(true);
  const [memorizeCountdown, setMemorizeCountdown] = useState(
    INITIAL_MEMORIZE_TIME
  );

  // Load tasks
  useEffect(() => {
    async function loadTasks() {
      const rubikTasks = await getTasksByType("rubik");
      setTasks(rubikTasks);
      if (rubikTasks.length > 0) {
        selectTask(rubikTasks[0]);
      }
      setLoading(false);
    }
    loadTasks();
  }, []);

  const selectTask = (task: Task) => {
    setSelectedTask(task);
    setTimeLeft(task.time_limit);

    // Get rounds from task config
    const config = task.config as { rounds?: number } | null;
    setGameState((prev) => ({
      ...prev,
      totalRounds: config?.rounds || 10,
    }));
  };

  // Generate random pattern
  const generatePattern = useCallback((): Cell[] => {
    const pattern: Cell[] = [];
    for (let i = 0; i < TOTAL_CELLS; i++) {
      pattern.push({
        colorIndex: Math.floor(Math.random() * COLORS.length),
      });
    }
    return pattern;
  }, []);

  // Initialize empty user pattern
  const initUserPattern = useCallback((): Cell[] => {
    return Array(TOTAL_CELLS)
      .fill(null)
      .map(() => ({ colorIndex: -1 }));
  }, []);

  // Start new round
  const startRound = useCallback(() => {
    const newPattern = generatePattern();
    const newMemorizeTime = Math.max(
      MIN_MEMORIZE_TIME,
      INITIAL_MEMORIZE_TIME - (gameState.round - 1) * MEMORIZE_DECREASE
    );

    setGameState((prev) => ({
      ...prev,
      pattern: newPattern,
      userPattern: initUserPattern(),
      phase: "memorize",
      isCorrect: null,
      memorizeTime: newMemorizeTime,
    }));
    setShowPattern(true);
    setMemorizeCountdown(Math.ceil(newMemorizeTime));
  }, [generatePattern, initUserPattern, gameState.round]);

  // Memorize phase countdown
  useEffect(() => {
    if (!gameStarted || gameState.phase !== "memorize") return;

    const timer = setInterval(() => {
      setMemorizeCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setShowPattern(false);
          setGameState((p) => ({ ...p, phase: "input" }));
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [gameStarted, gameState.phase, gameState.round]);

  // Start game
  const startGame = async () => {
    if (!selectedTask) return;

    setGameStarted(true);
    setScore(0);
    setGameComplete(false);
    setGameState((prev) => ({
      ...prev,
      round: 1,
      streak: 0,
      memorizeTime: INITIAL_MEMORIZE_TIME,
    }));

    if (teamId) {
      const newSession = await createSession({
        team_id: teamId,
        task_id: selectedTask.id,
        device_id: null,
        start_time: new Date().toISOString(),
        end_time: null,
        score: 0,
        submission_data: null,
        status: "in_progress",
      });
      setSession(newSession);
    }

    await logActivity("session_started", {
      task_id: selectedTask.id,
      task_title: selectedTask.title,
    });

    toast.success("Game started! Memorize the pattern!");
    startRound();
  };

  // Handle cell click
  const handleCellClick = (index: number) => {
    if (gameState.phase !== "input") return;

    setGameState((prev) => {
      const newUserPattern = [...prev.userPattern];
      newUserPattern[index] = { colorIndex: selectedColor };
      return { ...prev, userPattern: newUserPattern };
    });
  };

  // Check pattern
  const checkPattern = () => {
    const isCorrect = gameState.pattern.every(
      (cell, index) =>
        cell.colorIndex === gameState.userPattern[index].colorIndex
    );

    // Calculate points
    let points = 0;
    if (isCorrect) {
      const basePoints = 10;
      const streakBonus = Math.min(gameState.streak, 5) * 2;
      const timeBonus = Math.floor(memorizeCountdown * 2);
      points = basePoints + streakBonus + timeBonus;
    }

    setScore((prev) => prev + points);
    setGameState((prev) => ({
      ...prev,
      phase: "result",
      isCorrect,
      streak: isCorrect ? prev.streak + 1 : 0,
    }));

    if (isCorrect) {
      toast.success(
        `+${points} points! ${
          gameState.streak > 0 ? `Streak: ${gameState.streak + 1}x` : ""
        }`
      );
    } else {
      toast.error("Wrong pattern!");
    }
  };

  // Next round or end game
  const nextRound = async () => {
    if (gameState.round >= gameState.totalRounds) {
      // Game complete
      setGameComplete(true);
      setGameStarted(false);

      if (session) {
        await submitSession(session.id, score, {
          rounds: gameState.round,
          maxStreak: gameState.streak,
        });
      }

      await logActivity("session_completed", {
        task_id: selectedTask?.id,
        score,
        rounds: gameState.totalRounds,
      });

      toast.success("Game Complete!");
    } else {
      // Next round
      setGameState((prev) => ({
        ...prev,
        round: prev.round + 1,
      }));

      // Small delay before starting next round
      setTimeout(startRound, 500);
    }
  };

  const handleTimeUp = async () => {
    toast.error("Time is up!");
    setGameComplete(true);
    setGameStarted(false);

    if (session) {
      await submitSession(session.id, score, {
        rounds: gameState.round,
        incomplete: true,
      });
    }
  };

  const resetGame = () => {
    setGameComplete(false);
    setScore(0);
    setGameState({
      round: 1,
      totalRounds: 10,
      pattern: [],
      userPattern: [],
      phase: "memorize",
      isCorrect: null,
      streak: 0,
      memorizeTime: INITIAL_MEMORIZE_TIME,
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-12 h-12 border-4 border-neon-orange/30 border-t-neon-orange rounded-full animate-spin mx-auto" />
          <p className="text-foreground/50">Loading pattern challenge...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-background-secondary/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <NeonButton
                variant="outline"
                size="sm"
                onClick={() => router.push("/station")}
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back
              </NeonButton>
              <div className="flex items-center gap-2">
                <Box className="w-6 h-6 text-neon-orange" />
                <GlitchText
                  text="PATTERN CHALLENGE"
                  className="text-xl text-neon-orange"
                />
              </div>
            </div>

            <div className="flex items-center gap-4">
              {gameStarted && (
                <>
                  <BigTimer
                    initialTime={timeLeft}
                    isRunning={gameStarted}
                    onComplete={handleTimeUp}
                    variant="orange"
                    size="sm"
                  />
                  <div className="px-3 py-1 rounded-lg bg-foreground/10 text-sm">
                    Round {gameState.round}/{gameState.totalRounds}
                  </div>
                </>
              )}
              <div className="flex items-center gap-2">
                <Trophy className="w-5 h-5 text-neon-orange" />
                <span className="font-bold text-neon-orange font-[family-name:var(--font-orbitron)]">
                  {score}
                </span>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6">
        {!gameStarted && !gameComplete ? (
          // Task Selection
          <div className="max-w-2xl mx-auto space-y-6">
            <NeonCard className="p-6">
              <h2 className="text-lg font-medium mb-4">Select Challenge</h2>
              <div className="space-y-3">
                {tasks.map((task) => (
                  <motion.button
                    key={task.id}
                    onClick={() => selectTask(task)}
                    className={`w-full p-4 rounded-lg border transition-all text-left ${
                      selectedTask?.id === task.id
                        ? "bg-neon-orange/20 border-neon-orange"
                        : "bg-background-secondary/30 border-border hover:border-neon-orange/50"
                    }`}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-medium">{task.title}</h3>
                        <p className="text-sm text-foreground/50 mt-1">
                          {task.description}
                        </p>
                      </div>
                      <div className="text-right">
                        <StatusBadge
                          status={task.difficulty}
                          variant={
                            task.difficulty === "easy"
                              ? "success"
                              : task.difficulty === "medium"
                              ? "warning"
                              : "error"
                          }
                        />
                        <div className="text-xs text-foreground/50 mt-1">
                          {task.time_limit}s • {task.max_score}pts
                        </div>
                      </div>
                    </div>
                  </motion.button>
                ))}
              </div>
            </NeonCard>

            {selectedTask && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <NeonCard className="p-6">
                  <h3 className="font-medium mb-3">How to Play</h3>
                  <ul className="space-y-2 text-sm text-foreground/70">
                    <li className="flex items-start gap-2">
                      <Eye className="w-4 h-4 mt-0.5 text-neon-cyan" />
                      Memorize the pattern shown on the grid
                    </li>
                    <li className="flex items-start gap-2">
                      <Box className="w-4 h-4 mt-0.5 text-neon-purple" />
                      Recreate the pattern by clicking cells and selecting
                      colors
                    </li>
                    <li className="flex items-start gap-2">
                      <Zap className="w-4 h-4 mt-0.5 text-neon-orange" />
                      Build streaks for bonus points!
                    </li>
                  </ul>
                </NeonCard>

                <NeonButton
                  variant="primary"
                  size="lg"
                  onClick={startGame}
                  className="w-full gap-2 mt-4"
                >
                  <Play className="w-5 h-5" />
                  Start Game
                </NeonButton>
              </motion.div>
            )}
          </div>
        ) : gameComplete ? (
          // Result Screen
          <div className="max-w-2xl mx-auto">
            <NeonCard className="p-8 text-center">
              <div className="mb-6">
                <div className="w-20 h-20 mx-auto rounded-full bg-neon-orange/20 flex items-center justify-center mb-4">
                  <Star className="w-10 h-10 text-neon-orange" />
                </div>
                <GlitchText
                  text="GAME COMPLETE!"
                  className="text-2xl text-neon-orange mb-2"
                />
                <p className="text-foreground/50">
                  {gameState.round}/{gameState.totalRounds} rounds completed
                </p>
              </div>

              <div className="text-5xl font-bold text-neon-orange font-[family-name:var(--font-orbitron)] mb-6">
                {score}
                <span className="text-lg text-foreground/50 ml-2">points</span>
              </div>

              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="bg-background-secondary/30 rounded-lg p-4">
                  <div className="text-2xl font-bold text-neon-cyan">
                    {gameState.round}
                  </div>
                  <div className="text-sm text-foreground/50">Rounds</div>
                </div>
                <div className="bg-background-secondary/30 rounded-lg p-4">
                  <div className="text-2xl font-bold text-neon-green">
                    {gameState.streak}
                  </div>
                  <div className="text-sm text-foreground/50">Best Streak</div>
                </div>
              </div>

              <div className="flex gap-3">
                <NeonButton
                  variant="secondary"
                  onClick={resetGame}
                  className="flex-1"
                >
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Play Again
                </NeonButton>
                <NeonButton
                  variant="primary"
                  onClick={() => router.push("/station")}
                  className="flex-1"
                >
                  Back to Menu
                </NeonButton>
              </div>
            </NeonCard>
          </div>
        ) : (
          // Game Active
          <div className="max-w-xl mx-auto space-y-6">
            {/* Phase Indicator */}
            <div className="text-center">
              <AnimatePresence mode="wait">
                {gameState.phase === "memorize" ? (
                  <motion.div
                    key="memorize"
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 20 }}
                    className="flex items-center justify-center gap-3"
                  >
                    <Eye className="w-6 h-6 text-neon-cyan" />
                    <span className="text-xl font-medium">Memorize!</span>
                    <div className="w-10 h-10 rounded-full bg-neon-cyan/20 flex items-center justify-center text-neon-cyan font-bold">
                      {memorizeCountdown}
                    </div>
                  </motion.div>
                ) : gameState.phase === "input" ? (
                  <motion.div
                    key="input"
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 20 }}
                    className="flex items-center justify-center gap-3"
                  >
                    <EyeOff className="w-6 h-6 text-neon-purple" />
                    <span className="text-xl font-medium">
                      Recreate the pattern!
                    </span>
                  </motion.div>
                ) : (
                  <motion.div
                    key="result"
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="flex items-center justify-center gap-3"
                  >
                    {gameState.isCorrect ? (
                      <>
                        <CheckCircle className="w-8 h-8 text-neon-green" />
                        <span className="text-2xl font-bold text-neon-green">
                          Correct!
                        </span>
                      </>
                    ) : (
                      <>
                        <XCircle className="w-8 h-8 text-neon-red" />
                        <span className="text-2xl font-bold text-neon-red">
                          Wrong!
                        </span>
                      </>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Grid */}
            <BlindOverlay
              isEnabled={blindMode.isEnabled && gameState.phase === "input"}
              countdownSeconds={blindMode.countdownSeconds}
            >
              <NeonCard className="p-6">
                <div
                  className="grid gap-2 mx-auto"
                  style={{
                    gridTemplateColumns: `repeat(${GRID_SIZE}, 1fr)`,
                    maxWidth: "300px",
                  }}
                >
                {(gameState.phase === "memorize" || gameState.phase === "result"
                  ? gameState.pattern
                  : gameState.userPattern
                ).map((cell, index) => {
                  const color =
                    cell.colorIndex >= 0 ? COLORS[cell.colorIndex] : null;
                  const isWrong =
                    gameState.phase === "result" &&
                    !gameState.isCorrect &&
                    gameState.userPattern[index].colorIndex !==
                      gameState.pattern[index].colorIndex;

                  return (
                    <motion.button
                      key={index}
                      onClick={() => handleCellClick(index)}
                      disabled={gameState.phase !== "input"}
                      className={`aspect-square rounded-lg border-2 transition-all ${
                        color
                          ? `${color.glow} border-transparent`
                          : "border-border bg-background-secondary/30"
                      } ${
                        gameState.phase === "input"
                          ? "cursor-pointer hover:scale-105"
                          : "cursor-default"
                      } ${
                        isWrong
                          ? "ring-2 ring-neon-red ring-offset-2 ring-offset-background"
                          : ""
                      }`}
                      style={{
                        backgroundColor: color?.value || "transparent",
                      }}
                      whileHover={
                        gameState.phase === "input" ? { scale: 1.05 } : {}
                      }
                      whileTap={
                        gameState.phase === "input" ? { scale: 0.95 } : {}
                      }
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ delay: index * 0.05 }}
                    />
                  );
                })}
              </div>
            </NeonCard>
            </BlindOverlay>

            {/* Color Palette (only during input phase) */}
            {gameState.phase === "input" && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <NeonCard className="p-4">
                  <p className="text-sm text-foreground/50 mb-3 text-center">
                    Select color to paint:
                  </p>
                  <div className="flex justify-center gap-2 flex-wrap">
                    {COLORS.map((color, index) => (
                      <motion.button
                        key={color.name}
                        onClick={() => setSelectedColor(index)}
                        className={`w-10 h-10 rounded-lg transition-all ${
                          color.glow
                        } ${
                          selectedColor === index
                            ? "ring-2 ring-white ring-offset-2 ring-offset-background scale-110"
                            : ""
                        }`}
                        style={{ backgroundColor: color.value }}
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                      />
                    ))}
                  </div>
                </NeonCard>
              </motion.div>
            )}

            {/* Actions */}
            {gameState.phase === "input" && (
              <NeonButton
                variant="primary"
                size="lg"
                onClick={checkPattern}
                className="w-full gap-2"
              >
                <CheckCircle className="w-5 h-5" />
                Check Pattern
              </NeonButton>
            )}

            {gameState.phase === "result" && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
              >
                {/* Show correct pattern if wrong */}
                {!gameState.isCorrect && (
                  <NeonCard className="p-4 mb-4">
                    <p className="text-sm text-foreground/50 mb-3 text-center">
                      Correct pattern:
                    </p>
                    <div
                      className="grid gap-1 mx-auto"
                      style={{
                        gridTemplateColumns: `repeat(${GRID_SIZE}, 1fr)`,
                        maxWidth: "150px",
                      }}
                    >
                      {gameState.pattern.map((cell, index) => {
                        const color = COLORS[cell.colorIndex];
                        return (
                          <div
                            key={index}
                            className="aspect-square rounded"
                            style={{ backgroundColor: color.value }}
                          />
                        );
                      })}
                    </div>
                  </NeonCard>
                )}

                <NeonButton
                  variant="primary"
                  size="lg"
                  onClick={nextRound}
                  className="w-full gap-2"
                >
                  {gameState.round >= gameState.totalRounds ? (
                    <>
                      <Trophy className="w-5 h-5" />
                      See Results
                    </>
                  ) : (
                    <>
                      <Play className="w-5 h-5" />
                      Next Round
                    </>
                  )}
                </NeonButton>
              </motion.div>
            )}

            {/* Streak indicator */}
            {gameState.streak > 0 && gameState.phase !== "result" && (
              <motion.div
                initial={{ opacity: 0, scale: 0 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-center"
              >
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-neon-orange/20 text-neon-orange">
                  <Zap className="w-4 h-4" />
                  <span className="font-medium">
                    Streak: {gameState.streak}x
                  </span>
                </div>
              </motion.div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
