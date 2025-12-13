"use client";

import { motion } from "framer-motion";
import { Box, Zap, Target, TrendingUp, Brain } from "lucide-react";
import { NeonCard } from "@/components/ui";

export default function HanoiStationPage() {
  return (
    <div className="container mx-auto px-6 py-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-4xl mx-auto"
      >
        {/* Hero */}
        <div className="text-center mb-12">
          <Box className="w-24 h-24 text-neon-purple mx-auto mb-6" />
          <h1 className="text-4xl font-bold mb-4 text-neon-purple font-[family-name:var(--font-orbitron)]">
            Tower of Hanoi
          </h1>
          <p className="text-xl text-foreground/60">
            Master the classic mathematical puzzle
          </p>
        </div>

        {/* Features */}
        <div className="grid md:grid-cols-3 gap-6 mb-12">
          <NeonCard variant="purple" className="p-6 text-center">
            <Target className="w-12 h-12 text-neon-purple mx-auto mb-4" />
            <h3 className="text-lg font-bold mb-2">Variable Difficulty</h3>
            <p className="text-sm text-foreground/60">
              Challenge yourself with 3 to 7 disks for increasing complexity
            </p>
          </NeonCard>

          <NeonCard variant="cyan" className="p-6 text-center">
            <Brain className="w-12 h-12 text-neon-cyan mx-auto mb-4" />
            <h3 className="text-lg font-bold mb-2">Strategic Thinking</h3>
            <p className="text-sm text-foreground/60">
              Plan your moves to achieve optimal solutions
            </p>
          </NeonCard>

          <NeonCard variant="green" className="p-6 text-center">
            <TrendingUp className="w-12 h-12 text-neon-green mx-auto mb-4" />
            <h3 className="text-lg font-bold mb-2">Efficiency Scoring</h3>
            <p className="text-sm text-foreground/60">
              Bonus points for solving with minimum moves
            </p>
          </NeonCard>
        </div>

        {/* How to play */}
        <NeonCard className="p-8">
          <h2 className="text-2xl font-bold mb-6 text-neon-purple">
            How to Play
          </h2>
          <div className="space-y-4 text-foreground/80">
            <div className="flex gap-4">
              <div className="flex-shrink-0 w-10 h-10 rounded-full bg-neon-purple/20 flex items-center justify-center text-neon-purple font-bold text-lg">
                1
              </div>
              <div>
                <h3 className="font-bold text-white mb-1">Move All Disks</h3>
                <p className="text-foreground/60">
                  Transfer all disks from the left peg to the right peg
                </p>
              </div>
            </div>

            <div className="flex gap-4">
              <div className="flex-shrink-0 w-10 h-10 rounded-full bg-neon-cyan/20 flex items-center justify-center text-neon-cyan font-bold text-lg">
                2
              </div>
              <div>
                <h3 className="font-bold text-white mb-1">
                  One Disk at a Time
                </h3>
                <p className="text-foreground/60">
                  Only move one disk per turn by clicking on pegs
                </p>
              </div>
            </div>

            <div className="flex gap-4">
              <div className="flex-shrink-0 w-10 h-10 rounded-full bg-neon-green/20 flex items-center justify-center text-neon-green font-bold text-lg">
                3
              </div>
              <div>
                <h3 className="font-bold text-white mb-1">Size Rule</h3>
                <p className="text-foreground/60">
                  A larger disk cannot be placed on top of a smaller disk
                </p>
              </div>
            </div>

            <div className="flex gap-4">
              <div className="flex-shrink-0 w-10 h-10 rounded-full bg-neon-yellow/20 flex items-center justify-center text-neon-yellow font-bold text-lg">
                4
              </div>
              <div>
                <h3 className="font-bold text-white mb-1">Minimize Moves</h3>
                <p className="text-foreground/60">
                  The minimum moves required is 2ⁿ - 1, where n is the number of
                  disks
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
            <li>• For 3 disks, the minimum is 7 moves (2³ - 1)</li>
            <li>• Always move the smallest disk first and last</li>
            <li>
              • The smallest disk always moves in the same direction
              (cyclically)
            </li>
            <li>
              • Think recursively: solve n-1 disks, move largest, then solve n-1
              again
            </li>
            <li>• Practice with fewer disks to understand the pattern</li>
          </ul>
        </NeonCard>

        {/* Math formula */}
        <NeonCard variant="purple" className="mt-6 p-6">
          <h3 className="text-lg font-bold mb-3 text-neon-purple">
            🧮 Mathematical Formula
          </h3>
          <div className="text-center py-4">
            <p className="text-3xl font-mono text-neon-cyan mb-2">
              T(n) = 2ⁿ - 1
            </p>
            <p className="text-sm text-foreground/60">
              Where T(n) is the minimum number of moves and n is the number of
              disks
            </p>
          </div>
          <div className="grid grid-cols-5 gap-2 mt-4 text-center text-sm">
            <div className="bg-background/50 rounded p-2">
              <div className="font-bold text-neon-purple">3 disks</div>
              <div className="text-foreground/60">7 moves</div>
            </div>
            <div className="bg-background/50 rounded p-2">
              <div className="font-bold text-neon-purple">4 disks</div>
              <div className="text-foreground/60">15 moves</div>
            </div>
            <div className="bg-background/50 rounded p-2">
              <div className="font-bold text-neon-purple">5 disks</div>
              <div className="text-foreground/60">31 moves</div>
            </div>
            <div className="bg-background/50 rounded p-2">
              <div className="font-bold text-neon-purple">6 disks</div>
              <div className="text-foreground/60">63 moves</div>
            </div>
            <div className="bg-background/50 rounded p-2">
              <div className="font-bold text-neon-purple">7 disks</div>
              <div className="text-foreground/60">127 moves</div>
            </div>
          </div>
        </NeonCard>
      </motion.div>
    </div>
  );
}
