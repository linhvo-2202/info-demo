import type { EventCategory, EventStatus, RegistrationRecord, SchoolEvent } from "@/types/models";

export const CATEGORY_CONFIG: Record<
  EventCategory,
  { label: string; badgeClass: string; bannerGradient: string; emoji: string }
> = {
  SPORTS: {
    label: "Thể thao",
    emoji: "⚽",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
    bannerGradient: "bg-emerald-600 from-emerald-600 to-teal-500"
  },
  ARTS: {
    label: "Văn nghệ - Mỹ thuật",
    emoji: "🎨",
    badgeClass: "bg-pink-50 text-pink-700 border-pink-200",
    bannerGradient: "bg-pink-600 from-pink-600 to-rose-500"
  },
  STEM: {
    label: "Học thuật - STEM",
    emoji: "🔬",
    badgeClass: "bg-blue-50 text-blue-700 border-blue-200",
    bannerGradient: "bg-blue-600 from-blue-600 to-indigo-600"
  },
  VOLUNTEER: {
    label: "Tình nguyện - Đội",
    emoji: "🌱",
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
    bannerGradient: "bg-amber-600 from-amber-600 to-orange-500"
  }
};

export const STATUS_CONFIG: Record<
  EventStatus,
  { label: string; shortLabel: string; badgeClass: string }
> = {
  OPEN: {
    label: "Đang mở đăng ký",
    shortLabel: "Đang mở",
    badgeClass: "bg-emerald-100 text-emerald-800 border-emerald-200"
  },
  CLOSED: {
    label: "Đã khóa sổ / Điểm danh",
    shortLabel: "Khóa sổ",
    badgeClass: "bg-orange-100 text-orange-800 border-orange-200"
  },
  PUBLISHED: {
    label: "Đã công bố kết quả",
    shortLabel: "Có kết quả",
    badgeClass: "bg-yellow-100 text-yellow-800 border-yellow-300"
  }
};

export function normalizeStudentName(name: string): string {
  return name.trim().replace(/\s+/g, " ").toLowerCase();
}

export function formatProperName(name: string): string {
  return name
    .trim()
    .replace(/\s+/g, " ")
    .split(" ")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(" ");
}

/**
 * Nén ảnh ngay trên trình duyệt về WebP/JPEG kích thước gọn nhẹ (~60KB - 120KB)
 * Giúp lưu trữ miễn phí trong gói Firebase Spark (không cần thẻ tín dụng cho Cloud Storage)
 * và tải tức thì trên mạng 4G điện thoại học sinh.
 */
export function compressImageFile(
  file: File,
  maxWidth = 960,
  quality = 0.78
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Không đọc được file ảnh."));
    reader.onload = (ev) => {
      const img = new Image();
      img.onerror = () => reject(new Error("Định dạng ảnh không hợp lệ."));
      img.onload = () => {
        let width = img.width;
        let height = img.height;
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Trình duyệt không hỗ trợ xử lý ảnh."));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        // Ưu tiên WebP, tự động fallback về JPEG nếu trình duyệt cũ
        let dataUrl = canvas.toDataURL("image/webp", quality);
        if (!dataUrl.startsWith("data:image/webp")) {
          dataUrl = canvas.toDataURL("image/jpeg", quality);
        }
        resolve(dataUrl);
      };
      img.src = String(ev.target?.result || "");
    };
    reader.readAsDataURL(file);
  });
}

export function exportRegistrationsToCsv(
  event: SchoolEvent,
  registrations: RegistrationRecord[]
): void {
  const headers = [
    "STT",
    "Họ và tên",
    "Tên đội",
    "Thành viên đội",
    "Khối",
    "Lớp",
    "SĐT Liên hệ",
    "Trạng thái",
    "Điểm danh",
    "Ghi chú",
    "Thời gian đăng ký"
  ];

  const rows = registrations.map((r, idx) => [
    idx + 1,
    r.studentName,
    r.teamName || "",
    r.teamMembers || "",
    r.grade,
    r.className,
    r.contactPhone ? `'${r.contactPhone}` : "",
    r.status === "CONFIRMED" ? "Chính thức" : "Dự bị",
    r.attended ? "Có mặt" : "Chưa điểm danh",
    r.note || "",
    new Date(r.createdAt).toLocaleString("vi-VN")
  ]);

  const csvContent =
    "\uFEFF" +
    [headers, ...rows]
      .map((row) =>
        row.map((cell) => `"${String(cell ?? "").replace(/"/g, '""')}"`).join(",")
      )
      .join("\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `danh-sach-${event.id}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}
