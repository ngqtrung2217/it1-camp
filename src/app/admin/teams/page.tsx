"use client";

import React, { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Users,
  Edit,
  Trash2,
  Save,
  X,
  Trophy,
  Clock,
  Eye,
  Plus,
  Minus,
  Search,
  AlertCircle,
  CheckCircle,
  Loader2,
  Sparkles,
} from "lucide-react";
import toast from "react-hot-toast";
import { GlitchText, NeonButton, NeonCard, StatusBadge } from "@/components/ui";
import { ScoreBreakdown } from "@/components/leaderboard";
import {
  TeamService,
  SessionService,
  logActivity,
} from "@/lib/supabase-service";
import type { Team, Session } from "@/types/database";

// Floating dots animation
const FloatingDots = () => {
  const dots = Array.from({ length: 8 }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    y: Math.random() * 100,
    size: 2 + Math.random() * 2,
    duration: 15 + Math.random() * 10,
  }));

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {dots.map((dot) => (
        <motion.div
          key={dot.id}
          className="absolute rounded-full bg-neon-cyan/20"
          style={{
            width: dot.size,
            height: dot.size,
            left: `${dot.x}%`,
            top: `${dot.y}%`,
          }}
          animate={{
            y: [0, -20, 0],
            opacity: [0.2, 0.5, 0.2],
          }}
          transition={{
            duration: dot.duration,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
      ))}
    </div>
  );
};

export default function TeamManagementPage() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [sessions, setSessions] = useState<Record<string, Session[]>>({});
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [editingTeam, setEditingTeam] = useState<Team | null>(null);
  const [editForm, setEditForm] = useState({
    name: "",
    notes: "",
    total_score: 0,
  });
  const [scoreAdjust, setScoreAdjust] = useState<{
    teamId: string;
    amount: number;
    reason: string;
  } | null>(null);
  const [viewingSessions, setViewingSessions] = useState<string | null>(null);
  const [viewingBreakdown, setViewingBreakdown] = useState<{
    teamId: string;
    teamName: string;
    breakdown: Record<string, number>;
  } | null>(null);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const teamsData = await TeamService.getAll();
      setTeams(teamsData);
    } catch (error) {
      console.error("Failed to load teams:", error);
      toast.error("Failed to load teams");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadSessions = async (teamId: string) => {
    if (sessions[teamId]) return;

    try {
      const teamSessions = await SessionService.getByTeam(teamId);
      setSessions((prev) => ({ ...prev, [teamId]: teamSessions }));
    } catch (error) {
      console.error("Failed to load sessions:", error);
    }
  };

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleEdit = (team: Team) => {
    setEditingTeam(team);
    setEditForm({
      name: team.name,
      notes: team.notes || "",
      total_score: team.total_score || 0,
    });
  };

  const handleSaveEdit = async () => {
    if (!editingTeam) return;
    setSaving(true);

    try {
      await TeamService.update(editingTeam.id, editForm);
      await logActivity("team_updated", `Team "${editForm.name}" updated`);
      toast.success("Team updated successfully!");
      setEditingTeam(null);
      loadData();
    } catch (error) {
      console.error("Save error:", error);
      toast.error("Failed to update team");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (team: Team) => {
    if (
      !confirm(
        `Are you sure you want to delete team "${team.name}"? This will also delete all their sessions.`
      )
    ) {
      return;
    }

    try {
      await TeamService.delete(team.id);
      await logActivity("team_deleted", `Team "${team.name}" deleted`);
      toast.success("Team deleted successfully!");
      loadData();
    } catch (error) {
      console.error("Delete error:", error);
      toast.error("Failed to delete team");
    }
  };

  const handleScoreAdjust = async () => {
    if (!scoreAdjust) return;
    setSaving(true);

    try {
      const team = teams.find((t) => t.id === scoreAdjust.teamId);
      if (!team) return;

      const newScore = Math.max(
        0,
        (team.total_score || 0) + scoreAdjust.amount
      );
      await TeamService.update(scoreAdjust.teamId, { total_score: newScore });
      await logActivity(
        "score_adjusted",
        `Score adjusted for "${team.name}": ${
          scoreAdjust.amount > 0 ? "+" : ""
        }${scoreAdjust.amount} (${scoreAdjust.reason})`
      );
      toast.success(
        `Score adjusted: ${scoreAdjust.amount > 0 ? "+" : ""}${
          scoreAdjust.amount
        } points`
      );
      setScoreAdjust(null);
      loadData();
    } catch (error) {
      console.error("Score adjust error:", error);
      toast.error("Failed to adjust score");
    } finally {
      setSaving(false);
    }
  };

  const filteredTeams = teams.filter(
    (team) =>
      team.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      team.members?.some((m) =>
        m.name.toLowerCase().includes(searchQuery.toLowerCase())
      )
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-neon-cyan/30 border-t-neon-cyan rounded-full animate-spin mx-auto mb-4" />
          <p className="text-foreground/50">Loading teams...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 relative">
      <FloatingDots />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
        <div>
          <div className="flex items-center gap-3">
            <motion.div
              className="p-2 rounded-lg bg-neon-cyan/10 border border-neon-cyan/30"
              whileHover={{ scale: 1.1, rotate: 5 }}
            >
              <Users className="w-6 h-6 text-neon-cyan" />
            </motion.div>
            <GlitchText
              text="TEAM MANAGEMENT"
              as="h1"
              className="text-2xl md:text-3xl text-neon-cyan"
            />
          </div>
          <p className="text-foreground/50 text-sm mt-1 ml-14">
            {teams.length} teams registered
          </p>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-foreground/30" />
          <input
            type="text"
            placeholder="Search teams or members..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 pr-4 py-2 bg-background-secondary border border-border rounded-lg focus:border-neon-cyan focus:outline-none transition-colors w-64"
          />
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 relative z-10">
        {[
          { value: teams.length, label: "Total Teams", color: "neon-cyan" },
          {
            value: teams.reduce((sum, t) => sum + (t.members?.length || 0), 0),
            label: "Total Members",
            color: "neon-green",
          },
          {
            value: teams.reduce((sum, t) => sum + (t.total_score || 0), 0),
            label: "Total Points",
            color: "neon-purple",
          },
          {
            value: Math.round(
              teams.reduce((sum, t) => sum + (t.total_score || 0), 0) /
                Math.max(teams.length, 1)
            ),
            label: "Avg Score",
            color: "neon-orange",
          },
        ].map((stat, index) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: index * 0.1 }}
          >
            <NeonCard className="p-4 text-center group" hover>
              <motion.p
                className={`text-2xl font-bold text-${stat.color} font-[family-name:var(--font-orbitron)]`}
                whileHover={{ scale: 1.1 }}
              >
                {stat.value}
              </motion.p>
              <p className="text-xs text-foreground/50">{stat.label}</p>
            </NeonCard>
          </motion.div>
        ))}
      </div>

      {/* Teams List */}
      <div className="space-y-4 relative z-10">
        <AnimatePresence>
          {filteredTeams.map((team, index) => (
            <motion.div
              key={team.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ delay: index * 0.05 }}
            >
              <NeonCard className="p-4">
                <div className="flex flex-col lg:flex-row lg:items-center gap-4">
                  {/* Team Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="p-2 rounded-lg bg-neon-cyan/10 border border-neon-cyan/30">
                        <Users className="w-5 h-5 text-neon-cyan" />
                      </div>
                      <div>
                        <h3 className="font-medium text-lg">{team.name}</h3>
                        <p className="text-xs text-foreground/40">
                          Created{" "}
                          {new Date(team.created_at).toLocaleDateString()}
                        </p>
                        {team.access_code && (
                          <p className="text-sm text-neon-cyan font-mono mt-1">
                            Code:{" "}
                            <span className="font-bold">
                              {team.access_code}
                            </span>
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Members */}
                    <div className="flex flex-wrap gap-2 mb-2">
                      {team.members?.map((member, i) => (
                        <span
                          key={i}
                          className="px-2 py-1 text-xs rounded-full bg-background-secondary border border-border"
                        >
                          {member.name}
                        </span>
                      ))}
                    </div>

                    {team.notes && (
                      <p className="text-sm text-foreground/50 italic">
                        "{team.notes}"
                      </p>
                    )}
                  </div>

                  {/* Score */}
                  <div className="flex items-center gap-4">
                    <button
                      onClick={async () => {
                        try {
                          const breakdown = await TeamService.getScoreBreakdown(
                            team.id,
                            false
                          );
                          setViewingBreakdown({
                            teamId: team.id,
                            teamName: team.name,
                            breakdown,
                          });
                        } catch (error) {
                          console.error("Failed to load breakdown:", error);
                          toast.error("Failed to load score breakdown");
                        }
                      }}
                      className="group text-center px-6 py-3 rounded-lg bg-background-secondary border border-border hover:border-neon-cyan transition-all cursor-pointer"
                    >
                      <div className="flex items-center gap-2 text-neon-cyan">
                        <Trophy className="w-5 h-5 group-hover:scale-110 transition-transform" />
                        <span className="text-2xl font-bold">
                          {team.total_score || 0}
                        </span>
                      </div>
                      <p className="text-xs text-foreground/40 group-hover:text-neon-cyan/70 transition-colors">
                        click for breakdown
                      </p>
                    </button>

                    {/* Actions */}
                    <div className="flex items-center gap-2">
                      <NeonButton
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setScoreAdjust({
                            teamId: team.id,
                            amount: 0,
                            reason: "",
                          });
                        }}
                        title="Adjust Score"
                      >
                        <Plus className="w-4 h-4" />
                      </NeonButton>
                      <NeonButton
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setViewingSessions(
                            viewingSessions === team.id ? null : team.id
                          );
                          loadSessions(team.id);
                        }}
                        title="View Sessions"
                      >
                        <Eye className="w-4 h-4" />
                      </NeonButton>
                      <NeonButton
                        variant="outline"
                        size="sm"
                        onClick={() => handleEdit(team)}
                        title="Edit Team"
                      >
                        <Edit className="w-4 h-4" />
                      </NeonButton>
                      <NeonButton
                        variant="red"
                        size="sm"
                        onClick={() => handleDelete(team)}
                        title="Delete Team"
                      >
                        <Trash2 className="w-4 h-4" />
                      </NeonButton>
                    </div>
                  </div>
                </div>

                {/* Sessions Panel */}
                <AnimatePresence>
                  {viewingSessions === team.id && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="mt-4 pt-4 border-t border-border overflow-hidden"
                    >
                      <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
                        <Clock className="w-4 h-4" />
                        Game Sessions
                      </h4>
                      {sessions[team.id]?.length ? (
                        <div className="space-y-2">
                          {sessions[team.id].map((session) => (
                            <div
                              key={session.id}
                              className="flex items-center justify-between p-3 rounded-lg bg-background-secondary/50"
                            >
                              <div className="flex items-center gap-3">
                                <StatusBadge
                                  status={session.status}
                                  variant={
                                    session.status === "completed"
                                      ? "success"
                                      : session.status === "in_progress"
                                      ? "warning"
                                      : "default"
                                  }
                                />
                                <span className="text-sm">
                                  {new Date(
                                    session.start_time
                                  ).toLocaleString()}
                                </span>
                              </div>
                              <div className="flex items-center gap-2">
                                {session.final_score !== null && (
                                  <span className="text-neon-cyan font-medium">
                                    {session.final_score} pts
                                  </span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-foreground/40 text-center py-4">
                          No sessions yet
                        </p>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </NeonCard>
            </motion.div>
          ))}
        </AnimatePresence>

        {filteredTeams.length === 0 && (
          <div className="text-center py-12">
            <Users className="w-12 h-12 mx-auto text-foreground/20 mb-4" />
            <p className="text-foreground/50">
              {searchQuery
                ? "No teams match your search"
                : "No teams registered yet"}
            </p>
          </div>
        )}
      </div>

      {/* Edit Modal */}
      <AnimatePresence>
        {editingTeam && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
              onClick={() => setEditingTeam(null)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md bg-background border border-border rounded-xl p-6 z-50"
            >
              <h2 className="text-lg font-medium mb-4">Edit Team</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Team Name
                  </label>
                  <input
                    type="text"
                    value={editForm.name}
                    onChange={(e) =>
                      setEditForm({ ...editForm, name: e.target.value })
                    }
                    className="w-full px-4 py-2 bg-background-secondary border border-border rounded-lg focus:border-neon-cyan"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Notes
                  </label>
                  <textarea
                    value={editForm.notes}
                    onChange={(e) =>
                      setEditForm({ ...editForm, notes: e.target.value })
                    }
                    className="w-full px-4 py-2 bg-background-secondary border border-border rounded-lg focus:border-neon-cyan min-h-[80px]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Total Score
                  </label>
                  <input
                    type="number"
                    value={editForm.total_score}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        total_score: parseInt(e.target.value) || 0,
                      })
                    }
                    className="w-full px-4 py-2 bg-background-secondary border border-border rounded-lg focus:border-neon-cyan"
                    min={0}
                  />
                </div>
              </div>
              <div className="flex justify-end gap-3 mt-6">
                <NeonButton
                  variant="outline"
                  onClick={() => setEditingTeam(null)}
                >
                  Cancel
                </NeonButton>
                <NeonButton
                  variant="cyan"
                  onClick={handleSaveEdit}
                  disabled={saving}
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  Save
                </NeonButton>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Score Adjust Modal */}
      <AnimatePresence>
        {scoreAdjust && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
              onClick={() => setScoreAdjust(null)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-sm bg-background border border-border rounded-xl p-6 z-50"
            >
              <h2 className="text-lg font-medium mb-4">Adjust Score</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Amount
                  </label>
                  <div className="flex items-center gap-2">
                    <NeonButton
                      variant={scoreAdjust.amount < 0 ? "red" : "outline"}
                      size="sm"
                      onClick={() =>
                        setScoreAdjust({
                          ...scoreAdjust,
                          amount: scoreAdjust.amount - 10,
                        })
                      }
                    >
                      <Minus className="w-4 h-4" />
                    </NeonButton>
                    <input
                      type="number"
                      value={scoreAdjust.amount}
                      onChange={(e) =>
                        setScoreAdjust({
                          ...scoreAdjust,
                          amount: parseInt(e.target.value) || 0,
                        })
                      }
                      className="flex-1 px-4 py-2 bg-background-secondary border border-border rounded-lg focus:border-neon-cyan text-center text-xl font-bold"
                    />
                    <NeonButton
                      variant={scoreAdjust.amount > 0 ? "green" : "outline"}
                      size="sm"
                      onClick={() =>
                        setScoreAdjust({
                          ...scoreAdjust,
                          amount: scoreAdjust.amount + 10,
                        })
                      }
                    >
                      <Plus className="w-4 h-4" />
                    </NeonButton>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Reason
                  </label>
                  <input
                    type="text"
                    value={scoreAdjust.reason}
                    onChange={(e) =>
                      setScoreAdjust({ ...scoreAdjust, reason: e.target.value })
                    }
                    className="w-full px-4 py-2 bg-background-secondary border border-border rounded-lg focus:border-neon-cyan"
                    placeholder="Bonus, penalty, correction..."
                    required
                  />
                </div>
              </div>
              <div className="flex justify-end gap-3 mt-6">
                <NeonButton
                  variant="outline"
                  onClick={() => setScoreAdjust(null)}
                >
                  Cancel
                </NeonButton>
                <NeonButton
                  variant={scoreAdjust.amount >= 0 ? "green" : "red"}
                  onClick={handleScoreAdjust}
                  disabled={
                    saving || !scoreAdjust.reason || scoreAdjust.amount === 0
                  }
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <CheckCircle className="w-4 h-4" />
                  )}
                  Apply {scoreAdjust.amount > 0 ? "+" : ""}
                  {scoreAdjust.amount}
                </NeonButton>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Score Breakdown Modal */}
      <AnimatePresence>
        {viewingBreakdown && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setViewingBreakdown(null)}
              className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50"
            />

            {/* Modal */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none"
            >
              <div className="w-full max-w-2xl pointer-events-auto">
                <NeonCard className="p-6">
                  <div className="flex items-center justify-between mb-6">
                    <div>
                      <h3 className="text-xl font-bold flex items-center gap-2">
                        <Trophy className="w-6 h-6 text-neon-cyan" />
                        Score Breakdown
                      </h3>
                      <p className="text-sm text-foreground/50 mt-1">
                        {viewingBreakdown.teamName}
                      </p>
                    </div>
                    <button
                      onClick={() => setViewingBreakdown(null)}
                      className="p-2 hover:bg-foreground/10 rounded-lg transition-colors"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="space-y-6">
                    <ScoreBreakdown
                      breakdown={viewingBreakdown.breakdown}
                      totalScore={Object.values(
                        viewingBreakdown.breakdown
                      ).reduce((sum, score) => sum + score, 0)}
                      excludeRubik={false}
                    />

                    <div className="pt-4 border-t border-border">
                      <div className="flex items-center justify-between text-lg font-bold">
                        <span>Total Score</span>
                        <span className="text-neon-cyan font-[family-name:var(--font-orbitron)]">
                          {Object.values(viewingBreakdown.breakdown).reduce(
                            (sum, score) => sum + score,
                            0
                          )}
                        </span>
                      </div>
                    </div>
                  </div>
                </NeonCard>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
