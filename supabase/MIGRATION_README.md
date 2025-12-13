# Database Migration: Add Pattern and Typing Task Types

## Problem

The database constraint `tasks_type_check` only allows: `'code'`, `'draw'`, `'rubik'`

Error when saving pattern/typing tasks:

```
new row for relation "tasks" violates check constraint "tasks_type_check"
```

## Solution

Run the migration SQL to add `'pattern'` and `'typing'` to allowed task types.

## Steps to Apply Migration

### Option 1: Supabase Dashboard (Recommended)

1. Go to your Supabase project dashboard
2. Navigate to **SQL Editor**
3. Copy content from `migration_add_pattern_typing_types.sql`
4. Paste and click **Run**

### Option 2: Supabase CLI

```bash
# If you have Supabase CLI installed
supabase db execute -f supabase/migration_add_pattern_typing_types.sql
```

### Option 3: Manual SQL Execution

Run this SQL in your Supabase SQL Editor:

```sql
-- Drop old constraint
ALTER TABLE tasks DROP CONSTRAINT IF EXISTS tasks_type_check;

-- Add new constraint with pattern and typing
ALTER TABLE tasks ADD CONSTRAINT tasks_type_check
  CHECK (type IN ('code', 'draw', 'rubik', 'pattern', 'typing'));
```

## Verification

After running migration, try creating a pattern or typing task:

- Admin → Tasks → Create New Task
- Select Type: "Pattern Memory" or "Typing Speed"
- Fill in required fields
- Click Save

Should now save successfully without constraint violation error.

## Changes Made

1. Added `'pattern'` and `'typing'` to tasks.type constraint
2. Updated schema.sql for future database setups
3. Created migration file for existing databases
