"use client";

import { Keyboard } from "lucide-react";
import { TaskSelector } from "@/components/games/TaskSelector";

export default function TypingTaskSelectionPage() {
  return (
    <TaskSelector
      gameType="typing"
      title="TYPING SPEED"
      subtitle="Master your typing speed with code-focused challenges. Type fast and accurate to achieve the highest WPM score."
      icon={<Keyboard className="w-16 h-16 text-neon-yellow" />}
      accentColor="from-neon-yellow to-neon-green"
      gradientFrom="from-neon-yellow/10"
      gradientTo="to-neon-green/5"
    />
  );
}
