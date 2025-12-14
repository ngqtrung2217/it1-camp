"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import {
  Code2,
  Palette,
  Box,
  Grid3x3,
  Dices,
  ChevronRight,
  Sparkles,
  Timer,
  Keyboard,
  Layers,
} from "lucide-react";
import { NeonCard, NeonButton, GlitchText } from "@/components/ui";
import { TaskType } from "@/types/database";

interface GameOption {
  type: TaskType;
  title: string;
  description: string;
  icon: React.ReactNode;
  color: string;
  bgColor: string;
  borderColor: string;
}

const GAME_OPTIONS: GameOption[] = [
  {
    type: "code",
    title: "CODE CHALLENGE",
    description: "Solve programming puzzles with limited time",
    icon: <Code2 className="w-12 h-12" />,
    color: "text-neon-cyan",
    bgColor: "bg-neon-cyan/10",
    borderColor: "border-neon-cyan/50 hover:border-neon-cyan",
  },
  {
    type: "draw",
    title: "DRAWING ARENA",
    description: "Recreate the reference image using digital canvas",
    icon: <Palette className="w-12 h-12" />,
    color: "text-neon-green",
    bgColor: "bg-neon-green/10",
    borderColor: "border-neon-green/50 hover:border-neon-green",
  },
  {
    type: "rubik",
    title: "RUBIK'S RACE",
    description: "Solve cube patterns quickly",
    icon: <Box className="w-12 h-12" />,
    color: "text-neon-purple",
    bgColor: "bg-neon-purple/10",
    borderColor: "border-neon-purple/50 hover:border-neon-purple",
  },
  {
    type: "pattern",
    title: "PATTERN MEMORY",
    description: "Remember and match sequences",
    icon: <Grid3x3 className="w-12 h-12" />,
    color: "text-neon-orange",
    bgColor: "bg-neon-orange/10",
    borderColor: "border-neon-orange/50 hover:border-neon-orange",
  },
  {
    type: "typing",
    title: "TYPING SPEED",
    description: "Test your typing speed",
    icon: <Keyboard className="w-12 h-12" />,
    color: "text-neon-yellow",
    bgColor: "bg-neon-yellow/10",
    borderColor: "border-neon-yellow/50 hover:border-neon-yellow",
  },
  {
    type: "sudoku",
    title: "SUDOKU PUZZLE",
    description: "Solve number logic puzzles",
    icon: <Grid3x3 className="w-12 h-12" />,
    color: "text-neon-cyan",
    bgColor: "bg-neon-cyan/10",
    borderColor: "border-neon-cyan/50 hover:border-neon-cyan",
  },
  {
    type: "hanoi",
    title: "TOWER OF HANOI",
    description: "Master the classic puzzle",
    icon: <Layers className="w-12 h-12" />,
    color: "text-neon-purple",
    bgColor: "bg-neon-purple/10",
    borderColor: "border-neon-purple/50 hover:border-neon-purple",
  },
];

interface GameSelectorProps {
  onSelect: (type: TaskType) => void;
  disabled?: boolean;
  className?: string;
}

export function GameSelector({
  onSelect,
  disabled,
  className,
}: GameSelectorProps) {
  const [hoveredGame, setHoveredGame] = React.useState<TaskType | null>(null);

  return (
    <div className={cn("space-y-6", className)}>
      <div className="text-center">
        <GlitchText
          text="SELECT YOUR CHALLENGE"
          as="h2"
          className="text-2xl md:text-3xl text-neon-cyan mb-2"
        />
        <p className="text-foreground/50 text-sm">
          Choose wisely. Each game tests different skills.
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {GAME_OPTIONS.map((game) => (
          <motion.button
            key={game.type}
            whileHover={{ scale: disabled ? 1 : 1.02, y: disabled ? 0 : -4 }}
            whileTap={{ scale: disabled ? 1 : 0.98 }}
            onHoverStart={() => setHoveredGame(game.type)}
            onHoverEnd={() => setHoveredGame(null)}
            onClick={() => !disabled && onSelect(game.type)}
            disabled={disabled}
            className={cn(
              "relative p-6 rounded-lg border text-left transition-all duration-300",
              "bg-background-card/50 backdrop-blur",
              game.borderColor,
              hoveredGame === game.type && "shadow-lg",
              disabled && "opacity-50 cursor-not-allowed"
            )}
          >
            {/* Icon */}
            <div className={cn("mb-4", game.color)}>{game.icon}</div>

            {/* Title */}
            <h3
              className={cn(
                "text-lg font-bold font-[family-name:var(--font-orbitron)] mb-2",
                game.color
              )}
            >
              {game.title}
            </h3>

            {/* Description */}
            <p className="text-sm text-foreground/60">{game.description}</p>

            {/* Arrow */}
            <motion.div
              animate={{ x: hoveredGame === game.type ? 4 : 0 }}
              className={cn(
                "absolute right-4 top-1/2 -translate-y-1/2",
                game.color
              )}
            >
              <ChevronRight className="w-6 h-6" />
            </motion.div>

            {/* Glow effect on hover */}
            {hoveredGame === game.type && (
              <motion.div
                layoutId="game-glow"
                className={cn(
                  "absolute inset-0 -z-10 rounded-lg opacity-20 blur-xl",
                  game.bgColor
                )}
              />
            )}
          </motion.button>
        ))}
      </div>
    </div>
  );
}

interface SpinWheelProps {
  onResult: (type: TaskType) => void;
  className?: string;
}

export function SpinWheel({ onResult, className }: SpinWheelProps) {
  const [isSpinning, setIsSpinning] = React.useState(false);
  const [result, setResult] = React.useState<TaskType | null>(null);
  const [rotation, setRotation] = React.useState(0);

  const spin = () => {
    if (isSpinning) return;

    setIsSpinning(true);
    setResult(null);

    // Random result
    const types: TaskType[] = [
      "code",
      "draw",
      "rubik",
      "pattern",
      "typing",
      "sudoku",
      "hanoi",
      "math",
      "minesweeper",
    ];
    const selectedType = types[Math.floor(Math.random() * types.length)];

    // Calculate rotation - 9 sections, each is 40 degrees
    const sectionMap: Record<TaskType, number> = {
      code: 0,
      draw: 40,
      rubik: 80,
      pattern: 120,
      typing: 160,
      sudoku: 200,
      hanoi: 240,
      math: 280,
      minesweeper: 320,
    };
    const baseRotation = sectionMap[selectedType];
    const fullSpins = 5; // Number of full rotations
    const finalRotation = rotation + fullSpins * 360 + baseRotation + 45;

    setRotation(finalRotation);

    // Reveal result after animation
    setTimeout(() => {
      setIsSpinning(false);
      setResult(selectedType);
      setTimeout(() => onResult(selectedType), 500);
    }, 3000);
  };

  const segments = [
    { type: "code" as TaskType, color: "#00E5FF", label: "CODE" },
    { type: "draw" as TaskType, color: "#39FF14", label: "DRAW" },
    { type: "rubik" as TaskType, color: "#BF00FF", label: "RUBIK" },
  ];

  return (
    <div className={cn("flex flex-col items-center gap-8", className)}>
      <div className="text-center">
        <GlitchText
          text="SPIN THE WHEEL"
          as="h2"
          className="text-2xl md:text-3xl text-neon-cyan mb-2"
          animate
        />
        <p className="text-foreground/50 text-sm">
          Your fate will be decided by the wheel of fortune
        </p>
      </div>

      {/* Wheel */}
      <div className="relative">
        {/* Pointer */}
        <div className="absolute -top-4 left-1/2 -translate-x-1/2 z-10">
          <div className="w-0 h-0 border-l-[12px] border-r-[12px] border-t-[24px] border-l-transparent border-r-transparent border-t-neon-cyan drop-shadow-[0_0_10px_rgba(0,229,255,0.5)]" />
        </div>

        {/* Wheel container */}
        <motion.div
          animate={{ rotate: rotation }}
          transition={{
            duration: 3,
            ease: [0.2, 0.8, 0.2, 1],
          }}
          className="relative w-64 h-64 md:w-80 md:h-80 rounded-full border-4 border-neon-cyan shadow-[0_0_30px_rgba(0,229,255,0.3)] overflow-hidden"
        >
          {/* SVG Wheel */}
          <svg viewBox="0 0 200 200" className="w-full h-full">
            {segments.map((segment, index) => {
              const angle = (index * 120 - 90) * (Math.PI / 180);
              const nextAngle = ((index + 1) * 120 - 90) * (Math.PI / 180);
              const x1 = 100 + 100 * Math.cos(angle);
              const y1 = 100 + 100 * Math.sin(angle);
              const x2 = 100 + 100 * Math.cos(nextAngle);
              const y2 = 100 + 100 * Math.sin(nextAngle);
              const labelAngle = ((index * 120 + 60 - 90) * Math.PI) / 180;
              const labelX = 100 + 60 * Math.cos(labelAngle);
              const labelY = 100 + 60 * Math.sin(labelAngle);

              return (
                <g key={segment.type}>
                  <path
                    d={`M 100 100 L ${x1} ${y1} A 100 100 0 0 1 ${x2} ${y2} Z`}
                    fill={segment.color}
                    opacity={0.8}
                    stroke="#000"
                    strokeWidth={2}
                  />
                  <text
                    x={labelX}
                    y={labelY}
                    fill="#000"
                    fontSize="14"
                    fontWeight="bold"
                    textAnchor="middle"
                    dominantBaseline="middle"
                    transform={`rotate(${
                      index * 120 + 60
                    }, ${labelX}, ${labelY})`}
                  >
                    {segment.label}
                  </text>
                </g>
              );
            })}
            {/* Center circle */}
            <circle
              cx="100"
              cy="100"
              r="20"
              fill="#000"
              stroke="#00E5FF"
              strokeWidth="2"
            />
            <circle cx="100" cy="100" r="10" fill="#00E5FF" />
          </svg>
        </motion.div>
      </div>

      {/* Spin Button / Result */}
      <AnimatePresence mode="wait">
        {!result ? (
          <motion.div
            key="spin-button"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            <NeonButton
              variant="cyan"
              size="lg"
              onClick={spin}
              loading={isSpinning}
              icon={<Dices className="w-5 h-5" />}
              className="min-w-[200px]"
            >
              {isSpinning ? "SPINNING..." : "SPIN NOW"}
            </NeonButton>
          </motion.div>
        ) : (
          <motion.div
            key="result"
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center"
          >
            <p className="text-foreground/50 text-sm mb-2">
              Your challenge is:
            </p>
            <div
              className={cn(
                "text-3xl font-bold font-[family-name:var(--font-orbitron)]",
                result === "code" && "text-neon-cyan text-glow-cyan",
                result === "draw" && "text-neon-green text-glow-green",
                result === "rubik" && "text-neon-purple"
              )}
            >
              {result === "code" && "CODE CHALLENGE"}
              {result === "draw" && "DRAWING ARENA"}
              {result === "rubik" && "RUBIK'S RACE"}
            </div>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="flex items-center justify-center gap-2 mt-4 text-foreground/50"
            >
              <Timer className="w-4 h-4" />
              <span className="text-sm">Starting in 3 seconds...</span>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
