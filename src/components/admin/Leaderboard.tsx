"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import {
  Trophy,
  Medal,
  TrendingUp,
  TrendingDown,
  Minus,
  Crown,
  Star,
} from "lucide-react";
import { NeonCard, GlitchText, AnimatedCounter } from "@/components/ui";
import { Team, Session } from "@/types/database";

interface LeaderboardEntry {
  rank: number;
  team: Team;
  previousRank?: number;
  sessions: number;
}

interface LeaderboardProps {
  entries: LeaderboardEntry[];
  className?: string;
  maxEntries?: number;
  showAnimation?: boolean;
}

function getRankIcon(rank: number) {
  if (rank === 1) return <Crown className="w-5 h-5 text-yellow-400" />;
  if (rank === 2) return <Medal className="w-5 h-5 text-gray-300" />;
  if (rank === 3) return <Medal className="w-5 h-5 text-amber-600" />;
  return null;
}

function getRankChange(current: number, previous?: number) {
  if (!previous) return null;
  if (current < previous)
    return <TrendingUp className="w-4 h-4 text-neon-green" />;
  if (current > previous)
    return <TrendingDown className="w-4 h-4 text-neon-red" />;
  return <Minus className="w-4 h-4 text-foreground/30" />;
}

export function Leaderboard({
  entries,
  className,
  maxEntries = 10,
  showAnimation = true,
}: LeaderboardProps) {
  const displayEntries = entries.slice(0, maxEntries);

  return (
    <NeonCard variant="green" className={cn("p-6", className)}>
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 rounded-lg bg-neon-green/10 border border-neon-green/30">
          <Trophy className="w-6 h-6 text-neon-green" />
        </div>
        <div>
          <GlitchText
            text="LEADERBOARD"
            as="h2"
            className="text-xl text-neon-green"
          />
          <p className="text-xs text-foreground/50">
            {entries.length} teams competing
          </p>
        </div>
      </div>

      {displayEntries.length > 0 ? (
        <div className="space-y-2">
          <AnimatePresence>
            {displayEntries.map((entry, index) => (
              <motion.div
                key={entry.team.id}
                layout={showAnimation}
                initial={showAnimation ? { opacity: 0, x: -20 } : false}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                transition={{ delay: index * 0.05 }}
                className={cn(
                  "flex items-center gap-4 p-3 rounded-lg border transition-all",
                  entry.rank === 1 &&
                    "bg-yellow-500/5 border-yellow-500/30 shadow-[0_0_20px_rgba(234,179,8,0.1)]",
                  entry.rank === 2 && "bg-gray-400/5 border-gray-400/30",
                  entry.rank === 3 && "bg-amber-600/5 border-amber-600/30",
                  entry.rank > 3 && "bg-background-secondary/50 border-border"
                )}
              >
                {/* Rank */}
                <div className="flex items-center justify-center w-10 h-10">
                  {getRankIcon(entry.rank) || (
                    <span
                      className={cn(
                        "text-lg font-bold font-[family-name:var(--font-orbitron)]",
                        entry.rank <= 3
                          ? "text-neon-cyan"
                          : "text-foreground/50"
                      )}
                    >
                      {entry.rank}
                    </span>
                  )}
                </div>

                {/* Team Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-medium truncate">{entry.team.name}</h3>
                    {entry.rank === 1 && (
                      <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                    )}
                  </div>
                  <p className="text-xs text-foreground/50">
                    {entry.sessions} {entry.sessions === 1 ? "game" : "games"}{" "}
                    played
                  </p>
                </div>

                {/* Rank Change */}
                <div className="flex items-center gap-1">
                  {getRankChange(entry.rank, entry.previousRank)}
                </div>

                {/* Score */}
                <div className="text-right">
                  <div
                    className={cn(
                      "text-xl font-bold font-[family-name:var(--font-orbitron)] tabular-nums",
                      entry.rank === 1 && "text-yellow-400",
                      entry.rank === 2 && "text-gray-300",
                      entry.rank === 3 && "text-amber-600",
                      entry.rank > 3 && "text-neon-cyan"
                    )}
                  >
                    <AnimatedCounter value={entry.team.total_score} />
                  </div>
                  <p className="text-xs text-foreground/40">points</p>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      ) : (
        <div className="text-center py-12 text-foreground/40">
          <Trophy className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p>No teams yet</p>
          <p className="text-xs mt-1">Waiting for participants...</p>
        </div>
      )}
    </NeonCard>
  );
}

interface ScoreCardProps {
  team: Team;
  rank: number;
  session?: Session;
  className?: string;
}

export function ScoreCard({ team, rank, session, className }: ScoreCardProps) {
  return (
    <motion.div
      initial={{ scale: 0.9, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className={cn(
        "relative p-6 rounded-lg border overflow-hidden",
        rank === 1 && "border-yellow-500/50 bg-yellow-500/5",
        rank === 2 && "border-gray-400/50 bg-gray-400/5",
        rank === 3 && "border-amber-600/50 bg-amber-600/5",
        rank > 3 && "border-border bg-background-card/50",
        className
      )}
    >
      {/* Background decoration */}
      {rank <= 3 && (
        <div className="absolute top-0 right-0 -translate-y-1/2 translate-x-1/2">
          {getRankIcon(rank) && (
            <div className="w-24 h-24 opacity-10">
              {React.cloneElement(getRankIcon(rank)!, {
                className: "w-full h-full",
              })}
            </div>
          )}
        </div>
      )}

      <div className="relative">
        {/* Rank Badge */}
        <div className="flex items-center gap-3 mb-4">
          <div
            className={cn(
              "flex items-center justify-center w-12 h-12 rounded-lg font-bold text-xl font-[family-name:var(--font-orbitron)]",
              rank === 1 &&
                "bg-yellow-500/20 text-yellow-400 border border-yellow-500/30",
              rank === 2 &&
                "bg-gray-400/20 text-gray-300 border border-gray-400/30",
              rank === 3 &&
                "bg-amber-600/20 text-amber-600 border border-amber-600/30",
              rank > 3 &&
                "bg-neon-cyan/10 text-neon-cyan border border-neon-cyan/30"
            )}
          >
            #{rank}
          </div>
          <div>
            <h3 className="text-lg font-medium">{team.name}</h3>
            <p className="text-xs text-foreground/50">
              {team.members?.length || 0} members
            </p>
          </div>
        </div>

        {/* Score */}
        <div className="text-center py-4">
          <div
            className={cn(
              "text-5xl font-bold font-[family-name:var(--font-orbitron)]",
              rank === 1 &&
                "text-yellow-400 [text-shadow:0_0_20px_rgba(234,179,8,0.5)]",
              rank === 2 && "text-gray-300",
              rank === 3 && "text-amber-600",
              rank > 3 && "text-neon-cyan text-glow-cyan"
            )}
          >
            <AnimatedCounter value={team.total_score} />
          </div>
          <p className="text-sm text-foreground/50 mt-1">Total Points</p>
        </div>

        {/* Latest Session */}
        {session && (
          <div className="mt-4 pt-4 border-t border-border">
            <p className="text-xs text-foreground/40 mb-1">Latest game</p>
            <div className="flex items-center justify-between">
              <span className="text-sm">{session.task_id}</span>
              <span className="text-neon-green font-medium">
                +{session.final_score || 0}
              </span>
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}
