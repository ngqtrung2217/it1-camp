"use client";

import { motion } from "framer-motion";
import { Keyboard, Zap, Target, TrendingUp } from "lucide-react";
import { NeonCard } from "@/components/ui";

export default function TypingStationPage() {
  return (
    <div className="container mx-auto px-6 py-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-4xl mx-auto"
      >
        {/* Hero */}
        <div className="text-center mb-12">
          <Keyboard className="w-20 h-20 text-neon-yellow mx-auto mb-6" />
          <h1 className="text-4xl font-bold mb-4 text-neon-yellow font-[family-name:var(--font-orbitron)]">
            Typing Speed Challenge
          </h1>
          <p className="text-xl text-foreground/60">
            Master your coding speed with language-specific typing challenges
          </p>
        </div>

        {/* Features */}
        <div className="grid md:grid-cols-3 gap-6 mb-12">
          <NeonCard variant="cyan" className="p-6 text-center">
            <Zap className="w-10 h-10 text-neon-cyan mx-auto mb-4" />
            <h3 className="text-lg font-bold mb-2">Real-time WPM</h3>
            <p className="text-sm text-foreground/60">
              Track your words per minute as you type with instant feedback
            </p>
          </NeonCard>

          <NeonCard variant="green" className="p-6 text-center">
            <Target className="w-10 h-10 text-neon-green mx-auto mb-4" />
            <h3 className="text-lg font-bold mb-2">Accuracy Tracking</h3>
            <p className="text-sm text-foreground/60">
              Monitor your precision with character-by-character validation
            </p>
          </NeonCard>

          <NeonCard variant="purple" className="p-6 text-center">
            <TrendingUp className="w-10 h-10 text-neon-purple mx-auto mb-4" />
            <h3 className="text-lg font-bold mb-2">Multi-Language</h3>
            <p className="text-sm text-foreground/60">
              Practice with JavaScript, Python, Java, C++, and more
            </p>
          </NeonCard>
        </div>

        {/* How to play */}
        <NeonCard className="p-8">
          <h2 className="text-2xl font-bold mb-6 text-neon-yellow">
            How to Play
          </h2>
          <div className="space-y-4 text-foreground/80">
            <div className="flex gap-4">
              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-neon-cyan/20 flex items-center justify-center text-neon-cyan font-bold">
                1
              </div>
              <div>
                <h3 className="font-bold text-white mb-1">
                  Select a Challenge
                </h3>
                <p className="text-sm text-foreground/60">
                  Choose from various programming languages and difficulty
                  levels
                </p>
              </div>
            </div>

            <div className="flex gap-4">
              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-neon-green/20 flex items-center justify-center text-neon-green font-bold">
                2
              </div>
              <div>
                <h3 className="font-bold text-white mb-1">Type the Code</h3>
                <p className="text-sm text-foreground/60">
                  Type the displayed code snippet as accurately as possible.
                  Green = correct, Red = error
                </p>
              </div>
            </div>

            <div className="flex gap-4">
              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-neon-purple/20 flex items-center justify-center text-neon-purple font-bold">
                3
              </div>
              <div>
                <h3 className="font-bold text-white mb-1">Track Your Stats</h3>
                <p className="text-sm text-foreground/60">
                  Monitor WPM, accuracy, and progress in real-time to improve
                  your skills
                </p>
              </div>
            </div>

            <div className="flex gap-4">
              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-neon-yellow/20 flex items-center justify-center text-neon-yellow font-bold">
                4
              </div>
              <div>
                <h3 className="font-bold text-white mb-1">Complete & Score</h3>
                <p className="text-sm text-foreground/60">
                  Finish before time runs out to submit your score and see
                  detailed statistics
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
            <li>• Focus on accuracy first - speed will come naturally</li>
            <li>• Use proper finger positioning on the home row keys</li>
            <li>• Don't look at the keyboard - train your muscle memory</li>
            <li>• Take breaks between sessions to avoid fatigue</li>
            <li>• Practice with code snippets in your primary language</li>
          </ul>
        </NeonCard>
      </motion.div>
    </div>
  );
}
