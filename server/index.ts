// Load preload to initialize environment variables BEFORE any other imports
import "./preload";

import { createServer } from "http";
import { parse } from "url";
import next from "next";
import { Server as SocketIOServer, Socket } from "socket.io";
import type {
  Device,
  DeviceStatus,
  Team,
  TaskType,
  SocketEvents,
  GlobalSetting,
} from "../src/types/database";
import {
  EventSettingsService,
  DeviceService,
} from "../src/lib/supabase-service";

const dev = process.env.NODE_ENV !== "production";
const hostname = process.env.HOSTNAME || "localhost";
const port = parseInt(process.env.PORT || "3000", 10);

// Initialize Next.js
const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

// In-memory state (in production, use Redis or Supabase)
interface ServerState {
  globalSettings: Record<string, boolean>;
  devices: Map<string, DeviceState>;
  teams: Map<string, TeamState>;
  activeStreams: Map<string, StreamData>;
}

interface DeviceState {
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

interface TeamState {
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

const state: ServerState = {
  globalSettings: {
    allow_registration: true,
    allow_game_start: true,
    show_leaderboard: true,
    random_game_mode: true,
    streaming_enabled: true,
    dark_mode: true,
    sound_enabled: true,
    ai_grading_enabled: true,
    camera_required: false,
  },
  devices: new Map(),
  teams: new Map(),
  activeStreams: new Map(),
};

app.prepare().then(() => {
  const httpServer = createServer((req, res) => {
    const parsedUrl = parse(req.url!, true);
    handle(req, res, parsedUrl);
  });

  // Initialize Socket.IO
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"],
    },
    transports: ["websocket", "polling"],
  });

  // Admin namespace
  const adminNamespace = io.of("/admin");

  // Station namespace
  const stationNamespace = io.of("/station");

  // =====================
  // ADMIN SOCKET HANDLERS
  // =====================
  adminNamespace.on("connection", (socket: Socket) => {
    console.log(`[ADMIN] Connected: ${socket.id}`);

    // Send current state
    socket.emit("init", {
      settings: state.globalSettings,
      devices: Array.from(state.devices.values()),
      teams: Array.from(state.teams.values()),
    });

    // Handle setting updates
    socket.on(
      "update_setting",
      ({ key, value }: { key: string; value: boolean }) => {
        state.globalSettings[key] = value;

        // Broadcast to all admins
        adminNamespace.emit("setting_updated", { key, value });

        // Broadcast relevant updates to stations
        stationNamespace.emit("setting_updated", { key, value });

        // Handle system pause
        if (key === "allow_game_start" && !value) {
          stationNamespace.emit("system_paused");
        }

        console.log(`[ADMIN] Setting updated: ${key} = ${value}`);
      }
    );

    // Approve device
    socket.on("approve_device", (deviceId: string) => {
      const device = state.devices.get(deviceId);
      if (device) {
        device.status = "approved";
        state.devices.set(deviceId, device);

        adminNamespace.emit("device_updated", device);

        // Notify the specific device
        const deviceSocket = stationNamespace.sockets.get(device.socketId);
        if (deviceSocket) {
          deviceSocket.emit("status_changed", { status: "approved" });
        }

        console.log(`[ADMIN] Device approved: ${deviceId}`);
      }
    });

    // Block device
    socket.on("block_device", (deviceId: string) => {
      const device = state.devices.get(deviceId);
      if (device) {
        device.status = "blocked";
        state.devices.set(deviceId, device);

        adminNamespace.emit("device_updated", device);

        // Notify and disconnect the device
        const deviceSocket = stationNamespace.sockets.get(device.socketId);
        if (deviceSocket) {
          deviceSocket.emit("status_changed", { status: "blocked" });
          deviceSocket.disconnect(true);
        }

        console.log(`[ADMIN] Device blocked: ${deviceId}`);
      }
    });

    // Rename device
    socket.on(
      "rename_device",
      ({ deviceId, name }: { deviceId: string; name: string }) => {
        const device = state.devices.get(deviceId);
        if (device) {
          device.name = name;
          state.devices.set(deviceId, device);
          adminNamespace.emit("device_updated", device);
          console.log(`[ADMIN] Device renamed: ${deviceId} -> ${name}`);
        }
      }
    );

    // Kick team
    socket.on("kick_team", (teamId: string) => {
      const team = state.teams.get(teamId);
      if (team) {
        const device = state.devices.get(team.deviceId);
        if (device) {
          const deviceSocket = stationNamespace.sockets.get(device.socketId);
          if (deviceSocket) {
            deviceSocket.emit("kicked", {
              reason: "Admin removed your team from the game.",
            });
          }
        }

        state.teams.delete(teamId);
        adminNamespace.emit("team_removed", teamId);
        console.log(`[ADMIN] Team kicked: ${teamId}`);
      }
    });

    socket.on("disconnect", () => {
      console.log(`[ADMIN] Disconnected: ${socket.id}`);
    });
  });

  // =======================
  // STATION SOCKET HANDLERS
  // =======================
  stationNamespace.on("connection", (socket: Socket) => {
    console.log(`[STATION] Connected: ${socket.id}`);

    // Handle device connection (handshake)
    socket.on(
      "device_connect",
      async (data: { fingerprint: string; ip: string; userAgent: string }) => {
        const { fingerprint, ip, userAgent } = data;

        // Check event settings for device approval requirement
        const settings = await EventSettingsService.get();
        const requireApproval = settings?.require_device_approval ?? true;

        // Check if device exists in database first
        let dbDevice = await DeviceService.getByFingerprint(fingerprint);

        let device = Array.from(state.devices.values()).find(
          (d) => d.fingerprint === fingerprint
        );

        if (dbDevice) {
          // Device exists in database, update it
          await DeviceService.update(dbDevice.id, {
            last_seen: new Date().toISOString(),
            last_active: new Date().toISOString(),
          });

          device = {
            id: dbDevice.id,
            fingerprint: dbDevice.fingerprint,
            name: dbDevice.name || `Device ${state.devices.size + 1}`,
            status: dbDevice.status,
            socketId: socket.id,
            lastHeartbeat: Date.now(),
            ip,
            userAgent,
            teamId: dbDevice.current_team_id || undefined,
          };

          state.devices.set(dbDevice.id, device);

          // If previously blocked, reject
          if (device.status === "blocked") {
            socket.emit("connection_rejected", { reason: "Device is blocked" });
            socket.disconnect(true);
            return;
          }

          socket.emit("device_recognized", {
            deviceId: device.id,
            status: device.status,
            teamId: device.teamId,
          });
        } else {
          // Create new device in database - always start as guest
          const newDevice = await DeviceService.create({
            fingerprint,
            name: `Device ${state.devices.size + 1}`,
            device_type: userAgent.includes("Mobile") ? "mobile" : "desktop",
            status: "guest",
            current_team_id: null,
            station: null,
            last_seen: new Date().toISOString(),
            last_active: new Date().toISOString(),
            ip_address: ip,
            user_agent: userAgent,
          });

          device = {
            id: newDevice.id,
            fingerprint: newDevice.fingerprint,
            name: newDevice.name || `Device ${state.devices.size + 1}`,
            status: "guest",
            socketId: socket.id,
            lastHeartbeat: Date.now(),
            ip,
            userAgent,
          };

          state.devices.set(newDevice.id, device);

          socket.emit("device_registered", {
            deviceId: device.id,
            status: "guest",
          });

          // Notify admins
          adminNamespace.emit("device_connected", device);

          console.log(`[STATION] New device connected as guest: ${device.id}`);
          if (!requireApproval) {
            console.log(`[STATION] Guest can register (approval not required)`);
          }
        }

        // Store device ID on socket
        (socket as any).deviceId = device.id;

        console.log(
          `[STATION] Device connected: ${device.id} (${device.status})`
        );
      }
    );

    // Handle team registration
    socket.on(
      "register_team",
      async (data: { teamName: string; members: string[]; notes?: string }) => {
        const deviceId = (socket as any).deviceId;
        const device = state.devices.get(deviceId);

        if (!device) {
          socket.emit("registration_failed", { reason: "Device not found" });
          return;
        }

        // Check event settings for device approval requirement
        const settings = await EventSettingsService.get();
        const requireApproval = settings?.require_device_approval ?? true;

        // If approval is not required, allow guest, pending, and approved devices to proceed
        if (!requireApproval) {
          // Only blocked devices cannot proceed
          if (device.status === "blocked") {
            socket.emit("registration_failed", {
              reason: "Device blocked by admin",
            });
            return;
          }
        } else {
          // If approval is required, only approved devices can proceed
          if (device.status !== "approved") {
            socket.emit("registration_failed", {
              reason: "Device must be approved before playing",
            });
            return;
          }
        }

        if (!state.globalSettings.allow_registration) {
          socket.emit("registration_failed", {
            reason: "Registration is currently disabled",
          });
          return;
        }

        const teamId = `team_${Date.now()}_${Math.random()
          .toString(36)
          .substr(2, 9)}`;
        const team: TeamState = {
          id: teamId,
          name: data.teamName,
          deviceId: device.id,
          score: 0,
          status: "registered",
          members: data.members,
        };

        state.teams.set(teamId, team);
        device.teamId = teamId;
        state.devices.set(device.id, device);

        socket.emit("registration_success", { teamId, team });

        // Notify admins
        adminNamespace.emit("team_registered", team);

        console.log(`[STATION] Team registered: ${team.name} (${teamId})`);
      }
    );

    // Handle game start
    socket.on("start_game", (data: { taskType: TaskType }) => {
      const deviceId = (socket as any).deviceId;
      const device = state.devices.get(deviceId);

      if (!device?.teamId) {
        socket.emit("game_start_failed", { reason: "No team registered" });
        return;
      }

      if (!state.globalSettings.allow_game_start) {
        socket.emit("game_start_failed", {
          reason: "Games are currently paused",
        });
        return;
      }

      const team = state.teams.get(device.teamId);
      if (!team) {
        socket.emit("game_start_failed", { reason: "Team not found" });
        return;
      }

      team.currentTask = data.taskType;
      team.status = "playing";
      state.teams.set(team.id, team);

      socket.emit("game_started", { taskType: data.taskType });

      // Notify admins
      adminNamespace.emit("team_started_game", {
        teamId: team.id,
        taskType: data.taskType,
      });

      console.log(`[STATION] Game started: ${team.name} - ${data.taskType}`);
    });

    // Handle stream data (screen/canvas capture)
    socket.on(
      "stream_data",
      (data: { dataUrl: string; taskType: TaskType }) => {
        const deviceId = (socket as any).deviceId;
        const device = state.devices.get(deviceId);

        if (!device?.teamId || !state.globalSettings.streaming_enabled) return;

        const streamData: StreamData = {
          teamId: device.teamId,
          deviceId: device.id,
          taskType: data.taskType,
          dataUrl: data.dataUrl,
          timestamp: Date.now(),
        };

        state.activeStreams.set(device.teamId, streamData);

        // Broadcast to admins
        adminNamespace.emit("stream_update", streamData);
      }
    );

    // Handle submission
    socket.on(
      "submit_task",
      async (data: {
        taskType: TaskType;
        content: string;
        testCases?: any[];
      }) => {
        const deviceId = (socket as any).deviceId;
        const device = state.devices.get(deviceId);

        if (!device?.teamId) {
          socket.emit("submission_failed", { reason: "No team registered" });
          return;
        }

        const team = state.teams.get(device.teamId);
        if (!team) {
          socket.emit("submission_failed", { reason: "Team not found" });
          return;
        }

        socket.emit("submission_received", { status: "processing" });

        // Notify admins
        adminNamespace.emit("task_submitted", {
          teamId: team.id,
          teamName: team.name,
          taskType: data.taskType,
          timestamp: Date.now(),
        });

        // In production, this would call Judge0/OpenAI APIs
        // For now, simulate processing
        setTimeout(() => {
          const mockScore = Math.floor(Math.random() * 50) + 50;
          team.score += mockScore;
          team.status = "completed";
          state.teams.set(team.id, team);

          socket.emit("submission_result", {
            score: mockScore,
            totalScore: team.score,
            feedback: "Great work! Your solution passed all test cases.",
            testResults: data.testCases?.map((tc, i) => ({
              id: i,
              passed: Math.random() > 0.2,
              input: tc.input,
              expectedOutput: tc.expected,
              actualOutput: tc.expected,
              executionTime: Math.floor(Math.random() * 100),
            })),
          });

          // Update leaderboard
          adminNamespace.emit("leaderboard_update", {
            teamId: team.id,
            teamName: team.name,
            score: team.score,
          });
        }, 2000);

        console.log(
          `[STATION] Task submitted: ${team.name} - ${data.taskType}`
        );
      }
    );

    // Handle heartbeat
    socket.on("heartbeat", () => {
      const deviceId = (socket as any).deviceId;
      const device = state.devices.get(deviceId);
      if (device) {
        device.lastHeartbeat = Date.now();
        state.devices.set(device.id, device);
      }
    });

    // Handle disconnect
    socket.on("disconnect", () => {
      const deviceId = (socket as any).deviceId;
      console.log(`[STATION] Disconnected: ${socket.id} (Device: ${deviceId})`);

      // Don't remove device, just mark as disconnected
      const device = state.devices.get(deviceId);
      if (device) {
        adminNamespace.emit("device_disconnected", { deviceId: device.id });
      }
    });
  });

  // Heartbeat checker - disconnect stale devices
  setInterval(() => {
    const now = Date.now();
    const timeout = 30000; // 30 seconds

    state.devices.forEach((device) => {
      if (now - device.lastHeartbeat > timeout) {
        adminNamespace.emit("device_stale", { deviceId: device.id });
      }
    });
  }, 10000);

  httpServer.listen(port, () => {
    console.log(`
╔═══════════════════════════════════════════════════╗
║             IT1-CAMP Server Started               ║
╠═══════════════════════════════════════════════════╣
║  Local:    http://${hostname}:${port}                   ║
║  Network:  Check your IP address                  ║
╠═══════════════════════════════════════════════════╣
║  Admin:    http://${hostname}:${port}/admin             ║
║  Station:  http://${hostname}:${port}/station           ║
╚═══════════════════════════════════════════════════╝
    `);
  });
});
