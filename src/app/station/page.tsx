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
} from "@/components/ui";
import { Team, TeamMember, EventSettings } from "@/types/database";
import {
  TeamService,
  DeviceService,
  EventSettingsService,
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
    // Default is DISABLED unless explicitly enabled
    setBlindModeEnabled(blindModeEnabled === "true");
  }, []);

  // Save blind mode preference to localStorage
  const toggleBlindMode = () => {
    const newValue = !blindModeEnabled;
    setBlindModeEnabled(newValue);
    // Store whether it's ENABLED (direct logic)
    localStorage.setItem("blind_mode_enabled", String(newValue));

    // Dispatch custom event to notify other components
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("blindModeChanged"));
    }

    toast.success(
      newValue ? "Blind Mode ON - Challenge yourself!" : "Blind Mode OFF"
    );
  };

  // Get device fingerprint and check status
  React.useEffect(() => {
    const initDevice = async () => {
      try {
        // Check if team was selected from team-access page
        const selectedTeamData = localStorage.getItem("selected_team_data");
        if (selectedTeamData) {
          const teamData = JSON.parse(selectedTeamData);
          setTeam(teamData);
          // Keep team data in localStorage for game pages to use
        }

        // Check if there's a saved access code for quick access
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
            // Access code might be invalid, remove it
            localStorage.removeItem("last_access_code");
          }
        }

        // Get device fingerprint
        const fp = await FingerprintJS.load();
        const result = await fp.get();
        const fingerprint = result.visitorId;

        // Check if device exists
        let device = await DeviceService.getByFingerprint(fingerprint);

        // Load settings to check approval requirement
        const settings = await EventSettingsService.get();
        const requireApproval = settings?.require_device_approval ?? true;

        if (!device) {
          // Register new device - start as guest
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

          // If approval not required, go to lobby immediately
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
          // Update last seen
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
            // Guest and pending can proceed if approval not required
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

    // Cleanup: set offline when leaving
    return () => {
      // This would ideally be handled by a Socket.io disconnect event
    };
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
      // Create team in database with access code
      const { team: newTeam, accessCode } = await TeamService.create({
        name: data.name,
        members: data.members,
        notes: data.notes,
      });

      await logActivity(
        "team_created",
        `Team "${data.name}" registered with code ${accessCode}`
      );

      // Don't save to localStorage - let user enter code again for verification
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
    <main className="min-h-screen p-4 md:p-8 grid-background">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-neon-cyan/30 bg-neon-cyan/5 mb-4">
            <span className="w-2 h-2 rounded-full bg-neon-green animate-pulse" />
            <span className="text-xs text-neon-cyan font-mono">
              {deviceName}
            </span>
          </div>

          {team && state !== "lobby" && (
            <div className="text-sm text-foreground/50">
              Team: <span className="text-neon-green">{team.name}</span>
            </div>
          )}
        </div>

        {/* Content */}
        <AnimatePresence mode="wait">
          {state === "lobby" && (
            <motion.div
              key="lobby"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              <div className="text-center">
                <GlitchText
                  text="WELCOME"
                  as="h1"
                  className="text-4xl md:text-5xl text-neon-cyan mb-4"
                />
                <p className="text-foreground/60">
                  {team
                    ? "Ready to start your next challenge?"
                    : "Register your team to begin"}
                </p>
              </div>

              {!team && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="bg-neon-cyan/5 border border-neon-cyan/20 rounded-xl p-4 text-sm text-foreground/70"
                >
                  <p className="font-medium text-neon-cyan mb-2 flex items-center gap-2">
                    <Pin className="w-4 h-4" />
                    Multi-Team Station
                  </p>
                  <ul className="space-y-1 text-xs">
                    <li>
                      • This station can register{" "}
                      <strong>multiple teams</strong>
                    </li>
                    <li>
                      • Each team gets a <strong>6-digit PIN code</strong>
                    </li>
                    <li>• Use PIN to access your team from any station</li>
                  </ul>
                </motion.div>
              )}

              {team ? (
                <div className="space-y-6">
                  <NeonCard variant="green" className="p-6 text-center">
                    <h2 className="text-2xl font-bold text-neon-green font-[family-name:var(--font-orbitron)] mb-2">
                      {team.name}
                    </h2>
                    <p className="text-foreground/50 text-sm">
                      {team.members.map((m) => m.name).join(", ")}
                    </p>
                    <div className="mt-4 text-3xl font-bold text-neon-cyan font-[family-name:var(--font-orbitron)]">
                      {team.total_score} pts
                    </div>
                  </NeonCard>

                  {/* Blind Mode Toggle */}
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className={`p-4 rounded-xl border transition-all cursor-pointer ${
                      blindModeEnabled
                        ? "bg-neon-red/10 border-neon-red/50"
                        : "bg-foreground/5 border-foreground/20 hover:border-foreground/40"
                    }`}
                    onClick={toggleBlindMode}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        {blindModeEnabled ? (
                          <EyeOff className="w-5 h-5 text-neon-red" />
                        ) : (
                          <Eye className="w-5 h-5 text-foreground/50" />
                        )}
                        <div>
                          <div
                            className={`font-medium ${
                              blindModeEnabled
                                ? "text-neon-red"
                                : "text-foreground/70"
                            }`}
                          >
                            Blind Mode
                          </div>
                          <div className="text-xs text-foreground/50">
                            {blindModeEnabled
                              ? "Screen will be hidden after 10s"
                              : "Challenge yourself - play without seeing!"}
                          </div>
                        </div>
                      </div>
                      <div
                        className={`w-12 h-6 rounded-full p-1 transition-all ${
                          blindModeEnabled ? "bg-neon-red" : "bg-foreground/20"
                        }`}
                      >
                        <motion.div
                          className="w-4 h-4 rounded-full bg-white"
                          animate={{ x: blindModeEnabled ? 24 : 0 }}
                          transition={{
                            type: "spring",
                            stiffness: 500,
                            damping: 30,
                          }}
                        />
                      </div>
                    </div>
                  </motion.div>

                  <div className="grid grid-cols-1 gap-3">
                    <NeonButton
                      variant="cyan"
                      size="lg"
                      className="w-full"
                      onClick={() => router.push("/station/select-type")}
                    >
                      <Play className="w-5 h-5" />
                      <span>Choose Game Type</span>
                    </NeonButton>

                    {eventSettings?.random_task_mode && (
                      <NeonButton
                        variant="green"
                        size="lg"
                        className="w-full"
                        onClick={() => router.push("/station/random")}
                      >
                        <Palette className="w-5 h-5" />
                        <span>Random Challenge</span>
                      </NeonButton>
                    )}

                    <NeonButton
                      variant="outline"
                      size="md"
                      className="w-full"
                      onClick={() => {
                        setTeam(null);
                        clearTeamData();
                        setState("lobby");
                      }}
                    >
                      <Users className="w-5 h-5" />
                      <span>Switch Team</span>
                    </NeonButton>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <NeonButton
                    variant="cyan"
                    size="lg"
                    className="w-full"
                    onClick={() => setState("registration")}
                  >
                    <UserPlus className="w-5 h-5" />
                    <span>Register New Team</span>
                  </NeonButton>

                  <NeonButton
                    variant="outline"
                    size="lg"
                    className="w-full"
                    onClick={() => router.push("/team-access")}
                  >
                    <Lock className="w-5 h-5" />
                    <span>Access with PIN</span>
                  </NeonButton>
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
              <NeonCard variant="cyan" className="p-6 md:p-8">
                <RegistrationForm onSubmit={handleRegister} />
              </NeonCard>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Access Code Modal */}
      <AccessCodeModal
        isOpen={showAccessCodeModal}
        accessCode={newAccessCode}
        teamName={team?.name || ""}
        onClose={() => {
          setShowAccessCodeModal(false);
          // Reload page so user needs to enter access code again
          window.location.reload();
        }}
      />
    </main>
  );
}
