"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import {
  Settings,
  Monitor,
  Users,
  Trophy,
  Activity,
  Lock,
  Unlock,
  Power,
  Wifi,
  WifiOff,
  Eye,
  EyeOff,
  AlertTriangle,
  Printer,
  BarChart3,
} from "lucide-react";
import {
  NeonCard,
  NeonButton,
  GlitchText,
  ToggleSwitch,
  StatusBadge,
  getStatusVariant,
} from "@/components/ui";
import { SettingKey, DEFAULT_SETTINGS } from "@/types/database";

interface SettingConfig {
  key: SettingKey;
  label: string;
  description: string;
  icon: React.ReactNode;
  category: "flow" | "device" | "utility";
}

const SETTINGS_CONFIG: SettingConfig[] = [
  // Game Flow Controls
  {
    key: "allow_registration",
    label: "Allow Self-Registration",
    description: "Let stations register teams themselves",
    icon: <Users className="w-4 h-4" />,
    category: "flow",
  },
  {
    key: "random_game_mode",
    label: "Random Game Mode",
    description: "Randomly assign games instead of letting teams choose",
    icon: <Activity className="w-4 h-4" />,
    category: "flow",
  },
  {
    key: "hidden_timer",
    label: "Hidden Timer",
    description: "Hide countdown timer from players",
    icon: <EyeOff className="w-4 h-4" />,
    category: "flow",
  },
  {
    key: "strict_penalties",
    label: "Strict Penalties",
    description: "Enable heavy score deduction for mistakes",
    icon: <AlertTriangle className="w-4 h-4" />,
    category: "flow",
  },
  // Device & Security
  {
    key: "lock_all_stations",
    label: "Lock All Stations",
    description: "Pause all stations with system lock screen",
    icon: <Lock className="w-4 h-4" />,
    category: "device",
  },
  {
    key: "stream_monitoring",
    label: "Stream Monitoring",
    description: "Enable live screen streaming from stations",
    icon: <Monitor className="w-4 h-4" />,
    category: "device",
  },
  {
    key: "anti_tab",
    label: "Anti-Tab Switch",
    description: "Auto-submit when player switches browser tabs",
    icon: <Eye className="w-4 h-4" />,
    category: "device",
  },
  // Utility
  {
    key: "auto_print",
    label: "Auto Print",
    description: "Automatically print results after grading",
    icon: <Printer className="w-4 h-4" />,
    category: "utility",
  },
  {
    key: "public_leaderboard",
    label: "Public Leaderboard",
    description: "Show leaderboard to all stations",
    icon: <BarChart3 className="w-4 h-4" />,
    category: "utility",
  },
];

interface MasterControlPanelProps {
  settings: Record<SettingKey, boolean>;
  onSettingChange: (key: SettingKey, value: boolean) => void;
  className?: string;
}

export function MasterControlPanel({
  settings,
  onSettingChange,
  className,
}: MasterControlPanelProps) {
  const categories = [
    {
      id: "flow",
      label: "Game Flow Controls",
      icon: <Activity className="w-5 h-5" />,
    },
    {
      id: "device",
      label: "Device & Security",
      icon: <Lock className="w-5 h-5" />,
    },
    { id: "utility", label: "Utility", icon: <Settings className="w-5 h-5" /> },
  ];

  return (
    <NeonCard variant="cyan" className={cn("p-6", className)}>
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 rounded-lg bg-neon-cyan/10 border border-neon-cyan/30">
          <Settings className="w-6 h-6 text-neon-cyan" />
        </div>
        <div>
          <GlitchText
            text="MASTER CONTROL"
            as="h2"
            className="text-xl text-neon-cyan"
          />
          <p className="text-xs text-foreground/50">System-wide toggles</p>
        </div>
      </div>

      <div className="space-y-6">
        {categories.map((category) => (
          <div key={category.id}>
            <div className="flex items-center gap-2 mb-3 text-foreground/70">
              {category.icon}
              <span className="text-sm font-medium uppercase tracking-wider">
                {category.label}
              </span>
            </div>
            <div className="space-y-3">
              {SETTINGS_CONFIG.filter((s) => s.category === category.id).map(
                (setting) => (
                  <motion.div
                    key={setting.key}
                    whileHover={{ x: 4 }}
                    className="flex items-center justify-between p-3 rounded-lg bg-background-secondary/50 border border-border hover:border-neon-cyan/30 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="text-foreground/50">{setting.icon}</div>
                      <div>
                        <div className="text-sm font-medium">
                          {setting.label}
                        </div>
                        <div className="text-xs text-foreground/40">
                          {setting.description}
                        </div>
                      </div>
                    </div>
                    <ToggleSwitch
                      checked={settings[setting.key]}
                      onChange={(checked) =>
                        onSettingChange(setting.key, checked)
                      }
                      size="sm"
                    />
                  </motion.div>
                )
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="mt-6 pt-6 border-t border-border">
        <div className="flex flex-wrap gap-3">
          <NeonButton
            variant={settings.lock_all_stations ? "red" : "outline"}
            size="sm"
            icon={settings.lock_all_stations ? <Unlock /> : <Lock />}
            onClick={() =>
              onSettingChange("lock_all_stations", !settings.lock_all_stations)
            }
          >
            {settings.lock_all_stations ? "Unlock All" : "Lock All"}
          </NeonButton>
          <NeonButton
            variant="outline"
            size="sm"
            icon={<Power />}
            onClick={() => {
              // Reset all settings to defaults
              Object.entries(DEFAULT_SETTINGS).forEach(([key, value]) => {
                onSettingChange(key as SettingKey, value);
              });
            }}
          >
            Reset Defaults
          </NeonButton>
        </div>
      </div>
    </NeonCard>
  );
}
