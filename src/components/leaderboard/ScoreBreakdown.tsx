"use client";

import React from "react";
import { motion } from "framer-motion";
import {
  Code,
  Palette,
  Box,
  Grid3x3,
  Keyboard,
  Layers,
  Calculator,
  Bomb,
  Brain,
} from "lucide-react";

interface ScoreBreakdownProps {
  breakdown: Record<string, number>;
  totalScore: number;
  excludeRubik?: boolean;
}

const GAME_ICONS: Record<string, React.ReactNode> = {
  code: <Code className="w-4 h-4" />,
  draw: <Palette className="w-4 h-4" />,
  rubik: <Box className="w-4 h-4" />,
  sudoku: <Grid3x3 className="w-4 h-4" />,
  typing: <Keyboard className="w-4 h-4" />,
  hanoi: <Layers className="w-4 h-4" />,
  math: <Calculator className="w-4 h-4" />,
  pattern: <Brain className="w-4 h-4" />,
  minesweeper: <Bomb className="w-4 h-4" />,
};

const GAME_NAMES: Record<string, string> = {
  code: "Code",
  draw: "Draw",
  rubik: "Rubik",
  sudoku: "Sudoku",
  typing: "Typing",
  hanoi: "Hanoi",
  math: "Math",
  pattern: "Pattern",
  minesweeper: "Minesweeper",
};

const GAME_COLORS: Record<string, string> = {
  code: "text-neon-purple",
  draw: "text-neon-pink",
  rubik: "text-neon-red",
  sudoku: "text-neon-yellow",
  typing: "text-neon-green",
  hanoi: "text-neon-cyan",
  math: "text-neon-purple",
  pattern: "text-neon-pink",
  minesweeper: "text-neon-red",
};

export function ScoreBreakdown({
  breakdown,
  totalScore,
  excludeRubik,
}: ScoreBreakdownProps) {
  const gameTypes = Object.keys(breakdown).sort(
    (a, b) => breakdown[b] - breakdown[a]
  );

  if (gameTypes.length === 0) {
    return (
      <div className="text-sm text-foreground/50 italic">
        No games played yet
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {gameTypes.map((gameType, index) => {
        const score = breakdown[gameType];
        const percentage = totalScore > 0 ? (score / totalScore) * 100 : 0;
        const isRubik = gameType === "rubik";
        const isExcluded = isRubik && excludeRubik;

        return (
          <motion.div
            key={gameType}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.05 }}
            className={`flex items-center gap-3 ${
              isExcluded ? "opacity-50" : ""
            }`}
          >
            {/* Icon */}
            <div className={`${GAME_COLORS[gameType] || "text-foreground"}`}>
              {GAME_ICONS[gameType] || <Code className="w-4 h-4" />}
            </div>

            {/* Game Name */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">
                  {GAME_NAMES[gameType] || gameType}
                </span>
                {isExcluded && (
                  <span className="text-xs px-1.5 py-0.5 rounded bg-foreground/10 text-foreground/50">
                    excluded
                  </span>
                )}
              </div>

              {/* Progress Bar */}
              <div className="mt-1 h-1.5 bg-foreground/10 rounded-full overflow-hidden">
                <motion.div
                  className={`h-full ${
                    GAME_COLORS[gameType]?.replace("text-", "bg-") ||
                    "bg-neon-cyan"
                  }`}
                  initial={{ width: 0 }}
                  animate={{ width: `${percentage}%` }}
                  transition={{ delay: index * 0.05 + 0.2, duration: 0.5 }}
                />
              </div>
            </div>

            {/* Score */}
            <div className="text-right">
              <div
                className={`text-sm font-bold font-[family-name:var(--font-orbitron)] ${
                  GAME_COLORS[gameType] || "text-foreground"
                }`}
              >
                {score}
              </div>
              <div className="text-xs text-foreground/50">
                {percentage.toFixed(0)}%
              </div>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
