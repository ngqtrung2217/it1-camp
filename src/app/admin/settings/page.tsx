"use client";

import React, { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import {
  Settings,
  Save,
  Clock,
  Gamepad2,
  Image,
  Code,
  Box,
  Shield,
  RefreshCw,
  Loader2,
  CheckCircle,
  AlertTriangle,
} from "lucide-react";
import toast from "react-hot-toast";
import { GlitchText, NeonButton, NeonCard } from "@/components/ui";
import { EventSettingsService, logActivity } from "@/lib/supabase-service";
import type { EventSettings } from "@/types/database";

export default function SettingsPage() {
  const [settings, setSettings] = useState<EventSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    // Event
    event_name: "IT1-CAMP 2025",
    event_description: "",
    admin_password: "it1camp2025",
    // Timer
    game_duration_minutes: 30,
    warning_time_minutes: 5,
    auto_submit_on_timeout: true,
    random_task_mode: false,
    // Game Types
    code_enabled: true,
    draw_enabled: true,
    rubik_enabled: true,
    // Scoring
    code_max_score: 100,
    draw_max_score: 100,
    rubik_max_score: 100,
    // AI Settings
    ai_grading_enabled: true,
    openai_model: "gpt-4-vision-preview",
    // Security
    require_device_approval: true,
    allow_multiple_sessions: false,
  });

  const loadSettings = useCallback(async () => {
    try {
      const data = await EventSettingsService.get();
      if (data) {
        setSettings(data);
        setFormData({
          event_name: data.event_name || "IT1-CAMP 2025",
          event_description: data.event_description || "",
          admin_password: data.admin_password || "it1camp2025",
          game_duration_minutes: data.game_duration_minutes || 30,
          warning_time_minutes: data.warning_time_minutes || 5,
          auto_submit_on_timeout: data.auto_submit_on_timeout ?? true,
          random_task_mode: data.random_task_mode ?? false,
          code_enabled: data.code_enabled ?? true,
          draw_enabled: data.draw_enabled ?? true,
          rubik_enabled: data.rubik_enabled ?? true,
          code_max_score: data.code_max_score || 100,
          draw_max_score: data.draw_max_score || 100,
          rubik_max_score: data.rubik_max_score || 100,
          ai_grading_enabled: data.ai_grading_enabled ?? true,
          openai_model: data.openai_model || "gpt-4-vision-preview",
          require_device_approval: data.require_device_approval ?? true,
          allow_multiple_sessions: data.allow_multiple_sessions ?? false,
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
      code_max_score: settings.code_max_score || 100,
      draw_max_score: settings.draw_max_score || 100,
      rubik_max_score: settings.rubik_max_score || 100,
      ai_grading_enabled: settings.ai_grading_enabled ?? true,
      openai_model: settings.openai_model || "gpt-4-vision-preview",
      require_device_approval: settings.require_device_approval ?? true,
      allow_multiple_sessions: settings.allow_multiple_sessions ?? false,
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
              className="w-full px-4 py-2 bg-background-secondary border border-border rounded-lg focus:border-neon-cyan"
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
              className="w-full px-4 py-2 bg-background-secondary border border-border rounded-lg focus:border-neon-cyan min-h-[80px]"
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
              className="w-full px-4 py-2 bg-background-secondary border border-border rounded-lg focus:border-neon-cyan font-mono"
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

      {/* Timer Settings */}
      <NeonCard className="p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 rounded-lg bg-neon-orange/10 border border-neon-orange/30">
            <Clock className="w-5 h-5 text-neon-orange" />
          </div>
          <h2 className="text-lg font-medium">Timer Settings</h2>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">
                Game Duration (minutes)
              </label>
              <input
                type="number"
                value={formData.game_duration_minutes}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    game_duration_minutes: parseInt(e.target.value) || 30,
                  })
                }
                className="w-full px-4 py-2 bg-background-secondary border border-border rounded-lg focus:border-neon-cyan"
                min={1}
                max={120}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">
                Warning Time (minutes)
              </label>
              <input
                type="number"
                value={formData.warning_time_minutes}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    warning_time_minutes: parseInt(e.target.value) || 5,
                  })
                }
                className="w-full px-4 py-2 bg-background-secondary border border-border rounded-lg focus:border-neon-cyan"
                min={1}
                max={30}
              />
            </div>
          </div>
          <div className="flex items-center justify-between p-4 rounded-lg bg-background-secondary">
            <div>
              <p className="font-medium">Auto-submit on Timeout</p>
              <p className="text-sm text-foreground/50">
                Automatically submit work when time runs out
              </p>
            </div>
            <Toggle
              checked={formData.auto_submit_on_timeout}
              onChange={(v) =>
                setFormData({ ...formData, auto_submit_on_timeout: v })
              }
            />
          </div>
        </div>
      </NeonCard>

      {/* Game Types */}
      <NeonCard className="p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 rounded-lg bg-neon-purple/10 border border-neon-purple/30">
            <Gamepad2 className="w-5 h-5 text-neon-purple" />
          </div>
          <h2 className="text-lg font-medium">Game Types</h2>
        </div>

        <div className="space-y-4">
          {/* Code */}
          <div className="flex items-center justify-between p-4 rounded-lg bg-background-secondary">
            <div className="flex items-center gap-3">
              <Code className="w-5 h-5 text-neon-cyan" />
              <div>
                <p className="font-medium">Code Challenge</p>
                <p className="text-sm text-foreground/50">
                  Programming tasks with Judge0
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <label className="text-sm text-foreground/50">Max:</label>
                <input
                  type="number"
                  value={formData.code_max_score}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      code_max_score: parseInt(e.target.value) || 100,
                    })
                  }
                  className="w-20 px-2 py-1 bg-background border border-border rounded text-center"
                  min={1}
                />
              </div>
              <Toggle
                checked={formData.code_enabled}
                onChange={(v) => setFormData({ ...formData, code_enabled: v })}
              />
            </div>
          </div>

          {/* Draw */}
          <div className="flex items-center justify-between p-4 rounded-lg bg-background-secondary">
            <div className="flex items-center gap-3">
              <Image className="w-5 h-5 text-neon-green" />
              <div>
                <p className="font-medium">Draw Challenge</p>
                <p className="text-sm text-foreground/50">
                  AI-graded drawing tasks
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <label className="text-sm text-foreground/50">Max:</label>
                <input
                  type="number"
                  value={formData.draw_max_score}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      draw_max_score: parseInt(e.target.value) || 100,
                    })
                  }
                  className="w-20 px-2 py-1 bg-background border border-border rounded text-center"
                  min={1}
                />
              </div>
              <Toggle
                checked={formData.draw_enabled}
                onChange={(v) => setFormData({ ...formData, draw_enabled: v })}
              />
            </div>
          </div>

          {/* Rubik */}
          <div className="flex items-center justify-between p-4 rounded-lg bg-background-secondary">
            <div className="flex items-center gap-3">
              <Box className="w-5 h-5 text-neon-orange" />
              <div>
                <p className="font-medium">Rubik Challenge</p>
                <p className="text-sm text-foreground/50">
                  Pattern matching game
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <label className="text-sm text-foreground/50">Max:</label>
                <input
                  type="number"
                  value={formData.rubik_max_score}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      rubik_max_score: parseInt(e.target.value) || 100,
                    })
                  }
                  className="w-20 px-2 py-1 bg-background border border-border rounded text-center"
                  min={1}
                />
              </div>
              <Toggle
                checked={formData.rubik_enabled}
                onChange={(v) => setFormData({ ...formData, rubik_enabled: v })}
              />
            </div>
          </div>

          {/* Random Task Mode */}
          <div className="flex items-center justify-between p-4 rounded-lg bg-background-secondary border-2 border-neon-purple/30">
            <div>
              <p className="font-medium">Random Task Selection</p>
              <p className="text-sm text-foreground/50">
                Enable random task assignment at stations
              </p>
            </div>
            <Toggle
              checked={formData.random_task_mode}
              onChange={(v) =>
                setFormData({ ...formData, random_task_mode: v })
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
              className="w-full px-4 py-2 bg-background-secondary border border-border rounded-lg focus:border-neon-cyan"
              disabled={!formData.ai_grading_enabled}
            >
              <option value="gpt-4-vision-preview">GPT-4 Vision Preview</option>
              <option value="gpt-4o">GPT-4o</option>
              <option value="gpt-4o-mini">GPT-4o Mini</option>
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

          <div className="p-4 rounded-lg bg-neon-orange/10 border border-neon-orange/30">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-neon-orange flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-neon-orange">
                  Environment Variables
                </p>
                <p className="text-sm text-foreground/50 mt-1">
                  Make sure the following environment variables are configured:
                </p>
                <ul className="text-sm text-foreground/50 mt-2 space-y-1 font-mono">
                  <li>• ADMIN_PASSWORD</li>
                  <li>• OPENAI_API_KEY</li>
                  <li>• JUDGE0_API_URL</li>
                  <li>• CLOUDINARY_CLOUD_NAME</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </NeonCard>
    </div>
  );
}
