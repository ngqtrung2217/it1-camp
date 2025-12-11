-- Migration: Add random_task_mode to event_settings
-- Run this SQL in your Supabase SQL Editor if you have an existing database

-- Add random_task_mode column to event_settings table
ALTER TABLE event_settings 
ADD COLUMN IF NOT EXISTS random_task_mode BOOLEAN DEFAULT false;

-- Update existing rows to have random_task_mode = false
UPDATE event_settings 
SET random_task_mode = false 
WHERE random_task_mode IS NULL;

-- Add comment for documentation
COMMENT ON COLUMN event_settings.random_task_mode IS 'Enable random task selection at stations';
