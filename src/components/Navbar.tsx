"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { School, ShieldCheck, Sparkles, UserCheck } from "lucide-react";
import { isFirebaseConfigured } from "@/lib/firebase";
import {
  subscribeAuthTeacher,
  subscribeSchoolSettings
} from "@/lib/data-service";
import { DEFAULT_SCHOOL_NAME } from "@/lib/seed-data";
import type { TeacherProfile } from "@/types/models";

export default function Navbar() {
  const pathname = usePathname();
  const [schoolName, setSchoolName] = useState(DEFAULT_SCHOOL_NAME);
  const [teacher, setTeacher] = useState<TeacherProfile | null>(null);

  useEffect(() => {
    const unsubSchool = subscribeSchoolSettings((s) => {
      if (s?.schoolName) setSchoolName(s.schoolName);
    });
    const unsubAuth = subscribeAuthTeacher((t) => {
      setTeacher(t);
    });
    return () => {
      unsubSchool();
      unsubAuth();
    };
  }, []);

  const isAdminRoute = pathname?.startsWith("/admin");

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="flex items-center gap-3 group">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-sky-500 text-white shadow-sm transition group-hover:scale-105">
            <School className="h-5 w-5" />
          </div>
          <div>
            <div className="text-base font-extrabold tracking-tight text-slate-900 sm:text-lg">
              Cổng Hoạt Động · {schoolName}
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span>Ngoại khóa Khối 6 – 9</span>
              <span>·</span>
              {isFirebaseConfigured ? (
                <span className="inline-flex items-center gap-1 font-semibold text-emerald-600">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                  Firebase Real-time
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
                  <Sparkles className="h-3 w-3" />
                  Chế độ Demo Real-time
                </span>
              )}
            </div>
          </div>
        </Link>

        <nav className="flex items-center gap-2">
          <Link
            href="/"
            className={`rounded-full px-3.5 py-2 text-xs font-bold transition sm:text-sm ${
              !isAdminRoute
                ? "bg-blue-600 text-white shadow-sm"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            🎒 Bảng tin Học sinh
          </Link>

          <Link
            href="/admin"
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition sm:text-sm ${
              isAdminRoute
                ? "bg-violet-600 text-white shadow-sm"
                : "bg-violet-50 text-violet-700 border border-violet-200 hover:bg-violet-100"
            }`}
          >
            {teacher ? (
              <>
                {teacher.role === "SUPER_ADMIN" ? (
                  <ShieldCheck className="h-4 w-4" />
                ) : (
                  <UserCheck className="h-4 w-4" />
                )}
                <span className="max-w-[140px] truncate">{teacher.fullName}</span>
              </>
            ) : (
              <span>👩‍🏫 Cổng Thầy Cô</span>
            )}
          </Link>
        </nav>
      </div>
    </header>
  );
}
