"use client";

import { Code } from "lucide-react";
import { TaskSelector } from "@/components/games/TaskSelector";

export default function CodeTaskSelectionPage() {
  return (
    <TaskSelector
      gameType="code"
      title="CODE CHALLENGE"
      subtitle="Test your programming skills by solving algorithmic problems. Write clean, efficient code to pass all test cases."
      icon={<Code className="w-16 h-16 text-neon-cyan" />}
      accentColor="from-neon-cyan to-neon-blue"
      gradientFrom="from-neon-cyan/10"
      gradientTo="to-neon-blue/5"
    />
  );
}
