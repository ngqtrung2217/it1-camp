"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Code2,
  Palette,
  Box,
  Grid3x3,
  Keyboard,
  Layers,
  Dices,
  ArrowLeft,
  Home,
  Sparkles,
  RefreshCw,
  Play,
  Clock,
  TrendingUp,
  Calculator,
  Bomb,
} from "lucide-react";
import { NeonCard, NeonButton, GlitchText } from "@/components/ui";
import { TaskType, Task } from "@/types/database";
import { TaskService } from "@/lib/supabase-service";
import toast from "react-hot-toast";

interface RandomGameSelectorProps {
  onSelect: (task: Task) => void;
  onBack: () => void;
  onHome: () => void;
}

const GAME_ICONS: Record<TaskType, React.ReactNode> = {
  code: <Code2 className="w-16 h-16" />,
  draw: <Palette className="w-16 h-16" />,
  rubik: <Box className="w-16 h-16" />,
  pattern: <Grid3x3 className="w-16 h-16" />,
  typing: <Keyboard className="w-16 h-16" />,
  sudoku: <Grid3x3 className="w-16 h-16" />,
  hanoi: <Layers className="w-16 h-16" />,
  math: <Calculator className="w-16 h-16" />,
  minesweeper: <Bomb className="w-16 h-16" />,
};

const GAME_COLORS: Record<
  TaskType,
  { text: string; bg: string; border: string }
> = {
  code: {
    text: "text-neon-cyan",
    bg: "bg-neon-cyan/10",
    border: "border-neon-cyan",
  },
  draw: {
    text: "text-neon-green",
    bg: "bg-neon-green/10",
    border: "border-neon-green",
  },
  rubik: {
    text: "text-neon-purple",
    bg: "bg-neon-purple/10",
    border: "border-neon-purple",
  },
  pattern: {
    text: "text-neon-orange",
    bg: "bg-neon-orange/10",
    border: "border-neon-orange",
  },
  typing: {
    text: "text-neon-yellow",
    bg: "bg-neon-yellow/10",
    border: "border-neon-yellow",
  },
  sudoku: {
    text: "text-neon-cyan",
    bg: "bg-neon-cyan/10",
    border: "border-neon-cyan",
  },
  hanoi: {
    text: "text-neon-purple",
    bg: "bg-neon-purple/10",
    border: "border-neon-purple",
  },
  math: {
    text: "text-neon-cyan",
    bg: "bg-neon-cyan/10",
    border: "border-neon-cyan",
  },
  minesweeper: {
    text: "text-neon-red",
    bg: "bg-neon-red/10",
    border: "border-neon-red",
  },
};

const GAME_NAMES: Record<TaskType, string> = {
  code: "CODE CHALLENGE",
  draw: "DRAWING ARENA",
  rubik: "RUBIK'S RACE",
  pattern: "PATTERN MEMORY",
  typing: "TYPING SPEED",
  sudoku: "SUDOKU PUZZLE",
  hanoi: "TOWER OF HANOI",
  math: "QUICK MATH",
  minesweeper: "MINESWEEPER",
};

export function RandomGameSelector({
  onSelect,
  onBack,
  onHome,
}: RandomGameSelectorProps) {
  const [phase, setPhase] = useState<"type" | "task" | "ready">("type");
  const [selectedType, setSelectedType] = useState<TaskType | null>(null);
  const [availableTasks, setAvailableTasks] = useState<Task[]>([]);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [spinning, setSpinning] = useState(false);
  const [loadingTasks, setLoadingTasks] = useState(false);

  // Random type selection
  const handleRandomType = async () => {
    setSpinning(true);

    const types: TaskType[] = [
      "code",
      "draw",
      "rubik",
      "pattern",
      "typing",
      "sudoku",
      "hanoi",
      "math",
      "minesweeper",
    ];
    let currentIndex = 0;
    const spinDuration = 2000;
    const interval = 100;
    const spinCount = spinDuration / interval;

    const spinInterval = setInterval(() => {
      currentIndex = (currentIndex + 1) % types.length;
      setSelectedType(types[currentIndex]);
    }, interval);

    setTimeout(() => {
      clearInterval(spinInterval);
      const finalType = types[Math.floor(Math.random() * types.length)];
      setSelectedType(finalType);
      setSpinning(false);

      // Load tasks for this type
      loadTasksForType(finalType);
    }, spinDuration);
  };

  // Load tasks for selected type
  const loadTasksForType = async (type: TaskType) => {
    setLoadingTasks(true);
    try {
      const allTasks = await TaskService.getAll();
      const tasksOfType = allTasks.filter(
        (t) => t.type === type && (t.active || t.is_active)
      );

      if (tasksOfType.length === 0) {
        toast.error(`No active ${type} tasks available`);
        setPhase("type");
        setSelectedType(null);
        return;
      }

      setAvailableTasks(tasksOfType);
      setPhase("task");
    } catch (error) {
      console.error("Failed to load tasks:", error);
      toast.error("Failed to load tasks");
      setPhase("type");
      setSelectedType(null);
    } finally {
      setLoadingTasks(false);
    }
  };

  // Random task selection
  const handleRandomTask = () => {
    if (availableTasks.length === 0) return;

    setSpinning(true);
    let currentIndex = 0;
    const spinDuration = 2000;
    const interval = 150;

    const spinInterval = setInterval(() => {
      currentIndex = (currentIndex + 1) % availableTasks.length;
      setSelectedTask(availableTasks[currentIndex]);
    }, interval);

    setTimeout(() => {
      clearInterval(spinInterval);
      const finalTask =
        availableTasks[Math.floor(Math.random() * availableTasks.length)];
      setSelectedTask(finalTask);
      setSpinning(false);
      setPhase("ready");
    }, spinDuration);
  };

  // Manual task selection
  const handleManualTaskSelect = (task: Task) => {
    setSelectedTask(task);
    setPhase("ready");
  };

  // Reset to type selection
  const handleBackToType = () => {
    setPhase("type");
    setSelectedType(null);
    setSelectedTask(null);
    setAvailableTasks([]);
  };

  // Reset to task selection
  const handleBackToTask = () => {
    setPhase("task");
    setSelectedTask(null);
  };

  const colors = selectedType ? GAME_COLORS[selectedType] : GAME_COLORS.code;

  return (
    <div className="space-y-6">
      {/* Navigation Buttons */}
      <div className="flex items-center justify-between">
        <div className="flex gap-2">
          {phase === "type" ? (
            <NeonButton variant="outline" onClick={onBack}>
              <ArrowLeft className="w-4 h-4" />
              Back to Lobby
            </NeonButton>
          ) : phase === "task" ? (
            <NeonButton variant="outline" onClick={handleBackToType}>
              <ArrowLeft className="w-4 h-4" />
              Change Type
            </NeonButton>
          ) : (
            <NeonButton variant="outline" onClick={handleBackToTask}>
              <ArrowLeft className="w-4 h-4" />
              Change Task
            </NeonButton>
          )}
        </div>
        <NeonButton variant="outline" onClick={onHome}>
          <Home className="w-4 h-4" />
          Home
        </NeonButton>
      </div>

      <AnimatePresence mode="wait">
        {/* Phase 1: Random Game Type */}
        {phase === "type" && (
          <motion.div
            key="type-selection"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-6"
          >
            <div className="text-center">
              <GlitchText
                text="RANDOM GAME TYPE"
                as="h2"
                className="text-3xl text-neon-cyan mb-2"
              />
              <p className="text-foreground/50">
                Press the button to get a random challenge
              </p>
            </div>

            {/* Type Display */}
            <NeonCard
              className={`p-12 text-center ${colors.bg} border-2 ${colors.border}`}
            >
              <motion.div
                animate={spinning ? { rotateY: 360 } : {}}
                transition={{ duration: 0.5, repeat: spinning ? Infinity : 0 }}
                className={`inline-block ${colors.text} mb-4`}
              >
                {selectedType ? (
                  GAME_ICONS[selectedType]
                ) : (
                  <Dices className="w-16 h-16" />
                )}
              </motion.div>
              <h3
                className={`text-2xl font-bold ${colors.text} font-[family-name:var(--font-orbitron)]`}
              >
                {selectedType ? GAME_NAMES[selectedType] : "READY TO SPIN?"}
              </h3>
            </NeonCard>

            {/* Spin Button */}
            <NeonButton
              variant="cyan"
              size="lg"
              className="w-full"
              onClick={handleRandomType}
              disabled={spinning || loadingTasks}
            >
              {spinning ? (
                <>
                  <RefreshCw className="w-5 h-5 animate-spin" />
                  <span>Spinning...</span>
                </>
              ) : loadingTasks ? (
                <>
                  <RefreshCw className="w-5 h-5 animate-spin" />
                  <span>Loading Tasks...</span>
                </>
              ) : (
                <>
                  <Dices className="w-5 h-5" />
                  <span>Spin for Game Type</span>
                </>
              )}
            </NeonButton>
          </motion.div>
        )}

        {/* Phase 2: Random Task Selection */}
        {phase === "task" && selectedType && (
          <motion.div
            key="task-selection"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-6"
          >
            <div className="text-center">
              <div
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-full ${colors.bg} border ${colors.border} mb-4`}
              >
                {GAME_ICONS[selectedType]}
                <span className={`text-lg font-bold ${colors.text}`}>
                  {GAME_NAMES[selectedType]}
                </span>
              </div>
              <GlitchText
                text="SELECT YOUR TASK"
                as="h2"
                className="text-2xl text-neon-cyan mb-2"
              />
              <p className="text-foreground/50">
                Random spin or choose manually ({availableTasks.length} tasks
                available)
              </p>
            </div>

            {/* Selected Task Preview */}
            {selectedTask && (
              <NeonCard
                className={`p-6 ${colors.bg} border-2 ${colors.border}`}
              >
                <div className="flex items-start gap-4">
                  <motion.div
                    animate={spinning ? { scale: [1, 1.2, 1] } : {}}
                    transition={{
                      duration: 0.3,
                      repeat: spinning ? Infinity : 0,
                    }}
                    className={colors.text}
                  >
                    <Sparkles className="w-8 h-8" />
                  </motion.div>
                  <div className="flex-1">
                    <h3 className={`text-xl font-bold ${colors.text} mb-2`}>
                      {selectedTask.title}
                    </h3>
                    <p className="text-foreground/70 text-sm">
                      {selectedTask.description ||
                        selectedTask.content?.substring(0, 150)}
                    </p>
                    <div className="flex gap-2 mt-3 text-xs">
                      <span
                        className={`px-2 py-1 rounded ${colors.bg} ${colors.text}`}
                      >
                        {selectedTask.difficulty}
                      </span>
                      {selectedTask.assets?.time_limit && (
                        <span className="px-2 py-1 rounded bg-background-secondary text-foreground/70">
                          {selectedTask.assets.time_limit} min
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </NeonCard>
            )}

            {/* Random Spin Button */}
            <NeonButton
              variant="cyan"
              size="lg"
              className="w-full"
              onClick={handleRandomTask}
              disabled={spinning}
            >
              {spinning ? (
                <>
                  <RefreshCw className="w-5 h-5 animate-spin" />
                  <span>Spinning...</span>
                </>
              ) : (
                <>
                  <Dices className="w-5 h-5" />
                  <span>Random Task</span>
                </>
              )}
            </NeonButton>

            {/* Manual Selection */}
            <div>
              <p className="text-center text-foreground/50 text-sm mb-3">
                Or choose manually:
              </p>
              <div className="grid gap-2 max-h-64 overflow-y-auto custom-scrollbar">
                {availableTasks.map((task) => (
                  <motion.button
                    key={task.id}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => handleManualTaskSelect(task)}
                    className={`p-3 rounded-lg border text-left transition-all ${
                      selectedTask?.id === task.id
                        ? `${colors.bg} ${colors.border} border-2`
                        : "bg-background-secondary border-border hover:border-neon-cyan/30"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-medium text-sm">{task.title}</h4>
                        <p className="text-xs text-foreground/50 mt-1">
                          {task.difficulty} • {task.assets?.time_limit || 30}{" "}
                          min
                        </p>
                      </div>
                      {selectedTask?.id === task.id && (
                        <Sparkles className={`w-5 h-5 ${colors.text}`} />
                      )}
                    </div>
                  </motion.button>
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {/* Phase 3: Ready to Start */}
        {phase === "ready" && selectedTask && selectedType && (
          <motion.div
            key="ready"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="space-y-6"
          >
            <div className="text-center">
              <GlitchText
                text="READY TO START!"
                as="h2"
                className="text-3xl text-neon-green mb-2"
              />
            </div>

            <NeonCard className={`p-8 ${colors.bg} border-2 ${colors.border}`}>
              <div className="text-center mb-6">
                <div className={`inline-block ${colors.text} mb-4`}>
                  {GAME_ICONS[selectedType]}
                </div>
                <h3 className={`text-2xl font-bold ${colors.text} mb-2`}>
                  {selectedTask.title}
                </h3>
                <p className="text-foreground/70">
                  {selectedTask.description || selectedTask.content}
                </p>
              </div>

              <div className="flex gap-4 justify-center text-sm">
                <div
                  className={`px-4 py-2 rounded ${colors.bg} ${colors.text} flex items-center gap-2`}
                >
                  <TrendingUp className="w-4 h-4" />
                  <span>{selectedTask.difficulty}</span>
                </div>
                {selectedTask.assets?.time_limit && (
                  <div className="px-4 py-2 rounded bg-background-secondary text-foreground/70 flex items-center gap-2">
                    <Clock className="w-4 h-4" />
                    <span>{selectedTask.assets.time_limit} minutes</span>
                  </div>
                )}
              </div>
            </NeonCard>

            <NeonButton
              variant="green"
              size="lg"
              className="w-full"
              onClick={() => onSelect(selectedTask)}
            >
              <Play className="w-5 h-5" />
              <span>START CHALLENGE</span>
            </NeonButton>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
