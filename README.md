# 🏫 Cổng Hoạt Động Ngoại Khóa Toàn Trường THCS

Ứng dụng web gọn nhẹ, tối ưu cho điện thoại (Zalo Browser / Mobile) và vận hành **100% miễn phí (0đ/tháng)** với **Next.js + Tailwind CSS + Firebase (Firestore Real-time & Auth) + Vercel**.

---

## ✨ Tính năng nổi bật

1. **Dành cho Học sinh & Phụ huynh (Không cần tài khoản):**
   - Xem danh sách hoạt động toàn trường (Khối 6 – 9), bộ đếm sĩ số nhảy **Real-time** ngay trên màn hình.
   - **Điền form đăng ký tự do** (Cá nhân hoặc Theo đội): chọn Khối -> Lớp từ danh sách cấu hình của trường, chống đăng ký trùng `(Họ tên + Lớp)`.
   - **Bảo mật SĐT & Tự hủy đơn an toàn:** SĐT liên hệ được lưu tách biệt ở vùng bảo mật (chỉ giáo viên tạo hoạt động xem được). Học sinh tự đặt **Mã PIN 4 chữ số** để tự hủy đơn khi bận; hệ thống **tự động đôn bạn Dự bị #1 lên Chính thức**.
   - **Bảng Vinh Danh & Album Ảnh Kỷ Niệm:** Xem giải Nhất/Nhì/Ba/Phong trào, lời nhận xét của thầy cô và phóng to ảnh kỷ niệm (Lightbox).

2. **Dành cho Thầy Cô Giáo & Tổng Phụ Trách (`/admin`):**
   - **Phân quyền đa giáo viên:** Mỗi thầy/cô đăng nhập tài khoản riêng để tạo, sửa, khóa sổ, xem SĐT liên hệ, tick điểm danh tại sân trường, **xuất file Excel (`.csv`)** và công bố kết quả cho **chính hoạt động mình tạo**.
   - **Super Admin (Tổng phụ trách / BGH):** Cấu hình danh sách lớp học toàn trường theo từng Khối 6–9 đầu năm học, phê duyệt/phân quyền tài khoản giáo viên.
   - **Ảnh kỷ niệm tùy chọn (Không bắt buộc):** Tự động nén ảnh về chuẩn WebP nhẹ (`< 120KB`) ngay trên trình duyệt trước khi lưu lên Firestore — không cần gắn thẻ tín dụng cho Cloud Storage, chạy trọn vẹn trên gói **Firebase Spark (Miễn phí)**.

---

## 🚀 1. Chạy thử ngay trên máy cá nhân

```bash
npm install
npm run dev
```

Mở trình duyệt tại `http://localhost:3000`:
- **Ngay cả khi chưa tạo Firebase**, ứng dụng vẫn chạy mượt ở **Chế độ Demo Real-time** (thử mở 2 tab trình duyệt cạnh nhau và đăng ký để thấy sĩ số tự nhảy trực tiếp!).
- Vào `http://localhost:3000/admin` để đăng nhập thử tài khoản *Cô Thanh Thảo (Super Admin)* hoặc *Cô Mai Hương (Giáo viên)*.

---

## 🔥 2. Kết nối Firebase Miễn Phí (Chỉ mất 3 phút)

1. Truy cập [Firebase Console](https://console.firebase.google.com/) -> Bấm **Create a project** (chọn gói mặc định **Spark Plan - $0/month**).
2. **Bật đăng nhập Giáo viên (Authentication):**
   - Vào menu **Build -> Authentication -> Get started**.
   - Chọn **Email/Password** -> Gạt bật **Enable** -> **Save**.
3. **Tạo cơ sở dữ liệu Real-time (Cloud Firestore):**
   - Vào menu **Build -> Firestore Database -> Create database**.
   - Chọn vị trí gần Việt Nam (`asia-southeast1` - Singapore) -> **Create**.
   - Chuyển sang tab **Rules** của Firestore, sao chép toàn bộ nội dung file [`firestore.rules`](./firestore.rules) dán vào và bấm **Publish**.
4. **Lấy thông số kết nối Web:**
   - Vào **Project Settings (⚙️) -> General -> Your apps -> Bấm biểu tượng Web (`</>`)** để tạo Web App.
   - Sao chép file `.env.example` thành `.env.local` và điền 6 thông số từ Firebase:
     ```env
     NEXT_PUBLIC_FIREBASE_API_KEY=AIzaSy...
     NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=ten-du-an.firebaseapp.com
     NEXT_PUBLIC_FIREBASE_PROJECT_ID=ten-du-an
     NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=ten-du-an.firebasestorage.app
     NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789
     NEXT_PUBLIC_FIREBASE_APP_ID=1:123456789:web:abcdef
     NEXT_PUBLIC_SCHOOL_NAME="Trường THCS Nguyễn Du"
     ```
5. **Tạo tài khoản Super Admin đầu tiên:**
   - Mở `/admin` -> Chọn tab **Tạo tài khoản Giáo viên**.
   - Tài khoản **đầu tiên** đăng ký trên cơ sở dữ liệu mới sẽ **tự động được cấp quyền `SUPER_ADMIN`** và khởi tạo sẵn danh sách lớp mẫu Khối 6–9!

---

## ☁️ 3. Triển khai miễn phí lên Vercel (Có sẵn HTTPS gửi Zalo)

1. Đẩy mã nguồn dự án lên GitHub.
2. Đăng nhập [Vercel](https://vercel.com/) -> **Add New Project** -> Chọn kho mã nguồn GitHub vừa đẩy.
3. Tại mục **Environment Variables** trên Vercel, dán các biến trong file `.env.local` vào.
4. Bấm **Deploy** — sau ~1 phút bạn sẽ nhận được đường dẫn `https://ten-truong-hoat-dong.vercel.app` để gửi trực tiếp vào nhóm Zalo lớp và phụ huynh!
5. *(Lưu ý nhỏ)*: Vào **Firebase Console -> Authentication -> Settings -> Authorized domains**, bấm **Add domain** và thêm tên miền `.vercel.app` của bạn vào để thầy cô đăng nhập được trên tên miền chính thức.
