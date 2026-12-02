"use client";

import { useState } from "react";
import { KeyRound, ShieldCheck, Sparkles, UserPlus } from "lucide-react";
import { isFirebaseConfigured } from "@/lib/firebase";
import {
  demoQuickLogin,
  registerTeacherAccount,
  signInTeacher
} from "@/lib/data-service";
import { DEMO_TEACHERS } from "@/lib/seed-data";

export default function AdminAuthPanel() {
  const [mode, setMode] = useState<"LOGIN" | "REGISTER">("LOGIN");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [department, setDepartment] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
          : "Đăng nhập thất bại. Vui lòng kiểm tra lại thông tin."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md space-y-5 pt-6">
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="bg-gradient-to-r from-violet-700 to-purple-600 p-6 text-white">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-bold">
            👩‍🏫 Dành cho Giáo viên & Tổng phụ trách
          </div>
          <h1 className="mt-2 text-2xl font-extrabold">
            Cổng Quản Lý Hoạt Động
          </h1>
          <p className="mt-1 text-xs text-violet-100 sm:text-sm">
            Mỗi thầy cô đăng nhập tài khoản riêng để tạo và quản lý danh sách,
            điểm danh, công bố giải thưởng cho hoạt động của mình.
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
            className={`flex items-center justify-center gap-1.5 py-3.5 border-b-2 transition ${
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
              setMode("REGISTER");
              setError(null);
            }}
            className={`flex items-center justify-center gap-1.5 py-3.5 border-b-2 transition ${
              mode === "REGISTER"
                ? "border-violet-600 bg-white text-violet-700"
                : "border-transparent text-slate-500"
            }`}
          >
            <UserPlus className="h-4 w-4" /> Tạo tài khoản Giáo viên
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800">
              {error}
            </div>
          )}

          {mode === "REGISTER" && (
            <>
              <div className="rounded-xl border border-violet-200 bg-violet-50/70 p-3 text-xs text-violet-900">
                <ShieldCheck className="mr-1 inline h-4 w-4 text-violet-600" />
                Tài khoản đầu tiên đăng ký trên hệ thống mới sẽ tự động nhận
                quyền <strong>Super Admin</strong> (cấu hình lớp học toàn
                trường).
              </div>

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
                  placeholder="VD: GV Thể chất / Tổ Ngoại ngữ"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-violet-600"
                />
              </div>
            </>
          )}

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
              Mật khẩu (tối thiểu 6 ký tự) *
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
              ? "Đang xử lý..."
              : mode === "LOGIN"
              ? "Đăng nhập Cổng Thầy Cô"
              : "Tạo tài khoản & Đăng nhập"}
          </button>
        </form>
      </div>

      {/* Quick Demo Switcher when running without Firebase .env.local */}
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
