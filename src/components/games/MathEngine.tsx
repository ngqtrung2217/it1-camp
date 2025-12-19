"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Play,
  Pause,
  RotateCcw,
  Trophy,
  Target,
  Zap,
  Flame,
  Calculator,
  Brain,
  CheckCircle,
  XCircle,
  Timer,
} from "lucide-react";
import { NeonButton, NeonCard } from "@/components/ui";
import { cn, playSound } from "@/lib/utils";

// ================
// Types
// ================
interface MathEngineProps {
  taskId: string;
  timeLimit: number;
  difficulty?: "easy" | "medium" | "hard";
  onSubmit: (time: number, correctCount: number) => void;
  onTimeUp?: () => void;
  onCorrect?: (points: number, level: number, streak: number) => void;
}

interface MathQuestion {
  expression: string;
  answer: number;
  options: number[];
}

// ================
// Constants
// ================
const OPERATORS = ["+", "-", "×", "÷"] as const;

// ================
// Helper Functions
// ================
function generateNumber(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function calculate(a: number, op: string, b: number): number {
  switch (op) {
    case "+":
      return a + b;
    case "-":
      return a - b;
    case "×":
      return a * b;
    case "÷":
      return a / b;
    default:
      return 0;
  }
}

// Convert infix token list (numbers and operator strings) to RPN using shunting-yard
function infixToRPN(tokens: Array<number | string>): Array<number | string> {
  const output: Array<number | string> = [];
  const ops: string[] = [];

  const precedence: Record<string, number> = { "+": 1, "-": 1, "×": 2, "÷": 2 };

  for (const token of tokens) {
    if (typeof token === "number") {
      output.push(token);
    } else if (token in precedence) {
      while (
        ops.length > 0 &&
        precedence[ops[ops.length - 1]] >= precedence[token as string]
      ) {
        output.push(ops.pop() as string);
      }
      ops.push(token as string);
    }
  }

  while (ops.length > 0) output.push(ops.pop() as string);

  return output;
}

function evaluateRPN(rpn: Array<number | string>): number {
  const stack: number[] = [];
  for (const token of rpn) {
    if (typeof token === "number") {
      stack.push(token);
    } else {
      const b = stack.pop();
      const a = stack.pop();
      if (a === undefined || b === undefined) return NaN;
      switch (token) {
        case "+":
          stack.push(a + b);
          break;
        case "-":
          stack.push(a - b);
          break;
        case "×":
          stack.push(a * b);
          break;
        case "÷":
          if (b === 0) return NaN;
          stack.push(a / b);
          break;
        default:
          return NaN;
      }
    }
  }
  return stack.length === 1 ? stack[0] : NaN;
}

function generateQuestion(
  difficulty: "easy" | "medium" | "hard"
): MathQuestion {
  const config = {
    easy: { maxNum: 50, maxOps: 1, allowMultiply: true, allowDivide: false },
    medium: { maxNum: 100, maxOps: 2, allowMultiply: true, allowDivide: true },
    hard: { maxNum: 500, maxOps: 3, allowMultiply: true, allowDivide: true },
  }[difficulty];

  const numOperations = generateNumber(1, config.maxOps);
  const availableOps = OPERATORS.filter((op) => {
    if (op === "×" && !config.allowMultiply) return false;
    if (op === "÷" && !config.allowDivide) return false;
    return true;
  });

  // We'll build the full token list first (number, op, number, ...)
  // Then convert to RPN and evaluate respecting operator precedence.
  let expression = "";
  let answer = 0;

  // Try generating until we get a positive integer answer (to match previous behavior)
  let attempts = 0;
  const maxAttempts = 200;
  while (attempts++ < maxAttempts) {
    const tokens: Array<number | string> = [];

    // first number
    tokens.push(generateNumber(1, config.maxNum));

    for (let i = 0; i < numOperations; i++) {
      const op = availableOps[Math.floor(Math.random() * availableOps.length)];
      tokens.push(op);

      // For division/multiplication keep right-hand numbers small to improve integer result chance
      if (op === "×") {
        tokens.push(generateNumber(2, 12));
      } else if (op === "÷") {
        tokens.push(generateNumber(2, 12));
      } else if (op === "-") {
        tokens.push(generateNumber(1, Math.max(10, config.maxNum)));
      } else {
        tokens.push(generateNumber(1, config.maxNum));
      }
    }

    // Build expression string for display
    expression = tokens
      .map((t) => (typeof t === "number" ? String(t) : t))
      .join(" ");

    // Evaluate using shunting-yard -> RPN -> evaluate
    const rpn = infixToRPN(tokens);
    const raw = evaluateRPN(rpn);

    if (!Number.isFinite(raw)) continue;
    // require integer and positive result (keep previous behavior)
    if (Number.isInteger(raw) && raw > 0) {
      answer = Math.round(raw);
      break;
    }
  }

  // Fallback: if couldn't produce integer result after attempts, evaluate a simpler expression left-to-right
  if (answer === 0) {
    // Very simple fallback: single addition
    const a = generateNumber(1, config.maxNum);
    const b = generateNumber(1, config.maxNum);
    expression = `${a} + ${b}`;
    answer = a + b;
  }

  // Generate wrong options close to the correct answer
  const options = new Set<number>();
  options.add(answer);

  while (options.size < 4) {
    const offset = generateNumber(
      1,
      Math.max(10, Math.abs(Math.floor(answer * 0.2)))
    );
    const wrongAnswer = answer + (Math.random() > 0.5 ? offset : -offset);
    if (
      wrongAnswer > 0 &&
      wrongAnswer !== answer &&
      Number.isInteger(wrongAnswer)
    ) {
      options.add(wrongAnswer);
    }
  }

  // Shuffle options
  const shuffledOptions = Array.from(options).sort(() => Math.random() - 0.5);

  return { expression, answer, options: shuffledOptions };
}

// ================
// Math Game Engine
// ================
export function MathEngine({
  taskId,
  timeLimit,
  difficulty = "medium",
  onSubmit,
  onTimeUp,
  onCorrect,
}: MathEngineProps) {
  const [gameState, setGameState] = useState<
    "idle" | "playing" | "feedback" | "complete"
  >("idle");
  const [isPaused, setIsPaused] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState<MathQuestion | null>(
    null
  );
  const [questionNumber, setQuestionNumber] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [totalQuestions, setTotalQuestions] = useState(0);
  const [currentLevel, setCurrentLevel] = useState(1);
  const [questionTimeLeft, setQuestionTimeLeft] = useState(0);
  const feedbackTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Time limit per question based on difficulty
  const getQuestionTimeLimit = (diff: "easy" | "medium" | "hard") => {
    switch (diff) {
      case "easy":
        return 10;
      case "medium":
        return 20;
      case "hard":
        return 30;
      default:
        return 15;
    }
  };

  // Calculate points for current level with streak bonus and difficulty
  const calculatePoints = (level: number, currentStreak: number, diff: "easy" | "medium" | "hard") => {
    // Difficulty multiplier
    const difficultyMultiplier = diff === "easy" ? 1 : diff === "medium" ? 1.5 : 2;
    // Base points: 10 + (level - 1) * 5 (so level 1 = 10, level 2 = 15, level 3 = 20, etc.)
    const basePoints = (10 + (level - 1) * 5) * difficultyMultiplier;
    // Streak bonus: +2 per streak (max 20)
    const streakBonus = Math.min(currentStreak * 2, 20);
    return Math.floor(basePoints + streakBonus);
  };

  // Generate new question
  const generateNewQuestion = useCallback(() => {
    const question = generateQuestion(difficulty);
    setCurrentQuestion(question);
    setQuestionNumber((prev) => prev + 1);
    setTotalQuestions((prev) => prev + 1);
    setSelectedAnswer(null);
    setIsCorrect(null);
    setQuestionTimeLeft(getQuestionTimeLimit(difficulty));
    setGameState("playing");
  }, [difficulty]);

  // Track question time - auto mark wrong when time up
  useEffect(() => {
    if (gameState !== "playing") return;
    if (isPaused) return;

    const timer = setInterval(() => {
      setQuestionTimeLeft((prev) => {
        if (prev <= 1) {
          // Time's up for this question - auto mark as wrong
          playSound?.("error");
          setStreak(0);
          setCurrentLevel((prev) => Math.max(1, prev - 1));
          setIsCorrect(false);
          setGameState("feedback");
          
          // Move to next question
          feedbackTimeoutRef.current = setTimeout(() => {
            generateNewQuestion();
          }, 1000);
          
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [gameState, isPaused, difficulty, generateNewQuestion]);

  // Track elapsed time - auto submit when time is up
  useEffect(() => {
    if (gameState !== "playing" && gameState !== "feedback") return;
    if (isPaused) return;

    const timer = setInterval(() => {
      setElapsedTime((prev) => {
        if (prev + 1 >= timeLimit) {
          // Auto-submit when time is up
          setGameState("complete");
          if (feedbackTimeoutRef.current) {
            clearTimeout(feedbackTimeoutRef.current);
          }
          // Call onSubmit with current results - only award points if correctCount >= 5
          const finalCorrectCount = correctCount >= 5 ? correctCount : 0;
          onSubmit(prev + 1, finalCorrectCount);
          onTimeUp?.();
          return prev + 1;
        }
        return prev + 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [gameState, isPaused, timeLimit, onTimeUp, onSubmit, correctCount]);

  // Start game
  const handleStart = useCallback(() => {
    setCorrectCount(0);
    setStreak(0);
    setBestStreak(0);
    setElapsedTime(0);
    setQuestionNumber(0);
    setTotalQuestions(0);
    setCurrentLevel(1);
    playSound?.("start");
    generateNewQuestion();
  }, [generateNewQuestion]);

  // Handle answer selection
  const handleAnswerSelect = useCallback(
    (answer: number) => {
      if (gameState !== "playing" || selectedAnswer !== null) return;

      setSelectedAnswer(answer);
      const correct = answer === currentQuestion?.answer;
      setIsCorrect(correct);

      if (correct) {
        playSound?.("success");
        setCorrectCount((prev) => prev + 1);
        const newStreak = streak + 1;
        setStreak(newStreak);
        if (newStreak > bestStreak) setBestStreak(newStreak);

        // Calculate and award points immediately using difficulty
        const points = calculatePoints(currentLevel, newStreak, difficulty);
        onCorrect?.(points, currentLevel, newStreak);

        // Increase level every 3 correct answers
        if ((correctCount + 1) % 3 === 0) {
          setCurrentLevel((prev) => prev + 1);
        }
      } else {
        playSound?.("error");
        setStreak(0);
        // Reset level on wrong answer (but keep minimum at 1)
        setCurrentLevel((prev) => Math.max(1, prev - 1));
      }

      setGameState("feedback");

      // Move to next question after delay
      feedbackTimeoutRef.current = setTimeout(() => {
        generateNewQuestion();
      }, 1000);
    },
    [
      gameState,
      selectedAnswer,
      currentQuestion,
      bestStreak,
      generateNewQuestion,
      streak,
      currentLevel,
      correctCount,
      onCorrect,
    ]
  );

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (feedbackTimeoutRef.current) {
        clearTimeout(feedbackTimeoutRef.current);
      }
    };
  }, []);

  // Handle pause/resume
  const togglePause = () => {
    setIsPaused(!isPaused);
  };

  // Handle reset
  const handleReset = () => {
    if (feedbackTimeoutRef.current) {
      clearTimeout(feedbackTimeoutRef.current);
    }
    setGameState("idle");
    setCurrentQuestion(null);
    setQuestionNumber(0);
    setCorrectCount(0);
    setStreak(0);
    setBestStreak(0);
    setElapsedTime(0);
    setTotalQuestions(0);
    setSelectedAnswer(null);
    setIsCorrect(null);
    setCurrentLevel(1);
  };

  // Handle complete
  const handleComplete = () => {
    if (feedbackTimeoutRef.current) {
      clearTimeout(feedbackTimeoutRef.current);
    }
    setGameState("complete");
    // Only award points if correctCount >= 5
    const finalCorrectCount = correctCount >= 5 ? correctCount : 0;
    onSubmit(elapsedTime, finalCorrectCount);
  };

  // Calculate score - stricter scoring
  // Base: 100 points per correct answer
  // Penalty: -20 points per wrong answer
  // Time bonus: up to 200 points for fast completion
  // Streak bonus: 10 points per streak length
  const calculateScore = () => {
    if (totalQuestions === 0) return 0;
    const wrongCount = totalQuestions - correctCount;
    const baseScore = correctCount * 100;
    const penalty = wrongCount * 20;
    const timeBonus = Math.max(
      0,
      Math.floor((1 - elapsedTime / timeLimit) * 200)
    );
    const streakBonus = bestStreak * 10;
    return Math.max(0, baseScore - penalty + timeBonus + streakBonus);
  };

  const remainingTime = timeLimit - elapsedTime;

  return (
    <div className="h-full flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-neon-cyan font-[family-name:var(--font-orbitron)]">
            Quick Math Challenge
          </h2>
          <p className="text-sm text-foreground/60 mt-1">
            Solve math problems as fast as you can!
          </p>
        </div>
      </div>

      {/* Game area */}
      <div className="flex-1 grid lg:grid-cols-3 gap-4">
        {/* Left: Stats */}
        <div className="space-y-4">
          <NeonCard className="p-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-foreground/60 text-sm flex items-center gap-1">
                  <Brain className="w-4 h-4" />
                  Level
                </span>
                <span
                  className={cn(
                    "text-2xl font-bold",
                    currentLevel >= 5
                      ? "text-neon-orange animate-pulse"
                      : "text-neon-cyan"
                  )}
                >
                  {currentLevel}
                  {currentLevel >= 5 && " ⚡"}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-foreground/60 text-sm">Question</span>
                <span className="text-2xl font-bold text-foreground">
                  {questionNumber}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-foreground/60 text-sm flex items-center gap-1">
                  <Target className="w-4 h-4" />
                  Correct
                </span>
                <span className="text-xl font-bold text-neon-green">
                  {correctCount}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-foreground/60 text-sm flex items-center gap-1">
                  <Flame className="w-4 h-4" />
                  Streak
                </span>
                <span
                  className={cn(
                    "text-xl font-bold",
                    streak >= 5
                      ? "text-neon-orange animate-pulse"
                      : "text-foreground"
                  )}
                >
                  {streak}
                  {streak >= 5 && " 🔥"}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-foreground/60 text-sm flex items-center gap-1">
                  <Trophy className="w-4 h-4" />
                  Best Streak
                </span>
                <span className="text-xl font-bold text-neon-purple">
                  {bestStreak}
                </span>
              </div>

              <div className="flex items-center justify-between border-t border-neon-cyan/20 pt-2">
                <span className="text-foreground/60 text-sm flex items-center gap-1">
                  <Zap className="w-4 h-4" />
                  Next Correct
                </span>
                <span className="text-lg font-bold text-neon-yellow">
                  +{calculatePoints(currentLevel, streak + 1, difficulty)} pts
                </span>
              </div>
            </div>
          </NeonCard>

          {/* Timer */}
          <NeonCard className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-foreground/60 text-sm flex items-center gap-1">
                <Timer className="w-4 h-4" />
                Time Left
              </span>
              <span
                className={cn(
                  "text-2xl font-bold tabular-nums",
                  remainingTime <= 30
                    ? "text-neon-red animate-pulse"
                    : "text-neon-cyan"
                )}
              >
                {Math.floor(remainingTime / 60)}:
                {String(remainingTime % 60).padStart(2, "0")}
              </span>
            </div>
            <div className="mt-2 h-2 bg-foreground/10 rounded-full overflow-hidden">
              <motion.div
                className={cn(
                  "h-full rounded-full",
                  remainingTime <= 30 ? "bg-neon-red" : "bg-neon-cyan"
                )}
                initial={{ width: "100%" }}
                animate={{ width: `${(remainingTime / timeLimit) * 100}%` }}
                transition={{ duration: 0.5 }}
              />
            </div>
          </NeonCard>

          {/* Controls */}
          <div className="flex gap-2">
            {gameState !== "idle" && gameState !== "complete" && (
              <>
                <NeonButton
                  variant="outline"
                  size="sm"
                  onClick={togglePause}
                  className="flex-1"
                >
                  {isPaused ? (
                    <Play className="w-4 h-4" />
                  ) : (
                    <Pause className="w-4 h-4" />
                  )}
                  {isPaused ? "Resume" : "Pause"}
                </NeonButton>
                <NeonButton variant="outline" size="sm" onClick={handleReset}>
                  <RotateCcw className="w-4 h-4" />
                </NeonButton>
              </>
            )}
          </div>
        </div>

        {/* Center: Question */}
        <div className="lg:col-span-2">
          <NeonCard className="p-6 h-full flex flex-col">
            {gameState === "idle" ? (
              <div className="flex-1 flex flex-col items-center justify-center gap-6">
                <div className="text-center">
                  <Calculator className="w-16 h-16 text-neon-cyan mx-auto mb-4" />
                  <h3 className="text-xl font-bold text-foreground mb-2">
                    Ready to test your math skills?
                  </h3>
                  <p className="text-foreground/60 text-sm">
                    Solve as many math problems as you can before time runs out!
                  </p>
                </div>
                <NeonButton variant="cyan" size="lg" onClick={handleStart}>
                  <Play className="w-5 h-5" />
                  Start Challenge
                </NeonButton>
              </div>
            ) : gameState === "complete" ? (
              <div className="flex-1 flex flex-col items-center justify-center gap-6">
                <div className="text-center">
                  <Trophy className="w-16 h-16 text-neon-orange mx-auto mb-4" />
                  <h3 className="text-2xl font-bold text-neon-orange mb-2">
                    Challenge Complete!
                  </h3>
                  <div className="space-y-2 text-foreground/60">
                    <p>
                      Correct:{" "}
                      <span className="text-neon-green font-bold">
                        {correctCount}
                      </span>{" "}
                      / {totalQuestions}
                    </p>
                    <p>
                      Best Streak:{" "}
                      <span className="text-neon-purple font-bold">
                        {bestStreak}
                      </span>
                    </p>
                    <p>
                      Time:{" "}
                      <span className="text-neon-cyan font-bold">
                        {elapsedTime}s
                      </span>
                    </p>
                  </div>
                </div>
                <div className="flex gap-3">
                  <NeonButton variant="outline" onClick={handleReset}>
                    <RotateCcw className="w-4 h-4" />
                    Try Again
                  </NeonButton>
                  <NeonButton variant="cyan" onClick={handleComplete}>
                    <Trophy className="w-4 h-4" />
                    Submit Score
                  </NeonButton>
                </div>
              </div>
            ) : (
              <>
                {/* Pause overlay */}
                {isPaused && (
                  <div className="absolute inset-0 bg-background/90 backdrop-blur-sm z-10 flex items-center justify-center rounded-lg">
                    <div className="text-center">
                      <Pause className="w-12 h-12 text-neon-cyan mx-auto mb-2" />
                      <p className="text-foreground/60">Game Paused</p>
                    </div>
                  </div>
                )}

                {/* Question display */}
                <div className="flex-1 flex flex-col items-center justify-center gap-8">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={questionNumber}
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.8 }}
                      className="text-center"
                    >
                      <div className="flex items-center justify-center gap-2 mb-4">
                        <Brain className="w-6 h-6 text-neon-cyan" />
                        <span className="text-foreground/60">Solve:</span>
                      </div>
                      {/* Question Timer */}
                      <div className="flex items-center justify-center gap-2 mb-4">
                        <Timer className={cn(
                          "w-5 h-5",
                          questionTimeLeft <= 3 ? "text-neon-red animate-pulse" : "text-neon-yellow"
                        )} />
                        <span className={cn(
                          "text-2xl font-bold font-mono",
                          questionTimeLeft <= 3 ? "text-neon-red animate-pulse" : "text-neon-yellow"
                        )}>
                          {questionTimeLeft}s
                        </span>
                      </div>
                      <div className="text-4xl md:text-5xl font-bold text-white font-mono mb-8 px-6 py-4 bg-foreground/5 rounded-xl border border-foreground/10">
                        {currentQuestion?.expression} = ?
                      </div>

                      {/* Answer options */}
                      <div className="grid grid-cols-2 gap-4 max-w-md mx-auto">
                        {currentQuestion?.options.map((option, index) => {
                          const isSelected = selectedAnswer === option;
                          const showCorrect =
                            selectedAnswer !== null &&
                            option === currentQuestion.answer;
                          const showWrong = isSelected && !isCorrect;

                          return (
                            <motion.button
                              key={index}
                              onClick={() => handleAnswerSelect(option)}
                              disabled={selectedAnswer !== null}
                              className={cn(
                                "py-4 px-6 rounded-xl text-2xl font-bold transition-all",
                                "border-2 hover:scale-105 active:scale-95",
                                selectedAnswer === null
                                  ? "bg-foreground/5 border-foreground/20 hover:border-neon-cyan hover:bg-neon-cyan/10"
                                  : showCorrect
                                  ? "bg-neon-green/20 border-neon-green text-neon-green"
                                  : showWrong
                                  ? "bg-neon-red/20 border-neon-red text-neon-red"
                                  : "bg-foreground/5 border-foreground/20 opacity-50"
                              )}
                              whileHover={
                                selectedAnswer === null ? { scale: 1.05 } : {}
                              }
                              whileTap={
                                selectedAnswer === null ? { scale: 0.95 } : {}
                              }
                            >
                              <div className="flex items-center justify-center gap-2">
                                {showCorrect && (
                                  <CheckCircle className="w-6 h-6" />
                                )}
                                {showWrong && <XCircle className="w-6 h-6" />}
                                {option}
                              </div>
                            </motion.button>
                          );
                        })}
                      </div>
                    </motion.div>
                  </AnimatePresence>

                  {/* Streak indicator */}
                  {streak >= 3 && (
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex items-center gap-2 px-4 py-2 bg-neon-orange/20 border border-neon-orange rounded-full"
                    >
                      <Flame className="w-5 h-5 text-neon-orange" />
                      <span className="text-neon-orange font-bold">
                        {streak} Streak!
                      </span>
                      <Zap className="w-5 h-5 text-neon-orange" />
                    </motion.div>
                  )}
                </div>

                {/* Finish early button */}
                <div className="mt-4 text-center">
                  <NeonButton
                    variant="outline"
                    size="sm"
                    onClick={handleComplete}
                  >
                    Finish Early
                  </NeonButton>
                </div>
              </>
            )}
          </NeonCard>
        </div>
      </div>
    </div>
  );
}
