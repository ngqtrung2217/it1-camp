"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Monitor,
  Shield,
  Gamepad2,
  Zap,
  ChevronRight,
  Terminal,
  Cpu,
  Trophy,
  Target,
  Rocket,
  Activity,
  Users,
  Wifi,
  Database,
  Server,
} from "lucide-react";
import {
  NeonCard,
  GlitchText,
  TypewriterText,
  TechGrid,
  DataStream,
  CornerDecorations,
  Vignette,
  BinaryBackground,
  MatrixRain,
  CircuitPattern,
} from "@/components/ui";
import { TeamService, SessionService } from "@/lib/supabase-service";
import type { Team } from "@/types/database";

// ================
// Hexagon Grid Background
// ================
function HexagonGrid() {
  return (
    <div className="fixed inset-0 pointer-events-none opacity-[0.03]">
      <svg className="w-full h-full">
        <defs>
          <pattern
            id="hexGrid"
            x="0"
            y="0"
            width="56"
            height="100"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M28 0 L56 15 L56 45 L28 60 L0 45 L0 15 Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="0.5"
              className="text-neon-cyan"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#hexGrid)" />
      </svg>
    </div>
  );
}

// ================
// Animated Radar Scanner
// ================
function RadarScanner() {
  return (
    <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] pointer-events-none opacity-10">
      <motion.div
        className="absolute inset-0 rounded-full"
        animate={{ rotate: 360 }}
        transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
      >
        <div
          className="absolute top-1/2 left-1/2 w-px h-1/2 origin-top"
          style={{
            background:
              "linear-gradient(to bottom, rgba(0,229,255,0.8), transparent)",
          }}
        />
      </motion.div>

      {/* Concentric circles */}
      {[1, 2, 3, 4].map((i) => (
        <motion.div
          key={i}
          className="absolute rounded-full border border-neon-cyan/20"
          style={{
            inset: `${i * 12}%`,
          }}
          animate={{ opacity: [0.1, 0.3, 0.1] }}
          transition={{ duration: 2, delay: i * 0.3, repeat: Infinity }}
        />
      ))}

      {/* Center dot */}
      <motion.div
        className="absolute top-1/2 left-1/2 w-2 h-2 -translate-x-1/2 -translate-y-1/2 bg-neon-cyan rounded-full"
        animate={{ scale: [1, 1.5, 1], opacity: [1, 0.5, 1] }}
        transition={{ duration: 1.5, repeat: Infinity }}
      />
    </div>
  );
}

// ================
// Floating Particles
// ================
function FloatingParticles() {
  const particles = Array.from({ length: 20 }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    y: Math.random() * 100,
    size: Math.random() * 4 + 2,
    duration: Math.random() * 5 + 5,
    delay: Math.random() * 5,
  }));

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden">
      {particles.map((p) => (
        <motion.div
          key={p.id}
          className="absolute bg-neon-cyan rounded-full"
          style={{
            width: p.size,
            height: p.size,
            left: `${p.x}%`,
            top: `${p.y}%`,
          }}
          animate={{
            y: [0, -50, 0],
            opacity: [0, 0.6, 0],
          }}
          transition={{
            duration: p.duration,
            delay: p.delay,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
      ))}
    </div>
  );
}

// ================
// System Status Card
// ================
function SystemStatusCard() {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const statuses = [
    {
      icon: Server,
      label: "Server",
      status: "ONLINE",
      color: "text-neon-green",
    },
    {
      icon: Database,
      label: "Database",
      status: "CONNECTED",
      color: "text-neon-cyan",
    },
    {
      icon: Wifi,
      label: "Network",
      status: "STABLE",
      color: "text-neon-green",
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: 1.5 }}
      className="fixed top-4 right-4 z-20 hidden lg:block"
    >
      <div className="bg-black/60 backdrop-blur-md border border-neon-cyan/20 rounded-lg p-4 w-64">
        {/* Header */}
        <div className="flex items-center justify-between mb-3 pb-2 border-b border-neon-cyan/20">
          <span className="text-xs font-mono text-neon-cyan">
            SYSTEM STATUS
          </span>
          <span className="text-xs font-mono text-foreground/40">
            {time.toLocaleTimeString()}
          </span>
        </div>

        {/* Status items */}
        <div className="space-y-2">
          {statuses.map((item, i) => (
            <motion.div
              key={item.label}
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 1.7 + i * 0.1 }}
              className="flex items-center justify-between text-xs"
            >
              <div className="flex items-center gap-2 text-foreground/60">
                <item.icon className="w-3 h-3" />
                <span>{item.label}</span>
              </div>
              <div className="flex items-center gap-1">
                <motion.span
                  className={`w-1.5 h-1.5 rounded-full ${item.color.replace(
                    "text-",
                    "bg-"
                  )}`}
                  animate={{ opacity: [1, 0.3, 1] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                />
                <span className={`font-mono ${item.color}`}>{item.status}</span>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

// ================
// Main Entry Card
// ================
function EntryCard({
  href,
  title,
  subtitle,
  description,
  icon: Icon,
  color,
  features,
  delay,
}: {
  href: string;
  title: string;
  subtitle: string;
  description: string;
  icon: React.ElementType;
  color: "cyan" | "green";
  features: Array<{ icon: React.ElementType; label: string }>;
  delay: number;
}) {
  const colorClasses = {
    cyan: {
      border: "border-neon-cyan/30 hover:border-neon-cyan/60",
      bg: "bg-neon-cyan/5 hover:bg-neon-cyan/10",
      text: "text-neon-cyan",
      glow: "hover:shadow-[0_0_30px_rgba(0,229,255,0.2)]",
    },
    green: {
      border: "border-neon-green/30 hover:border-neon-green/60",
      bg: "bg-neon-green/5 hover:bg-neon-green/10",
      text: "text-neon-green",
      glow: "hover:shadow-[0_0_30px_rgba(57,255,20,0.2)]",
    },
  };

  const c = colorClasses[color];

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.6 }}
    >
      <Link href={href} className="block group">
        <motion.div
          whileHover={{ scale: 1.02, y: -5 }}
          whileTap={{ scale: 0.98 }}
          className={`
            relative overflow-hidden rounded-2xl border-2 p-8
            backdrop-blur-sm transition-all duration-300
            ${c.border} ${c.bg} ${c.glow}
          `}
        >
          {/* Corner accents */}
          <div className="absolute top-0 left-0 w-12 h-12 border-l-2 border-t-2 border-current opacity-30" />
          <div className="absolute top-0 right-0 w-12 h-12 border-r-2 border-t-2 border-current opacity-30" />
          <div className="absolute bottom-0 left-0 w-12 h-12 border-l-2 border-b-2 border-current opacity-30" />
          <div className="absolute bottom-0 right-0 w-12 h-12 border-r-2 border-b-2 border-current opacity-30" />

          {/* Header */}
          <div className="flex items-start justify-between mb-6">
            <div className="flex items-center gap-4">
              <motion.div
                className={`p-4 rounded-xl ${c.bg} border ${c.border}`}
                whileHover={{ rotate: [0, -10, 10, 0] }}
                transition={{ duration: 0.5 }}
              >
                <Icon className={`w-10 h-10 ${c.text}`} />
              </motion.div>
              <div>
                <h2
                  className={`text-3xl font-bold font-[family-name:var(--font-orbitron)] ${c.text}`}
                >
                  {title}
                </h2>
                <p className="text-foreground/50 text-sm font-mono">
                  {subtitle}
                </p>
              </div>
            </div>
            <motion.div
              className={c.text}
              animate={{ x: [0, 5, 0] }}
              transition={{ duration: 1.5, repeat: Infinity }}
            >
              <ChevronRight className="w-8 h-8" />
            </motion.div>
          </div>

          {/* Description */}
          <p className="text-foreground/60 mb-6">{description}</p>

          {/* Features */}
          <div className="grid grid-cols-3 gap-3">
            {features.map((feature, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: delay + 0.2 + i * 0.1 }}
                className={`
                  flex flex-col items-center gap-2 p-3 rounded-lg
                  border ${c.border} ${c.bg}
                `}
              >
                <feature.icon className={`w-5 h-5 ${c.text} opacity-70`} />
                <span className="text-xs text-foreground/50 font-mono">
                  {feature.label}
                </span>
              </motion.div>
            ))}
          </div>

          {/* Hover gradient overlay */}
          <div
            className={`
            absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity
            pointer-events-none
            bg-gradient-to-t from-transparent via-transparent to-current/5
          `}
          />
        </motion.div>
      </Link>
    </motion.div>
  );
}

// ================
// Live Leaderboard Section
// ================
function LiveLeaderboard({ teams }: { teams: Array<Team & { rank: number }> }) {
  if (teams.length === 0) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 1.2 }}
      className="relative"
    >
      {/* Border frame */}
      <div className="absolute -inset-[1px] border border-neon-cyan/20 rounded-xl" />
      <div className="absolute top-0 left-0 w-8 h-8 border-l-2 border-t-2 border-neon-cyan" />
      <div className="absolute top-0 right-0 w-8 h-8 border-r-2 border-t-2 border-neon-cyan" />
      <div className="absolute bottom-0 left-0 w-8 h-8 border-l-2 border-b-2 border-neon-cyan" />
      <div className="absolute bottom-0 right-0 w-8 h-8 border-r-2 border-b-2 border-neon-cyan" />

      <div className="bg-black/40 backdrop-blur-md rounded-xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-neon-cyan/20">
          <div className="flex items-center gap-3">
            <motion.div
              animate={{ rotate: [0, 10, -10, 0] }}
              transition={{ duration: 2, repeat: Infinity }}
            >
              <Trophy className="w-6 h-6 text-neon-yellow" />
            </motion.div>
            <h2 className="text-xl font-bold text-neon-cyan font-[family-name:var(--font-orbitron)]">
              LIVE RANKINGS
            </h2>
            <motion.span
              className="flex items-center gap-1 px-2 py-0.5 bg-neon-green/20 rounded text-xs text-neon-green font-mono"
              animate={{ opacity: [1, 0.5, 1] }}
              transition={{ duration: 1, repeat: Infinity }}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-neon-green" />
              LIVE
            </motion.span>
          </div>
          <Link
            href="/leaderboard"
            className="flex items-center gap-1 text-neon-cyan/60 hover:text-neon-cyan transition-colors text-sm"
          >
            <span>View All</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Teams list */}
        <div className="p-4 space-y-2">
          {teams.map((team, index) => (
            <motion.div
              key={team.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 1.4 + index * 0.1 }}
              whileHover={{ x: 5, backgroundColor: "rgba(0,229,255,0.05)" }}
              className={`
                flex items-center gap-4 p-4 rounded-lg border transition-all
                ${
                  team.rank === 1
                    ? "bg-yellow-500/10 border-yellow-500/30"
                    : team.rank === 2
                    ? "bg-gray-400/10 border-gray-400/30"
                    : team.rank === 3
                    ? "bg-amber-600/10 border-amber-600/30"
                    : "bg-black/20 border-foreground/10"
                }
              `}
            >
              {/* Rank */}
              <div className="w-10 h-10 flex items-center justify-center">
                {team.rank === 1 ? (
                  <motion.span
                    className="text-2xl"
                    animate={{ scale: [1, 1.2, 1] }}
                    transition={{ duration: 2, repeat: Infinity }}
                  >
                    🥇
                  </motion.span>
                ) : team.rank === 2 ? (
                  <span className="text-2xl">🥈</span>
                ) : team.rank === 3 ? (
                  <span className="text-2xl">🥉</span>
                ) : (
                  <span className="text-lg font-bold text-foreground/40 font-mono">
                    #{team.rank}
                  </span>
                )}
              </div>

              {/* Name */}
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
                <motion.p
                  className={`text-2xl font-bold font-mono ${
                    team.rank === 1
                      ? "text-yellow-400"
                      : team.rank === 2
                      ? "text-gray-300"
                      : team.rank === 3
                      ? "text-amber-500"
                      : "text-neon-cyan"
                  }`}
                  animate={team.rank === 1 ? { scale: [1, 1.05, 1] } : {}}
                  transition={{ duration: 2, repeat: Infinity }}
                >
                  {team.total_score || 0}
                </motion.p>
                <p className="text-xs text-foreground/40 font-mono">pts</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

// ================
// Main Page Component
// ================
export default function HomePage() {
  const [showContent, setShowContent] = useState(false);
  const [leaderboard, setLeaderboard] = useState<
    Array<Team & { rank: number }>
  >([]);
  const [loadingLeaderboard, setLoadingLeaderboard] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setShowContent(true), 300);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const loadLeaderboard = async () => {
      try {
        const [teams, sessions] = await Promise.all([
          TeamService.getAll(),
          SessionService.getAllWithTasks(),
        ]);

        // Calculate best score per task, grouped by task_type
        const teamTaskBestScores = new Map<string, Map<string, number>>();
        const teamGameScores = new Map<string, Record<string, number>>();

        for (const team of teams) {
          teamTaskBestScores.set(team.id, new Map());
          teamGameScores.set(team.id, {});
        }

        // Find best score for each team-task combination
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

        // Group by task_type and sum best scores
        for (const [teamId, taskBestScores] of teamTaskBestScores.entries()) {
          const teamScores = teamGameScores.get(teamId) || {};

          for (const [taskId, bestScore] of taskBestScores.entries()) {
            const session = sessions.find(
              (s) => s.task_id === taskId && s.task_type
            );
            if (session && session.task_type) {
              teamScores[session.task_type] =
                (teamScores[session.task_type] || 0) + bestScore;
            }
          }

          teamGameScores.set(teamId, teamScores);
        }

        // Create teams with calculated total scores
        const teamsWithScores = teams.map((team) => {
          const gameScores = teamGameScores.get(team.id) || {};
          const total_score = Object.values(gameScores).reduce(
            (sum, score) => sum + score,
            0
          );
          return { ...team, total_score };
        });

        const sorted = teamsWithScores
          .sort((a, b) => (b.total_score || 0) - (a.total_score || 0))
          .slice(0, 5)
          .map((team, index) => ({ ...team, rank: index + 1 }));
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
    <main className="min-h-screen relative overflow-hidden bg-background">
      {/* Background Effects */}
      <div className="fixed inset-0 pointer-events-none">
        <TechGrid />
        <HexagonGrid />
        <DataStream count={15} />
        <MatrixRain opacity={0.08} />
        <BinaryBackground density={30} />
        <CircuitPattern />
        <RadarScanner />
        <FloatingParticles />
      </div>
      <Vignette />
      <CornerDecorations />

      {/* System Status */}
      <SystemStatusCard />

      {/* Main Content */}
      <div className="relative z-10 container mx-auto px-4 py-12 md:py-20">
        <div className="max-w-5xl mx-auto space-y-12">
          {/* Hero Section */}
          <motion.div
            initial={{ opacity: 0, y: -30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="text-center pt-8"
          >
            {/* Terminal badge */}
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", delay: 0.2 }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-neon-cyan/30 bg-neon-cyan/5 mb-6"
            >
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
              >
                <Terminal className="w-4 h-4 text-neon-cyan" />
              </motion.div>
              <span className="text-xs text-neon-cyan font-mono tracking-wider">
                SYSTEM v2.0 INITIALIZED
              </span>
              <motion.span
                className="w-2 h-2 rounded-full bg-neon-green"
                animate={{ opacity: [1, 0.3, 1] }}
                transition={{ duration: 1.5, repeat: Infinity }}
              />
            </motion.div>

            {/* Main Title */}
            <div className="relative mb-4">
              <GlitchText
                text="IT1-CAMP"
                as="h1"
                className="text-7xl md:text-9xl text-neon-cyan"
                glitchOnHover
              />

              {/* Decorative lines */}
              <motion.div
                className="absolute left-0 right-0 top-1/2 h-[1px] bg-neon-cyan/20 -z-10"
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ delay: 0.5, duration: 1 }}
              />
            </div>

            {/* Subtitle */}
            <div className="h-10 flex items-center justify-center mb-4">
              {showContent && (
                <TypewriterText
                  text="CENTRALIZED GAME CONTROL STATION"
                  className="text-lg md:text-xl text-foreground/50 tracking-[0.3em] font-mono"
                  speed={30}
                />
              )}
            </div>

            {/* Stats bar */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: showContent ? 1 : 0 }}
              transition={{ delay: 1.5 }}
              className="flex items-center justify-center gap-8 text-xs font-mono text-foreground/40"
            >
              {[
                {
                  icon: Activity,
                  label: "9 Game Types",
                  color: "text-neon-cyan",
                },
                { icon: Users, label: "Multi-Team", color: "text-neon-green" },
                {
                  icon: Zap,
                  label: "Real-time Scoring",
                  color: "text-neon-yellow",
                },
              ].map((item, i) => (
                <motion.div
                  key={item.label}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 1.6 + i * 0.1 }}
                  className="flex items-center gap-2"
                >
                  <item.icon className={`w-4 h-4 ${item.color}`} />
                  <span>{item.label}</span>
                </motion.div>
              ))}
            </motion.div>
          </motion.div>

          {/* Entry Cards */}
          <div className="grid md:grid-cols-2 gap-6">
            <EntryCard
              href="/admin"
              title="ADMIN"
              subtitle="Command Center"
              description="Master control panel for managing teams, devices, and monitoring live game sessions."
              icon={Shield}
              color="cyan"
              features={[
                { icon: Zap, label: "Control" },
                { icon: Monitor, label: "Monitor" },
                { icon: Cpu, label: "Manage" },
              ]}
              delay={0.6}
            />

            <EntryCard
              href="/station"
              title="STATION"
              subtitle="Player Terminal"
              description="Team registration and game challenges. Join the competition and climb the leaderboard!"
              icon={Gamepad2}
              color="green"
              features={[
                { icon: Rocket, label: "Play" },
                { icon: Target, label: "Challenge" },
                { icon: Trophy, label: "Score" },
              ]}
              delay={0.8}
            />
          </div>

          {/* System Status Bar */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: showContent ? 1 : 0 }}
            transition={{ delay: 1 }}
            className="flex items-center justify-center gap-6 text-xs text-foreground/40"
          >
            {[
              { color: "bg-neon-green", label: "System Online", pulse: true },
              {
                color: "bg-neon-cyan",
                label: "Server Connected",
                pulse: false,
              },
              {
                color: "bg-neon-yellow",
                label: "Awaiting Players",
                pulse: true,
              },
            ].map((status, i) => (
              <motion.div
                key={status.label}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 1.1 + i * 0.1 }}
                className="flex items-center gap-2"
              >
                <motion.span
                  className={`w-2 h-2 rounded-full ${status.color}`}
                  animate={status.pulse ? { opacity: [1, 0.3, 1] } : {}}
                  transition={{ duration: 1.5, repeat: Infinity }}
                />
                {status.label}
              </motion.div>
            ))}
          </motion.div>

          {/* Live Leaderboard */}
          {!loadingLeaderboard && <LiveLeaderboard teams={leaderboard} />}
        </div>
      </div>
    </main>
  );
}
