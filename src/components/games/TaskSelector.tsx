"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  motion,
  AnimatePresence,
  useMotionValue,
  useTransform,
  useSpring,
} from "framer-motion";
import {
  ArrowLeft,
  Home,
  Shuffle,
  Clock,
  Trophy,
  Star,
  Sparkles,
  Zap,
  Play,
  ChevronRight,
  Loader2,
  Target,
  Flame,
  Crown,
} from "lucide-react";
import { NeonCard, NeonButton, GlitchText } from "@/components/ui";
import { TaskService, SessionService } from "@/lib/supabase-service";
import { getCurrentTeam } from "@/lib/team-helper";
import type { Task, TaskType } from "@/types/database";
import toast from "react-hot-toast";
import confetti from "canvas-confetti";

// ================
// Types
// ================
interface TaskSelectorProps {
  gameType: TaskType;
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  accentColor: string;
  gradientFrom: string;
  gradientTo: string;
}

// ================
// Animated Background Particles
// ================
function FloatingParticles({ color }: { color: string }) {
  const particles = Array.from({ length: 30 }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    y: Math.random() * 100,
    size: Math.random() * 4 + 2,
    duration: Math.random() * 20 + 10,
    delay: Math.random() * 5,
  }));

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {particles.map((particle) => (
        <motion.div
          key={particle.id}
          className={`absolute rounded-full ${color} opacity-20`}
          style={{
            width: particle.size,
            height: particle.size,
            left: `${particle.x}%`,
            top: `${particle.y}%`,
          }}
          animate={{
            y: [0, -30, 0],
            x: [0, Math.sin(particle.id) * 20, 0],
            opacity: [0.1, 0.3, 0.1],
            scale: [1, 1.2, 1],
          }}
          transition={{
            duration: particle.duration,
            delay: particle.delay,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
      ))}
    </div>
  );
}

// ================
// Glowing Orb Effect
// ================
function GlowingOrb({
  color,
  className,
}: {
  color: string;
  className?: string;
}) {
  return (
    <motion.div
      className={`absolute rounded-full blur-3xl opacity-30 ${color} ${className}`}
      animate={{
        scale: [1, 1.2, 1],
        opacity: [0.2, 0.4, 0.2],
      }}
      transition={{
        duration: 4,
        repeat: Infinity,
        ease: "easeInOut",
      }}
    />
  );
}

// ================
// Random Task Wheel Component
// ================
function RandomTaskWheel({
  tasks,
  onSelect,
  isSpinning,
  accentColor,
}: {
  tasks: Task[];
  onSelect: (task: Task) => void;
  isSpinning: boolean;
  accentColor: string;
}) {
  const [rotation, setRotation] = useState(0);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  useEffect(() => {
    if (isSpinning && tasks.length > 0) {
      // Random spins (3-5 full rotations + random position)
      const spins = 3 + Math.random() * 2;
      const targetIndex = Math.floor(Math.random() * tasks.length);
      const targetRotation = spins * 360 + (targetIndex / tasks.length) * 360;

      setRotation(targetRotation);
      setSelectedIndex(targetIndex);

      // Trigger selection after animation
      setTimeout(() => {
        onSelect(tasks[targetIndex]);
      }, 3000);
    }
  }, [isSpinning, tasks, onSelect]);

  if (tasks.length === 0) return null;

  const anglePerTask = 360 / tasks.length;

  return (
    <div className="relative w-64 h-64 mx-auto">
      {/* Glow effect */}
      <div
        className={`absolute inset-0 rounded-full bg-gradient-to-r ${accentColor} opacity-20 blur-xl animate-pulse`}
      />

      {/* Pointer */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-2 z-20">
        <div
          className={`w-0 h-0 border-l-[12px] border-r-[12px] border-t-[20px] border-l-transparent border-r-transparent ${
            accentColor.includes("cyan")
              ? "border-t-neon-cyan"
              : accentColor.includes("green")
              ? "border-t-neon-green"
              : accentColor.includes("purple")
              ? "border-t-neon-purple"
              : "border-t-neon-yellow"
          }`}
        />
      </div>

      {/* Wheel */}
      <motion.div
        className="relative w-full h-full rounded-full border-4 border-foreground/20 overflow-hidden"
        style={{ rotate: rotation }}
        animate={{ rotate: rotation }}
        transition={{
          duration: 3,
          ease: [0.2, 0.8, 0.2, 1],
        }}
      >
        {tasks.map((task, index) => {
          const startAngle = index * anglePerTask;
          const colors = [
            "from-neon-cyan/40 to-neon-cyan/10",
            "from-neon-green/40 to-neon-green/10",
            "from-neon-purple/40 to-neon-purple/10",
            "from-neon-yellow/40 to-neon-yellow/10",
            "from-neon-red/40 to-neon-red/10",
            "from-neon-orange/40 to-neon-orange/10",
          ];

          return (
            <div
              key={task.id}
              className={`absolute inset-0 bg-gradient-to-r ${
                colors[index % colors.length]
              }`}
              style={{
                clipPath: `polygon(50% 50%, ${
                  50 + 50 * Math.cos(((startAngle - 90) * Math.PI) / 180)
                }% ${
                  50 + 50 * Math.sin(((startAngle - 90) * Math.PI) / 180)
                }%, ${
                  50 +
                  50 *
                    Math.cos(((startAngle + anglePerTask - 90) * Math.PI) / 180)
                }% ${
                  50 +
                  50 *
                    Math.sin(((startAngle + anglePerTask - 90) * Math.PI) / 180)
                }%)`,
              }}
            >
              <div
                className="absolute text-[8px] font-bold text-white/80 whitespace-nowrap"
                style={{
                  left: "50%",
                  top: "25%",
                  transform: `rotate(${
                    startAngle + anglePerTask / 2
                  }deg) translateX(-50%)`,
                }}
              >
                {task.title.substring(0, 10)}...
              </div>
            </div>
          );
        })}

        {/* Center circle */}
        <div className="absolute inset-1/4 rounded-full bg-background border-2 border-foreground/30 flex items-center justify-center">
          <Shuffle className="w-8 h-8 text-foreground/50" />
        </div>
      </motion.div>
    </div>
  );
}

// ================
// Task Card Component
// ================
function TaskCard({
  task,
  index,
  onSelect,
  isSelected,
  accentColor,
  score,
}: {
  task: Task;
  index: number;
  onSelect: (task: Task) => void;
  isSelected: boolean;
  accentColor: string;
  score?: number;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const rotateX = useTransform(y, [-100, 100], [10, -10]);
  const rotateY = useTransform(x, [-100, 100], [-10, 10]);

  const springConfig = { stiffness: 300, damping: 30 };
  const springRotateX = useSpring(rotateX, springConfig);
  const springRotateY = useSpring(rotateY, springConfig);

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    x.set(e.clientX - centerX);
    y.set(e.clientY - centerY);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
  };

  const difficultyStars =
    task.difficulty === "hard" ? 3 : task.difficulty === "medium" ? 2 : 1;
  const difficultyLabel =
    task.difficulty === "hard"
      ? "HARD"
      : task.difficulty === "medium"
      ? "MEDIUM"
      : "EASY";
  const difficultyColor =
    task.difficulty === "hard"
      ? "text-neon-red"
      : task.difficulty === "medium"
      ? "text-neon-yellow"
      : "text-neon-green";

  return (
    <motion.div
      ref={cardRef}
      initial={{ opacity: 0, y: 50, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -50, scale: 0.9 }}
      transition={{ delay: index * 0.1, type: "spring", stiffness: 100 }}
      style={{
        rotateX: springRotateX,
        rotateY: springRotateY,
        transformStyle: "preserve-3d",
      }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      whileHover={{ scale: 1.02, z: 50 }}
      whileTap={{ scale: 0.98 }}
      onClick={() => onSelect(task)}
      className="cursor-pointer perspective-1000"
    >
      <NeonCard
        className={`relative p-6 h-full transition-all duration-300 overflow-hidden group ${
          isSelected
            ? "ring-2 ring-offset-2 ring-offset-background shadow-lg shadow-neon-cyan/30"
            : ""
        }`}
      >
        {/* Animated gradient background */}
        <div
          className={`absolute inset-0 bg-gradient-to-br ${accentColor} opacity-0 group-hover:opacity-10 transition-opacity duration-500`}
        />

        {/* Shine effect */}
        <motion.div
          className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -skew-x-12"
          initial={{ x: "-200%" }}
          whileHover={{ x: "200%" }}
          transition={{ duration: 0.8 }}
        />

        {/* Content */}
        <div className="relative z-10">
          {/* Header */}
          <div className="flex items-start justify-between mb-4">
            <div className="flex-1">
              <h3 className="text-lg font-bold text-foreground group-hover:text-neon-cyan transition-colors line-clamp-1 font-[family-name:var(--font-orbitron)]">
                {task.title}
              </h3>
              <div className="flex items-center gap-2 mt-1">
                <span className={`text-xs font-bold ${difficultyColor}`}>
                  {difficultyLabel}
                </span>
                <div className="flex">
                  {Array.from({ length: difficultyStars }).map((_, i) => (
                    <Star
                      key={i}
                      className={`w-3 h-3 ${difficultyColor} fill-current`}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Score badge */}
            <div
              className={`px-3 py-1 rounded-full bg-gradient-to-r ${accentColor} text-white text-xs font-bold`}
            >
              {score ? `${score} pts` : "0 pts"}
            </div>
          </div>

          {/* Description */}
          <p className="text-foreground/60 text-sm mb-4 line-clamp-2">
            {task.description || "Complete this challenge to earn points!"}
          </p>

          {/* Stats */}
          <div className="flex items-center gap-4 text-xs text-foreground/50">
            <div className="flex items-center gap-1">
              <Clock className="w-4 h-4" />
              <span>{Math.floor((task.time_limit || 300) / 60)}m</span>
            </div>
            <div className="flex items-center gap-1">
              <Trophy className="w-4 h-4" />
              <span>100 max</span>
            </div>
          </div>

          {/* Hover indicator */}
          <motion.div
            className="absolute bottom-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity"
            initial={{ x: -10 }}
            whileHover={{ x: 0 }}
          >
            <div
              className={`flex items-center gap-1 text-sm font-bold ${
                accentColor.includes("cyan")
                  ? "text-neon-cyan"
                  : accentColor.includes("green")
                  ? "text-neon-green"
                  : "text-neon-purple"
              }`}
            >
              <span>START</span>
              <ChevronRight className="w-4 h-4" />
            </div>
          </motion.div>
        </div>

        {/* Corner decoration */}
        <div
          className={`absolute top-0 right-0 w-16 h-16 bg-gradient-to-bl ${accentColor} opacity-20 rounded-bl-full`}
        />
      </NeonCard>
    </motion.div>
  );
}

// ================
// Random Selection Modal
// ================
function RandomSelectionModal({
  isOpen,
  onClose,
  tasks,
  onTaskSelected,
  gameType,
  accentColor,
  taskScores,
}: {
  isOpen: boolean;
  onClose: () => void;
  tasks: Task[];
  onTaskSelected: (task: Task) => void;
  gameType: string;
  accentColor: string;
  taskScores: Record<string, number>;
}) {
  const [phase, setPhase] = useState<"ready" | "spinning" | "selected">(
    "ready"
  );
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const router = useRouter();

  const handleSpin = () => {
    setPhase("spinning");
  };

  const handleTaskSelected = (task: Task) => {
    setSelectedTask(task);
    setPhase("selected");

    // Confetti celebration!
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 },
      colors: ["#00E5FF", "#39FF14", "#FFD700", "#FF1493"],
    });
  };

  const handleStart = () => {
    if (selectedTask) {
      router.push(`/station/${gameType}/${selectedTask.id}`);
    }
  };

  const handleReset = () => {
    setPhase("ready");
    setSelectedTask(null);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-md"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.8, opacity: 0, rotateX: -15 }}
            animate={{ scale: 1, opacity: 1, rotateX: 0 }}
            exit={{ scale: 0.8, opacity: 0, rotateX: 15 }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-lg"
          >
            <NeonCard className="p-8 relative overflow-hidden">
              {/* Background effects */}
              <div
                className={`absolute inset-0 bg-gradient-to-br ${accentColor} opacity-5`}
              />
              <GlowingOrb
                color={
                  accentColor.includes("cyan")
                    ? "bg-neon-cyan"
                    : "bg-neon-green"
                }
                className="w-64 h-64 -top-32 -right-32"
              />

              <div className="relative z-10">
                {/* Header */}
                <div className="text-center mb-8">
                  <motion.div
                    animate={{ rotate: phase === "spinning" ? 360 : 0 }}
                    transition={{
                      duration: 0.5,
                      repeat: phase === "spinning" ? Infinity : 0,
                      ease: "linear",
                    }}
                    className="inline-block mb-4"
                  >
                    <Shuffle className="w-12 h-12 text-neon-yellow" />
                  </motion.div>
                  <h2 className="text-2xl font-bold text-foreground font-[family-name:var(--font-orbitron)]">
                    {phase === "ready" && "RANDOM CHALLENGE"}
                    {phase === "spinning" && "SELECTING..."}
                    {phase === "selected" && "CHALLENGE SELECTED!"}
                  </h2>
                  <p className="text-foreground/60 mt-2">
                    {phase === "ready" &&
                      "Spin the wheel to get a random task!"}
                    {phase === "spinning" &&
                      "Finding the perfect challenge for you..."}
                    {phase === "selected" && "Ready to begin your adventure?"}
                  </p>
                </div>

                {/* Wheel or Selected Task */}
                <AnimatePresence mode="wait">
                  {(phase === "ready" || phase === "spinning") && (
                    <motion.div
                      key="wheel"
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.8 }}
                      className="mb-8"
                    >
                      <RandomTaskWheel
                        tasks={tasks}
                        onSelect={handleTaskSelected}
                        isSpinning={phase === "spinning"}
                        accentColor={accentColor}
                      />
                    </motion.div>
                  )}

                  {phase === "selected" && selectedTask && (
                    <motion.div
                      key="selected"
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mb-8"
                    >
                      <NeonCard
                        className={`p-6 bg-gradient-to-br ${accentColor} bg-opacity-10 border-2`}
                      >
                        <div className="flex items-center gap-4">
                          <div className="w-16 h-16 rounded-xl bg-background/50 flex items-center justify-center">
                            <Crown className="w-8 h-8 text-neon-yellow" />
                          </div>
                          <div className="flex-1">
                            <h3 className="text-lg font-bold text-foreground font-[family-name:var(--font-orbitron)]">
                              {selectedTask.title}
                            </h3>
                            <div className="flex items-center gap-4 mt-1 text-sm text-foreground/60">
                              <span className="flex items-center gap-1">
                                <Clock className="w-4 h-4" />
                                {Math.floor(
                                  (selectedTask.time_limit || 300) / 60
                                )}
                                m
                              </span>
                              <span className="flex items-center gap-1">
                                <Trophy className="w-4 h-4" />
                                {taskScores[selectedTask.id] ? `${taskScores[selectedTask.id]} pts` : '0 pts'}
                              </span>
                            </div>
                          </div>
                        </div>
                      </NeonCard>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Actions */}
                <div className="flex gap-4 justify-center">
                  {phase === "ready" && (
                    <>
                      <NeonButton variant="outline" onClick={onClose}>
                        Cancel
                      </NeonButton>
                      <NeonButton onClick={handleSpin}>
                        <Sparkles className="w-4 h-4 mr-2" />
                        Spin!
                      </NeonButton>
                    </>
                  )}

                  {phase === "spinning" && (
                    <div className="flex items-center gap-2 text-foreground/60">
                      <Loader2 className="w-5 h-5 animate-spin" />
                      <span>Spinning...</span>
                    </div>
                  )}

                  {phase === "selected" && (
                    <>
                      <NeonButton variant="outline" onClick={handleReset}>
                        <Shuffle className="w-4 h-4 mr-2" />
                        Try Again
                      </NeonButton>
                      <NeonButton onClick={handleStart}>
                        <Play className="w-4 h-4 mr-2" />
                        Start Challenge
                      </NeonButton>
                    </>
                  )}
                </div>
              </div>
            </NeonCard>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ================
// Main Task Selector Component
// ================
export function TaskSelector({
  gameType,
  title,
  subtitle,
  icon,
  accentColor,
  gradientFrom,
  gradientTo,
}: TaskSelectorProps) {
  const router = useRouter();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [showRandomModal, setShowRandomModal] = useState(false);
  const [taskScores, setTaskScores] = useState<Record<string, number>>({});

  useEffect(() => {
    loadTasks();
  }, [gameType]);

  const loadTasks = async () => {
    try {
      setLoading(true);
      const allTasks = await TaskService.getByType(gameType);
      const activeTasks = allTasks.filter((t) => t.active || t.is_active);
      setTasks(activeTasks);

      // Load team's scores for each task
      try {
        const team = await getCurrentTeam();
        if (team) {
          const scores: Record<string, number> = {};

          // Get all completed sessions for this team and game type
          const sessions = await SessionService.getAllWithTasks();
          const teamSessions = sessions.filter(
            (s) =>
              s.team_id === team.id &&
              s.task_type === gameType &&
              s.status === "completed"
          );

          // Get highest score for each task
          for (const task of activeTasks) {
            const taskSessions = teamSessions.filter(
              (s) => s.task_id === task.id
            );
            if (taskSessions.length > 0) {
              const highestScore = Math.max(
                ...taskSessions.map((s) => s.final_score || 0)
              );
              scores[task.id] = highestScore;
            }
          }

          setTaskScores(scores);
        }
      } catch (scoreError) {
        console.error("Failed to load task scores:", scoreError);
        // Don't show error toast, just continue without scores
      }
    } catch (error) {
      console.error("Failed to load tasks:", error);
      toast.error("Failed to load tasks");
    } finally {
      setLoading(false);
    }
  };

  const handleTaskSelect = (task: Task) => {
    setSelectedTask(task);
    // Navigate to the task page
    router.push(`/station/${gameType}/${task.id}`);
  };

  const handleRandomSelect = () => {
    if (tasks.length === 0) {
      toast.error("No tasks available");
      return;
    }
    setShowRandomModal(true);
  };

  return (
    <main className="min-h-screen relative overflow-hidden">
      {/* Animated background */}
      <div
        className={`absolute inset-0 bg-gradient-to-br ${gradientFrom} ${gradientTo} opacity-50`}
      />
      <FloatingParticles
        color={
          accentColor.includes("cyan")
            ? "bg-neon-cyan"
            : accentColor.includes("green")
            ? "bg-neon-green"
            : "bg-neon-purple"
        }
      />

      {/* Glowing orbs */}
      <GlowingOrb
        color={accentColor.includes("cyan") ? "bg-neon-cyan" : "bg-neon-green"}
        className="w-96 h-96 -top-48 -left-48"
      />
      <GlowingOrb
        color={
          accentColor.includes("purple") ? "bg-neon-purple" : "bg-neon-yellow"
        }
        className="w-64 h-64 bottom-20 -right-32"
      />

      <div className="relative z-10 container mx-auto px-4 py-8">
        {/* Navigation */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between mb-8"
        >
          <NeonButton
            variant="outline"
            onClick={() => router.push("/station/select-type")}
          >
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
          <motion.div
            animate={{
              scale: [1, 1.1, 1],
              rotate: [0, 5, -5, 0],
            }}
            transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
            className="inline-block mb-4"
          >
            {icon}
          </motion.div>

          <GlitchText
            text={title}
            as="h1"
            className="text-4xl md:text-5xl mb-4"
          />
          <p className="text-foreground/60 text-lg max-w-md mx-auto">
            {subtitle}
          </p>

          {/* Stats */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="flex items-center justify-center gap-6 mt-6"
          >
            <div className="flex items-center gap-2 text-foreground/50">
              <Target className="w-5 h-5" />
              <span>{tasks.length} challenges</span>
            </div>
            <div className="flex items-center gap-2 text-foreground/50">
              <Flame className="w-5 h-5" />
              <span>Ready to play</span>
            </div>
          </motion.div>
        </motion.div>

        {/* Random Selection Button */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
          className="mb-8"
        >
          <motion.div
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleRandomSelect}
            className="cursor-pointer"
          >
            <NeonCard
              className={`p-6 bg-gradient-to-r ${gradientFrom} ${gradientTo} border-2 border-neon-yellow/50 relative overflow-hidden group`}
            >
              {/* Animated shine */}
              <motion.div
                className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -skew-x-12"
                animate={{ x: ["-200%", "200%"] }}
                transition={{ duration: 3, repeat: Infinity, repeatDelay: 2 }}
              />

              <div className="relative z-10 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <motion.div className="w-16 h-16 rounded-xl bg-neon-yellow/20 flex items-center justify-center">
                    <Shuffle className="w-8 h-8 text-neon-yellow" />
                  </motion.div>
                  <div>
                    <h3 className="text-xl font-bold text-neon-yellow font-[family-name:var(--font-orbitron)]">
                      RANDOM CHALLENGE
                    </h3>
                    <p className="text-foreground/60">
                      Let fate decide your next challenge!
                    </p>
                  </div>
                </div>

                <motion.div
                  animate={{ x: [0, 10, 0] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                >
                  <Zap className="w-8 h-8 text-neon-yellow" />
                </motion.div>
              </div>
            </NeonCard>
          </motion.div>
        </motion.div>

        {/* Task Grid */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
            >
              <Loader2 className="w-12 h-12 text-foreground/50" />
            </motion.div>
          </div>
        ) : tasks.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-20"
          >
            <div className="text-6xl mb-4">🎮</div>
            <h3 className="text-xl font-bold text-foreground/70 mb-2">
              No Tasks Available
            </h3>
            <p className="text-foreground/50">
              Check back later for new challenges!
            </p>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="grid gap-6 md:grid-cols-2 lg:grid-cols-3"
          >
            <AnimatePresence>
              {tasks.map((task, index) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  index={index}
                  onSelect={handleTaskSelect}
                  isSelected={selectedTask?.id === task.id}
                  accentColor={accentColor}
                  score={taskScores[task.id]}
                />
              ))}
            </AnimatePresence>
          </motion.div>
        )}

        {/* Random Selection Modal */}
        <RandomSelectionModal
          isOpen={showRandomModal}
          onClose={() => setShowRandomModal(false)}
          tasks={tasks}
          onTaskSelected={(task) => {}}
          gameType={gameType}
          accentColor={accentColor}
          taskScores={taskScores}
        />
      </div>
    </main>
  );
}

export default TaskSelector;
