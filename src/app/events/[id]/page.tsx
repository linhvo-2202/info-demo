"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Image as ImageIcon,
  Lock,
  MapPin,
  Share2,
  Trophy,
  Users,
  X
} from "lucide-react";
import {
  canTeacherManageEvent,
  cancelRegistrationWithPin,
  registerStudentForEvent,
  subscribeAuthTeacher,
  subscribeEventById,
  subscribeEventPhotos,
  subscribeEventRegistrations,
  subscribeSchoolSettings
} from "@/lib/data-service";
import { getDefaultSchoolSettings } from "@/lib/seed-data";
import { CATEGORY_CONFIG, STATUS_CONFIG } from "@/lib/utils";
import type {
  EventPhoto,
  RegistrationRecord,
  SchoolEvent,
  SchoolSettings,
  TeacherProfile
} from "@/types/models";

export default function EventDetailPage() {
  const params = useParams<{ id: string }>();
  const eventId = params?.id || "";

  const [event, setEvent] = useState<SchoolEvent | null>(null);
  const [registrations, setRegistrations] = useState<RegistrationRecord[]>([]);
  const [photos, setPhotos] = useState<EventPhoto[]>([]);
  const [settings, setSettings] = useState<SchoolSettings>(
    getDefaultSchoolSettings()
  );
  const [teacher, setTeacher] = useState<TeacherProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const [activeTab, setActiveTab] = useState<"REGISTER" | "LIST" | "RESULTS">(
    "REGISTER"
  );
  const [tabInitialized, setTabInitialized] = useState(false);

  // Registration Form State
  const [selectedGrade, setSelectedGrade] = useState<number>(6);
  const [selectedClass, setSelectedClass] = useState<string>("");
  const [studentName, setStudentName] = useState("");
  const [teamName, setTeamName] = useState("");
  const [teamMembers, setTeamMembers] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [pin, setPin] = useState("");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Feedback & List filter & Cancel PIN
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [classFilter, setClassFilter] = useState<string>("ALL");
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [cancelPinInput, setCancelPinInput] = useState<string>("");
  const [lightboxPhoto, setLightboxPhoto] = useState<EventPhoto | null>(null);

  useEffect(() => {
    if (!eventId) return;
    const unsubEv = subscribeEventById(eventId, (ev) => {
      setEvent(ev);
      setLoading(false);
      if (ev && !tabInitialized) {
        if (ev.status === "PUBLISHED") setActiveTab("RESULTS");
        else if (ev.status === "CLOSED") setActiveTab("LIST");
        else setActiveTab("REGISTER");
        if (ev.targetGrades.length > 0) {
          setSelectedGrade(ev.targetGrades[0]);
        }
        setTabInitialized(true);
      }
    });
    const unsubRegs = subscribeEventRegistrations(eventId, setRegistrations);
    const unsubPhotos = subscribeEventPhotos(eventId, setPhotos);
    const unsubSchool = subscribeSchoolSettings(setSettings);
    const unsubAuth = subscribeAuthTeacher((t) => setTeacher(t));

    return () => {
      unsubEv();
      unsubRegs();
      unsubPhotos();
      unsubSchool();
      unsubAuth();
    };
  }, [eventId, tabInitialized]);

  // Keep class dropdown synced with selectedGrade & dynamic school settings
  const availableClasses = useMemo(() => {
    return settings.grades?.[String(selectedGrade)] || [];
  }, [settings, selectedGrade]);

  useEffect(() => {
    if (availableClasses.length > 0 && !availableClasses.includes(selectedClass)) {
      setSelectedClass(availableClasses[0]);
    } else if (availableClasses.length === 0) {
      setSelectedClass("");
    }
  }, [availableClasses, selectedClass]);

  const counts = useMemo(() => {
    const confirmed = registrations.filter(
      (r) => r.status === "CONFIRMED"
    ).length;
    const waitlist = registrations.filter(
      (r) => r.status === "WAITLIST"
    ).length;
    const attended = registrations.filter(
      (r) => r.status === "CONFIRMED" && r.attended
    ).length;
    return { confirmed, waitlist, attended };
  }, [registrations]);

  const classesInList = useMemo(() => {
    return Array.from(new Set(registrations.map((r) => r.className))).sort();
  }, [registrations]);

  const visibleRegistrations = useMemo(() => {
    if (classFilter === "ALL") return registrations;
    return registrations.filter((r) => r.className === classFilter);
  }, [registrations, classFilter]);

  async function handleRegisterSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!event) return;
    setFeedback(null);
    setSubmitting(true);
    try {
      const res = await registerStudentForEvent({
        eventId: event.id,
        studentName,
        grade: selectedGrade,
        className: selectedClass,
        teamName: event.registrationType === "TEAM" ? teamName : "",
        teamMembers: event.registrationType === "TEAM" ? teamMembers : "",
        contactPhone,
        pin,
        note
      });

      setStudentName("");
      setTeamName("");
      setTeamMembers("");
      setContactPhone("");
      setNote("");
      setActiveTab("LIST");

      if (res.status === "CONFIRMED") {
        setFeedback({
          type: "success",
          message: `🎉 Đăng ký Chính thức thành công! Em nhớ lưu Mã PIN [${pin}] để tự hủy nếu bận đột xuất nhé.`
        });
      } else {
        setFeedback({
          type: "success",
          message: `🕒 Đã xếp đơn vào Danh sách Dự bị! Hệ thống sẽ tự động đôn lên Chính thức ngay khi có chỗ trống (PIN tự hủy: [${pin}]).`
        });
      }
      setPin("");
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Không thể gửi đăng ký."
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCancelWithPin(regId: string) {
    if (!event) return;
    setFeedback(null);
    try {
      const { promotedName } = await cancelRegistrationWithPin(
        event.id,
        regId,
        cancelPinInput
      );
      setCancellingId(null);
      setCancelPinInput("");
      setFeedback({
        type: "success",
        message: promotedName
          ? `Đã hủy đơn thành công và tự động đôn bạn ${promotedName} từ Dự bị lên Chính thức!`
          : "Đã hủy đăng ký thành công."
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Mã PIN không đúng."
      });
    }
  }

  function handleShareZalo() {
    if (typeof window === "undefined") return;
    navigator.clipboard?.writeText(window.location.href);
    setFeedback({
      type: "success",
      message:
        "📋 Đã sao chép đường dẫn sự kiện! Bạn có thể dán gửi ngay vào nhóm Zalo lớp / phụ huynh."
    });
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 pt-8">
        <div className="h-80 animate-pulse rounded-3xl bg-white border border-slate-200" />
      </div>
    );
  }

  if (!event) {
    return (
      <div className="mx-auto max-w-3xl px-4 pt-12 text-center space-y-4">
        <h1 className="text-xl font-extrabold text-slate-800">
          Không tìm thấy hoạt động này
        </h1>
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-bold text-white"
        >
          <ArrowLeft className="h-4 w-4" /> Về trang chủ
        </Link>
      </div>
    );
  }

  const cat = CATEGORY_CONFIG[event.category] || CATEGORY_CONFIG.SPORTS;
  const st = STATUS_CONFIG[event.status] || STATUS_CONFIG.OPEN;
  const unit = event.registrationType === "TEAM" ? "đội" : "bạn";
  const pct = Math.min(
    100,
    Math.round((counts.confirmed / Math.max(1, event.maxSlots)) * 100)
  );
  const isFull = counts.confirmed >= event.maxSlots;
  const canManage = canTeacherManageEvent(teacher, event);

  let waitlistCounter = 0;

  return (
    <div className="mx-auto max-w-4xl space-y-5 px-4 pt-6">
      {/* Top Navigation Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-sm hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
          Quay lại bảng tin
        </Link>

        <div className="flex items-center gap-2">
          {canManage && (
            <Link
              href={`/admin?event=${event.id}`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-violet-700"
            >
              ⚙️ Quản lý / Điểm danh / Trao giải
            </Link>
          )}
          <button
            onClick={handleShareZalo}
            className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-bold text-blue-700 hover:bg-blue-100"
          >
            <Share2 className="h-3.5 w-3.5" />
            Sao chép link gửi Zalo
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`flex items-start justify-between gap-3 rounded-2xl border px-4 py-3 text-xs font-semibold sm:text-sm ${
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-rose-200 bg-rose-50 text-rose-900"
          }`}
        >
          <span>{feedback.message}</span>
          <button
            onClick={() => setFeedback(null)}
            className="text-slate-400 hover:text-slate-700"
          >
            ✕
          </button>
        </div>
      )}

      {/* Main Event Header Card */}
      <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div
          className={`bg-gradient-to-r ${cat.bannerGradient} p-6 text-white sm:p-8`}
        >
          <div className="mb-3 flex flex-wrap items-center gap-2 text-xs font-bold">
            <span className="rounded-full bg-white/20 px-3 py-1 backdrop-blur-sm">
              {cat.emoji} {cat.label}
            </span>
            <span className="rounded-full bg-white/20 px-3 py-1 backdrop-blur-sm">
              {event.registrationType === "TEAM" ? "👥 Theo đội" : "👤 Cá nhân"} ·
              Khối {event.targetGrades.join(", ")}
            </span>
            <span className="rounded-full bg-white px-3 py-1 text-slate-900">
              {st.label}
            </span>
          </div>

          <h1 className="text-2xl font-extrabold leading-tight sm:text-3xl">
            {event.title}
          </h1>
          <p className="mt-2 text-sm text-white/90">
            👩‍🏫 Giáo viên phụ trách: <strong>{event.teacherName}</strong> (
            {event.teacherDept})
          </p>
        </div>

        {/* Live Counter & Key Info Bar */}
        <div className="grid grid-cols-1 gap-4 border-b border-slate-200 bg-slate-50/70 p-5 sm:grid-cols-3">
          <div className="space-y-1.5 text-xs text-slate-600 sm:col-span-2 sm:text-sm">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 shrink-0 text-blue-600" />
              <span>
                <strong>Thời gian:</strong> {event.eventDate}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 shrink-0 text-blue-600" />
              <span>
                <strong>Địa điểm:</strong> {event.location}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 shrink-0 text-blue-600" />
              <span>
                <strong>Hạn đăng ký:</strong> {event.deadline}
                {event.maxPerClass
                  ? ` · Giới hạn tối đa ${event.maxPerClass} ${unit}/lớp`
                  : " · Không giới hạn số lượng mỗi lớp"}
              </span>
            </div>
          </div>

          <div className="flex flex-col justify-center rounded-2xl border border-slate-200 bg-white p-4">
            <div className="flex items-baseline justify-between">
              <span className="text-xs font-bold text-slate-500">
                SĨ SỐ REAL-TIME
              </span>
              <span className="text-lg font-extrabold text-blue-600 tabular-nums">
                {counts.confirmed}/{event.maxSlots} {unit}
              </span>
            </div>
            <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  pct >= 100
                    ? "bg-rose-500"
                    : pct >= 80
                    ? "bg-orange-500"
                    : "bg-emerald-500"
                }`}
                style={{ width: `${pct}%` }}
              />
            </div>
            <div className="mt-1.5 text-right text-xs font-semibold text-slate-500">
              {counts.waitlist > 0
                ? `Đang có ${counts.waitlist} ${unit} dự bị`
                : isFull
                ? "Đã đủ chỉ tiêu chính thức"
                : `Còn ${event.maxSlots - counts.confirmed} chỗ trống`}
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex overflow-x-auto border-b border-slate-200 bg-white px-5 whitespace-nowrap">
          <button
            onClick={() => setActiveTab("REGISTER")}
            className={`border-b-2 px-4 py-3.5 text-xs font-extrabold transition sm:text-sm ${
              activeTab === "REGISTER"
                ? "border-blue-600 text-blue-600"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            📝 Thông tin & Đăng ký
          </button>
          <button
            onClick={() => setActiveTab("LIST")}
            className={`border-b-2 px-4 py-3.5 text-xs font-extrabold transition sm:text-sm ${
              activeTab === "LIST"
                ? "border-blue-600 text-blue-600"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            👥 Danh sách đã đăng ký ({counts.confirmed}
            {counts.waitlist > 0 ? ` + ${counts.waitlist} dự bị` : ""})
          </button>
          <button
            onClick={() => setActiveTab("RESULTS")}
            className={`border-b-2 px-4 py-3.5 text-xs font-extrabold transition sm:text-sm ${
              activeTab === "RESULTS"
                ? "border-blue-600 text-blue-600"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            🏆 Kết quả & Vinh danh{" "}
            {event.results.length > 0 ? `(${event.results.length})` : ""}
          </button>
        </div>

        {/* Tab Contents */}
        <div className="p-5 sm:p-7">
          {activeTab === "REGISTER" && (
            <div className="space-y-6">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-700">
                <div className="mb-1 text-xs font-extrabold uppercase tracking-wider text-slate-400">
                  Thể lệ & Dặn dò từ thầy cô
                </div>
                <p className="whitespace-pre-line">{event.description}</p>
              </div>

              {event.status !== "OPEN" ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center space-y-3">
                  <div className="text-base font-bold text-slate-800">
                    {event.status === "PUBLISHED"
                      ? "🏆 Sự kiện đã kết thúc và công bố kết quả chính thức!"
                      : "🔒 Sự kiện hiện đã khóa sổ đăng ký."}
                  </div>
                  {event.status === "PUBLISHED" && (
                    <button
                      onClick={() => setActiveTab("RESULTS")}
                      className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700"
                    >
                      Xem Bảng Vinh Danh & Ảnh Kỷ Niệm
                    </button>
                  )}
                </div>
              ) : isFull && !event.allowWaitlist ? (
                <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center text-sm font-bold text-rose-800">
                  Hoạt động đã nhận đủ {event.maxSlots}/{event.maxSlots} {unit}{" "}
                  và không mở danh sách dự bị.
                </div>
              ) : (
                <form onSubmit={handleRegisterSubmit} className="space-y-4">
                  {isFull ? (
                    <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900 sm:text-sm">
                      ⚠️ Danh sách chính thức đã đủ{" "}
                      <strong>
                        {event.maxSlots}/{event.maxSlots} {unit}
                      </strong>
                      . Đơn của em sẽ được xếp vào{" "}
                      <strong>Danh sách Dự bị (#{counts.waitlist + 1})</strong>{" "}
                      và tự động đôn lên ngay khi có bạn rút tên!
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-blue-200 bg-blue-50/70 px-4 py-3 text-xs text-blue-900 sm:text-sm">
                      ✨ <strong>Điền form tự do – Không cần đăng nhập:</strong>{" "}
                      Em chọn đúng Khối & Lớp của mình, đặt Mã PIN 4 số dễ nhớ
                      để tự hủy đơn khi cần nhé!
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">
                        Chọn Khối *
                      </label>
                      <select
                        value={selectedGrade}
                        onChange={(e) =>
                          setSelectedGrade(Number(e.target.value))
                        }
                        className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium outline-none focus:border-blue-600"
                      >
                        {event.targetGrades.map((g) => (
                          <option key={g} value={g}>
                            Khối {g}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">
                        Chọn Lớp *
                      </label>
                      <select
                        value={selectedClass}
                        onChange={(e) => setSelectedClass(e.target.value)}
                        required
                        className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium outline-none focus:border-blue-600"
                      >
                        {availableClasses.length === 0 ? (
                          <option value="">Chưa cấu hình lớp cho khối này</option>
                        ) : (
                          availableClasses.map((cls) => (
                            <option key={cls} value={cls}>
                              Lớp {cls}
                            </option>
                          ))
                        )}
                      </select>
                    </div>

                    <div
                      className={
                        event.registrationType === "INDIVIDUAL"
                          ? "sm:col-span-2"
                          : ""
                      }
                    >
                      <label className="mb-1 block text-xs font-bold text-slate-700">
                        {event.registrationType === "TEAM"
                          ? "Họ và tên Đội trưởng *"
                          : "Họ và tên học sinh *"}
                      </label>
                      <input
                        type="text"
                        required
                        value={studentName}
                        onChange={(e) => setStudentName(e.target.value)}
                        placeholder="VD: Nguyễn Minh Khôi"
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-600"
                      />
                    </div>

                    {event.registrationType === "TEAM" && (
                      <>
                        <div>
                          <label className="mb-1 block text-xs font-bold text-slate-700">
                            Tên đội thi *
                          </label>
                          <input
                            type="text"
                            required
                            value={teamName}
                            onChange={(e) => setTeamName(e.target.value)}
                            placeholder="VD: Tia Chớp 7A2"
                            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-600"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="mb-1 block text-xs font-bold text-slate-700">
                            Danh sách thành viên cùng đội *
                          </label>
                          <input
                            type="text"
                            required
                            value={teamMembers}
                            onChange={(e) => setTeamMembers(e.target.value)}
                            placeholder="VD: Minh Khôi, Bảo Ngọc, Hoàng Nam, Gia Hân..."
                            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-600"
                          />
                        </div>
                      </>
                    )}

                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">
                        SĐT liên hệ (Của em hoặc Phụ huynh) *
                      </label>
                      <input
                        type="tel"
                        required
                        pattern="[0-9]{9,11}"
                        value={contactPhone}
                        onChange={(e) => setContactPhone(e.target.value)}
                        placeholder="VD: 0912345678"
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-600"
                      />
                      <span className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                        <Lock className="h-3 w-3" /> Bảo mật: Chỉ thầy/cô tạo
                        hoạt động mới xem được SĐT
                      </span>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">
                        Tự đặt Mã PIN 4 chữ số (Để tự hủy đơn) *
                      </label>
                      <input
                        type="password"
                        required
                        inputMode="numeric"
                        pattern="[0-9]{4}"
                        maxLength={4}
                        value={pin}
                        onChange={(e) => setPin(e.target.value)}
                        placeholder="VD: 1234"
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-600"
                      />
                      <span className="mt-1 block text-xs text-slate-500">
                        Ngăn bạn khác tự ý bấm hủy nhầm đơn của em
                      </span>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-bold text-slate-700">
                        Ghi chú gửi thầy/cô (Tùy chọn)
                      </label>
                      <input
                        type="text"
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="VD: Tên tiết mục, dụng cụ mang theo..."
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-600"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting || !selectedClass}
                    className="w-full rounded-2xl bg-blue-600 py-3.5 text-sm font-extrabold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-50"
                  >
                    {submitting
                      ? "Đang gửi đăng ký..."
                      : isFull
                      ? "🕒 Gửi đăng ký vào Danh sách Dự bị"
                      : "✅ Xác nhận Đăng ký Tham gia"}
                  </button>
                </form>
              )}
            </div>
          )}

          {activeTab === "LIST" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-blue-600" />
                  <span className="text-xs font-bold text-slate-700 sm:text-sm">
                    Lọc xem theo lớp:
                  </span>
                  <select
                    value={classFilter}
                    onChange={(e) => setClassFilter(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-800 outline-none"
                  >
                    <option value="ALL">
                      Tất cả các lớp ({registrations.length})
                    </option>
                    {classesInList.map((c) => (
                      <option key={c} value={c}>
                        Lớp {c}
                      </option>
                    ))}
                  </select>
                </div>

                <span className="text-xs text-slate-500">
                  🔒 SĐT liên hệ đã được ẩn để bảo vệ thông tin học sinh
                </span>
              </div>

              {visibleRegistrations.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500">
                  Chưa có học sinh nào trong danh sách này. Hãy là người đầu tiên
                  đăng ký nhé!
                </div>
              ) : (
                <div className="overflow-x-auto rounded-2xl border border-slate-200">
                  <table className="w-full border-collapse text-left text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                        <th className="px-4 py-3 font-bold">#</th>
                        <th className="px-4 py-3 font-bold">
                          {event.registrationType === "TEAM"
                            ? "Đội thi & Đội trưởng"
                            : "Họ và tên học sinh"}
                        </th>
                        <th className="px-4 py-3 font-bold">Lớp</th>
                        <th className="px-4 py-3 font-bold">Trạng thái</th>
                        {event.status === "OPEN" && (
                          <th className="px-4 py-3 font-bold text-right">
                            Tự hủy đơn
                          </th>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {visibleRegistrations.map((reg, index) => {
                        if (reg.status === "WAITLIST") waitlistCounter++;
                        return (
                          <tr key={reg.id} className="hover:bg-slate-50/80">
                            <td className="px-4 py-3 font-medium text-slate-400">
                              {index + 1}
                            </td>
                            <td className="px-4 py-3">
                              <div className="font-bold text-slate-900">
                                {event.registrationType === "TEAM" &&
                                reg.teamName
                                  ? reg.teamName
                                  : reg.studentName}
                              </div>
                              {event.registrationType === "TEAM" && (
                                <div className="text-xs text-slate-500">
                                  Đội trưởng: {reg.studentName} ({reg.teamMembers}
                                  )
                                </div>
                              )}
                              {reg.note && (
                                <div className="mt-0.5 text-xs text-blue-600">
                                  💬 {reg.note}
                                </div>
                              )}
                            </td>
                            <td className="px-4 py-3 font-extrabold text-slate-700">
                              {reg.className}
                            </td>
                            <td className="px-4 py-3">
                              {reg.status === "CONFIRMED" ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                                  <CheckCircle2 className="h-3 w-3" />
                                  Chính thức
                                </span>
                              ) : (
                                <span className="inline-flex items-center rounded-full bg-orange-100 px-2.5 py-0.5 text-xs font-bold text-orange-800">
                                  Dự bị #{waitlistCounter}
                                </span>
                              )}
                            </td>
                            {event.status === "OPEN" && (
                              <td className="px-4 py-3 text-right">
                                {cancellingId === reg.id ? (
                                  <div className="inline-flex items-center gap-1.5">
                                    <input
                                      type="password"
                                      inputMode="numeric"
                                      maxLength={4}
                                      value={cancelPinInput}
                                      onChange={(e) =>
                                        setCancelPinInput(e.target.value)
                                      }
                                      placeholder="PIN 4 số"
                                      className="w-20 rounded-lg border border-slate-300 px-2 py-1 text-xs outline-none focus:border-rose-500"
                                    />
                                    <button
                                      onClick={() =>
                                        handleCancelWithPin(reg.id)
                                      }
                                      className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-rose-700"
                                    >
                                      Xác nhận
                                    </button>
                                    <button
                                      onClick={() => {
                                        setCancellingId(null);
                                        setCancelPinInput("");
                                      }}
                                      className="rounded-lg bg-slate-100 px-2 py-1 text-xs text-slate-600"
                                    >
                                      ✕
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    onClick={() => {
                                      setCancellingId(reg.id);
                                      setCancelPinInput("");
                                    }}
                                    className="rounded-lg bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-600 hover:bg-rose-100"
                                  >
                                    Hủy (PIN)
                                  </button>
                                )}
                              </td>
                            )}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {activeTab === "RESULTS" && (
            <div className="space-y-6">
              {event.results.length === 0 &&
              photos.length === 0 &&
              !event.resultSummary ? (
                <div className="rounded-2xl border border-dashed border-slate-300 p-10 text-center space-y-2">
                  <Trophy className="mx-auto h-8 w-8 text-slate-300" />
                  <div className="text-base font-bold text-slate-700">
                    Chưa công bố kết quả cho hoạt động này
                  </div>
                  <p className="text-xs text-slate-500">
                    Các em nhớ quay lại sau khi hoạt động kết thúc để xem Bảng
                    Vinh Danh nhé!
                  </p>
                </div>
              ) : (
                <>
                  {/* Podium Awards */}
                  {event.results.length > 0 && (
                    <div>
                      <h2 className="mb-3 flex items-center gap-2 text-lg font-extrabold text-slate-900">
                        <Trophy className="h-5 w-5 text-amber-500" />
                        Bảng Vàng Vinh Danh Kết Quả
                      </h2>
                      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                        {[...event.results]
                          .sort((a, b) => a.rank - b.rank)
                          .map((res) => {
                            const cardStyle =
                              res.rank === 1
                                ? "border-yellow-300 bg-yellow-50/80"
                                : res.rank === 2
                                ? "border-slate-300 bg-slate-50"
                                : res.rank === 3
                                ? "border-orange-300 bg-orange-50/70"
                                : "border-blue-200 bg-blue-50/50";
                            return (
                              <div
                                key={res.id}
                                className={`rounded-2xl border p-4 ${cardStyle}`}
                              >
                                <div className="text-xs font-extrabold uppercase tracking-wide text-amber-800">
                                  {res.title}
                                </div>
                                <div className="mt-1 text-base font-extrabold text-slate-900">
                                  {res.winnerName}
                                </div>
                                <div className="mt-0.5 text-xs font-bold text-blue-700">
                                  Lớp {res.className}
                                  {res.metric ? ` · ${res.metric}` : ""}
                                </div>
                                {res.note && (
                                  <p className="mt-2 text-xs italic text-slate-600">
                                    &ldquo;{res.note}&rdquo;
                                  </p>
                                )}
                              </div>
                            );
                          })}
                      </div>
                    </div>
                  )}

                  {/* Teacher Summary */}
                  {event.resultSummary && (
                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4 text-sm text-emerald-950">
                      <div className="mb-1 font-extrabold text-emerald-800">
                        💌 Nhận xét tổng kết từ {event.teacherName}:
                      </div>
                      <p className="whitespace-pre-line">{event.resultSummary}</p>
                    </div>
                  )}

                  {/* Optional Commemorative Photo Gallery */}
                  {photos.length > 0 && (
                    <div>
                      <h3 className="mb-1 flex items-center gap-2 text-base font-extrabold text-slate-900">
                        <ImageIcon className="h-5 w-5 text-blue-600" />
                        Khoảnh Khắc Kỷ Niệm ({photos.length} ảnh)
                      </h3>
                      <p className="mb-3 text-xs text-slate-500">
                        Bấm vào từng ảnh để phóng to toàn màn hình
                      </p>
                      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 md:grid-cols-3">
                        {photos.map((ph) => (
                          <button
                            key={ph.id}
                            type="button"
                            onClick={() => setLightboxPhoto(ph)}
                            className="group overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                          >
                            <img
                              src={ph.dataUrl}
                              alt={ph.caption || "Ảnh kỷ niệm"}
                              className="h-44 w-full object-cover transition duration-300 group-hover:scale-105"
                            />
                            {ph.caption && (
                              <div className="p-2.5 text-xs font-semibold text-slate-700 line-clamp-2">
                                {ph.caption}
                              </div>
                            )}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="border-t border-slate-100 pt-3 text-xs text-slate-500">
                    📊 Thống kê hoạt động:{" "}
                    <strong>
                      {counts.confirmed} {unit}
                    </strong>{" "}
                    đăng ký chính thức
                    {counts.attended > 0
                      ? ` · ${counts.attended} ${unit} đã điểm danh tham gia`
                      : ""}
                    .
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Lightbox Modal */}
      {lightboxPhoto && (
        <div
          onClick={() => setLightboxPhoto(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-3xl w-full space-y-3 text-center"
          >
            <button
              onClick={() => setLightboxPhoto(null)}
              className="absolute -top-3 -right-3 flex h-9 w-9 items-center justify-center rounded-full bg-white text-slate-800 shadow-lg"
            >
              <X className="h-5 w-5" />
            </button>
            <img
              src={lightboxPhoto.dataUrl}
              alt={lightboxPhoto.caption || "Ảnh kỷ niệm"}
              className="mx-auto max-h-[78vh] rounded-2xl object-contain shadow-2xl"
            />
            {lightboxPhoto.caption && (
              <p className="text-sm font-bold text-white">
                {lightboxPhoto.caption}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
