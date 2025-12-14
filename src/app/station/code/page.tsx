"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Code,
  Trophy,
  Clock,
  AlertCircle,
  CheckCircle,
  XCircle,
  Play,
  RotateCcw,
  PartyPopper,
} from "lucide-react";
import {
  NeonCard,
  NeonButton,
  GlitchText,
  StatusBadge,
  BlindOverlay,
  useBlindMode,
} from "@/components/ui";
import { BigTimer } from "@/components/ui/Timer";
import {
  getTasksByType,
  getTaskWithTestCases,
  createSession,
  submitSession,
  logActivity,
  type Task,
  type TestCase,
  type Session,
} from "@/lib/supabase-service";
import toast from "react-hot-toast";

// Simple Code Editor Component
function SimpleCodeEditor({
  value,
  onChange,
  language = "javascript",
}: {
  value: string;
  onChange: (value: string) => void;
  language?: string;
}) {
  return (
    <div className="relative h-full">
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full h-full bg-transparent text-neon-green font-mono text-sm p-4 resize-none focus:outline-none"
        spellCheck={false}
        placeholder={`// Write your ${language} code here...`}
      />
      <div className="absolute top-2 right-2 text-xs text-foreground/30">
        {language.toUpperCase()}
      </div>
    </div>
  );
}

// Language selector
const LANGUAGES = [
  { id: 63, name: "JavaScript", extension: "js" },
  { id: 71, name: "Python", extension: "py" },
  { id: 54, name: "C++", extension: "cpp" },
  { id: 62, name: "Java", extension: "java" },
];

const DEFAULT_CODE: Record<number, string> = {
  63: `// JavaScript Solution
function solve(input) {
  // Your code here
  return input;
}

// Read input and output result
const input = readline();
console.log(solve(input));`,
  71: `# Python Solution
def solve(input_str):
    # Your code here
    return input_str

# Read input and output result
input_str = input()
print(solve(input_str))`,
  54: `// C++ Solution
#include <iostream>
using namespace std;

int main() {
    string input;
    getline(cin, input);
    
    // Your code here
    
    cout << input << endl;
    return 0;
}`,
  62: `// Java Solution
import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner scanner = new Scanner(System.in);
        String input = scanner.nextLine();
        
        // Your code here
        
        System.out.println(input);
    }
}`,
};

interface TestResult {
  passed: boolean;
  input: string;
  expected: string;
  actual: string;
  time?: number;
}

export default function CodeChallengePage() {
  const router = useRouter();
  const blindMode = useBlindMode();

  // State
  const [loading, setLoading] = useState(true);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [testCases, setTestCases] = useState<TestCase[]>([]);
  const [code, setCode] = useState("");
  const [language, setLanguage] = useState(63); // JavaScript
  const [session, setSession] = useState<Session | null>(null);
  const [gameStarted, setGameStarted] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [testResults, setTestResults] = useState<TestResult[]>([]);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(300);
  const [teamId] = useState<string | null>(null); // Would come from context/session

  // Load tasks
  useEffect(() => {
    async function loadTasks() {
      const codeTasks = await getTasksByType("code");
      setTasks(codeTasks);
      if (codeTasks.length > 0) {
        await selectTask(codeTasks[0]);
      }
      setLoading(false);
    }
    loadTasks();
  }, []);

  const selectTask = async (task: Task) => {
    setSelectedTask(task);
    setTimeLeft(task.time_limit);

    const taskWithTests = await getTaskWithTestCases(task.id);
    if (taskWithTests) {
      setTestCases(taskWithTests.test_cases.filter((tc) => !tc.is_hidden));
    }

    // Reset code to default for selected language
    setCode(DEFAULT_CODE[language] || "");
    setTestResults([]);
    setScore(0);
  };

  const handleLanguageChange = (langId: number) => {
    setLanguage(langId);
    setCode(DEFAULT_CODE[langId] || "");
  };

  const startGame = async () => {
    if (!selectedTask) return;

    setGameStarted(true);

    // Create session if we have a team
    if (teamId) {
      const newSession = await createSession({
        team_id: teamId,
        task_id: selectedTask.id,
        device_id: null,
        start_time: new Date().toISOString(),
        end_time: null,
        score: 0,
        submission_data: null,
        status: "in_progress",
      });
      setSession(newSession);
    }

    await logActivity("session_started", {
      task_id: selectedTask.id,
      task_title: selectedTask.title,
      language: LANGUAGES.find((l) => l.id === language)?.name,
    });

    toast.success("Challenge started! Good luck!");
  };

  const runCode = async () => {
    if (!code.trim()) {
      toast.error("Please write some code first");
      return;
    }

    setIsRunning(true);
    setTestResults([]);

    try {
      // Call Judge0 API
      const response = await fetch("/api/judge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "batch",
          submissions: testCases.map((tc) => ({
            source_code: code,
            language_id: language,
            stdin: tc.input || "",
            expected_output: tc.expected_output,
          })),
        }),
      });

      const data = await response.json();

      if (data.success && data.results) {
        const results: TestResult[] = data.results.map(
          (
            result: {
              stdout?: string;
              status?: { id: number };
              time?: string;
            },
            index: number
          ) => {
            const tc = testCases[index];
            const actual = result.stdout?.trim() || "";
            const expected = tc.expected_output.trim();
            const passed = actual === expected;

            return {
              passed,
              input: tc.input || "",
              expected,
              actual,
              time: parseFloat(result.time || "0"),
            };
          }
        );

        setTestResults(results);

        // Calculate score
        const passedCount = results.filter((r) => r.passed).length;
        const totalPoints = testCases.reduce((sum, tc) => sum + tc.points, 0);
        const earnedPoints = results.reduce(
          (sum, r, i) => sum + (r.passed ? testCases[i].points : 0),
          0
        );

        setScore(earnedPoints);

        if (passedCount === results.length) {
          toast.success("All tests passed! 🎉");
        } else {
          toast(`${passedCount}/${results.length} tests passed`);
        }
      } else {
        toast.error(data.error || "Failed to run code");
      }
    } catch (error) {
      console.error("Error running code:", error);
      toast.error("Failed to run code");
    } finally {
      setIsRunning(false);
    }
  };

  const submitCode = async () => {
    if (!selectedTask) return;

    await runCode();

    // Update session with final score
    if (session) {
      await submitSession(session.id, score, {
        code,
        language,
        test_results: testResults,
      });
    }

    await logActivity("session_completed", {
      task_id: selectedTask.id,
      score,
      passed: testResults.filter((r) => r.passed).length,
      total: testResults.length,
    });

    setGameStarted(false);
    toast.success(`Challenge completed! Score: ${score}`);
  };

  const handleTimeUp = async () => {
    toast.error("Time is up!");
    await submitCode();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-12 h-12 border-4 border-neon-cyan/30 border-t-neon-cyan rounded-full animate-spin mx-auto" />
          <p className="text-foreground/50">Loading challenge...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-background-secondary/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <NeonButton
                variant="outline"
                size="sm"
                onClick={() => router.push("/station")}
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back
              </NeonButton>
              <div className="flex items-center gap-2">
                <Code className="w-6 h-6 text-neon-cyan" />
                <GlitchText
                  text="CODE CHALLENGE"
                  className="text-xl text-neon-cyan"
                />
              </div>
            </div>

            <div className="flex items-center gap-4">
              {gameStarted && (
                <BigTimer
                  initialTime={timeLeft}
                  isRunning={gameStarted}
                  onComplete={handleTimeUp}
                  variant="cyan"
                  size="sm"
                />
              )}
              <div className="flex items-center gap-2">
                <Trophy className="w-5 h-5 text-neon-orange" />
                <span className="font-bold text-neon-orange font-[family-name:var(--font-orbitron)]">
                  {score}
                </span>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6">
        {!gameStarted ? (
          // Task Selection
          <div className="max-w-2xl mx-auto space-y-6">
            <NeonCard className="p-6">
              <h2 className="text-lg font-medium mb-4">Select Challenge</h2>
              <div className="space-y-3">
                {tasks.map((task) => (
                  <motion.button
                    key={task.id}
                    onClick={() => selectTask(task)}
                    className={`w-full p-4 rounded-lg border transition-all text-left ${
                      selectedTask?.id === task.id
                        ? "bg-neon-cyan/20 border-neon-cyan"
                        : "bg-background-secondary/30 border-border hover:border-neon-cyan/50"
                    }`}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-medium">{task.title}</h3>
                        <p className="text-sm text-foreground/50 mt-1">
                          {task.description}
                        </p>
                      </div>
                      <div className="text-right">
                        <StatusBadge
                          status={task.difficulty}
                          variant={
                            task.difficulty === "easy"
                              ? "success"
                              : task.difficulty === "medium"
                              ? "warning"
                              : "error"
                          }
                        />
                        <div className="text-xs text-foreground/50 mt-1">
                          {task.time_limit}s • {task.max_score}pts
                        </div>
                      </div>
                    </div>
                  </motion.button>
                ))}

                {tasks.length === 0 && (
                  <p className="text-center text-foreground/50 py-8">
                    No code challenges available.
                  </p>
                )}
              </div>
            </NeonCard>

            {selectedTask && (
              <>
                <NeonCard className="p-6">
                  <h2 className="text-lg font-medium mb-4">Select Language</h2>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                    {LANGUAGES.map((lang) => (
                      <motion.button
                        key={lang.id}
                        onClick={() => handleLanguageChange(lang.id)}
                        className={`p-3 rounded-lg border transition-all ${
                          language === lang.id
                            ? "bg-neon-cyan/20 border-neon-cyan text-neon-cyan"
                            : "bg-background-secondary/30 border-border hover:border-neon-cyan/50"
                        }`}
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                      >
                        {lang.name}
                      </motion.button>
                    ))}
                  </div>
                </NeonCard>

                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  <NeonButton
                    variant="primary"
                    size="lg"
                    onClick={startGame}
                    className="w-full gap-2"
                  >
                    <Play className="w-5 h-5" />
                    Start Challenge
                  </NeonButton>
                </motion.div>
              </>
            )}
          </div>
        ) : (
          // Game Active
          <div className="grid lg:grid-cols-2 gap-6">
            {/* Left - Problem & Test Cases */}
            <div className="space-y-4">
              <NeonCard className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-medium">{selectedTask?.title}</h2>
                  <StatusBadge
                    status={selectedTask?.difficulty || "medium"}
                    variant={
                      selectedTask?.difficulty === "easy"
                        ? "success"
                        : selectedTask?.difficulty === "medium"
                        ? "warning"
                        : "error"
                    }
                  />
                </div>
                <div className="prose prose-invert prose-sm max-w-none">
                  <p className="text-foreground/70">
                    {selectedTask?.description}
                  </p>
                </div>
              </NeonCard>

              <NeonCard className="p-6">
                <h3 className="font-medium mb-4">Test Cases</h3>
                <div className="space-y-3">
                  {testCases.map((tc, index) => {
                    const result = testResults[index];

                    return (
                      <div
                        key={tc.id}
                        className={`p-3 rounded-lg border ${
                          result
                            ? result.passed
                              ? "border-neon-green/50 bg-neon-green/5"
                              : "border-neon-red/50 bg-neon-red/5"
                            : "border-border bg-background-secondary/30"
                        }`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-medium">
                            Test #{index + 1}
                          </span>
                          {result &&
                            (result.passed ? (
                              <CheckCircle className="w-4 h-4 text-neon-green" />
                            ) : (
                              <XCircle className="w-4 h-4 text-neon-red" />
                            ))}
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <div>
                            <span className="text-foreground/50">Input:</span>
                            <pre className="mt-1 p-2 rounded bg-background font-mono">
                              {tc.input || "(empty)"}
                            </pre>
                          </div>
                          <div>
                            <span className="text-foreground/50">
                              Expected:
                            </span>
                            <pre className="mt-1 p-2 rounded bg-background font-mono">
                              {tc.expected_output}
                            </pre>
                          </div>
                        </div>
                        {result && !result.passed && (
                          <div className="mt-2 text-xs">
                            <span className="text-foreground/50">
                              Your Output:
                            </span>
                            <pre className="mt-1 p-2 rounded bg-background font-mono text-neon-red">
                              {result.actual || "(no output)"}
                            </pre>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </NeonCard>
            </div>

            {/* Right - Code Editor */}
            <div className="space-y-4">
              <NeonCard className="p-0 overflow-hidden">
                {/* Editor Header */}
                <div className="flex items-center justify-between px-4 py-2 border-b border-border bg-background-secondary/50">
                  <div className="flex items-center gap-2">
                    <Code className="w-4 h-4 text-neon-cyan" />
                    <span className="text-sm font-medium">
                      {LANGUAGES.find((l) => l.id === language)?.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <NeonButton
                      variant="outline"
                      size="sm"
                      onClick={() => setCode(DEFAULT_CODE[language] || "")}
                    >
                      <RotateCcw className="w-4 h-4" />
                    </NeonButton>
                  </div>
                </div>

                {/* Editor */}
                <BlindOverlay
                  isEnabled={blindMode.isEnabled}
                  countdownSeconds={blindMode.countdownSeconds}
                  isLoading={blindMode.isLoading}
                  gameStarted={gameStarted}
                  className="h-[400px] bg-background"
                >
                  <SimpleCodeEditor
                    value={code}
                    onChange={setCode}
                    language={
                      LANGUAGES.find((l) => l.id === language)?.extension
                    }
                  />
                </BlindOverlay>
              </NeonCard>

              {/* Actions */}
              <div className="flex gap-3">
                <NeonButton
                  variant="secondary"
                  size="lg"
                  onClick={runCode}
                  disabled={isRunning}
                  className="flex-1 gap-2"
                >
                  {isRunning ? (
                    <>
                      <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                      Running...
                    </>
                  ) : (
                    <>
                      <Play className="w-5 h-5" />
                      Run Tests
                    </>
                  )}
                </NeonButton>
                <NeonButton
                  variant="primary"
                  size="lg"
                  onClick={submitCode}
                  disabled={isRunning}
                  className="flex-1 gap-2"
                >
                  <CheckCircle className="w-5 h-5" />
                  Submit
                </NeonButton>
              </div>

              {/* Results Summary */}
              {testResults.length > 0 && (
                <NeonCard className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div
                        className={`text-lg font-bold ${
                          testResults.every((r) => r.passed)
                            ? "text-neon-green"
                            : "text-neon-orange"
                        }`}
                      >
                        {testResults.filter((r) => r.passed).length}/
                        {testResults.length} Passed
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Trophy className="w-5 h-5 text-neon-orange" />
                      <span className="font-bold text-neon-orange text-lg">
                        {score} pts
                      </span>
                    </div>
                  </div>
                </NeonCard>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
