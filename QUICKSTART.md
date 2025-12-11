# IT1-CAMP 2025 - Quick Start Guide

## 🚀 Bắt đầu nhanh

### 1. Start Development Server
```powershell
npm run dev
```
URL: http://localhost:3000

### 2. Admin Login
```
URL: http://localhost:3000/admin/login
Password: it1camp2025
```

### 3. Các trang chính

| Page | URL | Mô tả |
|------|-----|-------|
| Home | `/` | Landing page |
| Leaderboard | `/leaderboard` | Bảng xếp hạng live |
| Station | `/station` | Đăng ký team và chơi |
| Team Access | `/team-access` | Truy cập team bằng PIN |
| Admin Login | `/admin/login` | Đăng nhập admin |
| Admin Dashboard | `/admin/dashboard` | Quản lý tổng thể |
| Admin Password | `/admin/password` | Đổi mật khẩu |

---

## 🎮 Workflow cho Teams

### Option 1: Đăng ký Team Mới
1. Vào `/station` hoặc bất kỳ station nào
2. Click "Register New Team"
3. Nhập thông tin:
   - Team name
   - Members (tối thiểu 1)
   - Notes (optional)
4. Submit → Nhận **6-digit PIN code**
5. **QUAN TRỌNG**: Lưu lại PIN code!
6. Bắt đầu chơi game

### Option 2: Truy cập Team đã có
1. Vào `/station` hoặc `/team-access`
2. Click "Access with PIN"
3. Nhập 6-digit PIN code
4. Team được load → Bắt đầu chơi

### Option 3: Switch Team
1. Nếu đang có team đang active
2. Click "Switch Team" trong lobby
3. Chọn Register New hoặc Access with PIN

### Multi-Team Flow
- ✅ 1 station có thể đăng ký **NHIỀU teams**
- ✅ Teams độc lập, không conflict
- ✅ Mỗi team có PIN riêng
- ✅ Có thể switch giữa các teams
- ✅ Teams có thể chơi song song trên nhiều stations

---

## 🔐 Admin Workflow

### Đổi Password
1. Login vào admin dashboard
2. Click nút "Password" (góc phải trên)
3. Nhập:
   - Current password
   - New password (min 8 chars)
   - Confirm password
4. Click "Change Password"
5. Success → Auto redirect về dashboard

### Quản lý Teams
1. Vào admin dashboard
2. Xem tất cả teams và scores
3. Monitor real-time updates
4. View leaderboard

### Approve Devices
1. Devices tự động connect
2. Admin approve/block trong dashboard
3. Devices được phép register teams

---

## 🎯 Tính năng mới (Session này)

### 1. Multi-Team Support
- 1 station = nhiều teams ✅
- Mỗi team = 1 unique PIN code ✅
- PIN chỉ team và admin biết ✅

### 2. Leaderboard Components
- `PodiumCard` cho top 3 ✅
- `RankCard` cho rank 4+ ✅
- Animations + glow effects ✅
- Rank change indicators ✅

### 3. Admin Password Change
- Trang `/admin/password` ✅
- Verify current password ✅
- Password validation ✅
- Secure update ✅

### 4. UI/UX Improvements
- Không còn conflicts ✅
- Responsive design ✅
- Smooth animations ✅
- Better code reusability ✅

---

## 📊 Database Schema Updates

### Teams Table
```sql
ALTER TABLE teams ADD COLUMN access_code VARCHAR(6) UNIQUE;
```

### Event Settings
- Added `admin_password` field
- Default: `it1camp2025`

---

## 🔍 Testing Checklist

- [ ] Test team registration → Nhận PIN code
- [ ] Test team access bằng PIN → Thành công
- [ ] Test multi-team trên 1 station → OK
- [ ] Test leaderboard → Real-time updates
- [ ] Test admin password change → Success
- [ ] Test all 3 game types → Code, Draw, Rubik
- [ ] Test responsive design → Mobile, Tablet, Desktop
- [ ] Test real-time subscriptions → Updates ngay lập tức

---

## 💡 Tips & Tricks

### For Teams
- Save PIN code ngay khi nhận được
- Có thể copy PIN bằng button trong modal
- Admin có thể xem PIN trong database
- 1 station có thể có nhiều teams đăng ký

### For Admin
- Default password: `it1camp2025`
- Đổi password ngay lần đầu
- Monitor leaderboard real-time
- Approve devices để teams có thể register

### For Developers
- Components trong `src/components/leaderboard/`
- Services trong `src/lib/supabase-service.ts`
- Types trong `src/types/database.ts`
- Supabase config trong `.env.local`

---

## 📞 Support

- **Supabase URL**: https://zidpnybaqfwejmviehat.supabase.co
- **Admin Password**: `it1camp2025` (default)
- **Documentation**: `FEATURES.md`
- **Checklist**: `CHECKLIST.md`

---

**Happy Coding! 🎉**
