"use client";

import React, { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Play,
  RotateCcw,
  Trophy,
  Clock,
  Zap,
  Target,
  Grid3X3,
  CheckCircle,
  XCircle,
  Lightbulb,
  Eraser,
  Undo,
} from "lucide-react";
import { NeonButton, NeonCard, BigTimer } from "@/components/ui";
import { cn, playSound } from "@/lib/utils";

// ================
// Types
// ================
interface SudokuEngineProps {
  taskId: string;
  difficulty?: "easy" | "medium" | "hard";
  timeLimit: number;
  onSubmit: (
    score: number,
    time: number,
    completed: boolean,
    stats?: { mistakes: number; hintsUsed: number }
  ) => void;
  onTimeUp?: () => void;
}

interface Cell {
  value: number;
  isOriginal: boolean;
  isSelected: boolean;
  isHighlighted: boolean;
  isError: boolean;
  notes: number[];
}

// ================
// Sudoku Generator
// ================
const generateSudoku = (difficulty: "easy" | "medium" | "hard"): number[][] => {
  // Create a valid solved Sudoku board
  const board: number[][] = Array(9)
    .fill(null)
    .map(() => Array(9).fill(0));

  // Fill diagonal 3x3 boxes first (they don't affect each other)
  for (let box = 0; box < 9; box += 3) {
    fillBox(board, box, box);
  }

  // Fill remaining cells
  solveSudoku(board);

  // Remove numbers based on difficulty
  const cellsToRemove = {
    easy: 35,
    medium: 45,
    hard: 55,
  }[difficulty];

  const puzzle = board.map((row) => [...row]);
  let removed = 0;

  while (removed < cellsToRemove) {
    const row = Math.floor(Math.random() * 9);
    const col = Math.floor(Math.random() * 9);

    if (puzzle[row][col] !== 0) {
      puzzle[row][col] = 0;
      removed++;
    }
  }

  return puzzle;
};

const fillBox = (board: number[][], startRow: number, startCol: number) => {
  const nums = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  shuffleArray(nums);

  let idx = 0;
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      board[startRow + i][startCol + j] = nums[idx++];
    }
  }
};

const shuffleArray = (arr: number[]) => {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
};

const isValidPlacement = (
  board: number[][],
  row: number,
  col: number,
  num: number
): boolean => {
  // Check row
  for (let x = 0; x < 9; x++) {
    if (board[row][x] === num) return false;
  }

  // Check column
  for (let x = 0; x < 9; x++) {
    if (board[x][col] === num) return false;
  }

  // Check 3x3 box
  const boxRow = Math.floor(row / 3) * 3;
  const boxCol = Math.floor(col / 3) * 3;

  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      if (board[boxRow + i][boxCol + j] === num) return false;
    }
  }

  return true;
};

const solveSudoku = (board: number[][]): boolean => {
  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 9; col++) {
      if (board[row][col] === 0) {
        const nums = [1, 2, 3, 4, 5, 6, 7, 8, 9];
        shuffleArray(nums);

        for (const num of nums) {
          if (isValidPlacement(board, row, col, num)) {
            board[row][col] = num;

            if (solveSudoku(board)) {
              return true;
            }

            board[row][col] = 0;
          }
        }
        return false;
      }
    }
  }
  return true;
};

const checkSolution = (board: Cell[][]): boolean => {
  // Check all cells are filled
  for (let i = 0; i < 9; i++) {
    for (let j = 0; j < 9; j++) {
      if (board[i][j].value === 0) return false;
    }
  }

  // Check rows
  for (let i = 0; i < 9; i++) {
    const row = new Set(board[i].map((c) => c.value));
    if (row.size !== 9) return false;
  }

  // Check columns
  for (let j = 0; j < 9; j++) {
    const col = new Set(board.map((row) => row[j].value));
    if (col.size !== 9) return false;
  }

  // Check 3x3 boxes
  for (let boxRow = 0; boxRow < 9; boxRow += 3) {
    for (let boxCol = 0; boxCol < 9; boxCol += 3) {
      const box = new Set<number>();
      for (let i = 0; i < 3; i++) {
        for (let j = 0; j < 3; j++) {
          box.add(board[boxRow + i][boxCol + j].value);
        }
      }
      if (box.size !== 9) return false;
    }
  }

  return true;
};

// ================
// Sudoku Engine Component
// ================
export function SudokuEngine({
  taskId,
  difficulty = "medium",
  timeLimit,
  onSubmit,
  onTimeUp,
}: SudokuEngineProps) {
  const [gameState, setGameState] = useState<"ready" | "playing" | "complete">(
    "ready"
  );
  const [board, setBoard] = useState<Cell[][]>([]);
  const [selectedCell, setSelectedCell] = useState<{
    row: number;
    col: number;
  } | null>(null);
  const [startTime, setStartTime] = useState<number | null>(null);
  const [timeElapsed, setTimeElapsed] = useState(0);
  const [timeRemaining, setTimeRemaining] = useState(timeLimit);
  const [mistakes, setMistakes] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [solution, setSolution] = useState<number[][]>([]);
  const [history, setHistory] = useState<Cell[][][]>([]);
  const [noteMode, setNoteMode] = useState(false);

  // Initialize board
  const initializeBoard = useCallback(() => {
    const puzzle = generateSudoku(difficulty);
    const solvedPuzzle = puzzle.map((row) => [...row]);
    solveSudoku(solvedPuzzle);
    setSolution(solvedPuzzle);

    const cells: Cell[][] = puzzle.map((row, i) =>
      row.map((value, j) => ({
        value,
        isOriginal: value !== 0,
        isSelected: false,
        isHighlighted: false,
        isError: false,
        notes: [],
      }))
    );

    setBoard(cells);
    setHistory([]);
  }, [difficulty]);

  // Timer
  useEffect(() => {
    if (gameState !== "playing" || !startTime) return;

    const timer = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startTime) / 1000);
      setTimeElapsed(elapsed);
    }, 1000);

    return () => clearInterval(timer);
  }, [gameState, startTime]);

  // Time up handler
  useEffect(() => {
    if (timeRemaining <= 0 && gameState === "playing") {
      handleComplete(false);
      if (onTimeUp) onTimeUp();
    }
  }, [timeRemaining, gameState, onTimeUp]);

  // Keyboard input
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (gameState !== "playing" || !selectedCell) return;

      const { row, col } = selectedCell;
      const cell = board[row][col];

      if (cell.isOriginal) return;

      if (e.key >= "1" && e.key <= "9") {
        const num = parseInt(e.key);
        handleNumberInput(num);
      } else if (e.key === "Backspace" || e.key === "Delete" || e.key === "0") {
        handleClearCell();
      } else if (e.key === "ArrowUp" && row > 0) {
        setSelectedCell({ row: row - 1, col });
      } else if (e.key === "ArrowDown" && row < 8) {
        setSelectedCell({ row: row + 1, col });
      } else if (e.key === "ArrowLeft" && col > 0) {
        setSelectedCell({ row, col: col - 1 });
      } else if (e.key === "ArrowRight" && col < 8) {
        setSelectedCell({ row, col: col + 1 });
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [gameState, selectedCell, board, noteMode]);

  const handleStart = () => {
    initializeBoard();
    setGameState("playing");
    setStartTime(Date.now());
    setMistakes(0);
    setHintsUsed(0);
    setTimeElapsed(0);
    playSound("start");
  };

  const handleNumberInput = (num: number) => {
    if (!selectedCell || gameState !== "playing") return;

    const { row, col } = selectedCell;
    const cell = board[row][col];

    if (cell.isOriginal) return;

    // Save history for undo
    setHistory((prev) => [
      ...prev,
      board.map((r) => r.map((c) => ({ ...c, notes: [...c.notes] }))),
    ]);

    const newBoard = board.map((r) =>
      r.map((c) => ({ ...c, notes: [...c.notes] }))
    );

    if (noteMode) {
      // Toggle note
      const noteIdx = newBoard[row][col].notes.indexOf(num);
      if (noteIdx >= 0) {
        newBoard[row][col].notes.splice(noteIdx, 1);
      } else {
        newBoard[row][col].notes.push(num);
        newBoard[row][col].notes.sort();
      }
      newBoard[row][col].value = 0;
    } else {
      newBoard[row][col].value = num;
      newBoard[row][col].notes = [];

      // Check if correct
      if (solution[row][col] !== num) {
        newBoard[row][col].isError = true;
        const newMistakes = mistakes + 1;
        setMistakes(newMistakes);
        playSound("error");

        // Auto-submit with 0 score if mistakes exceed limit
        if (newMistakes >= 3) {
          setBoard(newBoard);
          setTimeout(() => {
            // Use 0 score directly when max mistakes reached
            setGameState("complete");
            onSubmit(0, timeElapsed, false, {
              mistakes: newMistakes,
              hintsUsed: hintsUsed,
            });
            playSound("error");
          }, 500);
          return;
        }
      } else {
        newBoard[row][col].isError = false;
        playSound("tick");

        // Check if complete - pass current stats
        if (checkSolution(newBoard)) {
          setTimeout(() => {
            handleCompleteWithStats(true, mistakes, hintsUsed);
          }, 100);
          return;
        }
      }
    }

    setBoard(newBoard);
  };

  const handleClearCell = () => {
    if (!selectedCell || gameState !== "playing") return;

    const { row, col } = selectedCell;
    if (board[row][col].isOriginal) return;

    setHistory((prev) => [
      ...prev,
      board.map((r) => r.map((c) => ({ ...c, notes: [...c.notes] }))),
    ]);

    const newBoard = board.map((r) =>
      r.map((c) => ({ ...c, notes: [...c.notes] }))
    );
    newBoard[row][col].value = 0;
    newBoard[row][col].notes = [];
    newBoard[row][col].isError = false;
    setBoard(newBoard);
  };

  const handleUndo = () => {
    if (history.length === 0) return;

    const prevBoard = history[history.length - 1];
    setBoard(prevBoard);
    setHistory((prev) => prev.slice(0, -1));
  };

  const handleHint = () => {
    if (!selectedCell || gameState !== "playing") return;

    const { row, col } = selectedCell;
    if (
      board[row][col].isOriginal ||
      board[row][col].value === solution[row][col]
    )
      return;

    setHistory((prev) => [
      ...prev,
      board.map((r) => r.map((c) => ({ ...c, notes: [...c.notes] }))),
    ]);

    const newBoard = board.map((r) =>
      r.map((c) => ({ ...c, notes: [...c.notes] }))
    );
    newBoard[row][col].value = solution[row][col];
    newBoard[row][col].notes = [];
    newBoard[row][col].isError = false;
    setBoard(newBoard);

    const newHintsUsed = hintsUsed + 1;
    setHintsUsed(newHintsUsed);
    playSound("success");

    if (checkSolution(newBoard)) {
      // Pass the updated hints count directly
      setTimeout(() => {
        handleCompleteWithStats(true, mistakes, newHintsUsed);
      }, 100);
    }
  };

  const handleCompleteWithStats = (
    success: boolean,
    finalMistakes: number,
    finalHintsUsed: number
  ) => {
    setGameState("complete");

    // Difficulty multiplier
    const difficultyMultiplier =
      difficulty === "easy" ? 1 : difficulty === "medium" ? 1.5 : 2;

    // Calculate score: base 1000, -50 per mistake, -100 per hint, time bonus
    let score = 1000 * difficultyMultiplier;
    score -= finalMistakes * 50;
    score -= finalHintsUsed * 100;

    if (success) {
      // Time bonus: up to 500 points for fast completion
      const timeBonus = Math.max(
        0,
        Math.floor(
          ((timeLimit - timeElapsed) / timeLimit) * 500 * difficultyMultiplier
        )
      );
      score += timeBonus;
    } else {
      score = Math.floor(score * 0.5); // Penalty for incomplete
    }

    score = Math.max(0, Math.floor(score));

    playSound(success ? "success" : "error");
    // Pass stats along with score
    onSubmit(score, timeElapsed, success, {
      mistakes: finalMistakes,
      hintsUsed: finalHintsUsed,
    });
  };

  const handleComplete = (success: boolean) => {
    handleCompleteWithStats(success, mistakes, hintsUsed);
  };

  const handleReset = () => {
    setGameState("ready");
    setBoard([]);
    setSelectedCell(null);
    setMistakes(0);
    setHintsUsed(0);
    setTimeElapsed(0);
    setHistory([]);
  };

  const getHighlightedCells = (row: number, col: number): Set<string> => {
    const highlighted = new Set<string>();

    // Same row and column
    for (let i = 0; i < 9; i++) {
      highlighted.add(`${row}-${i}`);
      highlighted.add(`${i}-${col}`);
    }

    // Same 3x3 box
    const boxRow = Math.floor(row / 3) * 3;
    const boxCol = Math.floor(col / 3) * 3;
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) {
        highlighted.add(`${boxRow + i}-${boxCol + j}`);
      }
    }

    return highlighted;
  };

  const renderCell = (cell: Cell, row: number, col: number) => {
    const isSelected = selectedCell?.row === row && selectedCell?.col === col;
    const highlighted = selectedCell
      ? getHighlightedCells(selectedCell.row, selectedCell.col)
      : new Set<string>();
    const isHighlighted = highlighted.has(`${row}-${col}`);
    const sameValue =
      selectedCell &&
      board[selectedCell.row][selectedCell.col].value !== 0 &&
      cell.value === board[selectedCell.row][selectedCell.col].value;

    // Border classes for 3x3 boxes
    const borderClasses = cn(
      col % 3 === 0 && col !== 0 && "border-l-2 border-l-neon-cyan",
      row % 3 === 0 && row !== 0 && "border-t-2 border-t-neon-cyan"
    );

    return (
      <motion.button
        key={`${row}-${col}`}
        className={cn(
          "w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 lg:w-[70px] lg:h-[70px] flex items-center justify-center text-xl sm:text-2xl md:text-3xl font-bold transition-all border border-border/50",
          borderClasses,
          cell.isOriginal
            ? "text-foreground bg-background-secondary/50"
            : "text-neon-cyan",
          isSelected && "bg-neon-cyan/30 ring-2 ring-neon-cyan",
          !isSelected && isHighlighted && "bg-neon-cyan/10",
          !isSelected && sameValue && "bg-neon-yellow/20",
          cell.isError && "text-neon-red bg-neon-red/10",
          !cell.isOriginal && "cursor-pointer hover:bg-neon-cyan/20"
        )}
        onClick={() => !cell.isOriginal && setSelectedCell({ row, col })}
        whileHover={!cell.isOriginal ? { scale: 1.05 } : {}}
        whileTap={!cell.isOriginal ? { scale: 0.95 } : {}}
      >
        {cell.value !== 0 ? (
          cell.value
        ) : cell.notes.length > 0 ? (
          <div className="grid grid-cols-3 gap-0 text-[8px] sm:text-[9px] md:text-[10px] lg:text-[11px] text-foreground/50">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
              <span
                key={n}
                className={
                  cell.notes.includes(n) ? "text-neon-purple" : "invisible"
                }
              >
                {n}
              </span>
            ))}
          </div>
        ) : null}
      </motion.button>
    );
  };

  return (
    <div className="h-full flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex-1 min-w-0">
          <h2 className="text-2xl font-bold text-neon-yellow font-[family-name:var(--font-orbitron)]">
            Sudoku Challenge
          </h2>
          <p className="text-sm text-foreground/60 mt-1">
            {difficulty.charAt(0).toUpperCase() + difficulty.slice(1)} Mode •
            Fill the grid
          </p>
        </div>
        <BigTimer
          initialTime={timeLimit}
          onTimeChange={setTimeRemaining}
          autoStart={false}
          isRunning={gameState === "playing"}
          className="scale-90 flex-shrink-0 w-[280px]"
        />
      </div>

      {/* Stats bar */}
      {gameState !== "ready" && (
        <div className="grid grid-cols-4 gap-4">
          <NeonCard className="p-4 text-center">
            <div className="text-sm text-foreground/50 mb-1">Time</div>
            <div className="text-2xl font-bold text-neon-cyan flex items-center justify-center gap-2">
              <Clock className="w-5 h-5" />
              {Math.floor(timeElapsed / 60)}:
              {String(timeElapsed % 60).padStart(2, "0")}
            </div>
          </NeonCard>
          <NeonCard className="p-4 text-center">
            <div className="text-sm text-foreground/50 mb-1">Mistakes</div>
            <div className="text-2xl font-bold text-neon-red">{mistakes}/3</div>
          </NeonCard>
          <NeonCard className="p-4 text-center">
            <div className="text-sm text-foreground/50 mb-1">Hints</div>
            <div className="text-2xl font-bold text-neon-purple">
              {hintsUsed}
            </div>
          </NeonCard>
          <NeonCard className="p-4 text-center">
            <div className="text-sm text-foreground/50 mb-1">Filled</div>
            <div className="text-2xl font-bold text-neon-green">
              {board.flat().filter((c) => c.value !== 0).length}/81
            </div>
          </NeonCard>
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 flex items-center justify-center">
        {gameState === "ready" && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center"
          >
            <Grid3X3 className="w-24 h-24 text-neon-yellow mx-auto mb-6" />
            <h3 className="text-3xl font-bold text-neon-yellow mb-4">
              Ready to Solve?
            </h3>
            <p className="text-foreground/60 mb-2 max-w-md">
              Fill in the 9×9 grid so that each row, column, and 3×3 box
              contains all digits 1-9.
            </p>
            <p className="text-sm text-foreground/40 mb-8">
              • Click a cell and press 1-9 to input
              <br />
              • Use arrow keys to navigate
              <br />• Press Delete to clear a cell
            </p>
            <NeonButton variant="primary" size="lg" onClick={handleStart}>
              <Play className="w-6 h-6 mr-2" />
              Start Puzzle
            </NeonButton>
          </motion.div>
        )}

        {gameState === "complete" && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center"
          >
            <Trophy className="w-20 h-20 text-neon-yellow mx-auto mb-6" />
            <h3 className="text-3xl font-bold text-neon-green mb-4">
              {checkSolution(board) ? "Puzzle Solved!" : "Time's Up!"}
            </h3>

            <div className="grid grid-cols-3 gap-4 mb-8 max-w-lg mx-auto">
              <NeonCard variant="cyan" className="p-4">
                <Clock className="w-8 h-8 text-neon-cyan mx-auto mb-2" />
                <div className="text-3xl font-bold">
                  {Math.floor(timeElapsed / 60)}:
                  {String(timeElapsed % 60).padStart(2, "0")}
                </div>
                <div className="text-xs text-foreground/50">Time</div>
              </NeonCard>
              <NeonCard variant="red" className="p-4">
                <XCircle className="w-8 h-8 text-neon-red mx-auto mb-2" />
                <div className="text-3xl font-bold">{mistakes}</div>
                <div className="text-xs text-foreground/50">Mistakes</div>
              </NeonCard>
              <NeonCard variant="purple" className="p-4">
                <Lightbulb className="w-8 h-8 text-neon-purple mx-auto mb-2" />
                <div className="text-3xl font-bold">{hintsUsed}</div>
                <div className="text-xs text-foreground/50">Hints Used</div>
              </NeonCard>
            </div>

            <div className="flex gap-4 justify-center">
              <NeonButton variant="secondary" onClick={handleReset}>
                <RotateCcw className="w-5 h-5 mr-2" />
                Play Again
              </NeonButton>
            </div>
          </motion.div>
        )}

        {gameState === "playing" && (
          <div className="flex flex-col lg:flex-row gap-8 items-center">
            {/* Sudoku Board */}
            <NeonCard className="p-4 md:p-6">
              <div className="grid grid-cols-9 gap-0 rounded-lg overflow-hidden border-2 border-neon-cyan">
                {board.map((row, i) =>
                  row.map((cell, j) => renderCell(cell, i, j))
                )}
              </div>
            </NeonCard>

            {/* Controls */}
            <div className="flex flex-col gap-4">
              {/* Number pad */}
              <NeonCard className="p-4">
                <h4 className="text-sm font-bold text-neon-cyan mb-3">
                  Number Pad
                </h4>
                <div className="grid grid-cols-3 gap-2">
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
                    <NeonButton
                      key={num}
                      variant="outline"
                      className="w-14 h-14 text-2xl font-bold"
                      onClick={() => handleNumberInput(num)}
                    >
                      {num}
                    </NeonButton>
                  ))}
                </div>
              </NeonCard>

              {/* Actions */}
              <NeonCard className="p-4">
                <h4 className="text-sm font-bold text-neon-cyan mb-3">
                  Actions
                </h4>
                <div className="flex flex-col gap-2">
                  <NeonButton
                    variant={noteMode ? "cyan" : "outline"}
                    onClick={() => setNoteMode(!noteMode)}
                    className="justify-start"
                  >
                    <Target className="w-5 h-5 mr-2" />
                    Notes {noteMode ? "ON" : "OFF"}
                  </NeonButton>
                  <NeonButton
                    variant="outline"
                    onClick={handleClearCell}
                    className="justify-start"
                  >
                    <Eraser className="w-5 h-5 mr-2" />
                    Clear
                  </NeonButton>
                  <NeonButton
                    variant="outline"
                    onClick={handleUndo}
                    disabled={history.length === 0}
                    className="justify-start"
                  >
                    <Undo className="w-5 h-5 mr-2" />
                    Undo
                  </NeonButton>
                  <NeonButton
                    variant="purple"
                    onClick={handleHint}
                    className="justify-start"
                  >
                    <Lightbulb className="w-5 h-5 mr-2" />
                    Hint (-100 pts)
                  </NeonButton>
                </div>
              </NeonCard>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default SudokuEngine;
