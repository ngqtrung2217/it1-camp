"use client";

import React, { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Monitor,
  Users,
  Trophy,
  Activity,
  RefreshCw,
  Play,
  Pause,
  RotateCcw,
  Settings,
  Gamepad2,
  Code,
  Palette,
  Box,
  Sparkles,
  Zap,
} from "lucide-react";

// Animated background grid
const GridBackground = () => (
  <div className="absolute inset-0 pointer-events-none overflow-hidden opacity-30">
    <div
      className="absolute inset-0"
      style={{
        backgroundImage: `
        linear-gradient(rgba(0, 255, 255, 0.03) 1px, transparent 1px),
        linear-gradient(90deg, rgba(0, 255, 255, 0.03) 1px, transparent 1px)
      `,
        backgroundSize: "40px 40px",
      }}
    />
  </div>
);

// Floating particles
const FloatingParticles = () => {
  const particles = Array.from({ length: 15 }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    y: Math.random() * 100,
    size: 2 + Math.random() * 3,
    duration: 10 + Math.random() * 20,
    delay: Math.random() * 5,
  }));

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {particles.map((p) => (
        <motion.div
          key={p.id}
          className="absolute rounded-full bg-neon-cyan/20"
          style={{
            width: p.size,
            height: p.size,
            left: `${p.x}%`,
            top: `${p.y}%`,
          }}
          animate={{
            y: [0, -30, 0],
            opacity: [0.2, 0.6, 0.2],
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
};

// Pulse ring animation for live indicator
const PulseRing = ({ color = "neon-green" }: { color?: string }) => (
  <span className="relative flex h-3 w-3">
    <span
      className={`animate-ping absolute inline-flex h-full w-full rounded-full bg-${color} opacity-75`}
    />
    <span className={`relative inline-flex rounded-full h-3 w-3 bg-${color}`} />
  </span>
);
import {
  NeonCard,
  GlitchText,
  AnimatedCounter,
  StatusBadge,
  NeonButton,
  ToggleSwitch,
} from "@/components/ui";
import { BigTimer } from "@/components/ui/Timer";
import {
  getAllDevices,
  getAllTeams,
  getAllTasks,
  getActiveSessions,
  getRecentActivity,
  getGlobalSettings,
  getLeaderboard,
  getStats,
  setCurrentTask,
  togglePause,
  setTimer,
  updateDevice,
  logActivity,
  subscribeToDevices,
  subscribeToTeams,
  subscribeToSettings,
  type Device,
  type Team,
  type Task,
  type Session,
  type ActivityLog,
  type GlobalSettings,
  type LeaderboardEntry,
} from "@/lib/supabase-service";
import toast from "react-hot-toast";

export default function AdminDashboard() {
  // State
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<GlobalSettings | null>(null);
  const [devices, setDevices] = useState<Device[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [statsData, setStatsData] = useState({
    totalDevices: 0,
    onlineDevices: 0,
    totalTeams: 0,
    activeSessions: 0,
    completedSessions: 0,
    totalTasks: 0,
    averageScore: 0,
  });

  // Control panel state
  const [timerValue, setTimerValue] = useState(300);
  const [timerRunning, setTimerRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [selectedTask, setSelectedTask] = useState<string | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Load all data
  const loadData = useCallback(async () => {
    try {
      const [
        settingsData,
        devicesData,
        teamsData,
        tasksData,
        sessionsData,
        activitiesData,
        leaderboardData,
        stats,
      ] = await Promise.all([
        getGlobalSettings(),
        getAllDevices(),
        getAllTeams(),
        getAllTasks(),
        getActiveSessions(),
        getRecentActivity(20),
        getLeaderboard(10),
        getStats(),
      ]);

      setSettings(settingsData);
      setDevices(devicesData);
      setTeams(teamsData);
      setTasks(tasksData);
      setSessions(sessionsData);
      setActivities(activitiesData);
      setLeaderboard(leaderboardData);
      setStatsData(stats);

      // Set initial values from settings
      if (settingsData) {
        setTimerValue(settingsData.timer_seconds);
        setTimerRunning(settingsData.timer_running);
        setIsPaused(settingsData.is_paused);
        setSelectedTask(settingsData.current_task_id);
      }
    } catch (error) {
      console.error("Error loading data:", error);
      toast.error("Failed to load data from database");
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial load
  useEffect(() => {
    loadData();
  }, [loadData]);

  // Set up realtime subscriptions
  useEffect(() => {
    const devicesSub = subscribeToDevices((device, event) => {
      if (event === "DELETE") {
        setDevices((prev) => prev.filter((d) => d.id !== device.id));
      } else {
        setDevices((prev) => {
          const index = prev.findIndex((d) => d.id === device.id);
          if (index >= 0) {
            const updated = [...prev];
            updated[index] = device;
            return updated;
          }
          return [...prev, device];
        });
      }
    });

    const teamsSub = subscribeToTeams((team, event) => {
      if (event === "DELETE") {
        setTeams((prev) => prev.filter((t) => t.id !== team.id));
      } else {
        setTeams((prev) => {
          const index = prev.findIndex((t) => t.id === team.id);
          if (index >= 0) {
            const updated = [...prev];
            updated[index] = team;
            return updated;
          }
          return [...prev, team];
        });
      }
    });

    const settingsSub = subscribeToSettings((newSettings) => {
      setSettings(newSettings);
      setTimerValue(newSettings.timer_seconds);
      setTimerRunning(newSettings.timer_running);
      setIsPaused(newSettings.is_paused);
      setSelectedTask(newSettings.current_task_id);
    });

    return () => {
      devicesSub.unsubscribe();
      teamsSub.unsubscribe();
      settingsSub.unsubscribe();
    };
  }, []);

  // Control handlers
  const handleStartTimer = async () => {
    const success = await setTimer(timerValue, true);
    if (success) {
      setTimerRunning(true);
      await logActivity("timer_started", { seconds: timerValue });
      toast.success("Timer started");
    }
  };

  const handlePauseTimer = async () => {
    const newPausedState = !isPaused;
    const success = await togglePause(newPausedState);
    if (success) {
      setIsPaused(newPausedState);
      await logActivity(newPausedState ? "game_paused" : "game_resumed");
      toast.success(newPausedState ? "Game paused" : "Game resumed");
    }
  };

  const handleResetTimer = async () => {
    const success = await setTimer(300, false);
    if (success) {
      setTimerValue(300);
      setTimerRunning(false);
      await logActivity("timer_reset");
      toast.success("Timer reset");
    }
  };

  const handleSelectTask = async (taskId: string) => {
    const success = await setCurrentTask(taskId);
    if (success) {
      setSelectedTask(taskId);
      const task = tasks.find((t) => t.id === taskId);
      await logActivity("task_selected", {
        task_id: taskId,
        task_title: task?.title,
      });
      toast.success(`Selected: ${task?.title}`);
    }
  };

  // Stats cards config
  const statsCards = [
    {
      label: "Online Stations",
      value: statsData.onlineDevices,
      total: statsData.totalDevices,
      icon: Monitor,
      color: "text-neon-green",
      bgColor: "bg-neon-green/10",
      borderColor: "border-neon-green/30",
    },
    {
      label: "Teams",
      value: statsData.totalTeams,
      icon: Users,
      color: "text-neon-cyan",
      bgColor: "bg-neon-cyan/10",
      borderColor: "border-neon-cyan/30",
    },
    {
      label: "Active Games",
      value: statsData.activeSessions,
      icon: Gamepad2,
      color: "text-neon-purple",
      bgColor: "bg-neon-purple/10",
      borderColor: "border-neon-purple/30",
    },
    {
      label: "Avg Score",
      value: statsData.averageScore,
      icon: Trophy,
      color: "text-neon-orange",
      bgColor: "bg-neon-orange/10",
      borderColor: "border-neon-orange/30",
    },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center space-y-4">
          <div className="w-12 h-12 border-4 border-neon-cyan/30 border-t-neon-cyan rounded-full animate-spin mx-auto" />
          <p className="text-foreground/50">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 relative">
      {/* Subtle Background Effects */}
      <GridBackground />
      <FloatingParticles />

      {/* Header */}
      <div className="flex items-center justify-between relative z-10">
        <div>
          <div className="flex items-center gap-3">
            <motion.div
              className="p-2 rounded-lg bg-neon-cyan/10 border border-neon-cyan/30"
              animate={{
                boxShadow: [
                  "0 0 10px rgba(0,255,255,0.2)",
                  "0 0 20px rgba(0,255,255,0.4)",
                  "0 0 10px rgba(0,255,255,0.2)",
                ],
              }}
              transition={{ duration: 2, repeat: Infinity }}
            >
              <Zap className="w-6 h-6 text-neon-cyan" />
            </motion.div>
            <GlitchText
              text="COMMAND CENTER"
              as="h1"
              className="text-2xl md:text-3xl text-neon-cyan"
            />
          </div>
          <p className="text-foreground/50 text-sm mt-1 ml-14">
            {settings?.event_name || "IT1-CAMP"} • Real-time control
          </p>
        </div>
        <div className="flex items-center gap-3">
          <NeonButton
            variant="outline"
            size="sm"
            onClick={loadData}
            className="gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh
          </NeonButton>
          <NeonButton
            variant="outline"
            size="sm"
            onClick={() => (window.location.href = "/admin/password")}
            className="gap-2"
          >
            <Settings className="w-4 h-4" />
            Password
          </NeonButton>
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-neon-green/10 border border-neon-green/30">
            <PulseRing color="neon-green" />
            <span className="text-neon-green text-sm font-medium">LIVE</span>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 relative z-10">
        {statsCards.map((stat, index) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
          >
            <NeonCard className="p-4 group relative overflow-hidden" hover>
              {/* Hover glow effect */}
              <motion.div
                className={`absolute inset-0 ${stat.bgColor} opacity-0 group-hover:opacity-100 transition-opacity duration-300`}
              />
              <div className="relative flex items-center gap-3">
                <motion.div
                  className={`p-2 rounded-lg ${stat.bgColor} border ${stat.borderColor}`}
                  whileHover={{ scale: 1.1, rotate: 5 }}
                  transition={{ type: "spring", stiffness: 400 }}
                >
                  <stat.icon className={`w-5 h-5 ${stat.color}`} />
                </motion.div>
                <div>
                  <div
                    className={`text-2xl font-bold font-[family-name:var(--font-orbitron)] ${stat.color}`}
                  >
                    <AnimatedCounter value={stat.value} />
                    {stat.total !== undefined && (
                      <span className="text-foreground/40 text-sm">
                        /{stat.total}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-foreground/50">{stat.label}</div>
                </div>
              </div>
            </NeonCard>
          </motion.div>
        ))}
      </div>

      {/* Main Grid */}
      <div className="grid lg:grid-cols-3 gap-6 relative z-10">
        {/* Left Column - Master Control */}
        <div className="lg:col-span-1 space-y-4">
          <NeonCard className="p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 rounded-lg bg-neon-cyan/10 border border-neon-cyan/30">
                <Settings className="w-5 h-5 text-neon-cyan" />
              </div>
              <h2 className="text-lg font-medium">Master Control</h2>
            </div>

            {/* Timer Display */}
            <div className="text-center mb-6">
              <BigTimer
                initialTime={timerValue}
                isRunning={timerRunning && !isPaused}
                onComplete={() => {
                  toast.success("Time is up!");
                  logActivity("timer_completed");
                }}
                variant="cyan"
                size="md"
              />
            </div>

            {/* Timer Controls */}
            <div className="flex justify-center gap-2 mb-6">
              <NeonButton
                variant={timerRunning ? "secondary" : "primary"}
                size="sm"
                onClick={timerRunning ? handlePauseTimer : handleStartTimer}
                className="gap-2"
              >
                {timerRunning && !isPaused ? (
                  <>
                    <Pause className="w-4 h-4" />
                    Pause
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" />
                    {isPaused ? "Resume" : "Start"}
                  </>
                )}
              </NeonButton>
              <NeonButton
                variant="outline"
                size="sm"
                onClick={handleResetTimer}
                className="gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                Reset
              </NeonButton>
            </div>

            {/* Quick Settings */}
            <div className="space-y-3 border-t border-border pt-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-foreground/70">
                  Sound Effects
                </span>
                <ToggleSwitch
                  checked={soundEnabled}
                  onChange={setSoundEnabled}
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-foreground/70">Game Paused</span>
                <ToggleSwitch
                  checked={isPaused}
                  onChange={() => handlePauseTimer()}
                />
              </div>
            </div>
          </NeonCard>

          {/* Task Selector */}
          <NeonCard className="p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 rounded-lg bg-neon-purple/10 border border-neon-purple/30">
                <Gamepad2 className="w-5 h-5 text-neon-purple" />
              </div>
              <h2 className="text-lg font-medium">Active Task</h2>
            </div>

            <div className="space-y-2">
              {tasks
                .filter((t) => t.is_active)
                .map((task) => {
                  const icons: Record<string, React.ReactNode> = {
                    code: <Code className="w-4 h-4" />,
                    draw: <Palette className="w-4 h-4" />,
                    rubik: <Box className="w-4 h-4" />,
                  };

                  const isSelected = selectedTask === task.id;
                  return (
                    <motion.button
                      key={task.id}
                      onClick={() => handleSelectTask(task.id)}
                      className={`w-full p-3 rounded-lg border transition-all flex items-center gap-3 ${
                        isSelected
                          ? "bg-neon-purple/20 border-neon-purple text-neon-purple"
                          : "bg-background-secondary/30 border-border hover:border-neon-purple/50"
                      }`}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                    >
                      <div
                        className={`p-1.5 rounded ${
                          isSelected ? "bg-neon-purple/30" : "bg-foreground/10"
                        }`}
                      >
                        {icons[task.type]}
                      </div>
                      <div className="flex-1 text-left">
                        <div className="font-medium text-sm">{task.title}</div>
                        <div className="text-xs text-foreground/50">
                          {task.time_limit}s • {task.max_score}pts •{" "}
                          {task.difficulty}
                        </div>
                      </div>
                      {isSelected && (
                        <div className="w-2 h-2 rounded-full bg-neon-purple animate-pulse" />
                      )}
                    </motion.button>
                  );
                })}

              {tasks.filter((t) => t.is_active).length === 0 && (
                <p className="text-sm text-foreground/50 text-center py-4">
                  No active tasks. Create tasks in the database.
                </p>
              )}
            </div>
          </NeonCard>
        </div>

        {/* Middle Column - Devices */}
        <div className="lg:col-span-1">
          <NeonCard className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-neon-green/10 border border-neon-green/30">
                  <Monitor className="w-5 h-5 text-neon-green" />
                </div>
                <h2 className="text-lg font-medium">Devices</h2>
              </div>
              <StatusBadge
                status={`${statsData.onlineDevices} online`}
                variant={statsData.onlineDevices > 0 ? "success" : "default"}
              />
            </div>

            <div className="space-y-2 max-h-[400px] overflow-y-auto">
              {devices.map((device) => {
                const statusColors: Record<string, string> = {
                  online: "bg-neon-green",
                  playing: "bg-neon-purple",
                  idle: "bg-neon-orange",
                  offline: "bg-foreground/30",
                };

                return (
                  <motion.div
                    key={device.id}
                    className="p-3 rounded-lg bg-background-secondary/30 border border-border"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-2 h-2 rounded-full ${
                            statusColors[device.status]
                          }`}
                        />
                        <div>
                          <div className="font-medium text-sm">
                            {device.name}
                          </div>
                          <div className="text-xs text-foreground/50">
                            {device.ip_address || "No IP"}
                          </div>
                        </div>
                      </div>
                      <StatusBadge
                        status={device.status}
                        variant={
                          device.status === "online" ||
                          device.status === "playing"
                            ? "success"
                            : device.status === "idle"
                            ? "warning"
                            : "default"
                        }
                      />
                    </div>

                    {device.current_team_id && (
                      <div className="mt-2 text-xs text-foreground/60">
                        Team:{" "}
                        {teams.find((t) => t.id === device.current_team_id)
                          ?.name || "Unknown"}
                      </div>
                    )}
                  </motion.div>
                );
              })}

              {devices.length === 0 && (
                <p className="text-sm text-foreground/50 text-center py-8">
                  No devices registered yet.
                </p>
              )}
            </div>
          </NeonCard>
        </div>

        {/* Right Column - Leaderboard */}
        <div className="lg:col-span-1">
          <NeonCard className="p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 rounded-lg bg-neon-orange/10 border border-neon-orange/30">
                <Trophy className="w-5 h-5 text-neon-orange" />
              </div>
              <h2 className="text-lg font-medium">Leaderboard</h2>
            </div>

            <div className="space-y-2">
              {leaderboard.map((entry, index) => {
                const rankColors = [
                  "text-yellow-400 bg-yellow-400/10 border-yellow-400/30",
                  "text-gray-400 bg-gray-400/10 border-gray-400/30",
                  "text-orange-500 bg-orange-500/10 border-orange-500/30",
                ];

                return (
                  <motion.div
                    key={entry.team_id}
                    className="flex items-center gap-3 p-3 rounded-lg bg-background-secondary/30 border border-border"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-sm border ${
                        rankColors[index] ||
                        "text-foreground/50 bg-foreground/5 border-border"
                      }`}
                    >
                      {index + 1}
                    </div>
                    <div className="flex-1">
                      <div className="font-medium text-sm">
                        {entry.team_name}
                      </div>
                      <div className="text-xs text-foreground/50">
                        {entry.sessions_count} games
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-neon-cyan font-[family-name:var(--font-orbitron)]">
                        {entry.score}
                      </div>
                      <div className="text-xs text-foreground/50">points</div>
                    </div>
                  </motion.div>
                );
              })}

              {leaderboard.length === 0 && (
                <p className="text-sm text-foreground/50 text-center py-8">
                  No scores yet. Start playing!
                </p>
              )}
            </div>
          </NeonCard>
        </div>
      </div>

      {/* Recent Activity */}
      <NeonCard variant="default" className="p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 rounded-lg bg-foreground/5 border border-border">
            <Activity className="w-5 h-5 text-foreground/70" />
          </div>
          <h2 className="text-lg font-medium">Recent Activity</h2>
        </div>

        <div className="space-y-3 max-h-[300px] overflow-y-auto">
          <AnimatePresence mode="popLayout">
            {activities.map((activity, index) => {
              const typeColors: Record<string, string> = {
                timer_started: "bg-neon-green",
                timer_completed: "bg-neon-orange",
                game_paused: "bg-neon-orange",
                game_resumed: "bg-neon-green",
                task_selected: "bg-neon-purple",
                team_registered: "bg-neon-cyan",
                device_connected: "bg-neon-green",
                session_completed: "bg-neon-cyan",
              };

              const actionColor =
                typeColors[activity.action] || "bg-foreground/50";
              const timeAgo = getTimeAgo(activity.created_at);

              return (
                <motion.div
                  key={activity.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 10 }}
                  transition={{ delay: index * 0.05 }}
                  className="flex items-center gap-4 p-3 rounded-lg bg-background-secondary/30 border border-border"
                >
                  <div className={`w-2 h-2 rounded-full ${actionColor}`} />
                  <div className="flex-1">
                    <p className="text-sm">{formatActivityMessage(activity)}</p>
                  </div>
                  <span className="text-xs text-foreground/40">{timeAgo}</span>
                </motion.div>
              );
            })}
          </AnimatePresence>

          {activities.length === 0 && (
            <p className="text-sm text-foreground/50 text-center py-8">
              No recent activity.
            </p>
          )}
        </div>
      </NeonCard>
    </div>
  );
}

// Helper functions
function getTimeAgo(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);

  if (diffSec < 60) return "just now";
  if (diffMin < 60) return `${diffMin} min ago`;
  if (diffHour < 24) return `${diffHour}h ago`;
  return date.toLocaleDateString();
}

function formatActivityMessage(activity: ActivityLog): string {
  const metadata = activity.metadata;

  switch (activity.action) {
    case "timer_started":
      return `Timer started (${metadata?.seconds}s)`;
    case "timer_completed":
      return "Timer completed";
    case "timer_reset":
      return "Timer reset";
    case "game_paused":
      return "Game paused";
    case "game_resumed":
      return "Game resumed";
    case "task_selected":
      return `Task selected: ${metadata?.task_title}`;
    case "team_registered":
      return `Team "${metadata?.team_name}" registered`;
    case "device_connected":
      return `Device connected: ${metadata?.device_name}`;
    case "device_status_changed":
      return `Device status changed to ${metadata?.status}`;
    case "session_started":
      return `Game session started`;
    case "session_completed":
      return `Session completed with score ${metadata?.score}`;
    default:
      return activity.description || activity.action.replace(/_/g, " ");
  }
}
