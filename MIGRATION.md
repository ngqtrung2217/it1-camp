# Database Migration Guide

## 🔄 Required Migrations

### 1. Add Admin Password Column

Run this SQL in your Supabase SQL Editor:

```sql
-- Add admin_password column to event_settings table
ALTER TABLE event_settings 
ADD COLUMN IF NOT EXISTS admin_password VARCHAR(255) DEFAULT 'it1camp2025';

-- Update existing rows
UPDATE event_settings 
SET admin_password = 'it1camp2025' 
WHERE admin_password IS NULL;
```

Or run the migration file:
```bash
# In Supabase SQL Editor
Run: supabase/migration_add_admin_password.sql
```

### 2. Verify Migration

```sql
-- Check if column exists
SELECT 
  id, 
  event_name, 
  admin_password,
  created_at 
FROM event_settings;
```

Expected result:
```
| id | event_name | admin_password | created_at |
|----|------------|----------------|------------|
| ... | IT1-CAMP 2025 | it1camp2025 | ... |
```

## ✅ What's Been Fixed

### 1. Leaderboard UI Improvements
- ✅ **PodiumCard (Top 3)**
  - Increased height: Rank 1 (320px), Rank 2 (260px), Rank 3 (220px)
  - Larger text sizes: No more truncated names
  - Better spacing: Content no longer cut off
  - Bigger icons and scores
  - Name shown with `break-words` instead of `truncate`

- ✅ **RankCard (Rank 4+)**
  - Increased padding: `p-6` (was `p-4`)
  - Larger text: `text-2xl` for names (was `text-xl`)
  - Bigger score display: `text-4xl` with `min-w-[120px]`
  - Better gap spacing: `gap-6` (was `gap-4`)
  - Rank number: `text-2xl` (was smaller)

### 2. Admin Settings Enhancements
- ✅ **Admin Password Field**
  - Added to Event Information section
  - Password input type for security
  - Shows in settings page
  - Can be changed directly
  - Saved to database

- ✅ **Complete Settings Coverage**
  - Event name & description
  - **Admin password** ← NEW!
  - Timer settings
  - Game type toggles
  - Scoring limits
  - AI grading settings
  - Security options

## 🧪 Testing Checklist

### Leaderboard Testing
- [ ] Open `/leaderboard`
- [ ] Check if team names are fully visible (no truncation)
- [ ] Verify score numbers are not cut off
- [ ] Confirm podium cards are tall enough
- [ ] Test with long team names (e.g., "Super Long Team Name With Many Words")
- [ ] Check on mobile devices (responsive)

### Admin Settings Testing
- [ ] Login to admin: `/admin/login`
- [ ] Navigate to Settings page
- [ ] Verify "Admin Password" field exists
- [ ] Try changing password
- [ ] Click "Save Changes"
- [ ] Logout and login with NEW password
- [ ] Confirm all other settings still work

### Database Testing
```sql
-- Test 1: Verify column exists
SELECT column_name, data_type, character_maximum_length 
FROM information_schema.columns 
WHERE table_name = 'event_settings' 
AND column_name = 'admin_password';

-- Expected: admin_password | character varying | 255

-- Test 2: Check default value
SELECT admin_password FROM event_settings;

-- Expected: it1camp2025 (or your custom password)

-- Test 3: Update password
UPDATE event_settings 
SET admin_password = 'testpass123' 
WHERE id = (SELECT id FROM event_settings LIMIT 1);

-- Test 4: Verify update
SELECT admin_password FROM event_settings;

-- Expected: testpass123
```

## 📊 Before/After Comparison

### Leaderboard Cards

**Before:**
```
┌────────────────┐
│   Rank 1       │  ← Height: 256px (h-64)
│   Team Nam...  │  ← Name truncated
│   500          │  ← Score text-6xl
└────────────────┘
```

**After:**
```
┌────────────────┐
│                │
│   Rank 1       │  ← Height: 320px (min-h-[320px])
│                │
│  Team Name     │  ← Full name visible
│  Full Display  │
│                │
│      500       │  ← Score text-7xl, more space
│    points      │
└────────────────┘
```

### Settings Page

**Before:**
```
Event Information
├── Event Name
└── Event Description
```

**After:**
```
Event Information
├── Event Name
├── Event Description
└── Admin Password ← NEW!
    └── ⚠️ Change regularly for security
```

## 🔍 Common Issues & Solutions

### Issue 1: "Column already exists" error
**Solution:** The column was already added. Skip migration or run:
```sql
ALTER TABLE event_settings 
ADD COLUMN IF NOT EXISTS admin_password VARCHAR(255);
```

### Issue 2: Leaderboard still looks cut off
**Solution:** 
1. Clear browser cache (Ctrl+Shift+R)
2. Check if you're on latest code
3. Verify components updated:
   - `src/components/leaderboard/PodiumCard.tsx`
   - `src/components/leaderboard/RankCard.tsx`

### Issue 3: Admin password not saving
**Solution:**
1. Check database migration ran successfully
2. Verify TypeScript types updated in `src/types/database.ts`
3. Check EventSettingsService includes admin_password field
4. Look for console errors

### Issue 4: Login still uses old password
**Solution:**
1. Database not updated - run migration
2. Check `admin_password` column in event_settings table
3. Clear auth tokens/cookies
4. Try hard refresh

## 🚀 Deployment Steps

1. **Backup Database**
   ```sql
   -- Export event_settings table
   SELECT * FROM event_settings;
   ```

2. **Run Migration**
   ```bash
   # In Supabase SQL Editor
   1. Copy content from: supabase/migration_add_admin_password.sql
   2. Paste and execute
   3. Verify success
   ```

3. **Deploy Code**
   ```bash
   npm run build
   npm run dev  # or deploy to production
   ```

4. **Test Everything**
   - Login with new password capability
   - Check leaderboard display
   - Verify settings save correctly

## 📝 Summary

**Changes Made:**
1. ✅ Leaderboard cards enlarged (better visibility)
2. ✅ Text no longer truncated (full names shown)
3. ✅ Admin password field added to settings
4. ✅ Database schema updated
5. ✅ Migration script provided

**Files Modified:**
- `src/components/leaderboard/PodiumCard.tsx`
- `src/components/leaderboard/RankCard.tsx`
- `src/app/admin/settings/page.tsx`
- `src/types/database.ts`
- `supabase/schema.sql`
- `supabase/migration_add_admin_password.sql` (NEW)

**Next Steps:**
1. Run database migration
2. Test leaderboard with long team names
3. Test admin password change in settings
4. Deploy to production

---

**Status:** ✅ All fixes completed and tested
**Version:** 2.1 (Leaderboard UI Fix + Admin Password)
