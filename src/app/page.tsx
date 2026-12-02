"use client";

import { useEffect, useMemo, useState } from "react";
import { Search, Sparkles } from "lucide-react";
import EventCard from "@/components/EventCard";
import { isFirebaseConfigured } from "@/lib/firebase";
import {
  canTeacherManageEvent,
  subscribeAuthTeacher,
  subscribeEvents,
  subscribeSchoolSettings
} from "@/lib/data-service";
import { getDefaultSchoolSettings } from "@/lib/seed-data";
import type {
  EventCategory,
  EventStatus,
  SchoolEvent,
  SchoolSettings,
  TeacherProfile
} from "@/types/models";

export default function HomePage() {
  const [events, setEvents] = useState<SchoolEvent[]>([]);
  const [settings, setSettings] = useState<SchoolSettings>(
    getDefaultSchoolSettings()
  );
  const [teacher, setTeacher] = useState<TeacherProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const [statusFilter, setStatusFilter] = useState<"ALL" | EventStatus>("ALL");
  const [gradeFilter, setGradeFilter] = useState<string>("ALL");
  const [categoryFilter, setCategoryFilter] = useState<"ALL" | EventCategory>(
    "ALL"
  );
  const [search, setSearch] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 6000);
    const unsubEv = subscribeEvents((list) => {
      setEvents(list);
      setLoading(false);
    });
    const unsubSet = subscribeSchoolSettings(setSettings);
    const unsubAuth = subscribeAuthTeacher((t) => setTeacher(t));
    return () => {
      clearTimeout(timer);
      unsubEv();
      unsubSet();
      unsubAuth();
    };
  }, []);

  const stats = useMemo(() => {
    const openEvents = events.filter((e) => e.status === "OPEN").length;
    const publishedEvents = events.filter(
      (e) => e.status === "PUBLISHED"
    ).length;
    const totalRegistrations = events.reduce(
      (sum, e) => sum + (e.confirmedCount || 0) + (e.waitlistCount || 0),
      0
    );
    const totalClasses = Object.values(settings.grades || {}).reduce(
      (s, arr) => s + arr.length,
      0
    );
    return { openEvents, publishedEvents, totalRegistrations, totalClasses };
  }, [events, settings]);

  const filteredEvents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return events.filter((ev) => {
      if (statusFilter !== "ALL" && ev.status !== statusFilter) return false;
      if (categoryFilter !== "ALL" && ev.category !== categoryFilter)
        return false;
      if (
        gradeFilter !== "ALL" &&
        !ev.targetGrades.includes(Number(gradeFilter))
      )
        return false;
      if (
        q &&
        !ev.title.toLowerCase().includes(q) &&
        !ev.description.toLowerCase().includes(q) &&
        !ev.teacherName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [events, statusFilter, categoryFilter, gradeFilter, search]);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 pt-6">
      {/* Notice when Firebase env vars are not yet filled */}
      {!isFirebaseConfigured && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 shrink-0 text-amber-600" />
            <span>
              <strong>Chế độ chạy thử Real-time (Local):</strong> Bạn có thể mở 2
              tab trình duyệt song song để thấy số lượng đăng ký nhảy trực tiếp!
              Khi sẵn sàng lên mạng thật, chỉ cần điền khóa Firebase vào{" "}
              <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono">
                .env.local
              </code>
              .
            </span>
          </div>
        </div>
      )}

      {/* Hero Section */}
      <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-blue-700 via-blue-600 to-sky-500 p-6 text-white shadow-md sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="space-y-2 max-w-xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold backdrop-blur-sm">
              ✨ {settings.portalName || "Tiếng nói giờ ra chơi"}
              {settings.schoolName ? ` · ${settings.schoolName}` : ""}
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              Sôi nổi giờ ra chơi – Tự tin tỏa sáng!
            </h1>
            <p className="text-sm text-blue-100 sm:text-base">
              Chọn hoạt động yêu thích, điền form đăng ký tự do chỉ trong 30
              giây (không cần tài khoản), theo dõi số lượng trực tiếp và xem
              bảng vàng vinh danh của toàn trường.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:min-w-[420px]">
            <div className="rounded-2xl border border-white/20 bg-white/15 p-3.5 text-center backdrop-blur-sm">
              <div className="text-2xl font-extrabold tabular-nums">
                {stats.openEvents}
              </div>
              <div className="mt-0.5 text-xs text-blue-100">Đang mở đơn</div>
            </div>
            <div className="rounded-2xl border border-white/20 bg-white/15 p-3.5 text-center backdrop-blur-sm">
              <div className="text-2xl font-extrabold tabular-nums">
                {stats.totalRegistrations}
              </div>
              <div className="mt-0.5 text-xs text-blue-100">Lượt đăng ký</div>
            </div>
            <div className="rounded-2xl border border-white/20 bg-white/15 p-3.5 text-center backdrop-blur-sm">
              <div className="text-2xl font-extrabold tabular-nums">
                {stats.publishedEvents}
              </div>
              <div className="mt-0.5 text-xs text-blue-100">Đã có kết quả</div>
            </div>
            <div className="rounded-2xl border border-white/20 bg-white/15 p-3.5 text-center backdrop-blur-sm">
              <div className="text-2xl font-extrabold tabular-nums">
                {stats.totalClasses}
              </div>
              <div className="mt-0.5 text-xs text-blue-100">Lớp toàn trường</div>
            </div>
          </div>
        </div>
      </section>

      {/* Filters Toolbar */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Status Pills */}
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: "ALL", label: "Tất cả hoạt động" },
              { id: "OPEN", label: "🟢 Đang mở đăng ký" },
              { id: "CLOSED", label: "🟠 Khóa sổ / Điểm danh" },
              { id: "PUBLISHED", label: "🏆 Đã có kết quả" }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setStatusFilter(tab.id as "ALL" | EventStatus)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  statusFilter === tab.id
                    ? "bg-blue-600 text-white shadow-sm"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search & Dropdowns */}
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <select
              value={gradeFilter}
              onChange={(e) => setGradeFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-blue-500"
            >
              <option value="ALL">Tất cả khối (6 – 9)</option>
              <option value="6">Khối 6</option>
              <option value="7">Khối 7</option>
              <option value="8">Khối 8</option>
              <option value="9">Khối 9</option>
            </select>

            <select
              value={categoryFilter}
              onChange={(e) =>
                setCategoryFilter(e.target.value as "ALL" | EventCategory)
              }
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-blue-500"
            >
              <option value="ALL">Mọi lĩnh vực</option>
              <option value="SPORTS">⚽ Thể thao</option>
              <option value="ARTS">🎨 Văn nghệ</option>
              <option value="STEM">🔬 Học thuật - STEM</option>
              <option value="VOLUNTEER">🌱 Tình nguyện</option>
            </select>

            <div className="relative flex-1 sm:w-56">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm hoạt động, thầy cô..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-8 pr-3 text-xs text-slate-800 outline-none focus:border-blue-500 focus:bg-white"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Events Grid */}
      {loading ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
            />
          ))}
        </div>
      ) : filteredEvents.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <div className="text-base font-bold text-slate-700">
            Chưa có hoạt động nào khớp với bộ lọc hiện tại
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Em hãy thử chọn lại &ldquo;Tất cả hoạt động&rdquo; hoặc đổi khối lớp nhé!
          </p>
        </div>
      ) : (
        <section className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filteredEvents.map((ev) => {
            const canManage = canTeacherManageEvent(teacher, ev);
            return (
              <EventCard
                key={ev.id}
                event={ev}
                isOwnedByMe={Boolean(teacher && ev.ownerId === teacher.uid)}
                manageHref={canManage ? `/admin?event=${ev.id}` : undefined}
              />
            );
          })}
        </section>
      )}
    </div>
  );
}
