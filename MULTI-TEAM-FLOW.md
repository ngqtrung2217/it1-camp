# Multi-Team Station Flow

## 📊 Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                        STATION (Any Device)                      │
│                                                                   │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │                   LOBBY (Welcome)                        │   │
│  │                                                          │   │
│  │  ┌──────────────────────┐  ┌──────────────────────┐   │   │
│  │  │  Register New Team   │  │  Access with PIN     │   │   │
│  │  │   (Create Team)      │  │   (Load Team)        │   │   │
│  │  └──────────┬───────────┘  └──────────┬───────────┘   │   │
│  │             │                           │               │   │
│  │             ▼                           ▼               │   │
│  │  ┌──────────────────────┐  ┌──────────────────────┐   │   │
│  │  │   Registration       │  │   PIN Input          │   │   │
│  │  │   Form               │  │   (6 digits)         │   │   │
│  │  └──────────┬───────────┘  └──────────┬───────────┘   │   │
│  │             │                           │               │   │
│  │             ▼                           │               │   │
│  │  ┌──────────────────────┐              │               │   │
│  │  │  6-Digit PIN Modal   │              │               │   │
│  │  │  (Save this code!)   │              │               │   │
│  │  └──────────┬───────────┘              │               │   │
│  │             │                           │               │   │
│  │             └───────────┬───────────────┘               │   │
│  │                         ▼                               │   │
│  │              ┌──────────────────────┐                  │   │
│  │              │   Team Loaded        │                  │   │
│  │              │   (Active Team)      │                  │   │
│  │              └──────────┬───────────┘                  │   │
│  │                         │                               │   │
│  │        ┌────────────────┼────────────────┐             │   │
│  │        ▼                ▼                ▼             │   │
│  │  ┌──────────┐  ┌──────────────┐  ┌──────────┐       │   │
│  │  │  Start   │  │   Switch      │  │  Go to   │       │   │
│  │  │Challenge │  │   Team        │  │  Games   │       │   │
│  │  └──────────┘  └──────────────┘  └──────────┘       │   │
│  └─────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

## 🔄 Team Registration Flow

```
Station A                     Database                    Station B
    │                            │                            │
    │  Register Team "Alpha"     │                            │
    ├───────────────────────────>│                            │
    │  Generate PIN: 123456      │                            │
    │<───────────────────────────┤                            │
    │  Show PIN Modal            │                            │
    │  (Save: 123456)            │                            │
    │                            │                            │
    │                            │  User goes to Station B    │
    │                            │  Enter PIN: 123456         │
    │                            │<───────────────────────────┤
    │                            │  Load Team "Alpha"         │
    │                            ├───────────────────────────>│
    │                            │                            │
    │  Register Team "Beta"      │                            │
    ├───────────────────────────>│                            │
    │  Generate PIN: 789012      │                            │
    │<───────────────────────────┤                            │
    │  Show PIN Modal            │                            │
    │  (Save: 789012)            │                            │
    │                            │                            │
    ▼                            ▼                            ▼

  Team Alpha: 123456         Teams Table              Team Alpha: 123456
  Team Beta: 789012        ┌───────────────┐         (Loaded & Playing)
  (Both registered)        │ Alpha - 123456│
                           │ Beta  - 789012│
                           └───────────────┘
```

## 🎯 Key Features

### ✅ Multiple Teams per Station
```
Station 1:
  - Can register Team A (PIN: 111111)
  - Can register Team B (PIN: 222222)
  - Can register Team C (PIN: 333333)
  - Can switch between teams
  - Can access existing teams with PIN
```

### ✅ Team Portability
```
Team "Alpha" with PIN 123456:
  - Created on Station A
  - Can access on Station B (enter PIN)
  - Can access on Station C (enter PIN)
  - Same team, same data, any station
```

### ✅ Concurrent Play
```
Time: 10:00 AM
  - Station A: Team Alpha playing Code Challenge
  - Station B: Team Beta playing Draw Challenge
  - Station C: Team Alpha playing Rubik Cube (same team!)
  
✅ Teams are independent
✅ No conflicts
✅ Real-time score updates
```

## 📝 Usage Examples

### Example 1: One Station, Multiple Teams
```
Station A Timeline:
09:00 - Register "Team Rocket" → PIN: 123456
09:05 - Team Rocket plays Code → Score: 50
09:15 - Switch Team (go back to lobby)
09:16 - Register "Team Galaxy" → PIN: 789012
09:20 - Team Galaxy plays Draw → Score: 75
09:30 - Access Team Rocket (PIN: 123456)
09:35 - Team Rocket plays Rubik → Score: 50 + 30 = 80
```

### Example 2: Multi-Station Access
```
Team "Warriors" - PIN: 555555

Timeline:
10:00 - Created on Station A
10:05 - Playing Code on Station A → Score: 60
10:15 - Student moves to Station B
10:16 - Enter PIN: 555555 on Station B
10:17 - Continue playing Draw on Station B → Score: 60 + 70 = 130
10:30 - Another member on Station C
10:31 - Enter PIN: 555555 on Station C
10:32 - Play Rubik on Station C → Score: 130 + 40 = 170
```

### Example 3: Admin View
```
Admin Dashboard:
┌──────────────────────────────────────────────┐
│ Teams (All Stations)                         │
├──────────────────────────────────────────────┤
│ Team Alpha    - PIN: 123456 - Score: 180    │
│ Team Beta     - PIN: 789012 - Score: 150    │
│ Team Gamma    - PIN: 456789 - Score: 200    │
│ Team Delta    - PIN: 111222 - Score: 120    │
│ Team Epsilon  - PIN: 333444 - Score: 190    │
└──────────────────────────────────────────────┘

All teams accessible from any station!
```

## 🔐 Security Model

```
┌─────────────────────────────────────────┐
│         PIN Code Protection             │
├─────────────────────────────────────────┤
│                                         │
│  Team Creator:                          │
│    ✅ Sees PIN in modal after creation  │
│    ✅ Can share with team members       │
│    ✅ Should save immediately           │
│                                         │
│  Admin:                                 │
│    ✅ Can view all PINs in database     │
│    ✅ Can help recover lost PINs        │
│                                         │
│  Other Users:                           │
│    ❌ Cannot see other teams' PINs      │
│    ❌ Must know PIN to access           │
│    ❌ No PIN guessing allowed           │
│                                         │
└─────────────────────────────────────────┘
```

## 💡 Best Practices

1. **For Teams**
   - ✅ Save PIN code immediately after creation
   - ✅ Share PIN only with your team members
   - ✅ Use "Switch Team" to change teams
   - ✅ One team can play on multiple stations simultaneously

2. **For Admins**
   - ✅ Monitor teams in real-time
   - ✅ Help teams recover lost PINs
   - ✅ Check database for all access codes
   - ✅ Ensure fair play across all stations

3. **For Station Managers**
   - ✅ Stations can handle unlimited teams
   - ✅ No need to reset between teams
   - ✅ Teams are independent
   - ✅ Encourage PIN code saving

---

**Summary**: Multi-team support allows unlimited teams per station, with secure PIN-based access across all stations. Teams are portable, independent, and can play concurrently without conflicts.
