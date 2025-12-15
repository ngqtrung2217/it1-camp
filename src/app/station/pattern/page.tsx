"use client";

import { Grid3X3 } from "lucide-react";
import { TaskSelector } from "@/components/games/TaskSelector";

export default function PatternTaskSelectionPage() {
  return (
    <TaskSelector
      gameType="pattern"
      title="PATTERN MATCH"
      subtitle="Test your visual memory and pattern recognition. Memorize complex patterns and recreate them perfectly."
      icon={<Grid3X3 className="w-16 h-16 text-neon-green" />}
      accentColor="from-neon-green to-neon-cyan"
      gradientFrom="from-neon-green/10"
      gradientTo="to-neon-cyan/5"
    />
  );
}
