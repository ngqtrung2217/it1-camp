-- Migration: Add new task types (pattern, typing, sudoku, hanoi)
-- Date: 2025-12-13

-- Drop old constraint
ALTER TABLE tasks DROP CONSTRAINT IF EXISTS tasks_type_check;

-- Add new constraint with all game types
ALTER TABLE tasks ADD CONSTRAINT tasks_type_check 
  CHECK (type IN ('code', 'draw', 'rubik', 'pattern', 'typing', 'sudoku', 'hanoi'));

-- Log migration
INSERT INTO activity_logs (action, description, metadata)
VALUES (
  'migration',
  'Added pattern, typing, sudoku, hanoi task types to tasks table',
  jsonb_build_object(
    'migration_file', 'migration_add_pattern_typing_types.sql',
    'new_types', ARRAY['pattern', 'typing', 'sudoku', 'hanoi'],
    'date', NOW()
  )
);
