"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, Grid3x3, Loader2 } from "lucide-react";
import { NeonButton } from "@/components/ui";
import { PatternEngine } from "@/components/games";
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

export default function PatternTaskPage() {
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

      // Check if task is available (not being played by another team)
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
          game_type: "pattern",
          task_id: taskData.id,
          task_title: taskData.title,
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

  const handleSubmit = async (
    time: number,
    correctCount: number,
    totalPatterns: number = 10
  ) => {
    if (!session || !task) return;

    try {
      // Stricter score calculation:
      // Base score from correctCount: 50 points per correct pattern
      // Accuracy bonus: extra points for high accuracy
      // Time bonus: up to 200 points for fast completion
      
      const accuracy = correctCount / totalPatterns;
      
      // Base score: 50 per correct pattern (max 500)
      const baseScore = correctCount * 50;
      
      // Accuracy bonus: only if above 70%
      // 100% = 300 bonus, 80% = 100 bonus, 70% = 0 bonus
      let accuracyBonus = 0;
      if (accuracy >= 1.0) {
        accuracyBonus = 300;
      } else if (accuracy >= 0.8) {
        accuracyBonus = Math.round(100 + ((accuracy - 0.8) / 0.2) * 200);
      } else if (accuracy >= 0.7) {
        accuracyBonus = Math.round(((accuracy - 0.7) / 0.1) * 100);
      }

      // Time bonus: up to 200 points for fast completion
      const elapsed = Math.floor((Date.now() - startTime) / 1000);
      const timeLimit = task.time_limit || 1800;
      const timeRatio = Math.max(0, (timeLimit - elapsed) / timeLimit);
      const timeBonus = Math.round(timeRatio * 200);

      const score = baseScore + accuracyBonus + timeBonus;

      await SessionService.update(session.id, {
        end_time: new Date().toISOString(),
        status: "completed",
        final_score: score,
        submission_data: JSON.stringify({ time, correctCount, totalPatterns }),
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
              game_type: "pattern",
              task_id: task.id,
              task_title: task.title,
              score,
              correct_count: correctCount,
              total_patterns: totalPatterns,
              accuracy: Math.round((correctCount / totalPatterns) * 100),
              time_spent: elapsed,
            },
            team_id: team.id,
          });
        } catch (scoreError) {
          console.error("Failed to update team score:", scoreError);
        }
      } else {
        console.warn("No team data found in localStorage");
      }

      // Celebration for perfect score!
      if (correctCount === totalPatterns) {
        confetti({
          particleCount: 150,
          spread: 100,
          origin: { y: 0.6 },
          colors: ["#FF1493", "#00E5FF", "#FFD700"],
        });
        toast.success("🎉 Perfect! All patterns matched!", { duration: 4000 });
      } else {
        toast.success("Challenge completed!");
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
          <Loader2 className="w-12 h-12 text-neon-orange animate-spin mx-auto mb-4" />
          <p className="text-foreground/50">Loading task...</p>
        </div>
      </main>
    );
  }

  if (!task) {
    return null;
  }

  return (
    <main className="min-h-screen p-4 md:p-8 grid-background">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <NeonButton variant="outline" onClick={() => router.push("/station")}>
            <ArrowLeft className="w-4 h-4" />
            Back to Lobby
          </NeonButton>
          <div className="flex items-center gap-2 px-4 py-2 rounded-full border border-neon-orange/30 bg-neon-orange/5">
            <Grid3x3 className="w-4 h-4 text-neon-orange" />
            <span className="text-sm text-neon-orange font-mono">
              {task.title}
            </span>
          </div>
        </div>

        {/* Game Engine */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <PatternEngine
            taskId={task.id}
            timeLimit={task.time_limit || 1800}
            onSubmit={handleSubmit}
            onTimeUp={async () => {
              if (!session) return;

              toast.error("Time is up!");

              // Save session with 0 score
              await SessionService.update(session.id, {
                submission_data: JSON.stringify({
                  correctCount: 0,
                  totalPatterns: 10,
                  time: task.time_limit || 1800,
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
