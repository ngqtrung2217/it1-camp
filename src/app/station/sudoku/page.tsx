"use client";

import { motion } from "framer-motion";
import { Grid3X3, Zap, Target, TrendingUp, Lightbulb } from "lucide-react";
import { NeonCard } from "@/components/ui";

export default function SudokuStationPage() {
  return (
    <div className="container mx-auto px-6 py-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-4xl mx-auto"
      >
        {/* Hero */}
        <div className="text-center mb-12">
          <Grid3X3 className="w-24 h-24 text-neon-cyan mx-auto mb-6" />
          <h1 className="text-4xl font-bold mb-4 text-neon-cyan font-[family-name:var(--font-orbitron)]">
            Sudoku Challenge
          </h1>
          <p className="text-xl text-foreground/60">
            Test your logic skills with classic number puzzles
          </p>
        </div>

        {/* Features */}
        <div className="grid md:grid-cols-3 gap-6 mb-12">
          <NeonCard variant="cyan" className="p-6 text-center">
            <Target className="w-12 h-12 text-neon-cyan mx-auto mb-4" />
            <h3 className="text-lg font-bold mb-2">Multiple Difficulties</h3>
            <p className="text-sm text-foreground/60">
              Choose from Easy, Medium, or Hard puzzles based on your skill
              level
            </p>
          </NeonCard>

          <NeonCard variant="green" className="p-6 text-center">
            <Lightbulb className="w-12 h-12 text-neon-green mx-auto mb-4" />
            <h3 className="text-lg font-bold mb-2">Hint System</h3>
            <p className="text-sm text-foreground/60">
              Stuck? Use hints strategically to reveal correct numbers
            </p>
          </NeonCard>

          <NeonCard variant="purple" className="p-6 text-center">
            <TrendingUp className="w-12 h-12 text-neon-purple mx-auto mb-4" />
            <h3 className="text-lg font-bold mb-2">Score Tracking</h3>
            <p className="text-sm text-foreground/60">
              Earn points based on accuracy, time, and minimal hints used
            </p>
          </NeonCard>
        </div>

        {/* How to play */}
        <NeonCard className="p-8">
          <h2 className="text-2xl font-bold mb-6 text-neon-cyan">
            How to Play
          </h2>
          <div className="space-y-4 text-foreground/80">
            <div className="flex gap-4">
              <div className="flex-shrink-0 w-10 h-10 rounded-full bg-neon-cyan/20 flex items-center justify-center text-neon-cyan font-bold text-lg">
                1
              </div>
              <div>
                <h3 className="font-bold text-white mb-1">Fill the Grid</h3>
                <p className="text-foreground/60">
                  Place numbers 1-9 in each row, column, and 3×3 box
                </p>
              </div>
            </div>

            <div className="flex gap-4">
              <div className="flex-shrink-0 w-10 h-10 rounded-full bg-neon-green/20 flex items-center justify-center text-neon-green font-bold text-lg">
                2
              </div>
              <div>
                <h3 className="font-bold text-white mb-1">No Repeats</h3>
                <p className="text-foreground/60">
                  Each number can only appear once in each row, column, and box
                </p>
              </div>
            </div>

            <div className="flex gap-4">
              <div className="flex-shrink-0 w-10 h-10 rounded-full bg-neon-purple/20 flex items-center justify-center text-neon-purple font-bold text-lg">
                3
              </div>
              <div>
                <h3 className="font-bold text-white mb-1">Use Notes</h3>
                <p className="text-foreground/60">
                  Toggle note mode to pencil in possible candidates for tricky
                  cells
                </p>
              </div>
            </div>

            <div className="flex gap-4">
              <div className="flex-shrink-0 w-10 h-10 rounded-full bg-neon-yellow/20 flex items-center justify-center text-neon-yellow font-bold text-lg">
                4
              </div>
              <div>
                <h3 className="font-bold text-white mb-1">
                  Complete Before Time
                </h3>
                <p className="text-foreground/60">
                  Solve the puzzle before the timer runs out for maximum points
                </p>
              </div>
            </div>
          </div>
        </NeonCard>

        {/* Tips */}
        <NeonCard className="mt-6 p-6">
          <h3 className="text-lg font-bold mb-3 text-neon-yellow">
            💡 Pro Tips
          </h3>
          <ul className="space-y-2 text-sm text-foreground/70">
            <li>
              • Start with rows, columns, or boxes that have the most filled
              cells
            </li>
            <li>
              • Look for "naked singles" - cells with only one possible value
            </li>
            <li>• Use the note feature to track possible candidates</li>
            <li>• Minimize hint usage for higher scores</li>
            <li>• Practice makes perfect - try different difficulty levels</li>
          </ul>
        </NeonCard>
      </motion.div>
    </div>
  );
}
