# Bản Thiết Kế Chi Tiết (v2): Cổng Hoạt Động Ngoại Khóa Toàn Trường THCS

Thiết kế đã cập nhật đầy đủ 3 yêu cầu chốt thêm:
1. **Hỗ trợ cấu hình danh sách lớp toàn trường động** (`school_classes` theo Khối 6–9, thêm/ẩn lớp đầu năm học).
2. **Phân quyền đa giáo viên:** Mỗi thầy/cô có tài khoản riêng để tự quản lý, điểm danh, xem SĐT và công bố kết quả cho **chính hoạt động mình tạo** (`created_by`); tài khoản `SUPER_ADMIN` (Tổng phụ trách / BGH) quản lý cấu hình lớp học, tài khoản giáo viên và hỗ trợ toàn trường.
3. **Album ảnh kỷ niệm (Không bắt buộc):** Đính kèm ảnh hoạt động tùy chọn khi công bố kết quả (nén WebP `< 250KB`, xem phóng to Lightbox; nếu không có ảnh thì tự ẩn gọn).

---

## 1. Phân Quyền Hệ Thống (RBAC & Quyền Sở Hữu Sự Kiện)

- **`PUBLIC` (Học sinh / Phụ huynh - Không cần tài khoản):** Xem sự kiện, điền form đăng ký tự do (chọn Khối -> Lớp từ cấu hình động), tự hủy đơn bằng PIN 4 số, xem Bảng Vinh Danh & Album ảnh kỷ niệm (ẩn SĐT cá nhân).
- **`TEACHER` (Giáo viên bộ môn / Chủ nhiệm CLB):** Tạo hoạt động mới; toàn quyền sửa, khóa sổ, xem SĐT liên hệ, tick điểm danh, xuất Excel và công bố kết quả + ảnh kỷ niệm trên **các hoạt động do chính mình tạo**. Chỉ xem công khai đối với hoạt động của đồng nghiệp khác.
- **`SUPER_ADMIN` (Tổng phụ trách Đội / BGH):** Toàn quyền cấu hình Danh sách Lớp học toàn trường, quản lý tài khoản giáo viên và hỗ trợ quản trị mọi sự kiện.

---

## 2. Cấu Trúc Cơ Sở Dữ Liệu Cập Nhật (PostgreSQL / Supabase)

- **`school_classes`**: `id`, `grade` (6..9), `class_name` (UK), `sort_order`, `is_active`.
- **`users_teachers`**: `id`, `email` (UK), `password_hash`, `full_name`, `department`, `role` (`TEACHER` | `SUPER_ADMIN`), `is_active`.
- **`events`**: `id`, `title`, `category`, `description`, `event_date`, `location`, `registration_deadline`, `registration_type` (`INDIVIDUAL` | `TEAM`), `team_max_members`, `target_grades`, `max_slots`, `max_per_class`, `allow_waitlist`, `status` (`UPCOMING` | `OPEN` | `CLOSED` | `PUBLISHED`), `result_summary`, `created_by` (FK -> `users_teachers.id`), `created_at`.
- **`registrations`**: `id`, `event_id`, `student_name`, `normalized_name`, `grade`, `class_name`, `team_name`, `team_members`, `contact_phone`, `note`, `cancel_pin_hash`, `status` (`CONFIRMED` | `WAITLIST` | `CANCELLED`), `attended`, `created_at`.
- **`event_results`**: `id`, `event_id`, `registration_id`, `award_rank`, `award_title`, `winner_name`, `class_name`, `metric_value`, `note`.
- **`event_photos`** *(Mới - Tùy chọn)*: `id`, `event_id`, `image_url`, `caption`, `sort_order`, `uploaded_at`.

---

## 3. Trải Nghiệm Bản Demo Tương Tác (v2)

Mở trực tiếp `index.html` trên trình duyệt để thử nghiệm:
- Chuyển đổi giữa **Góc Học Sinh** và **Góc Thầy Cô** (có menu chọn tài khoản *Cô Mai Hương [GV]*, *Cô Lan Anh [GV]*, hoặc *Cô Thanh Thảo [Super Admin]* để thấy rõ cơ chế **chỉ quản lý sự kiện mình tạo** vs **Super Admin**).
- Nút **⚙️ Cấu hình Lớp học** để thêm/xóa lớp trực tiếp theo từng Khối 6–9.
- Tải ảnh kỷ niệm từ máy tính (không bắt buộc) và bấm xem phóng to Lightbox trong tab **🏆 Kết quả & Vinh danh**.
