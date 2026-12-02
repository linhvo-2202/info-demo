import type { Metadata } from "next";
import "./globals.css";
import Navbar from "@/components/Navbar";
import { DEFAULT_PORTAL_NAME, DEFAULT_SCHOOL_NAME } from "@/lib/seed-data";

export const metadata: Metadata = {
  title: `${DEFAULT_PORTAL_NAME} - ${DEFAULT_SCHOOL_NAME}`,
  description:
    "Tiếng nói giờ ra chơi - Không gian đăng ký tham gia các hoạt động ngoại khóa, thể thao, văn nghệ, STEM và vinh danh thành tích dành cho học sinh cấp 2 toàn trường.",
  openGraph: {
    title: `${DEFAULT_PORTAL_NAME} - ${DEFAULT_SCHOOL_NAME}`,
    description:
      "Đăng ký tham gia hoạt động trong 30 giây, cập nhật số lượng trực tiếp và xem bảng vàng thành tích!",
    type: "website"
  }
};

export default function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi">
      <body className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-1 pb-16">{children}</main>
        <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-500">
          <div className="mx-auto max-w-6xl px-4">
            Tiếng nói giờ ra chơi · Hoạt động Học sinh THCS (Khối 6 – 9) · Cập nhật sĩ số Real-time
          </div>
        </footer>
      </body>
    </html>
  );
}
