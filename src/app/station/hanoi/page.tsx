"use client";

import { Layers } from "lucide-react";
import { TaskSelector } from "@/components/games/TaskSelector";

export default function HanoiTaskSelectionPage() {
  return (
    <TaskSelector
      gameType="hanoi"
      title="TOWER OF HANOI"
      subtitle="Solve the classic mathematical puzzle. Move all disks to the target peg using the minimum number of moves."
      icon={<Layers className="w-16 h-16 text-neon-purple" />}
      accentColor="from-neon-purple to-neon-cyan"
      gradientFrom="from-neon-purple/10"
      gradientTo="to-neon-cyan/5"
    />
  );
}
