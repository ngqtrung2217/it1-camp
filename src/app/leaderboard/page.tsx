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
  Filter,
  X,
  Users,
  TrendingUp,
  TrendingDown,
  Minus,
  Search,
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
  const [filteredLeaderboard, setFilteredLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [allTeams, setAllTeams] = useState<Team[]>([]);
  const [settings, setSettings] = useState<EventSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());
  const [activeTab, setActiveTab] = useState<LeaderboardType>("overall");
  const [showFilters, setShowFilters] = useState(false);
  
  // Filter states
  const [selectedGameTypes, setSelectedGameTypes] = useState<Set<string>>(new Set());
  const [selectedTeams, setSelectedTeams] = useState<Set<string>>(new Set());
  const [minScore, setMinScore] = useState<number>(0);
  const [maxScore, setMaxScore] = useState<number>(999999);
  const [searchTeam, setSearchTeam] = useState<string>("");
  const [sortBy, setSortBy] = useState<"score" | "name" | "rank">("score");
  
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
    (team: LeaderboardEntry | (LeaderboardEntry & { filteredTotal?: number })) => {
      if (activeTab === "overall") {
        // Use filteredTotal if available (from game type filtering)
        return (team as any).filteredTotal ?? team.total_score;
      }
      return team.gameScores[activeTab] || 0;
    },
    [activeTab]
  );

  const loadData = useCallback(async () => {
    try {
      const [teams, settingsData, sessions] = await Promise.all([
        TeamService.getAll(),
        EventSettingsService.get(),
        SessionService.getAllWithTasks(),
      ]);

      // Calculate game scores per team - get BEST score for each task
      const teamGameScores = new Map<string, Record<string, number>>();
      const teamTaskBestScores = new Map<string, Map<string, number>>(); // team_id -> task_id -> best_score

      for (const team of teams) {
        teamGameScores.set(team.id, {});
        teamTaskBestScores.set(team.id, new Map());
      }

      // First pass: find best score for each team-task combination
      for (const session of sessions) {
        if (session.final_score && session.task_id) {
          const taskBestScores = teamTaskBestScores.get(session.team_id);
          if (taskBestScores) {
            const currentBest = taskBestScores.get(session.task_id) || 0;
            if (session.final_score > currentBest) {
              taskBestScores.set(session.task_id, session.final_score);
            }
          }
        }
      }

      // Second pass: group by task_type and sum best scores per task
      for (const [teamId, taskBestScores] of teamTaskBestScores.entries()) {
        const teamScores = teamGameScores.get(teamId) || {};
        
        // Get task types for each task
        for (const [taskId, bestScore] of taskBestScores.entries()) {
          const session = sessions.find(s => s.task_id === taskId && s.task_type);
          if (session && session.task_type) {
            teamScores[session.task_type] = (teamScores[session.task_type] || 0) + bestScore;
          }
        }
        
        teamGameScores.set(teamId, teamScores);
      }

      // Store for reference
      gameScoresRef.current = teamGameScores;

      // Calculate total_score as sum of all game scores
      const teamsWithScores: TeamWithGameScores[] = teams.map((team) => {
        const gameScores = teamGameScores.get(team.id) || {};
        const total_score = Object.values(gameScores).reduce((sum, score) => sum + score, 0);
        
        return {
          ...team,
          total_score, // Override with calculated total
          gameScores,
        };
      });

      setAllTeams(teams); // Store all teams for filter
      // Initialize selected teams if empty
      if (selectedTeams.size === 0) {
        setSelectedTeams(new Set(teams.map(t => t.id)));
      }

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
      setFilteredLeaderboard(sorted); // Initialize filtered list
      setSettings(settingsData);
      setLastUpdate(new Date());
    } catch (error) {
      console.error("Failed to load leaderboard:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  // Apply filters
  useEffect(() => {
    let filtered = [...leaderboard];

    // Filter by selected teams
    if (selectedTeams.size > 0 && selectedTeams.size < allTeams.length) {
      filtered = filtered.filter(team => selectedTeams.has(team.id));
    }

    // Filter by search team name
    if (searchTeam.trim()) {
      const searchLower = searchTeam.toLowerCase();
      filtered = filtered.filter(team => 
        team.name.toLowerCase().includes(searchLower)
      );
    }

    // Filter by score range
    filtered = filtered.filter(team => {
      const score = getDisplayScore(team);
      return score >= minScore && score <= maxScore;
    });

    // Filter by game types (only for overall view)
    if (activeTab === "overall" && selectedGameTypes.size > 0 && selectedGameTypes.size < 9) {
      filtered = filtered.map(team => {
        const filteredGameScores: Record<string, number> = {};
        for (const [gameType, score] of Object.entries(team.gameScores)) {
          if (selectedGameTypes.has(gameType)) {
            filteredGameScores[gameType] = score;
          }
        }
        const filteredTotal = Object.values(filteredGameScores).reduce((sum, s) => sum + s, 0);
        // Don't mutate total_score, create new object with filteredTotal as separate field
        return {
          ...team,
          filteredTotal, // Store filtered total separately
          gameScores: { ...team.gameScores }, // Keep original gameScores
        };
      });
    }

    // Apply sorting
    if (sortBy === "score") {
      filtered.sort((a, b) => {
        const scoreA = (activeTab === "overall" && 'filteredTotal' in a) ? (a as any).filteredTotal : getDisplayScore(a);
        const scoreB = (activeTab === "overall" && 'filteredTotal' in b) ? (b as any).filteredTotal : getDisplayScore(b);
        return scoreB - scoreA;
      });
    } else if (sortBy === "name") {
      filtered.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortBy === "rank") {
      filtered.sort((a, b) => (b.rankChange || 0) - (a.rankChange || 0));
    }

    // Re-rank after filtering and sorting
    filtered = filtered.map((team, index) => ({ ...team, rank: index + 1 }));

    setFilteredLeaderboard(filtered);
  }, [leaderboard, selectedTeams, selectedGameTypes, minScore, maxScore, searchTeam, sortBy, activeTab, getDisplayScore, allTeams.length]);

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

  const topThree = filteredLeaderboard.slice(0, 3);
  const rest = filteredLeaderboard.slice(3);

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

        {/* Filter Button */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="flex justify-center mb-6"
        >
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all ${
              showFilters
                ? "bg-neon-cyan/20 border-2 border-neon-cyan text-neon-cyan shadow-[0_0_20px_rgba(0,229,255,0.3)]"
                : "bg-background-secondary/50 border border-border text-foreground/70 hover:border-neon-cyan/30"
            }`}
          >
            <Filter className="w-5 h-5" />
            <span>Filters</span>
            {(selectedGameTypes.size > 0 || selectedTeams.size > 0 || minScore > 0 || maxScore < 999999 || searchTeam) && (
              <span className="bg-neon-green text-background rounded-full px-2 py-0.5 text-xs font-bold">
                {selectedGameTypes.size + selectedTeams.size + (minScore > 0 ? 1 : 0) + (maxScore < 999999 ? 1 : 0) + (searchTeam ? 1 : 0)}
              </span>
            )}
          </button>
        </motion.div>

        {/* Filter Panel */}
        <AnimatePresence>
          {showFilters && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3 }}
              className="mb-8 overflow-hidden"
            >
              <div className="bg-background-secondary/80 backdrop-blur-sm border-2 border-neon-cyan/30 rounded-xl p-6 shadow-[0_0_30px_rgba(0,229,255,0.2)]">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Game Type Filters */}
                  <div>
                    <h3 className="text-sm font-semibold text-neon-cyan mb-3 flex items-center gap-2">
                      <Trophy className="w-4 h-4" />
                      Game Types
                    </h3>
                    <div className="space-y-2">
                      {["code", "draw", "rubik", "sudoku", "hanoi", "typing", "pattern", "math", "minesweeper"].map((type) => (
                        <label key={type} className="flex items-center gap-2 cursor-pointer group">
                          <input
                            type="checkbox"
                            checked={selectedGameTypes.has(type)}
                            onChange={(e) => {
                              const newSet = new Set(selectedGameTypes);
                              if (e.target.checked) {
                                newSet.add(type);
                              } else {
                                newSet.delete(type);
                              }
                              setSelectedGameTypes(newSet);
                            }}
                            className="w-4 h-4 rounded border-2 border-neon-cyan/50 bg-background-secondary checked:bg-neon-cyan checked:border-neon-cyan focus:ring-2 focus:ring-neon-cyan/50"
                          />
                          <span className="text-sm text-foreground/70 group-hover:text-neon-cyan transition-colors capitalize">
                            {type}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Team Filters */}
                  <div>
                    <h3 className="text-sm font-semibold text-neon-purple mb-3 flex items-center gap-2">
                      <Users className="w-4 h-4" />
                      Teams
                    </h3>
                    <div className="space-y-2 max-h-64 overflow-y-auto pr-2 custom-scrollbar">
                      {allTeams.map((team) => (
                        <label key={team.id} className="flex items-center gap-2 cursor-pointer group">
                          <input
                            type="checkbox"
                            checked={selectedTeams.has(team.id)}
                            onChange={(e) => {
                              const newSet = new Set(selectedTeams);
                              if (e.target.checked) {
                                newSet.add(team.id);
                              } else {
                                newSet.delete(team.id);
                              }
                              setSelectedTeams(newSet);
                            }}
                            className="w-4 h-4 rounded border-2 border-neon-purple/50 bg-background-secondary checked:bg-neon-purple checked:border-neon-purple focus:ring-2 focus:ring-neon-purple/50"
                          />
                          <span className="text-sm text-foreground/70 group-hover:text-neon-purple transition-colors">
                            {team.name}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Other Filters */}
                  <div className="space-y-6">
                    {/* Search Team */}
                    <div>
                      <h3 className="text-sm font-semibold text-neon-green mb-3 flex items-center gap-2">
                        <Filter className="w-4 h-4" />
                        Search & Sort
                      </h3>
                      <div className="space-y-3">
                        <div>
                          <label className="block text-xs text-foreground/50 mb-2">Search Team Name</label>
                          <input
                            type="text"
                            value={searchTeam}
                            onChange={(e) => setSearchTeam(e.target.value)}
                            placeholder="Enter team name..."
                            className="w-full px-3 py-2 bg-background-secondary border-2 border-neon-green/30 rounded-lg text-foreground focus:border-neon-green focus:ring-2 focus:ring-neon-green/50 outline-none transition-all"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-foreground/50 mb-2">Sort By</label>
                          <select
                            value={sortBy}
                            onChange={(e) => setSortBy(e.target.value as "score" | "name" | "rank")}
                            className="w-full px-3 py-2 bg-background-secondary border-2 border-neon-green/30 rounded-lg text-foreground focus:border-neon-green focus:ring-2 focus:ring-neon-green/50 outline-none transition-all"
                          >
                            <option value="score">Highest Score</option>
                            <option value="name">Team Name (A-Z)</option>
                            <option value="rank">Rank Change</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    {/* Score Range */}
                    <div>
                      <h3 className="text-sm font-semibold text-neon-yellow mb-3 flex items-center gap-2">
                        <TrendingUp className="w-4 h-4" />
                        Score Range
                      </h3>
                      <div className="space-y-3">
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-xs text-foreground/50 mb-1">Min</label>
                            <input
                              type="number"
                              value={minScore}
                              onChange={(e) => setMinScore(Number(e.target.value) || 0)}
                              placeholder="0"
                              className="w-full px-2 py-1.5 text-sm bg-background-secondary border-2 border-neon-yellow/30 rounded-lg text-foreground focus:border-neon-yellow focus:ring-2 focus:ring-neon-yellow/50 outline-none transition-all"
                            />
                          </div>
                          <div>
                            <label className="block text-xs text-foreground/50 mb-1">Max</label>
                            <input
                              type="number"
                              value={maxScore === 999999 ? "" : maxScore}
                              onChange={(e) => setMaxScore(e.target.value ? Number(e.target.value) : 999999)}
                              placeholder="No limit"
                              className="w-full px-2 py-1.5 text-sm bg-background-secondary border-2 border-neon-yellow/30 rounded-lg text-foreground focus:border-neon-yellow focus:ring-2 focus:ring-neon-yellow/50 outline-none transition-all"
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Clear Button */}
                    <button
                      onClick={() => {
                        setSelectedGameTypes(new Set());
                        setSelectedTeams(new Set());
                        setMinScore(0);
                        setMaxScore(999999);
                        setSearchTeam("");
                        setSortBy("score");
                      }}
                      className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-background-secondary/50 border border-border rounded-lg text-sm text-foreground/70 hover:border-neon-pink hover:text-neon-pink transition-all"
                    >
                      <X className="w-4 h-4" />
                      Clear All Filters
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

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
        {filteredLeaderboard.length === 0 && (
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
              {filteredLeaderboard.length}
            </p>
            <p className="text-xs sm:text-sm">Đội</p>
          </div>
          <div className="text-center">
            <p className="text-2xl sm:text-3xl font-bold text-neon-green">
              {filteredLeaderboard.reduce(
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
              {Math.max(...filteredLeaderboard.map((t) => getDisplayScore(t)), 0)}
            </p>
            <p className="text-xs sm:text-sm">Cao nhất</p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
