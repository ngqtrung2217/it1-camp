"use client";

import { Palette } from "lucide-react";
import { TaskSelector } from "@/components/games/TaskSelector";

export default function DrawTaskSelectionPage() {
  return (
    <TaskSelector
      gameType="draw"
      title="DRAW MASTER"
      subtitle="Express your creativity with AI-powered drawing challenges. Draw the given prompt and let AI judge your artwork."
      icon={<Palette className="w-16 h-16 text-neon-purple" />}
      accentColor="from-neon-purple to-neon-pink"
      gradientFrom="from-neon-purple/10"
      gradientTo="to-neon-pink/5"
    />
  );
}
