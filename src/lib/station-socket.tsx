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
import type { DeviceStatus, TaskType, SocketEvents } from "@/types/database";
import { generateDeviceFingerprint } from "./utils";

// ================
// Types
// ================
interface DeviceInfo {
  deviceId: string;
  status: DeviceStatus;
  teamId?: string;
}

interface TeamInfo {
  id: string;
  name: string;
  members: string[];
  score: number;
  status: "registered" | "playing" | "completed";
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

interface SubmissionResult {
  score: number;
  totalScore: number;
  feedback: string;
  testResults?: {
    id: number;
    passed: boolean;
    input: string;
    expectedOutput: string;
    actualOutput: string;
    executionTime: number;
  }[];
}

interface StationContextType {
  socket: Socket | null;
  isConnected: boolean;
  deviceInfo: DeviceInfo | null;
  teamInfo: TeamInfo | null;
  settings: GlobalSettings;
  currentTask: TaskType | null;
  submissionResult: SubmissionResult | null;
  isProcessing: boolean;

  // Actions
  registerTeam: (teamName: string, members: string[], notes?: string) => void;
  startGame: (taskType: TaskType) => void;
  sendStreamData: (dataUrl: string, taskType: TaskType) => void;
  submitTask: (taskType: TaskType, content: string, testCases?: any[]) => void;
}

// ================
// Context
// ================
const StationContext = createContext<StationContextType | null>(null);

// ================
// Provider
// ================
export function StationProvider({ children }: { children: React.ReactNode }) {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [deviceInfo, setDeviceInfo] = useState<DeviceInfo | null>(null);
  const [teamInfo, setTeamInfo] = useState<TeamInfo | null>(null);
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
  const [currentTask, setCurrentTask] = useState<TaskType | null>(null);
  const [submissionResult, setSubmissionResult] =
    useState<SubmissionResult | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    // Connect to station namespace
    const newSocket = io("/station", {
      transports: ["websocket", "polling"],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 10,
    });

    socketRef.current = newSocket;
    setSocket(newSocket);

    // Connection handlers
    newSocket.on("connect", () => {
      console.log("[Socket] Connected to station namespace");
      setIsConnected(true);

      // Send device fingerprint
      const fingerprint = generateDeviceFingerprint();
      newSocket.emit("device_connect", {
        fingerprint,
        ip: window.location.hostname,
        userAgent: navigator.userAgent,
      });
    });

    newSocket.on("disconnect", () => {
      console.log("[Socket] Disconnected");
      setIsConnected(false);
    });

    newSocket.on("connect_error", (error) => {
      console.error("[Socket] Connection error:", error);
      toast.error("Connection failed. Retrying...");
    });

    // Device handlers
    newSocket.on(
      "device_registered",
      (data: { deviceId: string; status: DeviceStatus }) => {
        console.log("[Socket] Device registered:", data);
        setDeviceInfo({ deviceId: data.deviceId, status: data.status });
        
        // Show appropriate message based on status
        if (data.status === "approved") {
          toast.success("Device approved! You can now register.");
        } else {
          toast.success("Device registered. Waiting for approval...");
        }
      }
    );

    newSocket.on(
      "device_recognized",
      (data: { deviceId: string; status: DeviceStatus; teamId?: string }) => {
        console.log("[Socket] Device recognized:", data);
        setDeviceInfo({
          deviceId: data.deviceId,
          status: data.status,
          teamId: data.teamId,
        });

        if (data.status === "approved") {
          toast.success("Welcome back! Device approved.");
        }
      }
    );

    newSocket.on("status_changed", (data: { status: DeviceStatus }) => {
      console.log("[Socket] Status changed:", data);
      setDeviceInfo((prev) => (prev ? { ...prev, status: data.status } : null));

      if (data.status === "approved") {
        toast.success("Device approved! You can now register.");
      } else if (data.status === "blocked") {
        toast.error("Your device has been blocked.");
      }
    });

    newSocket.on("connection_rejected", (data: { reason: string }) => {
      console.log("[Socket] Connection rejected:", data);
      toast.error(data.reason);
    });

    // Registration handlers
    newSocket.on(
      "registration_success",
      (data: { teamId: string; team: TeamInfo }) => {
        console.log("[Socket] Registration success:", data);
        setTeamInfo(data.team);
        setDeviceInfo((prev) =>
          prev ? { ...prev, teamId: data.teamId } : null
        );
        toast.success(`Team "${data.team.name}" registered!`);
      }
    );

    newSocket.on("registration_failed", (data: { reason: string }) => {
      console.log("[Socket] Registration failed:", data);
      toast.error(data.reason);
    });

    // Game handlers
    newSocket.on("game_started", (data: { taskType: TaskType }) => {
      console.log("[Socket] Game started:", data);
      setCurrentTask(data.taskType);
      setSubmissionResult(null);
    });

    newSocket.on("game_start_failed", (data: { reason: string }) => {
      console.log("[Socket] Game start failed:", data);
      toast.error(data.reason);
    });

    // Submission handlers
    newSocket.on("submission_received", (data: { status: string }) => {
      console.log("[Socket] Submission received:", data);
      setIsProcessing(true);
      toast.loading("Processing your submission...");
    });

    newSocket.on("submission_result", (data: SubmissionResult) => {
      console.log("[Socket] Submission result:", data);
      setIsProcessing(false);
      setSubmissionResult(data);
      setCurrentTask(null);
      setTeamInfo((prev) =>
        prev ? { ...prev, score: data.totalScore, status: "completed" } : null
      );
      toast.dismiss();
      toast.success(`Score: ${data.score} points!`);
    });

    newSocket.on("submission_failed", (data: { reason: string }) => {
      console.log("[Socket] Submission failed:", data);
      setIsProcessing(false);
      toast.dismiss();
      toast.error(data.reason);
    });

    // Settings handlers
    newSocket.on("setting_updated", (data: { key: string; value: boolean }) => {
      console.log("[Socket] Setting updated:", data);
      setSettings((prev) => ({ ...prev, [data.key]: data.value }));
    });

    newSocket.on("system_paused", () => {
      toast.error("System has been paused by admin");
    });

    // Kick handler
    newSocket.on("kicked", (data: { reason: string }) => {
      console.log("[Socket] Kicked:", data);
      toast.error(data.reason);
      setTeamInfo(null);
      setCurrentTask(null);
    });

    // Heartbeat
    const heartbeatInterval = setInterval(() => {
      if (newSocket.connected) {
        newSocket.emit("heartbeat");
      }
    }, 10000);

    return () => {
      clearInterval(heartbeatInterval);
      newSocket.disconnect();
    };
  }, []);

  // Actions
  const registerTeam = useCallback(
    (teamName: string, members: string[], notes?: string) => {
      if (socketRef.current?.connected) {
        socketRef.current.emit("register_team", { teamName, members, notes });
      } else {
        toast.error("Not connected to server");
      }
    },
    []
  );

  const startGame = useCallback((taskType: TaskType) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit("start_game", { taskType });
    } else {
      toast.error("Not connected to server");
    }
  }, []);

  const sendStreamData = useCallback(
    (dataUrl: string, taskType: TaskType) => {
      if (socketRef.current?.connected && settings.streaming_enabled) {
        socketRef.current.emit("stream_data", { dataUrl, taskType });
      }
    },
    [settings.streaming_enabled]
  );

  const submitTask = useCallback(
    (taskType: TaskType, content: string, testCases?: any[]) => {
      if (socketRef.current?.connected) {
        socketRef.current.emit("submit_task", { taskType, content, testCases });
      } else {
        toast.error("Not connected to server");
      }
    },
    []
  );

  return (
    <StationContext.Provider
      value={{
        socket,
        isConnected,
        deviceInfo,
        teamInfo,
        settings,
        currentTask,
        submissionResult,
        isProcessing,
        registerTeam,
        startGame,
        sendStreamData,
        submitTask,
      }}
    >
      {children}
    </StationContext.Provider>
  );
}

// ================
// Hook
// ================
export function useStation() {
  const context = useContext(StationContext);
  if (!context) {
    throw new Error("useStation must be used within a StationProvider");
  }
  return context;
}
