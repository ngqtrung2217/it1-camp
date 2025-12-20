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
  const [totalPointsEarned, setTotalPointsEarned] = useState(0);
  const [currentTeamId, setCurrentTeamId] = useState<string | null>(null);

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

      setCurrentTeamId(team.id);

      if (
        !taskData?.id ||
        typeof taskData.id !== "string" ||
        taskData.id.trim() === ""
      ) {
        toast.error("Invalid task data");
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

  // Handle correct pattern - just track points locally, don't update team score yet
  const handleCorrect = async (
    points: number,
    level: number,
    streak: number
  ) => {
    if (!currentTeamId || !task) return;

    try {
      const newTotal = totalPointsEarned + points;
      setTotalPointsEarned(newTotal);
      console.log("Points tracked locally:", {
        points,
        level,
        streak,
        total: newTotal,
      });
    } catch (error) {
      console.error("Failed to track points:", error);
    }
  };

  const handleSubmit = async (
    time: number,
    correctCount: number,
    totalPatterns: number = 10
  ) => {
    if (!session || !task) return;

    try {
      // For unlimited mode, final score is the total points already tracked
      const score = totalPointsEarned;

      await SessionService.update(session.id, {
        end_time: new Date().toISOString(),
        status: "completed",
        final_score: score,
        submission_data: JSON.stringify({
          time,
          correctCount,
          totalPatterns,
          totalPointsEarned: score,
        }),
      });

      // Now add score to team total (only once at the end)
      if (currentTeamId && task) {
        const result = await TeamService.addScoreForTask(
          currentTeamId,
          task.id,
          score,
          session.id // Exclude current session from previous best comparison
        );
        console.log("Final score added to team:", {
          score,
          added: result.added,
          isNewBest: result.isNewBest,
        });

        if (result.isNewBest && result.previousBest > 0) {
          toast.success(
            `🎉 Cải thiện điểm! Team được +${result.added} điểm (Trước: ${result.previousBest}, Mới: ${score})`,
            { duration: 6000 }
          );
        }
      }

      // Log activity
      const team = await getCurrentTeam();
      const elapsed = Math.floor((Date.now() - startTime) / 1000);
      if (team) {
        try {
          await ActivityLogService.log({
            action: "game_completed",
            details: {
              game_type: "pattern",
              task_id: task.id,
              task_title: task.title,
              score,
              correct_count: correctCount,
              total_patterns: totalPatterns,
              time_spent: elapsed,
            },
            team_id: team.id,
          });
        } catch (logError) {
          console.error("Failed to log activity:", logError);
        }
      }

      // Celebration for high scores!
      if (score >= 200) {
        confetti({
          particleCount: 150,
          spread: 100,
          origin: { y: 0.6 },
          colors: ["#FF1493", "#00E5FF", "#FFD700"],
        });
        toast.success(`🎉 Amazing! You earned ${score} points!`, {
          duration: 4000,
        });
      } else {
        toast.success(`Challenge completed! ${score} points earned`);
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
            timeLimit={task.time_limit || 300}
            difficulty={task.difficulty || "medium"}
            onSubmit={handleSubmit}
            onCorrect={handleCorrect}
            onTimeUp={async () => {
              if (!session) return;

              toast.error("Time is up!");

              // Save session with points earned so far
              await SessionService.update(session.id, {
                submission_data: JSON.stringify({
                  correctCount: 0,
                  totalPatterns: 10,
                  time: task.time_limit || 1800,
                  completed: false,
                  totalPointsEarned,
                }),
                status: "completed",
                end_time: new Date().toISOString(),
                final_score: totalPointsEarned,
              });

              setFinalScore(totalPointsEarned);
              router.push(`/scoring?sessionId=${session.id}`);
            }}
          />
        </motion.div>
      </div>
    </main>
  );
}
