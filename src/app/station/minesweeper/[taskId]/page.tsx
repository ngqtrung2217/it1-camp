"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, Bomb, Loader2 } from "lucide-react";
import { NeonButton } from "@/components/ui";
import { MinesweeperEngine } from "@/components/games";
import {
  TaskService,
  SessionService,
  TeamService,
  ActivityLogService,
} from "@/lib/supabase-service";
import { getCurrentTeam } from "@/lib/team-helper";
import type { Task, Session } from "@/types/database";
import toast from "react-hot-toast";
import confetti from "canvas-confetti";

export default function MinesweeperTaskPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [task, setTask] = useState<Task | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [, setFinalScore] = useState(0);
  const [startTime] = useState(Date.now());

  const taskId = (params?.taskId as string) || searchParams?.get("taskId");

  useEffect(() => {
    if (!taskId) {
      toast.error("No task selected");
      router.push("/station/select-type");
      return;
    }

    loadTask();
  }, [taskId]);

  const loadTask = async () => {
    try {
      if (!taskId || taskId === "") {
        toast.error("Invalid task ID");
        router.push("/station/select-type");
        return;
      }

      const taskData = await TaskService.getById(taskId);

      if (!taskData) {
        toast.error("Task not found");
        router.push("/station/select-type");
        return;
      }
      setTask(taskData);

      // Get team
      const team = await getCurrentTeam();
      if (!team || !team.id) {
        toast.error("Please select a team first");
        router.push("/station");
        return;
      }

      // Validate IDs
      if (!team?.id || typeof team.id !== "string" || team.id.trim() === "") {
        toast.error("Invalid team data");
        router.push("/station");
        return;
      }

      if (
        !taskData?.id ||
        typeof taskData.id !== "string" ||
        taskData.id.trim() === ""
      ) {
        toast.error("Invalid task data");
        router.push("/station/select-type");
        return;
      }

      // Check if task is available
      // Create session
      const newSession = await SessionService.create({
        team_id: team.id.trim(),
        device_id: null,
        task_id: taskData.id.trim(),
        start_time: new Date().toISOString(),
        end_time: new Date().toISOString(),
        status: "in_progress",
        final_score: 0,
        penalty_count: 0,
        ai_feedback: null,
        admin_override: false,
        submission_data: JSON.stringify({}),
      });

      setSession(newSession);

      // Log activity
      await ActivityLogService.log({
        action: "game_started",
        details: {
          game_type: "minesweeper",
          task_id: taskData.id,
          task_title: taskData.title,
        },
        team_id: team.id,
      });
    } catch (error) {
      console.error("Failed to load task:", error);
      let errorMessage = "Unknown error";
      
      if (error instanceof Error) {
        errorMessage = error.message;
      } else if (typeof error === "object" && error !== null) {
        errorMessage = (error as any).message || JSON.stringify(error);
      } else if (typeof error === "string") {
        errorMessage = error;
      }
      
      toast.error(`Failed to load task: ${errorMessage}`);
      router.push("/station/select-type");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (time: number, won: boolean) => {
    if (!session || !task) return;

    try {
      const elapsed = Math.floor((Date.now() - startTime) / 1000);
      const timeLimit = task.time_limit || 600;

      // Difficulty multiplier
      const difficultyMultiplier =
        task.difficulty === "easy" ? 1 : task.difficulty === "medium" ? 1.5 : 2;

      let score = 0;

      if (won) {
        // Base score for winning: 500
        const baseScore = 500 * difficultyMultiplier;

        // Time bonus: up to 500 points based on time
        const timeRatio = Math.max(0, (timeLimit - elapsed) / timeLimit);
        const timeBonus = Math.round(timeRatio * 500 * difficultyMultiplier);

        score = Math.floor(baseScore + timeBonus);
      }

      await SessionService.update(session.id, {
        end_time: new Date().toISOString(),
        status: "completed",
        final_score: score,
        submission_data: JSON.stringify({ time, won }),
      });

      // Update team score - only adds if higher than previous best
      const team = await getCurrentTeam();
      if (team) {
        try {
          const result = await TeamService.addScoreForTask(
            team.id,
            task.id,
            score
          );
          console.log("Team score updated:", team.id, {
            score,
            added: result.added,
            previousBest: result.previousBest,
            isNewBest: result.isNewBest,
          });

          if (result.isNewBest && result.previousBest > 0) {
            toast.success(
              `🎉 Cải thiện điểm! Team được +${result.added} điểm (Trước: ${result.previousBest}, Mới: ${score})`,
              { duration: 6000 }
            );
          }

          // Log activity
          await ActivityLogService.log({
            action: "game_completed",
            details: {
              game_type: "minesweeper",
              task_id: task.id,
              task_title: task.title,
              score,
              won,
              time_spent: elapsed,
            },
            team_id: team.id,
          });
        } catch (scoreError) {
          console.error("Failed to update team score:", scoreError);
        }
      }

      // Celebration for winning!
      if (won) {
        confetti({
          particleCount: 150,
          spread: 100,
          origin: { y: 0.6 },
          colors: ["#FF1493", "#00E5FF", "#FFD700"],
        });
        toast.success("🎉 You cleared the minefield!", { duration: 4000 });
      } else {
        toast.error("💥 Boom! Better luck next time!");
      }

      setFinalScore(score);

      // Redirect to scoring page
      router.push(`/scoring?sessionId=${session.id}`);
    } catch (error) {
      console.error("Failed to submit:", error);
      toast.error("Failed to submit score");
    }
  };

  if (loading) {
    return (
      <main className="min-h-screen p-4 md:p-8 grid-background flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-neon-red animate-spin mx-auto mb-4" />
          <p className="text-foreground/50">Loading task...</p>
        </div>
      </main>
    );
  }

  if (!task) {
    return null;
  }

  // Get grid size and mine count from task assets or defaults
  const gridSize = (task.assets as { grid_size?: number })?.grid_size || 9;
  const mineCount = (task.assets as { mine_count?: number })?.mine_count || 10;

  return (
    <main className="min-h-screen p-4 md:p-8 grid-background">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <NeonButton variant="outline" onClick={() => router.push("/station")}>
            <ArrowLeft className="w-4 h-4" />
            Back to Lobby
          </NeonButton>
          <div className="flex items-center gap-2 px-4 py-2 rounded-full border border-neon-red/30 bg-neon-red/5">
            <Bomb className="w-4 h-4 text-neon-red" />
            <span className="text-sm text-neon-red font-mono">
              {task.title}
            </span>
          </div>
        </div>

        {/* Game Engine */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <MinesweeperEngine
            taskId={task.id}
            timeLimit={task.time_limit || 600}
            gridSize={gridSize}
            mineCount={mineCount}
            onSubmit={handleSubmit}
            onTimeUp={async () => {
              if (!session) return;

              toast.error("Time is up!");

              await SessionService.update(session.id, {
                submission_data: JSON.stringify({
                  won: false,
                  time: task.time_limit || 600,
                  completed: false,
                }),
                status: "completed",
                end_time: new Date().toISOString(),
                final_score: 0,
              });

              setFinalScore(0);
              router.push(`/scoring?sessionId=${session.id}`);
            }}
          />
        </motion.div>
      </div>
    </main>
  );
}
