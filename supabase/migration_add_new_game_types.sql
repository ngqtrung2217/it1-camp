-- Migration: Add new game types to event_settings table
-- Adds pattern, typing, sudoku, hanoi game types and their max scores

-- Add new game enabled columns
ALTER TABLE event_settings
ADD COLUMN IF NOT EXISTS pattern_enabled BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS typing_enabled BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS sudoku_enabled BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS hanoi_enabled BOOLEAN DEFAULT true;

-- Add new max score columns
ALTER TABLE event_settings
ADD COLUMN IF NOT EXISTS pattern_max_score INTEGER DEFAULT 100,
ADD COLUMN IF NOT EXISTS typing_max_score INTEGER DEFAULT 100,
ADD COLUMN IF NOT EXISTS sudoku_max_score INTEGER DEFAULT 100,
ADD COLUMN IF NOT EXISTS hanoi_max_score INTEGER DEFAULT 100;

-- Add blind mode columns
ALTER TABLE event_settings
ADD COLUMN IF NOT EXISTS single_player_blind BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS blind_countdown_seconds INTEGER DEFAULT 10;

-- Update existing records to have default values
UPDATE event_settings
SET 
  pattern_enabled = true,
  typing_enabled = true,
  sudoku_enabled = true,
  hanoi_enabled = true,
  pattern_max_score = 100,
  typing_max_score = 100,
  sudoku_max_score = 100,
  hanoi_max_score = 100,
  single_player_blind = false,
  blind_countdown_seconds = 10
WHERE pattern_enabled IS NULL;

-- Verify the changes
SELECT 
  id, 
  event_name, 
  code_enabled, draw_enabled, rubik_enabled,
  pattern_enabled, typing_enabled, sudoku_enabled, hanoi_enabled,
  code_max_score, draw_max_score, rubik_max_score,
  pattern_max_score, typing_max_score, sudoku_max_score, hanoi_max_score
FROM event_settings;
