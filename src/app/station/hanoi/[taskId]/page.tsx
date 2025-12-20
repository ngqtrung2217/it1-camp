"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, Layers, Loader2 } from "lucide-react";
import { NeonButton, BlindOverlay, useBlindMode } from "@/components/ui";
import { HanoiEngine } from "@/components/games";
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

export default function HanoiTaskPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const blindMode = useBlindMode();
  const [task, setTask] = useState<Task | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [, setFinalScore] = useState(0);
  const [gameEnded, setGameEnded] = useState(false);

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

      if (taskData.type !== "hanoi") {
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
          game_type: "hanoi",
          task_id: taskData.id,
          task_title: taskData.title,
          num_disks: taskData.assets?.num_disks || 4,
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

  const handleTimeUp = async () => {
    // Note: HanoiEngine already calls handleComplete with partial score before calling this
    // So we don't need to update the session again - just show toast
    toast.error("Time is up!");
  };

  const handleComplete = async (
    score: number,
    moves: number,
    time: number,
    completed: boolean
  ) => {
    if (!session || !task) return;

    const disks = task.assets?.num_disks || 4;
    const minMoves = Math.pow(2, disks) - 1;
    const efficiency =
      completed && moves > 0 ? Math.round((minMoves / moves) * 100) : 0;

    // Blind mode: double score if enabled
    let finalHanoiScore = score;
    if (blindMode.isEnabled) {
      finalHanoiScore = score * 2;
      toast.success("🎯 Blind Mode bonus: Score doubled!", { duration: 3000 });
    }

    try {
      await SessionService.update(session.id, {
        submission_data: JSON.stringify({
          moves,
          minMoves,
          efficiency,
          time,
          completed,
        }),
        status: "completed",
        end_time: new Date().toISOString(),
        final_score: finalHanoiScore,
      });

      // Update team score - only adds if higher than previous best
      const team = await getCurrentTeam();
      if (team) {
        try {
          const result = await TeamService.addScoreForTask(
            team.id,
            task.id,
            finalHanoiScore
          );
          console.log("Team score updated:", team.id, {
            score: finalHanoiScore,
            added: result.added,
            previousBest: result.previousBest,
            isNewBest: result.isNewBest,
          });

          if (result.isNewBest && result.previousBest > 0) {
            toast.success(
              `🎉 Cải thiện điểm! Team được +${result.added} điểm (Trước: ${result.previousBest}, Mới: ${finalHanoiScore})`,
              { duration: 6000 }
            );
          }

          // Log activity
          await ActivityLogService.log({
            action: "game_completed",
            details: {
              game_type: "hanoi",
              task_id: task.id,
              task_title: task.title,
              score: finalHanoiScore,
              moves,
              min_moves: minMoves,
              efficiency,
              time_spent: time,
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

      // Celebration for perfect efficiency!
      if (completed && efficiency >= 100) {
        confetti({
          particleCount: 200,
          spread: 120,
          origin: { y: 0.6 },
          colors: ["#FF6B00", "#FFD700", "#39FF14"],
        });
        toast.success("🎉 Perfect! Minimum moves!", { duration: 4000 });
      } else if (completed) {
        toast.success(`Tower completed! Score: ${finalHanoiScore}`);
      }

      setFinalScore(finalHanoiScore);
      setGameEnded(true);

      // Redirect to scoring page
      router.push(`/scoring?sessionId=${session.id}`);
    } catch (error) {
      console.error("Failed to save session:", error);
      toast.error("Failed to save session");
    }
  };

  if (loading) {
    return (
      <main className="min-h-screen p-4 md:p-8 grid-background flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-neon-purple animate-spin mx-auto mb-4" />
          <p className="text-foreground/50">Loading puzzle...</p>
        </div>
      </main>
    );
  }

  if (!task) {
    return null;
  }

  const numDisks = task.assets?.num_disks || 4;

  return (
    <main className="min-h-screen p-4 md:p-8 grid-background">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <NeonButton variant="outline" onClick={() => router.push("/station")}>
            <ArrowLeft className="w-4 h-4" />
            Back to Lobby
          </NeonButton>
          <div className="flex items-center gap-2 px-4 py-2 rounded-full border border-neon-purple/30 bg-neon-purple/5">
            <Layers className="w-4 h-4 text-neon-purple" />
            <span className="text-sm text-neon-purple font-mono">
              {task.title}
            </span>
          </div>
        </div>

        {/* Game Engine */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <BlindOverlay
            isEnabled={blindMode.isEnabled}
            countdownSeconds={blindMode.countdownSeconds}
            isLoading={blindMode.isLoading}
            gameStarted={true}
            gameEnded={gameEnded}
          >
            <HanoiEngine
              taskId={task.id}
              numDisks={numDisks}
              difficulty={task.difficulty || "medium"}
              timeLimit={task.time_limit || 1200}
              onSubmit={handleComplete}
              onTimeUp={handleTimeUp}
            />
          </BlindOverlay>
        </motion.div>
      </div>
    </main>
  );
}
