-- IT1-CAMP Database Schema for Supabase
-- Run this SQL in your Supabase SQL Editor

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ==================== TABLES ====================

-- Teams table
CREATE TABLE IF NOT EXISTS teams (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(255) NOT NULL,
  members JSONB DEFAULT '[]'::jsonb,
  notes TEXT,
  access_code VARCHAR(6) UNIQUE, -- 6-digit PIN code
  total_score INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Devices table
CREATE TABLE IF NOT EXISTS devices (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  fingerprint VARCHAR(255) UNIQUE NOT NULL,
  name VARCHAR(255),
  device_type VARCHAR(50),
  status VARCHAR(20) DEFAULT 'guest' CHECK (status IN ('guest', 'pending', 'approved', 'blocked')),
  current_team_id UUID REFERENCES teams(id) ON DELETE SET NULL,
  station VARCHAR(100),
  last_seen TIMESTAMP WITH TIME ZONE,
  last_active TIMESTAMP WITH TIME ZONE,
  is_online BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tasks table
CREATE TABLE IF NOT EXISTS tasks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  type VARCHAR(20) NOT NULL CHECK (type IN ('code', 'draw', 'rubik', 'pattern', 'typing', 'sudoku', 'hanoi')),
  title VARCHAR(255) NOT NULL,
  description TEXT,
  content TEXT,
  assets JSONB DEFAULT '{}'::jsonb,
  difficulty VARCHAR(20) DEFAULT 'medium' CHECK (difficulty IN ('easy', 'medium', 'hard')),
  time_limit INTEGER DEFAULT 300,
  is_active BOOLEAN DEFAULT true,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Sessions table
CREATE TABLE IF NOT EXISTS sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  team_id UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  device_id UUID REFERENCES devices(id) ON DELETE SET NULL,
  task_id UUID REFERENCES tasks(id) ON DELETE SET NULL,
  start_time TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  end_time TIMESTAMP WITH TIME ZONE,
  status VARCHAR(20) DEFAULT 'playing' CHECK (status IN ('playing', 'in_progress', 'submitted', 'completed', 'cancelled', 'timeout')),
  final_score INTEGER,
  penalty_count INTEGER DEFAULT 0,
  ai_feedback JSONB,
  admin_override BOOLEAN DEFAULT false,
  submission_data TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Activity Logs table
CREATE TABLE IF NOT EXISTS activity_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  action VARCHAR(100) NOT NULL,
  description TEXT NOT NULL,
  metadata JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Event Settings table (singleton)
CREATE TABLE IF NOT EXISTS event_settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_name VARCHAR(255) DEFAULT 'IT1-CAMP 2025',
  event_description TEXT,
  admin_password VARCHAR(255) DEFAULT 'it1camp2025',
  game_duration_minutes INTEGER DEFAULT 30,
  warning_time_minutes INTEGER DEFAULT 5,
  auto_submit_on_timeout BOOLEAN DEFAULT true,
  random_task_mode BOOLEAN DEFAULT false,
  -- Game Types Enabled
  code_enabled BOOLEAN DEFAULT true,
  draw_enabled BOOLEAN DEFAULT true,
  rubik_enabled BOOLEAN DEFAULT true,
  pattern_enabled BOOLEAN DEFAULT true,
  typing_enabled BOOLEAN DEFAULT true,
  sudoku_enabled BOOLEAN DEFAULT true,
  hanoi_enabled BOOLEAN DEFAULT true,
  -- Max Scores
  code_max_score INTEGER DEFAULT 100,
  draw_max_score INTEGER DEFAULT 100,
  rubik_max_score INTEGER DEFAULT 100,
  pattern_max_score INTEGER DEFAULT 100,
  typing_max_score INTEGER DEFAULT 100,
  sudoku_max_score INTEGER DEFAULT 100,
  hanoi_max_score INTEGER DEFAULT 100,
  -- AI & Security
  ai_grading_enabled BOOLEAN DEFAULT true,
  openai_model VARCHAR(100) DEFAULT 'gpt-4-vision-preview',
  require_device_approval BOOLEAN DEFAULT true,
  allow_multiple_sessions BOOLEAN DEFAULT false,
  single_player_blind BOOLEAN DEFAULT false,
  blind_countdown_seconds INTEGER DEFAULT 10,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Global Settings table (key-value)
CREATE TABLE IF NOT EXISTS global_settings (
  id VARCHAR(50) PRIMARY KEY DEFAULT 'default',
  current_task_id UUID REFERENCES tasks(id) ON DELETE SET NULL,
  is_paused BOOLEAN DEFAULT false,
  timer_seconds INTEGER DEFAULT 0,
  timer_running BOOLEAN DEFAULT false,
  event_name VARCHAR(255) DEFAULT 'IT1-CAMP 2025',
  event_date DATE,
  announcement TEXT,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ==================== INDEXES ====================

CREATE INDEX IF NOT EXISTS idx_devices_fingerprint ON devices(fingerprint);
CREATE INDEX IF NOT EXISTS idx_devices_status ON devices(status);
CREATE INDEX IF NOT EXISTS idx_sessions_team_id ON sessions(team_id);
CREATE INDEX IF NOT EXISTS idx_sessions_status ON sessions(status);
CREATE INDEX IF NOT EXISTS idx_tasks_type ON tasks(type);
CREATE INDEX IF NOT EXISTS idx_tasks_active ON tasks(is_active);
CREATE INDEX IF NOT EXISTS idx_activity_logs_created ON activity_logs(created_at DESC);

-- ==================== TRIGGERS ====================

-- Update timestamp trigger
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_event_settings_updated
  BEFORE UPDATE ON event_settings
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trigger_global_settings_updated
  BEFORE UPDATE ON global_settings
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

-- ==================== INITIAL DATA ====================

-- Insert default event settings if not exists
INSERT INTO event_settings (id)
VALUES (uuid_generate_v4())
ON CONFLICT DO NOTHING;

-- Insert default global settings
INSERT INTO global_settings (id)
VALUES ('default')
ON CONFLICT DO NOTHING;

-- ==================== ROW LEVEL SECURITY ====================

-- Enable RLS on all tables
ALTER TABLE teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE event_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE global_settings ENABLE ROW LEVEL SECURITY;

-- Public read access policies (for anon key)
CREATE POLICY "Allow public read teams" ON teams FOR SELECT USING (true);
CREATE POLICY "Allow public read tasks" ON tasks FOR SELECT USING (true);
CREATE POLICY "Allow public read sessions" ON sessions FOR SELECT USING (true);
CREATE POLICY "Allow public read devices" ON devices FOR SELECT USING (true);
CREATE POLICY "Allow public read event_settings" ON event_settings FOR SELECT USING (true);
CREATE POLICY "Allow public read global_settings" ON global_settings FOR SELECT USING (true);
CREATE POLICY "Allow public read activity_logs" ON activity_logs FOR SELECT USING (true);

-- Public write access (for stations to register)
CREATE POLICY "Allow public insert teams" ON teams FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public insert devices" ON devices FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public insert sessions" ON sessions FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public insert activity_logs" ON activity_logs FOR INSERT WITH CHECK (true);

-- Public update access
CREATE POLICY "Allow public update teams" ON teams FOR UPDATE USING (true);
CREATE POLICY "Allow public update devices" ON devices FOR UPDATE USING (true);
CREATE POLICY "Allow public update sessions" ON sessions FOR UPDATE USING (true);
CREATE POLICY "Allow public update tasks" ON tasks FOR UPDATE USING (true);
CREATE POLICY "Allow public update event_settings" ON event_settings FOR UPDATE USING (true);
CREATE POLICY "Allow public update global_settings" ON global_settings FOR UPDATE USING (true);

-- Delete policies (admin only - use service role key)
CREATE POLICY "Allow delete teams" ON teams FOR DELETE USING (true);
CREATE POLICY "Allow delete devices" ON devices FOR DELETE USING (true);
CREATE POLICY "Allow delete sessions" ON sessions FOR DELETE USING (true);
CREATE POLICY "Allow delete tasks" ON tasks FOR DELETE USING (true);
CREATE POLICY "Allow delete activity_logs" ON activity_logs FOR DELETE USING (true);

-- Admin insert for tasks
CREATE POLICY "Allow public insert tasks" ON tasks FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public insert event_settings" ON event_settings FOR INSERT WITH CHECK (true);

-- ==================== REALTIME ====================

-- Enable realtime for all tables
ALTER PUBLICATION supabase_realtime ADD TABLE teams;
ALTER PUBLICATION supabase_realtime ADD TABLE devices;
ALTER PUBLICATION supabase_realtime ADD TABLE tasks;
ALTER PUBLICATION supabase_realtime ADD TABLE sessions;
ALTER PUBLICATION supabase_realtime ADD TABLE global_settings;

-- ==================== VIEWS ====================

-- Leaderboard view
CREATE OR REPLACE VIEW leaderboard AS
SELECT 
  t.id as team_id,
  t.name as team_name,
  t.total_score as score,
  t.members,
  (SELECT COUNT(*) FROM sessions s WHERE s.team_id = t.id AND s.status IN ('completed', 'submitted')) as games_played,
  t.created_at
FROM teams t
ORDER BY t.total_score DESC;

COMMENT ON TABLE teams IS 'Registered teams for the competition';
COMMENT ON TABLE devices IS 'Station devices that connect to the system';
COMMENT ON TABLE tasks IS 'Game tasks/challenges (code, draw, rubik)';
COMMENT ON TABLE sessions IS 'Game sessions played by teams';
COMMENT ON TABLE activity_logs IS 'System activity audit trail';
COMMENT ON TABLE event_settings IS 'Global event configuration';
