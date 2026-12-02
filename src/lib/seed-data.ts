import type {
  EventPhoto,
  RegistrationRecord,
  SchoolEvent,
  SchoolSettings,
  TeacherProfile
} from "@/types/models";

export const DEFAULT_SCHOOL_NAME =
  process.env.NEXT_PUBLIC_SCHOOL_NAME || "Trường THCS Nguyễn Du";

export function getDefaultSchoolSettings(): SchoolSettings {
  return {
    schoolName: DEFAULT_SCHOOL_NAME,
    autoApproveTeachers: true,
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
  }
];

export function buildSeedDataset(ownerOverride?: TeacherProfile): {
  events: SchoolEvent[];
  registrations: (RegistrationRecord & { pin: string })[];
  photos: EventPhoto[];
} {
  const tHuong = ownerOverride || DEMO_TEACHERS[1];
  const tThao = ownerOverride || DEMO_TEACHERS[0];
  const tLanAnh = ownerOverride || DEMO_TEACHERS[2];
  const now = Date.now();

  const events: SchoolEvent[] = [
    {
      id: "ev-covua-2026",
      title: "Giải Cờ Vua Trí Tuệ Mùa Đông 2026",
      category: "SPORTS",
      description:
        "Thi đấu cờ nhanh 15 phút theo hệ Thụy Sĩ 5 ván dành cho học sinh toàn trường. Mỗi lớp cử tối đa 2 kỳ thủ đại diện.",
      eventDate: "07:30 Thứ Bảy, 12/12/2026",
      location: "Hội trường tầng 2",
      deadline: "10/12/2026",
      registrationType: "INDIVIDUAL",
      targetGrades: [6, 7, 8, 9],
      maxSlots: 6,
      maxPerClass: 2,
      allowWaitlist: true,
      status: "OPEN",
      confirmedCount: 5,
      waitlistCount: 0,
      ownerId: tHuong.uid,
      teacherName: tHuong.fullName,
      teacherDept: tHuong.department,
      resultSummary: "",
      results: [],
      createdAt: now - 300000,
      updatedAt: now - 300000
    },
    {
      id: "ev-flashmob-2026",
      title: "Hội Thi Nhảy Flashmob 'Sức Trẻ THCS'",
      category: "ARTS",
      description:
        "Mỗi đội từ 6–12 học sinh, bài nhảy tự chọn dài tối đa 4 phút mang tinh thần năng động tuổi học trò. Mỗi lớp tối đa 1 đội thi.",
      eventDate: "14:00 Chủ Nhật, 20/12/2026",
      location: "Sân chính toàn trường",
      deadline: "16/12/2026",
      registrationType: "TEAM",
      targetGrades: [6, 7, 8, 9],
      maxSlots: 3,
      maxPerClass: 1,
      allowWaitlist: true,
      status: "OPEN",
      confirmedCount: 3,
      waitlistCount: 1,
      ownerId: tThao.uid,
      teacherName: tThao.fullName,
      teacherDept: tThao.department,
      resultSummary: "",
      results: [],
      createdAt: now - 250000,
      updatedAt: now - 250000
    },
    {
      id: "ev-chunhatxanh-2026",
      title: "Ngày Chủ Nhật Xanh: Đổi Giấy Vụn Lấy Sen Đá",
      category: "VOLUNTEER",
      description:
        "Tình nguyện viên hỗ trợ cân phân loại sách báo cũ, hướng dẫn các bạn nhận cây sen đá gây quỹ Kế hoạch nhỏ.",
      eventDate: "07:30 Chủ Nhật, 06/12/2026",
      location: "Sảnh truyền thống",
      deadline: "04/12/2026",
      registrationType: "INDIVIDUAL",
      targetGrades: [6, 7, 8, 9],
      maxSlots: 15,
      maxPerClass: null,
      allowWaitlist: false,
      status: "CLOSED",
      confirmedCount: 3,
      waitlistCount: 0,
      ownerId: tThao.uid,
      teacherName: tThao.fullName,
      teacherDept: tThao.department,
      resultSummary: "",
      results: [],
      createdAt: now - 200000,
      updatedAt: now - 200000
    },
    {
      id: "ev-speakup-2026",
      title: "Cuộc Thi Hùng Biện Tiếng Anh 'Speak Up 2026'",
      category: "STEM",
      description:
        "Thử thách thuyết trình 5 phút bằng Tiếng Anh về chủ đề 'Trường học Hạnh phúc & Công nghệ Xanh' kèm hỏi đáp cùng Ban giám khảo.",
      eventDate: "08:00 Chủ Nhật, 29/11/2026",
      location: "Hội trường lớn",
      deadline: "25/11/2026",
      registrationType: "INDIVIDUAL",
      targetGrades: [6, 7, 8, 9],
      maxSlots: 16,
      maxPerClass: 2,
      allowWaitlist: true,
      status: "PUBLISHED",
      confirmedCount: 4,
      waitlistCount: 0,
      ownerId: tLanAnh.uid,
      teacherName: tLanAnh.fullName,
      teacherDept: tLanAnh.department,
      resultSummary:
        "Cô rất tự hào về sự tự tin của các thí sinh vòng Chung kết! Giấy chứng nhận và phần quà sẽ được trao dưới cờ sáng Thứ Hai tuần tới.",
      results: [
        {
          id: "aw-1",
          rank: 1,
          title: "Giải Nhất 🥇",
          winnerName: "Nguyễn Hà Anh",
          className: "9A1",
          metric: "9.6 / 10 điểm",
          note: "Phát âm tự nhiên, phản biện xuất sắc"
        },
        {
          id: "aw-2",
          rank: 2,
          title: "Giải Nhì 🥈",
          winnerName: "Trần Minh Khang",
          className: "8A2",
          metric: "9.2 / 10 điểm",
          note: "Slide sáng tạo, phong thái tự tin"
        },
        {
          id: "aw-3",
          rank: 3,
          title: "Giải Ba 🥉",
          winnerName: "Lê Bảo Trân",
          className: "7A1",
          metric: "8.9 / 10 điểm",
          note: "Ý tưởng thực tế, truyền cảm hứng"
        },
        {
          id: "aw-4",
          rank: 4,
          title: "Thí sinh nhỏ tuổi ấn tượng 🎖️",
          winnerName: "Phạm Tuấn Kiệt",
          className: "6A4",
          metric: "8.6 / 10 điểm",
          note: "Bản lĩnh sân khấu tuyệt vời dù mới lớp 6"
        }
      ],
      createdAt: now - 150000,
      updatedAt: now - 150000
    }
  ];

  const registrations: (RegistrationRecord & { pin: string })[] = [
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
      createdAt: now - 55000
    },
    {
      id: "reg-24",
      eventId: "ev-flashmob-2026",
      ownerId: tThao.uid,
      studentName: "Lý Gia Hưng",
      normalizedName: "lý gia hưng",
      grade: 7,
      className: "7A4",
      teamName: "7A4 Energy",
      teamMembers: "Gia Hưng, Anh Tuấn, Bảo Trâm, Mai Anh, Quốc Khánh, Thanh Phong",
      note: "Xin đăng ký dự bị",
      status: "WAITLIST",
      attended: false,
      contactPhone: "0966554433",
      pin: "1234",
      createdAt: now - 50000
    },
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
      note: "Em đến sớm 15 phút",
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
      note: "",
      status: "CONFIRMED",
      attended: false,
      contactPhone: "0987654321",
      pin: "1234",
      createdAt: now - 35000
    },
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
      createdAt: now - 15000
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
        "Trao Giải Nhất Chung Cuộc",
        "Bạn Nguyễn Hà Anh (9A1) tỏa sáng trên sân khấu Speak Up 2026"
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
        "Phần Hỏi Đáp Cùng Giám Khảo",
        "Các thí sinh tự tin phản biện bằng Tiếng Anh"
      ),
      caption: "Phần giao lưu hỏi đáp sôi nổi cùng Ban giám khảo",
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
        "Lưu Niệm Vòng Chung Kết",
        "Thầy cô Tổ Ngoại ngữ chụp ảnh kỷ niệm cùng các thí sinh"
      ),
      caption: "Ảnh lưu niệm tập thể thầy cô và các thí sinh đạt giải",
      createdAt: now - 8000
    }
  ];

  return { events, registrations, photos };
}
