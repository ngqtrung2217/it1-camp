"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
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
} from "lucide-react";
import { GlitchText, NeonCard, NeonButton } from "@/components/ui";
import { TaskService } from "@/lib/supabase-service";
import type { TaskType, Task } from "@/types/database";
import toast from "react-hot-toast";

const GAME_TYPES = [
  {
    type: "code" as TaskType,
    name: "CODE CHALLENGE",
    description: "Solve programming problems",
    icon: Code,
    color: "cyan",
    gradient: "from-neon-cyan/20 to-transparent",
  },
  {
    type: "draw" as TaskType,
    name: "DRAWING ARENA",
    description: "Create artistic masterpieces",
    icon: Palette,
    color: "green",
    gradient: "from-neon-green/20 to-transparent",
  },
  {
    type: "rubik" as TaskType,
    name: "RUBIK'S RACE",
    description: "Solve cube patterns",
    icon: Box,
    color: "purple",
    gradient: "from-neon-purple/20 to-transparent",
  },
  {
    type: "pattern" as TaskType,
    name: "PATTERN MEMORY",
    description: "Remember and match sequences",
    icon: Grid3x3,
    color: "orange",
    gradient: "from-neon-orange/20 to-transparent",
  },
  {
    type: "typing" as TaskType,
    name: "TYPING SPEED",
    description: "Test your coding speed",
    icon: Keyboard,
    color: "yellow",
    gradient: "from-neon-yellow/20 to-transparent",
  },
  {
    type: "sudoku" as TaskType,
    name: "SUDOKU PUZZLE",
    description: "Solve number logic puzzles",
    icon: Grid3x3,
    color: "cyan",
    gradient: "from-neon-cyan/20 to-transparent",
  },
  {
    type: "hanoi" as TaskType,
    name: "TOWER OF HANOI",
    description: "Master the classic puzzle",
    icon: Layers,
    color: "purple",
    gradient: "from-neon-purple/20 to-transparent",
  },
  {
    type: "math" as TaskType,
    name: "QUICK MATH",
    description: "Solve math problems fast",
    icon: Calculator,
    color: "cyan",
    gradient: "from-neon-cyan/20 to-transparent",
  },
  {
    type: "minesweeper" as TaskType,
    name: "MINESWEEPER",
    description: "Clear the minefield",
    icon: Bomb,
    color: "red",
    gradient: "from-neon-red/20 to-transparent",
  },
];

export default function SelectTypePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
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

  useEffect(() => {
    loadTasks();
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

  const handleSelectType = async (type: TaskType) => {
    setLoading(true);
    try {
      const tasks = availableTasks[type];
      console.log(`Available ${type} tasks:`, tasks);

      if (tasks.length === 0) {
        toast.error(`No active ${type} tasks available`);
        setLoading(false);
        return;
      }

      // Random task from selected type
      const randomTask = tasks[Math.floor(Math.random() * tasks.length)];
      console.log("Selected random task:", randomTask);
      console.log("Task ID:", randomTask.id);
      console.log("Navigating to:", `/station/${type}/${randomTask.id}`);

      if (!randomTask.id || randomTask.id === "") {
        console.error("Task has empty ID:", randomTask);
        toast.error("Invalid task selected");
        setLoading(false);
        return;
      }

      router.push(`/station/${type}/${randomTask.id}`);
    } catch (error) {
      console.error("Failed to select type:", error);
      toast.error("Failed to load task");
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen p-4 md:p-8 grid-background">
      <div className="max-w-4xl mx-auto">
        {/* Navigation */}
        <div className="flex items-center justify-between mb-8">
          <NeonButton variant="outline" onClick={() => router.back()}>
            <ArrowLeft className="w-4 h-4" />
            Back
          </NeonButton>
          <NeonButton variant="outline" onClick={() => router.push("/station")}>
            <Home className="w-4 h-4" />
            Home
          </NeonButton>
        </div>

        {/* Header */}
        <div className="text-center mb-12">
          <GlitchText
            text="SELECT GAME TYPE"
            as="h1"
            className="text-4xl md:text-5xl mb-4"
          />
          <p className="text-foreground/50 text-lg">Choose your challenge</p>
        </div>

        {/* Game Type Cards */}
        <div className="grid gap-6 md:grid-cols-3">
          {GAME_TYPES.map((game, index) => {
            const Icon = game.icon;
            const taskCount = availableTasks[game.type].length;

            return (
              <motion.div
                key={game.type}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="cursor-pointer"
                onClick={() => !loading && handleSelectType(game.type)}
              >
                <NeonCard
                  className={`p-6 transition-all bg-gradient-to-br ${game.gradient}`}
                >
                  <div className="text-center">
                    <div
                      className={`inline-block p-4 rounded-lg bg-neon-${game.color}/10 border border-neon-${game.color}/30 mb-4`}
                    >
                      <Icon className={`w-12 h-12 text-neon-${game.color}`} />
                    </div>

                    <h3
                      className={`text-xl font-bold text-neon-${game.color} mb-2 font-[family-name:var(--font-orbitron)]`}
                    >
                      {game.name}
                    </h3>

                    <p className="text-foreground/60 text-sm mb-4">
                      {game.description}
                    </p>

                    <div className="flex items-center justify-center gap-2 text-xs text-foreground/40">
                      <div
                        className={`w-2 h-2 rounded-full ${
                          taskCount > 0 ? "bg-neon-green" : "bg-foreground/20"
                        }`}
                      />
                      <span>{taskCount} tasks available</span>
                    </div>
                  </div>
                </NeonCard>
              </motion.div>
            );
          })}
        </div>
      </div>
    </main>
  );
}
