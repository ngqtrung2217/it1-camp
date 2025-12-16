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

      // Check if task is available
      const availability = await SessionService.checkTaskAvailable(
        taskData.id.trim(),
        team.id.trim()
      );

      if (!availability.available) {
        const occupyingTeam = (availability.activeSession as any)?.teams?.name || "another team";
        toast.error(
          `This game is currently being played by ${occupyingTeam}. Please wait for them to finish.`,
          { duration: 5000 }
        );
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
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      toast.error(`Failed to load task: ${errorMessage}`);
      router.push("/station/select-type");
    } finally {
      setLoading(false);
    }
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
        final_score: score,
      });

      // Update team score - handle errors separately
      const team = await getCurrentTeam();
      if (team) {
        try {
          await TeamService.addScore(team.id, score);
          console.log("Team score updated successfully:", team.id, score);

          // Log activity
          await ActivityLogService.log({
            action: "game_completed",
            details: {
              game_type: "hanoi",
              task_id: task.id,
              task_title: task.title,
              score,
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
        toast.success(`Tower completed! Score: ${score}`);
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
    const disks = task?.assets?.num_disks || 4;
    const minMoves = Math.pow(2, disks) - 1;

    // Save session with 0 score
    await SessionService.update(session.id, {
      submission_data: JSON.stringify({
        moves: 0,
        time: task.time_limit || 1200,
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
          >
            <HanoiEngine
              taskId={task.id}
              numDisks={numDisks}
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
