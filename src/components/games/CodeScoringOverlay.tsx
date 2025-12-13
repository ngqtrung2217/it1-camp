"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Code2,
  Sparkles,
  CheckCircle2,
  XCircle,
  Loader2,
  Zap,
  Timer,
  Target,
  Trophy,
  Cpu,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface TestResult {
  id: number;
  passed: boolean;
  input?: string;
  expectedOutput?: string;
  actualOutput?: string;
}

interface CodeScoringOverlayProps {
  isVisible: boolean;
  testResults: TestResult[];
  onComplete?: () => void;
}

const SCORING_STEPS = [
  { icon: Cpu, label: "Executing test cases...", color: "text-neon-cyan" },
  { icon: Target, label: "Checking outputs...", color: "text-neon-purple" },
  {
    icon: Timer,
    label: "Calculating time bonus...",
    color: "text-neon-yellow",
  },
  { icon: Trophy, label: "Computing final score...", color: "text-neon-green" },
];

export function CodeScoringOverlay({
  isVisible,
  testResults,
  onComplete,
}: CodeScoringOverlayProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [showResults, setShowResults] = useState(false);
  const [animatedTestIndex, setAnimatedTestIndex] = useState(-1);
  const [particles, setParticles] = useState<
    Array<{ id: number; x: number; y: number }>
  >([]);

  const passedCount = testResults.filter((r) => r.passed).length;
  const totalCount = testResults.length;
  const passRate =
    totalCount > 0 ? Math.round((passedCount / totalCount) * 100) : 0;

  // Animate through steps
  useEffect(() => {
    if (!isVisible) {
      setCurrentStep(0);
      setShowResults(false);
      setAnimatedTestIndex(-1);
      return;
    }

    const stepDuration = 800;
    const interval = setInterval(() => {
      setCurrentStep((prev) => {
        if (prev < SCORING_STEPS.length - 1) {
          return prev + 1;
        }
        clearInterval(interval);
        // Show test results animation after steps complete
        setTimeout(() => setShowResults(true), 300);
        return prev;
      });
    }, stepDuration);

    return () => clearInterval(interval);
  }, [isVisible]);

  // Animate test results one by one
  useEffect(() => {
    if (!showResults || testResults.length === 0) return;

    const interval = setInterval(() => {
      setAnimatedTestIndex((prev) => {
        if (prev < testResults.length - 1) {
          return prev + 1;
        }
        clearInterval(interval);
        // Call onComplete after all tests shown
        setTimeout(() => {
          onComplete?.();
        }, 1500);
        return prev;
      });
    }, 300);

    return () => clearInterval(interval);
  }, [showResults, testResults.length, onComplete]);

  // Generate floating particles
  useEffect(() => {
    if (!isVisible) return;

    const generateParticles = () => {
      const newParticles = Array.from({ length: 15 }, (_, i) => ({
        id: i,
        x: Math.random() * 100,
        y: Math.random() * 100,
      }));
      setParticles(newParticles);
    };

    generateParticles();
    const interval = setInterval(generateParticles, 2500);
    return () => clearInterval(interval);
  }, [isVisible]);

  if (!isVisible) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-xl"
      >
        {/* Floating Particles */}
        {particles.map((particle) => (
          <motion.div
            key={particle.id}
            className="absolute w-2 h-2 rounded-full bg-neon-cyan/50"
            initial={{
              x: `${particle.x}vw`,
              y: `${particle.y}vh`,
              opacity: 0,
              scale: 0,
            }}
            animate={{
              y: [`${particle.y}vh`, `${particle.y - 25}vh`],
              opacity: [0, 1, 0],
              scale: [0, 1, 0],
            }}
            transition={{
              duration: 2.5,
              repeat: Infinity,
              delay: Math.random() * 1.5,
            }}
          />
        ))}

        {/* Main Content */}
        <div className="max-w-xl w-full mx-4">
          {/* Code Icon Animation */}
          <motion.div
            className="flex justify-center mb-8"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", duration: 0.8 }}
          >
            <div className="relative">
              {/* Outer Ring */}
              <motion.div
                className="absolute inset-0 rounded-full border-2 border-neon-cyan/30"
                style={{ width: 120, height: 120, margin: -10 }}
                animate={{ rotate: 360 }}
                transition={{ duration: 6, repeat: Infinity, ease: "linear" }}
              />

              {/* Inner Ring */}
              <motion.div
                className="absolute inset-0 rounded-full border-2 border-neon-green/50"
                style={{ width: 100, height: 100 }}
                animate={{ rotate: -360 }}
                transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
              />

              {/* Code Icon */}
              <motion.div
                className="w-24 h-24 rounded-full bg-neon-cyan/10 flex items-center justify-center border border-neon-cyan/50"
                animate={{
                  boxShadow: [
                    "0 0 20px rgba(0, 229, 255, 0.3)",
                    "0 0 60px rgba(57, 255, 20, 0.5)",
                    "0 0 20px rgba(0, 229, 255, 0.3)",
                  ],
                }}
                transition={{ duration: 2, repeat: Infinity }}
              >
                <motion.div
                  animate={{ scale: [1, 1.1, 1] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                >
                  <Code2 className="w-12 h-12 text-neon-cyan" />
                </motion.div>
              </motion.div>

              {/* Orbiting elements */}
              {[0, 90, 180, 270].map((angle, i) => (
                <motion.div
                  key={i}
                  className="absolute"
                  style={{ top: "50%", left: "50%" }}
                  animate={{ rotate: [angle, angle + 360] }}
                  transition={{
                    duration: 3,
                    repeat: Infinity,
                    ease: "linear",
                    delay: i * 0.3,
                  }}
                >
                  <Zap
                    className="text-neon-yellow w-4 h-4"
                    style={{ transform: "translate(-50%, -65px)" }}
                  />
                </motion.div>
              ))}
            </div>
          </motion.div>

          {/* Title */}
          <motion.h2
            className="text-2xl md:text-3xl font-bold text-center mb-6 font-[family-name:var(--font-orbitron)]"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <span className="text-neon-cyan font-bold">
              Scoring Your Code
            </span>
          </motion.h2>

          {/* Progress Steps */}
          {!showResults && (
            <div className="space-y-2 mb-6">
              {SCORING_STEPS.map((step, index) => {
                const isActive = index === currentStep;
                const isComplete = index < currentStep;
                const Icon = step.icon;

                return (
                  <motion.div
                    key={index}
                    className={cn(
                      "flex items-center gap-3 p-3 rounded-lg border transition-all duration-300",
                      isActive
                        ? "bg-black/50 border-neon-cyan/50"
                        : isComplete
                        ? "bg-neon-green/10 border-neon-green/30"
                        : "bg-black/20 border-border/30 opacity-50"
                    )}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.1 * index }}
                  >
                    <div
                      className={cn(
                        "w-8 h-8 rounded-full flex items-center justify-center transition-all",
                        isActive
                          ? `bg-black/50 border-2 ${step.color.replace(
                              "text-",
                              "border-"
                            )}`
                          : isComplete
                          ? "bg-neon-green/20 border border-neon-green"
                          : "bg-black/30 border border-border/50"
                      )}
                    >
                      {isComplete ? (
                        <CheckCircle2 className="w-4 h-4 text-neon-green" />
                      ) : isActive ? (
                        <motion.div
                          animate={{ rotate: 360 }}
                          transition={{
                            duration: 1,
                            repeat: Infinity,
                            ease: "linear",
                          }}
                        >
                          <Loader2 className={cn("w-4 h-4", step.color)} />
                        </motion.div>
                      ) : (
                        <Icon className="w-4 h-4 text-foreground/30" />
                      )}
                    </div>

                    <span
                      className={cn(
                        "font-medium text-sm transition-colors",
                        isActive
                          ? step.color
                          : isComplete
                          ? "text-neon-green"
                          : "text-foreground/50"
                      )}
                    >
                      {step.label}
                    </span>
                  </motion.div>
                );
              })}
            </div>
          )}

          {/* Test Results Animation */}
          {showResults && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-3"
            >
              <div className="text-center mb-4">
                <span className="text-foreground/60 text-sm">Test Results</span>
              </div>

              <div className="grid grid-cols-5 gap-2 mb-6">
                {testResults.map((test, index) => (
                  <motion.div
                    key={test.id}
                    initial={{ scale: 0, opacity: 0 }}
                    animate={
                      index <= animatedTestIndex
                        ? { scale: 1, opacity: 1 }
                        : { scale: 0, opacity: 0 }
                    }
                    transition={{
                      type: "spring",
                      stiffness: 500,
                      damping: 25,
                    }}
                    className={cn(
                      "aspect-square rounded-lg flex items-center justify-center border-2",
                      test.passed
                        ? "bg-neon-green/20 border-neon-green"
                        : "bg-neon-red/20 border-neon-red"
                    )}
                  >
                    {test.passed ? (
                      <CheckCircle2 className="w-6 h-6 text-neon-green" />
                    ) : (
                      <XCircle className="w-6 h-6 text-neon-red" />
                    )}
                  </motion.div>
                ))}
              </div>

              {/* Pass Rate */}
              {animatedTestIndex >= testResults.length - 1 && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ type: "spring", delay: 0.3 }}
                  className="text-center"
                >
                  <div className="text-5xl font-bold font-[family-name:var(--font-orbitron)] mb-2">
                    <span
                      className={cn(
                        passRate >= 80
                          ? "text-neon-green"
                          : passRate >= 50
                          ? "text-neon-yellow"
                          : "text-neon-red"
                      )}
                    >
                      {passRate}%
                    </span>
                  </div>
                  <div className="text-foreground/60">
                    {passedCount}/{totalCount} tests passed
                  </div>
                  {passRate === 100 && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="mt-2 flex items-center justify-center gap-2 text-neon-green"
                    >
                      <Sparkles className="w-5 h-5" />
                      <span className="font-bold">PERFECT!</span>
                      <Sparkles className="w-5 h-5" />
                    </motion.div>
                  )}
                </motion.div>
              )}
            </motion.div>
          )}

          {/* Progress Bar */}
          {!showResults && (
            <motion.div
              className="mt-4 h-2 bg-black/50 rounded-full overflow-hidden border border-border/30"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
            >
              <motion.div
                className="h-full bg-neon-cyan"
                initial={{ width: "0%" }}
                animate={{
                  width: `${((currentStep + 1) / SCORING_STEPS.length) * 100}%`,
                }}
                transition={{ duration: 0.5 }}
              />
            </motion.div>
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  );
}

export default CodeScoringOverlay;
