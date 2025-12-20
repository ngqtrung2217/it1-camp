import { createClient } from "@supabase/supabase-js";
import { supabase } from "./supabase";

// Types
export interface GlobalSettings {
  id: string;
  current_task_id: string | null;
  is_paused: boolean;
  timer_seconds: number;
  timer_running: boolean;
  event_name: string;
  event_date: string | null;
  announcement: string | null;
  updated_at: string;
}

export interface Device {
  id: string;
  name: string;
  ip_address: string | null;
  status: "online" | "offline" | "playing" | "idle";
  current_team_id: string | null;
  last_heartbeat: string;
  created_at: string;
}

export interface Team {
  id: string;
  name: string;
  device_id: string | null;
  score: number;
  created_at: string;
  updated_at: string;
}

export interface TeamMember {
  id: string;
  team_id: string;
  name: string;
  student_id: string | null;
  email: string | null;
  role: string;
  created_at: string;
}

export interface Task {
  id: string;
  type: "code" | "draw" | "rubik";
  title: string;
  description: string | null;
  content?: string | null;
  time_limit: number;
  max_score: number;
  difficulty: "easy" | "medium" | "hard";
  is_active?: boolean;
  active?: boolean;
  assets?: TaskAssets | null;
  config: Record<string, unknown> | null;
  created_at: string;
}

export interface TaskAssets {
  test_cases?: Array<{
    input: string;
    expected_output: string;
    is_hidden?: boolean;
  }>;
  starter_code?: string;
  reference_image_url?: string;
  grading_criteria?: string;
  pattern_size?: number;
  num_rounds?: number;
  prompt?: string;
}

export interface TestCase {
  id: string;
  task_id: string;
  input: string | null;
  expected_output: string;
  is_hidden: boolean;
  points: number;
  order_index: number;
}

export interface Session {
  id: string;
  team_id: string;
  task_id: string;
  device_id: string | null;
  start_time: string;
  end_time: string | null;
  score: number;
  submission_data: Record<string, unknown> | null;
  status: "in_progress" | "completed" | "timeout" | "submitted";
  created_at: string;
}

export interface ActivityLog {
  id: string;
  action: string;
  description: string;
  metadata: Record<string, unknown> | null;
  created_at: string;
}

export interface LeaderboardEntry {
  team_id: string;
  team_name: string;
  score: number;
  device_id: string | null;
  device_name: string | null;
  sessions_count: number;
}

// Server-side Supabase client (for server components & API routes)
export function getServerSupabase() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

  return createClient(supabaseUrl, supabaseServiceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

// ==================== GLOBAL SETTINGS ====================

export async function getGlobalSettings(): Promise<GlobalSettings | null> {
  const { data, error } = await supabase
    .from("global_settings")
    .select("*")
    .single();

  if (error) {
    console.error("Error fetching global settings:", error);
    return null;
  }
  return data;
}

export async function updateGlobalSettings(
  updates: Partial<GlobalSettings>
): Promise<GlobalSettings | null> {
  const { data, error } = await supabase
    .from("global_settings")
    .update(updates)
    .eq("id", "default")
    .select()
    .single();

  if (error) {
    console.error("Error updating global settings:", error);
    return null;
  }
  return data;
}

export async function setCurrentTask(taskId: string | null): Promise<boolean> {
  const { error } = await supabase
    .from("global_settings")
    .update({ current_task_id: taskId })
    .eq("id", "default");

  return !error;
}

export async function togglePause(isPaused: boolean): Promise<boolean> {
  const { error } = await supabase
    .from("global_settings")
    .update({ is_paused: isPaused })
    .eq("id", "default");

  return !error;
}

export async function setTimer(
  seconds: number,
  running: boolean
): Promise<boolean> {
  const { error } = await supabase
    .from("global_settings")
    .update({ timer_seconds: seconds, timer_running: running })
    .eq("id", "default");

  return !error;
}

// ==================== DEVICES ====================

export async function getAllDevices(): Promise<Device[]> {
  const { data, error } = await supabase
    .from("devices")
    .select("*")
    .order("name");

  if (error) {
    console.error("Error fetching devices:", error);
    return [];
  }
  return data || [];
}

export async function getDevice(id: string): Promise<Device | null> {
  const { data, error } = await supabase
    .from("devices")
    .select("*")
    .eq("id", id)
    .single();

  if (error) {
    console.error("Error fetching device:", error);
    return null;
  }
  return data;
}

export async function getDeviceByName(name: string): Promise<Device | null> {
  const { data, error } = await supabase
    .from("devices")
    .select("*")
    .eq("name", name)
    .single();

  if (error && error.code !== "PGRST116") {
    console.error("Error fetching device by name:", error);
    return null;
  }
  return data;
}

export async function createDevice(
  device: Omit<Device, "id" | "created_at">
): Promise<Device | null> {
  const { data, error } = await supabase
    .from("devices")
    .insert(device)
    .select()
    .single();

  if (error) {
    console.error("Error creating device:", error);
    return null;
  }
  return data;
}

export async function updateDevice(
  id: string,
  updates: Partial<Device>
): Promise<Device | null> {
  const { data, error } = await supabase
    .from("devices")
    .update(updates)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    console.error("Error updating device:", error);
    return null;
  }
  return data;
}

export async function updateDeviceHeartbeat(id: string): Promise<boolean> {
  const { error } = await supabase
    .from("devices")
    .update({
      last_heartbeat: new Date().toISOString(),
      status: "online",
    })
    .eq("id", id);

  return !error;
}

export async function setDeviceStatus(
  id: string,
  status: Device["status"]
): Promise<boolean> {
  const { error } = await supabase
    .from("devices")
    .update({ status })
    .eq("id", id);

  return !error;
}

export async function assignTeamToDevice(
  deviceId: string,
  teamId: string | null
): Promise<boolean> {
  const { error } = await supabase
    .from("devices")
    .update({ current_team_id: teamId })
    .eq("id", deviceId);

  return !error;
}

export async function deleteDevice(id: string): Promise<boolean> {
  const { error } = await supabase.from("devices").delete().eq("id", id);

  return !error;
}

// ==================== TEAMS ====================

export async function getAllTeams(): Promise<Team[]> {
  const { data, error } = await supabase
    .from("teams")
    .select("*")
    .order("score", { ascending: false });

  if (error) {
    console.error("Error fetching teams:", error);
    return [];
  }
  return data || [];
}

export async function getTeam(id: string): Promise<Team | null> {
  const { data, error } = await supabase
    .from("teams")
    .select("*")
    .eq("id", id)
    .single();

  if (error) {
    console.error("Error fetching team:", error);
    return null;
  }
  return data;
}

export async function getTeamWithMembers(
  id: string
): Promise<(Team & { members: TeamMember[] }) | null> {
  const { data, error } = await supabase
    .from("teams")
    .select(
      `
      *,
      members:team_members(*)
    `
    )
    .eq("id", id)
    .single();

  if (error) {
    console.error("Error fetching team with members:", error);
    return null;
  }
  return data;
}

export async function createTeam(
  team: Omit<Team, "id" | "score" | "created_at" | "updated_at">,
  members?: Omit<TeamMember, "id" | "team_id" | "created_at">[]
): Promise<Team | null> {
  // Create team
  const { data: teamData, error: teamError } = await supabase
    .from("teams")
    .insert(team)
    .select()
    .single();

  if (teamError) {
    console.error("Error creating team:", teamError);
    return null;
  }

  // Create members if provided
  if (members && members.length > 0) {
    const membersWithTeamId = members.map((m) => ({
      ...m,
      team_id: teamData.id,
    }));

    const { error: membersError } = await supabase
      .from("team_members")
      .insert(membersWithTeamId);

    if (membersError) {
      console.error("Error creating team members:", membersError);
    }
  }

  return teamData;
}

export async function updateTeam(
  id: string,
  updates: Partial<Team>
): Promise<Team | null> {
  const { data, error } = await supabase
    .from("teams")
    .update(updates)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    console.error("Error updating team:", error);
    return null;
  }
  return data;
}

export async function updateTeamScore(
  id: string,
  scoreToAdd: number
): Promise<boolean> {
  const { data: team } = await supabase
    .from("teams")
    .select("score")
    .eq("id", id)
    .single();

  if (!team) return false;

  const { error } = await supabase
    .from("teams")
    .update({ score: team.score + scoreToAdd })
    .eq("id", id);

  return !error;
}

export async function deleteTeam(id: string): Promise<boolean> {
  const { error } = await supabase.from("teams").delete().eq("id", id);

  return !error;
}

// ==================== TEAM MEMBERS ====================

export async function getTeamMembers(teamId: string): Promise<TeamMember[]> {
  const { data, error } = await supabase
    .from("team_members")
    .select("*")
    .eq("team_id", teamId)
    .order("created_at");

  if (error) {
    console.error("Error fetching team members:", error);
    return [];
  }
  return data || [];
}

export async function addTeamMember(
  member: Omit<TeamMember, "id" | "created_at">
): Promise<TeamMember | null> {
  const { data, error } = await supabase
    .from("team_members")
    .insert(member)
    .select()
    .single();

  if (error) {
    console.error("Error adding team member:", error);
    return null;
  }
  return data;
}

export async function removeTeamMember(id: string): Promise<boolean> {
  const { error } = await supabase.from("team_members").delete().eq("id", id);

  return !error;
}

// ==================== TASKS ====================

export async function getAllTasks(): Promise<Task[]> {
  const { data, error } = await supabase
    .from("tasks")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error fetching tasks:", error);
    return [];
  }
  return data || [];
}

export async function getActiveTasks(): Promise<Task[]> {
  const { data, error } = await supabase
    .from("tasks")
    .select("*")
    .eq("is_active", true)
    .order("type");

  if (error) {
    console.error("Error fetching active tasks:", error);
    return [];
  }
  return data || [];
}

export async function getTasksByType(type: Task["type"]): Promise<Task[]> {
  const { data, error } = await supabase
    .from("tasks")
    .select("*")
    .eq("type", type)
    .eq("is_active", true)
    .order("difficulty");

  if (error) {
    console.error("Error fetching tasks by type:", error);
    return [];
  }
  return data || [];
}

export async function getTask(id: string): Promise<Task | null> {
  const { data, error } = await supabase
    .from("tasks")
    .select("*")
    .eq("id", id)
    .single();

  if (error) {
    console.error("Error fetching task:", error);
    return null;
  }
  return data;
}

export async function getTaskWithTestCases(
  id: string
): Promise<(Task & { test_cases: TestCase[] }) | null> {
  const { data, error } = await supabase
    .from("tasks")
    .select(
      `
      *,
      test_cases(*)
    `
    )
    .eq("id", id)
    .single();

  if (error) {
    console.error("Error fetching task with test cases:", error);
    return null;
  }
  return data;
}

export async function createTask(
  task: Omit<Task, "id" | "created_at">
): Promise<Task | null> {
  const { data, error } = await supabase
    .from("tasks")
    .insert(task)
    .select()
    .single();

  if (error) {
    console.error("Error creating task:", error);
    return null;
  }
  return data;
}

export async function updateTask(
  id: string,
  updates: Partial<Task>
): Promise<Task | null> {
  const { data, error } = await supabase
    .from("tasks")
    .update(updates)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    console.error("Error updating task:", error);
    return null;
  }
  return data;
}

export async function deleteTask(id: string): Promise<boolean> {
  const { error } = await supabase.from("tasks").delete().eq("id", id);

  return !error;
}

// ==================== TEST CASES ====================

export async function getTestCases(taskId: string): Promise<TestCase[]> {
  const { data, error } = await supabase
    .from("test_cases")
    .select("*")
    .eq("task_id", taskId)
    .order("order_index");

  if (error) {
    console.error("Error fetching test cases:", error);
    return [];
  }
  return data || [];
}

export async function getVisibleTestCases(taskId: string): Promise<TestCase[]> {
  const { data, error } = await supabase
    .from("test_cases")
    .select("*")
    .eq("task_id", taskId)
    .eq("is_hidden", false)
    .order("order_index");

  if (error) {
    console.error("Error fetching visible test cases:", error);
    return [];
  }
  return data || [];
}

export async function createTestCase(
  testCase: Omit<TestCase, "id">
): Promise<TestCase | null> {
  const { data, error } = await supabase
    .from("test_cases")
    .insert(testCase)
    .select()
    .single();

  if (error) {
    console.error("Error creating test case:", error);
    return null;
  }
  return data;
}

export async function updateTestCase(
  id: string,
  updates: Partial<TestCase>
): Promise<TestCase | null> {
  const { data, error } = await supabase
    .from("test_cases")
    .update(updates)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    console.error("Error updating test case:", error);
    return null;
  }
  return data;
}

export async function deleteTestCase(id: string): Promise<boolean> {
  const { error } = await supabase.from("test_cases").delete().eq("id", id);

  return !error;
}

// ==================== SESSIONS ====================

export async function getAllSessions(): Promise<Session[]> {
  const { data, error } = await supabase
    .from("sessions")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error fetching sessions:", error);
    return [];
  }
  return data || [];
}

export async function getActiveSessions(): Promise<Session[]> {
  const { data, error } = await supabase
    .from("sessions")
    .select(
      `
      *,
      team:teams(name),
      task:tasks(title, type),
      device:devices(name)
    `
    )
    .eq("status", "in_progress")
    .order("start_time", { ascending: false });

  if (error) {
    console.error("Error fetching active sessions:", error);
    return [];
  }
  return data || [];
}

export async function getTeamSessions(teamId: string): Promise<Session[]> {
  const { data, error } = await supabase
    .from("sessions")
    .select(
      `
      *,
      task:tasks(title, type, max_score)
    `
    )
    .eq("team_id", teamId)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error fetching team sessions:", error);
    return [];
  }
  return data || [];
}

export async function createSession(
  session: Omit<Session, "id" | "created_at">
): Promise<Session | null> {
  const { data, error } = await supabase
    .from("sessions")
    .insert(session)
    .select()
    .single();

  if (error) {
    console.error("Error creating session:", error);
    return null;
  }
  return data;
}

export async function updateSession(
  id: string,
  updates: Partial<Session>
): Promise<Session | null> {
  const { data, error } = await supabase
    .from("sessions")
    .update(updates)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    console.error("Error updating session:", error);
    return null;
  }
  return data;
}

export async function submitSession(
  id: string,
  score: number,
  submissionData: Record<string, unknown>
): Promise<Session | null> {
  const { data, error } = await supabase
    .from("sessions")
    .update({
      status: "submitted",
      end_time: new Date().toISOString(),
      score,
      submission_data: submissionData,
    })
    .eq("id", id)
    .select()
    .single();

  if (error) {
    console.error("Error submitting session:", error);
    return null;
  }
  return data;
}

// ==================== LEADERBOARD ====================

export async function getLeaderboard(limit = 10): Promise<LeaderboardEntry[]> {
  const { data, error } = await supabase
    .from("leaderboard")
    .select("*")
    .limit(limit);

  if (error) {
    console.error("Error fetching leaderboard:", error);
    return [];
  }
  return data || [];
}

// ==================== ACTIVITY LOG ====================

export async function getRecentActivity(limit = 50): Promise<ActivityLog[]> {
  const { data, error } = await supabase
    .from("activity_logs")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    console.error("Error fetching activity log:", error);
    return [];
  }
  return data || [];
}

export async function logActivity(
  action: string,
  detailsOrDescription?: Record<string, unknown> | string,
  teamId?: string,
  deviceId?: string
): Promise<ActivityLog | null> {
  // Support both object details and string description
  const description =
    typeof detailsOrDescription === "string"
      ? detailsOrDescription
      : JSON.stringify(detailsOrDescription);

  const metadata: Record<string, unknown> = {};
  if (typeof detailsOrDescription !== "string") {
    Object.assign(metadata, detailsOrDescription);
  }
  if (teamId) metadata.team_id = teamId;
  if (deviceId) metadata.device_id = deviceId;

  const { data, error } = await supabase
    .from("activity_logs")
    .insert({
      action,
      description,
      metadata: Object.keys(metadata).length > 0 ? metadata : null,
    })
    .select()
    .single();

  if (error) {
    console.error("Error logging activity:", error);
    return null;
  }
  return data;
}

// ==================== REALTIME SUBSCRIPTIONS ====================

export function subscribeToSettings(
  callback: (settings: GlobalSettings) => void
) {
  return supabase
    .channel("global_settings_changes")
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "global_settings",
      },
      (payload) => {
        callback(payload.new as GlobalSettings);
      }
    )
    .subscribe();
}

export function subscribeToDevices(
  callback: (device: Device, event: string) => void
) {
  return supabase
    .channel("devices_changes")
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "devices",
      },
      (payload) => {
        callback(payload.new as Device, payload.eventType);
      }
    )
    .subscribe();
}

export function subscribeToTeams(
  callback: (team: Team, event: string) => void
) {
  return supabase
    .channel("teams_changes")
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "teams",
      },
      (payload) => {
        callback(payload.new as Team, payload.eventType);
      }
    )
    .subscribe();
}

export function subscribeToSessions(
  callback: (session: Session, event: string) => void
) {
  return supabase
    .channel("sessions_changes")
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "sessions",
      },
      (payload) => {
        callback(payload.new as Session, payload.eventType);
      }
    )
    .subscribe();
}

export function subscribeToLeaderboard(
  callback: (entries: LeaderboardEntry[]) => void
) {
  return supabase
    .channel("leaderboard_changes")
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "teams",
      },
      async () => {
        // Refetch leaderboard when teams change
        const entries = await getLeaderboard(10);
        callback(entries);
      }
    )
    .subscribe();
}

// ==================== UTILITY FUNCTIONS ====================

export async function checkDatabaseConnection(): Promise<boolean> {
  const { error } = await supabase
    .from("global_settings")
    .select("id")
    .single();
  return !error;
}

export async function getStats() {
  const [devices, teams, sessions, tasks] = await Promise.all([
    getAllDevices(),
    getAllTeams(),
    getAllSessions(),
    getAllTasks(),
  ]);

  const onlineDevices = devices.filter(
    (d) => d.status === "online" || d.status === "playing"
  );
  const activeSessions = sessions.filter((s) => s.status === "in_progress");
  const completedSessions = sessions.filter(
    (s) => s.status === "completed" || s.status === "submitted"
  );

  return {
    totalDevices: devices.length,
    onlineDevices: onlineDevices.length,
    totalTeams: teams.length,
    activeSessions: activeSessions.length,
    completedSessions: completedSessions.length,
    totalTasks: tasks.length,
    averageScore:
      teams.length > 0
        ? Math.round(teams.reduce((sum, t) => sum + t.score, 0) / teams.length)
        : 0,
  };
}

// ==================== SERVICE CLASSES ====================

import type {
  Team as TeamType,
  Device as DeviceType,
  Task as TaskType,
  Session as SessionType,
  ActivityLog as ActivityLogType,
  EventSettings,
} from "@/types/database";

// Team Service
export const TeamService = {
  async getAll(): Promise<TeamType[]> {
    const { data, error } = await supabase
      .from("teams")
      .select("*")
      .order("total_score", { ascending: false });
    if (error) throw error;
    return data || [];
  },

  async getById(id: string): Promise<TeamType | null> {
    const { data, error } = await supabase
      .from("teams")
      .select("*")
      .eq("id", id)
      .single();
    if (error) return null;
    return data;
  },

  async getByAccessCode(accessCode: string): Promise<TeamType | null> {
    if (!accessCode || accessCode === "") {
      return null;
    }
    const { data, error } = await supabase
      .from("teams")
      .select("*")
      .eq("access_code", accessCode)
      .single();
    if (error) return null;
    return data;
  },

  async create(
    team: Omit<TeamType, "id" | "created_at" | "total_score" | "access_code">
  ): Promise<{ team: TeamType; accessCode: string }> {
    // Generate unique 6-digit access code
    let accessCode = "";
    let attempts = 0;
    const maxAttempts = 10;

    while (attempts < maxAttempts) {
      accessCode = Math.floor(100000 + Math.random() * 900000).toString();

      // Check if code already exists
      const existing = await TeamService.getByAccessCode(accessCode);
      if (!existing) break;

      attempts++;
    }

    if (attempts >= maxAttempts) {
      throw new Error("Failed to generate unique access code");
    }

    const { data, error } = await supabase
      .from("teams")
      .insert({ ...team, total_score: 0, access_code: accessCode })
      .select()
      .single();
    if (error) throw error;
    return { team: data, accessCode };
  },

  async update(id: string, updates: Partial<TeamType>): Promise<TeamType> {
    const { data, error } = await supabase
      .from("teams")
      .update(updates)
      .eq("id", id)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async delete(id: string): Promise<void> {
    const { error } = await supabase.from("teams").delete().eq("id", id);
    if (error) throw error;
  },

  async updateScore(id: string, score: number): Promise<void> {
    const { error } = await supabase
      .from("teams")
      .update({ total_score: score })
      .eq("id", id);
    if (error) throw error;
  },

  async addScore(id: string, scoreToAdd: number): Promise<void> {
    console.log("TeamService.addScore called:", { id, scoreToAdd });

    // Get current score first
    const team = await TeamService.getById(id);
    if (!team) {
      console.error("Team not found:", id);
      throw new Error("Team not found");
    }

    const currentScore = team.total_score || 0;
    const newScore = currentScore + scoreToAdd;
    console.log("Updating score:", { currentScore, scoreToAdd, newScore });

    const { data, error } = await supabase
      .from("teams")
      .update({ total_score: newScore })
      .eq("id", id)
      .select();

    if (error) {
      console.error("Failed to update team score:", error);
      throw error;
    }

    console.log("Team score updated successfully:", data);
  },

  /**
   * Calculate team's total score from their best score per task
   * This is the source of truth for team scoring
   */
  async calculateTotalScore(teamId: string): Promise<number> {
    const { data: sessions, error } = await supabase
      .from("sessions")
      .select("task_id, final_score")
      .eq("team_id", teamId)
      .eq("status", "completed")
      .not("final_score", "is", null);

    if (error) {
      console.error("Failed to get sessions for score calculation:", error);
      return 0;
    }

    if (!sessions || sessions.length === 0) {
      return 0;
    }

    // Group by task_id and get max score for each task
    const taskBestScores = new Map<string, number>();
    for (const session of sessions) {
      const currentBest = taskBestScores.get(session.task_id) || 0;
      const sessionScore = session.final_score || 0;
      if (sessionScore > currentBest) {
        taskBestScores.set(session.task_id, sessionScore);
      }
    }

    // Sum all best scores
    const total = Array.from(taskBestScores.values()).reduce(
      (sum, score) => sum + score,
      0
    );
    return total;
  },

  /**
   * Add score for a specific task - only updates if new score is higher than previous best
   * Returns the score delta (how much was actually added)
   * NOTE: This no longer updates team.total_score - that is calculated dynamically
   */
  async addScoreForTask(
    teamId: string,
    taskId: string,
    newScore: number,
    currentSessionId?: string // Optional: to exclude current session from comparison
  ): Promise<{ added: number; previousBest: number; isNewBest: boolean }> {
    console.log("TeamService.addScoreForTask called:", {
      teamId,
      taskId,
      newScore,
      currentSessionId,
    });

    // Build query to get team's best score for this task from completed sessions
    let query = supabase
      .from("sessions")
      .select("final_score")
      .eq("team_id", teamId)
      .eq("task_id", taskId)
      .eq("status", "completed")
      .not("final_score", "is", null)
      .order("final_score", { ascending: false })
      .limit(1);

    // Exclude current session if provided
    if (currentSessionId) {
      query = query.neq("id", currentSessionId);
    }

    const { data: previousSessions, error: sessionError } = await query;

    if (sessionError) {
      console.error("Failed to get previous sessions:", sessionError);
      throw sessionError;
    }

    // Get the best previous score (excluding current session if provided)
    const previousBest =
      previousSessions && previousSessions.length > 0
        ? previousSessions[0].final_score || 0
        : 0;

    const isNewBest = newScore > previousBest;
    const scoreDelta = isNewBest ? newScore - previousBest : 0;

    console.log("Score comparison:", {
      newScore,
      previousBest,
      isNewBest,
      scoreDelta,
    });

    // Note: We no longer update team.total_score here
    // It will be calculated dynamically from sessions when needed

    return { added: scoreDelta, previousBest, isNewBest };
  },

  subscribeToAll(callback: (teams: TeamType[]) => void): () => void {
    const channel = supabase
      .channel("teams_realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "teams" },
        async () => {
          const teams = await TeamService.getAll();
          callback(teams);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  },

  /**
   * Get score breakdown by game type for a team
   * Excludes rubik scores if excludeRubik is true
   */
  async getScoreBreakdown(
    teamId: string,
    excludeRubik: boolean = false
  ): Promise<Record<string, number>> {
    const { data: sessions, error } = await supabase
      .from("sessions")
      .select("task_id, final_score, tasks(type)")
      .eq("team_id", teamId)
      .eq("status", "completed")
      .not("final_score", "is", null);

    if (error) {
      console.error("Failed to get score breakdown:", error);
      throw error;
    }

    const breakdown: Record<string, number> = {};
    const taskBestScores = new Map<string, number>(); // task_id -> best_score

    // Find best score per task
    for (const session of sessions || []) {
      const taskType = (session as any).tasks?.type;
      const taskId = session.task_id;
      if (!taskType || !taskId) continue;

      // Skip rubik if excludeRubik is true
      if (excludeRubik && taskType === "rubik") continue;

      // Track best score for this task
      const currentBest = taskBestScores.get(taskId) || 0;
      if (session.final_score && session.final_score > currentBest) {
        taskBestScores.set(taskId, session.final_score);
      }
    }

    // Group best scores by task type
    const sessionMap = new Map<string, any>();
    for (const session of sessions || []) {
      const taskType = (session as any).tasks?.type;
      const taskId = session.task_id;
      if (!taskType || !taskId) continue;

      if (!sessionMap.has(taskId)) {
        sessionMap.set(taskId, session);
      }
    }

    for (const [taskId, session] of sessionMap.entries()) {
      const taskType = (session as any).tasks?.type;
      const bestScore = taskBestScores.get(taskId) || 0;

      if (!breakdown[taskType]) {
        breakdown[taskType] = 0;
      }
      breakdown[taskType] += bestScore;
    }

    return breakdown;
  },

  /**
   * Get detailed game history for a team (best scores per task)
   */
  async getGameHistory(
    teamId: string,
    excludeRubik: boolean = false
  ): Promise<
    Array<{
      taskId: string;
      taskType: string;
      taskTitle: string;
      bestScore: number;
      attempts: number;
      lastPlayed: string;
    }>
  > {
    const { data: sessions, error } = await supabase
      .from("sessions")
      .select("task_id, final_score, end_time, tasks(type, title)")
      .eq("team_id", teamId)
      .eq("status", "completed")
      .not("final_score", "is", null)
      .order("end_time", { ascending: false });

    if (error) {
      console.error("Failed to get game history:", error);
      throw error;
    }

    // Group by task_id
    const taskMap = new Map<
      string,
      {
        taskType: string;
        taskTitle: string;
        scores: number[];
        lastPlayed: string;
      }
    >();

    for (const session of sessions || []) {
      const taskType = (session as any).tasks?.type;
      const taskTitle = (session as any).tasks?.title || "Unknown Task";

      // Skip rubik if excludeRubik is true
      if (excludeRubik && taskType === "rubik") continue;

      if (!taskType) continue;

      if (!taskMap.has(session.task_id)) {
        taskMap.set(session.task_id, {
          taskType,
          taskTitle,
          scores: [],
          lastPlayed: session.end_time || new Date().toISOString(),
        });
      }

      const entry = taskMap.get(session.task_id)!;
      entry.scores.push(session.final_score || 0);
      if (session.end_time && session.end_time > entry.lastPlayed) {
        entry.lastPlayed = session.end_time;
      }
    }

    // Convert to array and calculate stats
    return Array.from(taskMap.entries()).map(([taskId, data]) => ({
      taskId,
      taskType: data.taskType,
      taskTitle: data.taskTitle,
      bestScore: Math.max(...data.scores),
      attempts: data.scores.length,
      lastPlayed: data.lastPlayed,
    }));
  },

  /**
   * Recalculate team total score based on sessions
   * Useful for fixing score discrepancies or applying exclude rubik setting
   */
  async recalculateTotalScore(
    teamId: string,
    excludeRubik: boolean = false
  ): Promise<number> {
    const { data: sessions, error } = await supabase
      .from("sessions")
      .select("task_id, final_score, tasks(type)")
      .eq("team_id", teamId)
      .eq("status", "completed")
      .not("final_score", "is", null);

    if (error) {
      console.error("Failed to recalculate score:", error);
      throw error;
    }

    // Group by task to get best score per task
    const taskBestScores = new Map<string, number>();

    for (const session of sessions || []) {
      const taskType = (session as any).tasks?.type;

      // Skip rubik if excludeRubik is true
      if (excludeRubik && taskType === "rubik") continue;

      const currentBest = taskBestScores.get(session.task_id) || 0;
      const sessionScore = session.final_score || 0;

      if (sessionScore > currentBest) {
        taskBestScores.set(session.task_id, sessionScore);
      }
    }

    // Sum up all best scores
    const totalScore = Array.from(taskBestScores.values()).reduce(
      (sum, score) => sum + score,
      0
    );

    // Update team's total_score
    await TeamService.updateScore(teamId, totalScore);

    return totalScore;
  },
};

// Device Service
export const DeviceService = {
  async getAll(): Promise<DeviceType[]> {
    const { data, error } = await supabase
      .from("devices")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data || [];
  },

  async getByFingerprint(fingerprint: string): Promise<DeviceType | null> {
    const { data, error } = await supabase
      .from("devices")
      .select("*")
      .eq("fingerprint", fingerprint)
      .single();
    if (error) return null;
    return data;
  },

  async create(
    device: Omit<DeviceType, "id" | "created_at">
  ): Promise<DeviceType> {
    const { data, error } = await supabase
      .from("devices")
      .insert(device)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async update(id: string, updates: Partial<DeviceType>): Promise<DeviceType> {
    const { data, error } = await supabase
      .from("devices")
      .update(updates)
      .eq("id", id)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async updateStatus(id: string, status: DeviceType["status"]): Promise<void> {
    const { error } = await supabase
      .from("devices")
      .update({ status })
      .eq("id", id);
    if (error) throw error;
  },

  async delete(id: string): Promise<void> {
    const { error } = await supabase.from("devices").delete().eq("id", id);
    if (error) throw error;
  },

  subscribeToAll(callback: (devices: DeviceType[]) => void): () => void {
    const channel = supabase
      .channel("devices_realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "devices" },
        async () => {
          const devices = await DeviceService.getAll();
          callback(devices);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  },
};

// Task Service
export const TaskService = {
  async getAll(): Promise<TaskType[]> {
    const { data, error } = await supabase
      .from("tasks")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data || [];
  },

  async getActive(): Promise<TaskType[]> {
    const { data, error } = await supabase
      .from("tasks")
      .select("*")
      .eq("active", true)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data || [];
  },

  async getByType(type: TaskType["type"]): Promise<TaskType[]> {
    const { data, error } = await supabase
      .from("tasks")
      .select("*")
      .eq("type", type)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data || [];
  },

  async getById(id: string): Promise<TaskType | null> {
    if (!id || id === "") {
      throw new Error("Task ID cannot be empty");
    }
    const { data, error } = await supabase
      .from("tasks")
      .select("*")
      .eq("id", id)
      .single();
    if (error) throw error;
    return data;
  },

  async create(task: Omit<TaskType, "id" | "created_at">): Promise<TaskType> {
    const { data, error } = await supabase
      .from("tasks")
      .insert(task)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async update(id: string, updates: Partial<TaskType>): Promise<TaskType> {
    const { data, error } = await supabase
      .from("tasks")
      .update(updates)
      .eq("id", id)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async delete(id: string): Promise<void> {
    const { error } = await supabase.from("tasks").delete().eq("id", id);
    if (error) throw error;
  },

  async toggleActive(id: string, active: boolean): Promise<void> {
    const { error } = await supabase
      .from("tasks")
      .update({ active })
      .eq("id", id);
    if (error) throw error;
  },
};

// Session Service
export const SessionService = {
  async getAll(): Promise<SessionType[]> {
    const { data, error } = await supabase
      .from("sessions")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data || [];
  },

  async getAllWithTasks(): Promise<(SessionType & { task_type?: string })[]> {
    const { data, error } = await supabase
      .from("sessions")
      .select("*, tasks(type)")
      .eq("status", "completed")
      .order("created_at", { ascending: false });
    if (error) throw error;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (data || []).map((session: any) => ({
      ...session,
      task_type: session.tasks?.type,
    }));
  },

  async getByTeam(teamId: string): Promise<SessionType[]> {
    const { data, error } = await supabase
      .from("sessions")
      .select("*")
      .eq("team_id", teamId)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data || [];
  },

  async getById(id: string): Promise<SessionType | null> {
    const { data, error } = await supabase
      .from("sessions")
      .select("*")
      .eq("id", id)
      .single();
    if (error) return null;
    return data;
  },

  async create(
    session: Omit<SessionType, "id" | "created_at">
  ): Promise<SessionType> {
    // Validate UUID fields before insert
    if (!session.team_id || session.team_id === "") {
      throw new Error("team_id is required and cannot be empty");
    }
    if (!session.task_id || session.task_id === "") {
      throw new Error("task_id is required and cannot be empty");
    }

    const { data, error } = await supabase
      .from("sessions")
      .insert(session)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async update(
    id: string,
    updates: Partial<SessionType>
  ): Promise<SessionType> {
    const { data, error } = await supabase
      .from("sessions")
      .update(updates)
      .eq("id", id)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async getActiveSessionByTask(taskId: string): Promise<SessionType | null> {
    const { data, error } = await supabase
      .from("sessions")
      .select("*, teams(name)")
      .eq("task_id", taskId)
      .in("status", ["in_progress", "playing"])
      .order("start_time", { ascending: false })
      .limit(1)
      .single();

    if (error) {
      // No active session found
      if (error.code === "PGRST116") return null;
      console.error("Error checking active session:", error);
      return null;
    }
    return data;
  },
};

// Activity Service
export const ActivityService = {
  async getAll(limit = 50, offset = 0): Promise<ActivityLogType[]> {
    const { data, error } = await supabase
      .from("activity_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);
    if (error) throw error;
    return data || [];
  },

  async create(
    action: string,
    description: string,
    metadata?: Record<string, unknown>
  ): Promise<ActivityLogType> {
    const { data, error } = await supabase
      .from("activity_logs")
      .insert({ action, description, metadata })
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async clearAll(): Promise<void> {
    const { error } = await supabase
      .from("activity_logs")
      .delete()
      .neq("id", "");
    if (error) throw error;
  },
};

// Event Settings Service
export const EventSettingsService = {
  async get(): Promise<EventSettings | null> {
    const { data, error } = await supabase
      .from("event_settings")
      .select("*")
      .single();
    if (error) {
      // If no settings exist, create default
      if (error.code === "PGRST116") {
        return await EventSettingsService.createDefault();
      }
      return null;
    }
    return data;
  },

  async createDefault(): Promise<EventSettings> {
    const defaultSettings = {
      event_name: "IT1-CAMP 2025",
      event_description: null,
      game_duration_minutes: 30,
      warning_time_minutes: 5,
      auto_submit_on_timeout: true,
      code_enabled: true,
      draw_enabled: true,
      rubik_enabled: true,
      code_max_score: 100,
      draw_max_score: 100,
      rubik_max_score: 100,
      ai_grading_enabled: true,
      openai_model: "gpt-4-vision-preview",
      require_device_approval: true,
      allow_multiple_sessions: false,
      exclude_rubik_from_total: false, // By default, include rubik scores
    };

    const { data, error } = await supabase
      .from("event_settings")
      .insert(defaultSettings)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async update(updates: Partial<EventSettings>): Promise<EventSettings> {
    // First check if exists
    const existing = await EventSettingsService.get();

    if (!existing) {
      // Create with updates
      const { data, error } = await supabase
        .from("event_settings")
        .insert(updates)
        .select()
        .single();
      if (error) throw error;
      return data;
    }

    const { data, error } = await supabase
      .from("event_settings")
      .update(updates)
      .eq("id", existing.id)
      .select()
      .single();
    if (error) throw error;
    return data;
  },
};

// Auth Service for admin authentication
export const AuthService = {
  async verifyPassword(password: string): Promise<boolean> {
    const settings = await EventSettingsService.get();
    return settings?.admin_password === password;
  },

  async updatePassword(newPassword: string): Promise<void> {
    // Update password and set password_changed_at to invalidate all existing sessions
    await EventSettingsService.update({ 
      admin_password: newPassword,
      password_changed_at: new Date().toISOString()
    });
  },
};

// Activity Log Service
export const ActivityLogService = {
  async log(entry: {
    action: string;
    details?: Record<string, unknown>;
    team_id?: string | null;
    device_id?: string | null;
  }): Promise<ActivityLogType | null> {
    try {
      // Convert details to description (string) and metadata (object)
      const description = entry.details
        ? `${entry.action}: ${JSON.stringify(entry.details).substring(0, 200)}`
        : entry.action;

      const { data, error } = await supabase
        .from("activity_logs")
        .insert({
          action: entry.action,
          description: description,
          metadata: entry.details || null,
        })
        .select()
        .single();

      if (error) {
        console.error("Failed to log activity:", error);
        return null;
      }
      return data;
    } catch (err) {
      console.error("Activity log error:", err);
      return null;
    }
  },

  async getAll(limit = 100): Promise<ActivityLogType[]> {
    const { data, error } = await supabase
      .from("activity_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error) {
      console.error("Failed to fetch activity logs:", error);
      return [];
    }
    return data || [];
  },

  async getByTeam(teamId: string, limit = 50): Promise<ActivityLogType[]> {
    const { data, error } = await supabase
      .from("activity_logs")
      .select("*")
      .eq("team_id", teamId)
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error) return [];
    return data || [];
  },

  async getRecent(minutes = 30): Promise<ActivityLogType[]> {
    const since = new Date(Date.now() - minutes * 60 * 1000).toISOString();
    const { data, error } = await supabase
      .from("activity_logs")
      .select("*")
      .gte("created_at", since)
      .order("created_at", { ascending: false });

    if (error) return [];
    return data || [];
  },

  subscribeToLogs(callback: (log: ActivityLogType) => void): () => void {
    const channel = supabase
      .channel("activity_logs_realtime")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "activity_logs" },
        (payload) => {
          callback(payload.new as ActivityLogType);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  },
};
