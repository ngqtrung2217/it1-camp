-- Add password_changed_at column to event_settings table
-- This is used to invalidate all existing sessions when password is changed

ALTER TABLE event_settings 
ADD COLUMN IF NOT EXISTS password_changed_at TIMESTAMPTZ;

-- Add comment for documentation
COMMENT ON COLUMN event_settings.password_changed_at IS 'Timestamp when admin password was last changed. Used to invalidate old sessions.';
