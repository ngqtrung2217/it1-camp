# IT1-CAMP 2025 Platform - Feature Documentation

## 🎯 Overview
Hệ thống quản lý cuộc thi IT1-CAMP 2025 với các tính năng hiện đại, real-time và hỗ trợ nhiều loại thử thách.

---

## ✅ Implemented Features

### 1. **Team Management System**
- ✅ Multi-team registration per station
- ✅ 6-digit PIN code system (access_code)
  - Mỗi team có mã PIN riêng khi đăng ký
  - Chỉ team creator và admin biết mã này
  - Dùng để truy cập team từ các station khác
  - Được generate tự động khi tạo team
- ✅ Team leaderboard với real-time updates
- ✅ Team members tracking
- ✅ Total score calculation

### 2. **Leaderboard System** 
- ✅ Redesigned với reusable components:
  - `PodiumCard` - Top 3 teams với animations đặc biệt
  - `RankCard` - Teams từ rank 4 trở đi
- ✅ Real-time score updates
- ✅ Rank change indicators (arrows up/down)
- ✅ Confetti effects khi team lên top 3
- ✅ Glow effects cho từng rank
- ✅ Multiple category tabs:
  - Overall (tổng điểm)
  - Code (điểm coding)
  - Draw (điểm vẽ)
  - Rubik (điểm rubik)
- ✅ Stats dashboard (total teams, points, highest score)
- ✅ Auto-refresh every 3 seconds

### 3. **Admin Panel**
- ✅ Dashboard với real-time statistics
- ✅ Device management (approve/block stations)
- ✅ Team management
- ✅ Task management
- ✅ Master control panel:
  - Global timer
  - Pause/Resume game
  - Task selection
- ✅ **Password Change Feature** (NEW!)
  - Verify current password
  - Set new password
  - Password requirements validation
  - Secure password update
- ✅ Activity logging
- ✅ Leaderboard monitoring

### 4. **Station System**
- ✅ Device fingerprinting
- ✅ Auto-approval workflow
- ✅ Team registration with access code
- ✅ Multiple teams per device support
- ✅ Game selection:
  - Code challenge
  - Drawing challenge
  - Rubik's cube
- ✅ Session management
- ✅ Result display

### 5. **Challenge Types**

#### Code Challenge
- ✅ Monaco Editor integration
- ✅ Multiple language support (Python, JavaScript, Java, C++, Go)
- ✅ Test case execution
- ✅ Real-time compilation
- ✅ Score calculation based on passed tests
- ✅ Syntax highlighting
- ✅ Auto-save code

#### Drawing Challenge
- ✅ Canvas-based drawing
- ✅ AI grading với GPT-4 Vision
- ✅ Prompt-based challenges
- ✅ Tool palette (brush, eraser, colors)
- ✅ Undo/Redo functionality
- ✅ Clear canvas
- ✅ Image export

#### Rubik's Cube
- ✅ 3D cube visualization
- ✅ Interactive controls
- ✅ Pattern matching
- ✅ Timer-based scoring
- ✅ Multiple rounds
- ✅ Move counting

### 6. **Database & Real-time**
- ✅ Supabase integration
- ✅ Real-time subscriptions:
  - Teams updates
  - Scores changes
  - Device status
  - Settings changes
- ✅ PostgreSQL schema:
  - teams (with access_code)
  - devices
  - tasks
  - sessions
  - event_settings
  - activity_logs

### 7. **UI/UX Components**
- ✅ Reusable component library:
  - NeonCard
  - NeonButton
  - GlitchText
  - AnimatedCounter
  - StatusBadge
  - ToggleSwitch
  - BigTimer
  - PodiumCard (NEW!)
  - RankCard (NEW!)
  - AccessCodeModal (NEW!)
- ✅ Framer Motion animations
- ✅ Responsive design
- ✅ Dark theme với neon colors
- ✅ Loading states
- ✅ Error handling
- ✅ Toast notifications

### 8. **Security & Authentication**
- ✅ Admin password protection
- ✅ Password change functionality
- ✅ Device fingerprinting
- ✅ Access code verification
- ✅ Session management

---

## 🔑 Key Features Summary

### Multi-Team Support với PIN Code
1. **Team Registration**
   - Mỗi station có thể đăng ký **NHIỀU teams** (unlimited)
   - Station KHÔNG bị lock với 1 team duy nhất
   - Mỗi team nhận 6-digit access code khi tạo
   - Access code hiển thị trong modal sau khi đăng ký
   - Có nút copy để dễ dàng lưu lại

2. **Team Selection Flow**
   - **Option 1**: Register New Team
     - Tạo team mới với thông tin riêng
     - Nhận PIN code mới
     - Bắt đầu chơi ngay
   
   - **Option 2**: Access Existing Team with PIN
     - Click "Access with PIN" từ lobby
     - Nhập 6-digit code
     - Load team và tiếp tục chơi
   
   - **Option 3**: Switch Team
     - Nếu đang có team, click "Switch Team"
     - Quay về lobby để chọn option khác

3. **Access Code Usage**
   - Chỉ team creator thấy code khi đăng ký
   - Admin có thể xem tất cả access codes trong database
   - Dùng để truy cập team từ **BẤT KỲ station nào**
   - Mỗi code là unique (không trùng lặp)
   - Teams có thể chơi song song trên nhiều stations

3. **Database Schema**
   ```sql
   ALTER TABLE teams ADD COLUMN access_code VARCHAR(6) UNIQUE;
   ```

### Admin Password Management
1. **Change Password Page** (`/admin/password`)
   - Verify current password
   - Enter new password
   - Confirm new password
   - Requirements validation:
     - Minimum 8 characters
     - Passwords must match
   - Success message và auto-redirect

2. **Access from Dashboard**
   - Nút "Password" trong admin dashboard header
   - Direct link: `/admin/password`

### Leaderboard Components
1. **PodiumCard** (Top 3)
   - Rank-specific heights: 1st (264px), 2nd (192px), 3rd (160px)
   - Unique colors: Gold, Silver, Bronze
   - Animated backgrounds với gradients
   - Pulsing glow effects
   - Rank change indicators
   - Medal/Trophy icons

2. **RankCard** (Rank 4+)
   - Layout animations với Framer Motion
   - Spring physics transitions
   - Rank indicators với arrows
   - Member count display
   - Score with color transitions

---

## 📊 Database Models

### Team Model (Updated)
```typescript
interface Team {
  id: string;
  name: string;
  members: TeamMember[];
  total_score: number;
  code_score: number;
  draw_score: number;
  rubik_score: number;
  notes?: string;
  access_code?: string; // NEW! 6-digit PIN
  created_at: string;
  updated_at: string;
}
```

### Event Settings (With Password)
```typescript
interface EventSettings {
  id: string;
  event_name: string;
  admin_password: string; // For password change
  // ... other settings
}
```

---

## 🚀 Usage Guide

### For Teams
1. **Registration**
   - Go to any station
   - Click "Register Team"
   - Fill in team info
   - **Save the 6-digit access code!**
   - Start challenges

2. **Access from Another Station**
   - Go to new station
   - Enter 6-digit access code
   - Continue with your team

### For Admin
1. **Change Password**
   - Login to admin dashboard
   - Click "Password" button (top right)
   - Enter current password
   - Enter new password (min 8 chars)
   - Confirm new password
   - Click "Change Password"

2. **View Team Access Codes**
   - Check database directly
   - Or view in team management section
   - Share with teams if they forget

3. **Monitor Leaderboard**
   - Real-time updates every 3s
   - Switch between categories
   - See rank changes
   - Confetti effects for top 3

---

## 🎨 Design Improvements

### UI/UX Fixes
- ✅ Leaderboard không còn conflicts
- ✅ Components tái sử dụng tốt hơn
- ✅ Consistent spacing và layout
- ✅ Smooth animations
- ✅ Clear visual hierarchy
- ✅ Responsive trên mọi màn hình

### Code Quality
- ✅ Reduced duplication (~350 lines → ~100 lines in leaderboard)
- ✅ Reusable components
- ✅ Clear separation of concerns
- ✅ TypeScript type safety
- ✅ Proper error handling

---

## 📝 Next Steps (Optional Enhancements)

### Potential Features
- [ ] Bulk import teams from CSV
- [ ] Export leaderboard to PDF
- [ ] Email notifications for teams
- [ ] QR code for access codes
- [ ] Team statistics dashboard
- [ ] Historical data/analytics
- [ ] Multi-language support
- [ ] Mobile app version

### Technical Improvements
- [ ] Unit tests
- [ ] E2E tests
- [ ] Performance optimization
- [ ] CDN for assets
- [ ] Backup/restore functionality
- [ ] Rate limiting
- [ ] Logging/monitoring
- [ ] Docker deployment

---

## 🔧 Technical Stack

- **Frontend**: Next.js 16.0.8, React 19.2.1, TypeScript
- **Styling**: Tailwind CSS, Framer Motion
- **Database**: Supabase (PostgreSQL)
- **Code Editor**: Monaco Editor
- **AI**: OpenAI GPT-4 Vision
- **Authentication**: Custom admin auth
- **Device ID**: FingerprintJS

---

## 📞 Support

Admin Password: `it1camp2025` (default)
Database: Supabase (https://zidpnybaqfwejmviehat.supabase.co)

---

**Last Updated**: 2025 (Current Session)
**Version**: 2.0 (Multi-team + PIN Code + Password Change)
