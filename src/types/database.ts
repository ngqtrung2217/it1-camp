// Database Types for Supabase

export type DeviceStatus = "guest" | "pending" | "approved" | "blocked";
export type SessionStatus =
  | "playing"
  | "submitted"
  | "cancelled"
  | "in_progress"
  | "completed";
export type TaskType =
  | "code"
  | "draw"
  | "rubik"
  | "pattern"
  | "typing"
  | "sudoku"
  | "hanoi"
  | "math"
  | "minesweeper";
export type TaskDifficulty = "easy" | "medium" | "hard";

export interface GlobalSetting {
  key: string;
  value: boolean;
}

export interface Device {
  id: string;
  fingerprint: string;
  name: string | null;
  device_type?: string | null;
  status: DeviceStatus;
  current_team_id: string | null;
  station?: string | null;
  last_seen?: string | null;
  last_active?: string | null;
  is_online?: boolean;
  ip_address?: string | null;
  user_agent?: string | null;
  created_at: string;
}

export interface TeamMember {
  name: string;
  role?: string;
}

export interface Team {
  id: string;
  name: string;
  members: TeamMember[];
  notes: string | null;
  access_code?: string; // 6-digit PIN code for team access
  total_score: number;
  created_at: string;
}

export interface TestCase {
  input: string;
  expected_output: string;
  hidden?: boolean;
  is_hidden?: boolean;
}

export interface TaskAssets {
  // Common
  time_limit?: number;
  memory_limit?: number;
  hints?: string[];

  // Code task specific
  test_cases?: TestCase[];
  starter_code?: string;

  // Draw task specific
  reference_image?: string;
  reference_image_url?: string;
  grading_criteria?: string;

  // Rubik task specific
  pattern_size?: number;
  num_rounds?: number;

  // Typing task specific
  text_content?: string;
  language?: string;

  // Sudoku task specific
  sudoku_difficulty?: "easy" | "medium" | "hard";

  // Hanoi task specific
  num_disks?: number;

  // Math task specific
  math_difficulty?: "easy" | "medium" | "hard";

  // Minesweeper task specific
  grid_size?: number;
  mine_count?: number;
}

export interface Task {
  id: string;
  type: TaskType;
  title: string;
  content?: string;
  description?: string;
  assets: TaskAssets | null;
  difficulty: TaskDifficulty;
  active?: boolean;
  is_active?: boolean;
  time_limit?: number;
  created_at: string;
}

export interface AIFeedback {
  score: number;
  comment: string;
  details?: Record<string, unknown>;
}

export interface Session {
  id: string;
  team_id: string;
  device_id: string | null;
  task_id: string;
  start_time: string;
  end_time: string | null;
  status: SessionStatus;
  final_score: number | null;
  penalty_count: number;
  ai_feedback: AIFeedback | null;
  admin_override: boolean;
  submission_data: string | null;
  created_at: string;
}

// Extended types with relations
export interface SessionWithRelations extends Session {
  team?: Team;
  device?: Device;
  task?: Task;
}

export interface DeviceWithTeam extends Device {
  team?: Team;
}

// Settings keys
export type SettingKey =
  | "allow_registration"
  | "random_game_mode"
  | "hidden_timer"
  | "strict_penalties"
  | "lock_all_stations"
  | "stream_monitoring"
  | "anti_tab"
  | "auto_print"
  | "public_leaderboard";

export const DEFAULT_SETTINGS: Record<SettingKey, boolean> = {
  allow_registration: true,
  random_game_mode: false,
  hidden_timer: false,
  strict_penalties: false,
  lock_all_stations: false,
  stream_monitoring: true,
  anti_tab: true,
  auto_print: false,
  public_leaderboard: true,
};

// Activity Log
export interface ActivityLog {
  id: string;
  action: string;
  description: string;
  metadata: Record<string, unknown> | null;
  created_at: string;
}

// Event Settings
export interface EventSettings {
  id: string;
  event_name: string;
  event_description: string | null;
  admin_password: string; // Admin authentication password
  password_changed_at?: string | null; // Timestamp for session invalidation
  game_duration_minutes: number;
  warning_time_minutes: number;
  auto_submit_on_timeout: boolean;
  random_task_mode: boolean; // Enable random task selection
  // Game Types Enabled
  code_enabled: boolean;
  draw_enabled: boolean;
  rubik_enabled: boolean;
  pattern_enabled: boolean;
  typing_enabled: boolean;
  sudoku_enabled: boolean;
  hanoi_enabled: boolean;
  // Max Scores
  code_max_score: number;
  draw_max_score: number;
  rubik_max_score: number;
  pattern_max_score: number;
  typing_max_score: number;
  sudoku_max_score: number;
  hanoi_max_score: number;
  // AI & Security
  ai_grading_enabled: boolean;
  openai_model: string;
  require_device_approval: boolean;
  allow_multiple_sessions: boolean;
  single_player_blind: boolean;
  blind_countdown_seconds: number;
  exclude_rubik_from_total: boolean; // Exclude rubik scores from leaderboard (self-graded)
  created_at: string;
  updated_at: string;
}

// Socket Events
export interface SocketEvents {
  // Client -> Server
  device_connect: { fingerprint: string };
  team_register: {
    deviceId: string;
    teamData: Omit<Team, "id" | "created_at" | "total_score">;
  };
  start_game: { sessionId: string };
  submit_answer: { sessionId: string; data: string };
  stream_data: { deviceId: string; data: string };

  // Server -> Client
  device_approved: { device: Device };
  device_blocked: { reason: string };
  settings_updated: { settings: Record<SettingKey, boolean> };
  game_assigned: { task: Task; sessionId: string };
  score_received: { session: Session };
  system_locked: { message: string };
  force_submit: { sessionId: string };
  admin_note: { note: string };
}
