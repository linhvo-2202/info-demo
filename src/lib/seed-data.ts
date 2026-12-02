import type {
  EventPhoto,
  RegistrationRecord,
  SchoolEvent,
  SchoolSettings,
  TeacherProfile
} from "@/types/models";

export const DEFAULT_PORTAL_NAME = "Tiếng nói giờ ra chơi";
export const DEFAULT_SCHOOL_NAME =
  process.env.NEXT_PUBLIC_SCHOOL_NAME || "Trường THCS Nguyễn Du";

export function getDefaultSchoolSettings(): SchoolSettings {
  return {
    portalName: DEFAULT_PORTAL_NAME,
    schoolName: DEFAULT_SCHOOL_NAME,
    autoApproveTeachers: false,
    grades: {
      "6": ["6A1", "6A2", "6A3", "6A4", "6A5"],
      "7": ["7A1", "7A2", "7A3", "7A4", "7A5"],
      "8": ["8A1", "8A2", "8A3", "8A4"],
      "9": ["9A1", "9A2", "9A3", "9A4"]
    },
    updatedAt: Date.now()
  };
}

export function makeCommemorativeSvg(
  color1: string,
  color2: string,
  emoji: string,
  title: string,
  subtitle: string
): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500">
    <defs>
      <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${color1}"/>
        <stop offset="100%" stop-color="${color2}"/>
      </linearGradient>
    </defs>
    <rect width="800" height="500" fill="url(#g)"/>
    <circle cx="690" cy="95" r="130" fill="rgba(255,255,255,0.12)"/>
    <circle cx="110" cy="420" r="160" fill="rgba(255,255,255,0.1)"/>
    <text x="400" y="210" font-size="88" text-anchor="middle">${emoji}</text>
    <text x="400" y="300" font-family="Segoe UI, Arial, sans-serif" font-size="30" font-weight="bold" fill="#ffffff" text-anchor="middle">${title}</text>
    <text x="400" y="345" font-family="Segoe UI, Arial, sans-serif" font-size="20" fill="rgba(255,255,255,0.92)" text-anchor="middle">${subtitle}</text>
  </svg>`;
  return "data:image/svg+xml;utf8," + encodeURIComponent(svg);
}

export const DEMO_TEACHERS: TeacherProfile[] = [
  {
    uid: "t_thao",
    email: "thanhthao@thcs.edu.vn",
    fullName: "Cô Thanh Thảo",
    department: "Tổng phụ trách Đội",
    role: "SUPER_ADMIN",
    active: true,
    createdAt: 1733000000000
  },
  {
    uid: "t_huong",
    email: "maihuong@thcs.edu.vn",
    fullName: "Cô Mai Hương",
    department: "GV Thể chất",
    role: "TEACHER",
    active: true,
    createdAt: 1733000100000
  },
  {
    uid: "t_lananh",
    email: "lananh@thcs.edu.vn",
    fullName: "Cô Lan Anh",
    department: "Tổ Ngoại ngữ",
    role: "TEACHER",
    active: true,
    createdAt: 1733000200000
  },
  {
    uid: "t_duc",
    email: "minhduc@thcs.edu.vn",
    fullName: "Thầy Minh Đức",
    department: "Tổ Khoa học Tự nhiên",
    role: "TEACHER",
    active: true,
    createdAt: 1733000300000
  }
];

export function buildSeedDataset(ownerOverride?: TeacherProfile): {
  events: SchoolEvent[];
  registrations: (RegistrationRecord & { pin: string })[];
  photos: EventPhoto[];
} {
  const tThao = ownerOverride || DEMO_TEACHERS[0];
  const tHuong = ownerOverride || DEMO_TEACHERS[1];
  const tLanAnh = ownerOverride || DEMO_TEACHERS[2];
  const tDuc = ownerOverride || DEMO_TEACHERS[3];
  const now = Date.now();

  const events: SchoolEvent[] = [
    {
      id: "ev-phatthanh-12",
      title: "Phát Thanh Học Đường: 'Tiếng Nói Giờ Ra Chơi' Số Tháng 12",
      category: "ARTS",
      description:
        "Tuyển cộng tác viên MC nhí, biên tập bản tin học đường và quà tặng âm nhạc phát sóng vào 15 phút giờ ra chơi sáng Thứ Tư & Thứ Sáu hằng tuần. Các em có thể đăng ký đọc truyện ngắn, chia sẻ mẹo học tập hoặc gửi lời chúc tới thầy cô, bạn bè!",
      eventDate: "09:05 Thứ Tư & Thứ Sáu hằng tuần",
      location: "Phòng Phát thanh Đội (Tầng 1)",
      deadline: "15/12/2026",
      registrationType: "INDIVIDUAL",
      targetGrades: [6, 7, 8, 9],
      maxSlots: 10,
      maxPerClass: 2,
      allowWaitlist: true,
      status: "OPEN",
      confirmedCount: 6,
      waitlistCount: 0,
      ownerId: tThao.uid,
      teacherName: "Cô Thanh Thảo",
      teacherDept: "Tổng phụ trách Đội",
      resultSummary: "",
      results: [],
      createdAt: now - 100000,
      updatedAt: now - 100000
    },
    {
      id: "ev-covua-2026",
      title: "Góc Kỳ Thủ Giờ Ra Chơi: Giải Cờ Vua & Cờ Ca-rô Nhanh",
      category: "SPORTS",
      description:
        "Các ván đấu chớp 10 phút diễn ra ngay tại Sảnh Thư viện xanh trong khung giờ ra chơi. Mỗi lớp tối đa 2 kỳ thủ đại diện. (Hiện đã có 5/6 suất chính thức — thử đăng ký thêm để trải nghiệm tự động xếp Dự bị!)",
      eventDate: "09:05 Thứ Hai – Thứ Năm (14–18/12/2026)",
      location: "Sảnh Thư viện Xanh",
      deadline: "12/12/2026",
      registrationType: "INDIVIDUAL",
      targetGrades: [6, 7, 8, 9],
      maxSlots: 6,
      maxPerClass: 2,
      allowWaitlist: true,
      status: "OPEN",
      confirmedCount: 5,
      waitlistCount: 0,
      ownerId: tHuong.uid,
      teacherName: "Cô Mai Hương",
      teacherDept: "GV Thể chất",
      resultSummary: "",
      results: [],
      createdAt: now - 200000,
      updatedAt: now - 200000
    },
    {
      id: "ev-flashmob-2026",
      title: "Vũ Điệu Sân Trường: Hội Thi Nhảy Flashmob Giờ Ra Chơi",
      category: "ARTS",
      description:
        "Mỗi đội từ 6–12 học sinh trình diễn bài nhảy 3–4 phút khuấy động sân trường giờ ra chơi. Mỗi lớp cử tối đa 1 đội thi. Hiện đã đủ 4/4 đội chính thức và đang mở nhận Danh sách Dự bị.",
      eventDate: "09:00 Thứ Sáu, 18/12/2026",
      location: "Sân khấu trung tâm sân trường",
      deadline: "15/12/2026",
      registrationType: "TEAM",
      targetGrades: [6, 7, 8, 9],
      maxSlots: 4,
      maxPerClass: 1,
      allowWaitlist: true,
      status: "OPEN",
      confirmedCount: 4,
      waitlistCount: 2,
      ownerId: tThao.uid,
      teacherName: "Cô Thanh Thảo",
      teacherDept: "Tổng phụ trách Đội",
      resultSummary: "",
      results: [],
      createdAt: now - 300000,
      updatedAt: now - 300000
    },
    {
      id: "ev-bongro-3x3",
      title: "Giao Lưu Bóng Rổ 3x3 Giờ Giải Lao (Khối 8 – 9)",
      category: "SPORTS",
      description:
        "Giải đấu bóng rổ nửa sân 3 đấu 3 sôi động dành cho học sinh Khối 8 và Khối 9 (mỗi đội gồm 3 cầu thủ chính + 1 dự bị). Thi đấu loại trực tiếp chạm 11 điểm.",
      eventDate: "15:15 Giờ ra chơi chiều, 21–24/12/2026",
      location: "Sân Bóng rổ khu B",
      deadline: "19/12/2026",
      registrationType: "TEAM",
      targetGrades: [8, 9],
      maxSlots: 8,
      maxPerClass: 2,
      allowWaitlist: true,
      status: "OPEN",
      confirmedCount: 4,
      waitlistCount: 0,
      ownerId: tHuong.uid,
      teacherName: "Cô Mai Hương",
      teacherDept: "GV Thể chất",
      resultSummary: "",
      results: [],
      createdAt: now - 400000,
      updatedAt: now - 400000
    },
    {
      id: "ev-tenluanuoc-stem",
      title: "Sân Chơi Khoa Học: Chế Tạo Tên Lửa Nước & Cầu Giấy STEM",
      category: "STEM",
      description:
        "Vận dụng kiến thức Vật lý & Toán học chế tạo mô hình tên lửa nước từ chai nhựa tái chế 1.5L bắn trúng hồng tâm trên sân trường. Mỗi đội 3–4 học sinh.",
      eventDate: "08:00 Chủ Nhật, 27/12/2026",
      location: "Sân vận động sau trường",
      deadline: "24/12/2026",
      registrationType: "TEAM",
      targetGrades: [6, 7, 8, 9],
      maxSlots: 10,
      maxPerClass: 2,
      allowWaitlist: true,
      status: "OPEN",
      confirmedCount: 4,
      waitlistCount: 0,
      ownerId: tDuc.uid,
      teacherName: "Thầy Minh Đức",
      teacherDept: "Tổ Khoa học Tự nhiên",
      resultSummary: "",
      results: [],
      createdAt: now - 500000,
      updatedAt: now - 500000
    },
    {
      id: "ev-chunhatxanh-2026",
      title: "Góc Xanh Giờ Ra Chơi: Đổi Pin & Giấy Cũ Lấy Sen Đá",
      category: "VOLUNTEER",
      description:
        "Đội tình nguyện viên hỗ trợ tiếp nhận pin cũ, sách báo đã qua sử dụng từ các lớp trong giờ ra chơi và trao tặng chậu sen đá trang trí góc học tập.",
      eventDate: "09:05 Thứ Sáu, 04/12/2026",
      location: "Sảnh Truyền thống",
      deadline: "02/12/2026",
      registrationType: "INDIVIDUAL",
      targetGrades: [6, 7, 8, 9],
      maxSlots: 12,
      maxPerClass: null,
      allowWaitlist: false,
      status: "CLOSED",
      confirmedCount: 5,
      waitlistCount: 0,
      ownerId: tThao.uid,
      teacherName: "Cô Thanh Thảo",
      teacherDept: "Tổng phụ trách Đội",
      resultSummary: "",
      results: [],
      createdAt: now - 600000,
      updatedAt: now - 600000
    },
    {
      id: "ev-speakup-2026",
      title: "Góc Giao Tiếp Tiếng Anh: 'English Recess Talk 2026'",
      category: "STEM",
      description:
        "Thử thách thuyết trình & trò chơi phản xạ Tiếng Anh 5 phút ngay tại sân trường giờ ra chơi với chủ đề 'Ước mơ tuổi học trò & Trường học Hạnh phúc'.",
      eventDate: "09:05 Thứ Sáu, 27/11/2026",
      location: "Vườn Đọc Sách ngoài trời",
      deadline: "24/11/2026",
      registrationType: "INDIVIDUAL",
      targetGrades: [6, 7, 8, 9],
      maxSlots: 16,
      maxPerClass: 2,
      allowWaitlist: true,
      status: "PUBLISHED",
      confirmedCount: 5,
      waitlistCount: 0,
      ownerId: tLanAnh.uid,
      teacherName: "Cô Lan Anh",
      teacherDept: "Tổ Ngoại ngữ",
      resultSummary:
        "Cô rất tự hào về sự tự tin và năng lượng tích cực của các em! Giờ ra chơi đã thực sự trở thành không gian ngoại ngữ vui vẻ của toàn trường. Phần thưởng sẽ được trao dưới cờ sáng Thứ Hai tới.",
      results: [
        {
          id: "aw-1",
          rank: 1,
          title: "Giải Nhất 🥇",
          winnerName: "Nguyễn Hà Anh",
          className: "9A1",
          metric: "9.6 / 10 điểm",
          note: "Phát âm tự nhiên, dẫn dắt cuốn hút cả sân trường"
        },
        {
          id: "aw-2",
          rank: 2,
          title: "Giải Nhì 🥈",
          winnerName: "Trần Minh Khang",
          className: "8A2",
          metric: "9.3 / 10 điểm",
          note: "Tương tác câu hỏi đố vui cực kỳ dí dỏm"
        },
        {
          id: "aw-3",
          rank: 3,
          title: "Giải Ba 🥉",
          winnerName: "Lê Bảo Trân",
          className: "7A1",
          metric: "9.0 / 10 điểm",
          note: "Thông điệp ý nghĩa, truyền cảm hứng"
        },
        {
          id: "aw-4",
          rank: 4,
          title: "Gương mặt Khối 6 Ấn tượng 🎖️",
          winnerName: "Phạm Tuấn Kiệt",
          className: "6A4",
          metric: "8.8 / 10 điểm",
          note: "Bản lĩnh tự tin tuyệt vời ngay học kỳ đầu cấp 2"
        }
      ],
      createdAt: now - 700000,
      updatedAt: now - 700000
    },
    {
      id: "ev-keoco-2026",
      title: "Hội Thi Kéo Co Liên Lớp Giờ Ra Chơi 'Sức Mạnh Đoàn Kết'",
      category: "SPORTS",
      description:
        "Mỗi đội gồm 10 vận động viên (5 nam, 5 nữ) đại diện tập thể lớp tranh tài đầy hào hứng trong tiếng reo hò cổ vũ của cả trường giờ ra chơi.",
      eventDate: "09:00 Thứ Năm, 20/11/2026",
      location: "Sân chính toàn trường",
      deadline: "17/11/2026",
      registrationType: "TEAM",
      targetGrades: [6, 7, 8, 9],
      maxSlots: 12,
      maxPerClass: 1,
      allowWaitlist: false,
      status: "PUBLISHED",
      confirmedCount: 4,
      waitlistCount: 0,
      ownerId: tHuong.uid,
      teacherName: "Cô Mai Hương",
      teacherDept: "GV Thể chất",
      resultSummary:
        "Những trận kéo co nghẹt thở và tràn ngập tiếng cười chào mừng ngày Nhà giáo Việt Nam 20/11! Tinh thần đoàn kết và fair-play của các lớp đều xứng đáng điểm 10!",
      results: [
        {
          id: "aw-k1",
          rank: 1,
          title: "Giải Nhất Toàn Trường 🥇",
          winnerName: "Đội Kéo Co 9A2",
          className: "9A2",
          metric: "Thắng tuyệt đối 4 – 0",
          note: "Chiến thuật phối hợp nhịp nhàng, bền bỉ"
        },
        {
          id: "aw-k2",
          rank: 2,
          title: "Giải Nhì 🥈",
          winnerName: "Đội Chiến Binh 8A1",
          className: "8A1",
          metric: "Chung kết 1 – 2",
          note: "Lội ngược dòng ngoạn mục ở Bán kết"
        },
        {
          id: "aw-k3",
          rank: 3,
          title: "Giải Ba 🥉",
          winnerName: "Đội Tia Chớp 7A3",
          className: "7A3",
          metric: "Hạng 3 chung cuộc",
          note: "Đội hình đồng đều, quyết tâm cao"
        },
        {
          id: "aw-k4",
          rank: 4,
          title: "Giải Cổ Vũ Sôi Nổi Nhất 🎖️",
          winnerName: "Tập thể Lớp 6A1",
          className: "6A1",
          metric: "100% sĩ số cổ vũ",
          note: "Băng rôn sáng tạo, cổ vũ văn minh cho mọi đội bạn"
        }
      ],
      createdAt: now - 800000,
      updatedAt: now - 800000
    }
  ];

  const registrations: (RegistrationRecord & { pin: string })[] = [
    // 1. Phát thanh học đường (6/10)
    {
      id: "reg-pt-1",
      eventId: "ev-phatthanh-12",
      ownerId: tThao.uid,
      studentName: "Nguyễn Ngọc Minh Châu",
      normalizedName: "nguyễn ngọc minh châu",
      grade: 8,
      className: "8A1",
      teamName: "",
      teamMembers: "",
      note: "Đăng ký dẫn chuyên mục Quà tặng âm nhạc",
      status: "CONFIRMED",
      attended: false,
      contactPhone: "0903111222",
      pin: "1234",
      createdAt: now - 95000
    },
    {
      id: "reg-pt-2",
      eventId: "ev-phatthanh-12",
      ownerId: tThao.uid,
      studentName: "Trần Quốc Bảo",
      normalizedName: "trần quốc bảo",
      grade: 9,
      className: "9A2",
      teamName: "",
      teamMembers: "",
      note: "Đọc bài viết tri ân thầy cô",
      status: "CONFIRMED",
      attended: false,
      contactPhone: "0903111223",
      pin: "1234",
      createdAt: now - 94000
    },
    {
      id: "reg-pt-3",
      eventId: "ev-phatthanh-12",
      ownerId: tThao.uid,
      studentName: "Lê Phương Nhi",
      normalizedName: "lê phương nhi",
      grade: 7,
      className: "7A3",
      teamName: "",
      teamMembers: "",
      note: "Chuyên mục Mẹo ôn thi học kỳ 1",
      status: "CONFIRMED",
      attended: false,
      contactPhone: "0903111224",
      pin: "1234",
      createdAt: now - 93000
    },
    {
      id: "reg-pt-4",
      eventId: "ev-phatthanh-12",
      ownerId: tThao.uid,
      studentName: "Phạm Hoàng Long",
      normalizedName: "phạm hoàng long",
      grade: 6,
      className: "6A2",
      teamName: "",
      teamMembers: "",
      note: "Kể chuyện vui giờ ra chơi",
      status: "CONFIRMED",
      attended: false,
      contactPhone: "0903111225",
      pin: "1234",
      createdAt: now - 92000
    },
    {
      id: "reg-pt-5",
      eventId: "ev-phatthanh-12",
      ownerId: tThao.uid,
      studentName: "Đặng Thảo Vy",
      normalizedName: "đặng thảo vy",
      grade: 8,
      className: "8A4",
      teamName: "",
      teamMembers: "",
      note: "",
      status: "CONFIRMED",
      attended: false,
      contactPhone: "0903111226",
      pin: "1234",
      createdAt: now - 91000
    },
    {
      id: "reg-pt-6",
      eventId: "ev-phatthanh-12",
      ownerId: tThao.uid,
      studentName: "Vũ Minh Khôi",
      normalizedName: "vũ minh khôi",
      grade: 7,
      className: "7A1",
      teamName: "",
      teamMembers: "",
      note: "Hỗ trợ kỹ thuật chỉnh nhạc",
      status: "CONFIRMED",
      attended: false,
      contactPhone: "0903111227",
      pin: "1234",
      createdAt: now - 90500
    },

    // 2. Giải Cờ Vua (5/6)
    {
      id: "reg-1",
      eventId: "ev-covua-2026",
      ownerId: tHuong.uid,
      studentName: "Nguyễn Minh Khôi",
      normalizedName: "nguyễn minh khôi",
      grade: 7,
      className: "7A2",
      teamName: "",
      teamMembers: "",
      note: "Đã có bàn cờ cá nhân",
      status: "CONFIRMED",
      attended: false,
      contactPhone: "0903112233",
      pin: "1234",
      createdAt: now - 90000
    },
    {
      id: "reg-2",
      eventId: "ev-covua-2026",
      ownerId: tHuong.uid,
      studentName: "Trần Bảo Ngọc",
      normalizedName: "trần bảo ngọc",
      grade: 6,
      className: "6A1",
      teamName: "",
      teamMembers: "",
      note: "",
      status: "CONFIRMED",
      attended: false,
      contactPhone: "0912445566",
      pin: "1234",
      createdAt: now - 85000
    },
    {
      id: "reg-3",
      eventId: "ev-covua-2026",
      ownerId: tHuong.uid,
      studentName: "Lê Hoàng Nam",
      normalizedName: "lê hoàng nam",
      grade: 8,
      className: "8A3",
      teamName: "",
      teamMembers: "",
      note: "",
      status: "CONFIRMED",
      attended: false,
      contactPhone: "0988776655",
      pin: "1234",
      createdAt: now - 80000
    },
    {
      id: "reg-4",
      eventId: "ev-covua-2026",
      ownerId: tHuong.uid,
      studentName: "Phạm Gia Hân",
      normalizedName: "phạm gia hân",
      grade: 7,
      className: "7A2",
      teamName: "",
      teamMembers: "",
      note: "",
      status: "CONFIRMED",
      attended: false,
      contactPhone: "0977123123",
      pin: "1234",
      createdAt: now - 75000
    },
    {
      id: "reg-5",
      eventId: "ev-covua-2026",
      ownerId: tHuong.uid,
      studentName: "Vũ Đức Anh",
      normalizedName: "vũ đức anh",
      grade: 9,
      className: "9A1",
      teamName: "",
      teamMembers: "",
      note: "",
      status: "CONFIRMED",
      attended: false,
      contactPhone: "0934556677",
      pin: "1234",
      createdAt: now - 70000
    },

    // 3. Nhảy Flashmob (4/4 + 2 Dự bị)
    {
      id: "reg-21",
      eventId: "ev-flashmob-2026",
      ownerId: tThao.uid,
      studentName: "Đặng Khánh Linh",
      normalizedName: "đặng khánh linh",
      grade: 7,
      className: "7A1",
      teamName: "7A1 Stars",
      teamMembers: "Khánh Linh, Minh Thư, Quốc Bảo, Gia Huy, Thảo Vy, Tuấn Kiệt",
      note: "Nhạc nền gửi cô qua Zalo",
      status: "CONFIRMED",
      attended: false,
      contactPhone: "0909888777",
      pin: "1234",
      createdAt: now - 65000
    },
    {
      id: "reg-22",
      eventId: "ev-flashmob-2026",
      ownerId: tThao.uid,
      studentName: "Hoàng Tuấn Minh",
      normalizedName: "hoàng tuấn minh",
      grade: 8,
      className: "8A2",
      teamName: "8A2 Fire",
      teamMembers: "Tuấn Minh, Hải Đăng, Ngọc Ánh, Phương Nhi, Bảo Châu, Đức Duy",
      note: "",
      status: "CONFIRMED",
      attended: false,
      contactPhone: "0918222333",
      pin: "1234",
      createdAt: now - 60000
    },
    {
      id: "reg-23",
      eventId: "ev-flashmob-2026",
      ownerId: tThao.uid,
      studentName: "Ngô Phương Thảo",
      normalizedName: "ngô phương thảo",
      grade: 9,
      className: "9A4",
      teamName: "9A4 Legends",
      teamMembers: "Phương Thảo, Thanh Trúc, Minh Quân, Hoàng Long, Khánh Ngân, Quang Vinh",
      note: "",
      status: "CONFIRMED",
      attended: false,
      contactPhone: "0982111999",
      pin: "1234",
      createdAt: now - 58000
    },
    {
      id: "reg-24",
      eventId: "ev-flashmob-2026",
      ownerId: tThao.uid,
      studentName: "Bùi Thiên Ân",
      normalizedName: "bùi thiên ân",
      grade: 6,
      className: "6A3",
      teamName: "6A3 Sunshine",
      teamMembers: "Thiên Ân, Minh Châu, Tuấn Anh, Gia Bảo, Hồng Ngọc, Yến Nhi",
      note: "",
      status: "CONFIRMED",
      attended: false,
      contactPhone: "0945667788",
      pin: "1234",
      createdAt: now - 55000
    },
    {
      id: "reg-25",
      eventId: "ev-flashmob-2026",
      ownerId: tThao.uid,
      studentName: "Lý Gia Hưng",
      normalizedName: "lý gia hưng",
      grade: 7,
      className: "7A4",
      teamName: "7A4 Energy",
      teamMembers: "Gia Hưng, Anh Tuấn, Bảo Trâm, Mai Anh, Quốc Khánh, Thanh Phong",
      note: "Đăng ký dự bị ưu tiên 1",
      status: "WAITLIST",
      attended: false,
      contactPhone: "0966554433",
      pin: "1234",
      createdAt: now - 52000
    },
    {
      id: "reg-26",
      eventId: "ev-flashmob-2026",
      ownerId: tThao.uid,
      studentName: "Phan Mai Phương",
      normalizedName: "phan mai phương",
      grade: 8,
      className: "8A3",
      teamName: "8A3 Wave",
      teamMembers: "Mai Phương, Gia Hân, Minh Trí, Quốc Đạt, Hải Yến, Nam Khánh",
      note: "Đăng ký dự bị ưu tiên 2",
      status: "WAITLIST",
      attended: false,
      contactPhone: "0966554499",
      pin: "1234",
      createdAt: now - 50000
    },

    // 4. Bóng rổ 3x3 (4/8)
    {
      id: "reg-br-1",
      eventId: "ev-bongro-3x3",
      ownerId: tHuong.uid,
      studentName: "Đinh Hải Đăng",
      normalizedName: "đinh hải đăng",
      grade: 9,
      className: "9A1",
      teamName: "9A1 Dunkers",
      teamMembers: "Hải Đăng, Minh Nhật, Quốc Việt, Tuấn Anh",
      note: "Áo thi đấu màu xanh",
      status: "CONFIRMED",
      attended: false,
      contactPhone: "0913222111",
      pin: "1234",
      createdAt: now - 49000
    },
    {
      id: "reg-br-2",
      eventId: "ev-bongro-3x3",
      ownerId: tHuong.uid,
      studentName: "Trương Gia Huy",
      normalizedName: "trương gia huy",
      grade: 8,
      className: "8A2",
      teamName: "8A2 Warriors",
      teamMembers: "Gia Huy, Hoàng Bách, Minh Quân, Đức Minh",
      note: "",
      status: "CONFIRMED",
      attended: false,
      contactPhone: "0913222112",
      pin: "1234",
      createdAt: now - 48500
    },
    {
      id: "reg-br-3",
      eventId: "ev-bongro-3x3",
      ownerId: tHuong.uid,
      studentName: "Lương Tuấn Kiệt",
      normalizedName: "lương tuấn kiệt",
      grade: 9,
      className: "9A3",
      teamName: "9A3 Rockets",
      teamMembers: "Tuấn Kiệt, Anh Khoa, Bảo Nam, Quang Huy",
      note: "",
      status: "CONFIRMED",
      attended: false,
      contactPhone: "0913222113",
      pin: "1234",
      createdAt: now - 48000
    },
    {
      id: "reg-br-4",
      eventId: "ev-bongro-3x3",
      ownerId: tHuong.uid,
      studentName: "Hồ Minh Triết",
      normalizedName: "hồ minh triết",
      grade: 8,
      className: "8A4",
      teamName: "8A4 Storm",
      teamMembers: "Minh Triết, Quốc Anh, Đình Phong, Gia Phúc",
      note: "",
      status: "CONFIRMED",
      attended: false,
      contactPhone: "0913222114",
      pin: "1234",
      createdAt: now - 47500
    },

    // 5. Tên lửa nước STEM (4/10)
    {
      id: "reg-stem-1",
      eventId: "ev-tenluanuoc-stem",
      ownerId: tDuc.uid,
      studentName: "Trịnh Quốc Khánh",
      normalizedName: "trịnh quốc khánh",
      grade: 8,
      className: "8A1",
      teamName: "Apollo 8A1",
      teamMembers: "Quốc Khánh, Minh Đức, Hải Nam",
      note: "Đã hoàn thiện giàn phóng",
      status: "CONFIRMED",
      attended: false,
      contactPhone: "0905123987",
      pin: "1234",
      createdAt: now - 47000
    },
    {
      id: "reg-stem-2",
      eventId: "ev-tenluanuoc-stem",
      ownerId: tDuc.uid,
      studentName: "Đỗ Hà My",
      normalizedName: "đỗ hà my",
      grade: 9,
      className: "9A2",
      teamName: "Falcon 9A2",
      teamMembers: "Hà My, Thanh Tùng, Quốc Việt, Lan Anh",
      note: "",
      status: "CONFIRMED",
      attended: false,
      contactPhone: "0919334455",
      pin: "1234",
      createdAt: now - 46500
    },
    {
      id: "reg-stem-3",
      eventId: "ev-tenluanuoc-stem",
      ownerId: tDuc.uid,
      studentName: "Mai Gia Bảo",
      normalizedName: "mai gia bảo",
      grade: 7,
      className: "7A5",
      teamName: "Khám Phá 7A5",
      teamMembers: "Gia Bảo, Minh Khang, Tuấn Đạt",
      note: "",
      status: "CONFIRMED",
      attended: false,
      contactPhone: "0919334466",
      pin: "1234",
      createdAt: now - 46000
    },
    {
      id: "reg-stem-4",
      eventId: "ev-tenluanuoc-stem",
      ownerId: tDuc.uid,
      studentName: "Nguyễn Minh Thư",
      normalizedName: "nguyễn minh thư",
      grade: 6,
      className: "6A2",
      teamName: "Sao Khuê 6A2",
      teamMembers: "Minh Thư, Bảo Ngọc, Quỳnh Chi",
      note: "Nhờ thầy hướng dẫn thêm phần cánh định hướng",
      status: "CONFIRMED",
      attended: false,
      contactPhone: "0919334477",
      pin: "1234",
      createdAt: now - 45500
    },

    // 6. Góc Xanh Giờ Ra Chơi (CLOSED - 5 bạn để Điểm danh)
    {
      id: "reg-31",
      eventId: "ev-chunhatxanh-2026",
      ownerId: tThao.uid,
      studentName: "Nguyễn Ngọc Diệp",
      normalizedName: "nguyễn ngọc diệp",
      grade: 8,
      className: "8A1",
      teamName: "",
      teamMembers: "",
      note: "Phụ trách bàn cân giấy",
      status: "CONFIRMED",
      attended: true,
      contactPhone: "0901234567",
      pin: "1234",
      createdAt: now - 45000
    },
    {
      id: "reg-32",
      eventId: "ev-chunhatxanh-2026",
      ownerId: tThao.uid,
      studentName: "Lê Minh Quân",
      normalizedName: "lê minh quân",
      grade: 9,
      className: "9A3",
      teamName: "",
      teamMembers: "",
      note: "",
      status: "CONFIRMED",
      attended: true,
      contactPhone: "0912345678",
      pin: "1234",
      createdAt: now - 40000
    },
    {
      id: "reg-33",
      eventId: "ev-chunhatxanh-2026",
      ownerId: tThao.uid,
      studentName: "Trần Thảo Nguyên",
      normalizedName: "trần thảo nguyên",
      grade: 6,
      className: "6A2",
      teamName: "",
      teamMembers: "",
      note: "Trao chậu sen đá cho các lớp",
      status: "CONFIRMED",
      attended: true,
      contactPhone: "0987654321",
      pin: "1234",
      createdAt: now - 38000
    },
    {
      id: "reg-34",
      eventId: "ev-chunhatxanh-2026",
      ownerId: tThao.uid,
      studentName: "Võ Gia Bảo",
      normalizedName: "võ gia bảo",
      grade: 7,
      className: "7A4",
      teamName: "",
      teamMembers: "",
      note: "",
      status: "CONFIRMED",
      attended: false,
      contactPhone: "0987654322",
      pin: "1234",
      createdAt: now - 36000
    },
    {
      id: "reg-35",
      eventId: "ev-chunhatxanh-2026",
      ownerId: tThao.uid,
      studentName: "Đoàn Khánh Ngân",
      normalizedName: "đoàn khánh ngân",
      grade: 9,
      className: "9A1",
      teamName: "",
      teamMembers: "",
      note: "",
      status: "CONFIRMED",
      attended: true,
      contactPhone: "0987654323",
      pin: "1234",
      createdAt: now - 35000
    },

    // 7. English Recess Talk (PUBLISHED - 5 bạn)
    {
      id: "reg-41",
      eventId: "ev-speakup-2026",
      ownerId: tLanAnh.uid,
      studentName: "Nguyễn Hà Anh",
      normalizedName: "nguyễn hà anh",
      grade: 9,
      className: "9A1",
      teamName: "",
      teamMembers: "",
      note: "",
      status: "CONFIRMED",
      attended: true,
      contactPhone: "0902111222",
      pin: "1234",
      createdAt: now - 30000
    },
    {
      id: "reg-42",
      eventId: "ev-speakup-2026",
      ownerId: tLanAnh.uid,
      studentName: "Trần Minh Khang",
      normalizedName: "trần minh khang",
      grade: 8,
      className: "8A2",
      teamName: "",
      teamMembers: "",
      note: "",
      status: "CONFIRMED",
      attended: true,
      contactPhone: "0903222333",
      pin: "1234",
      createdAt: now - 25000
    },
    {
      id: "reg-43",
      eventId: "ev-speakup-2026",
      ownerId: tLanAnh.uid,
      studentName: "Lê Bảo Trân",
      normalizedName: "lê bảo trân",
      grade: 7,
      className: "7A1",
      teamName: "",
      teamMembers: "",
      note: "",
      status: "CONFIRMED",
      attended: true,
      contactPhone: "0904333444",
      pin: "1234",
      createdAt: now - 20000
    },
    {
      id: "reg-44",
      eventId: "ev-speakup-2026",
      ownerId: tLanAnh.uid,
      studentName: "Phạm Tuấn Kiệt",
      normalizedName: "phạm tuấn kiệt",
      grade: 6,
      className: "6A4",
      teamName: "",
      teamMembers: "",
      note: "",
      status: "CONFIRMED",
      attended: true,
      contactPhone: "0905444555",
      pin: "1234",
      createdAt: now - 18000
    },
    {
      id: "reg-45",
      eventId: "ev-speakup-2026",
      ownerId: tLanAnh.uid,
      studentName: "Hoàng Mai Chi",
      normalizedName: "hoàng mai chi",
      grade: 9,
      className: "9A2",
      teamName: "",
      teamMembers: "",
      note: "",
      status: "CONFIRMED",
      attended: true,
      contactPhone: "0905444556",
      pin: "1234",
      createdAt: now - 16000
    },

    // 8. Kéo co liên lớp (PUBLISHED - 4 đội)
    {
      id: "reg-kc-1",
      eventId: "ev-keoco-2026",
      ownerId: tHuong.uid,
      studentName: "Nguyễn Quốc Việt",
      normalizedName: "nguyễn quốc việt",
      grade: 9,
      className: "9A2",
      teamName: "Đội Kéo Co 9A2",
      teamMembers: "10 thành viên đại diện tập thể 9A2",
      note: "",
      status: "CONFIRMED",
      attended: true,
      contactPhone: "0908111221",
      pin: "1234",
      createdAt: now - 15000
    },
    {
      id: "reg-kc-2",
      eventId: "ev-keoco-2026",
      ownerId: tHuong.uid,
      studentName: "Phạm Hải Nam",
      normalizedName: "phạm hải nam",
      grade: 8,
      className: "8A1",
      teamName: "Đội Chiến Binh 8A1",
      teamMembers: "10 thành viên đại diện tập thể 8A1",
      note: "",
      status: "CONFIRMED",
      attended: true,
      contactPhone: "0908111222",
      pin: "1234",
      createdAt: now - 14000
    },
    {
      id: "reg-kc-3",
      eventId: "ev-keoco-2026",
      ownerId: tHuong.uid,
      studentName: "Trần Gia Huy",
      normalizedName: "trần gia huy",
      grade: 7,
      className: "7A3",
      teamName: "Đội Tia Chớp 7A3",
      teamMembers: "10 thành viên đại diện tập thể 7A3",
      note: "",
      status: "CONFIRMED",
      attended: true,
      contactPhone: "0908111223",
      pin: "1234",
      createdAt: now - 13000
    },
    {
      id: "reg-kc-4",
      eventId: "ev-keoco-2026",
      ownerId: tHuong.uid,
      studentName: "Lê Minh Châu",
      normalizedName: "lê minh châu",
      grade: 6,
      className: "6A1",
      teamName: "Tập thể Lớp 6A1",
      teamMembers: "10 thành viên đại diện tập thể 6A1",
      note: "",
      status: "CONFIRMED",
      attended: true,
      contactPhone: "0908111224",
      pin: "1234",
      createdAt: now - 12000
    }
  ];

  const photos: EventPhoto[] = [
    {
      id: "ph-1",
      eventId: "ev-speakup-2026",
      ownerId: tLanAnh.uid,
      dataUrl: makeCommemorativeSvg(
        "#2563eb",
        "#7c3aed",
        "🏆🎤",
        "Trao Giải Nhất English Recess Talk",
        "Bạn Nguyễn Hà Anh (9A1) tỏa sáng tại Vườn Đọc Sách"
      ),
      caption: "Khoảnh khắc trao Giải Nhất cho bạn Nguyễn Hà Anh (9A1)",
      createdAt: now - 10000
    },
    {
      id: "ph-2",
      eventId: "ev-speakup-2026",
      ownerId: tLanAnh.uid,
      dataUrl: makeCommemorativeSvg(
        "#059669",
        "#0284c7",
        "💬✨",
        "Giao Lưu Đố Vui Tiếng Anh Giờ Ra Chơi",
        "Hàng trăm học sinh hào hứng tham gia trả lời câu hỏi"
      ),
      caption: "Không khí giao lưu sôi nổi giờ ra chơi cùng Tổ Ngoại ngữ",
      createdAt: now - 9000
    },
    {
      id: "ph-3",
      eventId: "ev-speakup-2026",
      ownerId: tLanAnh.uid,
      dataUrl: makeCommemorativeSvg(
        "#db2777",
        "#f59e0b",
        "📸🎉",
        "Lưu Niệm Chung Kết",
        "Thầy cô và các thí sinh xuất sắc chụp ảnh kỷ niệm"
      ),
      caption: "Ảnh lưu niệm tập thể thầy cô và các thí sinh đạt giải",
      createdAt: now - 8000
    },
    {
      id: "ph-kc-1",
      eventId: "ev-keoco-2026",
      ownerId: tHuong.uid,
      dataUrl: makeCommemorativeSvg(
        "#059669",
        "#10b981",
        "🪢🔥",
        "Trận Chung Kết Kéo Co Nghẹt Thở",
        "Đội 9A2 và 8A1 so kè từng centimet giữa tiếng reo hò toàn trường"
      ),
      caption: "Trận Chung kết đầy kịch tính giữa lớp 9A2 và lớp 8A1",
      createdAt: now - 7000
    },
    {
      id: "ph-kc-2",
      eventId: "ev-keoco-2026",
      ownerId: tHuong.uid,
      dataUrl: makeCommemorativeSvg(
        "#d97706",
        "#ef4444",
        "🎉🏅",
        "Sân Trường Rực Rỡ Sắc Màu Cổ Vũ",
        "Giải Cổ vũ sôi nổi thuộc về các em học sinh lớp 6A1"
      ),
      caption: "Góc khán đài cổ vũ rực rỡ của tập thể lớp 6A1",
      createdAt: now - 6000
    }
  ];

  return { events, registrations, photos };
}
