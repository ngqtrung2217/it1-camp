"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Trophy,
  Star,
  Clock,
  Zap,
  Target,
  CheckCircle,
  XCircle,
  Home,
  RefreshCw,
  Award,
  Flame,
  Crown,
  Medal,
  TrendingUp,
  Code2,
  Pencil,
  Grid3X3,
  Layers,
  Keyboard,
  Box,
  Sparkles,
  ChevronRight,
} from "lucide-react";
import {
  NeonCard,
  NeonButton,
  GlitchText,
  AnimatedCounter,
} from "@/components/ui";
import { cn, playSound } from "@/lib/utils";
import confetti from "canvas-confetti";

// ================
// Types
// ================
export type GameType =
  | "code"
  | "draw"
  | "sudoku"
  | "hanoi"
  | "pattern"
  | "typing"
  | "rubik";

interface TestCaseResult {
  id: number;
  passed: boolean;
  input?: string;
  expected?: string;
  actual?: string;
  hidden?: boolean;
  time?: number;
}

export interface GameStats {
  // Common
  timeSpent?: number; // seconds
  timeLimit?: number; // seconds

  // Code specific
  testCases?: TestCaseResult[];
  passedTests?: number;
  totalTests?: number;
  language?: string;

  // Sudoku specific
  mistakes?: number;
  hintsUsed?: number;
  difficulty?: string;

  // Hanoi specific
  moves?: number;
  minMoves?: number;
  efficiency?: number;
  numDisks?: number;

  // Pattern specific
  rounds?: number;
  totalRounds?: number;
  streak?: number;
  maxStreak?: number;
  correctPatterns?: number;
  totalPatterns?: number;
  accuracy?: number;

  // Typing specific
  wpm?: number;
  accuracy_typing?: number;
  totalChars?: number;
  correctChars?: number;

  // Draw specific
  aiScore?: number;
  creativity?: number;
  accuracy_draw?: number;
  completion?: number;

  // Rubik specific
  moves_rubik?: number;
  solved?: boolean;

  // General
  bonusPoints?: number;
  penaltyPoints?: number;
}

interface GameResultScreenProps {
  gameType: GameType;
  score: number;
  maxScore?: number;
  stats: GameStats;
  onPlayAgain?: () => void;
  onGoHome?: () => void;
  onViewLeaderboard?: () => void;
  className?: string;
}

// ================
// Game Icons
// ================
const GAME_ICONS: Record<GameType, React.ReactNode> = {
  code: <Code2 className="w-8 h-8" />,
  draw: <Pencil className="w-8 h-8" />,
  sudoku: <Grid3X3 className="w-8 h-8" />,
  hanoi: <Layers className="w-8 h-8" />,
  pattern: <Box className="w-8 h-8" />,
  typing: <Keyboard className="w-8 h-8" />,
  rubik: <Box className="w-8 h-8" />,
};

const GAME_NAMES: Record<GameType, string> = {
  code: "Coding Challenge",
  draw: "Drawing Challenge",
  sudoku: "Sudoku Puzzle",
  hanoi: "Tower of Hanoi",
  pattern: "Pattern Memory",
  typing: "Speed Typing",
  rubik: "Rubik's Pattern",
};

const GAME_COLORS: Record<
  GameType,
  { primary: string; glow: string; bg: string }
> = {
  code: {
    primary: "text-neon-cyan",
    glow: "text-glow-cyan",
    bg: "bg-neon-cyan/20",
  },
  draw: {
    primary: "text-neon-purple",
    glow: "text-glow-purple",
    bg: "bg-neon-purple/20",
  },
  sudoku: {
    primary: "text-neon-yellow",
    glow: "text-glow-yellow",
    bg: "bg-neon-yellow/20",
  },
  hanoi: {
    primary: "text-neon-orange",
    glow: "text-glow-orange",
    bg: "bg-neon-orange/20",
  },
  pattern: {
    primary: "text-neon-pink",
    glow: "text-glow-pink",
    bg: "bg-neon-pink/20",
  },
  typing: {
    primary: "text-neon-green",
    glow: "text-glow-green",
    bg: "bg-neon-green/20",
  },
  rubik: {
    primary: "text-neon-red",
    glow: "text-glow-red",
    bg: "bg-neon-red/20",
  },
};

// ================
// Helper Components
// ================
function ScoreGrade({
  score,
  maxScore = 1000,
}: {
  score: number;
  maxScore?: number;
}) {
  const percent = Math.min(100, (score / maxScore) * 100);

  const getGrade = () => {
    if (percent >= 95)
      return {
        grade: "S+",
        color: "text-yellow-400",
        label: "LEGENDARY",
        emoji: "👑",
      };
    if (percent >= 90)
      return {
        grade: "S",
        color: "text-yellow-400",
        label: "EXCEPTIONAL",
        emoji: "🏆",
      };
    if (percent >= 80)
      return {
        grade: "A",
        color: "text-neon-green",
        label: "EXCELLENT",
        emoji: "⭐",
      };
    if (percent >= 70)
      return {
        grade: "B",
        color: "text-neon-cyan",
        label: "GREAT",
        emoji: "💪",
      };
    if (percent >= 60)
      return {
        grade: "C",
        color: "text-foreground",
        label: "GOOD",
        emoji: "👍",
      };
    if (percent >= 50)
      return {
        grade: "D",
        color: "text-neon-orange",
        label: "AVERAGE",
        emoji: "📈",
      };
    return {
      grade: "F",
      color: "text-neon-red",
      label: "TRY AGAIN",
      emoji: "💪",
    };
  };

  const { grade, color, label, emoji } = getGrade();

  return (
    <motion.div
      initial={{ scale: 0, rotate: -180 }}
      animate={{ scale: 1, rotate: 0 }}
      transition={{ type: "spring", delay: 0.3, stiffness: 200 }}
      className={cn(
        "relative w-24 h-24 rounded-full flex flex-col items-center justify-center border-4",
        color,
        percent >= 90 && "border-yellow-400 bg-yellow-400/10",
        percent >= 70 && percent < 90 && "border-neon-green bg-neon-green/10",
        percent >= 50 && percent < 70 && "border-neon-cyan bg-neon-cyan/10",
        percent < 50 && "border-neon-red bg-neon-red/10"
      )}
    >
      <span className="text-4xl font-bold font-[family-name:var(--font-orbitron)]">
        {grade}
      </span>
      <span className="text-xs opacity-70">{label}</span>
      <motion.span
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.8 }}
        className="absolute -top-2 -right-2 text-2xl"
      >
        {emoji}
      </motion.span>
    </motion.div>
  );
}

function StatCard({
  icon,
  label,
  value,
  suffix = "",
  color = "text-neon-cyan",
  delay = 0,
}: {
  icon: React.ReactNode;
  label: string;
  value: number | string;
  suffix?: string;
  color?: string;
  delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ delay }}
    >
      <NeonCard className="p-4 text-center">
        <div
          className={cn(
            "w-10 h-10 rounded-full mx-auto mb-2 flex items-center justify-center",
            color.replace("text-", "bg-") + "/20"
          )}
        >
          <span className={color}>{icon}</span>
        </div>
        <div
          className={cn(
            "text-2xl font-bold font-[family-name:var(--font-orbitron)]",
            color
          )}
        >
          {typeof value === "number" ? (
            <AnimatedCounter value={value} duration={1} />
          ) : (
            value
          )}
          {suffix}
        </div>
        <div className="text-xs text-foreground/50 mt-1">{label}</div>
      </NeonCard>
    </motion.div>
  );
}

function TestCasesList({ testCases }: { testCases: TestCaseResult[] }) {
  return (
    <div className="space-y-2">
      {testCases.map((tc, index) => (
        <motion.div
          key={tc.id}
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.8 + index * 0.1 }}
          className={cn(
            "flex items-center justify-between p-3 rounded-lg border",
            tc.passed
              ? "border-neon-green/30 bg-neon-green/5"
              : "border-neon-red/30 bg-neon-red/5"
          )}
        >
          <div className="flex items-center gap-3">
            {tc.passed ? (
              <CheckCircle className="w-5 h-5 text-neon-green" />
            ) : (
              <XCircle className="w-5 h-5 text-neon-red" />
            )}
            <span className="text-sm">
              Test Case {tc.id}
              {tc.hidden && (
                <span className="text-foreground/40 ml-2">(Hidden)</span>
              )}
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs text-foreground/50">
            {tc.time && (
              <>
                <Clock className="w-3 h-3" />
                {tc.time}ms
              </>
            )}
          </div>
        </motion.div>
      ))}
    </div>
  );
}

function ProgressBar({
  value,
  max,
  color = "bg-neon-cyan",
  showPercent = true,
}: {
  value: number;
  max: number;
  color?: string;
  showPercent?: boolean;
}) {
  const percent = Math.min(100, (value / max) * 100);

  return (
    <div className="space-y-1">
      <div className="h-3 bg-background-secondary rounded-full overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${percent}%` }}
          transition={{ duration: 1, delay: 0.5, ease: "easeOut" }}
          className={cn("h-full rounded-full", color)}
        />
      </div>
      {showPercent && (
        <div className="text-xs text-foreground/50 text-right">
          {value}/{max} ({Math.round(percent)}%)
        </div>
      )}
    </div>
  );
}

// ================
// Main Component
// ================
export function GameResultScreen({
  gameType,
  score,
  maxScore = 1000,
  stats,
  onPlayAgain,
  onGoHome,
  onViewLeaderboard,
  className,
}: GameResultScreenProps) {
  const [showDetails, setShowDetails] = useState(false);
  const colors = GAME_COLORS[gameType];
  const percent = Math.min(100, (score / maxScore) * 100);

  // Trigger confetti for high scores
  useEffect(() => {
    if (percent >= 80) {
      const duration = 3000;
      const end = Date.now() + duration;

      const colors =
        percent >= 95
          ? ["#FFD700", "#FFA500", "#FF6B00"]
          : ["#39FF14", "#00E5FF", "#BF00FF"];

      (function frame() {
        confetti({
          particleCount: 3,
          angle: 60,
          spread: 55,
          origin: { x: 0 },
          colors,
        });
        confetti({
          particleCount: 3,
          angle: 120,
          spread: 55,
          origin: { x: 1 },
          colors,
        });

        if (Date.now() < end) {
          requestAnimationFrame(frame);
        }
      })();

      playSound("success");
    }
  }, [percent]);

  // Calculate stars
  const stars = Math.ceil(score / (maxScore / 5));

  // Render game-specific stats
  const renderGameStats = () => {
    switch (gameType) {
      case "code":
        return (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <StatCard
                icon={<CheckCircle className="w-5 h-5" />}
                label="Tests Passed"
                value={`${stats.passedTests || 0}/${stats.totalTests || 0}`}
                color="text-neon-green"
                delay={0.4}
              />
              <StatCard
                icon={<Clock className="w-5 h-5" />}
                label="Time Spent"
                value={formatTime(stats.timeSpent || 0)}
                color="text-neon-cyan"
                delay={0.5}
              />
              <StatCard
                icon={<Code2 className="w-5 h-5" />}
                label="Language"
                value={stats.language || "N/A"}
                color="text-neon-purple"
                delay={0.6}
              />
              <StatCard
                icon={<Zap className="w-5 h-5" />}
                label="Speed Bonus"
                value={stats.bonusPoints || 0}
                suffix=" pts"
                color="text-neon-yellow"
                delay={0.7}
              />
            </div>
            {stats.testCases && stats.testCases.length > 0 && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                transition={{ delay: 0.8 }}
                className="mt-6"
              >
                <h3 className="text-sm font-medium text-foreground/70 mb-3 flex items-center gap-2">
                  <Target className="w-4 h-4" />
                  Test Results
                </h3>
                <TestCasesList testCases={stats.testCases} />
              </motion.div>
            )}
          </>
        );

      case "sudoku":
        return (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard
              icon={<Clock className="w-5 h-5" />}
              label="Time"
              value={formatTime(stats.timeSpent || 0)}
              color="text-neon-cyan"
              delay={0.4}
            />
            <StatCard
              icon={<Target className="w-5 h-5" />}
              label="Difficulty"
              value={(stats.difficulty || "medium").toUpperCase()}
              color="text-neon-yellow"
              delay={0.5}
            />
            <StatCard
              icon={<XCircle className="w-5 h-5" />}
              label="Mistakes"
              value={stats.mistakes || 0}
              color="text-neon-red"
              delay={0.6}
            />
            <StatCard
              icon={<Sparkles className="w-5 h-5" />}
              label="Hints Used"
              value={stats.hintsUsed || 0}
              color="text-neon-purple"
              delay={0.7}
            />
          </div>
        );

      case "hanoi":
        return (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard
              icon={<TrendingUp className="w-5 h-5" />}
              label="Your Moves"
              value={stats.moves || 0}
              color="text-neon-cyan"
              delay={0.4}
            />
            <StatCard
              icon={<Target className="w-5 h-5" />}
              label="Optimal"
              value={stats.minMoves || 0}
              color="text-neon-green"
              delay={0.5}
            />
            <StatCard
              icon={<Zap className="w-5 h-5" />}
              label="Efficiency"
              value={stats.efficiency || 0}
              suffix="%"
              color="text-neon-yellow"
              delay={0.6}
            />
            <StatCard
              icon={<Layers className="w-5 h-5" />}
              label="Disks"
              value={stats.numDisks || 0}
              color="text-neon-orange"
              delay={0.7}
            />
          </div>
        );

      case "pattern":
        return (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard
              icon={<Target className="w-5 h-5" />}
              label="Patterns"
              value={`${stats.correctPatterns || stats.rounds || 0}/${
                stats.totalPatterns || stats.totalRounds || 10
              }`}
              color="text-neon-cyan"
              delay={0.4}
            />
            <StatCard
              icon={<CheckCircle className="w-5 h-5" />}
              label="Accuracy"
              value={
                stats.accuracy ||
                (stats.correctPatterns && stats.totalPatterns
                  ? Math.round(
                      (stats.correctPatterns / stats.totalPatterns) * 100
                    )
                  : 0)
              }
              suffix="%"
              color="text-neon-green"
              delay={0.5}
            />
            <StatCard
              icon={<Clock className="w-5 h-5" />}
              label="Time"
              value={formatTime(stats.timeSpent || 0)}
              color="text-neon-yellow"
              delay={0.6}
            />
            <StatCard
              icon={<Flame className="w-5 h-5" />}
              label="Max Streak"
              value={stats.maxStreak || stats.correctPatterns || 0}
              color="text-neon-orange"
              delay={0.7}
            />
          </div>
        );

      case "typing":
        return (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard
              icon={<Zap className="w-5 h-5" />}
              label="Speed"
              value={stats.wpm || 0}
              suffix=" WPM"
              color="text-neon-cyan"
              delay={0.4}
            />
            <StatCard
              icon={<Target className="w-5 h-5" />}
              label="Accuracy"
              value={Math.round(stats.accuracy_typing || stats.accuracy || 0)}
              suffix="%"
              color="text-neon-green"
              delay={0.5}
            />
            <StatCard
              icon={<Clock className="w-5 h-5" />}
              label="Time"
              value={formatTime(stats.timeSpent || 0)}
              color="text-neon-yellow"
              delay={0.6}
            />
            <StatCard
              icon={<Flame className="w-5 h-5" />}
              label="Score Bonus"
              value={
                stats.wpm
                  ? Math.min(500, Math.round((stats.wpm / 100) * 500))
                  : 0
              }
              suffix=" pts"
              color="text-neon-purple"
              delay={0.7}
            />
          </div>
        );

      case "draw":
        return (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard
              icon={<Sparkles className="w-5 h-5" />}
              label="AI Score"
              value={stats.aiScore || 0}
              suffix="/100"
              color="text-neon-purple"
              delay={0.4}
            />
            <StatCard
              icon={<Star className="w-5 h-5" />}
              label="Creativity"
              value={stats.creativity || 0}
              suffix="%"
              color="text-neon-pink"
              delay={0.5}
            />
            <StatCard
              icon={<Target className="w-5 h-5" />}
              label="Accuracy"
              value={stats.accuracy_draw || 0}
              suffix="%"
              color="text-neon-green"
              delay={0.6}
            />
            <StatCard
              icon={<Clock className="w-5 h-5" />}
              label="Time"
              value={formatTime(stats.timeSpent || 0)}
              color="text-neon-cyan"
              delay={0.7}
            />
          </div>
        );

      case "rubik":
        return (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard
              icon={
                stats.solved ? (
                  <CheckCircle className="w-5 h-5" />
                ) : (
                  <XCircle className="w-5 h-5" />
                )
              }
              label="Status"
              value={stats.solved ? "Solved!" : "Not Solved"}
              color={stats.solved ? "text-neon-green" : "text-neon-red"}
              delay={0.4}
            />
            <StatCard
              icon={<Target className="w-5 h-5" />}
              label="Moves"
              value={stats.moves_rubik || 0}
              color="text-neon-cyan"
              delay={0.5}
            />
            <StatCard
              icon={<Clock className="w-5 h-5" />}
              label="Time"
              value={formatTime(stats.timeSpent || 0)}
              color="text-neon-yellow"
              delay={0.6}
            />
            <StatCard
              icon={<Zap className="w-5 h-5" />}
              label="Time Bonus"
              value={
                stats.solved && stats.timeLimit && stats.timeSpent
                  ? Math.round(
                      ((stats.timeLimit - stats.timeSpent) / stats.timeLimit) *
                        200
                    )
                  : 0
              }
              suffix=" pts"
              color="text-neon-purple"
              delay={0.7}
            />
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className={cn("max-w-3xl mx-auto space-y-8 p-4", className)}>
      {/* Header with Game Icon */}
      <motion.div
        initial={{ opacity: 0, y: -30 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center"
      >
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", delay: 0.1 }}
          className={cn(
            "inline-flex items-center justify-center w-20 h-20 rounded-full border-2 mb-4",
            colors.bg,
            colors.primary.replace("text-", "border-")
          )}
        >
          <span className={colors.primary}>{GAME_ICONS[gameType]}</span>
        </motion.div>

        <GlitchText
          text="CHALLENGE COMPLETE!"
          as="h1"
          className={cn("text-3xl md:text-4xl mb-2", colors.primary)}
        />
        <p className="text-foreground/50">{GAME_NAMES[gameType]}</p>
      </motion.div>

      {/* Main Score Display */}
      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.2 }}
      >
        <NeonCard
          variant={percent >= 70 ? "green" : percent >= 50 ? "cyan" : "red"}
          glow
          className="p-8"
        >
          <div className="flex flex-col md:flex-row items-center justify-center gap-8">
            {/* Grade Badge */}
            <ScoreGrade score={score} maxScore={maxScore} />

            {/* Score */}
            <div className="text-center">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", delay: 0.4 }}
                className={cn(
                  "text-6xl md:text-7xl font-bold font-[family-name:var(--font-orbitron)]",
                  percent >= 70
                    ? "text-neon-green text-glow-green"
                    : percent >= 50
                    ? "text-neon-cyan text-glow-cyan"
                    : "text-neon-red"
                )}
              >
                <AnimatedCounter value={score} duration={1.5} />
              </motion.div>
              <p className="text-foreground/50 text-sm mt-1">
                / {maxScore} POINTS
              </p>

              {/* Stars */}
              <div className="flex justify-center gap-1 mt-4">
                {[...Array(5)].map((_, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, scale: 0, rotate: -180 }}
                    animate={{ opacity: 1, scale: 1, rotate: 0 }}
                    transition={{ delay: 0.6 + i * 0.1 }}
                  >
                    <Star
                      className={cn(
                        "w-8 h-8",
                        i < stars
                          ? "text-yellow-400 fill-yellow-400 drop-shadow-[0_0_8px_rgba(250,204,21,0.5)]"
                          : "text-foreground/20"
                      )}
                    />
                  </motion.div>
                ))}
              </div>
            </div>
          </div>

          {/* Score breakdown */}
          {(stats.bonusPoints || stats.penaltyPoints) && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1 }}
              className="mt-6 pt-4 border-t border-border/30"
            >
              <div className="flex justify-center gap-6 text-sm">
                {stats.bonusPoints && stats.bonusPoints > 0 && (
                  <div className="flex items-center gap-2 text-neon-green">
                    <TrendingUp className="w-4 h-4" />+{stats.bonusPoints} bonus
                  </div>
                )}
                {stats.penaltyPoints && stats.penaltyPoints > 0 && (
                  <div className="flex items-center gap-2 text-neon-red">
                    <XCircle className="w-4 h-4" />-{stats.penaltyPoints}{" "}
                    penalty
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </NeonCard>
      </motion.div>

      {/* Game-specific Stats */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        {renderGameStats()}
      </motion.div>

      {/* Achievement Badges (optional) */}
      {percent >= 90 && (
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 1.2 }}
          className="flex justify-center gap-4"
        >
          {percent >= 95 && (
            <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-yellow-400/20 border border-yellow-400/50 text-yellow-400">
              <Crown className="w-5 h-5" />
              <span className="text-sm font-bold">LEGENDARY</span>
            </div>
          )}
          {percent >= 90 && (
            <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-neon-green/20 border border-neon-green/50 text-neon-green">
              <Medal className="w-5 h-5" />
              <span className="text-sm font-bold">MASTER</span>
            </div>
          )}
        </motion.div>
      )}

      {/* Actions */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.4 }}
        className="flex flex-wrap justify-center gap-4"
      >
        {onPlayAgain && (
          <NeonButton variant="primary" size="lg" onClick={onPlayAgain}>
            <RefreshCw className="w-5 h-5 mr-2" />
            Play Again
          </NeonButton>
        )}
        {onViewLeaderboard && (
          <NeonButton variant="secondary" size="lg" onClick={onViewLeaderboard}>
            <Trophy className="w-5 h-5 mr-2" />
            Leaderboard
          </NeonButton>
        )}
        {onGoHome && (
          <NeonButton variant="outline" size="lg" onClick={onGoHome}>
            <Home className="w-5 h-5 mr-2" />
            Home
          </NeonButton>
        )}
      </motion.div>
    </div>
  );
}

// ================
// Utility Functions
// ================
function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export default GameResultScreen;
