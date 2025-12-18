"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Code,
  Palette,
  Box,
  Grid3x3,
  Keyboard,
  ArrowLeft,
  Home,
  Layers,
  Calculator,
  Bomb,
  Sparkles,
  Zap,
  ChevronRight,
  Trophy,
} from "lucide-react";
import { GlitchText, NeonCard, NeonButton } from "@/components/ui";
import { TaskService, TeamService } from "@/lib/supabase-service";
import { getCurrentTeam } from "@/lib/team-helper";
import type { TaskType, Task } from "@/types/database";

// ================
// Animated Background
// ================
function AnimatedBackground() {
  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none">
      {/* Gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-br from-neon-purple/5 via-transparent to-neon-cyan/5" />

      {/* Animated grid */}
      <div
        className="absolute inset-0 opacity-10"
        style={{
          backgroundImage: `
            linear-gradient(rgba(0, 229, 255, 0.1) 1px, transparent 1px),
            linear-gradient(90deg, rgba(0, 229, 255, 0.1) 1px, transparent 1px)
          `,
          backgroundSize: "50px 50px",
        }}
      />

      {/* Floating particles */}
      {Array.from({ length: 20 }).map((_, i) => (
        <motion.div
          key={i}
          className="absolute w-2 h-2 rounded-full bg-neon-cyan/30"
          style={{
            left: `${Math.random() * 100}%`,
            top: `${Math.random() * 100}%`,
          }}
          animate={{
            y: [0, -100, 0],
            opacity: [0.2, 0.5, 0.2],
            scale: [1, 1.5, 1],
          }}
          transition={{
            duration: 10 + Math.random() * 10,
            repeat: Infinity,
            delay: Math.random() * 5,
          }}
        />
      ))}

      {/* Glowing orbs */}
      <motion.div
        className="absolute w-96 h-96 rounded-full bg-neon-purple/20 blur-3xl"
        style={{ top: "-10%", left: "-10%" }}
        animate={{
          scale: [1, 1.2, 1],
          opacity: [0.3, 0.5, 0.3],
        }}
        transition={{ duration: 8, repeat: Infinity }}
      />
      <motion.div
        className="absolute w-64 h-64 rounded-full bg-neon-cyan/20 blur-3xl"
        style={{ bottom: "10%", right: "-5%" }}
        animate={{
          scale: [1, 1.3, 1],
          opacity: [0.2, 0.4, 0.2],
        }}
        transition={{ duration: 6, repeat: Infinity, delay: 2 }}
      />
    </div>
  );
}

// ================
// Game Type Card
// ================
function GameTypeCard({
  game,
  taskCount,
  score,
  index,
  onClick,
}: {
  game: (typeof GAME_TYPES)[number];
  taskCount: number;
  score: number;
  index: number;
  onClick: () => void;
}) {
  const Icon = game.icon;
  const [isHovered, setIsHovered] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0, y: 50, rotateX: -15 }}
      animate={{ opacity: 1, y: 0, rotateX: 0 }}
      transition={{
        delay: index * 0.08,
        type: "spring",
        stiffness: 100,
        damping: 15,
      }}
      whileHover={{
        scale: 1.05,
        y: -10,
        transition: { duration: 0.2 },
      }}
      whileTap={{ scale: 0.95 }}
      onHoverStart={() => setIsHovered(true)}
      onHoverEnd={() => setIsHovered(false)}
      className="cursor-pointer perspective-1000"
      onClick={onClick}
    >
      <NeonCard
        className={`relative p-6 h-full transition-all duration-500 overflow-hidden group ${
          isHovered ? `bg-gradient-to-br ${game.gradient}` : ""
        }`}
      >
        {/* Animated background gradient */}
        <motion.div
          className={`absolute inset-0 bg-gradient-to-br ${game.gradient} opacity-0 group-hover:opacity-100 transition-opacity duration-500`}
        />

        {/* Shine effect */}
        <motion.div
          className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -skew-x-12 opacity-0 group-hover:opacity-100"
          initial={{ x: "-200%" }}
          animate={isHovered ? { x: "200%" } : { x: "-200%" }}
          transition={{ duration: 0.8 }}
        />

        {/* Particle burst on hover */}
        <AnimatePresence>
          {isHovered && (
            <>
              {Array.from({ length: 6 }).map((_, i) => (
                <motion.div
                  key={i}
                  className={`absolute w-1 h-1 rounded-full bg-neon-${game.color}`}
                  style={{
                    left: "50%",
                    top: "50%",
                  }}
                  initial={{ scale: 0, opacity: 1 }}
                  animate={{
                    scale: [0, 1],
                    opacity: [1, 0],
                    x: Math.cos((i / 6) * Math.PI * 2) * 50,
                    y: Math.sin((i / 6) * Math.PI * 2) * 50,
                  }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.5 }}
                />
              ))}
            </>
          )}
        </AnimatePresence>

        <div className="relative z-10 text-center">
          {/* Icon container with glow */}
          <motion.div
            className={`inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-neon-${game.color}/10 border border-neon-${game.color}/30 mb-4 relative`}
            animate={
              isHovered
                ? {
                    boxShadow: `0 0 30px var(--neon-${game.color})`,
                    borderColor: `var(--neon-${game.color})`,
                  }
                : {}
            }
          >
            <motion.div
              animate={
                isHovered
                  ? { rotate: [0, -10, 10, 0], scale: 1.1 }
                  : { rotate: 0, scale: 1 }
              }
              transition={{ duration: 0.5 }}
            >
              <Icon className={`w-10 h-10 text-neon-${game.color}`} />
            </motion.div>

            {/* Rotating ring */}
            <motion.div
              className={`absolute inset-0 rounded-2xl border-2 border-dashed border-neon-${game.color}/30`}
              animate={{ rotate: 360 }}
              transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
            />
          </motion.div>

          {/* Title */}
          <motion.h3
            className={`text-lg font-bold text-neon-${game.color} mb-2 font-[family-name:var(--font-orbitron)]`}
            animate={isHovered ? { scale: 1.05 } : { scale: 1 }}
          >
            {game.name}
          </motion.h3>

          {/* Description */}
          <p className="text-foreground/60 text-sm mb-4 line-clamp-2">
            {game.description}
          </p>

          {/* Score display */}
          <motion.div
            className="flex items-center justify-center gap-2 mb-3"
            animate={isHovered ? { scale: 1.1 } : { scale: 1 }}
          >
            <Trophy className={`w-5 h-5 text-neon-${game.color}`} />
            <span className={`text-2xl font-bold text-neon-${game.color}`}>
              {score}
            </span>
            <span className="text-sm text-foreground/50">pts</span>
          </motion.div>

          {/* Task count badge */}
          <motion.div
            className="flex items-center justify-center gap-2"
            animate={isHovered ? { y: -5 } : { y: 0 }}
          >
            <div
              className={`w-2 h-2 rounded-full ${
                taskCount > 0
                  ? `bg-neon-${game.color} animate-pulse`
                  : "bg-foreground/20"
              }`}
            />
            <span className="text-xs text-foreground/50">
              {taskCount} {taskCount === 1 ? "task" : "tasks"} available
            </span>
          </motion.div>

          {/* Arrow indicator */}
          <motion.div
            className={`mt-4 text-neon-${game.color} opacity-0 group-hover:opacity-100 transition-opacity`}
            animate={isHovered ? { x: [0, 5, 0] } : {}}
            transition={{ duration: 0.5, repeat: Infinity }}
          >
            <div className="flex items-center justify-center gap-1 text-sm font-bold">
              <span>SELECT</span>
              <ChevronRight className="w-4 h-4" />
            </div>
          </motion.div>
        </div>

        {/* Corner decorations */}
        <div
          className={`absolute top-0 right-0 w-20 h-20 bg-gradient-to-bl from-neon-${game.color}/20 to-transparent rounded-bl-full opacity-50`}
        />
        <div
          className={`absolute bottom-0 left-0 w-16 h-16 bg-gradient-to-tr from-neon-${game.color}/10 to-transparent rounded-tr-full opacity-50`}
        />
      </NeonCard>
    </motion.div>
  );
}

// ================
// Game Types Configuration
// ================
const GAME_TYPES = [
  {
    type: "code" as TaskType,
    name: "CODE CHALLENGE",
    description: "Solve programming problems with your coding skills",
    icon: Code,
    color: "cyan",
    gradient: "from-neon-cyan/20 to-transparent",
  },
  {
    type: "draw" as TaskType,
    name: "DRAWING ARENA",
    description: "Create artistic masterpieces and unleash creativity",
    icon: Palette,
    color: "green",
    gradient: "from-neon-green/20 to-transparent",
  },
  {
    type: "rubik" as TaskType,
    name: "RUBIK'S RACE",
    description: "Solve cube patterns against the clock",
    icon: Box,
    color: "purple",
    gradient: "from-neon-purple/20 to-transparent",
  },
  {
    type: "pattern" as TaskType,
    name: "PATTERN MEMORY",
    description: "Remember and match complex sequences",
    icon: Grid3x3,
    color: "orange",
    gradient: "from-neon-orange/20 to-transparent",
  },
  {
    type: "typing" as TaskType,
    name: "TYPING SPEED",
    description: "Test your typing speed and accuracy",
    icon: Keyboard,
    color: "yellow",
    gradient: "from-neon-yellow/20 to-transparent",
  },
  {
    type: "sudoku" as TaskType,
    name: "SUDOKU PUZZLE",
    description: "Master number logic puzzles",
    icon: Grid3x3,
    color: "cyan",
    gradient: "from-neon-cyan/20 to-transparent",
  },
  {
    type: "hanoi" as TaskType,
    name: "TOWER OF HANOI",
    description: "Solve the classic tower puzzle",
    icon: Layers,
    color: "purple",
    gradient: "from-neon-purple/20 to-transparent",
  },
  {
    type: "math" as TaskType,
    name: "QUICK MATH",
    description: "Solve math problems at lightning speed",
    icon: Calculator,
    color: "cyan",
    gradient: "from-neon-cyan/20 to-transparent",
  },
  {
    type: "minesweeper" as TaskType,
    name: "MINESWEEPER",
    description: "Clear the dangerous minefield",
    icon: Bomb,
    color: "red",
    gradient: "from-neon-red/20 to-transparent",
  },
];

// ================
// Main Page Component
// ================
export default function SelectTypePage() {
  const router = useRouter();
  const [availableTasks, setAvailableTasks] = useState<
    Record<TaskType, Task[]>
  >({
    code: [],
    draw: [],
    rubik: [],
    pattern: [],
    typing: [],
    sudoku: [],
    hanoi: [],
    math: [],
    minesweeper: [],
  });
  const [teamScores, setTeamScores] = useState<Record<string, number>>({});

  useEffect(() => {
    loadTasks();
    loadTeamScores();
  }, []);

  const loadTasks = async () => {
    try {
      const tasks = await TaskService.getAll();
      const grouped: Record<TaskType, Task[]> = {
        code: tasks.filter(
          (t) => t.type === "code" && (t.active || t.is_active)
        ),
        draw: tasks.filter(
          (t) => t.type === "draw" && (t.active || t.is_active)
        ),
        rubik: tasks.filter(
          (t) => t.type === "rubik" && (t.active || t.is_active)
        ),
        pattern: tasks.filter(
          (t) => t.type === "pattern" && (t.active || t.is_active)
        ),
        typing: tasks.filter(
          (t) => t.type === "typing" && (t.active || t.is_active)
        ),
        sudoku: tasks.filter(
          (t) => t.type === "sudoku" && (t.active || t.is_active)
        ),
        hanoi: tasks.filter(
          (t) => t.type === "hanoi" && (t.active || t.is_active)
        ),
        math: tasks.filter(
          (t) => t.type === "math" && (t.active || t.is_active)
        ),
        minesweeper: tasks.filter(
          (t) => t.type === "minesweeper" && (t.active || t.is_active)
        ),
      };
      setAvailableTasks(grouped);
    } catch (error) {
      console.error("Failed to load tasks:", error);
    }
  };

  const loadTeamScores = async () => {
    try {
      const team = await getCurrentTeam();
      if (team) {
        const scores = await TeamService.getScoreBreakdown(team.id, false);
        setTeamScores(scores);
      }
    } catch (error) {
      console.error("Failed to load team scores:", error);
    }
  };

  const handleSelectType = (type: TaskType) => {
    // Navigate to game-specific task selection page
    router.push(`/station/${type}`);
  };

  const totalTasks = Object.values(availableTasks).reduce(
    (sum, tasks) => sum + tasks.length,
    0
  );

  return (
    <main className="min-h-screen relative">
      <AnimatedBackground />

      <div className="relative z-10 container mx-auto px-4 py-8">
        {/* Navigation */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between mb-8"
        >
          <NeonButton variant="outline" onClick={() => router.back()}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </NeonButton>
          <NeonButton variant="outline" onClick={() => router.push("/station")}>
            <Home className="w-4 h-4 mr-2" />
            Home
          </NeonButton>
        </motion.div>

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="text-center mb-12"
        >
          <GlitchText
            text="SELECT YOUR GAME"
            as="h1"
            className="text-4xl md:text-6xl mb-4"
          />

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="text-foreground/60 text-lg max-w-lg mx-auto"
          >
            Choose your challenge and prove your skills. Each game offers unique
            challenges and rewards!
          </motion.p>
        </motion.div>

        {/* Game Type Grid */}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 max-w-5xl mx-auto">
          {GAME_TYPES.map((game, index) => (
            <GameTypeCard
              key={game.type}
              game={game}
              taskCount={availableTasks[game.type].length}
              score={teamScores[game.type] || 0}
              index={index}
              onClick={() => handleSelectType(game.type)}
            />
          ))}
        </div>

        {/* Footer tip */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
          className="text-center mt-12 text-foreground/40 text-sm"
        >
          <p>
            💡 Tip: Complete challenges to earn points and climb the
            leaderboard!
          </p>
        </motion.div>
      </div>
    </main>
  );
}
