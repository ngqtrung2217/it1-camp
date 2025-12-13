"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useRef,
} from "react";
import { io, Socket } from "socket.io-client";
import { toast } from "react-hot-toast";
import type { DeviceStatus, TaskType } from "@/types/database";

// ================
// Types
// ================
interface DeviceInfo {
  id: string;
  fingerprint: string;
  name: string;
  status: DeviceStatus;
  socketId: string;
  teamId?: string;
  lastHeartbeat: number;
  ip: string;
  userAgent: string;
}

interface TeamInfo {
  id: string;
  name: string;
  deviceId: string;
  currentTask?: TaskType;
  score: number;
  status: "registered" | "playing" | "completed";
  members: string[];
}

interface StreamData {
  teamId: string;
  deviceId: string;
  taskType: TaskType;
  dataUrl: string;
  timestamp: number;
}

interface GlobalSettings {
  allow_registration: boolean;
  allow_game_start: boolean;
  show_leaderboard: boolean;
  random_game_mode: boolean;
  streaming_enabled: boolean;
  dark_mode: boolean;
  sound_enabled: boolean;
  ai_grading_enabled: boolean;
  camera_required: boolean;
}

interface LeaderboardEntry {
  teamId: string;
  teamName: string;
  score: number;
}

interface AdminContextType {
  socket: Socket | null;
  isConnected: boolean;
  devices: DeviceInfo[];
  teams: TeamInfo[];
  settings: GlobalSettings;
  streams: Map<string, StreamData>;
  leaderboard: LeaderboardEntry[];

  // Actions
  updateSetting: (key: string, value: boolean) => void;
  approveDevice: (deviceId: string) => void;
  blockDevice: (deviceId: string) => void;
  renameDevice: (deviceId: string, name: string) => void;
  kickTeam: (teamId: string) => void;
}

// ================
// Context
// ================
const AdminContext = createContext<AdminContextType | null>(null);

// ================
// Provider
// ================
export function AdminProvider({ children }: { children: React.ReactNode }) {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [devices, setDevices] = useState<DeviceInfo[]>([]);
  const [teams, setTeams] = useState<TeamInfo[]>([]);
  const [settings, setSettings] = useState<GlobalSettings>({
    allow_registration: true,
    allow_game_start: true,
    show_leaderboard: true,
    random_game_mode: true,
    streaming_enabled: true,
    dark_mode: true,
    sound_enabled: true,
    ai_grading_enabled: true,
    camera_required: false,
  });
  const [streams, setStreams] = useState<Map<string, StreamData>>(new Map());
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);

  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    // Connect to admin namespace
    const newSocket = io("/admin", {
      transports: ["websocket", "polling"],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 10,
    });

    socketRef.current = newSocket;
    setSocket(newSocket);

    // Connection handlers
    newSocket.on("connect", () => {
      console.log("[Admin Socket] Connected");
      setIsConnected(true);
      toast.success("Connected to server");
    });

    newSocket.on("disconnect", () => {
      console.log("[Admin Socket] Disconnected");
      setIsConnected(false);
      toast.error("Disconnected from server");
    });

    newSocket.on("connect_error", (error) => {
      console.error("[Admin Socket] Connection error:", error);
    });

    // Init handler - receive current state
    newSocket.on(
      "init",
      (data: {
        settings: GlobalSettings;
        devices: DeviceInfo[];
        teams: TeamInfo[];
      }) => {
        console.log("[Admin Socket] Init received:", data);
        setSettings(data.settings);
        setDevices(data.devices);
        setTeams(data.teams);

        // Build leaderboard from teams
        const lb = data.teams
          .filter((t) => t.score > 0)
          .map((t) => ({ teamId: t.id, teamName: t.name, score: t.score }))
          .sort((a, b) => b.score - a.score);
        setLeaderboard(lb);
      }
    );

    // Settings handlers
    newSocket.on("setting_updated", (data: { key: string; value: boolean }) => {
      console.log("[Admin Socket] Setting updated:", data);
      setSettings((prev) => ({ ...prev, [data.key]: data.value }));
    });

    // Device handlers
    newSocket.on("device_connected", (device: DeviceInfo) => {
      console.log("[Admin Socket] Device connected:", device);
      setDevices((prev) => {
        const existing = prev.find((d) => d.id === device.id);
        if (existing) {
          return prev.map((d) => (d.id === device.id ? device : d));
        }
        return [...prev, device];
      });
      toast.success(`New device connected: ${device.name}`);
    });

    newSocket.on("device_updated", (device: DeviceInfo) => {
      console.log("[Admin Socket] Device updated:", device);
      setDevices((prev) => prev.map((d) => (d.id === device.id ? device : d)));
    });

    newSocket.on("device_disconnected", (data: { deviceId: string }) => {
      console.log("[Admin Socket] Device disconnected:", data);
      // Keep device in list but could mark as disconnected
    });

    newSocket.on("device_stale", (data: { deviceId: string }) => {
      console.log("[Admin Socket] Device stale:", data);
      // Could show indicator that device hasn't sent heartbeat
    });

    // Team handlers
    newSocket.on("team_registered", (team: TeamInfo) => {
      console.log("[Admin Socket] Team registered:", team);
      setTeams((prev) => [...prev, team]);
      toast.success(`Team registered: ${team.name}`);
    });

    newSocket.on("team_removed", (teamId: string) => {
      console.log("[Admin Socket] Team removed:", teamId);
      setTeams((prev) => prev.filter((t) => t.id !== teamId));
      setLeaderboard((prev) => prev.filter((l) => l.teamId !== teamId));
    });

    newSocket.on(
      "team_started_game",
      (data: { teamId: string; taskType: TaskType }) => {
        console.log("[Admin Socket] Team started game:", data);
        setTeams((prev) =>
          prev.map((t) =>
            t.id === data.teamId
              ? { ...t, currentTask: data.taskType, status: "playing" as const }
              : t
          )
        );
      }
    );

    // Submission handlers
    newSocket.on(
      "task_submitted",
      (data: {
        teamId: string;
        teamName: string;
        taskType: TaskType;
        timestamp: number;
      }) => {
        console.log("[Admin Socket] Task submitted:", data);
        toast.success(`${data.teamName} submitted ${data.taskType}`);
      }
    );

    // Leaderboard handlers
    newSocket.on("leaderboard_update", (data: LeaderboardEntry) => {
      console.log("[Admin Socket] Leaderboard update:", data);
      setLeaderboard((prev) => {
        const existing = prev.find((l) => l.teamId === data.teamId);
        let newLb;
        if (existing) {
          newLb = prev.map((l) => (l.teamId === data.teamId ? data : l));
        } else {
          newLb = [...prev, data];
        }
        return newLb.sort((a, b) => b.score - a.score);
      });

      setTeams((prev) =>
        prev.map((t) =>
          t.id === data.teamId
            ? { ...t, score: data.score, status: "completed" as const }
            : t
        )
      );
    });

    // Stream handlers
    newSocket.on("stream_update", (data: StreamData) => {
      setStreams((prev) => {
        const newMap = new Map(prev);
        newMap.set(data.teamId, data);
        return newMap;
      });
    });

    return () => {
      newSocket.disconnect();
    };
  }, []);

  // Actions
  const updateSetting = useCallback((key: string, value: boolean) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit("update_setting", { key, value });
    }
  }, []);

  const approveDevice = useCallback((deviceId: string) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit("approve_device", deviceId);
    }
  }, []);

  const blockDevice = useCallback((deviceId: string) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit("block_device", deviceId);
    }
  }, []);

  const renameDevice = useCallback((deviceId: string, name: string) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit("rename_device", { deviceId, name });
    }
  }, []);

  const kickTeam = useCallback((teamId: string) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit("kick_team", teamId);
    }
  }, []);

  return (
    <AdminContext.Provider
      value={{
        socket,
        isConnected,
        devices,
        teams,
        settings,
        streams,
        leaderboard,
        updateSetting,
        approveDevice,
        blockDevice,
        renameDevice,
        kickTeam,
      }}
    >
      {children}
    </AdminContext.Provider>
  );
}

// ================
// Hook
// ================
export function useAdmin() {
  const context = useContext(AdminContext);
  if (!context) {
    throw new Error("useAdmin must be used within an AdminProvider");
  }
  return context;
}
