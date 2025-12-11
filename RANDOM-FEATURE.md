# Random Game Selection Feature

## 🎲 **TÍNH NĂNG MỚI**

### 1. **Random Game Type & Task Selection**

Station giờ đây có 2 chế độ chọn game:

#### **Chế độ Thông Thường**
- Click "Choose Game Type" → Chọn Code/Draw/Rubik
- Tự động chuyển đến trang game type tương ứng

#### **Chế độ Random** 🎲
- Click "Random Challenge" → Vào flow random
- **Bước 1:** Random Game Type (Code/Draw/Rubik)
  - Animation spinning với icon game
  - Random selection sau 2 giây
  - Tự động load danh sách tasks
  
- **Bước 2:** Random Task hoặc Chọn Manual
  - Hiển thị danh sách tasks của game type đã chọn
  - **Random Spin:** Click "Random Task" để random
  - **Manual Select:** Click vào task cụ thể trong list
  - Preview task với title, description, difficulty, time limit
  
- **Bước 3:** Confirm & Start
  - Hiển thị task đã chọn
  - Click "START CHALLENGE" để bắt đầu

### 2. **Access Code Storage**

#### **Auto-Save trong localStorage**
```typescript
// Khi đăng ký team mới
localStorage.setItem("last_access_code", accessCode);

// Khi access bằng PIN
localStorage.setItem("last_access_code", accessCode);
```

#### **Quick Access**
- Trang `/team-access` hiển thị "Quick Access" card nếu có saved code
- Click "Use Saved" để auto-login với code đã lưu
- Hiển thị code đã lưu: "Last used: XXXXXX"

#### **Auto-Login at Station**
- Khi mở station, tự động kiểm tra `last_access_code`
- Nếu có và valid → Auto-load team
- Không cần nhập lại code

### 3. **Navigation Enhancements**

#### **Back/Home Buttons**
Mỗi màn hình đều có navigation:

**Lobby:**
- Không có Back (đây là home)
- "Switch Team" để logout và chọn team khác

**Game Selection:**
- "Back to Lobby" → Quay về lobby
- "Home" → Reset về lobby

**Random Mode - Type Selection:**
- "Back to Lobby" → Quay về lobby
- "Home" → Reset về lobby

**Random Mode - Task Selection:**
- "Change Type" → Quay lại chọn game type
- "Home" → Reset về lobby

**Random Mode - Ready:**
- "Change Task" → Quay lại chọn task
- "Home" → Reset về lobby

## 🎨 **UI/UX Flow**

### Station Page Flow
```
┌─────────────────────────────────────┐
│          LOBBY                      │
│  ┌──────────────────────────────┐  │
│  │  Team: [Name]                │  │
│  │  Score: [XXX] pts            │  │
│  └──────────────────────────────┘  │
│                                     │
│  ┌──────────────────────────────┐  │
│  │ 🎮 Choose Game Type          │  │
│  └──────────────────────────────┘  │
│                                     │
│  ┌──────────────────────────────┐  │
│  │ 🎲 Random Challenge          │  │
│  └──────────────────────────────┘  │
│                                     │
│  ┌──────────────────────────────┐  │
│  │ 👥 Switch Team               │  │
│  └──────────────────────────────┘  │
└─────────────────────────────────────┘
```

### Random Mode Flow
```
STEP 1: Random Type
┌─────────────────────────────────────┐
│  [Back to Lobby]        [Home]      │
├─────────────────────────────────────┤
│     RANDOM GAME TYPE                │
│                                     │
│  ┌──────────────────────────────┐  │
│  │         [Icon]               │  │
│  │    [Game Name]               │  │
│  └──────────────────────────────┘  │
│                                     │
│  ┌──────────────────────────────┐  │
│  │  🎲 Spin for Game Type       │  │
│  └──────────────────────────────┘  │
└─────────────────────────────────────┘
              ↓
STEP 2: Select Task
┌─────────────────────────────────────┐
│  [Change Type]          [Home]      │
├─────────────────────────────────────┤
│  [Code/Draw/Rubik Badge]            │
│     SELECT YOUR TASK                │
│                                     │
│  ┌──────────────────────────────┐  │
│  │  ✨ Selected Task             │  │
│  │  [Title]                     │  │
│  │  [Description]               │  │
│  │  [Difficulty] [Time]         │  │
│  └──────────────────────────────┘  │
│                                     │
│  ┌──────────────────────────────┐  │
│  │  🎲 Random Task              │  │
│  └──────────────────────────────┘  │
│                                     │
│  Or choose manually:                │
│  ┌──────────────────────────────┐  │
│  │ □ Task 1                     │  │
│  │ ■ Task 2 (selected)          │  │
│  │ □ Task 3                     │  │
│  └──────────────────────────────┘  │
└─────────────────────────────────────┘
              ↓
STEP 3: Ready to Start
┌─────────────────────────────────────┐
│  [Change Task]          [Home]      │
├─────────────────────────────────────┤
│     READY TO START!                 │
│                                     │
│  ┌──────────────────────────────┐  │
│  │         [Icon]               │  │
│  │    [Task Title]              │  │
│  │    [Description]             │  │
│  │  📊 [Difficulty] ⏱️ [Time]   │  │
│  └──────────────────────────────┘  │
│                                     │
│  ┌──────────────────────────────┐  │
│  │  ▶️ START CHALLENGE          │  │
│  └──────────────────────────────┘  │
└─────────────────────────────────────┘
```

### Team Access Flow
```
┌─────────────────────────────────────┐
│          Team Access                │
│                                     │
│  ┌──────────────────────────────┐  │
│  │  ⚡ Quick Access              │  │  (Nếu có saved)
│  │  Last used: 123456           │  │
│  │              [Use Saved] →   │  │
│  └──────────────────────────────┘  │
│                                     │
│  ┌──────────────────────────────┐  │
│  │  Access Code                 │  │
│  │  [  0  0  0  0  0  0  ]      │  │
│  │  6 digits, numbers only      │  │
│  └──────────────────────────────┘  │
│                                     │
│  ┌──────────────────────────────┐  │
│  │  Access Team →               │  │
│  └──────────────────────────────┘  │
│                                     │
│  Don't have a code?                 │
│  Register at any station            │
└─────────────────────────────────────┘
```

## 💾 **localStorage Keys**

### Được sử dụng:
```typescript
// Team selection temporary (cleared after use)
"selected_team_id"     // UUID
"selected_team_name"   // string
"selected_team_data"   // JSON string

// Access code persistent
"last_access_code"     // 6-digit string
```

### Lifecycle:
```
Registration → Save access_code
Access → Save access_code
Switch Team → Remove access_code
Station Init → Try auto-login with access_code
```

## 🔧 **Technical Implementation**

### New Component: RandomGameSelector
**File:** `src/components/station/RandomGameSelector.tsx`

**Features:**
- 3-phase selection flow
- Spinning animations
- Manual + Random selection
- Task preview
- Navigation buttons

**Props:**
```typescript
interface RandomGameSelectorProps {
  onSelect: (task: Task) => void;
  onBack: () => void;
  onHome: () => void;
}
```

**States:**
```typescript
const [phase, setPhase] = useState<'type' | 'task' | 'ready'>('type');
const [selectedType, setSelectedType] = useState<TaskType | null>(null);
const [availableTasks, setAvailableTasks] = useState<Task[]>([]);
const [selectedTask, setSelectedTask] = useState<Task | null>(null);
const [spinning, setSpinning] = useState(false);
```

### Updated Components

#### Station Page
**File:** `src/app/station/page.tsx`

**New States:**
```typescript
const [useRandomMode, setUseRandomMode] = useState(false);
```

**New Handlers:**
```typescript
handleRandomTaskSelect(task: Task)
handleBackToLobby()
```

**localStorage Integration:**
```typescript
// Init: Check saved access code
const savedAccessCode = localStorage.getItem("last_access_code");
if (savedAccessCode) {
  const team = await TeamService.getByAccessCode(savedAccessCode);
  if (team) setTeam(team);
}

// Register: Save access code
localStorage.setItem("last_access_code", accessCode);

// Switch Team: Clear access code
localStorage.removeItem("last_access_code");
```

#### Team Access Page
**File:** `src/app/team-access/page.tsx`

**New States:**
```typescript
const [savedCode, setSavedCode] = useState<string | null>(null);
```

**New Features:**
- Quick Access card
- Auto-fill with saved code
- Save on successful access

## 🎯 **User Benefits**

### 1. **Faster Re-access**
- Không cần nhập lại 6-digit code mỗi lần
- Quick Access button để login nhanh
- Auto-login khi quay lại station

### 2. **More Fun Selection**
- Random mode thêm yếu tố surprise
- 2-layer randomization (type + task)
- Option để manual select nếu muốn control

### 3. **Better Navigation**
- Back buttons ở mọi màn hình
- Home button để reset về lobby
- Clear flow với visual feedback

### 4. **Flexible Workflow**
```
Want to choose? → Normal mode
Want surprise?  → Random mode
Know your code? → Quick Access
New team?       → Register
```

## 📊 **Animations & Effects**

### Spinning Animation
```typescript
// Type spinning
interval: 100ms
duration: 2000ms
cycles: 20 rotations

// Task spinning
interval: 150ms
duration: 2000ms
slower for better readability
```

### Visual Feedback
- Icon rotation during spin
- Border color changes per game type
- Scale animations on hover/tap
- Smooth phase transitions
- Selected task highlighting

## 🔍 **Error Handling**

### No Tasks Available
```typescript
if (tasksOfType.length === 0) {
  toast.error(`No active ${type} tasks available`);
  setPhase('type'); // Go back
  setSelectedType(null);
  return;
}
```

### Invalid Saved Code
```typescript
if (!savedTeam) {
  localStorage.removeItem("last_access_code");
  setSavedCode(null);
}
```

### Database Errors
```typescript
try {
  const tasks = await TaskService.getAll();
  // ...
} catch (error) {
  console.error('Failed to load tasks:', error);
  toast.error('Failed to load tasks');
  setPhase('type');
}
```

## 📝 **Usage Examples**

### Scenario 1: First-time Registration
```
1. Team mở station
2. Click "Register New Team"
3. Điền thông tin
4. Nhận access code: 123456
   → Tự động save vào localStorage
5. Modal hiển thị code
6. Click Continue → Game Selection
```

### Scenario 2: Return Visit
```
1. Team mở station
2. Tự động load team từ saved code
3. Hiện lobby với team info
4. Click "Random Challenge"
5. Random type → Code
6. Random task → "Binary Search"
7. Click "START CHALLENGE"
```

### Scenario 3: Quick Access
```
1. Team mở /team-access
2. Thấy "Quick Access: 123456"
3. Click "Use Saved"
4. Auto-login → Redirect to station
5. Team loaded, ready to play
```

### Scenario 4: Manual Task Select
```
1. Team chọn "Random Challenge"
2. Random type → Draw
3. Thấy list 5 tasks
4. Click chọn "Portrait Drawing"
5. Preview task info
6. Click "START CHALLENGE"
```

## ✅ **Testing Checklist**

### Random Mode
- [ ] Click "Random Challenge" → Enter random mode
- [ ] Spin animation hoạt động smooth
- [ ] Random type selection (chạy 5 lần, check distribution)
- [ ] Tasks load đúng cho type đã chọn
- [ ] Random task spin hoạt động
- [ ] Manual task select hoạt động
- [ ] Selected task highlight đúng
- [ ] Preview hiển thị đầy đủ info

### Navigation
- [ ] "Back to Lobby" từ type selection
- [ ] "Change Type" từ task selection
- [ ] "Change Task" từ ready screen
- [ ] "Home" button hoạt động từ mọi screen
- [ ] "Switch Team" clear localStorage

### localStorage
- [ ] Access code saved sau registration
- [ ] Access code saved sau PIN access
- [ ] Quick Access card hiển thị đúng
- [ ] "Use Saved" auto-login
- [ ] Auto-login at station init
- [ ] Clear code khi switch team
- [ ] Handle invalid saved code

### Error Cases
- [ ] No tasks available for type
- [ ] Network error khi load tasks
- [ ] Invalid saved access code
- [ ] Database connection issues

## 🚀 **Performance**

### Optimization
- Task list scrollable với custom scrollbar
- Animations optimized (transform/opacity only)
- localStorage access minimized
- Debounced spin intervals

### Bundle Impact
- RandomGameSelector: ~5KB
- No new dependencies
- Reuses existing components

## 📈 **Future Enhancements**

### Potential Features
1. **Save Task History**
   - Remember last 5 tasks played
   - "Play Again" for favorite tasks

2. **Smart Random**
   - Avoid recently played tasks
   - Balance difficulty distribution

3. **Team Preferences**
   - Remember preferred game type
   - Suggest based on past performance

4. **Quick Actions**
   - Shake device to random
   - Voice command support

---

**Version:** 2.2  
**Status:** ✅ READY  
**Last Updated:** December 11, 2025
