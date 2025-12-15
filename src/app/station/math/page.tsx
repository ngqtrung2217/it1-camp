"use client";

import { Calculator } from "lucide-react";
import { TaskSelector } from "@/components/games/TaskSelector";

export default function MathTaskSelectionPage() {
  return (
    <TaskSelector
      gameType="math"
      title="MATH ENGINE"
      subtitle="Challenge your mental calculation skills. Solve complex math problems under time pressure."
      icon={<Calculator className="w-16 h-16 text-neon-yellow" />}
      accentColor="from-neon-yellow to-neon-orange"
      gradientFrom="from-neon-yellow/10"
      gradientTo="to-neon-orange/5"
    />
  );
}
