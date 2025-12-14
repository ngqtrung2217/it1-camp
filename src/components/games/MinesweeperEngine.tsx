"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Play,
  Pause,
  RotateCcw,
  Trophy,
  Flag,
  Bomb,
  Timer,
  Grid3X3,
  Target,
  CheckCircle,
  XCircle,
  Sparkles,
} from "lucide-react";
import { NeonButton, NeonCard } from "@/components/ui";
import { cn, playSound } from "@/lib/utils";

// ================
// Types
// ================
interface MinesweeperEngineProps {
  taskId: string;
  timeLimit: number;
  gridSize?: number;
  mineCount?: number;
  onSubmit: (time: number, won: boolean) => void;
  onTimeUp?: () => void;
}

interface Cell {
  isMine: boolean;
  isRevealed: boolean;
  isFlagged: boolean;
  adjacentMines: number;
}

type GameStatus = "idle" | "playing" | "won" | "lost";

// ================
// Helper Functions
// ================
function createEmptyGrid(size: number): Cell[][] {
  return Array(size)
    .fill(null)
    .map(() =>
      Array(size)
        .fill(null)
        .map(() => ({
          isMine: false,
          isRevealed: false,
          isFlagged: false,
          adjacentMines: 0,
        }))
    );
}

function placeMines(
  grid: Cell[][],
  mineCount: number,
  excludeRow: number,
  excludeCol: number
): Cell[][] {
  const size = grid.length;
  const newGrid = grid.map((row) => row.map((cell) => ({ ...cell })));
  let placedMines = 0;

  while (placedMines < mineCount) {
    const row = Math.floor(Math.random() * size);
    const col = Math.floor(Math.random() * size);

    // Don't place mine on first click or if already a mine
    if (
      (row === excludeRow && col === excludeCol) ||
      newGrid[row][col].isMine
    ) {
      continue;
    }

    // Don't place mine adjacent to first click
    if (Math.abs(row - excludeRow) <= 1 && Math.abs(col - excludeCol) <= 1) {
      continue;
    }

    newGrid[row][col].isMine = true;
    placedMines++;
  }

  // Calculate adjacent mines for each cell
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      if (!newGrid[row][col].isMine) {
        let count = 0;
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const newRow = row + dr;
            const newCol = col + dc;
            if (
              newRow >= 0 &&
              newRow < size &&
              newCol >= 0 &&
              newCol < size &&
              newGrid[newRow][newCol].isMine
            ) {
              count++;
            }
          }
        }
        newGrid[row][col].adjacentMines = count;
      }
    }
  }

  return newGrid;
}

function revealCell(
  grid: Cell[][],
  row: number,
  col: number
): Cell[][] {
  const size = grid.length;
  if (
    row < 0 ||
    row >= size ||
    col < 0 ||
    col >= size ||
    grid[row][col].isRevealed ||
    grid[row][col].isFlagged
  ) {
    return grid;
  }

  const newGrid = grid.map((r) => r.map((c) => ({ ...c })));
  newGrid[row][col].isRevealed = true;

  // If it's a zero, reveal all adjacent cells
  if (newGrid[row][col].adjacentMines === 0 && !newGrid[row][col].isMine) {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr !== 0 || dc !== 0) {
          const result = revealCell(newGrid, row + dr, col + dc);
          for (let r = 0; r < size; r++) {
            for (let c = 0; c < size; c++) {
              newGrid[r][c] = result[r][c];
            }
          }
        }
      }
    }
  }

  return newGrid;
}

function checkWin(grid: Cell[][]): boolean {
  for (const row of grid) {
    for (const cell of row) {
      if (!cell.isMine && !cell.isRevealed) {
        return false;
      }
    }
  }
  return true;
}

function revealAllMines(grid: Cell[][]): Cell[][] {
  return grid.map((row) =>
    row.map((cell) => ({
      ...cell,
      isRevealed: cell.isMine ? true : cell.isRevealed,
    }))
  );
}

// ================
// Minesweeper Engine
// ================
export function MinesweeperEngine({
  taskId,
  timeLimit,
  gridSize = 9,
  mineCount = 10,
  onSubmit,
  onTimeUp,
}: MinesweeperEngineProps) {
  const [gameStatus, setGameStatus] = useState<GameStatus>("idle");
  const [isPaused, setIsPaused] = useState(false);
  const [grid, setGrid] = useState<Cell[][]>(() => createEmptyGrid(gridSize));
  const [elapsedTime, setElapsedTime] = useState(0);
  const [flagsUsed, setFlagsUsed] = useState(0);
  const [isFirstClick, setIsFirstClick] = useState(true);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Track elapsed time
  useEffect(() => {
    if (gameStatus !== "playing" || isPaused) return;

    timerRef.current = setInterval(() => {
      setElapsedTime((prev) => {
        if (prev + 1 >= timeLimit) {
          // Auto-submit when time is up
          setGameStatus("lost");
          onSubmit(prev + 1, false); // Submit with lost status
          onTimeUp?.();
          return prev + 1;
        }
        return prev + 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [gameStatus, isPaused, timeLimit, onTimeUp]);

  // Start game
  const handleStart = useCallback(() => {
    setGrid(createEmptyGrid(gridSize));
    setGameStatus("playing");
    setElapsedTime(0);
    setFlagsUsed(0);
    setIsFirstClick(true);
    playSound?.("start");
  }, [gridSize]);

  // Handle cell click
  const handleCellClick = useCallback(
    (row: number, col: number) => {
      if (gameStatus !== "playing" || grid[row][col].isFlagged) return;

      let newGrid = grid;

      // First click - place mines
      if (isFirstClick) {
        newGrid = placeMines(grid, mineCount, row, col);
        setIsFirstClick(false);
      }

      // Check if clicked on mine
      if (newGrid[row][col].isMine) {
        playSound?.("error");
        setGrid(revealAllMines(newGrid));
        setGameStatus("lost");
        return;
      }

      // Reveal cell
      playSound?.("tick");
      newGrid = revealCell(newGrid, row, col);
      setGrid(newGrid);

      // Check for win
      if (checkWin(newGrid)) {
        playSound?.("success");
        setGameStatus("won");
      }
    },
    [gameStatus, grid, isFirstClick, mineCount]
  );

  // Handle right click (flag)
  const handleCellRightClick = useCallback(
    (e: React.MouseEvent, row: number, col: number) => {
      e.preventDefault();
      if (gameStatus !== "playing" || grid[row][col].isRevealed) return;

      const newGrid = grid.map((r) => r.map((c) => ({ ...c })));
      newGrid[row][col].isFlagged = !newGrid[row][col].isFlagged;
      setGrid(newGrid);
      setFlagsUsed((prev) =>
        newGrid[row][col].isFlagged ? prev + 1 : prev - 1
      );
      playSound?.("tick");
    },
    [gameStatus, grid]
  );

  // Handle pause/resume
  const togglePause = () => {
    setIsPaused(!isPaused);
  };

  // Handle reset
  const handleReset = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }
    setGameStatus("idle");
    setGrid(createEmptyGrid(gridSize));
    setElapsedTime(0);
    setFlagsUsed(0);
    setIsFirstClick(true);
  };

  // Handle submit
  const handleSubmit = () => {
    onSubmit(elapsedTime, gameStatus === "won");
  };

  const remainingTime = timeLimit - elapsedTime;
  const remainingMines = mineCount - flagsUsed;

  // Get cell display
  const getCellContent = (cell: Cell) => {
    if (cell.isFlagged) {
      return <Flag className="w-4 h-4 text-neon-red" />;
    }
    if (!cell.isRevealed) {
      return null;
    }
    if (cell.isMine) {
      return <Bomb className="w-4 h-4 text-neon-red" />;
    }
    if (cell.adjacentMines > 0) {
      const colors: Record<number, string> = {
        1: "text-blue-400",
        2: "text-green-400",
        3: "text-red-400",
        4: "text-purple-400",
        5: "text-yellow-400",
        6: "text-cyan-400",
        7: "text-pink-400",
        8: "text-white",
      };
      return (
        <span className={cn("font-bold text-sm", colors[cell.adjacentMines])}>
          {cell.adjacentMines}
        </span>
      );
    }
    return null;
  };

  return (
    <div className="h-full flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-neon-cyan font-[family-name:var(--font-orbitron)]">
            Minesweeper
          </h2>
          <p className="text-sm text-foreground/60 mt-1">
            Find all safe cells without hitting mines!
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
                  <Grid3X3 className="w-4 h-4" />
                  Grid Size
                </span>
                <span className="text-xl font-bold text-neon-cyan">
                  {gridSize}×{gridSize}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-foreground/60 text-sm flex items-center gap-1">
                  <Bomb className="w-4 h-4" />
                  Mines Left
                </span>
                <span
                  className={cn(
                    "text-xl font-bold",
                    remainingMines <= 0 ? "text-neon-green" : "text-neon-red"
                  )}
                >
                  {remainingMines}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-foreground/60 text-sm flex items-center gap-1">
                  <Flag className="w-4 h-4" />
                  Flags Used
                </span>
                <span className="text-xl font-bold text-neon-orange">
                  {flagsUsed}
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
            {gameStatus === "playing" && (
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

          {/* Instructions */}
          <NeonCard className="p-4">
            <h3 className="text-sm font-bold text-foreground/80 mb-2">
              How to Play
            </h3>
            <ul className="text-xs text-foreground/60 space-y-1">
              <li>• Left click to reveal a cell</li>
              <li>• Right click to place/remove flag</li>
              <li>• Numbers show adjacent mines</li>
              <li>• Reveal all safe cells to win!</li>
            </ul>
          </NeonCard>
        </div>

        {/* Center: Game Grid */}
        <div className="lg:col-span-2">
          <NeonCard className="p-6 h-full flex flex-col">
            {gameStatus === "idle" ? (
              <div className="flex-1 flex flex-col items-center justify-center gap-6">
                <div className="text-center">
                  <Bomb className="w-16 h-16 text-neon-cyan mx-auto mb-4" />
                  <h3 className="text-xl font-bold text-foreground mb-2">
                    Ready to sweep some mines?
                  </h3>
                  <p className="text-foreground/60 text-sm">
                    {mineCount} mines hidden in a {gridSize}×{gridSize} grid
                  </p>
                </div>
                <NeonButton variant="cyan" size="lg" onClick={handleStart}>
                  <Play className="w-5 h-5" />
                  Start Game
                </NeonButton>
              </div>
            ) : gameStatus === "won" || gameStatus === "lost" ? (
              <div className="flex-1 flex flex-col items-center justify-center gap-6">
                <div className="text-center">
                  {gameStatus === "won" ? (
                    <>
                      <Trophy className="w-16 h-16 text-neon-green mx-auto mb-4" />
                      <h3 className="text-2xl font-bold text-neon-green mb-2">
                        You Won! 🎉
                      </h3>
                    </>
                  ) : (
                    <>
                      <XCircle className="w-16 h-16 text-neon-red mx-auto mb-4" />
                      <h3 className="text-2xl font-bold text-neon-red mb-2">
                        Game Over 💥
                      </h3>
                    </>
                  )}
                  <p className="text-foreground/60">
                    Time: {elapsedTime}s
                  </p>
                </div>
                <div className="flex gap-3">
                  <NeonButton variant="outline" onClick={handleReset}>
                    <RotateCcw className="w-4 h-4" />
                    Play Again
                  </NeonButton>
                  <NeonButton
                    variant={gameStatus === "won" ? "green" : "cyan"}
                    onClick={handleSubmit}
                  >
                    <Trophy className="w-4 h-4" />
                    Submit Result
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

                {/* Grid */}
                <div className="flex-1 flex items-center justify-center">
                  <div
                    className="grid gap-0.5"
                    style={{
                      gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))`,
                    }}
                  >
                    <AnimatePresence>
                      {grid.map((row, rowIndex) =>
                        row.map((cell, colIndex) => (
                          <motion.button
                            key={`${rowIndex}-${colIndex}`}
                            initial={{ scale: 0.8, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            transition={{
                              delay: (rowIndex * gridSize + colIndex) * 0.01,
                            }}
                            onClick={() => handleCellClick(rowIndex, colIndex)}
                            onContextMenu={(e) =>
                              handleCellRightClick(e, rowIndex, colIndex)
                            }
                            disabled={isPaused}
                            className={cn(
                              "w-7 h-7 md:w-8 md:h-8 flex items-center justify-center",
                              "border transition-all",
                              cell.isRevealed
                                ? cell.isMine
                                  ? "bg-neon-red/30 border-neon-red"
                                  : "bg-foreground/5 border-foreground/10"
                                : "bg-foreground/10 border-foreground/20 hover:bg-foreground/20 hover:border-neon-cyan/50",
                              "rounded-sm"
                            )}
                          >
                            {getCellContent(cell)}
                          </motion.button>
                        ))
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </>
            )}
          </NeonCard>
        </div>
      </div>
    </div>
  );
}
