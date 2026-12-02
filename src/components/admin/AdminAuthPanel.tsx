"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  Lock,
  MailCheck,
  ShieldCheck,
  Sparkles
} from "lucide-react";
import { isFirebaseConfigured } from "@/lib/firebase";
import {
  checkIsFirstTimeSetup,
  demoQuickLogin,
  lookupAllowedEmail,
  registerTeacherAccount,
  signInTeacher
} from "@/lib/data-service";
import { DEMO_TEACHERS } from "@/lib/seed-data";
import type { AllowedTeacherEmail } from "@/types/models";

export default function AdminAuthPanel() {
  const [mode, setMode] = useState<"LOGIN" | "ACTIVATE">("LOGIN");
  const [isFirstSetup, setIsFirstSetup] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [department, setDepartment] = useState("");

  // Whitelist verification step in ACTIVATE mode
  const [verifiedWhitelist, setVerifiedWhitelist] =
    useState<AllowedTeacherEmail | null>(null);
  const [checkingEmail, setCheckingEmail] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    checkIsFirstTimeSetup().then((first) => {
      setIsFirstSetup(first);
      if (first) setMode("ACTIVATE");
    });
  }, []);

  async function handleCheckWhitelist(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setCheckingEmail(true);
    try {
      const found = await lookupAllowedEmail(email);
      if (!found) {
        setVerifiedWhitelist(null);
        setError(
          "⛔ Email này không nằm trong Danh sách Giáo viên được cấp quyền của nhà trường! Nếu thầy/cô là giáo viên mới, vui lòng nhờ Super Admin thêm email vào danh sách trước."
        );
      } else {
        setVerifiedWhitelist(found);
        setFullName(found.fullName);
        setDepartment(found.department);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Không thể kiểm tra email."
      );
    } finally {
      setCheckingEmail(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === "LOGIN") {
        await signInTeacher(email, password);
      } else {
        await registerTeacherAccount({
          email,
          password,
          fullName,
          department
        });
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Thao tác thất bại. Vui lòng kiểm tra lại thông tin."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md space-y-5 pt-6">
      {/* Student Redirect Callout */}
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-blue-200 bg-blue-50 px-4 py-3 text-xs text-blue-900">
        <span>
          🎒 <strong>Dành cho Học sinh:</strong> Các em đăng ký hoạt động trực
          tiếp không cần tài khoản!
        </span>
        <Link
          href="/"
          className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-blue-600 px-3 py-1.5 font-bold text-white hover:bg-blue-700"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Trang chủ
        </Link>
      </div>

      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="bg-violet-700 bg-gradient-to-r from-violet-700 to-purple-600 p-6 text-white">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-bold">
            <Lock className="h-3.5 w-3.5" /> Cổng Nội Bộ Giáo Viên
          </div>
          <h1 className="mt-2 text-2xl font-extrabold">
            Đăng Nhập Quản Lý Hoạt Động
          </h1>
          <p className="mt-1 text-xs text-violet-100 sm:text-sm">
            Chỉ những tài khoản Email nằm trong danh sách giáo viên do Nhà
            trường cấp quyền mới có thể đăng nhập.
          </p>
        </div>

        {/* Mode Switch */}
        <div className="grid grid-cols-2 border-b border-slate-200 bg-slate-50 text-xs font-extrabold">
          <button
            type="button"
            onClick={() => {
              setMode("LOGIN");
              setError(null);
            }}
            className={`flex items-center justify-center gap-1.5 border-b-2 py-3.5 transition ${
              mode === "LOGIN"
                ? "border-violet-600 bg-white text-violet-700"
                : "border-transparent text-slate-500"
            }`}
          >
            <KeyRound className="h-4 w-4" /> Đăng nhập
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("ACTIVATE");
              setError(null);
            }}
            className={`flex items-center justify-center gap-1.5 border-b-2 py-3.5 transition ${
              mode === "ACTIVATE"
                ? "border-violet-600 bg-white text-violet-700"
                : "border-transparent text-slate-500"
            }`}
          >
            <MailCheck className="h-4 w-4" />
            {isFirstSetup ? "Khởi tạo Super Admin" : "Kích hoạt Email được cấp"}
          </button>
        </div>

        <div className="p-6 space-y-4">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800">
              {error}
            </div>
          )}

          {/* TAB 1: LOGIN */}
          {mode === "LOGIN" && (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Email giáo viên *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="giaovien@thcs.edu.vn"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-violet-600"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Mật khẩu *
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-violet-600"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-2xl bg-violet-600 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-violet-700 disabled:opacity-50"
              >
                {loading ? "Đang đăng nhập..." : "Đăng nhập Cổng Giáo Viên"}
              </button>
            </form>
          )}

          {/* TAB 2: WHITELIST ACTIVATION (OR FIRST-TIME SUPER ADMIN SETUP) */}
          {mode === "ACTIVATE" && !isFirstSetup && !verifiedWhitelist && (
            <form onSubmit={handleCheckWhitelist} className="space-y-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
                Nhập Email giáo viên đã được <strong>Super Admin</strong> nhà
                trường thêm vào danh sách cấp quyền để đặt mật khẩu đăng nhập
                lần đầu.
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Email được nhà trường cấp quyền *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="VD: maihuong@gmail.com"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-violet-600"
                />
              </div>

              <button
                type="submit"
                disabled={checkingEmail}
                className="w-full rounded-2xl bg-violet-600 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-violet-700 disabled:opacity-50"
              >
                {checkingEmail
                  ? "Đang kiểm tra danh sách..."
                  : "Kiểm tra quyền Email"}
              </button>
            </form>
          )}

          {mode === "ACTIVATE" && (isFirstSetup || verifiedWhitelist) && (
            <form onSubmit={handleSubmit} className="space-y-4">
              {isFirstSetup ? (
                <div className="rounded-xl border border-violet-200 bg-violet-50 p-3 text-xs text-violet-900">
                  <ShieldCheck className="mr-1 inline h-4 w-4 text-violet-600" />
                  Thiết lập lần đầu: Tài khoản này sẽ nhận quyền{" "}
                  <strong>Super Admin</strong> (Quản lý danh sách Email giáo
                  viên & lớp học toàn trường).
                </div>
              ) : (
                <div className="flex items-start justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                  <div>
                    <div className="flex items-center gap-1 font-extrabold text-emerald-800">
                      <CheckCircle2 className="h-4 w-4" /> Email hợp lệ trong
                      danh sách trường!
                    </div>
                    <div className="mt-0.5">
                      {verifiedWhitelist?.email} · Quyền:{" "}
                      <strong>
                        {verifiedWhitelist?.role === "SUPER_ADMIN"
                          ? "Super Admin"
                          : "Giáo viên"}
                      </strong>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setVerifiedWhitelist(null);
                      setPassword("");
                    }}
                    className="font-bold text-emerald-700 underline"
                  >
                    Đổi email
                  </button>
                </div>
              )}

              {isFirstSetup && (
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Email Quản trị viên *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@thcs.edu.vn"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-violet-600"
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Họ và tên Thầy / Cô *
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="VD: Cô Nguyễn Mai Hương"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-violet-600"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Tổ bộ môn / Chức vụ *
                </label>
                <input
                  type="text"
                  required
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="VD: GV Thể chất / Tổng phụ trách"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-violet-600"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Đặt mật khẩu đăng nhập (tối thiểu 6 ký tự) *
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-violet-600"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-2xl bg-violet-600 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-violet-700 disabled:opacity-50"
              >
                {loading
                  ? "Đang kích hoạt..."
                  : "Hoàn tất kích hoạt & Đăng nhập"}
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Quick Demo Switcher ONLY when running locally without Firebase */}
      {!isFirebaseConfigured && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 space-y-2.5">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-amber-900">
            <Sparkles className="h-4 w-4 text-amber-600" />
            Đăng nhập nhanh 1 chạm (Chế độ chạy thử Local):
          </div>
          <div className="grid grid-cols-1 gap-2">
            {DEMO_TEACHERS.map((t) => (
              <button
                key={t.uid}
                type="button"
                onClick={() => demoQuickLogin(t.uid)}
                className="flex items-center justify-between rounded-xl border border-amber-200 bg-white px-3.5 py-2.5 text-left text-xs font-bold text-slate-800 shadow-sm transition hover:border-violet-400 hover:bg-violet-50"
              >
                <span>
                  {t.role === "SUPER_ADMIN" ? "⭐ " : "👩‍🏫 "}
                  {t.fullName} ({t.department})
                </span>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] text-slate-600">
                  {t.role === "SUPER_ADMIN" ? "Super Admin" : "Giáo viên"}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
