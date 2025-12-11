# IT1-CAMP Supabase Database Setup

## 1. Tạo Database Schema

Truy cập Supabase Dashboard > SQL Editor và chạy các script sau:

### 1.1. Enable Extensions

```sql
-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
```

### 1.2. Create Tables

```sql
-- =====================
-- GLOBAL SETTINGS TABLE
-- =====================
CREATE TABLE IF NOT EXISTS global_settings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    key TEXT UNIQUE NOT NULL,
    value BOOLEAN DEFAULT true,
    description TEXT,
    category TEXT DEFAULT 'general',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Insert default settings
INSERT INTO global_settings (key, value, description, category) VALUES
    ('allow_registration', true, 'Allow teams to register', 'registration'),
    ('allow_game_start', true, 'Allow games to start', 'game'),
    ('show_leaderboard', true, 'Show leaderboard to players', 'display'),
    ('random_game_mode', true, 'Force random game selection', 'game'),
    ('streaming_enabled', true, 'Enable live streaming', 'streaming'),
    ('dark_mode', true, 'Enable dark mode', 'display'),
    ('sound_enabled', true, 'Enable sound effects', 'display'),
    ('ai_grading_enabled', true, 'Enable AI grading for drawings', 'grading'),
    ('camera_required', false, 'Require camera for streaming', 'streaming')
ON CONFLICT (key) DO NOTHING;

-- =====================
-- DEVICES TABLE
-- =====================
CREATE TABLE IF NOT EXISTS devices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    fingerprint TEXT UNIQUE NOT NULL,
    name TEXT,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'blocked')),
    ip_address TEXT,
    user_agent TEXT,
    last_seen_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for faster fingerprint lookup
CREATE INDEX IF NOT EXISTS idx_devices_fingerprint ON devices(fingerprint);
CREATE INDEX IF NOT EXISTS idx_devices_status ON devices(status);

-- =====================
-- TEAMS TABLE
-- =====================
CREATE TABLE IF NOT EXISTS teams (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    device_id UUID REFERENCES devices(id) ON DELETE SET NULL,
    total_score INTEGER DEFAULT 0,
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'playing', 'completed', 'disqualified')),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for device lookup
CREATE INDEX IF NOT EXISTS idx_teams_device_id ON teams(device_id);
CREATE INDEX IF NOT EXISTS idx_teams_status ON teams(status);

-- =====================
-- TEAM MEMBERS TABLE
-- =====================
CREATE TABLE IF NOT EXISTS team_members (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    team_id UUID REFERENCES teams(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    role TEXT DEFAULT 'member',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_team_members_team_id ON team_members(team_id);

-- =====================
-- TASKS TABLE (Game Templates)
-- =====================
CREATE TABLE IF NOT EXISTS tasks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    type TEXT NOT NULL CHECK (type IN ('code', 'draw', 'rubik')),
    title TEXT NOT NULL,
    description TEXT,
    difficulty TEXT DEFAULT 'medium' CHECK (difficulty IN ('easy', 'medium', 'hard')),
    time_limit INTEGER DEFAULT 600, -- seconds
    max_score INTEGER DEFAULT 100,
    is_active BOOLEAN DEFAULT true,
    
    -- For code tasks
    starter_code TEXT,
    language TEXT DEFAULT 'javascript',
    
    -- For draw tasks
    prompt TEXT,
    criteria JSONB DEFAULT '["creativity", "accuracy", "technique"]'::jsonb,
    
    -- For rubik tasks
    pattern_length INTEGER DEFAULT 5,
    target_time INTEGER DEFAULT 30,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tasks_type ON tasks(type);
CREATE INDEX IF NOT EXISTS idx_tasks_is_active ON tasks(is_active);

-- =====================
-- TEST CASES TABLE (For Code Tasks)
-- =====================
CREATE TABLE IF NOT EXISTS test_cases (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    task_id UUID REFERENCES tasks(id) ON DELETE CASCADE,
    input TEXT NOT NULL,
    expected_output TEXT NOT NULL,
    is_hidden BOOLEAN DEFAULT false,
    points INTEGER DEFAULT 10,
    order_index INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_test_cases_task_id ON test_cases(task_id);

-- =====================
-- SESSIONS TABLE (Game Sessions)
-- =====================
CREATE TABLE IF NOT EXISTS sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    team_id UUID REFERENCES teams(id) ON DELETE CASCADE,
    task_id UUID REFERENCES tasks(id) ON DELETE CASCADE,
    status TEXT DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'submitted', 'graded', 'timeout')),
    
    -- Submission data
    submission_content TEXT,
    submission_url TEXT, -- For images (Cloudinary)
    
    -- Scoring
    score INTEGER DEFAULT 0,
    time_taken INTEGER, -- seconds
    
    -- AI Feedback
    ai_feedback JSONB,
    
    -- Test results for code
    test_results JSONB,
    
    started_at TIMESTAMPTZ DEFAULT NOW(),
    submitted_at TIMESTAMPTZ,
    graded_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sessions_team_id ON sessions(team_id);
CREATE INDEX IF NOT EXISTS idx_sessions_task_id ON sessions(task_id);
CREATE INDEX IF NOT EXISTS idx_sessions_status ON sessions(status);

-- =====================
-- ACTIVITY LOG TABLE
-- =====================
CREATE TABLE IF NOT EXISTS activity_log (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    action TEXT NOT NULL,
    entity_type TEXT, -- 'device', 'team', 'session', 'setting'
    entity_id UUID,
    details JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_activity_log_created_at ON activity_log(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_activity_log_entity_type ON activity_log(entity_type);
```

### 1.3. Create Functions & Triggers

```sql
-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply triggers to tables
CREATE TRIGGER update_global_settings_updated_at
    BEFORE UPDATE ON global_settings
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_devices_updated_at
    BEFORE UPDATE ON devices
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_teams_updated_at
    BEFORE UPDATE ON teams
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_tasks_updated_at
    BEFORE UPDATE ON tasks
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to log activities
CREATE OR REPLACE FUNCTION log_activity(
    p_action TEXT,
    p_entity_type TEXT,
    p_entity_id UUID,
    p_details JSONB DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
    v_id UUID;
BEGIN
    INSERT INTO activity_log (action, entity_type, entity_id, details)
    VALUES (p_action, p_entity_type, p_entity_id, p_details)
    RETURNING id INTO v_id;
    RETURN v_id;
END;
$$ LANGUAGE plpgsql;

-- Function to update team score
CREATE OR REPLACE FUNCTION update_team_total_score()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.status = 'graded' AND (OLD.status IS NULL OR OLD.status != 'graded') THEN
        UPDATE teams
        SET total_score = total_score + COALESCE(NEW.score, 0)
        WHERE id = NEW.team_id;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_team_score_on_session_grade
    AFTER UPDATE ON sessions
    FOR EACH ROW EXECUTE FUNCTION update_team_total_score();
```

### 1.4. Create Views

```sql
-- Leaderboard view
CREATE OR REPLACE VIEW leaderboard AS
SELECT 
    t.id,
    t.name,
    t.total_score,
    t.status,
    COUNT(DISTINCT s.id) as games_played,
    MAX(s.submitted_at) as last_activity,
    array_agg(DISTINCT s.task_id) FILTER (WHERE s.task_id IS NOT NULL) as completed_tasks
FROM teams t
LEFT JOIN sessions s ON t.id = s.team_id AND s.status = 'graded'
WHERE t.status != 'disqualified'
GROUP BY t.id, t.name, t.total_score, t.status
ORDER BY t.total_score DESC;

-- Active sessions view
CREATE OR REPLACE VIEW active_sessions AS
SELECT 
    s.*,
    t.name as team_name,
    tk.title as task_title,
    tk.type as task_type,
    EXTRACT(EPOCH FROM (NOW() - s.started_at))::INTEGER as elapsed_seconds
FROM sessions s
JOIN teams t ON s.team_id = t.id
JOIN tasks tk ON s.task_id = tk.id
WHERE s.status = 'in_progress';
```

### 1.5. Enable Row Level Security (RLS)

```sql
-- Enable RLS on all tables
ALTER TABLE global_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE test_cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_log ENABLE ROW LEVEL SECURITY;

-- Policies for anonymous users (public access for game stations)
CREATE POLICY "Allow public read on settings" ON global_settings FOR SELECT USING (true);
CREATE POLICY "Allow public read on tasks" ON tasks FOR SELECT USING (is_active = true);
CREATE POLICY "Allow public read on test_cases" ON test_cases FOR SELECT USING (is_hidden = false);
CREATE POLICY "Allow public read on leaderboard" ON teams FOR SELECT USING (true);

-- Allow insert for devices and teams
CREATE POLICY "Allow public insert on devices" ON devices FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update own device" ON devices FOR UPDATE USING (true);
CREATE POLICY "Allow public insert on teams" ON teams FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public insert on team_members" ON team_members FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public insert on sessions" ON sessions FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update own session" ON sessions FOR UPDATE USING (true);

-- Full access for service role (admin operations)
CREATE POLICY "Service role full access settings" ON global_settings FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "Service role full access devices" ON devices FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "Service role full access teams" ON teams FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "Service role full access tasks" ON tasks FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "Service role full access test_cases" ON test_cases FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "Service role full access sessions" ON sessions FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "Service role full access activity_log" ON activity_log FOR ALL USING (auth.role() = 'service_role');
```

### 1.6. Insert Sample Tasks

```sql
-- Sample Code Task
INSERT INTO tasks (type, title, description, difficulty, time_limit, max_score, starter_code, language) VALUES
(
    'code',
    'Two Sum',
    'Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target.',
    'easy',
    600,
    100,
    'function twoSum(nums, target) {\n  // Your code here\n}',
    'javascript'
),
(
    'code',
    'Palindrome Number',
    'Given an integer x, return true if x is a palindrome, and false otherwise.',
    'easy',
    600,
    100,
    'function isPalindrome(x) {\n  // Your code here\n}',
    'javascript'
),
(
    'code',
    'FizzBuzz',
    'Print numbers 1 to n. For multiples of 3, print "Fizz". For multiples of 5, print "Buzz". For multiples of both, print "FizzBuzz".',
    'easy',
    600,
    100,
    'function fizzBuzz(n) {\n  // Your code here\n}',
    'javascript'
);

-- Add test cases for Two Sum
INSERT INTO test_cases (task_id, input, expected_output, is_hidden, points, order_index)
SELECT id, '[2,7,11,15]\n9', '[0,1]', false, 20, 1 FROM tasks WHERE title = 'Two Sum'
UNION ALL
SELECT id, '[3,2,4]\n6', '[1,2]', false, 20, 2 FROM tasks WHERE title = 'Two Sum'
UNION ALL
SELECT id, '[3,3]\n6', '[0,1]', true, 30, 3 FROM tasks WHERE title = 'Two Sum'
UNION ALL
SELECT id, '[1,2,3,4,5]\n9', '[3,4]', true, 30, 4 FROM tasks WHERE title = 'Two Sum';

-- Sample Draw Tasks
INSERT INTO tasks (type, title, description, difficulty, time_limit, max_score, prompt, criteria) VALUES
(
    'draw',
    'Vẽ Con Mèo',
    'Vẽ một con mèo dễ thương trong thời gian quy định',
    'easy',
    300,
    100,
    'Một con mèo',
    '["creativity", "accuracy", "cuteness"]'::jsonb
),
(
    'draw',
    'Vẽ Phong Cảnh',
    'Vẽ một phong cảnh thiên nhiên',
    'medium',
    600,
    100,
    'Phong cảnh có núi, sông và cây',
    '["creativity", "composition", "detail"]'::jsonb
);

-- Sample Rubik Tasks
INSERT INTO tasks (type, title, description, difficulty, time_limit, max_score, pattern_length, target_time) VALUES
(
    'rubik',
    'Pattern Memory - Easy',
    'Ghi nhớ và lặp lại pattern',
    'easy',
    300,
    100,
    5,
    30
),
(
    'rubik',
    'Pattern Memory - Hard',
    'Ghi nhớ và lặp lại pattern khó hơn',
    'hard',
    300,
    100,
    8,
    20
);
```

## 2. Enable Realtime

Trong Supabase Dashboard:

1. Vào **Database** > **Replication**
2. Enable realtime cho các tables:
   - `global_settings`
   - `devices`
   - `teams`
   - `sessions`
   - `activity_log`

Hoặc chạy SQL:

```sql
-- Enable realtime for tables
ALTER PUBLICATION supabase_realtime ADD TABLE global_settings;
ALTER PUBLICATION supabase_realtime ADD TABLE devices;
ALTER PUBLICATION supabase_realtime ADD TABLE teams;
ALTER PUBLICATION supabase_realtime ADD TABLE sessions;
ALTER PUBLICATION supabase_realtime ADD TABLE activity_log;
```

## 3. Storage Buckets (Optional - For Cloudinary Alternative)

```sql
-- Create storage bucket for drawings
INSERT INTO storage.buckets (id, name, public) VALUES ('drawings', 'drawings', true);

-- Policy to allow uploads
CREATE POLICY "Allow public uploads to drawings"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'drawings');

CREATE POLICY "Allow public read on drawings"
ON storage.objects FOR SELECT
USING (bucket_id = 'drawings');
```

## 4. Verify Setup

Chạy các query sau để kiểm tra:

```sql
-- Check tables
SELECT table_name FROM information_schema.tables WHERE table_schema = 'public';

-- Check settings
SELECT * FROM global_settings;

-- Check tasks
SELECT type, title, difficulty FROM tasks;

-- Check test cases
SELECT t.title, tc.input, tc.expected_output FROM tasks t JOIN test_cases tc ON t.id = tc.task_id;
```

## 5. Connection Test

Trong app, kiểm tra kết nối:

```typescript
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

// Test query
const { data, error } = await supabase.from('global_settings').select('*');
console.log(data, error);
```
