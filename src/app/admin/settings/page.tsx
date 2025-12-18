"use client";

import React, { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import {
  Settings,
  Save,
  Gamepad2,
  Code,
  Box,
  Shield,
  RefreshCw,
  Loader2,
  CheckCircle,
  AlertTriangle,
  Grid3x3,
  Keyboard,
  Database,
  Globe,
  Eye,
  EyeOff,
  Lock,
  Unlock,
  Palette,
} from "lucide-react";
import toast from "react-hot-toast";
import { GlitchText, NeonButton, NeonCard } from "@/components/ui";
import { EventSettingsService, logActivity } from "@/lib/supabase-service";
import type { EventSettings } from "@/types/database";

export default function SettingsPage() {
  const [settings, setSettings] = useState<EventSettings | null>(null);
  const [globalSettings, setGlobalSettings] = useState({
    allow_registration: true,
    random_game_mode: false,
    hidden_timer: false,
    strict_penalties: false,
    lock_all_stations: false,
    stream_monitoring: true,
    anti_tab: true,
    auto_print: false,
    public_leaderboard: true,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    // Event
    event_name: "IT1-CAMP 2025",
    event_description: "",
    admin_password: "it1camp2025",
    // Timer (Legacy - kept for backward compatibility)
    game_duration_minutes: 30,
    warning_time_minutes: 5,
    auto_submit_on_timeout: true,
    random_task_mode: false,
    // Game Types
    code_enabled: true,
    draw_enabled: true,
    rubik_enabled: true,
    pattern_enabled: true,
    typing_enabled: true,
    sudoku_enabled: true,
    hanoi_enabled: true,
    // Scoring
    code_max_score: 100,
    draw_max_score: 100,
    rubik_max_score: 100,
    pattern_max_score: 100,
    typing_max_score: 100,
    sudoku_max_score: 100,
    hanoi_max_score: 100,
    // AI Settings
    ai_grading_enabled: true,
    openai_model: "gpt-4o-mini",
    // Security
    require_device_approval: true,
    allow_multiple_sessions: false,
    // Blind Mode
    single_player_blind: false,
    blind_countdown_seconds: 10,
    // Scoring Options
    exclude_rubik_from_total: false,
  });

  const loadSettings = useCallback(async () => {
    try {
      const eventData = await EventSettingsService.get();

      if (eventData) {
        setSettings(eventData);
        setFormData({
          event_name: eventData.event_name || "IT1-CAMP 2025",
          event_description: eventData.event_description || "",
          admin_password: eventData.admin_password || "it1camp2025",
          game_duration_minutes: eventData.game_duration_minutes || 30,
          warning_time_minutes: eventData.warning_time_minutes || 5,
          auto_submit_on_timeout: eventData.auto_submit_on_timeout ?? true,
          random_task_mode: eventData.random_task_mode ?? false,
          code_enabled: eventData.code_enabled ?? true,
          draw_enabled: eventData.draw_enabled ?? true,
          rubik_enabled: eventData.rubik_enabled ?? true,
          pattern_enabled: (eventData as any).pattern_enabled ?? true,
          typing_enabled: (eventData as any).typing_enabled ?? true,
          sudoku_enabled: (eventData as any).sudoku_enabled ?? true,
          hanoi_enabled: (eventData as any).hanoi_enabled ?? true,
          code_max_score: eventData.code_max_score || 100,
          draw_max_score: eventData.draw_max_score || 100,
          rubik_max_score: eventData.rubik_max_score || 100,
          pattern_max_score: (eventData as any).pattern_max_score || 100,
          typing_max_score: (eventData as any).typing_max_score || 100,
          sudoku_max_score: (eventData as any).sudoku_max_score || 100,
          hanoi_max_score: (eventData as any).hanoi_max_score || 100,
          ai_grading_enabled: eventData.ai_grading_enabled ?? true,
          openai_model: eventData.openai_model || "gpt-4o-mini",
          require_device_approval: eventData.require_device_approval ?? true,
          allow_multiple_sessions: eventData.allow_multiple_sessions ?? false,
          single_player_blind: eventData.single_player_blind ?? false,
          blind_countdown_seconds: eventData.blind_countdown_seconds ?? 10,
          exclude_rubik_from_total: eventData.exclude_rubik_from_total ?? false,
        });
      }
    } catch (error) {
      console.error("Failed to load settings:", error);
      toast.error("Failed to load settings");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await EventSettingsService.update(formData);
      await logActivity("settings_updated", "Event settings updated");
      toast.success("Settings saved successfully!");
      loadSettings();
    } catch (error) {
      console.error("Save error:", error);
      toast.error("Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  const handleGlobalSettingToggle = async (key: string, value: boolean) => {
    // Local state only - stored in localStorage for UI purposes
    setGlobalSettings((prev) => ({ ...prev, [key]: value }));
    localStorage.setItem(`setting_${key}`, String(value));
    toast.success(
      `${key.replace(/_/g, " ")} ${value ? "enabled" : "disabled"}`
    );
  };

  // Load global settings from localStorage on mount
  useEffect(() => {
    const keys = [
      "allow_registration",
      "random_game_mode",
      "hidden_timer",
      "strict_penalties",
      "lock_all_stations",
      "stream_monitoring",
      "anti_tab",
      "auto_print",
      "public_leaderboard",
    ];
    const savedSettings: Record<string, boolean> = {};
    keys.forEach((key) => {
      const saved = localStorage.getItem(`setting_${key}`);
      if (saved !== null) {
        savedSettings[key] = saved === "true";
      }
    });
    if (Object.keys(savedSettings).length > 0) {
      setGlobalSettings((prev) => ({ ...prev, ...savedSettings }));
    }
  }, []);

  const handleReset = () => {
    if (!settings) return;
    setFormData({
      event_name: settings.event_name || "IT1-CAMP 2025",
      event_description: settings.event_description || "",
      admin_password: settings.admin_password || "it1camp2025",
      game_duration_minutes: settings.game_duration_minutes || 30,
      warning_time_minutes: settings.warning_time_minutes || 5,
      auto_submit_on_timeout: settings.auto_submit_on_timeout ?? true,
      random_task_mode: settings.random_task_mode ?? false,
      code_enabled: settings.code_enabled ?? true,
      draw_enabled: settings.draw_enabled ?? true,
      rubik_enabled: settings.rubik_enabled ?? true,
      pattern_enabled: (settings as any).pattern_enabled ?? true,
      typing_enabled: (settings as any).typing_enabled ?? true,
      sudoku_enabled: (settings as any).sudoku_enabled ?? true,
      hanoi_enabled: (settings as any).hanoi_enabled ?? true,
      code_max_score: settings.code_max_score || 100,
      draw_max_score: settings.draw_max_score || 100,
      rubik_max_score: settings.rubik_max_score || 100,
      pattern_max_score: (settings as any).pattern_max_score || 100,
      typing_max_score: (settings as any).typing_max_score || 100,
      sudoku_max_score: (settings as any).sudoku_max_score || 100,
      hanoi_max_score: (settings as any).hanoi_max_score || 100,
      ai_grading_enabled: settings.ai_grading_enabled ?? true,
      openai_model: settings.openai_model || "gpt-4o-mini",
      require_device_approval: settings.require_device_approval ?? true,
      allow_multiple_sessions: settings.allow_multiple_sessions ?? false,
      single_player_blind: settings.single_player_blind ?? false,
      blind_countdown_seconds: settings.blind_countdown_seconds ?? 10,
      exclude_rubik_from_total: settings.exclude_rubik_from_total ?? false,
    });
    toast.success("Settings reset to saved values");
  };

  const Toggle = ({
    checked,
    onChange,
    disabled = false,
  }: {
    checked: boolean;
    onChange: (v: boolean) => void;
    disabled?: boolean;
  }) => (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      disabled={disabled}
      className={`relative w-12 h-6 rounded-full transition-colors ${
        checked ? "bg-neon-cyan" : "bg-background-secondary"
      } ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
    >
      <motion.div
        className="absolute top-1 w-4 h-4 bg-white rounded-full"
        animate={{ left: checked ? "28px" : "4px" }}
        transition={{ type: "spring", stiffness: 500, damping: 30 }}
      />
    </button>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-neon-cyan/30 border-t-neon-cyan rounded-full animate-spin mx-auto mb-4" />
          <p className="text-foreground/50">Loading settings...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <GlitchText
            text="SETTINGS"
            as="h1"
            className="text-2xl md:text-3xl text-neon-cyan"
          />
          <p className="text-foreground/50 text-sm mt-1">
            Configure event and game settings
          </p>
        </div>
        <div className="flex gap-2">
          <NeonButton variant="outline" onClick={handleReset}>
            <RefreshCw className="w-4 h-4" />
            Reset
          </NeonButton>
          <NeonButton variant="cyan" onClick={handleSave} disabled={saving}>
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            Save Changes
          </NeonButton>
        </div>
      </div>

      {/* Global Quick Settings */}
      <NeonCard className="p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 rounded-lg bg-neon-purple/10 border border-neon-purple/30">
            <Globe className="w-5 h-5 text-neon-purple" />
          </div>
          <h2 className="text-lg font-medium">Quick Controls</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Registration */}
          <div className="flex items-center justify-between p-4 rounded-lg bg-background-secondary">
            <div className="flex items-center gap-3">
              <Unlock
                className={`w-5 h-5 ${
                  globalSettings.allow_registration
                    ? "text-neon-green"
                    : "text-neon-red"
                }`}
              />
              <div>
                <p className="font-medium">Allow Registration</p>
                <p className="text-xs text-foreground/50">
                  Teams can register new accounts
                </p>
              </div>
            </div>
            <Toggle
              checked={globalSettings.allow_registration}
              onChange={(v) =>
                handleGlobalSettingToggle("allow_registration", v)
              }
            />
          </div>

          {/* Lock Stations */}
          <div className="flex items-center justify-between p-4 rounded-lg bg-background-secondary">
            <div className="flex items-center gap-3">
              <Lock
                className={`w-5 h-5 ${
                  globalSettings.lock_all_stations
                    ? "text-neon-red"
                    : "text-neon-green"
                }`}
              />
              <div>
                <p className="font-medium">Lock All Stations</p>
                <p className="text-xs text-foreground/50">
                  Prevent all gameplay
                </p>
              </div>
            </div>
            <Toggle
              checked={globalSettings.lock_all_stations}
              onChange={(v) =>
                handleGlobalSettingToggle("lock_all_stations", v)
              }
            />
          </div>

          {/* Public Leaderboard */}
          <div className="flex items-center justify-between p-4 rounded-lg bg-background-secondary">
            <div className="flex items-center gap-3">
              {globalSettings.public_leaderboard ? (
                <Eye className="w-5 h-5 text-neon-cyan" />
              ) : (
                <EyeOff className="w-5 h-5 text-foreground/50" />
              )}
              <div>
                <p className="font-medium">Public Leaderboard</p>
                <p className="text-xs text-foreground/50">
                  Show rankings publicly
                </p>
              </div>
            </div>
            <Toggle
              checked={globalSettings.public_leaderboard}
              onChange={(v) =>
                handleGlobalSettingToggle("public_leaderboard", v)
              }
            />
          </div>

          {/* Random Game Mode */}
          <div className="flex items-center justify-between p-4 rounded-lg bg-background-secondary">
            <div className="flex items-center gap-3">
              <Gamepad2 className="w-5 h-5 text-neon-orange" />
              <div>
                <p className="font-medium">Random Game Mode</p>
                <p className="text-xs text-foreground/50">
                  Random task assignment
                </p>
              </div>
            </div>
            <Toggle
              checked={globalSettings.random_game_mode}
              onChange={(v) => handleGlobalSettingToggle("random_game_mode", v)}
            />
          </div>

          {/* Anti-Tab */}
          <div className="flex items-center justify-between p-4 rounded-lg bg-background-secondary">
            <div className="flex items-center gap-3">
              <Shield className="w-5 h-5 text-neon-yellow" />
              <div>
                <p className="font-medium">Anti-Tab Detection</p>
                <p className="text-xs text-foreground/50">
                  Detect tab switching
                </p>
              </div>
            </div>
            <Toggle
              checked={globalSettings.anti_tab}
              onChange={(v) => handleGlobalSettingToggle("anti_tab", v)}
            />
          </div>

          {/* Hidden Timer */}
          <div className="flex items-center justify-between p-4 rounded-lg bg-background-secondary">
            <div className="flex items-center gap-3">
              <EyeOff className="w-5 h-5 text-foreground/50" />
              <div>
                <p className="font-medium">Hidden Timer</p>
                <p className="text-xs text-foreground/50">
                  Hide countdown from players
                </p>
              </div>
            </div>
            <Toggle
              checked={globalSettings.hidden_timer}
              onChange={(v) => handleGlobalSettingToggle("hidden_timer", v)}
            />
          </div>
        </div>
      </NeonCard>

      {/* Event Settings */}
      <NeonCard className="p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 rounded-lg bg-neon-cyan/10 border border-neon-cyan/30">
            <Settings className="w-5 h-5 text-neon-cyan" />
          </div>
          <h2 className="text-lg font-medium">Event Information</h2>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">Event Name</label>
            <input
              type="text"
              value={formData.event_name}
              onChange={(e) =>
                setFormData({ ...formData, event_name: e.target.value })
              }
              className="w-full px-4 py-2 bg-background-secondary border border-border rounded-lg focus:border-neon-cyan focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">
              Event Description
            </label>
            <textarea
              value={formData.event_description}
              onChange={(e) =>
                setFormData({ ...formData, event_description: e.target.value })
              }
              className="w-full px-4 py-2 bg-background-secondary border border-border rounded-lg focus:border-neon-cyan focus:outline-none min-h-[80px]"
              placeholder="Brief description of the event..."
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">
              Admin Password
            </label>
            <input
              type="password"
              value={formData.admin_password}
              onChange={(e) =>
                setFormData({ ...formData, admin_password: e.target.value })
              }
              className="w-full px-4 py-2 bg-background-secondary border border-border rounded-lg focus:border-neon-cyan focus:outline-none font-mono"
              placeholder="Enter admin password"
              autoComplete="new-password"
            />
            <p className="text-xs text-foreground/40 mt-1">
              ⚠️ This password is used for admin login. Change it regularly for
              security.
            </p>
          </div>
        </div>
      </NeonCard>

      {/* Game Types */}
      <NeonCard className="p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 rounded-lg bg-neon-purple/10 border border-neon-purple/30">
            <Gamepad2 className="w-5 h-5 text-neon-purple" />
          </div>
          <h2 className="text-lg font-medium">Game Types & Scoring</h2>
        </div>

        <div className="space-y-3">
          {/* Code Challenge */}
          <div className="flex items-center justify-between p-4 rounded-lg bg-background-secondary">
            <div className="flex items-center gap-3">
              <Code className="w-5 h-5 text-neon-cyan" />
              <div>
                <p className="font-medium">Code Challenge</p>
                <p className="text-xs text-foreground/50">
                  Programming with Piston API
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <label className="text-xs text-foreground/50">Max:</label>
                <input
                  type="number"
                  value={formData.code_max_score}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      code_max_score: parseInt(e.target.value) || 100,
                    })
                  }
                  className="w-16 px-2 py-1 bg-background border border-border rounded text-center text-sm"
                  min={1}
                />
              </div>
              <Toggle
                checked={formData.code_enabled}
                onChange={(v) => setFormData({ ...formData, code_enabled: v })}
              />
            </div>
          </div>

          {/* Draw Challenge */}
          <div className="flex items-center justify-between p-4 rounded-lg bg-background-secondary">
            <div className="flex items-center gap-3">
              <Palette className="w-5 h-5 text-neon-green" />
              <div>
                <p className="font-medium">Draw Challenge</p>
                <p className="text-xs text-foreground/50">AI-graded drawing</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <label className="text-xs text-foreground/50">Max:</label>
                <input
                  type="number"
                  value={formData.draw_max_score}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      draw_max_score: parseInt(e.target.value) || 100,
                    })
                  }
                  className="w-16 px-2 py-1 bg-background border border-border rounded text-center text-sm"
                  min={1}
                />
              </div>
              <Toggle
                checked={formData.draw_enabled}
                onChange={(v) => setFormData({ ...formData, draw_enabled: v })}
              />
            </div>
          </div>

          {/* Rubik Challenge */}
          <div className="flex items-center justify-between p-4 rounded-lg bg-background-secondary">
            <div className="flex items-center gap-3">
              <Box className="w-5 h-5 text-neon-purple" />
              <div>
                <p className="font-medium">Rubik Challenge</p>
                <p className="text-xs text-foreground/50">Speedcubing timer</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <label className="text-xs text-foreground/50">Max:</label>
                <input
                  type="number"
                  value={formData.rubik_max_score}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      rubik_max_score: parseInt(e.target.value) || 100,
                    })
                  }
                  className="w-16 px-2 py-1 bg-background border border-border rounded text-center text-sm"
                  min={1}
                />
              </div>
              <Toggle
                checked={formData.rubik_enabled}
                onChange={(v) => setFormData({ ...formData, rubik_enabled: v })}
              />
            </div>
          </div>

          {/* Pattern Memory */}
          <div className="flex items-center justify-between p-4 rounded-lg bg-background-secondary">
            <div className="flex items-center gap-3">
              <Grid3x3 className="w-5 h-5 text-neon-orange" />
              <div>
                <p className="font-medium">Pattern Memory</p>
                <p className="text-xs text-foreground/50">
                  Memory pattern game
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <label className="text-xs text-foreground/50">Max:</label>
                <input
                  type="number"
                  value={formData.pattern_max_score}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      pattern_max_score: parseInt(e.target.value) || 100,
                    })
                  }
                  className="w-16 px-2 py-1 bg-background border border-border rounded text-center text-sm"
                  min={1}
                />
              </div>
              <Toggle
                checked={formData.pattern_enabled}
                onChange={(v) =>
                  setFormData({ ...formData, pattern_enabled: v })
                }
              />
            </div>
          </div>

          {/* Typing Speed */}
          <div className="flex items-center justify-between p-4 rounded-lg bg-background-secondary">
            <div className="flex items-center gap-3">
              <Keyboard className="w-5 h-5 text-neon-yellow" />
              <div>
                <p className="font-medium">Typing Speed</p>
                <p className="text-xs text-foreground/50">Speed typing test</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <label className="text-xs text-foreground/50">Max:</label>
                <input
                  type="number"
                  value={formData.typing_max_score}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      typing_max_score: parseInt(e.target.value) || 100,
                    })
                  }
                  className="w-16 px-2 py-1 bg-background border border-border rounded text-center text-sm"
                  min={1}
                />
              </div>
              <Toggle
                checked={formData.typing_enabled}
                onChange={(v) =>
                  setFormData({ ...formData, typing_enabled: v })
                }
              />
            </div>
          </div>

          {/* Sudoku */}
          <div className="flex items-center justify-between p-4 rounded-lg bg-background-secondary">
            <div className="flex items-center gap-3">
              <Grid3x3 className="w-5 h-5 text-neon-cyan" />
              <div>
                <p className="font-medium">Sudoku Puzzle</p>
                <p className="text-xs text-foreground/50">Number puzzle game</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <label className="text-xs text-foreground/50">Max:</label>
                <input
                  type="number"
                  value={formData.sudoku_max_score}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      sudoku_max_score: parseInt(e.target.value) || 100,
                    })
                  }
                  className="w-16 px-2 py-1 bg-background border border-border rounded text-center text-sm"
                  min={1}
                />
              </div>
              <Toggle
                checked={formData.sudoku_enabled}
                onChange={(v) =>
                  setFormData({ ...formData, sudoku_enabled: v })
                }
              />
            </div>
          </div>

          {/* Tower of Hanoi */}
          <div className="flex items-center justify-between p-4 rounded-lg bg-background-secondary">
            <div className="flex items-center gap-3">
              <Database className="w-5 h-5 text-neon-purple" />
              <div>
                <p className="font-medium">Tower of Hanoi</p>
                <p className="text-xs text-foreground/50">Logic puzzle game</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <label className="text-xs text-foreground/50">Max:</label>
                <input
                  type="number"
                  value={formData.hanoi_max_score}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      hanoi_max_score: parseInt(e.target.value) || 100,
                    })
                  }
                  className="w-16 px-2 py-1 bg-background border border-border rounded text-center text-sm"
                  min={1}
                />
              </div>
              <Toggle
                checked={formData.hanoi_enabled}
                onChange={(v) => setFormData({ ...formData, hanoi_enabled: v })}
              />
            </div>
          </div>
        </div>
      </NeonCard>

      {/* Scoring Options */}
      <NeonCard className="p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 rounded-lg bg-neon-yellow/10 border border-neon-yellow/30">
            <Database className="w-5 h-5 text-neon-yellow" />
          </div>
          <h2 className="text-lg font-medium">Scoring Options</h2>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 rounded-lg bg-background-secondary">
            <div>
              <p className="font-medium">Exclude Rubik from Total Score</p>
              <p className="text-sm text-foreground/50">
                Don't count Rubik scores in leaderboard (self-graded game)
              </p>
            </div>
            <Toggle
              checked={formData.exclude_rubik_from_total}
              onChange={(v) =>
                setFormData({ ...formData, exclude_rubik_from_total: v })
              }
            />
          </div>
        </div>
      </NeonCard>

      {/* AI Settings */}
      <NeonCard className="p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 rounded-lg bg-neon-green/10 border border-neon-green/30">
            <CheckCircle className="w-5 h-5 text-neon-green" />
          </div>
          <h2 className="text-lg font-medium">AI Grading</h2>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 rounded-lg bg-background-secondary">
            <div>
              <p className="font-medium">AI Grading Enabled</p>
              <p className="text-sm text-foreground/50">
                Use OpenAI to grade drawings
              </p>
            </div>
            <Toggle
              checked={formData.ai_grading_enabled}
              onChange={(v) =>
                setFormData({ ...formData, ai_grading_enabled: v })
              }
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">
              OpenAI Model
            </label>
            <select
              value={formData.openai_model}
              onChange={(e) =>
                setFormData({ ...formData, openai_model: e.target.value })
              }
              className="w-full px-4 py-2 bg-background-secondary border border-border rounded-lg focus:border-neon-cyan focus:outline-none"
              disabled={!formData.ai_grading_enabled}
            >
              <option value="gpt-4o">GPT-4o (Best)</option>
              <option value="gpt-4o-mini">GPT-4o Mini (Fast)</option>
              <option value="gpt-4-turbo">GPT-4 Turbo</option>
            </select>
          </div>
        </div>
      </NeonCard>

      {/* Security Settings */}
      <NeonCard className="p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 rounded-lg bg-neon-red/10 border border-neon-red/30">
            <Shield className="w-5 h-5 text-neon-red" />
          </div>
          <h2 className="text-lg font-medium">Security</h2>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 rounded-lg bg-background-secondary">
            <div>
              <p className="font-medium">Require Device Approval</p>
              <p className="text-sm text-foreground/50">
                Devices must be approved before playing
              </p>
            </div>
            <Toggle
              checked={formData.require_device_approval}
              onChange={(v) =>
                setFormData({ ...formData, require_device_approval: v })
              }
            />
          </div>

          <div className="flex items-center justify-between p-4 rounded-lg bg-background-secondary">
            <div>
              <p className="font-medium">Allow Multiple Sessions</p>
              <p className="text-sm text-foreground/50">
                Teams can play on multiple devices simultaneously
              </p>
            </div>
            <Toggle
              checked={formData.allow_multiple_sessions}
              onChange={(v) =>
                setFormData({ ...formData, allow_multiple_sessions: v })
              }
            />
          </div>

          <div className="flex items-center justify-between p-4 rounded-lg bg-background-secondary">
            <div>
              <p className="font-medium flex items-center gap-2">
                <EyeOff className="w-4 h-4 text-neon-orange" />
                Single Player Blind Mode
              </p>
              <p className="text-sm text-foreground/50">
                Hide the play area after countdown when only 1 player
              </p>
            </div>
            <Toggle
              checked={formData.single_player_blind}
              onChange={(v) =>
                setFormData({ ...formData, single_player_blind: v })
              }
            />
          </div>

          {formData.single_player_blind && (
            <div className="p-4 rounded-lg bg-background-secondary">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Blind Countdown (seconds)</p>
                  <p className="text-sm text-foreground/50">
                    Time before screen is hidden
                  </p>
                </div>
                <input
                  type="number"
                  min="3"
                  max="60"
                  value={formData.blind_countdown_seconds}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      blind_countdown_seconds: Math.max(
                        3,
                        Math.min(60, parseInt(e.target.value) || 10)
                      ),
                    })
                  }
                  className="w-20 px-3 py-2 bg-background border border-border rounded-lg text-center focus:border-neon-cyan focus:outline-none"
                />
              </div>
            </div>
          )}

          <div className="flex items-center justify-between p-4 rounded-lg bg-background-secondary">
            <div>
              <p className="font-medium">Strict Penalties</p>
              <p className="text-sm text-foreground/50">
                Apply stricter penalties for rule violations
              </p>
            </div>
            <Toggle
              checked={globalSettings.strict_penalties}
              onChange={(v) => handleGlobalSettingToggle("strict_penalties", v)}
            />
          </div>
        </div>
      </NeonCard>

      {/* Environment Info */}
      <NeonCard className="p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 rounded-lg bg-neon-orange/10 border border-neon-orange/30">
            <AlertTriangle className="w-5 h-5 text-neon-orange" />
          </div>
          <h2 className="text-lg font-medium">Environment Variables</h2>
        </div>

        <div className="p-4 rounded-lg bg-background-secondary">
          <p className="text-sm text-foreground/60 mb-3">
            Make sure these environment variables are configured in your{" "}
            <code className="px-1.5 py-0.5 bg-background rounded text-neon-cyan">
              .env.local
            </code>{" "}
            file:
          </p>
          <ul className="text-sm font-mono space-y-1 text-foreground/50">
            <li className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-neon-green" />
              NEXT_PUBLIC_SUPABASE_URL
            </li>
            <li className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-neon-green" />
              NEXT_PUBLIC_SUPABASE_ANON_KEY
            </li>
            <li className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-neon-yellow" />
              OPENAI_API_KEY (for AI grading)
            </li>
            <li className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-neon-yellow" />
              PISTON_API_URL (for code execution)
            </li>
            <li className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-neon-yellow" />
              CLOUDINARY_* (for image uploads)
            </li>
          </ul>
        </div>
      </NeonCard>
    </div>
  );
}
