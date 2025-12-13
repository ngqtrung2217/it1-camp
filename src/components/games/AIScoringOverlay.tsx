"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Brain,
  Sparkles,
  Eye,
  Palette,
  Target,
  Star,
  Loader2,
  CheckCircle2,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface AIScoringOverlayProps {
  isVisible: boolean;
  playerImageUrl?: string;
  referenceImageUrl?: string;
  prompt?: string;
  onComplete?: (result: AIScoringResult) => void;
}

export interface AIScoringResult {
  totalScore: number;
  creativity: number;
  accuracy: number;
  technique: number;
  feedback: string;
  strengths: string[];
  improvements: string[];
}

const SCORING_STEPS = [
  { icon: Eye, label: "Analyzing your artwork...", color: "text-neon-cyan" },
  {
    icon: Target,
    label: "Comparing with reference...",
    color: "text-neon-purple",
  },
  { icon: Palette, label: "Evaluating creativity...", color: "text-neon-pink" },
  { icon: Star, label: "Checking technique...", color: "text-neon-yellow" },
  {
    icon: Brain,
    label: "Calculating final score...",
    color: "text-neon-green",
  },
];

export function AIScoringOverlay({
  isVisible,
  playerImageUrl,
  referenceImageUrl,
  prompt,
  onComplete,
}: AIScoringOverlayProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [isCompleted, setIsCompleted] = useState(false);
  const [particles, setParticles] = useState<
    Array<{ id: number; x: number; y: number }>
  >([]);

  // Animate through steps
  useEffect(() => {
    if (!isVisible) {
      setCurrentStep(0);
      setIsCompleted(false);
      return;
    }

    const interval = setInterval(() => {
      setCurrentStep((prev) => {
        if (prev < SCORING_STEPS.length - 1) {
          return prev + 1;
        }
        clearInterval(interval);
        return prev;
      });
    }, 1500);

    return () => clearInterval(interval);
  }, [isVisible]);

  // Generate floating particles
  useEffect(() => {
    if (!isVisible) return;

    const generateParticles = () => {
      const newParticles = Array.from({ length: 20 }, (_, i) => ({
        id: i,
        x: Math.random() * 100,
        y: Math.random() * 100,
      }));
      setParticles(newParticles);
    };

    generateParticles();
    const interval = setInterval(generateParticles, 3000);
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
              y: [`${particle.y}vh`, `${particle.y - 30}vh`],
              opacity: [0, 1, 0],
              scale: [0, 1, 0],
            }}
            transition={{
              duration: 3,
              repeat: Infinity,
              delay: Math.random() * 2,
            }}
          />
        ))}

        {/* Main Content */}
        <div className="max-w-2xl w-full mx-4">
          {/* AI Brain Animation */}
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
                transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
              />

              {/* Inner Ring */}
              <motion.div
                className="absolute inset-0 rounded-full border-2 border-neon-purple/50"
                style={{ width: 100, height: 100 }}
                animate={{ rotate: -360 }}
                transition={{ duration: 5, repeat: Infinity, ease: "linear" }}
              />

              {/* Brain Icon */}
              <motion.div
                className="w-24 h-24 rounded-full bg-neon-cyan/10 flex items-center justify-center border border-neon-cyan/50"
                animate={{
                  boxShadow: [
                    "0 0 20px rgba(0, 229, 255, 0.3)",
                    "0 0 60px rgba(191, 0, 255, 0.5)",
                    "0 0 20px rgba(0, 229, 255, 0.3)",
                  ],
                }}
                transition={{ duration: 2, repeat: Infinity }}
              >
                <motion.div
                  animate={{ scale: [1, 1.1, 1] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                >
                  <Brain className="w-12 h-12 text-neon-cyan" />
                </motion.div>
              </motion.div>

              {/* Orbiting Sparkles */}
              {[0, 60, 120, 180, 240, 300].map((angle, i) => (
                <motion.div
                  key={i}
                  className="absolute"
                  style={{
                    top: "50%",
                    left: "50%",
                  }}
                  animate={{
                    rotate: [angle, angle + 360],
                  }}
                  transition={{
                    duration: 4,
                    repeat: Infinity,
                    ease: "linear",
                    delay: i * 0.2,
                  }}
                >
                  <Sparkles
                    className="text-neon-yellow w-4 h-4"
                    style={{
                      transform: "translate(-50%, -70px)",
                    }}
                  />
                </motion.div>
              ))}
            </div>
          </motion.div>

          {/* Title */}
          <motion.h2
            className="text-2xl md:text-3xl font-bold text-center mb-2 font-[family-name:var(--font-orbitron)]"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <span className="text-neon-cyan font-bold">
              AI is Scoring Your Art
            </span>
          </motion.h2>

          {prompt && (
            <motion.p
              className="text-center text-foreground/60 mb-8"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
            >
              "{prompt}"
            </motion.p>
          )}

          {/* Image Comparison */}
          {(playerImageUrl || referenceImageUrl) && (
            <motion.div
              className="flex justify-center gap-4 mb-8"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
            >
              {referenceImageUrl && (
                <div className="relative">
                  <div className="absolute -top-6 left-0 right-0 text-center text-xs text-neon-purple font-medium">
                    Reference
                  </div>
                  <motion.div
                    className="w-32 h-32 rounded-lg overflow-hidden border-2 border-neon-purple/50"
                    animate={{
                      boxShadow: [
                        "0 0 10px rgba(191, 0, 255, 0.3)",
                        "0 0 20px rgba(191, 0, 255, 0.5)",
                        "0 0 10px rgba(191, 0, 255, 0.3)",
                      ],
                    }}
                    transition={{ duration: 2, repeat: Infinity }}
                  >
                    <img
                      src={referenceImageUrl}
                      alt="Reference"
                      className="w-full h-full object-cover"
                    />
                  </motion.div>
                </div>
              )}

              {/* VS Badge */}
              {referenceImageUrl && playerImageUrl && (
                <motion.div
                  className="flex items-center"
                  animate={{ scale: [1, 1.1, 1] }}
                  transition={{ duration: 1, repeat: Infinity }}
                >
                  <div className="w-10 h-10 rounded-full bg-neon-orange/20 border border-neon-orange/50 flex items-center justify-center">
                    <Zap className="w-5 h-5 text-neon-orange" />
                  </div>
                </motion.div>
              )}

              {playerImageUrl && (
                <div className="relative">
                  <div className="absolute -top-6 left-0 right-0 text-center text-xs text-neon-cyan font-medium">
                    Your Art
                  </div>
                  <motion.div
                    className="w-32 h-32 rounded-lg overflow-hidden border-2 border-neon-cyan/50"
                    animate={{
                      boxShadow: [
                        "0 0 10px rgba(0, 229, 255, 0.3)",
                        "0 0 20px rgba(0, 229, 255, 0.5)",
                        "0 0 10px rgba(0, 229, 255, 0.3)",
                      ],
                    }}
                    transition={{ duration: 2, repeat: Infinity }}
                  >
                    <img
                      src={playerImageUrl}
                      alt="Your drawing"
                      className="w-full h-full object-cover"
                    />
                  </motion.div>
                </div>
              )}
            </motion.div>
          )}

          {/* Progress Steps */}
          <div className="space-y-3">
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
                      "w-10 h-10 rounded-full flex items-center justify-center transition-all",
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
                      <CheckCircle2 className="w-5 h-5 text-neon-green" />
                    ) : isActive ? (
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{
                          duration: 1,
                          repeat: Infinity,
                          ease: "linear",
                        }}
                      >
                        <Loader2 className={cn("w-5 h-5", step.color)} />
                      </motion.div>
                    ) : (
                      <Icon className="w-5 h-5 text-foreground/30" />
                    )}
                  </div>

                  <span
                    className={cn(
                      "font-medium transition-colors",
                      isActive
                        ? step.color
                        : isComplete
                        ? "text-neon-green"
                        : "text-foreground/50"
                    )}
                  >
                    {step.label}
                  </span>

                  {isActive && (
                    <motion.div
                      className="ml-auto"
                      animate={{ opacity: [1, 0.5, 1] }}
                      transition={{ duration: 1, repeat: Infinity }}
                    >
                      <Sparkles className={cn("w-4 h-4", step.color)} />
                    </motion.div>
                  )}
                </motion.div>
              );
            })}
          </div>

          {/* Progress Bar */}
          <motion.div
            className="mt-6 h-2 bg-black/50 rounded-full overflow-hidden border border-border/30"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8 }}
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

          <motion.p
            className="text-center text-sm text-foreground/50 mt-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1 }}
          >
            Please wait while our AI evaluates your masterpiece...
          </motion.p>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}

export default AIScoringOverlay;
