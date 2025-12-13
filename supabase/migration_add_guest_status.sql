-- Migration: Add 'guest' status to devices table
-- Guest status allows devices to connect without approval requirement

-- Update device status check constraint to include 'guest'
ALTER TABLE devices 
DROP CONSTRAINT IF EXISTS devices_status_check;

ALTER TABLE devices 
ADD CONSTRAINT devices_status_check 
CHECK (status IN ('guest', 'pending', 'approved', 'blocked'));

-- Change default status from 'pending' to 'guest'
ALTER TABLE devices 
ALTER COLUMN status SET DEFAULT 'guest';

-- Optionally: Update existing pending devices to guest if you want
-- Uncomment the line below if you want to convert existing pending devices to guests
-- UPDATE devices SET status = 'guest' WHERE status = 'pending';

-- Verify the changes
SELECT id, name, status, created_at 
FROM devices 
ORDER BY created_at DESC 
LIMIT 10;
