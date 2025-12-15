"use client";

import { Box } from "lucide-react";
import { TaskSelector } from "@/components/games/TaskSelector";

export default function RubikTaskSelectionPage() {
  return (
    <TaskSelector
      gameType="rubik"
      title="RUBIK MEMORY"
      subtitle="Test your spatial memory with colorful grid patterns. Memorize the Rubik pattern and recreate it from memory."
      icon={<Box className="w-16 h-16 text-neon-orange" />}
      accentColor="from-neon-orange to-neon-yellow"
      gradientFrom="from-neon-orange/10"
      gradientTo="to-neon-yellow/5"
    />
  );
}
