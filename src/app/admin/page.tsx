"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  LogOut,
  Plus,
  Settings,
  ShieldCheck,
  UserCheck
} from "lucide-react";
import AdminAuthPanel from "@/components/admin/AdminAuthPanel";
import CreateEventModal from "@/components/admin/CreateEventModal";
import EventManagerModal from "@/components/admin/EventManagerModal";
import SchoolConfigPanel from "@/components/admin/SchoolConfigPanel";
import {
  canTeacherManageEvent,
  signOutTeacher,
  subscribeAuthTeacher,
  subscribeEvents,
  subscribeSchoolSettings
} from "@/lib/data-service";
import { getDefaultSchoolSettings } from "@/lib/seed-data";
import { CATEGORY_CONFIG, STATUS_CONFIG } from "@/lib/utils";
import type {
  SchoolEvent,
  SchoolSettings,
  TeacherProfile
} from "@/types/models";

function AdminPortalContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const deepLinkedEventId = searchParams?.get("event") || null;

  const [teacher, setTeacher] = useState<TeacherProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [events, setEvents] = useState<SchoolEvent[]>([]);
  const [settings, setSettings] = useState<SchoolSettings>(
    getDefaultSchoolSettings()
  );

  const [activeSection, setActiveSection] = useState<
    "MINE" | "ALL" | "CONFIG"
  >("MINE");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [managingEventId, setManagingEventId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const unsubAuth = subscribeAuthTeacher((t, loading) => {
      setTeacher(t);
      setAuthLoading(loading);
    });
    const unsubEv = subscribeEvents(setEvents);
    const unsubSet = subscribeSchoolSettings(setSettings);
    return () => {
      unsubAuth();
      unsubEv();
      unsubSet();
    };
  }, []);

  useEffect(() => {
    if (deepLinkedEventId) {
      setManagingEventId(deepLinkedEventId);
    }
  }, [deepLinkedEventId]);

  function showBannerNotice(msg: string) {
    setNotice(msg);
    setTimeout(() => {
      setNotice((cur) => (cur === msg ? null : cur));
    }, 4500);
  }

  const myEvents = useMemo(() => {
    if (!teacher) return [];
    return events.filter((e) => e.ownerId === teacher.uid);
  }, [events, teacher]);

  const activeManagedEvent = useMemo(() => {
    if (!managingEventId) return null;
    return events.find((e) => e.id === managingEventId) || null;
  }, [events, managingEventId]);

  if (authLoading) {
    return (
      <div className="mx-auto max-w-5xl px-4 pt-10">
        <div className="h-64 animate-pulse rounded-3xl border border-slate-200 bg-white" />
      </div>
    );
  }

  if (!teacher) {
    return (
      <div className="px-4">
        <AdminAuthPanel />
      </div>
    );
  }

  if (!teacher.active) {
    return (
      <div className="mx-auto max-w-lg px-4 pt-12 text-center space-y-4">
        <div className="rounded-3xl border border-amber-200 bg-white p-8 shadow-sm space-y-3">
          <div className="text-lg font-extrabold text-slate-900">
            ⏳ Tài khoản đang chờ phê duyệt
          </div>
          <p className="text-sm text-slate-600">
            Tài khoản <strong>{teacher.fullName}</strong> ({teacher.email}) đã
            được tạo. Vui lòng nhờ Tổng phụ trách / Super Admin kích hoạt quyền
            giáo viên trong mục Cấu hình trường.
          </p>
          <button
            onClick={() => signOutTeacher()}
            className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white"
          >
            Đăng xuất
          </button>
        </div>
      </div>
    );
  }

  const displayedEvents = activeSection === "MINE" ? myEvents : events;

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 pt-6">
      {/* Teacher Header Card */}
      <section className="rounded-3xl bg-gradient-to-r from-violet-700 via-purple-700 to-indigo-700 p-6 text-white shadow-md sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-bold backdrop-blur-sm">
              {teacher.role === "SUPER_ADMIN" ? (
                <>
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>Super Admin · Quản trị toàn trường</span>
                </>
              ) : (
                <>
                  <UserCheck className="h-3.5 w-3.5" />
                  <span>Giáo viên phụ trách hoạt động</span>
                </>
              )}
            </div>
            <h1 className="text-2xl font-extrabold">
              Xin chào, {teacher.fullName}!
            </h1>
            <p className="text-xs text-violet-100 sm:text-sm">
              {teacher.department} · {teacher.email}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="inline-flex items-center gap-1.5 rounded-2xl bg-white px-4 py-2.5 text-xs font-extrabold text-violet-800 shadow-sm transition hover:bg-violet-50 sm:text-sm"
            >
              <Plus className="h-4 w-4" />
              Tạo hoạt động của tôi
            </button>

            <button
              type="button"
              onClick={() => signOutTeacher()}
              className="inline-flex items-center gap-1.5 rounded-2xl border border-white/30 bg-white/10 px-3.5 py-2.5 text-xs font-bold text-white hover:bg-white/20"
            >
              <LogOut className="h-4 w-4" />
              Đăng xuất
            </button>
          </div>
        </div>
      </section>

      {notice && (
        <div className="flex items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-900 sm:text-sm">
          <span>{notice}</span>
          <button onClick={() => setNotice(null)}>✕</button>
        </div>
      )}

      {/* Navigation Strip */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
        <button
          onClick={() => setActiveSection("MINE")}
          className={`rounded-xl px-4 py-2 text-xs font-extrabold transition sm:text-sm ${
            activeSection === "MINE"
              ? "bg-violet-600 text-white shadow-sm"
              : "bg-slate-100 text-slate-600 hover:bg-slate-200"
          }`}
        >
          📌 Hoạt động tôi tạo ({myEvents.length})
        </button>

        <button
          onClick={() => setActiveSection("ALL")}
          className={`rounded-xl px-4 py-2 text-xs font-extrabold transition sm:text-sm ${
            activeSection === "ALL"
              ? "bg-violet-600 text-white shadow-sm"
              : "bg-slate-100 text-slate-600 hover:bg-slate-200"
          }`}
        >
          🏫 Tất cả hoạt động trường ({events.length})
        </button>

        <button
          onClick={() => setActiveSection("CONFIG")}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold transition sm:text-sm ${
            activeSection === "CONFIG"
              ? "bg-violet-600 text-white shadow-sm"
              : "bg-slate-100 text-slate-600 hover:bg-slate-200"
          }`}
        >
          <Settings className="h-4 w-4" />
          Cấu hình Lớp học & Giáo viên
        </button>
      </div>

      {/* Section Content */}
      {activeSection === "CONFIG" ? (
        <SchoolConfigPanel
          currentTeacher={teacher}
          settings={settings}
          onNotify={showBannerNotice}
        />
      ) : displayedEvents.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center space-y-3">
          <div className="text-base font-extrabold text-slate-800">
            {activeSection === "MINE"
              ? "Thầy/cô chưa tạo hoạt động nào"
              : "Chưa có hoạt động nào trên cổng trường"}
          </div>
          <p className="text-xs text-slate-500">
            Bấm nút &ldquo;Tạo hoạt động của tôi&rdquo; để mở cổng đăng ký cho học
            sinh ngay trong 1 phút!
          </p>
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-4 py-2.5 text-xs font-extrabold text-white"
          >
            <Plus className="h-4 w-4" /> Tạo hoạt động đầu tiên
          </button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                  <th className="px-5 py-3.5 font-bold">Hoạt động</th>
                  <th className="px-4 py-3.5 font-bold">Người tạo</th>
                  <th className="px-4 py-3.5 font-bold">Sĩ số Real-time</th>
                  <th className="px-4 py-3.5 font-bold">Trạng thái</th>
                  <th className="px-5 py-3.5 font-bold text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {displayedEvents.map((ev) => {
                  const cat =
                    CATEGORY_CONFIG[ev.category] || CATEGORY_CONFIG.SPORTS;
                  const st = STATUS_CONFIG[ev.status] || STATUS_CONFIG.OPEN;
                  const canManage = canTeacherManageEvent(teacher, ev);
                  const unit =
                    ev.registrationType === "TEAM" ? "đội" : "bạn";

                  return (
                    <tr key={ev.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-4">
                        <div className="font-extrabold text-slate-900">
                          {cat.emoji} {ev.title}
                        </div>
                        <div className="mt-0.5 text-xs text-slate-500">
                          📅 {ev.eventDate} · 📍 {ev.location} · Khối{" "}
                          {ev.targetGrades.join(", ")}
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="font-semibold text-slate-800">
                          {ev.teacherName}
                        </div>
                        <div className="text-xs text-slate-500">
                          {ev.teacherDept}
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <span className="font-extrabold text-blue-600 tabular-nums">
                          {ev.confirmedCount}/{ev.maxSlots} {unit}
                        </span>
                        {ev.waitlistCount > 0 && (
                          <div className="text-xs font-semibold text-orange-600">
                            +{ev.waitlistCount} dự bị
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-bold ${st.badgeClass}`}
                        >
                          {st.shortLabel}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => setManagingEventId(ev.id)}
                          className={`rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                            canManage
                              ? "bg-violet-600 text-white shadow-sm hover:bg-violet-700"
                              : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                          }`}
                        >
                          {canManage
                            ? "⚙️ Điểm danh / Kết quả"
                            : "👁️ Xem (Của đồng nghiệp)"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modals */}
      {showCreateModal && (
        <CreateEventModal
          teacher={teacher}
          onClose={() => setShowCreateModal(false)}
          onCreated={(newId) => {
            setShowCreateModal(false);
            setActiveSection("MINE");
            setManagingEventId(newId);
            showBannerNotice("🚀 Đã tạo và mở đăng ký hoạt động mới thành công!");
          }}
        />
      )}

      {activeManagedEvent && (
        <EventManagerModal
          event={activeManagedEvent}
          teacher={teacher}
          onClose={() => {
            setManagingEventId(null);
            if (deepLinkedEventId) {
              router.replace("/admin");
            }
          }}
          onNotify={showBannerNotice}
        />
      )}
    </div>
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-4 pt-10">
          <div className="h-64 animate-pulse rounded-3xl border border-slate-200 bg-white" />
        </div>
      }
    >
      <AdminPortalContent />
    </Suspense>
  );
}
