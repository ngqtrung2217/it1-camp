"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import {
  Trophy,
  Star,
  Download,
  Printer,
  Share2,
  Home,
  RefreshCw,
  ThumbsUp,
  ThumbsDown,
  Sparkles,
  ChevronRight,
  CheckCircle,
  XCircle,
} from "lucide-react";
import {
  NeonCard,
  NeonButton,
  GlitchText,
  AnimatedCounter,
} from "@/components/ui";
import { Session, Task, AIFeedback } from "@/types/database";

interface ResultScreenProps {
  session: Session;
  task?: Task;
  rank?: number;
  onPlayAgain?: () => void;
  onGoHome?: () => void;
  onPrint?: () => void;
  className?: string;
}

export function ResultScreen({
  session,
  task,
  rank,
  onPlayAgain,
  onGoHome,
  onPrint,
  className,
}: ResultScreenProps) {
  const score = session.final_score || 0;
  const feedback = session.ai_feedback;

  const getScoreGrade = (score: number) => {
    if (score >= 90)
      return { grade: "S", color: "text-yellow-400", label: "EXCEPTIONAL" };
    if (score >= 80)
      return { grade: "A", color: "text-neon-green", label: "EXCELLENT" };
    if (score >= 70)
      return { grade: "B", color: "text-neon-cyan", label: "GOOD" };
    if (score >= 60)
      return { grade: "C", color: "text-foreground", label: "AVERAGE" };
    if (score >= 50)
      return { grade: "D", color: "text-neon-orange", label: "BELOW AVERAGE" };
    return { grade: "F", color: "text-neon-red", label: "NEEDS IMPROVEMENT" };
  };

  const { grade, color, label } = getScoreGrade(score);

  return (
    <div className={cn("max-w-2xl mx-auto space-y-8", className)}>
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center"
      >
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", delay: 0.2 }}
          className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-neon-cyan/10 border-2 border-neon-cyan mb-4"
        >
          <Trophy className="w-10 h-10 text-neon-cyan" />
        </motion.div>

        <GlitchText
          text="CHALLENGE COMPLETE"
          as="h1"
          className="text-3xl md:text-4xl text-neon-cyan mb-2"
        />

        {task && (
          <p className="text-foreground/50">
            {task.type === "code" && "Coding Challenge"}
            {task.type === "draw" && "Drawing Challenge"}
            {task.type === "rubik" && "Rubik's Challenge"}
          </p>
        )}
      </motion.div>

      {/* Score Display */}
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.3 }}
        className="relative"
      >
        <NeonCard
          variant={score >= 70 ? "green" : score >= 50 ? "cyan" : "red"}
          glow
          className="p-8 text-center"
        >
          {/* Grade Badge */}
          <motion.div
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", delay: 0.5 }}
            className={cn(
              "absolute -top-6 left-1/2 -translate-x-1/2 w-16 h-16 rounded-full flex items-center justify-center text-3xl font-bold font-[family-name:var(--font-orbitron)] border-4",
              color,
              score >= 90 && "bg-yellow-400/20 border-yellow-400",
              score >= 70 && score < 90 && "bg-neon-green/20 border-neon-green",
              score >= 50 && score < 70 && "bg-neon-cyan/20 border-neon-cyan",
              score < 50 && "bg-neon-red/20 border-neon-red"
            )}
          >
            {grade}
          </motion.div>

          {/* Score */}
          <div className="mt-8 mb-4">
            <div
              className={cn(
                "text-7xl md:text-8xl font-bold font-[family-name:var(--font-orbitron)]",
                color,
                score >= 70 && "text-glow-green",
                score < 70 && score >= 50 && "text-glow-cyan"
              )}
            >
              <AnimatedCounter value={score} duration={1.5} />
            </div>
            <p className="text-foreground/50 text-sm mt-2">POINTS</p>
          </div>

          {/* Label */}
          <p className={cn("text-lg font-medium", color)}>{label}</p>

          {/* Stars */}
          <div className="flex justify-center gap-1 mt-4">
            {[...Array(5)].map((_, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, scale: 0 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.7 + i * 0.1 }}
              >
                <Star
                  className={cn(
                    "w-6 h-6",
                    i < Math.ceil(score / 20)
                      ? "text-yellow-400 fill-yellow-400"
                      : "text-foreground/20"
                  )}
                />
              </motion.div>
            ))}
          </div>

          {/* Penalties */}
          {session.penalty_count > 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1 }}
              className="mt-4 p-2 rounded bg-neon-red/10 border border-neon-red/30 text-sm text-neon-red"
            >
              -{session.penalty_count * 5}% penalty ({session.penalty_count}{" "}
              {session.penalty_count === 1 ? "mistake" : "mistakes"})
            </motion.div>
          )}
        </NeonCard>
      </motion.div>

      {/* AI Feedback */}
      {feedback && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
        >
          <NeonCard variant="cyan" className="p-6">
            <div className="flex items-start gap-4">
              <div className="p-2 rounded-lg bg-neon-cyan/10">
                <Sparkles className="w-5 h-5 text-neon-cyan" />
              </div>
              <div className="flex-1">
                <h3 className="font-medium mb-2">AI Judge Feedback</h3>
                <p className="text-foreground/70 text-sm">{feedback.comment}</p>
              </div>
            </div>
          </NeonCard>
        </motion.div>
      )}

      {/* Rank */}
      {rank && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1 }}
          className="text-center p-4 rounded-lg border border-border bg-background-card/50"
        >
          <p className="text-foreground/50 text-sm mb-1">Current Rank</p>
          <div className="text-4xl font-bold font-[family-name:var(--font-orbitron)] text-neon-cyan">
            #{rank}
          </div>
        </motion.div>
      )}

      {/* Actions */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.2 }}
        className="flex flex-wrap justify-center gap-4"
      >
        {onPlayAgain && (
          <NeonButton
            variant="cyan"
            size="lg"
            icon={<RefreshCw className="w-4 h-4" />}
            onClick={onPlayAgain}
          >
            Play Again
          </NeonButton>
        )}
        {onGoHome && (
          <NeonButton
            variant="outline"
            size="lg"
            icon={<Home className="w-4 h-4" />}
            onClick={onGoHome}
          >
            Back to Lobby
          </NeonButton>
        )}
        {onPrint && (
          <NeonButton
            variant="outline"
            size="lg"
            icon={<Printer className="w-4 h-4" />}
            onClick={onPrint}
          >
            Print Result
          </NeonButton>
        )}
      </motion.div>
    </div>
  );
}

interface TestCaseResultProps {
  index: number;
  passed: boolean;
  input?: string;
  expected?: string;
  actual?: string;
  hidden?: boolean;
}

export function TestCaseResult({
  index,
  passed,
  input,
  expected,
  actual,
  hidden,
}: TestCaseResultProps) {
  const [expanded, setExpanded] = React.useState(false);

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.1 }}
      className={cn(
        "rounded-lg border overflow-hidden",
        passed
          ? "border-neon-green/30 bg-neon-green/5"
          : "border-neon-red/30 bg-neon-red/5"
      )}
    >
      <button
        onClick={() => !hidden && setExpanded(!expanded)}
        disabled={hidden}
        className="w-full flex items-center justify-between p-3 text-left"
      >
        <div className="flex items-center gap-3">
          {passed ? (
            <CheckCircle className="w-5 h-5 text-neon-green" />
          ) : (
            <XCircle className="w-5 h-5 text-neon-red" />
          )}
          <span className="font-medium">
            Test Case #{index + 1}
            {hidden && " (Hidden)"}
          </span>
        </div>
        {!hidden && (
          <motion.div animate={{ rotate: expanded ? 90 : 0 }}>
            <ChevronRight className="w-4 h-4 text-foreground/50" />
          </motion.div>
        )}
      </button>

      <AnimatePresence>
        {expanded && !hidden && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="border-t border-border overflow-hidden"
          >
            <div className="p-3 space-y-2 font-mono text-xs">
              {input && (
                <div>
                  <span className="text-foreground/50">Input: </span>
                  <span className="text-foreground">{input}</span>
                </div>
              )}
              {expected && (
                <div>
                  <span className="text-foreground/50">Expected: </span>
                  <span className="text-neon-green">{expected}</span>
                </div>
              )}
              {!passed && actual && (
                <div>
                  <span className="text-foreground/50">Your output: </span>
                  <span className="text-neon-red">{actual}</span>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
