"use client";

import React, { useState, useCallback, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import {
  Play,
  Pause,
  Send,
  RotateCcw,
  Copy,
  Check,
  Terminal,
  Code2,
  Clock,
  AlertCircle,
  CheckCircle,
  XCircle,
  Loader2,
} from "lucide-react";
import { NeonButton, NeonCard, BigTimer } from "@/components/ui";
import { cn } from "@/lib/utils";

// ================
// Constants
// ================
const LANGUAGES = [
  { value: "javascript", label: "JavaScript", ext: "js" },
  { value: "python", label: "Python", ext: "py" },
  { value: "java", label: "Java", ext: "java" },
  { value: "cpp", label: "C++", ext: "cpp" },
  { value: "c", label: "C", ext: "c" },
  { value: "go", label: "Go", ext: "go" },
  { value: "ruby", label: "Ruby", ext: "rb" },
];

// ================
// Types
// ================
interface TestCase {
  id: number;
  input: string;
  expectedOutput: string;
  hidden?: boolean;
}

interface TestResult {
  id: number;
  passed: boolean;
  input: string;
  expectedOutput: string;
  actualOutput: string;
  executionTime?: string;
  error?: string;
}

interface CodeEngineProps {
  taskId: string;
  taskTitle: string;
  taskDescription: string;
  testCases: TestCase[];
  timeLimit: number; // in seconds
  language?: string;
  starterCode?: string;
  onSubmit: (code: string, results: TestResult[]) => void;
  onTimeUp?: () => void;
}

// ================
// Code Editor Component (Simple)
// ================
function SimpleCodeEditor({
  value,
  onChange,
  language,
  disabled = false,
}: {
  value: string;
  onChange: (value: string) => void;
  language: string;
  disabled?: boolean;
}) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [lineCount, setLineCount] = useState(1);

  useEffect(() => {
    const lines = value.split("\n").length;
    setLineCount(Math.max(lines, 10));
  }, [value]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Tab") {
      e.preventDefault();
      const start = e.currentTarget.selectionStart;
      const end = e.currentTarget.selectionEnd;
      const newValue = value.substring(0, start) + "  " + value.substring(end);
      onChange(newValue);
      // Set cursor position after the inserted spaces
      setTimeout(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart =
            textareaRef.current.selectionEnd = start + 2;
        }
      }, 0);
    }
  };

  return (
    <div className="relative flex bg-black/50 rounded-lg border border-border/50 overflow-hidden font-mono text-sm">
      {/* Line numbers */}
      <div className="flex-shrink-0 p-4 pr-2 text-right text-foreground/30 select-none border-r border-border/30 bg-black/30">
        {Array.from({ length: lineCount }, (_, i) => (
          <div key={i} className="leading-6">
            {i + 1}
          </div>
        ))}
      </div>

      {/* Code area */}
      <textarea
        ref={textareaRef}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        spellCheck={false}
        disabled={disabled}
        className={`flex-1 p-4 bg-transparent text-foreground resize-none outline-none leading-6 min-h-[600px] ${
          disabled ? "cursor-not-allowed opacity-60" : ""
        }`}
        style={{ tabSize: 2 }}
      />

      {/* Language badge */}
      <div className="absolute top-2 right-2 px-2 py-1 rounded bg-neon-cyan/20 text-neon-cyan text-xs uppercase">
        {language}
      </div>
    </div>
  );
}

// ================
// Main Code Engine Component
// ================
export function CodeEngine({
  taskId,
  taskTitle,
  taskDescription,
  testCases,
  timeLimit,
  language = "javascript",
  starterCode = "",
  onSubmit,
  onTimeUp,
}: CodeEngineProps) {
  const [code, setCode] = useState(starterCode);
  const [selectedLanguage, setSelectedLanguage] = useState(language);
  const [isPaused, setIsPaused] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isTimerActive, setIsTimerActive] = useState(true);
  const [output, setOutput] = useState<string>("");
  const [testResults, setTestResults] = useState<TestResult[]>([]);
  const [activeTab, setActiveTab] = useState<"output" | "tests">("output");
  const [copied, setCopied] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState(timeLimit);

  // Handle time up
  useEffect(() => {
    if (timeRemaining <= 0 && onTimeUp) {
      setIsSubmitting(true); // Lock the editor when time is up
      setIsTimerActive(false);
      onTimeUp();
    }
  }, [timeRemaining, onTimeUp]);

  // Run code against non-hidden test cases only
  const handleRun = useCallback(async () => {
    if (!code.trim()) {
      setOutput("Error: Please write some code first.");
      return;
    }

    setIsRunning(true);
    setTestResults([]);
    setActiveTab("tests");

    // Filter only non-hidden test cases
    const visibleTests = testCases.filter(tc => !tc.hidden);
    
    if (visibleTests.length === 0) {
      setOutput("No visible test cases to run.");
      setActiveTab("output");
      setIsRunning(false);
      return;
    }

    try {
      const response = await fetch("/api/piston", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "batch",
          sourceCode: code,
          language: selectedLanguage,
          testCases: visibleTests.map((tc) => ({
            input: tc.input,
            expectedOutput: tc.expectedOutput,
          })),
        }),
      });

      const result = await response.json();

      if (result.error) {
        setOutput(`Error: ${result.error}`);
        setActiveTab("output");
      } else if (result.results) {
        const mappedResults: TestResult[] = result.results.map(
          (r: any, idx: number) => ({
            id: visibleTests[idx].id,
            passed: r.passed,
            input: visibleTests[idx].input,
            expectedOutput: visibleTests[idx].expectedOutput,
            actualOutput: r.output || "",
            executionTime: r.execution_time,
            error: r.error,
          })
        );
        setTestResults(mappedResults);
      }
    } catch (error) {
      setOutput(`Error: Failed to run code. ${error}`);
      setActiveTab("output");
    } finally {
      setIsRunning(false);
    }
  }, [code, selectedLanguage, testCases]);

  // Submit code against all test cases
  const handleSubmit = useCallback(async () => {
    if (!code.trim()) {
      setOutput("Error: Please write some code first.");
      return;
    }

    setIsSubmitting(true);
    setIsTimerActive(false); // Stop timer on submit
    setTestResults([]);
    setActiveTab("tests");

    try {
      const response = await fetch("/api/piston", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "batch",
          sourceCode: code,
          language: selectedLanguage,
          testCases: testCases.map((tc) => ({
            input: tc.input,
            expectedOutput: tc.expectedOutput,
          })),
        }),
      });

      const result = await response.json();

      if (result.error) {
        setOutput(`Error: ${result.error}`);
        setActiveTab("output");
      } else {
        // Map Piston results to TestResult format
        const mappedResults: TestResult[] = result.results.map((r: any) => ({
          id: r.id,
          passed: r.passed,
          input: r.input,
          expectedOutput: r.expected,
          actualOutput: r.actual,
          executionTime: `${r.time}ms`,
          error: r.stderr || r.error,
        }));
        setTestResults(mappedResults);
        onSubmit(code, mappedResults);
      }
    } catch (error) {
      setOutput(`Error: Failed to submit code. ${error}`);
      setActiveTab("output");
    } finally {
      setIsSubmitting(false);
    }
  }, [code, selectedLanguage, testCases, onSubmit]);

  // Copy code to clipboard
  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [code]);

  // Reset code
  const handleReset = useCallback(() => {
    if (confirm("Reset code to starter template?")) {
      setCode(starterCode);
      setOutput("");
      setTestResults([]);
    }
  }, [starterCode]);

  const passedTests = testResults.filter((t) => t.passed).length;

  return (
    <div className="h-full flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex-1 min-w-0">
          <h2 className="text-xl font-bold text-neon-cyan font-[family-name:var(--font-orbitron)]">
            {taskTitle}
          </h2>
          <p className="text-sm text-foreground/60 mt-1">{taskDescription}</p>
        </div>

        <div className="flex items-center gap-3 flex-shrink-0 w-[280px]">
          <BigTimer
            initialTime={timeLimit}
            onTimeChange={setTimeRemaining}
            isRunning={isTimerActive && !isPaused}
            autoStart={true}
            className="scale-75"
          />
          <NeonButton
            variant="outline"
            size="sm"
            onClick={() => setIsPaused(!isPaused)}
            disabled={!isTimerActive}
          >
            {isPaused ? (
              <Play className="w-4 h-4" />
            ) : (
              <Pause className="w-4 h-4" />
            )}
          </NeonButton>
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 grid lg:grid-cols-2 gap-6 min-h-0">
        {/* Left: Code Editor */}
        <div className="flex flex-col min-h-0">
          {/* Editor toolbar */}
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Code2 className="w-5 h-5 text-neon-cyan" />
                <span className="text-base text-foreground/60">Solution</span>
              </div>

              {/* Language Selector */}
              <select
                value={selectedLanguage}
                onChange={(e) => setSelectedLanguage(e.target.value)}
                className="px-4 py-1.5 text-base rounded border border-neon-cyan/30 bg-black/50 text-neon-cyan focus:outline-none focus:border-neon-cyan"
              >
                {LANGUAGES.map((lang) => (
                  <option
                    key={lang.value}
                    value={lang.value}
                    className="bg-black"
                  >
                    {lang.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleCopy}
                className="p-1.5 rounded hover:bg-white/10 transition-colors"
                title="Copy code"
              >
                {copied ? (
                  <Check className="w-4 h-4 text-neon-green" />
                ) : (
                  <Copy className="w-4 h-4 text-foreground/50" />
                )}
              </button>
              <button
                onClick={handleReset}
                className="p-1.5 rounded hover:bg-white/10 transition-colors"
                title="Reset code"
              >
                <RotateCcw className="w-4 h-4 text-foreground/50" />
              </button>
            </div>
          </div>

          {/* Editor */}
          <div className="flex-1 overflow-auto">
            <SimpleCodeEditor
              value={code}
              onChange={setCode}
              language={selectedLanguage}
              disabled={isSubmitting}
            />
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-3 mt-4">
            <NeonButton
              variant="secondary"
              onClick={handleRun}
              disabled={isRunning || isSubmitting || isPaused}
              className="flex-1"
            >
              {isRunning ? (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              ) : (
                <Play className="w-4 h-4 mr-2" />
              )}
              Run
            </NeonButton>
            <NeonButton
              variant="primary"
              onClick={handleSubmit}
              disabled={isRunning || isSubmitting || isPaused}
              className="flex-1"
            >
              {isSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              ) : (
                <Send className="w-4 h-4 mr-2" />
              )}
              Submit
            </NeonButton>
          </div>
        </div>

        {/* Right: Output & Test Cases */}
        <div className="flex flex-col min-h-0">
          {/* Tabs */}
          <div className="flex border-b border-border/50 mb-2">
            <button
              onClick={() => setActiveTab("output")}
              className={cn(
                "px-4 py-2 text-sm transition-colors relative",
                activeTab === "output"
                  ? "text-neon-cyan"
                  : "text-foreground/50 hover:text-foreground"
              )}
            >
              <Terminal className="w-4 h-4 inline mr-2" />
              Output
              {activeTab === "output" && (
                <motion.div
                  layoutId="tab-indicator"
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-neon-cyan"
                />
              )}
            </button>
            <button
              onClick={() => setActiveTab("tests")}
              className={cn(
                "px-4 py-2 text-sm transition-colors relative",
                activeTab === "tests"
                  ? "text-neon-cyan"
                  : "text-foreground/50 hover:text-foreground"
              )}
            >
              <Check className="w-4 h-4 inline mr-2" />
              Test Cases
              {testResults.length > 0 && (
                <span
                  className={cn(
                    "ml-2 px-1.5 py-0.5 rounded text-xs",
                    passedTests === testResults.length
                      ? "bg-neon-green/20 text-neon-green"
                      : "bg-neon-red/20 text-neon-red"
                  )}
                >
                  {passedTests}/{testResults.length}
                </span>
              )}
              {activeTab === "tests" && (
                <motion.div
                  layoutId="tab-indicator"
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-neon-cyan"
                />
              )}
            </button>
          </div>

          {/* Tab content */}
          <div className="flex-1 overflow-auto">
            {activeTab === "output" ? (
              <NeonCard className="h-full p-4">
                <pre className="text-sm text-foreground/80 whitespace-pre-wrap font-mono">
                  {output || "Run your code to see output here..."}
                </pre>
              </NeonCard>
            ) : (
              <div className="space-y-3">
                {testCases.map((tc, index) => {
                  const result = testResults.find(
                    (r) => r.id === tc.id || r.id === index + 1
                  );

                  return (
                    <NeonCard
                      key={tc.id}
                      variant={
                        result?.passed ? "green" : result ? "red" : "default"
                      }
                      className="p-4"
                    >
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          {result ? (
                            result.passed ? (
                              <CheckCircle className="w-5 h-5 text-neon-green" />
                            ) : (
                              <XCircle className="w-5 h-5 text-neon-red" />
                            )
                          ) : (
                            <AlertCircle className="w-5 h-5 text-foreground/40" />
                          )}
                          <span className="font-medium">
                            Test Case {index + 1}
                            {tc.hidden && " (Hidden)"}
                          </span>
                        </div>
                        {result?.executionTime && (
                          <div className="flex items-center gap-1 text-xs text-foreground/50">
                            <Clock className="w-3 h-3" />
                            {result.executionTime}s
                          </div>
                        )}
                      </div>

                      {!tc.hidden ? (
                        <div className="space-y-2 text-sm">
                          <div>
                            <span className="text-foreground/50">Input:</span>
                            <pre className="mt-1 p-2 bg-black/30 rounded text-foreground/80 font-mono text-xs">
                              {tc.input || "(empty)"}
                            </pre>
                          </div>
                          <div>
                            <span className="text-foreground/50">
                              Expected:
                            </span>
                            <pre className="mt-1 p-2 bg-black/30 rounded text-foreground/80 font-mono text-xs">
                              {tc.expectedOutput}
                            </pre>
                          </div>
                          {result && (
                            <div>
                              <span className="text-foreground/50">
                                Your Output:
                              </span>
                              <pre
                                className={cn(
                                  "mt-1 p-2 bg-black/30 rounded font-mono text-xs",
                                  result.passed
                                    ? "text-neon-green"
                                    : "text-neon-red"
                                )}
                              >
                                {result.actualOutput || "(no output)"}
                              </pre>
                            </div>
                          )}
                          {result?.error && (
                            <div>
                              <span className="text-neon-red">Error:</span>
                              <pre className="mt-1 p-2 bg-neon-red/10 rounded text-neon-red font-mono text-xs">
                                {result.error}
                              </pre>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="text-sm text-foreground/50 italic">
                          Test case details are hidden
                        </div>
                      )}
                    </NeonCard>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default CodeEngine;
