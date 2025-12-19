"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Trophy,
  Zap,
  Code,
  Palette,
  Grid3x3,
  Keyboard,
  Calculator,
  Hash,
} from "lucide-react";
import { GlitchText } from "@/components/ui";
import { PodiumCard, RankCard } from "@/components/leaderboard";
import {
  TeamService,
  EventSettingsService,
  SessionService,
} from "@/lib/supabase-service";
import type { Team, EventSettings } from "@/types/database";

type LeaderboardType =
  | "overall"
  | "code"
  | "draw"
  | "rubik"
  | "sudoku"
  | "hanoi"
  | "typing"
  | "pattern";

interface TeamWithGameScores extends Team {
  gameScores: Record<string, number>;
}

interface LeaderboardEntry extends TeamWithGameScores {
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
  const [includeRubikInOverall, setIncludeRubikInOverall] = useState(true); // User can toggle this
  const [confetti, setConfetti] = useState<
    Array<{ id: number; x: number; y: number; color: string }>
  >([]);
  const confettiIdRef = useRef(0);
  const previousRanksRef = useRef<Map<string, number>>(new Map());
  const gameScoresRef = useRef<Map<string, Record<string, number>>>(new Map());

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
      setConfetti((prev) =>
        prev.filter((c) => !newConfetti.find((nc) => nc.id === c.id))
      );
    }, 2000);
  };

  // Get score for a team based on active tab
  const getDisplayScore = useCallback(
    (team: LeaderboardEntry) => {
      if (activeTab === "overall") {
        // If includeRubikInOverall is false, subtract rubik scores
        if (!includeRubikInOverall && team.gameScores["rubik"]) {
          return (team.total_score || 0) - team.gameScores["rubik"];
        }
        return team.total_score || 0;
      }
      return team.gameScores[activeTab] || 0;
    },
    [activeTab, includeRubikInOverall]
  );

  const loadData = useCallback(async () => {
    try {
      const [teams, settingsData, sessions] = await Promise.all([
        TeamService.getAll(),
        EventSettingsService.get(),
        SessionService.getAllWithTasks(),
      ]);

      // Calculate game scores per team - always include all games including rubik
      const teamGameScores = new Map<string, Record<string, number>>();
      for (const team of teams) {
        teamGameScores.set(team.id, {});
      }

      for (const session of sessions) {
        if (session.final_score && session.task_type) {
          const teamScores = teamGameScores.get(session.team_id) || {};
          teamScores[session.task_type] =
            (teamScores[session.task_type] || 0) + session.final_score;
          teamGameScores.set(session.team_id, teamScores);
        }
      }

      // Store for reference
      gameScoresRef.current = teamGameScores;

      const teamsWithScores: TeamWithGameScores[] = teams.map((team) => ({
        ...team,
        gameScores: teamGameScores.get(team.id) || {},
      }));

      const sorted = teamsWithScores
        .sort((a, b) => (b.total_score || 0) - (a.total_score || 0))
        .map((team, index) => {
          const currentRank = index + 1;
          const previousRank = previousRanksRef.current.get(team.id);
          const rankChange = previousRank ? previousRank - currentRank : 0;

          if (
            rankChange > 0 &&
            currentRank <= 3 &&
            previousRank &&
            previousRank > 3
          ) {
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

          if (
            rankChange > 0 &&
            currentRank <= 3 &&
            previousRank &&
            previousRank > 3
          ) {
            setTimeout(() => triggerConfetti(window.innerWidth / 2, 100), 300);
          }

          previousRanksRef.current.set(team.id, currentRank);

          return {
            ...team,
            rank: currentRank,
            previousRank,
            rankChange,
            gameScores: gameScoresRef.current.get(team.id) || {},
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

  // Sort leaderboard based on active tab
  const sortedLeaderboard = [...leaderboard]
    .sort((a, b) => {
      let scoreA, scoreB;
      if (activeTab === "overall") {
        // Apply rubik filter for overall tab
        scoreA = includeRubikInOverall
          ? a.total_score || 0
          : (a.total_score || 0) - (a.gameScores["rubik"] || 0);
        scoreB = includeRubikInOverall
          ? b.total_score || 0
          : (b.total_score || 0) - (b.gameScores["rubik"] || 0);
      } else {
        scoreA = a.gameScores[activeTab] || 0;
        scoreB = b.gameScores[activeTab] || 0;
      }
      return scoreB - scoreA;
    })
    .map((team, index) => ({
      ...team,
      rank: index + 1,
    }));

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

  const topThree = sortedLeaderboard.slice(0, 3);
  const rest = sortedLeaderboard.slice(3);

  const tabs: Array<{
    id: LeaderboardType;
    label: string;
    icon: React.ReactNode;
  }> = [
    { id: "overall", label: "Tổng", icon: <Trophy className="w-5 h-5" /> },
    { id: "code", label: "Code", icon: <Code className="w-5 h-5" /> },
    { id: "draw", label: "Vẽ", icon: <Palette className="w-5 h-5" /> },
    { id: "rubik", label: "Rubik", icon: <Grid3x3 className="w-5 h-5" /> },
    { id: "sudoku", label: "Sudoku", icon: <Calculator className="w-5 h-5" /> },
    { id: "hanoi", label: "Hanoi", icon: <Hash className="w-5 h-5" /> },
    { id: "typing", label: "Typing", icon: <Keyboard className="w-5 h-5" /> },
    { id: "pattern", label: "Pattern", icon: <Grid3x3 className="w-5 h-5" /> },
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

        {/* Rubik Toggle - Only show on Overall tab */}
        {activeTab === "overall" && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="flex justify-center mb-6"
          >
            <div className="inline-flex items-center gap-3 px-4 py-2 rounded-full bg-background-secondary/50 border border-border">
              <Grid3x3 className="w-4 h-4 text-neon-cyan" />
              <span className="text-sm text-foreground/70">Include Rubik:</span>
              <button
                onClick={() => setIncludeRubikInOverall(!includeRubikInOverall)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  includeRubikInOverall
                    ? "bg-neon-green shadow-[0_0_10px_rgba(57,255,20,0.3)]"
                    : "bg-foreground/20"
                }`}
              >
                <motion.span
                  layout
                  transition={{ type: "spring", stiffness: 500, damping: 30 }}
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    includeRubikInOverall ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </button>
            </div>
          </motion.div>
        )}

        {/* Top 3 Podium */}
        {topThree.length > 0 && (
          <div className="flex justify-center items-end gap-4 sm:gap-8 mb-10 sm:mb-12 max-w-5xl mx-auto">
            <div className="flex-1 max-w-xs">
              {topThree[1] ? (
                <PodiumCard
                  rank={2}
                  name={topThree[1].name}
                  score={getDisplayScore(topThree[1])}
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
                  score={getDisplayScore(topThree[0])}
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
                  score={getDisplayScore(topThree[2])}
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
                  score={getDisplayScore(team)}
                  memberCount={team.members?.length || 0}
                  rankChange={team.rankChange}
                  index={index}
                />
              ))}
            </AnimatePresence>
          </div>
        )}

        {/* Empty State */}
        {sortedLeaderboard.length === 0 && (
          <div className="text-center py-20">
            <Trophy className="w-24 h-24 mx-auto text-foreground/10 mb-6" />
            <p className="text-2xl text-foreground/30">Chưa có đội nào</p>
            <p className="text-foreground/20 mt-2">
              Đang chờ người tham gia...
            </p>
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
            <p className="text-2xl sm:text-3xl font-bold text-neon-cyan">
              {sortedLeaderboard.length}
            </p>
            <p className="text-xs sm:text-sm">Đội</p>
          </div>
          <div className="text-center">
            <p className="text-2xl sm:text-3xl font-bold text-neon-green">
              {sortedLeaderboard.reduce(
                (sum, t) => sum + getDisplayScore(t),
                0
              )}
            </p>
            <p className="text-xs sm:text-sm">
              {activeTab === "overall"
                ? "Tổng điểm"
                : `Điểm ${tabs.find((t) => t.id === activeTab)?.label}`}
            </p>
          </div>
          <div className="text-center">
            <p className="text-2xl sm:text-3xl font-bold text-neon-purple">
              {Math.max(...sortedLeaderboard.map((t) => getDisplayScore(t)), 0)}
            </p>
            <p className="text-xs sm:text-sm">Cao nhất</p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
