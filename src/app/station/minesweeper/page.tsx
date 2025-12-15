"use client";

import { Bomb } from "lucide-react";
import { TaskSelector } from "@/components/games/TaskSelector";

export default function MinesweeperTaskSelectionPage() {
  return (
    <TaskSelector
      gameType="minesweeper"
      title="MINESWEEPER"
      subtitle="Navigate the minefield with logic and deduction. Clear all safe cells without triggering any mines."
      icon={<Bomb className="w-16 h-16 text-neon-red" />}
      accentColor="from-neon-red to-neon-orange"
      gradientFrom="from-neon-red/10"
      gradientTo="to-neon-orange/5"
    />
  );
}
