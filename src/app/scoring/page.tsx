"use client";

import React, { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Trophy,
  Sparkles,
  Target,
  Timer,
  Zap,
  Home,
  Brain,
  Code,
  Palette,
  Grid3x3,
  Keyboard,
  Layers,
  Calculator,
  CheckCircle,
  XCircle,
  Star,
  Flame,
  Bomb,
  Flag,
} from "lucide-react";
import { NeonButton, GlitchText } from "@/components/ui";
import { SessionService, TaskService } from "@/lib/supabase-service";
import toast from "react-hot-toast";
import confetti from "canvas-confetti";
import type { Session, Task } from "@/types/database";

// ============== GAME-SPECIFIC EFFECTS ==============

// Draw Effect - AI Brain scanning animation
function DrawEffect({
  score,
  isAnimating,
}: {
  score: number;
  isAnimating: boolean;
}) {
  return (
    <div className="relative w-32 h-32 mx-auto mb-6">
      <motion.div
        className="absolute inset-0 flex items-center justify-center"
        animate={isAnimating ? { scale: [1, 1.1, 1] } : {}}
        transition={{ duration: 0.5, repeat: isAnimating ? Infinity : 0 }}
      >
        <Brain className="w-20 h-20 text-neon-purple" />
      </motion.div>
      {isAnimating && (
        <>
          {[0, 1, 2].map((i) => (
            <motion.div
              key={i}
              className="absolute inset-0 rounded-full border-2 border-neon-purple/50"
              initial={{ scale: 0.5, opacity: 1 }}
              animate={{ scale: 2, opacity: 0 }}
              transition={{
                duration: 1.5,
                repeat: Infinity,
                delay: i * 0.5,
                ease: "easeOut",
              }}
            />
          ))}
          <div className="absolute inset-0">
            {[...Array(8)].map((_, i) => (
              <motion.div
                key={i}
                className="absolute w-2 h-2 bg-neon-purple rounded-full"
                style={{ left: "50%", top: "50%" }}
                animate={{
                  x: [0, Math.cos((i * Math.PI) / 4) * 60],
                  y: [0, Math.sin((i * Math.PI) / 4) * 60],
                  opacity: [1, 0],
                }}
                transition={{ duration: 1, repeat: Infinity, delay: i * 0.1 }}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// Code Effect - Test case check animation
function CodeEffect({
  score,
  isAnimating,
}: {
  score: number;
  isAnimating: boolean;
}) {
  const testCases = 5;
  const passedTests = Math.ceil((score / 1000) * testCases);
  return (
    <div className="relative w-48 mx-auto mb-6">
      <div className="bg-black/80 rounded-lg border border-neon-green/30 p-3">
        <div className="flex gap-1.5 mb-2">
          <div className="w-2.5 h-2.5 rounded-full bg-neon-red" />
          <div className="w-2.5 h-2.5 rounded-full bg-neon-yellow" />
          <div className="w-2.5 h-2.5 rounded-full bg-neon-green" />
        </div>
        <div className="space-y-1 font-mono text-xs">
          {[...Array(testCases)].map((_, i) => (
            <motion.div
              key={i}
              className="flex items-center gap-2"
              initial={{ opacity: 0, x: -10 }}
              animate={isAnimating ? { opacity: 1, x: 0 } : {}}
              transition={{ delay: i * 0.3 }}
            >
              {isAnimating && (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: i * 0.3 + 0.2 }}
                >
                  {i < passedTests ? (
                    <CheckCircle className="w-3 h-3 text-neon-green" />
                  ) : (
                    <XCircle className="w-3 h-3 text-neon-red" />
                  )}
                </motion.div>
              )}
              <span
                className={
                  i < passedTests ? "text-neon-green" : "text-neon-red"
                }
              >
                Test {i + 1}: {i < passedTests ? "PASSED" : "FAILED"}
              </span>
            </motion.div>
          ))}
        </div>
      </div>
      {isAnimating && (
        <div className="absolute -inset-4 overflow-hidden pointer-events-none">
          {["</>", "{}", "[]", "=>", "if", "()"].map((char, i) => (
            <motion.span
              key={i}
              className="absolute text-neon-green/30 font-mono text-sm"
              style={{ left: `${(i * 15) % 100}%`, top: "100%" }}
              animate={{ y: [0, -150], opacity: [0, 1, 0] }}
              transition={{ duration: 2, repeat: Infinity, delay: i * 0.3 }}
            >
              {char}
            </motion.span>
          ))}
        </div>
      )}
    </div>
  );
}

// Rubik Effect - Cube rotation animation
function RubikEffect({
  score,
  isAnimating,
}: {
  score: number;
  isAnimating: boolean;
}) {
  const colors = [
    "bg-red-500",
    "bg-blue-500",
    "bg-green-500",
    "bg-yellow-500",
    "bg-orange-500",
    "bg-white",
  ];
  return (
    <div className="relative w-32 h-32 mx-auto mb-6">
      <motion.div
        className="relative w-full h-full"
        animate={isAnimating ? { rotateY: [0, 360], rotateX: [0, 180] } : {}}
        transition={{
          duration: 3,
          repeat: isAnimating ? Infinity : 0,
          ease: "linear",
        }}
      >
        <div className="absolute inset-0 grid grid-cols-3 gap-1 p-2">
          {[...Array(9)].map((_, i) => (
            <motion.div
              key={i}
              className={`${colors[i % colors.length]} rounded-sm`}
              initial={{ scale: 0 }}
              animate={isAnimating ? { scale: 1 } : {}}
              transition={{ delay: i * 0.05 }}
            />
          ))}
        </div>
      </motion.div>
      {isAnimating && (
        <>
          {[...Array(6)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute"
              style={{
                left: `${50 + 40 * Math.cos((i * Math.PI) / 3)}%`,
                top: `${50 + 40 * Math.sin((i * Math.PI) / 3)}%`,
              }}
              animate={{ scale: [0.5, 1, 0.5], opacity: [0.3, 1, 0.3] }}
              transition={{ duration: 1, repeat: Infinity, delay: i * 0.15 }}
            >
              <Sparkles className="w-4 h-4 text-neon-orange" />
            </motion.div>
          ))}
        </>
      )}
    </div>
  );
}

// Sudoku Effect - Number grid filling animation
function SudokuEffect({
  score,
  isAnimating,
}: {
  score: number;
  isAnimating: boolean;
}) {
  const numbers = [1, 5, 9, 2, 6, 3, 8, 4, 7];
  return (
    <div className="relative w-32 h-32 mx-auto mb-6">
      <div className="grid grid-cols-3 gap-0.5 bg-neon-cyan/20 p-1 rounded-lg">
        {numbers.map((num, i) => (
          <motion.div
            key={i}
            className="w-9 h-9 bg-black/60 rounded flex items-center justify-center font-mono font-bold text-neon-cyan"
            initial={{ opacity: 0, scale: 0 }}
            animate={isAnimating ? { opacity: 1, scale: 1 } : {}}
            transition={{ delay: i * 0.1, type: "spring" }}
          >
            {num}
          </motion.div>
        ))}
      </div>
      {isAnimating && (
        <motion.div
          className="absolute -right-2 -top-2"
          animate={{ rotate: [0, 15, -15, 0] }}
          transition={{ duration: 0.5, repeat: Infinity }}
        >
          <div className="w-8 h-1 bg-neon-cyan rounded-full transform rotate-45" />
        </motion.div>
      )}
    </div>
  );
}

// Typing Effect - Keyboard keys animation
function TypingEffect({
  score,
  isAnimating,
}: {
  score: number;
  isAnimating: boolean;
}) {
  const keys = ["Q", "W", "E", "R", "T", "Y", "U", "I", "O"];
  return (
    <div className="relative w-48 mx-auto mb-6">
      <div className="flex flex-wrap gap-1 justify-center">
        {keys.map((key, i) => (
          <motion.div
            key={i}
            className="w-8 h-8 bg-black/60 border border-neon-yellow/30 rounded flex items-center justify-center font-mono text-sm text-neon-yellow"
            animate={
              isAnimating
                ? {
                    scale: [1, 0.9, 1],
                    backgroundColor: [
                      "rgba(0,0,0,0.6)",
                      "rgba(255,215,0,0.3)",
                      "rgba(0,0,0,0.6)",
                    ],
                  }
                : {}
            }
            transition={{
              duration: 0.2,
              delay: Math.random() * 2,
              repeat: isAnimating ? Infinity : 0,
              repeatDelay: Math.random() * 2,
            }}
          >
            {key}
          </motion.div>
        ))}
      </div>
      <motion.div
        className="mt-3 text-center"
        animate={isAnimating ? { opacity: [0.5, 1, 0.5] } : {}}
        transition={{ duration: 1, repeat: Infinity }}
      >
        <span className="text-2xl font-bold text-neon-yellow font-mono">
          {Math.round(score / 10)} WPM
        </span>
      </motion.div>
    </div>
  );
}

// Pattern Effect - Memory grid reveal animation
function PatternEffect({
  score,
  isAnimating,
}: {
  score: number;
  isAnimating: boolean;
}) {
  const [activeIndices, setActiveIndices] = useState<number[]>([]);
  useEffect(() => {
    if (isAnimating) {
      const pattern = [0, 2, 4, 6, 8, 1, 3, 5, 7];
      let i = 0;
      const interval = setInterval(() => {
        if (i < pattern.length) {
          setActiveIndices((prev) => [...prev, pattern[i]]);
          i++;
        } else {
          setActiveIndices([]);
          i = 0;
        }
      }, 300);
      return () => clearInterval(interval);
    }
  }, [isAnimating]);
  return (
    <div className="relative w-32 h-32 mx-auto mb-6">
      <div className="grid grid-cols-3 gap-1">
        {[...Array(9)].map((_, i) => (
          <motion.div
            key={i}
            className={`w-9 h-9 rounded-lg border-2 ${
              activeIndices.includes(i)
                ? "bg-neon-pink/50 border-neon-pink"
                : "bg-black/40 border-neon-pink/30"
            }`}
            animate={activeIndices.includes(i) ? { scale: [1, 1.1, 1] } : {}}
            transition={{ duration: 0.2 }}
          />
        ))}
      </div>
      {isAnimating && (
        <motion.div
          className="absolute inset-0 rounded-lg bg-neon-pink/20 blur-xl"
          animate={{ opacity: [0.3, 0.6, 0.3] }}
          transition={{ duration: 1, repeat: Infinity }}
        />
      )}
    </div>
  );
}

// Hanoi Effect - Tower stacking animation
function HanoiEffect({
  score,
  isAnimating,
}: {
  score: number;
  isAnimating: boolean;
}) {
  const diskWidths = [80, 60, 40];
  return (
    <div className="relative w-48 h-32 mx-auto mb-6">
      <div className="absolute bottom-0 left-0 right-0 h-2 bg-neon-red/50 rounded" />
      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-1 h-20 bg-neon-red/30" />
      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex flex-col-reverse items-center">
        {diskWidths.map((width, i) => (
          <motion.div
            key={i}
            className="h-4 bg-neon-red rounded-sm mb-0.5"
            style={{ width }}
            initial={{ y: -100, opacity: 0 }}
            animate={isAnimating ? { y: 0, opacity: 1 } : {}}
            transition={{ delay: i * 0.3, type: "spring", stiffness: 200 }}
          />
        ))}
      </div>
      {isAnimating && (
        <>
          {[...Array(5)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute"
              style={{ left: `${20 + i * 15}%`, top: "0" }}
              animate={{ y: [0, 20, 0], opacity: [0, 1, 0] }}
              transition={{ duration: 1, delay: i * 0.2, repeat: Infinity }}
            >
              <Star className="w-4 h-4 text-neon-red fill-neon-red" />
            </motion.div>
          ))}
        </>
      )}
    </div>
  );
}

// Math Effect - Calculation with streak fire animation
function MathEffect({
  score,
  isAnimating,
}: {
  score: number;
  isAnimating: boolean;
}) {
  const equations = ["2+3=5", "7×8=56", "45÷9=5", "12-7=5"];
  return (
    <div className="relative w-48 h-32 mx-auto mb-6">
      <div className="bg-black/80 rounded-lg border border-neon-cyan/30 p-3">
        <div className="flex items-center justify-center gap-2 mb-2">
          <Calculator className="w-6 h-6 text-neon-cyan" />
          <Flame className="w-6 h-6 text-neon-orange" />
        </div>
        <div className="space-y-1">
          {equations.map((eq, i) => (
            <motion.div
              key={i}
              className="flex items-center gap-2 font-mono text-sm"
              initial={{ x: -20, opacity: 0 }}
              animate={isAnimating ? { x: 0, opacity: 1 } : {}}
              transition={{ delay: i * 0.15 }}
            >
              <CheckCircle className="w-4 h-4 text-neon-green flex-shrink-0" />
              <span className="text-neon-cyan">{eq}</span>
            </motion.div>
          ))}
        </div>
      </div>
      {isAnimating && (
        <>
          {/* Streak flames */}
          {[...Array(6)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute"
              style={{
                left: `${50 + 35 * Math.cos((i * Math.PI) / 3)}%`,
                top: `${50 + 35 * Math.sin((i * Math.PI) / 3)}%`,
              }}
              animate={{
                scale: [0.5, 1.2, 0.5],
                opacity: [0.3, 1, 0.3],
                rotate: [0, 180, 360],
              }}
              transition={{ duration: 1.5, repeat: Infinity, delay: i * 0.2 }}
            >
              <Flame className="w-5 h-5 text-neon-orange" />
            </motion.div>
          ))}
          {/* Sparkles */}
          <motion.div
            className="absolute -top-4 left-1/2 -translate-x-1/2"
            animate={{ y: [0, -10, 0], rotate: [0, 360] }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            <Sparkles className="w-6 h-6 text-neon-yellow" />
          </motion.div>
        </>
      )}
    </div>
  );
}

// Minesweeper Effect - Minefield clearing animation
function MinesweeperEffect({
  score,
  isAnimating,
}: {
  score: number;
  isAnimating: boolean;
}) {
  const grid = [
    [1, "💣", 1],
    [1, 2, 1],
    [0, 1, "💣"],
  ];
  return (
    <div className="relative w-40 h-40 mx-auto mb-6">
      <div className="bg-black/80 rounded-lg border border-neon-red/30 p-2">
        <div className="grid grid-cols-3 gap-1">
          {grid.flat().map((cell, i) => (
            <motion.div
              key={i}
              className={`w-10 h-10 rounded flex items-center justify-center font-bold text-sm ${
                cell === "💣"
                  ? "bg-neon-red/20 border border-neon-red/50"
                  : "bg-foreground/10 border border-neon-cyan/30"
              }`}
              initial={{ scale: 0, opacity: 0 }}
              animate={isAnimating ? { scale: 1, opacity: 1 } : {}}
              transition={{ delay: i * 0.08, type: "spring" }}
            >
              {cell === "💣" ? (
                <Bomb className="w-5 h-5 text-neon-red" />
              ) : cell === 0 ? (
                ""
              ) : (
                <span className="text-neon-cyan">{cell}</span>
              )}
            </motion.div>
          ))}
        </div>
      </div>
      {isAnimating && (
        <>
          {/* Flags */}
          {[0, 1].map((i) => (
            <motion.div
              key={i}
              className="absolute"
              style={{
                left: i === 0 ? "-10%" : "110%",
                top: `${30 + i * 40}%`,
              }}
              animate={{
                scale: [0.8, 1.2, 0.8],
                rotate: [0, 10, -10, 0],
              }}
              transition={{ duration: 1, repeat: Infinity, delay: i * 0.3 }}
            >
              <Flag className="w-6 h-6 text-neon-orange" />
            </motion.div>
          ))}
          {/* Victory stars */}
          {[...Array(4)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute"
              style={{
                left: `${25 + i * 20}%`,
                top: "-10%",
              }}
              animate={{
                y: [0, -15, 0],
                opacity: [0.5, 1, 0.5],
                scale: [0.8, 1.2, 0.8],
              }}
              transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2 }}
            >
              <Star className="w-4 h-4 text-neon-cyan fill-neon-cyan" />
            </motion.div>
          ))}
        </>
      )}
    </div>
  );
}

// Game type configuration
const gameConfig: Record<
  string,
  {
    icon: React.ReactNode;
    color: string;
    bgColor: string;
    label: string;
    Effect: React.ComponentType<{ score: number; isAnimating: boolean }>;
  }
> = {
  draw: {
    icon: <Palette className="w-8 h-8" />,
    color: "text-neon-purple",
    bgColor: "bg-neon-purple",
    label: "CREATIVE DRAW",
    Effect: DrawEffect,
  },
  code: {
    icon: <Code className="w-8 h-8" />,
    color: "text-neon-green",
    bgColor: "bg-neon-green",
    label: "CODE CHALLENGE",
    Effect: CodeEffect,
  },
  rubik: {
    icon: <Grid3x3 className="w-8 h-8" />,
    color: "text-neon-orange",
    bgColor: "bg-neon-orange",
    label: "RUBIK CUBE",
    Effect: RubikEffect,
  },
  sudoku: {
    icon: <Calculator className="w-8 h-8" />,
    color: "text-neon-cyan",
    bgColor: "bg-neon-cyan",
    label: "SUDOKU MASTER",
    Effect: SudokuEffect,
  },
  typing: {
    icon: <Keyboard className="w-8 h-8" />,
    color: "text-neon-yellow",
    bgColor: "bg-neon-yellow",
    label: "SPEED TYPING",
    Effect: TypingEffect,
  },
  pattern: {
    icon: <Layers className="w-8 h-8" />,
    color: "text-neon-pink",
    bgColor: "bg-neon-pink",
    label: "PATTERN MEMORY",
    Effect: PatternEffect,
  },
  hanoi: {
    icon: <Layers className="w-8 h-8" />,
    color: "text-neon-red",
    bgColor: "bg-neon-red",
    label: "TOWER OF HANOI",
    Effect: HanoiEffect,
  },
  math: {
    icon: <Calculator className="w-8 h-8" />,
    color: "text-neon-cyan",
    bgColor: "bg-neon-cyan",
    label: "QUICK MATH",
    Effect: MathEffect,
  },
  minesweeper: {
    icon: <Bomb className="w-8 h-8" />,
    color: "text-neon-red",
    bgColor: "bg-neon-red",
    label: "MINESWEEPER",
    Effect: MinesweeperEffect,
  },
};

interface ScoringPageData {
  session: Session;
  task: Task;
  gameType: string;
  aiFeedback?: {
    score: number;
    feedback: string;
    strengths: string[];
    improvements: string[];
  };
}

function ScoringContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [scoringData, setScoringData] = useState<ScoringPageData | null>(null);
  const [displayScore, setDisplayScore] = useState(0);
  const [phase, setPhase] = useState<
    "loading" | "animating" | "revealing" | "complete"
  >("loading");

  useEffect(() => {
    loadScoringData();
  }, []);

  const loadScoringData = async () => {
    try {
      const sessionId = searchParams.get("sessionId");
      if (!sessionId) {
        toast.error("Invalid session");
        router.push("/station");
        return;
      }

      // Fetch session from database
      const session = await SessionService.getById(sessionId);
      if (!session) {
        toast.error("Session not found");
        router.push("/station");
        return;
      }

      // Fetch task details
      const task = await TaskService.getById(session.task_id);
      if (!task) {
        toast.error("Task not found");
        router.push("/station");
        return;
      }

      const data: ScoringPageData = {
        session,
        task,
        gameType: task.type,
        aiFeedback: session.ai_feedback
          ? {
              score: session.ai_feedback.score,
              feedback: session.ai_feedback.comment,
              strengths: (session.ai_feedback.details as any)?.strengths || [],
              improvements:
                (session.ai_feedback.details as any)?.improvements || [],
            }
          : undefined,
      };

      setScoringData(data);
      setLoading(false);

      // Start animation sequence
      setTimeout(() => {
        setPhase("animating");
        startScoreAnimation(session.final_score || 0);
      }, 500);
    } catch (error) {
      console.error("Failed to load scoring data:", error);
      toast.error("Failed to load scoring data");
      router.push("/station");
    }
  };

  const startScoreAnimation = (targetScore: number) => {
    const duration = 2500;
    const steps = 80;
    const increment = targetScore / steps;
    let current = 0;
    let step = 0;

    const timer = setInterval(() => {
      step++;
      current = Math.min(Math.round(increment * step), targetScore);
      setDisplayScore(current);

      if (step >= steps) {
        clearInterval(timer);
        setDisplayScore(targetScore);
        setPhase("revealing");

        // Celebration for high scores
        if (targetScore >= 800) {
          confetti({
            particleCount: 150,
            spread: 100,
            origin: { y: 0.6 },
            colors: ["#00E5FF", "#39FF14", "#FFD700", "#FF00FF"],
          });
        }

        setTimeout(() => setPhase("complete"), 1000);
      }
    }, duration / steps);
  };

  if (loading) {
    return (
      <main className="min-h-screen grid-background flex items-center justify-center">
        <motion.div
          className="text-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <Sparkles className="w-16 h-16 text-neon-cyan animate-pulse mx-auto mb-4" />
          <p className="text-foreground/70">Loading results...</p>
        </motion.div>
      </main>
    );
  }

  if (!scoringData) return null;

  const config = gameConfig[scoringData.gameType] || gameConfig.code;
  const EffectComponent = config.Effect;
  const finalScore = scoringData.session.final_score || 0;
  const timeSpent =
    scoringData.session.end_time && scoringData.session.start_time
      ? Math.floor(
          (new Date(scoringData.session.end_time).getTime() -
            new Date(scoringData.session.start_time).getTime()) /
            1000
        )
      : 0;
  const timeLimit = scoringData.task.time_limit || 1800;

  // Calculate grade
  const getGrade = (score: number) => {
    if (score >= 950) return { grade: "S+", color: "text-neon-yellow" };
    if (score >= 900) return { grade: "S", color: "text-neon-yellow" };
    if (score >= 800) return { grade: "A", color: "text-neon-green" };
    if (score >= 700) return { grade: "B", color: "text-neon-cyan" };
    if (score >= 600) return { grade: "C", color: "text-neon-orange" };
    if (score >= 500) return { grade: "D", color: "text-neon-purple" };
    return { grade: "F", color: "text-neon-red" };
  };

  const gradeInfo = getGrade(finalScore);

  return (
    <main className="min-h-screen grid-background flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-2xl"
      >
        {/* Main Card */}
        <div
          className={`relative overflow-hidden rounded-3xl border-2 ${config.color.replace(
            "text-",
            "border-"
          )}/50 bg-black/80 backdrop-blur-xl`}
        >
          {/* Header with game type */}
          <div
            className={`relative py-6 px-8 ${config.bgColor}/10 border-b border-white/10`}
          >
            <div className="flex items-center justify-center gap-3">
              <div className={config.color}>{config.icon}</div>
              <GlitchText
                text={config.label}
                as="h1"
                className={`text-2xl md:text-3xl ${config.color}`}
              />
            </div>
            <p className="text-center text-foreground/50 mt-2">
              {scoringData.task.title}
            </p>
          </div>

          {/* Content */}
          <div className="p-8">
            {/* Game-specific effect */}
            <EffectComponent
              score={finalScore}
              isAnimating={phase === "animating"}
            />

            {/* Score Display */}
            <div className="text-center mb-8">
              <motion.div
                className="relative inline-block"
                animate={phase === "animating" ? { scale: [1, 1.02, 1] } : {}}
                transition={{
                  duration: 0.5,
                  repeat: phase === "animating" ? Infinity : 0,
                }}
              >
                <div
                  className={`text-7xl md:text-8xl font-bold font-mono ${config.color}`}
                >
                  {displayScore}
                </div>
                <div className="text-sm text-foreground/50 mt-1">POINTS</div>
              </motion.div>

              {/* Grade Badge */}
              <AnimatePresence>
                {phase === "complete" && (
                  <motion.div
                    initial={{ scale: 0, rotate: -180 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ type: "spring", stiffness: 200 }}
                    className="mt-4"
                  >
                    <span className={`text-5xl font-bold ${gradeInfo.color}`}>
                      {gradeInfo.grade}
                    </span>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Stats Grid */}
            <AnimatePresence>
              {(phase === "revealing" || phase === "complete") && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="grid grid-cols-3 gap-4 mb-6"
                >
                  <div className="text-center p-4 rounded-xl bg-white/5 border border-white/10">
                    <Target className="w-5 h-5 text-neon-cyan mx-auto mb-2" />
                    <div className="text-xl font-bold text-neon-cyan">
                      {finalScore}
                    </div>
                    <div className="text-xs text-foreground/50">Score</div>
                  </div>
                  <div className="text-center p-4 rounded-xl bg-white/5 border border-white/10">
                    <Timer className="w-5 h-5 text-neon-green mx-auto mb-2" />
                    <div className="text-xl font-bold text-neon-green">
                      {Math.floor(timeSpent / 60)}:
                      {(timeSpent % 60).toString().padStart(2, "0")}
                    </div>
                    <div className="text-xs text-foreground/50">Time</div>
                  </div>
                  <div className="text-center p-4 rounded-xl bg-white/5 border border-white/10">
                    <Zap className="w-5 h-5 text-neon-yellow mx-auto mb-2" />
                    <div className="text-xl font-bold text-neon-yellow">
                      {Math.max(
                        0,
                        Math.round(((timeLimit - timeSpent) / timeLimit) * 100)
                      )}
                      %
                    </div>
                    <div className="text-xs text-foreground/50">Time Left</div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* AI Feedback Section (for draw game) */}
            <AnimatePresence>
              {phase === "complete" && scoringData.aiFeedback && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mb-6 p-5 rounded-xl bg-neon-purple/10 border border-neon-purple/30"
                >
                  <div className="flex items-center gap-2 mb-4">
                    <Brain className="w-5 h-5 text-neon-purple" />
                    <h3 className="text-lg font-bold text-neon-purple">
                      AI Feedback
                    </h3>
                    <span className="ml-auto text-2xl font-bold text-neon-purple">
                      {scoringData.aiFeedback.score}/100
                    </span>
                  </div>
                  <p className="text-foreground/70 text-sm mb-4">
                    {scoringData.aiFeedback.feedback}
                  </p>
                  {scoringData.aiFeedback.strengths.length > 0 && (
                    <div className="mb-3">
                      <p className="text-neon-green text-sm font-semibold mb-1">
                        ✓ Strengths
                      </p>
                      <ul className="text-sm text-foreground/60 space-y-1 ml-4">
                        {scoringData.aiFeedback.strengths.map((s, i) => (
                          <li key={i}>• {s}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {scoringData.aiFeedback.improvements.length > 0 && (
                    <div>
                      <p className="text-neon-yellow text-sm font-semibold mb-1">
                        ⚡ Improvements
                      </p>
                      <ul className="text-sm text-foreground/60 space-y-1 ml-4">
                        {scoringData.aiFeedback.improvements.map((s, i) => (
                          <li key={i}>• {s}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Action Buttons */}
            <AnimatePresence>
              {phase === "complete" && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex gap-4"
                >
                  <NeonButton
                    variant="outline"
                    onClick={() => router.push("/station")}
                    className="flex-1"
                  >
                    <Home className="w-4 h-4" />
                    Back to Lobby
                  </NeonButton>
                  <NeonButton
                    onClick={() => router.push("/leaderboard")}
                    className="flex-1"
                  >
                    <Trophy className="w-4 h-4" />
                    Leaderboard
                  </NeonButton>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </motion.div>
    </main>
  );
}

export default function ScoringPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen grid-background flex items-center justify-center">
          <div className="text-center">
            <Sparkles className="w-16 h-16 text-neon-cyan animate-pulse mx-auto mb-4" />
            <p className="text-foreground/70">Loading...</p>
          </div>
        </main>
      }
    >
      <ScoringContent />
    </Suspense>
  );
}
