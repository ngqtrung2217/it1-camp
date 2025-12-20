"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence, Reorder } from "framer-motion";
import {
  Play,
  RotateCcw,
  Trophy,
  Clock,
  Zap,
  Target,
  Layers,
  CheckCircle,
  ArrowRight,
  Undo,
  Info,
} from "lucide-react";
import { NeonButton, NeonCard, BigTimer } from "@/components/ui";
import { cn, playSound } from "@/lib/utils";

// ================
// Types
// ================
interface HanoiEngineProps {
  taskId: string;
  numDisks?: number; // 3-7
  difficulty?: "easy" | "medium" | "hard";
  timeLimit: number;
  onSubmit: (
    score: number,
    moves: number,
    time: number,
    completed: boolean
  ) => void;
  onTimeUp?: () => void;
}

interface Disk {
  id: number;
  size: number; // 1 is smallest
}

interface Tower {
  id: number;
  disks: Disk[];
}

// ================
// Colors for disks
// ================
const DISK_COLORS = [
  "from-neon-cyan to-cyan-600",
  "from-neon-green to-green-600",
  "from-neon-yellow to-yellow-600",
  "from-neon-orange to-orange-600",
  "from-neon-red to-red-600",
  "from-neon-purple to-purple-600",
  "from-neon-pink to-pink-600",
];

// ================
// Tower of Hanoi Engine
// ================
export function HanoiEngine({
  taskId,
  numDisks = 4,
  difficulty = "medium",
  timeLimit,
  onSubmit,
  onTimeUp,
}: HanoiEngineProps) {
  const [gameState, setGameState] = useState<"ready" | "playing" | "complete">(
    "ready"
  );
  const [towers, setTowers] = useState<Tower[]>([]);
  const [selectedTower, setSelectedTower] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  const [minMoves, setMinMoves] = useState(0);
  const [startTime, setStartTime] = useState<number | null>(null);
  const [timeElapsed, setTimeElapsed] = useState(0);
  const [timeRemaining, setTimeRemaining] = useState(timeLimit);
  const [history, setHistory] = useState<Tower[][]>([]);
  const [showHint, setShowHint] = useState(false);

  // Initialize game
  const initializeGame = useCallback(() => {
    const disks: Disk[] = [];
    for (let i = numDisks; i >= 1; i--) {
      disks.push({ id: i, size: i });
    }

    const initialTowers: Tower[] = [
      { id: 0, disks: disks },
      { id: 1, disks: [] },
      { id: 2, disks: [] },
    ];

    setTowers(initialTowers);
    setMinMoves(Math.pow(2, numDisks) - 1);
    setHistory([]);
  }, [numDisks]);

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

  // Check win condition
  useEffect(() => {
    if (gameState !== "playing") return;

    // Win when all disks are on the rightmost tower
    if (towers[2]?.disks.length === numDisks) {
      handleComplete(true);
    }
  }, [towers, numDisks, gameState]);

  const handleStart = () => {
    initializeGame();
    setGameState("playing");
    setStartTime(Date.now());
    setMoves(0);
    setTimeElapsed(0);
    setSelectedTower(null);
    playSound("start");
  };

  const handleTowerClick = (towerIndex: number) => {
    if (gameState !== "playing") return;

    if (selectedTower === null) {
      // Select tower if it has disks
      if (towers[towerIndex].disks.length > 0) {
        setSelectedTower(towerIndex);
        playSound("tick");
      }
    } else {
      // Try to move disk
      if (selectedTower === towerIndex) {
        // Deselect
        setSelectedTower(null);
        return;
      }

      const fromTower = towers[selectedTower];
      const toTower = towers[towerIndex];

      if (fromTower.disks.length === 0) {
        setSelectedTower(null);
        return;
      }

      const movingDisk = fromTower.disks[fromTower.disks.length - 1];
      const topDisk = toTower.disks[toTower.disks.length - 1];

      // Check if move is valid (smaller disk on top of larger)
      if (topDisk && movingDisk.size > topDisk.size) {
        playSound("error");
        setSelectedTower(null);
        return;
      }

      // Save state for undo
      setHistory((prev) => [
        ...prev,
        towers.map((t) => ({ ...t, disks: [...t.disks] })),
      ]);

      // Make the move
      const newTowers = towers.map((t) => ({ ...t, disks: [...t.disks] }));
      const disk = newTowers[selectedTower].disks.pop()!;
      newTowers[towerIndex].disks.push(disk);

      setTowers(newTowers);
      setMoves((prev) => prev + 1);
      setSelectedTower(null);
      playSound("success");
    }
  };

  const handleUndo = () => {
    if (history.length === 0) return;

    // Get previous tower state from history
    const prevState = history[history.length - 1];

    // Restore towers and remove from history
    setTowers(prevState);
    setHistory((prev) => prev.slice(0, -1));

    // Always decrease moves by 1 when undoing
    setMoves((prev) => Math.max(0, prev - 1));

    playSound?.("error");
  };

  const handleComplete = (success: boolean) => {
    setGameState("complete");

    // Difficulty multiplier
    const difficultyMultiplier =
      difficulty === "easy" ? 1 : difficulty === "medium" ? 1.5 : 2;

    // Stricter scoring:
    // Success: Base 500 + Efficiency bonus (up to 400) + Time bonus (up to 100)
    // Failed: Only partial credit based on progress (max 200)
    let score = 0;

    if (success) {
      // Base score for completion
      score = 500 * difficultyMultiplier;

      // Efficiency bonus - heavily penalize extra moves
      // Perfect (minMoves) = 400 bonus, every extra move loses 20 points
      const extraMoves = Math.max(0, moves - minMoves);
      const efficiencyBonus = Math.max(
        0,
        400 * difficultyMultiplier - extraMoves * 20
      );
      score += efficiencyBonus;

      // Time bonus - small bonus for fast completion
      const timeBonus = Math.floor(
        (timeRemaining / timeLimit) * 100 * difficultyMultiplier
      );
      score += timeBonus;
    } else {
      // Failed - only partial credit based on progress, max 200
      const progress = towers[2]?.disks.length || 0;
      score = Math.floor((progress / numDisks) * 200 * difficultyMultiplier);
    }

    score = Math.floor(score);
    playSound(success ? "success" : "error");
    onSubmit(score, moves, timeElapsed, success);
  };

  const handleReset = () => {
    setGameState("ready");
    setTowers([]);
    setSelectedTower(null);
    setMoves(0);
    setTimeElapsed(0);
    setHistory([]);
  };

  const renderDisk = (disk: Disk, isTop: boolean, towerIndex: number) => {
    const maxWidth = 220; // Max disk width in pixels
    const minWidth = 70; // Min disk width
    const width =
      minWidth + ((maxWidth - minWidth) * (disk.size - 1)) / (numDisks - 1);
    const isSelected = selectedTower === towerIndex && isTop;

    return (
      <motion.div
        key={disk.id}
        layout
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{
          scale: isSelected ? 1.1 : 1,
          opacity: 1,
          y: isSelected ? -10 : 0,
        }}
        exit={{ scale: 0.8, opacity: 0 }}
        className={cn(
          "h-11 md:h-14 lg:h-[60px] rounded-lg bg-gradient-to-r shadow-lg cursor-pointer transition-all",
          DISK_COLORS[disk.size - 1],
          isSelected && "ring-4 ring-white/50 shadow-neon-glow"
        )}
        style={{ width: `${width}px` }}
      />
    );
  };

  const renderTower = (tower: Tower, index: number) => {
    const isSelected = selectedTower === index;
    const canReceive = selectedTower !== null && selectedTower !== index;
    const towerLabels = ["Source", "Auxiliary", "Target"];

    return (
      <motion.div
        key={tower.id}
        className={cn(
          "flex flex-col items-center cursor-pointer p-4 rounded-xl transition-all",
          isSelected && "bg-neon-cyan/10 ring-2 ring-neon-cyan",
          canReceive && "bg-neon-green/5 hover:bg-neon-green/10"
        )}
        onClick={() => handleTowerClick(index)}
        whileHover={{ scale: 1.02 }}
      >
        {/* Tower label */}
        <div
          className={cn(
            "text-sm font-bold mb-3 px-3 py-1 rounded-full",
            index === 0 && "text-neon-cyan bg-neon-cyan/10",
            index === 1 && "text-neon-yellow bg-neon-yellow/10",
            index === 2 && "text-neon-green bg-neon-green/10"
          )}
        >
          {towerLabels[index]}
        </div>

        {/* Tower structure */}
        <div className="relative flex flex-col items-center justify-end h-80 md:h-96 lg:h-[420px] w-56 md:w-64 lg:w-72">
          {/* Pole */}
          <div className="absolute bottom-0 w-4 h-72 md:h-80 lg:h-96 bg-gradient-to-t from-gray-700 to-gray-500 rounded-t-full" />

          {/* Base */}
          <div className="absolute bottom-0 w-52 md:w-60 lg:w-68 h-4 bg-gradient-to-r from-gray-700 via-gray-600 to-gray-700 rounded-lg" />

          {/* Disks */}
          <div className="absolute bottom-4 flex flex-col-reverse items-center gap-1">
            <AnimatePresence mode="popLayout">
              {tower.disks.map((disk, diskIndex) =>
                renderDisk(disk, diskIndex === tower.disks.length - 1, index)
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Click hint */}
        {tower.disks.length > 0 && !isSelected && (
          <div className="text-xs text-foreground/40 mt-2">
            Click to pick up
          </div>
        )}
        {isSelected && (
          <div className="text-xs text-neon-cyan mt-2">Select destination</div>
        )}
      </motion.div>
    );
  };

  return (
    <div className="h-full flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex-1 min-w-0">
          <h2 className="text-2xl font-bold text-neon-yellow font-[family-name:var(--font-orbitron)]">
            Tower of Hanoi
          </h2>
          <p className="text-sm text-foreground/60 mt-1">
            {numDisks} Disks • Minimum moves: {minMoves}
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
            <div className="text-sm text-foreground/50 mb-1">Moves</div>
            <div className="text-3xl font-bold text-neon-cyan">{moves}</div>
          </NeonCard>
          <NeonCard className="p-4 text-center">
            <div className="text-sm text-foreground/50 mb-1">Minimum</div>
            <div className="text-3xl font-bold text-neon-green">{minMoves}</div>
          </NeonCard>
          <NeonCard className="p-4 text-center">
            <div className="text-sm text-foreground/50 mb-1">Efficiency</div>
            <div className="text-3xl font-bold text-neon-yellow">
              {moves > 0 ? Math.round((minMoves / moves) * 100) : 100}%
            </div>
          </NeonCard>
          <NeonCard className="p-4 text-center">
            <div className="text-sm text-foreground/50 mb-1">Progress</div>
            <div className="text-3xl font-bold text-neon-purple">
              {towers[2]?.disks.length || 0}/{numDisks}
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
            className="text-center max-w-2xl"
          >
            <Layers className="w-24 h-24 text-neon-yellow mx-auto mb-6" />
            <h3 className="text-3xl font-bold text-neon-yellow mb-4">
              Tower of Hanoi
            </h3>
            <p className="text-foreground/60 mb-4">
              Move all {numDisks} disks from the Source tower to the Target
              tower.
            </p>

            <NeonCard className="p-6 mb-8 text-left">
              <h4 className="text-lg font-bold text-neon-cyan mb-3 flex items-center gap-2">
                <Info className="w-5 h-5" />
                Rules
              </h4>
              <ul className="space-y-2 text-foreground/70">
                <li className="flex items-start gap-2">
                  <span className="text-neon-green">✓</span>
                  Only one disk can be moved at a time
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-neon-green">✓</span>A disk can only be
                  placed on top of a larger disk or an empty tower
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-neon-green">✓</span>
                  Only the top disk of a tower can be moved
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-neon-cyan">★</span>
                  Minimum moves needed:{" "}
                  <span className="text-neon-yellow font-bold">
                    {minMoves}
                  </span>{" "}
                  (2^n - 1)
                </li>
              </ul>
            </NeonCard>

            <NeonButton variant="primary" size="lg" onClick={handleStart}>
              <Play className="w-6 h-6 mr-2" />
              Start Challenge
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
              {towers[2]?.disks.length === numDisks
                ? "Tower Complete!"
                : "Time's Up!"}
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
              <NeonCard variant="green" className="p-4">
                <Target className="w-8 h-8 text-neon-green mx-auto mb-2" />
                <div className="text-3xl font-bold">{moves}</div>
                <div className="text-xs text-foreground/50">
                  Moves (Min: {minMoves})
                </div>
              </NeonCard>
              <NeonCard variant="purple" className="p-4">
                <Zap className="w-8 h-8 text-neon-purple mx-auto mb-2" />
                <div className="text-3xl font-bold">
                  {moves > 0 ? Math.round((minMoves / moves) * 100) : 100}%
                </div>
                <div className="text-xs text-foreground/50">Efficiency</div>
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
          <div className="flex flex-col items-center gap-6">
            {/* Towers */}
            <div className="flex gap-4 md:gap-8 items-end">
              {towers.map((tower, index) => (
                <React.Fragment key={tower.id}>
                  {renderTower(tower, index)}
                  {index < 2 && (
                    <ArrowRight className="w-8 h-8 text-foreground/20 self-center" />
                  )}
                </React.Fragment>
              ))}
            </div>

            {/* Controls */}
            <div className="flex gap-4">
              <NeonButton
                variant="outline"
                onClick={handleUndo}
                disabled={history.length === 0}
              >
                <Undo className="w-5 h-5 mr-2" />
                Undo
              </NeonButton>
              <NeonButton
                variant="outline"
                onClick={() => setShowHint(!showHint)}
              >
                <Info className="w-5 h-5 mr-2" />
                {showHint ? "Hide" : "Show"} Hint
              </NeonButton>
            </div>

            {/* Hint */}
            <AnimatePresence>
              {showHint && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 20 }}
                >
                  <NeonCard className="p-4 max-w-md">
                    <p className="text-sm text-foreground/70">
                      <span className="text-neon-yellow font-bold">Hint:</span>{" "}
                      For {numDisks} disks, recursively move the top{" "}
                      {numDisks - 1} disks to the auxiliary tower, then move the
                      largest disk to the target, and finally move the{" "}
                      {numDisks - 1} disks from auxiliary to target.
                    </p>
                  </NeonCard>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
}

export default HanoiEngine;
