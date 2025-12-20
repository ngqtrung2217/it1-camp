"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Palette, Loader2 } from "lucide-react";
import { NeonButton } from "@/components/ui";
import { BlindOverlay, useBlindMode } from "@/components/ui";
import { DrawEngine, GameResultScreen } from "@/components/games";
import { AIScoringOverlay } from "@/components/games/AIScoringOverlay";
import {
  TaskService,
  SessionService,
  TeamService,
  ActivityLogService,
} from "@/lib/supabase-service";
import { getCurrentTeam } from "@/lib/team-helper";
import type { Task, Session } from "@/types/database";
import toast from "react-hot-toast";

interface AIGradeResult {
  scores: Record<string, number>;
  totalScore: number;
  feedback: string;
  strengths: string[];
  improvements: string[];
  referenceComparison?: string;
}

export default function DrawTaskPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const blindMode = useBlindMode();
  const [task, setTask] = useState<Task | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [gameStarted, setGameStarted] = useState(true); // Set true because game starts immediately
  const [gameEnded, setGameEnded] = useState(false);

  // Result state
  const [showResult, setShowResult] = useState(false);
  const [showAIScoring, setShowAIScoring] = useState(false);
  const [finalScore, setFinalScore] = useState(0);
  const [timeSpent, setTimeSpent] = useState(0);
  const [aiResult, setAiResult] = useState<AIGradeResult | null>(null);
  const [playerImageUrl, setPlayerImageUrl] = useState<string | null>(null);
  const [tempImageData, setTempImageData] = useState<string | null>(null);
  const [startTime] = useState(Date.now());

  const taskId = (params?.taskId as string) || searchParams?.get("taskId");

  useEffect(() => {
    console.log("Draw page - taskId from params:", taskId);
    console.log("Draw page - params:", params);
    console.log("Draw page - searchParams:", searchParams?.toString());

    if (!taskId || taskId === "") {
      console.error("Invalid taskId:", taskId);
      toast.error("No task selected");
      router.push("/station/select-type");
      return;
    }

    loadTask();
  }, [taskId]);

  const loadTask = async () => {
    try {
      setLoading(true);

      // Validate taskId first
      if (!taskId || taskId === "") {
        console.error("TaskId is empty in loadTask:", taskId);
        toast.error("Invalid task ID");
        router.push("/station/select-type");
        return;
      }
      console.log("Loading task with ID:", taskId);

      // Check team data
      const team = await getCurrentTeam();
      console.log("Current team:", team);
      if (!team) {
        console.error("No team found in loadTask");
        toast.error("Please select a team first");
        router.push("/station");
        return;
      }
      if (!team.id || team.id === "") {
        console.error("Team ID is empty:", team);
        toast.error("Invalid team data");
        router.push("/station");
        return;
      }
      console.log("Team found:", team.name, team.id);

      const taskData = await TaskService.getById(taskId);

      if (!taskData || taskData.type !== "draw") {
        toast.error("Invalid draw task");
        router.push("/station/select-type");
        return;
      }

      setTask(taskData);

      const newSession = await SessionService.create({
        team_id: team.id,
        device_id: null,
        task_id: taskData.id,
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
          game_type: "draw",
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

  const handleTimeUp = async () => {
    if (!session) return;

    toast.error("Time is up! Submitting current progress...");

    const currentScore = finalScore || 0;
    await SessionService.update(session.id, {
      submission_data: JSON.stringify({
        completed: false,
        timeUp: true,
      }),
      status: "completed",
      end_time: new Date().toISOString(),
      final_score: currentScore,
    });

    setFinalScore(currentScore);
    router.push(`/scoring?sessionId=${session.id}`);
  };

  const handleSubmit = async (imageData: string) => {
    console.log("=== DRAW SUBMIT START ===");
    console.log("Session:", session?.id);
    console.log("Task:", task?.id);

    if (!session || !task) {
      console.error("Missing session or task!");
      return;
    }

    try {
      const elapsed = Math.floor((Date.now() - startTime) / 1000);
      setTimeSpent(elapsed);

      console.log("Showing AI scoring overlay...");
      // Show AI scoring overlay immediately with temp image
      setTempImageData(imageData);
      setShowAIScoring(true);
      console.log("Overlay state set, tempImageData length:", imageData.length);

      console.log("Uploading image to Cloudinary...");
      // Upload image to Cloudinary first
      const uploadRes = await fetch("/api/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          image: imageData,
          folder: "it1camp/drawings",
        }),
      });

      if (!uploadRes.ok) {
        throw new Error(
          `Upload failed: ${uploadRes.status} ${uploadRes.statusText}`
        );
      }

      const uploadData = await uploadRes.json();
      console.log("Upload response:", uploadData);
      const uploadedImageUrl = uploadData.url || imageData;
      setPlayerImageUrl(uploadedImageUrl); // Save for overlay display
      console.log("Image uploaded, URL:", uploadedImageUrl);

      // Get reference image URL
      const referenceImageUrl = task.assets?.reference_image_url;

      console.log("Calling AI to grade drawing...");
      // Call AI to grade the drawing
      const aiRes = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "grade_drawing",
          playerImageUrl: uploadedImageUrl,
          referenceImageUrl,
          prompt:
            (task.assets as any)?.prompt || task.description || task.title,
          criteria: ["creativity", "accuracy", "technique", "completion"],
          gradingCriteria: task.assets?.grading_criteria,
        }),
      });

      if (!aiRes.ok) {
        throw new Error(
          `AI grading failed: ${aiRes.status} ${aiRes.statusText}`
        );
      }

      const aiData: AIGradeResult = await aiRes.json();
      console.log("AI grading result:", aiData);
      setAiResult(aiData);

      // Calculate final score: AI score (70%) + time bonus (30%)
      const timeLimit = task.time_limit || 1800;
      const aiScore = aiData.totalScore || 50;
      const baseScore = Math.round(aiScore * 7); // 70% from AI (max 700)

      const timeRatio = Math.max(0, (timeLimit - elapsed) / timeLimit);
      const timeBonus = Math.round(timeRatio * 300); // 30% time bonus (max 300)

      let score = Math.min(1000, baseScore + timeBonus);

      // Blind mode: double score if enabled
      if (blindMode.isEnabled) {
        score = score * 2;
        toast.success("🎯 Blind Mode bonus: Score doubled!", {
          duration: 3000,
        });
      }

      // Update session
      await SessionService.update(session.id, {
        submission_data: uploadedImageUrl,
        status: "completed",
        end_time: new Date().toISOString(),
        final_score: score,
        ai_feedback: {
          score: aiData.totalScore,
          comment: aiData.feedback,
          details: {
            scores: aiData.scores,
            strengths: aiData.strengths,
            improvements: aiData.improvements,
            referenceComparison: aiData.referenceComparison,
          },
        },
      });

      // Update team score - only adds if higher than previous best
      const currentTeam = await getCurrentTeam();
      if (currentTeam) {
        try {
          const result = await TeamService.addScoreForTask(
            currentTeam.id,
            task.id,
            score
          );
          console.log("Team score updated:", currentTeam.id, {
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
              game_type: "draw",
              task_id: task.id,
              task_title: task.title,
              score,
              ai_score: aiScore,
              time_spent: elapsed,
            },
            team_id: currentTeam.id,
          });
        } catch (scoreError) {
          console.error("Failed to update team score:", scoreError);
          // Don't throw - continue showing result
        }
      } else {
        console.warn("No team data found");
      }

      setGameEnded(true);

      // Wait for AI scoring animation to complete
      // Then redirect to scoring page with sessionId only (data fetched from DB)
      setTimeout(() => {
        setShowAIScoring(false);
        router.push(`/scoring?sessionId=${session.id}`);
      }, 3000); // 3 second delay for animation
    } catch (error) {
      console.error("=== DRAW SUBMIT ERROR ===", error);
      let errorMessage = "Unknown error";
      
      if (error instanceof Error) {
        errorMessage = error.message;
      } else if (typeof error === "object" && error !== null) {
        errorMessage = (error as any).message || JSON.stringify(error);
      } else if (typeof error === "string") {
        errorMessage = error;
      }
      
      console.error("Error details:", errorMessage);
      setShowAIScoring(false);
      alert(`Submit failed: ${errorMessage}`);
      toast.error("Failed to submit drawing");
    }
    console.log("=== DRAW SUBMIT END ===");
  };

  if (loading) {
    return (
      <main className="min-h-screen p-4 md:p-8 grid-background flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-neon-green animate-spin mx-auto mb-4" />
          <p className="text-foreground/50">Loading task...</p>
        </div>
      </main>
    );
  }

  if (!task) {
    return null;
  }

  // AI Scoring Overlay
  if (showAIScoring) {
    return (
      <AIScoringOverlay
        isVisible={showAIScoring}
        playerImageUrl={playerImageUrl || undefined}
        referenceImageUrl={task.assets?.reference_image_url}
        prompt={(task.assets as any)?.prompt || task.description || task.title}
      />
    );
  }

  // Show result screen
  if (showResult) {
    return (
      <main className="min-h-screen p-4 md:p-8 grid-background flex items-center justify-center">
        <AnimatePresence>
          <GameResultScreen
            gameType="draw"
            score={finalScore}
            maxScore={1000}
            stats={{
              timeSpent,
              timeLimit: task.time_limit || 1800,
              aiScore: aiResult?.totalScore || Math.round(finalScore / 10),
              creativity: aiResult?.scores?.creativity || 75,
              accuracy_draw: aiResult?.scores?.accuracy || 70,
              completion: aiResult?.scores?.completion || 100,
              bonusPoints: Math.round(
                (((task.time_limit || 1800) - timeSpent) /
                  (task.time_limit || 1800)) *
                  300
              ),
            }}
            onPlayAgain={() => {
              setShowResult(false);
              setFinalScore(0);
              setAiResult(null);
              loadTask();
            }}
            onGoHome={() => router.push("/station")}
            onViewLeaderboard={() => router.push("/leaderboard")}
          />
        </AnimatePresence>
      </main>
    );
  }

  return (
    <main className="min-h-screen p-4 md:p-8 grid-background">
      {/* AI Scoring Overlay */}
      {showAIScoring && (tempImageData || playerImageUrl) && (
        <AIScoringOverlay
          isVisible={showAIScoring}
          playerImageUrl={playerImageUrl || tempImageData || ""}
          referenceImageUrl={task.assets?.reference_image_url || ""}
          prompt={
            (task.assets as any)?.prompt || task.description || task.title
          }
        />
      )}

      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <NeonButton variant="outline" onClick={() => router.push("/station")}>
            <ArrowLeft className="w-4 h-4" />
            Back to Lobby
          </NeonButton>
          <div className="flex items-center gap-2 px-4 py-2 rounded-full border border-neon-green/30 bg-neon-green/5">
            <Palette className="w-4 h-4 text-neon-green" />
            <span className="text-sm text-neon-green font-mono">
              {task.title}
            </span>
          </div>
        </div>

        <BlindOverlay
          isEnabled={blindMode.isEnabled}
          countdownSeconds={blindMode.countdownSeconds}
          isLoading={blindMode.isLoading}
          gameStarted={gameStarted}
          gameEnded={gameEnded}
        >
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <DrawEngine
              taskId={task.id}
              prompt={
                (task.assets as any)?.prompt || task.description || task.title
              }
              referenceImageUrl={task.assets?.reference_image_url}
              timeLimit={task.time_limit || 1800}
              onSubmit={handleSubmit}
              onTimeUp={handleTimeUp}
            />
          </motion.div>
        </BlindOverlay>
      </div>
    </main>
  );
}
