"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, Grid3X3, Loader2 } from "lucide-react";
import { NeonButton } from "@/components/ui";
import { SudokuEngine } from "@/components/games";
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

export default function SudokuTaskPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [task, setTask] = useState<Task | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [, setFinalScore] = useState(0);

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
      setLoading(true);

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

      if (taskData.type !== "sudoku") {
        toast.error("Invalid task type");
        router.push("/station/select-type");
        return;
      }

      setTask(taskData);

      // Create session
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

      const newSession = await SessionService.create({
        team_id: team.id.trim(),
        device_id: null,
        task_id: taskData.id.trim(),
        start_time: new Date().toISOString(),
        end_time: null,
        status: "in_progress",
        final_score: null,
        penalty_count: 0,
        ai_feedback: null,
        admin_override: false,
        submission_data: null,
      });
      setSession(newSession);

      // Log activity
      await ActivityLogService.log({
        action: "game_started",
        details: {
          game_type: "sudoku",
          task_id: taskData.id,
          task_title: taskData.title,
          difficulty: taskData.assets?.sudoku_difficulty || "medium",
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

  const handleComplete = async (
    score: number,
    time: number,
    completed: boolean,
    stats?: { mistakes: number; hintsUsed: number }
  ) => {
    if (!session || !task) return;

    try {
      const difficulty = (task.assets?.sudoku_difficulty || "medium") as string;

      await SessionService.update(session.id, {
        submission_data: JSON.stringify({ time, completed, ...stats }),
        status: "completed",
        end_time: new Date().toISOString(),
        final_score: score,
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
              game_type: "sudoku",
              task_id: task.id,
              task_title: task.title,
              score,
              time_spent: time,
              mistakes: stats?.mistakes || 0,
              hints_used: stats?.hintsUsed || 0,
              completed,
            },
            team_id: team.id,
          });
        } catch (scoreError) {
          console.error("Failed to update team score:", scoreError);
        }
      } else {
        console.warn("No team data found in localStorage");
      }

      // Celebration for completion!
      if (completed && score >= 800) {
        confetti({
          particleCount: 150,
          spread: 100,
          origin: { y: 0.6 },
          colors: ["#00E5FF", "#39FF14", "#FFD700"],
        });
      }

      setFinalScore(score);

      // Redirect to scoring page
      router.push(`/scoring?sessionId=${session.id}`);
    } catch (error) {
      console.error("Failed to save session:", error);
      toast.error("Failed to save session");
    }
  };

  const handleTimeUp = async () => {
    if (!session || !task) return;

    toast.error("Time is up!");

    // Save session with 0 score
    await SessionService.update(session.id, {
      submission_data: JSON.stringify({
        time: task.time_limit || 1800,
        completed: false,
      }),
      status: "completed",
      end_time: new Date().toISOString(),
      final_score: 0,
    });

    setFinalScore(0);
    router.push(`/scoring?sessionId=${session.id}`);
  };

  if (loading) {
    return (
      <main className="min-h-screen p-4 md:p-8 grid-background flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-neon-cyan animate-spin mx-auto mb-4" />
          <p className="text-foreground/50">Loading puzzle...</p>
        </div>
      </main>
    );
  }

  if (!task) {
    return null;
  }

  const difficulty = (task.assets?.sudoku_difficulty || "medium") as
    | "easy"
    | "medium"
    | "hard";

  return (
    <main className="min-h-screen p-4 md:p-8 grid-background">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <NeonButton variant="outline" onClick={() => router.push("/station")}>
            <ArrowLeft className="w-4 h-4" />
            Back to Lobby
          </NeonButton>
          <div className="flex items-center gap-2 px-4 py-2 rounded-full border border-neon-cyan/30 bg-neon-cyan/5">
            <Grid3X3 className="w-4 h-4 text-neon-cyan" />
            <span className="text-sm text-neon-cyan font-mono">
              {task.title}
            </span>
          </div>
        </div>

        {/* Game Engine */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <SudokuEngine
            taskId={task.id}
            difficulty={difficulty}
            timeLimit={1200}
            onSubmit={handleComplete}
            onTimeUp={handleTimeUp}
          />
        </motion.div>
      </div>
    </main>
  );
}
