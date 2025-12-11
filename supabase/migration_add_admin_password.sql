-- Migration: Add admin_password to event_settings table
-- Run this in Supabase SQL Editor if event_settings table already exists

-- Add admin_password column if it doesn't exist
ALTER TABLE event_settings 
ADD COLUMN IF NOT EXISTS admin_password VARCHAR(255) DEFAULT 'it1camp2025';

-- Update existing rows to have the default password if NULL
UPDATE event_settings 
SET admin_password = 'it1camp2025' 
WHERE admin_password IS NULL;

-- Verify the change
SELECT id, event_name, admin_password FROM event_settings;
