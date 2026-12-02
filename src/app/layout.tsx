import type { Metadata } from "next";
import "./globals.css";
import Navbar from "@/components/Navbar";
import { DEFAULT_SCHOOL_NAME } from "@/lib/seed-data";

export const metadata: Metadata = {
  title: `Cổng Hoạt Động Ngoại Khóa - ${DEFAULT_SCHOOL_NAME}`,
  description:
    "Website đăng ký tham gia các hoạt động ngoại khóa, thể thao, văn nghệ, STEM và xem kết quả vinh danh dành cho học sinh cấp 2 toàn trường.",
  openGraph: {
    title: `Cổng Hoạt Động Ngoại Khóa - ${DEFAULT_SCHOOL_NAME}`,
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
            Cổng Hoạt Động Ngoại Khóa Toàn Trường THCS · Cập nhật sĩ số Real-time · Tối ưu cho điện thoại & Zalo
          </div>
        </footer>
      </body>
    </html>
  );
}
