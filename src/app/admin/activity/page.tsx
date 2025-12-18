"use client";

import React, { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Activity,
  Clock,
  Filter,
  RefreshCw,
  Search,
  Trash2,
  AlertTriangle,
  CheckCircle,
  Info,
  XCircle,
  Users,
  Monitor,
  Gamepad2,
  Settings,
  Trophy,
  Radio,
} from "lucide-react";
import toast from "react-hot-toast";
import { GlitchText, NeonButton, NeonCard, StatusBadge } from "@/components/ui";
import { ActivityService } from "@/lib/supabase-service";
import type { ActivityLog } from "@/types/database";

// Data stream animation
const DataStream = () => {
  const lines = Array.from({ length: 5 }, (_, i) => i);
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden opacity-30">
      {lines.map((i) => (
        <motion.div
          key={i}
          className="absolute h-px bg-neon-cyan/40"
          style={{ top: `${15 + i * 18}%`, left: 0, right: 0 }}
          initial={{ scaleX: 0, originX: 0 }}
          animate={{ scaleX: [0, 1, 0], originX: [0, 0, 1] }}
          transition={{
            duration: 4,
            delay: i * 0.5,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
      ))}
    </div>
  );
};

const activityIcons: Record<string, React.ReactNode> = {
  team_created: <Users className="w-4 h-4 text-neon-cyan" />,
  team_updated: <Users className="w-4 h-4 text-neon-cyan" />,
  team_deleted: <Users className="w-4 h-4 text-neon-red" />,
  device_approved: <Monitor className="w-4 h-4 text-neon-green" />,
  device_blocked: <Monitor className="w-4 h-4 text-neon-red" />,
  device_reset: <Monitor className="w-4 h-4 text-neon-orange" />,
  device_renamed: <Monitor className="w-4 h-4 text-neon-cyan" />,
  device_deleted: <Monitor className="w-4 h-4 text-neon-red" />,
  session_started: <Gamepad2 className="w-4 h-4 text-neon-green" />,
  session_ended: <Gamepad2 className="w-4 h-4 text-neon-cyan" />,
  game_started: <Gamepad2 className="w-4 h-4 text-neon-green" />,
  game_completed: <Trophy className="w-4 h-4 text-neon-cyan" />,
  score_updated: <Trophy className="w-4 h-4 text-neon-cyan" />,
  score_adjusted: <Trophy className="w-4 h-4 text-neon-orange" />,
  task_created: <Settings className="w-4 h-4 text-neon-green" />,
  task_updated: <Settings className="w-4 h-4 text-neon-cyan" />,
  task_deleted: <Settings className="w-4 h-4 text-neon-red" />,
  settings_updated: <Settings className="w-4 h-4 text-neon-purple" />,
  timer_started: <Clock className="w-4 h-4 text-neon-green" />,
  timer_paused: <Clock className="w-4 h-4 text-neon-orange" />,
  timer_reset: <Clock className="w-4 h-4 text-neon-red" />,
  admin_login: <CheckCircle className="w-4 h-4 text-neon-green" />,
  admin_logout: <XCircle className="w-4 h-4 text-foreground/50" />,
  error: <AlertTriangle className="w-4 h-4 text-neon-red" />,
  info: <Info className="w-4 h-4 text-neon-cyan" />,
};

const activityTypes = [
  { value: "all", label: "All Activities" },
  { value: "team", label: "Teams" },
  { value: "device", label: "Devices" },
  { value: "session", label: "Sessions" },
  { value: "game", label: "Games" },
  { value: "score", label: "Scores" },
  { value: "task", label: "Tasks" },
  { value: "settings", label: "Settings" },
  { value: "timer", label: "Timer" },
  { value: "admin", label: "Admin" },
];

export default function ActivityLogPage() {
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const pageSize = 50;

  const loadActivities = useCallback(
    async (reset = false) => {
      try {
        const currentPage = reset ? 1 : page;
        const data = await ActivityService.getAll(
          pageSize,
          (currentPage - 1) * pageSize
        );

        if (reset) {
          setActivities(data);
          setPage(1);
        } else {
          setActivities((prev) => [...prev, ...data]);
        }

        setHasMore(data.length === pageSize);
      } catch (error) {
        console.error("Failed to load activities:", error);
        toast.error("Failed to load activity log");
      } finally {
        setLoading(false);
      }
    },
    [page]
  );

  useEffect(() => {
    loadActivities(true);
  }, []);

  const handleLoadMore = () => {
    setPage((p) => p + 1);
    loadActivities();
  };

  const handleRefresh = () => {
    setLoading(true);
    loadActivities(true);
    toast.success("Activity log refreshed");
  };

  const handleClearAll = async () => {
    if (
      !confirm(
        "Are you sure you want to clear all activity logs? This cannot be undone."
      )
    ) {
      return;
    }

    try {
      await ActivityService.clearAll();
      setActivities([]);
      toast.success("Activity log cleared");
    } catch (error) {
      console.error("Clear error:", error);
      toast.error("Failed to clear activity log");
    }
  };

  const filteredActivities = activities.filter((activity) => {
    const matchesSearch =
      activity.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      activity.action.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesType =
      filterType === "all" || activity.action.startsWith(filterType);

    return matchesSearch && matchesType;
  });

  const getIcon = (action: string) => {
    if (activityIcons[action]) {
      return activityIcons[action];
    }
    // Check prefix
    for (const [key, icon] of Object.entries(activityIcons)) {
      if (action.startsWith(key.split("_")[0])) {
        return icon;
      }
    }
    return <Activity className="w-4 h-4" />;
  };

  const formatTimeAgo = (date: string) => {
    const now = new Date();
    const then = new Date(date);
    const diff = now.getTime() - then.getTime();

    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (minutes < 1) return "Just now";
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return then.toLocaleDateString();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-neon-cyan/30 border-t-neon-cyan rounded-full animate-spin mx-auto mb-4" />
          <p className="text-foreground/50">Loading activity log...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 relative">
      <DataStream />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
        <div>
          <div className="flex items-center gap-3">
            <motion.div
              className="p-2 rounded-lg bg-neon-purple/10 border border-neon-purple/30"
              whileHover={{ scale: 1.1 }}
              animate={{ rotate: [0, 5, -5, 0] }}
              transition={{ duration: 4, repeat: Infinity }}
            >
              <Activity className="w-6 h-6 text-neon-purple" />
            </motion.div>
            <GlitchText
              text="ACTIVITY LOG"
              as="h1"
              className="text-2xl md:text-3xl text-neon-cyan"
            />
          </div>
          <p className="text-foreground/50 text-sm mt-1 ml-14">
            {activities.length} activities recorded
          </p>
        </div>
        <div className="flex gap-2">
          <NeonButton
            variant="outline"
            onClick={handleRefresh}
            className="gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh
          </NeonButton>
          <NeonButton variant="red" onClick={handleClearAll} className="gap-2">
            <Trash2 className="w-4 h-4" />
            Clear All
          </NeonButton>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4 relative z-10">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-foreground/30" />
          <input
            type="text"
            placeholder="Search activities..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-background-secondary border border-border rounded-lg focus:border-neon-cyan"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-foreground/50" />
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="px-4 py-2 bg-background-secondary border border-border rounded-lg focus:border-neon-cyan"
          >
            {activityTypes.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Activity Timeline */}
      <div className="relative">
        {/* Timeline Line */}
        <div className="absolute left-6 top-0 bottom-0 w-px bg-border" />

        <div className="space-y-4">
          <AnimatePresence>
            {filteredActivities.map((activity, index) => (
              <motion.div
                key={activity.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                transition={{ delay: index * 0.02 }}
                className="relative pl-14"
              >
                {/* Icon */}
                <div className="absolute left-3 w-6 h-6 rounded-full bg-background border border-border flex items-center justify-center z-10">
                  {getIcon(activity.action)}
                </div>

                <NeonCard className="p-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <StatusBadge
                          status={activity.action.replace(/_/g, " ")}
                          variant={
                            activity.action.includes("delete") ||
                            activity.action.includes("block")
                              ? "error"
                              : activity.action.includes("create") ||
                                activity.action.includes("approve")
                              ? "success"
                              : "default"
                          }
                        />
                      </div>
                      <p className="text-foreground/70">
                        {activity.description}
                      </p>
                      {activity.metadata &&
                        Object.keys(activity.metadata).length > 0 && (
                          <div className="mt-2 text-xs text-foreground/40 font-mono">
                            {JSON.stringify(activity.metadata)}
                          </div>
                        )}
                    </div>
                    <div className="flex items-center gap-2 text-sm text-foreground/40">
                      <Clock className="w-3 h-3" />
                      <span
                        title={new Date(activity.created_at).toLocaleString()}
                      >
                        {formatTimeAgo(activity.created_at)}
                      </span>
                    </div>
                  </div>
                </NeonCard>
              </motion.div>
            ))}
          </AnimatePresence>

          {filteredActivities.length === 0 && (
            <div className="text-center py-12 pl-14">
              <Activity className="w-12 h-12 mx-auto text-foreground/20 mb-4" />
              <p className="text-foreground/50">
                {searchQuery || filterType !== "all"
                  ? "No activities match your filters"
                  : "No activities recorded yet"}
              </p>
            </div>
          )}

          {/* Load More */}
          {hasMore && filteredActivities.length > 0 && (
            <div className="text-center pt-4">
              <NeonButton variant="outline" onClick={handleLoadMore}>
                Load More
              </NeonButton>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
