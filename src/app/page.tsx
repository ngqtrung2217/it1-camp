"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Monitor,
  Shield,
  Gamepad2,
  Zap,
  ChevronRight,
  Terminal,
  Cpu,
  Trophy,
} from "lucide-react";
import {
  NeonCard,
  NeonButton,
  GlitchText,
  TypewriterText,
} from "@/components/ui";
import { TeamService } from "@/lib/supabase-service";
import type { Team } from "@/types/database";

export default function HomePage() {
  const [showContent, setShowContent] = React.useState(false);
  const [leaderboard, setLeaderboard] = useState<
    Array<Team & { rank: number }>
  >([]);
  const [loadingLeaderboard, setLoadingLeaderboard] = useState(true);

  React.useEffect(() => {
    const timer = setTimeout(() => setShowContent(true), 500);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const loadLeaderboard = async () => {
      try {
        const teams = await TeamService.getAll();
        const sorted = teams
          .sort((a, b) => (b.total_score || 0) - (a.total_score || 0))
          .slice(0, 5)
          .map((team, index) => ({
            ...team,
            rank: index + 1,
          }));
        setLeaderboard(sorted);
      } catch (error) {
        console.error("Failed to load leaderboard:", error);
      } finally {
        setLoadingLeaderboard(false);
      }
    };

    loadLeaderboard();
    const interval = setInterval(loadLeaderboard, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-4 md:p-8">
      {/* Background Effects */}
      <div className="fixed inset-0 pointer-events-none">
        {/* Grid lines */}
        <div className="absolute inset-0 grid-background opacity-50" />

        {/* Radial gradient */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_rgba(0,229,255,0.1)_0%,_transparent_70%)]" />
      </div>

      {/* Main Content */}
      <div className="relative z-10 max-w-4xl w-full space-y-12">
        {/* Logo & Title */}
        <motion.div
          initial={{ opacity: 0, y: -30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="text-center"
        >
          {/* Terminal-style header */}
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-neon-cyan/30 bg-neon-cyan/5 mb-6">
            <Terminal className="w-4 h-4 text-neon-cyan" />
            <span className="text-xs text-neon-cyan font-mono">
              SYSTEM v1.0.0 INITIALIZED
            </span>
          </div>

          {/* Main Title */}
          <GlitchText
            text="IT1-CAMP"
            as="h1"
            className="text-6xl md:text-8xl text-neon-cyan mb-4"
            glitchOnHover
          />

          {/* Subtitle with typewriter effect */}
          <div className="h-8 flex items-center justify-center">
            {showContent && (
              <TypewriterText
                text="CENTRALIZED GAME STATION CONTROL"
                className="text-lg text-foreground/60 tracking-[0.3em]"
                speed={40}
              />
            )}
          </div>
        </motion.div>

        {/* Entry Points */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: showContent ? 1 : 0, y: showContent ? 0 : 30 }}
          transition={{ duration: 0.8, delay: 0.5 }}
          className="grid md:grid-cols-2 gap-6"
        >
          {/* Admin Entry */}
          <Link href="/admin" className="block">
            <NeonCard
              variant="cyan"
              hover
              className="p-8 h-full group cursor-pointer"
            >
              <div className="flex items-start gap-4 mb-6">
                <div className="p-3 rounded-lg bg-neon-cyan/10 border border-neon-cyan/30 group-hover:bg-neon-cyan/20 transition-colors">
                  <Shield className="w-8 h-8 text-neon-cyan" />
                </div>
                <div className="flex-1">
                  <h2 className="text-2xl font-bold text-neon-cyan font-[family-name:var(--font-orbitron)] mb-2">
                    ADMIN
                  </h2>
                  <p className="text-foreground/50 text-sm">Command Center</p>
                </div>
                <motion.div className="text-neon-cyan" whileHover={{ x: 4 }}>
                  <ChevronRight className="w-6 h-6" />
                </motion.div>
              </div>

              <ul className="space-y-2 text-sm text-foreground/60">
                <li className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-neon-cyan" />
                  Master Control Panel
                </li>
                <li className="flex items-center gap-2">
                  <Monitor className="w-4 h-4 text-neon-cyan" />
                  Device Management
                </li>
                <li className="flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-neon-cyan" />
                  Live Monitoring
                </li>
              </ul>
            </NeonCard>
          </Link>

          {/* Station Entry */}
          <Link href="/station" className="block">
            <NeonCard
              variant="green"
              hover
              className="p-8 h-full group cursor-pointer"
            >
              <div className="flex items-start gap-4 mb-6">
                <div className="p-3 rounded-lg bg-neon-green/10 border border-neon-green/30 group-hover:bg-neon-green/20 transition-colors">
                  <Gamepad2 className="w-8 h-8 text-neon-green" />
                </div>
                <div className="flex-1">
                  <h2 className="text-2xl font-bold text-neon-green font-[family-name:var(--font-orbitron)] mb-2">
                    STATION
                  </h2>
                  <p className="text-foreground/50 text-sm">Player Terminal</p>
                </div>
                <motion.div className="text-neon-green" whileHover={{ x: 4 }}>
                  <ChevronRight className="w-6 h-6" />
                </motion.div>
              </div>

              <ul className="space-y-2 text-sm text-foreground/60">
                <li className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-neon-green" />
                  Team Registration
                </li>
                <li className="flex items-center gap-2">
                  <Gamepad2 className="w-4 h-4 text-neon-green" />
                  Game Challenges
                </li>
                <li className="flex items-center gap-2">
                  <Monitor className="w-4 h-4 text-neon-green" />
                  Live Scoring
                </li>
              </ul>
            </NeonCard>
          </Link>
        </motion.div>

        {/* System Status */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: showContent ? 1 : 0 }}
          transition={{ delay: 1 }}
          className="flex items-center justify-center gap-8 text-xs text-foreground/40"
        >
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-neon-green animate-pulse" />
            System Online
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-neon-cyan" />
            Server Connected
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-neon-yellow" />
            Awaiting Players
          </div>
        </motion.div>

        {/* Live Leaderboard Preview */}
        {!loadingLeaderboard && leaderboard.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: showContent ? 1 : 0, y: showContent ? 0 : 30 }}
            transition={{ duration: 0.8, delay: 1 }}
            className="pt-8 border-t border-neon-cyan/20"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <Trophy className="w-5 h-5 text-neon-cyan" />
                <h2 className="text-xl font-bold text-neon-cyan font-[family-name:var(--font-orbitron)]">
                  LIVE RANKINGS
                </h2>
              </div>
              <Link
                href="/leaderboard"
                className="flex items-center gap-1 text-neon-cyan/60 hover:text-neon-cyan transition-colors text-sm"
              >
                <span>View All</span>
                <ChevronRight className="w-4 h-4" />
              </Link>
            </div>

            {/* Compact Leaderboard List */}
            <div className="space-y-2">
              {leaderboard.map((team, index) => (
                <motion.div
                  key={team.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 1.2 + index * 0.1 }}
                  className={`flex items-center gap-4 p-3 rounded-lg border transition-colors ${
                    team.rank === 1
                      ? "bg-yellow-500/10 border-yellow-500/30"
                      : team.rank === 2
                      ? "bg-gray-400/10 border-gray-400/30"
                      : team.rank === 3
                      ? "bg-amber-600/10 border-amber-600/30"
                      : "bg-background-secondary/50 border-border/50"
                  }`}
                >
                  {/* Rank */}
                  <div className="w-8 h-8 flex items-center justify-center">
                    {team.rank === 1 ? (
                      <span className="text-xl">🥇</span>
                    ) : team.rank === 2 ? (
                      <span className="text-xl">🥈</span>
                    ) : team.rank === 3 ? (
                      <span className="text-xl">🥉</span>
                    ) : (
                      <span className="text-lg font-bold text-foreground/50">
                        #{team.rank}
                      </span>
                    )}
                  </div>

                  {/* Team Name */}
                  <div className="flex-1 min-w-0">
                    <p
                      className={`font-medium truncate ${
                        team.rank === 1
                          ? "text-yellow-400"
                          : team.rank === 2
                          ? "text-gray-300"
                          : team.rank === 3
                          ? "text-amber-500"
                          : "text-foreground/80"
                      }`}
                    >
                      {team.name}
                    </p>
                  </div>

                  {/* Score */}
                  <div className="text-right">
                    <p
                      className={`text-lg font-bold ${
                        team.rank === 1
                          ? "text-yellow-400"
                          : team.rank === 2
                          ? "text-gray-300"
                          : team.rank === 3
                          ? "text-amber-500"
                          : "text-neon-cyan"
                      }`}
                    >
                      {team.total_score || 0}
                    </p>
                    <p className="text-xs text-foreground/40">pts</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </div>

      {/* Decorative corner elements */}
      <div className="fixed top-4 left-4 w-12 h-12 border-l-2 border-t-2 border-neon-cyan/30" />
      <div className="fixed top-4 right-4 w-12 h-12 border-r-2 border-t-2 border-neon-cyan/30" />
      <div className="fixed bottom-4 left-4 w-12 h-12 border-l-2 border-b-2 border-neon-cyan/30" />
      <div className="fixed bottom-4 right-4 w-12 h-12 border-r-2 border-b-2 border-neon-cyan/30" />
    </main>
  );
}
