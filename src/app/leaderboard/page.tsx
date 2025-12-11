"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Trophy, Zap, Code, Palette, Grid3x3 } from "lucide-react";
import { GlitchText } from "@/components/ui";
import { PodiumCard, RankCard } from "@/components/leaderboard";
import { TeamService, EventSettingsService } from "@/lib/supabase-service";
import type { Team, EventSettings } from "@/types/database";

type LeaderboardType = "overall" | "code" | "draw" | "rubik";

interface LeaderboardEntry extends Team {
  rank: number;
  previousRank?: number;
  rankChange?: number;
}

// Confetti component
const Confetti = ({ x, y, color }: { x: number; y: number; color: string }) => {
  return (
    <motion.div
      initial={{ opacity: 1, x, y, scale: 1 }}
      animate={{
        opacity: 0,
        x: x + (Math.random() - 0.5) * 200,
        y: y + Math.random() * 300,
        scale: 0,
        rotate: Math.random() * 360,
      }}
      transition={{ duration: 1.5, ease: "easeOut" }}
      className="absolute pointer-events-none z-50"
      style={{
        width: 8,
        height: 8,
        backgroundColor: color,
        borderRadius: "50%",
      }}
    />
  );
};

export default function LiveLeaderboardPage() {
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [settings, setSettings] = useState<EventSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());
  const [activeTab, setActiveTab] = useState<LeaderboardType>("overall");
  const [confetti, setConfetti] = useState<Array<{ id: number; x: number; y: number; color: string }>>([]);
  const confettiIdRef = useRef(0);
  const previousRanksRef = useRef<Map<string, number>>(new Map());

  const triggerConfetti = (x: number, y: number) => {
    const colors = ["#00E5FF", "#39FF14", "#BF00FF", "#FFD700", "#FF073A"];
    const newConfetti = Array.from({ length: 30 }, () => ({
      id: confettiIdRef.current++,
      x,
      y,
      color: colors[Math.floor(Math.random() * colors.length)],
    }));
    setConfetti((prev) => [...prev, ...newConfetti]);
    setTimeout(() => {
      setConfetti((prev) => prev.filter((c) => !newConfetti.find((nc) => nc.id === c.id)));
    }, 2000);
  };

  const loadData = useCallback(async () => {
    try {
      const [teams, settingsData] = await Promise.all([
        TeamService.getAll(),
        EventSettingsService.get(),
      ]);

      const sorted = teams
        .sort((a, b) => (b.total_score || 0) - (a.total_score || 0))
        .map((team, index) => {
          const currentRank = index + 1;
          const previousRank = previousRanksRef.current.get(team.id);
          const rankChange = previousRank ? previousRank - currentRank : 0;

          if (rankChange > 0 && currentRank <= 3 && previousRank && previousRank > 3) {
            setTimeout(() => triggerConfetti(window.innerWidth / 2, 100), 500);
          }

          previousRanksRef.current.set(team.id, currentRank);

          return {
            ...team,
            rank: currentRank,
            previousRank,
            rankChange,
          };
        });

      setLeaderboard(sorted);
      setSettings(settingsData);
      setLastUpdate(new Date());
    } catch (error) {
      console.error("Failed to load leaderboard:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 3000);

    const unsubscribe = TeamService.subscribeToAll((teams) => {
      const sorted = teams
        .sort((a, b) => (b.total_score || 0) - (a.total_score || 0))
        .map((team, index) => {
          const currentRank = index + 1;
          const previousRank = previousRanksRef.current.get(team.id);
          const rankChange = previousRank ? previousRank - currentRank : 0;

          if (rankChange > 0 && currentRank <= 3 && previousRank && previousRank > 3) {
            setTimeout(() => triggerConfetti(window.innerWidth / 2, 100), 300);
          }

          previousRanksRef.current.set(team.id, currentRank);

          return {
            ...team,
            rank: currentRank,
            previousRank,
            rankChange,
          };
        });
      setLeaderboard(sorted);
      setLastUpdate(new Date());
    });

    return () => {
      clearInterval(interval);
      unsubscribe();
    };
  }, [loadData]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-neon-cyan/30 border-t-neon-cyan rounded-full animate-spin mx-auto mb-4" />
          <p className="text-foreground/50 text-xl">Loading leaderboard...</p>
        </div>
      </div>
    );
  }

  const topThree = leaderboard.slice(0, 3);
  const rest = leaderboard.slice(3);

  const tabs: Array<{ id: LeaderboardType; label: string; icon: React.ReactNode }> = [
    { id: "overall", label: "Overall", icon: <Trophy className="w-5 h-5" /> },
    { id: "code", label: "Code", icon: <Code className="w-5 h-5" /> },
    { id: "draw", label: "Draw", icon: <Palette className="w-5 h-5" /> },
    { id: "rubik", label: "Rubik", icon: <Grid3x3 className="w-5 h-5" /> },
  ];

  return (
    <div className="min-h-screen bg-background p-4 sm:p-6 lg:p-10 relative overflow-hidden">
      {/* Confetti Layer */}
      <div className="fixed inset-0 pointer-events-none z-50">
        <AnimatePresence>
          {confetti.map((c) => (
            <Confetti key={c.id} x={c.x} y={c.y} color={c.color} />
          ))}
        </AnimatePresence>
      </div>

      {/* Background Effects */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <motion.div
          animate={{ scale: [1, 1.2, 1], opacity: [0.05, 0.08, 0.05] }}
          transition={{ duration: 8, repeat: Infinity }}
          className="absolute top-0 left-1/4 w-96 h-96 bg-neon-cyan rounded-full blur-[100px]"
        />
        <motion.div
          animate={{ scale: [1, 1.3, 1], opacity: [0.05, 0.08, 0.05] }}
          transition={{ duration: 10, repeat: Infinity, delay: 2 }}
          className="absolute bottom-0 right-1/4 w-96 h-96 bg-neon-purple rounded-full blur-[100px]"
        />
        <motion.div
          animate={{ scale: [1, 1.1, 1], opacity: [0.03, 0.06, 0.03] }}
          transition={{ duration: 12, repeat: Infinity, delay: 4 }}
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-neon-green rounded-full blur-[150px]"
        />
      </div>

      <div className="relative max-w-6xl mx-auto z-10">
        {/* Header */}
        <div className="text-center mb-8">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-3 mb-4"
          >
            <Trophy className="w-10 h-10 sm:w-12 sm:h-12 text-neon-cyan" />
            <GlitchText
              text={settings?.event_name || "IT1-CAMP"}
              as="h1"
              className="text-4xl sm:text-5xl lg:text-6xl text-neon-cyan"
            />
          </motion.div>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-xl sm:text-2xl text-foreground/50 font-light"
          >
            LIVE LEADERBOARD
          </motion.p>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="flex items-center justify-center gap-2 mt-4 text-xs sm:text-sm text-foreground/30"
          >
            <Zap className="w-4 h-4" />
            <span>Auto-updating • Last: {lastUpdate.toLocaleTimeString()}</span>
          </motion.div>
        </div>

        {/* Category Tabs */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="flex flex-wrap justify-center gap-2 mb-10"
        >
          {tabs.map((tab) => (
            <motion.button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className={`flex items-center gap-2 px-4 sm:px-6 py-2 sm:py-3 rounded-xl font-medium transition-all text-sm sm:text-base ${
                activeTab === tab.id
                  ? "bg-neon-cyan/20 border-2 border-neon-cyan text-neon-cyan shadow-[0_0_20px_rgba(0,229,255,0.3)]"
                  : "bg-background-secondary/50 border border-border text-foreground/50 hover:text-foreground/80 hover:border-neon-cyan/20"
              }`}
            >
              {tab.icon}
              <span className="hidden sm:inline">{tab.label}</span>
            </motion.button>
          ))}
        </motion.div>

        {/* Top 3 Podium */}
        {topThree.length > 0 && (
          <div className="flex justify-center items-end gap-4 sm:gap-8 mb-10 sm:mb-12 max-w-5xl mx-auto">
            <div className="flex-1 max-w-xs">
              {topThree[1] ? (
                <PodiumCard
                  rank={2}
                  name={topThree[1].name}
                  score={topThree[1].total_score || 0}
                  rankChange={topThree[1].rankChange}
                  delay={0.4}
                />
              ) : (
                <div />
              )}
            </div>

            <div className="flex-1 max-w-xs">
              {topThree[0] && (
                <PodiumCard
                  rank={1}
                  name={topThree[0].name}
                  score={topThree[0].total_score || 0}
                  rankChange={topThree[0].rankChange}
                  delay={0.2}
                />
              )}
            </div>

            <div className="flex-1 max-w-xs">
              {topThree[2] ? (
                <PodiumCard
                  rank={3}
                  name={topThree[2].name}
                  score={topThree[2].total_score || 0}
                  rankChange={topThree[2].rankChange}
                  delay={0.6}
                />
              ) : (
                <div />
              )}
            </div>
          </div>
        )}

        {/* Rest of Rankings */}
        {rest.length > 0 && (
          <div className="space-y-3 max-w-4xl mx-auto">
            <AnimatePresence mode="popLayout">
              {rest.map((team, index) => (
                <RankCard
                  key={team.id}
                  rank={team.rank}
                  name={team.name}
                  score={team.total_score || 0}
                  memberCount={team.members?.length || 0}
                  rankChange={team.rankChange}
                  index={index}
                />
              ))}
            </AnimatePresence>
          </div>
        )}

        {/* Empty State */}
        {leaderboard.length === 0 && (
          <div className="text-center py-20">
            <Trophy className="w-24 h-24 mx-auto text-foreground/10 mb-6" />
            <p className="text-2xl text-foreground/30">No teams yet</p>
            <p className="text-foreground/20 mt-2">Waiting for participants...</p>
          </div>
        )}

        {/* Stats Footer */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
          className="mt-12 flex flex-wrap justify-center gap-8 text-foreground/30"
        >
          <div className="text-center">
            <p className="text-2xl sm:text-3xl font-bold text-neon-cyan">{leaderboard.length}</p>
            <p className="text-xs sm:text-sm">Teams</p>
          </div>
          <div className="text-center">
            <p className="text-2xl sm:text-3xl font-bold text-neon-green">
              {leaderboard.reduce((sum, t) => sum + (t.total_score || 0), 0)}
            </p>
            <p className="text-xs sm:text-sm">Total Points</p>
          </div>
          <div className="text-center">
            <p className="text-2xl sm:text-3xl font-bold text-neon-purple">
              {Math.max(...leaderboard.map((t) => t.total_score || 0), 0)}
            </p>
            <p className="text-xs sm:text-sm">Highest</p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
