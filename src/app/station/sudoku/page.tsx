"use client";

import { Grid3X3 } from "lucide-react";
import { TaskSelector } from "@/components/games/TaskSelector";

export default function SudokuTaskSelectionPage() {
  return (
    <TaskSelector
      gameType="sudoku"
      title="SUDOKU LOGIC"
      subtitle="Challenge your logical thinking with number puzzles. Fill the grid following Sudoku rules as fast as you can."
      icon={<Grid3X3 className="w-16 h-16 text-neon-cyan" />}
      accentColor="from-neon-cyan to-neon-blue"
      gradientFrom="from-neon-cyan/10"
      gradientTo="to-neon-blue/5"
    />
  );
}
