"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import toast from "react-hot-toast";
import { v4 as uuidv4 } from "uuid";
import {
  Code,
  Palette,
  Box,
  Trophy,
  Users,
  Play,
  ArrowRight,
  Lock,
  UserPlus,
  Pin,
  EyeOff,
  Eye,
  Zap,
  Target,
  Gamepad2,
  Cpu,
  Wifi,
  Server,
  Activity,
  Shield,
  Rocket,
} from "lucide-react";
import FingerprintJS from "@fingerprintjs/fingerprintjs";
import { clearTeamData } from "@/lib/team-helper";
import { ConnectionStatus, RegistrationForm } from "@/components/station";
import { AccessCodeModal } from "@/components/station/AccessCodeModal";
import {
  SystemPausedOverlay,
  GlitchText,
  NeonCard,
  NeonButton,
  TechGrid,
  DataStream,
  Vignette,
  CornerDecorations,
  CircuitPattern,
} from "@/components/ui";
import { Team, TeamMember, EventSettings } from "@/types/database";
import {
  TeamService,
  DeviceService,
  EventSettingsService,
  SessionService,
  logActivity,
} from "@/lib/supabase-service";

type StationState =
  | "connecting"
  | "pending"
  | "approved"
  | "lobby"
  | "registration"
  | "blocked"
  | "paused";

// ================
// Animated System Lines
// ================
function SystemLines() {
  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden">
      {/* Horizontal animated lines */}
      {[0.2, 0.4, 0.6, 0.8].map((pos, i) => (
        <motion.div
          key={`h-${i}`}
          className="absolute left-0 right-0 h-px"
          style={{ top: `${pos * 100}%` }}
          initial={{ scaleX: 0, opacity: 0 }}
          animate={{
            scaleX: [0, 1, 1, 0],
            opacity: [0, 0.1, 0.1, 0],
          }}
          transition={{
            duration: 8,
            delay: i * 2,
            repeat: Infinity,
            ease: "linear",
          }}
        >
          <div className="w-full h-full bg-neon-cyan" />
        </motion.div>
      ))}
    </div>
  );
}

// ================
// Hexagon Background Pattern
// ================
function HexPattern() {
  return (
    <div className="fixed inset-0 pointer-events-none opacity-[0.03]">
      <svg className="w-full h-full">
        <defs>
          <pattern
            id="stationHex"
            x="0"
            y="0"
            width="60"
            height="104"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M30 0 L60 17 L60 52 L30 69 L0 52 L0 17 Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="0.5"
              className="text-neon-green"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#stationHex)" />
      </svg>
    </div>
  );
}

// ================
// Animated Corner Brackets
// ================
function AnimatedCornerBrackets() {
  return (
    <>
      {/* Top Left */}
      <motion.div
        className="fixed top-4 left-4 w-16 h-16 pointer-events-none"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
      >
        <motion.div
          className="absolute top-0 left-0 w-full h-0.5 bg-neon-green origin-left"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ delay: 0.6, duration: 0.5 }}
        />
        <motion.div
          className="absolute top-0 left-0 w-0.5 h-full bg-neon-green origin-top"
          initial={{ scaleY: 0 }}
          animate={{ scaleY: 1 }}
          transition={{ delay: 0.7, duration: 0.5 }}
        />
      </motion.div>

      {/* Top Right */}
      <motion.div
        className="fixed top-4 right-4 w-16 h-16 pointer-events-none"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
      >
        <motion.div
          className="absolute top-0 right-0 w-full h-0.5 bg-neon-green origin-right"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ delay: 0.6, duration: 0.5 }}
        />
        <motion.div
          className="absolute top-0 right-0 w-0.5 h-full bg-neon-green origin-top"
          initial={{ scaleY: 0 }}
          animate={{ scaleY: 1 }}
          transition={{ delay: 0.7, duration: 0.5 }}
        />
      </motion.div>

      {/* Bottom Left */}
      <motion.div
        className="fixed bottom-4 left-4 w-16 h-16 pointer-events-none"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
      >
        <motion.div
          className="absolute bottom-0 left-0 w-full h-0.5 bg-neon-green origin-left"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ delay: 0.6, duration: 0.5 }}
        />
        <motion.div
          className="absolute bottom-0 left-0 w-0.5 h-full bg-neon-green origin-bottom"
          initial={{ scaleY: 0 }}
          animate={{ scaleY: 1 }}
          transition={{ delay: 0.7, duration: 0.5 }}
        />
      </motion.div>

      {/* Bottom Right */}
      <motion.div
        className="fixed bottom-4 right-4 w-16 h-16 pointer-events-none"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
      >
        <motion.div
          className="absolute bottom-0 right-0 w-full h-0.5 bg-neon-green origin-right"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ delay: 0.6, duration: 0.5 }}
        />
        <motion.div
          className="absolute bottom-0 right-0 w-0.5 h-full bg-neon-green origin-bottom"
          initial={{ scaleY: 0 }}
          animate={{ scaleY: 1 }}
          transition={{ delay: 0.7, duration: 0.5 }}
        />
      </motion.div>
    </>
  );
}

// ================
// Status Badge Component
// ================
function StatusBadge({ deviceName }: { deviceName: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative inline-flex items-center gap-3 px-5 py-2.5 rounded-lg border border-neon-green/30 bg-black/60 backdrop-blur-md"
    >
      {/* Glow effect */}
      <div className="absolute inset-0 rounded-lg bg-neon-green/5" />

      {/* Status indicator */}
      <div className="relative flex items-center gap-2">
        <motion.span
          className="w-2.5 h-2.5 rounded-full bg-neon-green"
          animate={{
            scale: [1, 1.3, 1],
            opacity: [1, 0.5, 1],
          }}
          transition={{ duration: 1.5, repeat: Infinity }}
        />
        <span className="text-sm text-neon-green font-mono uppercase tracking-wider">
          Online
        </span>
      </div>

      <div className="w-px h-4 bg-neon-green/30" />

      <div className="flex items-center gap-2">
        <Cpu className="w-4 h-4 text-neon-cyan" />
        <span className="text-sm text-foreground/70 font-mono">
          {deviceName}
        </span>
      </div>
    </motion.div>
  );
}

// ================
// Team Card Component
// ================
function TeamCard({ team }: { team: Team }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="relative overflow-hidden rounded-xl border-2 border-neon-green/40 bg-black/40 backdrop-blur-md"
    >
      {/* Corner accents */}
      <div className="absolute top-0 left-0 w-6 h-6 border-l-2 border-t-2 border-neon-green" />
      <div className="absolute top-0 right-0 w-6 h-6 border-r-2 border-t-2 border-neon-green" />
      <div className="absolute bottom-0 left-0 w-6 h-6 border-l-2 border-b-2 border-neon-green" />
      <div className="absolute bottom-0 right-0 w-6 h-6 border-r-2 border-b-2 border-neon-green" />

      <div className="relative p-6 text-center">
        {/* Team icon */}
        <motion.div
          className="mx-auto w-16 h-16 rounded-full bg-neon-green/10 border border-neon-green/30 flex items-center justify-center mb-4"
          animate={{ rotate: [0, 5, -5, 0] }}
          transition={{ duration: 4, repeat: Infinity }}
        >
          <Users className="w-8 h-8 text-neon-green" />
        </motion.div>

        {/* Team name */}
        <h2 className="text-2xl font-bold text-neon-green font-[family-name:var(--font-orbitron)] mb-2">
          {team.name}
        </h2>

        {/* Members */}
        <p className="text-foreground/50 text-sm mb-4">
          {team.members.map((m) => m.name).join(" • ")}
        </p>

        {/* Score display */}
        <motion.div
          className="relative py-4 px-6 rounded-lg bg-black/40 border border-neon-cyan/30"
          whileHover={{ scale: 1.02 }}
        >
          <div className="text-xs text-neon-cyan/70 font-mono uppercase tracking-wider mb-1">
            Total Score
          </div>
          <motion.div
            className="text-4xl font-bold text-neon-cyan font-[family-name:var(--font-orbitron)]"
            key={team.total_score}
            initial={{ scale: 1.2 }}
            animate={{ scale: 1 }}
          >
            {team.total_score}
            <span className="text-lg ml-1 text-neon-cyan/60">pts</span>
          </motion.div>

          {/* Decorative corners */}
          <div className="absolute top-0 left-0 w-3 h-3 border-l border-t border-neon-cyan/50" />
          <div className="absolute top-0 right-0 w-3 h-3 border-r border-t border-neon-cyan/50" />
          <div className="absolute bottom-0 left-0 w-3 h-3 border-l border-b border-neon-cyan/50" />
          <div className="absolute bottom-0 right-0 w-3 h-3 border-r border-b border-neon-cyan/50" />
        </motion.div>
      </div>
    </motion.div>
  );
}

// ================
// Blind Mode Toggle
// ================
function BlindModeToggle({
  enabled,
  onToggle,
}: {
  enabled: boolean;
  onToggle: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ scale: 1.01 }}
      whileTap={{ scale: 0.99 }}
      className={`
        relative overflow-hidden p-4 rounded-xl border-2 cursor-pointer transition-all
        ${
          enabled
            ? "bg-neon-red/10 border-neon-red/50 hover:border-neon-red/70"
            : "bg-foreground/5 border-foreground/20 hover:border-foreground/40"
        }
      `}
      onClick={onToggle}
    >
      {/* Animated warning stripes for danger mode */}
      {enabled && (
        <motion.div
          className="absolute inset-0 opacity-5"
          style={{
            backgroundImage: `repeating-linear-gradient(
              45deg,
              transparent,
              transparent 10px,
              currentColor 10px,
              currentColor 20px
            )`,
          }}
          animate={{ backgroundPositionX: [0, 40] }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
        />
      )}

      <div className="relative flex items-center justify-between">
        <div className="flex items-center gap-4">
          <motion.div
            className={`
              p-3 rounded-lg
              ${enabled ? "bg-neon-red/20" : "bg-foreground/10"}
            `}
            animate={enabled ? { scale: [1, 1.1, 1] } : {}}
            transition={{ duration: 1.5, repeat: Infinity }}
          >
            {enabled ? (
              <EyeOff className="w-6 h-6 text-neon-red" />
            ) : (
              <Eye className="w-6 h-6 text-foreground/50" />
            )}
          </motion.div>
          <div>
            <div
              className={`font-bold ${
                enabled ? "text-neon-red" : "text-foreground/70"
              }`}
            >
              Blind Mode
            </div>
            <div className="text-xs text-foreground/50">
              {enabled
                ? "⚠️ Screen hidden after 10 seconds"
                : "Challenge yourself - play without seeing!"}
            </div>
          </div>
        </div>

        {/* Toggle switch */}
        <div
          className={`
            w-14 h-7 rounded-full p-1 transition-all
            ${enabled ? "bg-neon-red" : "bg-foreground/20"}
          `}
        >
          <motion.div
            className="w-5 h-5 rounded-full bg-white shadow-lg"
            animate={{ x: enabled ? 28 : 0 }}
            transition={{ type: "spring", stiffness: 500, damping: 30 }}
          />
        </div>
      </div>
    </motion.div>
  );
}

// ================
// Action Button
// ================
function ActionButton({
  variant = "primary",
  icon: Icon,
  children,
  onClick,
  className = "",
}: {
  variant?: "primary" | "secondary" | "outline";
  icon: React.ElementType;
  children: React.ReactNode;
  onClick: () => void;
  className?: string;
}) {
  const variants = {
    primary:
      "bg-neon-green/10 border-neon-green text-neon-green hover:bg-neon-green/20",
    secondary:
      "bg-neon-cyan/10 border-neon-cyan text-neon-cyan hover:bg-neon-cyan/20",
    outline:
      "bg-transparent border-foreground/30 text-foreground/70 hover:border-foreground/50 hover:bg-foreground/5",
  };

  return (
    <motion.button
      whileHover={{ scale: 1.02, y: -2 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className={`
        relative overflow-hidden w-full p-4 rounded-xl border-2 
        flex items-center justify-center gap-3 font-medium
        transition-all ${variants[variant]} ${className}
      `}
    >
      {/* Hover glow */}
      <motion.div
        className="absolute inset-0 opacity-0 group-hover:opacity-100"
        style={{
          boxShadow:
            variant === "primary"
              ? "inset 0 0 20px rgba(57,255,20,0.2)"
              : variant === "secondary"
              ? "inset 0 0 20px rgba(0,229,255,0.2)"
              : "none",
        }}
      />

      <Icon className="w-5 h-5" />
      <span className="font-[family-name:var(--font-orbitron)] tracking-wide">
        {children}
      </span>
    </motion.button>
  );
}

// ================
// Info Card
// ================
function InfoCard() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative overflow-hidden bg-neon-cyan/5 border border-neon-cyan/20 rounded-xl p-5"
    >
      {/* Corner accents */}
      <div className="absolute top-0 left-0 w-4 h-4 border-l border-t border-neon-cyan/40" />
      <div className="absolute top-0 right-0 w-4 h-4 border-r border-t border-neon-cyan/40" />
      <div className="absolute bottom-0 left-0 w-4 h-4 border-l border-b border-neon-cyan/40" />
      <div className="absolute bottom-0 right-0 w-4 h-4 border-r border-b border-neon-cyan/40" />

      <div className="flex items-start gap-3">
        <div className="p-2 rounded-lg bg-neon-cyan/10 border border-neon-cyan/30">
          <Pin className="w-5 h-5 text-neon-cyan" />
        </div>
        <div>
          <p className="font-bold text-neon-cyan mb-2">Multi-Team Station</p>
          <ul className="space-y-1.5 text-sm text-foreground/60">
            <li className="flex items-center gap-2">
              <span className="w-1 h-1 rounded-full bg-neon-cyan" />
              This station can register{" "}
              <strong className="text-foreground/80">multiple teams</strong>
            </li>
            <li className="flex items-center gap-2">
              <span className="w-1 h-1 rounded-full bg-neon-cyan" />
              Each team gets a{" "}
              <strong className="text-foreground/80">6-digit PIN code</strong>
            </li>
            <li className="flex items-center gap-2">
              <span className="w-1 h-1 rounded-full bg-neon-cyan" />
              Use PIN to access your team from any station
            </li>
          </ul>
        </div>
      </div>
    </motion.div>
  );
}

// ================
// Main Station Page
// ================
export default function StationPage() {
  const router = useRouter();
  const [state, setState] = React.useState<StationState>("connecting");
  const [deviceId, setDeviceId] = React.useState<string | null>(null);
  const [deviceName, setDeviceName] = React.useState<string>("");
  const [team, setTeam] = React.useState<Team | null>(null);
  const [eventSettings, setEventSettings] =
    React.useState<EventSettings | null>(null);
  const [showAccessCodeModal, setShowAccessCodeModal] = React.useState(false);
  const [newAccessCode, setNewAccessCode] = React.useState("");
  const [blindModeEnabled, setBlindModeEnabled] = React.useState(false);

  // Load blind mode preference from localStorage
  React.useEffect(() => {
    const blindModeEnabled = localStorage.getItem("blind_mode_enabled");
    setBlindModeEnabled(blindModeEnabled === "true");
  }, []);

  // Save blind mode preference to localStorage
  const toggleBlindMode = () => {
    const newValue = !blindModeEnabled;
    setBlindModeEnabled(newValue);
    localStorage.setItem("blind_mode_enabled", String(newValue));

    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("blindModeChanged"));
    }

    toast.success(
      newValue ? "⚠️ Blind Mode ON - Challenge yourself!" : "Blind Mode OFF"
    );
  };

  // Get device fingerprint and check status
  React.useEffect(() => {
    const initDevice = async () => {
      try {
        const selectedTeamData = localStorage.getItem("selected_team_data");
        if (selectedTeamData) {
          const teamData = JSON.parse(selectedTeamData);
          setTeam(teamData);
        }

        const savedAccessCode = localStorage.getItem("last_access_code");
        if (savedAccessCode && !selectedTeamData) {
          try {
            const savedTeam = await TeamService.getByAccessCode(
              savedAccessCode
            );
            if (savedTeam) {
              setTeam(savedTeam);
            }
          } catch (error) {
            localStorage.removeItem("last_access_code");
          }
        }

        const fp = await FingerprintJS.load();
        const result = await fp.get();
        const fingerprint = result.visitorId;

        let device = await DeviceService.getByFingerprint(fingerprint);
        const settings = await EventSettingsService.get();
        const requireApproval = settings?.require_device_approval ?? true;

        if (!device) {
          device = await DeviceService.create({
            fingerprint,
            name: null,
            status: "guest",
            current_team_id: null,
            last_seen: new Date().toISOString(),
            is_online: true,
          });
          await logActivity(
            "device_connected",
            `New device connected: ${fingerprint.slice(0, 8)}...`
          );

          if (!requireApproval) {
            setDeviceName(
              device.name || `Guest ${device.fingerprint.slice(0, 6)}`
            );
            setState("approved");
            setTimeout(() => setState("lobby"), 1500);
          } else {
            setState("pending");
          }
        } else {
          await DeviceService.update(device.id, {
            last_seen: new Date().toISOString(),
            is_online: true,
          });

          if (device.status === "blocked") {
            setState("blocked");
          } else if (device.status === "approved") {
            setDeviceName(
              device.name || `Station ${device.fingerprint.slice(0, 6)}`
            );
            setState("approved");
            setTimeout(() => setState("lobby"), 1500);
          } else if (device.status === "guest" || device.status === "pending") {
            if (!requireApproval) {
              setDeviceName(
                device.name || `Device ${device.fingerprint.slice(0, 6)}`
              );
              setState("approved");
              setTimeout(() => setState("lobby"), 1500);
            } else {
              setState("pending");
            }
          } else {
            setState("pending");
          }
        }

        setDeviceId(device.id);
      } catch (error) {
        console.error("Device init error:", error);
        toast.error("Failed to connect. Please refresh.");
      }
    };

    initDevice();
  }, []);

  // Load event settings
  React.useEffect(() => {
    const loadEventSettings = async () => {
      try {
        const settings = await EventSettingsService.get();
        if (settings) {
          setEventSettings(settings);
        }
      } catch (error) {
        console.error("Failed to load event settings:", error);
      }
    };

    loadEventSettings();
  }, []);

  // Subscribe to realtime team score updates
  React.useEffect(() => {
    if (!team?.id) return;

    const refreshTeamScore = async () => {
      try {
        const updatedTeam = await TeamService.getById(team.id);
        if (!updatedTeam) return;

        // Calculate total_score from sessions like leaderboard does
        const sessions = await SessionService.getAllWithTasks();
        const teamSessions = sessions.filter((s) => s.team_id === team.id);

        // Find best score for each task
        const taskBestScores = new Map<string, number>();
        for (const session of teamSessions) {
          if (session.final_score && session.task_id) {
            const currentBest = taskBestScores.get(session.task_id) || 0;
            if (session.final_score > currentBest) {
              taskBestScores.set(session.task_id, session.final_score);
            }
          }
        }

        // Sum all best scores
        const calculatedTotal = Array.from(taskBestScores.values()).reduce(
          (sum, score) => sum + score,
          0
        );

        // Update team with calculated score
        const teamWithCalculatedScore = {
          ...updatedTeam,
          total_score: calculatedTotal,
        };

        if (teamWithCalculatedScore.total_score !== team.total_score) {
          setTeam(teamWithCalculatedScore);
          // Update localStorage as well
          localStorage.setItem(
            "selected_team_data",
            JSON.stringify(teamWithCalculatedScore)
          );
        }
      } catch (error) {
        console.error("Failed to refresh team score:", error);
      }
    };

    // Refresh immediately on mount
    refreshTeamScore();

    // Poll every 2 seconds for score updates
    const interval = setInterval(refreshTeamScore, 2000);

    return () => clearInterval(interval);
  }, [team?.id, team?.total_score]);

  // Subscribe to device status changes
  React.useEffect(() => {
    if (!deviceId) return;

    const checkStatus = async () => {
      const device = await DeviceService.getAll().then((devices) =>
        devices.find((d) => d.id === deviceId)
      );

      if (!device) return;

      if (device.status === "blocked" && state !== "blocked") {
        setState("blocked");
        toast.error("This device has been blocked by admin");
      } else if (device.status === "approved" && state === "pending") {
        setDeviceName(
          device.name || `Station ${device.fingerprint.slice(0, 6)}`
        );
        setState("approved");
        toast.success("Device approved!");
        setTimeout(() => setState("lobby"), 1500);
      }
    };

    const interval = setInterval(checkStatus, 3000);
    return () => clearInterval(interval);
  }, [deviceId, state]);

  const handleRegister = async (data: {
    name: string;
    members: TeamMember[];
    notes: string;
  }) => {
    try {
      const { team: newTeam, accessCode } = await TeamService.create({
        name: data.name,
        members: data.members,
        notes: data.notes,
      });

      await logActivity(
        "team_created",
        `Team "${data.name}" registered with code ${accessCode}`
      );

      setTeam(newTeam);
      setNewAccessCode(accessCode);
      setShowAccessCodeModal(true);

      toast.success(`Team "${data.name}" registered successfully!`);
    } catch (error) {
      console.error("Registration error:", error);
      toast.error("Failed to register team");
    }
  };

  // Render based on state
  if (state === "paused") {
    return (
      <SystemPausedOverlay message="The admin has paused all stations. Please wait..." />
    );
  }

  if (
    state === "connecting" ||
    state === "pending" ||
    state === "approved" ||
    state === "blocked"
  ) {
    return (
      <ConnectionStatus
        status={state}
        deviceName={deviceName}
        onRetry={() => setState("connecting")}
      />
    );
  }

  return (
    <main className="min-h-screen relative overflow-hidden bg-background">
      {/* Background Effects */}
      <div className="fixed inset-0 pointer-events-none">
        <TechGrid />
        <HexPattern />
        <CircuitPattern />
        <DataStream count={10} />
        <SystemLines />
      </div>
      <Vignette />
      <AnimatedCornerBrackets />

      {/* Content */}
      <div className="relative z-10 min-h-screen flex flex-col p-4 md:p-8">
        <div className="max-w-2xl mx-auto w-full flex-1">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-8"
          >
            <StatusBadge deviceName={deviceName} />

            {team && state !== "lobby" && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="mt-4 text-sm text-foreground/50"
              >
                Team:{" "}
                <span className="text-neon-green font-medium">{team.name}</span>
              </motion.div>
            )}
          </motion.div>

          {/* Main Content */}
          <AnimatePresence mode="wait">
            {state === "lobby" && (
              <motion.div
                key="lobby"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-6"
              >
                {/* Title */}
                <div className="text-center mb-8">
                  <GlitchText
                    text="WELCOME"
                    as="h1"
                    className="text-5xl md:text-6xl text-neon-green mb-3"
                    glitchOnHover
                  />
                  <p className="text-foreground/50">
                    {team
                      ? "Ready to start your next challenge?"
                      : "Register your team to begin"}
                  </p>
                </div>

                {!team && <InfoCard />}

                {team ? (
                  <div className="space-y-5">
                    <TeamCard team={team} />

                    <BlindModeToggle
                      enabled={blindModeEnabled}
                      onToggle={toggleBlindMode}
                    />

                    <div className="grid grid-cols-1 gap-3">
                      <ActionButton
                        variant="primary"
                        icon={Play}
                        onClick={() => router.push("/station/select-type")}
                      >
                        Choose Game Type
                      </ActionButton>

                      <ActionButton
                        variant="secondary"
                        icon={Zap}
                        onClick={() => router.push("/station/random")}
                      >
                        Random Challenge
                      </ActionButton>

                      <ActionButton
                        variant="outline"
                        icon={Users}
                        onClick={() => {
                          setTeam(null);
                          clearTeamData();
                          setState("lobby");
                        }}
                      >
                        Switch Team
                      </ActionButton>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <ActionButton
                      variant="primary"
                      icon={UserPlus}
                      onClick={() => setState("registration")}
                    >
                      Register Team
                    </ActionButton>

                    <ActionButton
                      variant="secondary"
                      icon={Lock}
                      onClick={() => router.push("/team-access")}
                    >
                      Access with PIN
                    </ActionButton>
                  </div>
                )}
              </motion.div>
            )}

            {state === "registration" && (
              <motion.div
                key="registration"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
              >
                {/* Back button */}
                <motion.button
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  onClick={() => setState("lobby")}
                  className="flex items-center gap-2 text-foreground/50 hover:text-neon-cyan transition-colors mb-6"
                >
                  <ArrowRight className="w-4 h-4 rotate-180" />
                  <span className="text-sm">Back to lobby</span>
                </motion.button>

                <NeonCard variant="cyan" className="p-6 md:p-8">
                  <RegistrationForm onSubmit={handleRegister} />
                </NeonCard>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Footer Status */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
          className="flex items-center justify-center gap-6 mt-8 text-xs text-foreground/40 font-mono"
        >
          {[
            { icon: Server, label: "Server Online", color: "text-neon-green" },
            { icon: Wifi, label: "Connected", color: "text-neon-cyan" },
            { icon: Activity, label: "Ready", color: "text-neon-green" },
          ].map((item, i) => (
            <motion.div
              key={item.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.1 + i * 0.1 }}
              className="flex items-center gap-2"
            >
              <item.icon className={`w-3 h-3 ${item.color}`} />
              <span>{item.label}</span>
            </motion.div>
          ))}
        </motion.div>
      </div>

      {/* Access Code Modal */}
      <AccessCodeModal
        isOpen={showAccessCodeModal}
        accessCode={newAccessCode}
        teamName={team?.name || ""}
        onClose={() => {
          setShowAccessCodeModal(false);
          window.location.reload();
        }}
      />
    </main>
  );
}
