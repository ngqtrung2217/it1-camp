"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, Code, Loader2 } from "lucide-react";
import { NeonButton, BlindOverlay, useBlindMode } from "@/components/ui";
import { CodeEngine } from "@/components/games";
import { CodeScoringOverlay } from "@/components/games/CodeScoringOverlay";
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

interface TestResult {
  id: number;
  passed: boolean;
  input: string;
  expectedOutput: string;
  actualOutput: string;
  executionTime?: string;
  error?: string;
}

export default function CodeTaskPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [task, setTask] = useState<Task | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  // Result state
  const [showScoring, setShowScoring] = useState(false);
  const [finalScore, setFinalScore] = useState(0);
  const [testResults, setTestResults] = useState<TestResult[]>([]);
  const [timeSpent, setTimeSpent] = useState(0);
  const [selectedLanguage, setSelectedLanguage] = useState("javascript");
  const [startTime] = useState(Date.now());
  const blindMode = useBlindMode();

  // Get taskId from params or searchParams
  const taskId = (params?.taskId as string) || searchParams?.get("taskId");

  useEffect(() => {
    console.log("Code page - taskId from params:", taskId);
    console.log("Code page - params:", params);
    console.log("Code page - searchParams:", searchParams?.toString());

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

      if (!taskData || taskData.type !== "code") {
        toast.error("Invalid code task");
        router.push("/station/select-type");
        return;
      }

      setTask(taskData);

      // Create session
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
          game_type: "code",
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
        code: "",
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

  const handleSubmit = async (code: string, results: TestResult[]) => {
    if (!session || !task) return;

    try {
      const passedCount = results.filter((r) => r.passed).length;
      const totalTests = results.length;

      // Save test results immediately for scoring overlay
      setTestResults(results);

      // Show scoring overlay with animation
      setShowScoring(true);

      // Calculate score: base 600 + time bonus 200 + completion bonus 200
      const completionPercent = (passedCount / totalTests) * 100;
      const elapsed = Math.floor((Date.now() - startTime) / 1000);
      const timeLimit = task.time_limit || 1800;

      // Base score from test completion (60% based on test pass rate)
      const baseScore = Math.round((passedCount / totalTests) * 600);

      // Time bonus: up to 200 points if completed quickly
      const timeRatio = Math.max(0, (timeLimit - elapsed) / timeLimit);
      const timeBonus =
        passedCount === totalTests ? Math.round(timeRatio * 200) : 0;

      // Completion bonus: 200 for 100%
      const completionBonus = passedCount === totalTests ? 200 : 0;

      let score = baseScore + timeBonus + completionBonus;

      // Blind mode: double score if enabled
      if (blindMode.isEnabled) {
        score = score * 2;
        toast.success("🎯 Blind Mode bonus: Score doubled!", {
          duration: 3000,
        });
      }

      // Save for later
      setFinalScore(score);
      setTimeSpent(elapsed);

      await SessionService.update(session.id, {
        submission_data: code,
        status: "completed",
        end_time: new Date().toISOString(),
        final_score: score,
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
              game_type: "code",
              task_id: task.id,
              task_title: task.title,
              score,
              passed_tests: passedCount,
              total_tests: totalTests,
              time_spent: elapsed,
              all_passed: passedCount === totalTests,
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

      // Note: Result screen will be shown when scoring overlay completes via onComplete callback
      // Celebration if all tests passed!
      if (passedCount === totalTests) {
        confetti({
          particleCount: 150,
          spread: 100,
          origin: { y: 0.6 },
          colors: ["#00E5FF", "#39FF14", "#FFD700"],
        });
      }
    } catch (error) {
      console.error("Failed to submit:", error);
      setShowScoring(false);
      toast.error("Failed to submit code");
    }
  };

  if (loading) {
    return (
      <main className="min-h-screen p-4 md:p-8 grid-background flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-neon-cyan animate-spin mx-auto mb-4" />
          <p className="text-foreground/50">Loading task...</p>
        </div>
      </main>
    );
  }

  if (!task) {
    return null;
  }

  // Handle scoring complete - redirect to scoring page with sessionId
  const handleScoringComplete = () => {
    setShowScoring(false);
    if (!session) return;
    router.push(`/scoring?sessionId=${session.id}`);
  };

  return (
    <main className="min-h-screen p-4 md:p-8 grid-background">
      {/* Code Scoring Overlay */}
      {showScoring && testResults.length > 0 && (
        <CodeScoringOverlay
          isVisible={showScoring}
          testResults={testResults.map((r, idx) => ({
            id: r.id || idx + 1,
            passed: r.passed,
            input: r.input,
            expectedOutput: r.expectedOutput,
            actualOutput: r.actualOutput,
          }))}
          onComplete={handleScoringComplete}
        />
      )}

      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <NeonButton variant="outline" onClick={() => router.push("/station")}>
            <ArrowLeft className="w-4 h-4" />
            Back to Lobby
          </NeonButton>
          <div className="flex items-center gap-2 px-4 py-2 rounded-full border border-neon-cyan/30 bg-neon-cyan/5">
            <Code className="w-4 h-4 text-neon-cyan" />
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
          <BlindOverlay
            isEnabled={blindMode.isEnabled}
            countdownSeconds={blindMode.countdownSeconds}
            isLoading={blindMode.isLoading}
            gameStarted={true}
            gameEnded={showScoring}
          >
            <CodeEngine
              taskId={task.id}
              taskTitle={task.title}
              taskDescription={task.description || ""}
              testCases={(task.assets?.test_cases || []).map((tc, idx) => ({
                id: idx + 1,
                input: tc.input,
                expectedOutput: tc.expected_output,
                hidden: tc.is_hidden,
              }))}
              timeLimit={task.time_limit || 1800}
              starterCode={task.assets?.starter_code}
              onSubmit={handleSubmit}
              onTimeUp={handleTimeUp}
            />
          </BlindOverlay>
        </motion.div>
      </div>
    </main>
  );
}
