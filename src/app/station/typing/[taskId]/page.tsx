"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, Loader2 } from "lucide-react";
import { TypingEngine } from "@/components/games";
import { NeonButton } from "@/components/ui";
import {
  TaskService,
  SessionService,
  TeamService,
  ActivityLogService,
} from "@/lib/supabase-service";
import { getCurrentTeam } from "@/lib/team-helper";
import { Task, Session } from "@/types/database";
import toast from "react-hot-toast";
import confetti from "canvas-confetti";

interface TypingTaskPageProps {
  params: Promise<{ taskId: string }>;
}

export default function TypingTaskPage({ params }: TypingTaskPageProps) {
  const router = useRouter();
  const [task, setTask] = useState<Task | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [unwrappedParams, setUnwrappedParams] = useState<{
    taskId: string;
  } | null>(null);
  const [, setFinalScore] = useState(0);

  // Unwrap params
  useEffect(() => {
    params.then(setUnwrappedParams);
  }, [params]);

  // Load task
  useEffect(() => {
    if (!unwrappedParams?.taskId) return;

    const loadTask = async () => {
      try {
        setIsLoading(true);
        setError(null);

        if (!unwrappedParams.taskId || unwrappedParams.taskId === "") {
          toast.error("Invalid task ID");
          router.push("/station/select-type");
          return;
        }

        const taskData = await TaskService.getById(unwrappedParams.taskId);

        if (!taskData) {
          setError("Task not found");
          return;
        }

        if (taskData.type !== "typing") {
          setError("Invalid task type");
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
          setError("Invalid team data");
          return;
        }

        if (
          !taskData?.id ||
          typeof taskData.id !== "string" ||
          taskData.id.trim() === ""
        ) {
          setError("Invalid task data");
          return;
        }

        // Check if task is available
        const availability = await SessionService.checkTaskAvailable(
          taskData.id.trim(),
          team.id.trim()
        );

        if (!availability.available) {
          const occupyingTeam = (availability.activeSession as any)?.teams?.name || "another team";
          setError(`This game is currently being played by ${occupyingTeam}. Please wait for them to finish.`);
          setTimeout(() => router.push("/station/select-type"), 3000);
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
            game_type: "typing",
            task_id: taskData.id,
            task_title: taskData.title,
          },
          team_id: team.id,
        });
      } catch (err) {
        console.error("Failed to load typing task:", err);
        const errorMessage = err instanceof Error ? err.message : String(err);
        setError(`Failed to load task: ${errorMessage}`);
      } finally {
        setIsLoading(false);
      }
    };

    loadTask();
  }, [unwrappedParams]);

  // Handle submit
  const handleSubmit = async (wpm: number, accuracy: number, time: number) => {
    console.log("Typing challenge complete:", { wpm, accuracy, time });

    if (!task || !session) return;

    try {
      // Score calculation:
      // WPM: up to 400 points (max 200 WPM = 400 points, scaled proportionally)
      // Accuracy: up to 400 points BUT penalized heavily for low accuracy
      // Time bonus: up to 200 points for completing quickly
      
      // WPM score (max typing speed 200 WPM = 400 points, proportional)
      const wpmScore = Math.min(400, Math.round((wpm / 200) * 400));
      
      // Accuracy score with stricter penalty
      // Below 90% accuracy: heavily penalized
      // 100% = 400, 90% = 200, 80% = 50, below 80% = 0
      let accuracyScore = 0;
      if (accuracy >= 100) {
        accuracyScore = 400;
      } else if (accuracy >= 90) {
        accuracyScore = Math.round(200 + ((accuracy - 90) / 10) * 200);
      } else if (accuracy >= 80) {
        accuracyScore = Math.round(50 + ((accuracy - 80) / 10) * 150);
      } else {
        accuracyScore = Math.max(0, Math.round((accuracy / 80) * 50));
      }
      
      // Time bonus: faster completion = more bonus (up to 200)
      const timeLimit = task.time_limit || 300;
      const timeRatio = Math.max(0, (timeLimit - time) / timeLimit);
      const timeBonus = Math.round(timeRatio * 200);
      
      const score = wpmScore + accuracyScore + timeBonus;

      await SessionService.update(session.id, {
        submission_data: JSON.stringify({ wpm, accuracy, time }),
        status: "completed",
        end_time: new Date().toISOString(),
        final_score: score,
      });

      // Update team score - only adds if higher than previous best
      const team = await getCurrentTeam();
      if (team) {
        try {
          const result = await TeamService.addScoreForTask(team.id, task.id, score);
          console.log("Team score updated:", team.id, { score, added: result.added, previousBest: result.previousBest, isNewBest: result.isNewBest });

          // Log activity
          await ActivityLogService.log({
            action: "game_completed",
            details: {
              game_type: "typing",
              task_id: task.id,
              task_title: task.title,
              score,
              wpm,
              accuracy,
              time_spent: time,
            },
            team_id: team.id,
          });
        } catch (scoreError) {
          console.error("Failed to update team score:", scoreError);
        }
      } else {
        console.warn("No team data found in localStorage");
      }

      // Celebration for high WPM!
      if (wpm >= 80 && accuracy >= 95) {
        confetti({
          particleCount: 200,
          spread: 120,
          origin: { y: 0.6 },
          colors: ["#FFD700", "#00E5FF", "#39FF14"],
        });
        toast.success(`🎉 Amazing! ${wpm} WPM with ${accuracy}% accuracy!`, {
          duration: 4000,
        });
      } else {
        toast.success("Typing challenge completed!");
      }

      setFinalScore(score);

      // Redirect to scoring page
      router.push(`/scoring?sessionId=${session.id}`);
    } catch (error) {
      console.error("Failed to submit:", error);
      toast.error("Failed to save score");
    }
  };

  // Handle time up
  const handleTimeUp = async () => {
    if (!session) return;

    console.log("Time's up!");
    toast.error("Time is up!");

    // Save session with 0 score
    await SessionService.update(session.id, {
      submission_data: JSON.stringify({
        wpm: 0,
        accuracy: 0,
        time: task?.time_limit || 300,
      }),
      status: "completed",
      end_time: new Date().toISOString(),
      final_score: 0,
    });

    setFinalScore(0);
    router.push(`/scoring?sessionId=${session.id}`);
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-6 py-8 h-screen flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-neon-cyan mx-auto mb-4" />
          <p className="text-foreground/60">Loading typing challenge...</p>
        </div>
      </div>
    );
  }

  if (error || !task) {
    return (
      <div className="container mx-auto px-6 py-8 h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-neon-red text-xl mb-4">
            {error || "Task not found"}
          </p>
          <NeonButton
            variant="secondary"
            onClick={() => router.push("/station")}
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Station
          </NeonButton>
        </div>
      </div>
    );
  }

  const textContent = task.assets?.text_content || "";
  const language = task.assets?.language || "javascript";

  return (
    <div className="container mx-auto px-6 py-8 h-screen flex flex-col">
      {/* Back button */}
      <div className="mb-4">
        <NeonButton
          variant="outline"
          size="sm"
          onClick={() => router.push("/station")}
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Station
        </NeonButton>
      </div>

      {/* Task info */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-4"
      >
        <h1 className="text-2xl font-bold text-neon-yellow font-[family-name:var(--font-orbitron)]">
          {task.title}
        </h1>
        {task.description && (
          <p className="text-foreground/60 mt-1">{task.description}</p>
        )}
      </motion.div>

      {/* Game engine */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex-1 min-h-0"
      >
        <TypingEngine
          taskId={task.id}
          textContent={textContent}
          language={language}
          timeLimit={task.time_limit || 300}
          onSubmit={handleSubmit}
          onTimeUp={handleTimeUp}
        />
      </motion.div>
    </div>
  );
}
