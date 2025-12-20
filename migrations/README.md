# Database Migration: Add Password Session Management

## Purpose
This migration adds session invalidation support when admin password is changed. All active sessions will be automatically logged out when the password is updated.

## Changes
- Adds `password_changed_at` column to `event_settings` table
- Enables automatic session invalidation on password change

## How to Run

### Option 1: Using Supabase Dashboard
1. Go to your Supabase project dashboard
2. Navigate to SQL Editor
3. Copy and paste the content from `add_password_changed_at.sql`
4. Click "Run"

### Option 2: Using Supabase CLI
```bash
supabase db push
```

### Option 3: Manual SQL
Connect to your database and run:
```sql
ALTER TABLE event_settings 
ADD COLUMN IF NOT EXISTS password_changed_at TIMESTAMPTZ;
```

## How It Works
1. When admin changes password, `password_changed_at` is set to current timestamp
2. Each session token contains its creation timestamp
3. When verifying a session, the system checks if the token was created before password change
4. If token is older than `password_changed_at`, the session is invalidated
5. User is forced to log in again with the new password

## Features
- ✅ Automatic logout on all devices when password changes
- ✅ Secure session management
- ✅ No manual logout needed
- ✅ Backward compatible (works with existing sessions)

## Testing
1. Log in to admin panel on multiple devices/browsers
2. Change the admin password
3. Verify that all other sessions are logged out
4. Only the session that changed the password remains active
