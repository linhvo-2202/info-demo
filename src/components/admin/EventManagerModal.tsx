"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Download,
  ExternalLink,
  ImagePlus,
  Phone,
  Trash2,
  Trophy,
  X
} from "lucide-react";
import {
  addEventPhoto,
  canTeacherManageEvent,
  deleteEventPhoto,
  deleteSchoolEvent,
  fetchPrivateContactsForEvent,
  removeRegistrationAsTeacher,
  saveEventResults,
  setRegistrationAttendance,
  subscribeEventPhotos,
  subscribeEventRegistrations,
  updateEventStatus
} from "@/lib/data-service";
import { makeCommemorativeSvg } from "@/lib/seed-data";
import {
  compressImageFile,
  exportRegistrationsToCsv,
  STATUS_CONFIG
} from "@/lib/utils";
import type {
  AwardResult,
  EventPhoto,
  EventStatus,
  RegistrationRecord,
  SchoolEvent,
  TeacherProfile
} from "@/types/models";

interface EventManagerModalProps {
  event: SchoolEvent;
  teacher: TeacherProfile;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

export default function EventManagerModal({
  event,
  teacher,
  onClose,
  onNotify
}: EventManagerModalProps) {
  const canManage = canTeacherManageEvent(teacher, event);
  const [tab, setTab] = useState<"LIST" | "RESULTS" | "SETTINGS">("LIST");

  const [registrations, setRegistrations] = useState<RegistrationRecord[]>([]);
  const [contactsMap, setContactsMap] = useState<Record<string, string>>({});
  const [photos, setPhotos] = useState<EventPhoto[]>([]);
  const [classFilter, setClassFilter] = useState("ALL");

  // Award & Results form state
  const [results, setResults] = useState<AwardResult[]>(event.results || []);
  const [summary, setSummary] = useState(event.resultSummary || "");
  const [pickedRegId, setPickedRegId] = useState("");
  const [awardRank, setAwardRank] = useState<1 | 2 | 3 | 4>(1);
  const [winnerName, setWinnerName] = useState("");
  const [winnerClass, setWinnerClass] = useState("");
  const [metric, setMetric] = useState("");
  const [awardNote, setAwardNote] = useState("");
  const [photoCaption, setPhotoCaption] = useState("");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [savingResults, setSavingResults] = useState(false);

  useEffect(() => {
    setResults(event.results || []);
    setSummary(event.resultSummary || "");
  }, [event.id, event.results, event.resultSummary]);

  useEffect(() => {
    const unsubRegs = subscribeEventRegistrations(event.id, setRegistrations);
    const unsubPhotos = subscribeEventPhotos(event.id, setPhotos);
    return () => {
      unsubRegs();
      unsubPhotos();
    };
  }, [event.id]);

  // Load private phone contacts whenever registrations change (only if authorized)
  useEffect(() => {
    if (!canManage) return;
    fetchPrivateContactsForEvent(event, teacher).then(setContactsMap);
  }, [event, teacher, canManage, registrations.length]);

  const enrichedRegistrations = useMemo(() => {
    return registrations.map((r) => ({
      ...r,
      contactPhone: contactsMap[r.id] || r.contactPhone || ""
    }));
  }, [registrations, contactsMap]);

  const confirmedList = useMemo(
    () => enrichedRegistrations.filter((r) => r.status === "CONFIRMED"),
    [enrichedRegistrations]
  );

  const classesInEvent = useMemo(
    () =>
      Array.from(new Set(enrichedRegistrations.map((r) => r.className))).sort(),
    [enrichedRegistrations]
  );

  const visibleRegs = useMemo(() => {
    if (classFilter === "ALL") return enrichedRegistrations;
    return enrichedRegistrations.filter((r) => r.className === classFilter);
  }, [enrichedRegistrations, classFilter]);

  function handlePickConfirmedParticipant(regId: string) {
    setPickedRegId(regId);
    const found = confirmedList.find((r) => r.id === regId);
    if (!found) return;
    setWinnerName(
      event.registrationType === "TEAM" && found.teamName
        ? found.teamName
        : found.studentName
    );
    setWinnerClass(found.className);
  }

  function handleAddAward(e: React.FormEvent) {
    e.preventDefault();
    if (!canManage || !winnerName.trim() || !winnerClass.trim()) return;
    const rankLabels: Record<1 | 2 | 3 | 4, string> = {
      1: "Giải Nhất 🥇",
      2: "Giải Nhì 🥈",
      3: "Giải Ba 🥉",
      4: "Giải Phong trào / Ấn tượng 🎖️"
    };
    const nextList: AwardResult[] = [
      ...results,
      {
        id: "aw-" + Date.now(),
        rank: awardRank,
        title: rankLabels[awardRank],
        winnerName: winnerName.trim(),
        className: winnerClass.trim().toUpperCase(),
        metric: metric.trim(),
        note: awardNote.trim()
      }
    ];
    setResults(nextList);
    setPickedRegId("");
    setWinnerName("");
    setWinnerClass("");
    setMetric("");
    setAwardNote("");
  }

  function handleRemoveAward(id: string) {
    setResults((prev) => prev.filter((a) => a.id !== id));
  }

  async function handlePublishResults(publishNow: boolean) {
    if (!canManage) return;
    setSavingResults(true);
    try {
      await saveEventResults(event.id, results, summary, publishNow);
      onNotify(
        publishNow
          ? "🏆 Đã lưu và công bố kết quả chính thức lên trang trường!"
          : "💾 Đã lưu tạm bảng giải thưởng & nhận xét."
      );
    } finally {
      setSavingResults(false);
    }
  }

  async function handlePhotoFilesSelected(
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    if (!canManage) return;
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploadingPhoto(true);
    try {
      for (const file of files) {
        const compressedDataUrl = await compressImageFile(file);
        await addEventPhoto({
          eventId: event.id,
          ownerId: event.ownerId,
          dataUrl: compressedDataUrl,
          caption:
            photoCaption.trim() || file.name.replace(/\.[^.]+$/, "")
        });
      }
      setPhotoCaption("");
      onNotify("📸 Đã nén nhẹ & tải ảnh kỷ niệm lên thành công!");
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : "Không thể tải ảnh kỷ niệm."
      );
    } finally {
      setUploadingPhoto(false);
      e.target.value = "";
    }
  }

  async function handleInsertSamplePhoto() {
    if (!canManage) return;
    await addEventPhoto({
      eventId: event.id,
      ownerId: event.ownerId,
      dataUrl: makeCommemorativeSvg(
        "#0284c7",
        "#10b981",
        "📸🌟",
        "Khoảnh Khắc Hoạt Động",
        event.title
      ),
      caption: photoCaption.trim() || `Kỷ niệm hoạt động "${event.title}"`
    });
    setPhotoCaption("");
    onNotify("📸 Đã thêm 1 ảnh kỷ niệm mẫu!");
  }

  async function handleRemoveRegistration(regId: string, name: string) {
    if (!canManage) return;
    const { promotedName } = await removeRegistrationAsTeacher(event.id, regId);
    onNotify(
      promotedName
        ? `🗑️ Đã xóa đơn của ${name} & tự động đôn ${promotedName} lên Chính thức!`
        : `🗑️ Đã xóa đơn đăng ký của ${name}.`
    );
  }

  async function handleChangeStatus(nextStatus: EventStatus) {
    if (!canManage) return;
    await updateEventStatus(event.id, nextStatus);
    onNotify(`✅ Đã đổi trạng thái sang: ${STATUS_CONFIG[nextStatus].label}`);
  }

  async function handleDeleteEvent() {
    if (!canManage) return;
    if (
      typeof window !== "undefined" &&
      !window.confirm(
        `Bạn có chắc chắn muốn xóa hoạt động "${event.title}" không?`
      )
    ) {
      return;
    }
    await deleteSchoolEvent(event.id);
    onNotify(`🗑️ Đã xóa hoạt động "${event.title}".`);
    onClose();
  }

  const unit = event.registrationType === "TEAM" ? "đội" : "bạn";
  const attendedCount = confirmedList.filter((r) => r.attended).length;
  let waitlistIdx = 0;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-6 py-4">
          <div className="min-w-0">
            <div className="mb-1 flex flex-wrap items-center gap-2 text-xs font-bold">
              <span
                className={`rounded-full border px-2.5 py-0.5 ${
                  STATUS_CONFIG[event.status].badgeClass
                }`}
              >
                {STATUS_CONFIG[event.status].label}
              </span>
              <span className="text-slate-500">
                👩‍🏫 Phụ trách: {event.teacherName}
              </span>
            </div>
            <h2 className="truncate text-lg font-extrabold text-slate-900 sm:text-xl">
              {event.title}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              href={`/events/${event.id}`}
              target="_blank"
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
            >
              Trang Học sinh <ExternalLink className="h-3.5 w-3.5" />
            </Link>
            <button
              onClick={onClose}
              className="rounded-full bg-slate-100 p-2 text-slate-500 hover:bg-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex overflow-x-auto border-b border-slate-200 bg-slate-50 px-6 whitespace-nowrap">
          <button
            onClick={() => setTab("LIST")}
            className={`border-b-2 px-4 py-3 text-xs font-extrabold sm:text-sm ${
              tab === "LIST"
                ? "border-violet-600 text-violet-700"
                : "border-transparent text-slate-500"
            }`}
          >
            👥 Danh sách & Điểm danh ({confirmedList.length}/{event.maxSlots})
          </button>
          <button
            onClick={() => setTab("RESULTS")}
            className={`border-b-2 px-4 py-3 text-xs font-extrabold sm:text-sm ${
              tab === "RESULTS"
                ? "border-violet-600 text-violet-700"
                : "border-transparent text-slate-500"
            }`}
          >
            🏆 Giải thưởng & Ảnh kỷ niệm ({results.length} giải ·{" "}
            {photos.length} ảnh)
          </button>
          <button
            onClick={() => setTab("SETTINGS")}
            className={`border-b-2 px-4 py-3 text-xs font-extrabold sm:text-sm ${
              tab === "SETTINGS"
                ? "border-violet-600 text-violet-700"
                : "border-transparent text-slate-500"
            }`}
          >
            ⚙️ Đóng/Mở đơn & Cài đặt
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 text-xs sm:text-sm">
          {!canManage && (
            <div className="mb-4 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs font-semibold text-amber-900">
              🔒 Chế độ Chỉ xem: Sự kiện này do{" "}
              <strong>{event.teacherName}</strong> tạo và trực tiếp quản lý.
            </div>
          )}

          {tab === "LIST" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-slate-700">Lọc lớp:</span>
                  <select
                    value={classFilter}
                    onChange={(e) => setClassFilter(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold outline-none"
                  >
                    <option value="ALL">
                      Tất cả các lớp ({enrichedRegistrations.length})
                    </option>
                    {classesInEvent.map((c) => (
                      <option key={c} value={c}>
                        Lớp {c}
                      </option>
                    ))}
                  </select>

                  <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                    Đã điểm danh: {attendedCount}/{confirmedList.length} {unit}
                  </span>
                </div>

                {canManage && enrichedRegistrations.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      exportRegistrationsToCsv(event, enrichedRegistrations)
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-sm hover:bg-slate-50"
                  >
                    <Download className="h-4 w-4 text-emerald-600" />
                    Xuất danh sách Excel (.csv)
                  </button>
                )}
              </div>

              {visibleRegs.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 p-10 text-center text-slate-500">
                  Chưa có học sinh nào đăng ký trong mục này.
                </div>
              ) : (
                <div className="overflow-x-auto rounded-2xl border border-slate-200">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                        <th className="px-3.5 py-3 font-bold">#</th>
                        <th className="px-3.5 py-3 font-bold">
                          Học sinh / Đội
                        </th>
                        <th className="px-3.5 py-3 font-bold">Lớp</th>
                        {canManage && (
                          <th className="px-3.5 py-3 font-bold">SĐT Liên hệ</th>
                        )}
                        <th className="px-3.5 py-3 font-bold">Trạng thái</th>
                        {canManage && (
                          <>
                            <th className="px-3.5 py-3 font-bold">Điểm danh</th>
                            <th className="px-3.5 py-3 font-bold text-right">
                              Xóa
                            </th>
                          </>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {visibleRegs.map((r, idx) => {
                        if (r.status === "WAITLIST") waitlistIdx++;
                        return (
                          <tr key={r.id} className="hover:bg-slate-50/70">
                            <td className="px-3.5 py-3 text-slate-400">
                              {idx + 1}
                            </td>
                            <td className="px-3.5 py-3">
                              <div className="font-bold text-slate-900">
                                {event.registrationType === "TEAM" && r.teamName
                                  ? r.teamName
                                  : r.studentName}
                              </div>
                              {event.registrationType === "TEAM" && (
                                <div className="text-xs text-slate-500">
                                  Đội trưởng: {r.studentName} ({r.teamMembers})
                                </div>
                              )}
                              {r.note && (
                                <div className="text-xs text-blue-600">
                                  💬 {r.note}
                                </div>
                              )}
                            </td>
                            <td className="px-3.5 py-3 font-extrabold text-slate-700">
                              {r.className}
                            </td>
                            {canManage && (
                              <td className="px-3.5 py-3">
                                {r.contactPhone ? (
                                  <a
                                    href={`tel:${r.contactPhone}`}
                                    className="inline-flex items-center gap-1 font-semibold text-blue-600 hover:underline"
                                  >
                                    <Phone className="h-3 w-3" />
                                    {r.contactPhone}
                                  </a>
                                ) : (
                                  <span className="text-slate-400">-</span>
                                )}
                              </td>
                            )}
                            <td className="px-3.5 py-3">
                              {r.status === "CONFIRMED" ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                                  <CheckCircle2 className="h-3 w-3" /> Chính
                                  thức
                                </span>
                              ) : (
                                <span className="rounded-full bg-orange-100 px-2.5 py-0.5 text-xs font-bold text-orange-800">
                                  Dự bị #{waitlistIdx}
                                </span>
                              )}
                            </td>
                            {canManage && (
                              <>
                                <td className="px-3.5 py-3">
                                  {r.status === "CONFIRMED" ? (
                                    <label className="inline-flex cursor-pointer items-center gap-2 font-bold">
                                      <input
                                        type="checkbox"
                                        checked={r.attended}
                                        onChange={(e) =>
                                          setRegistrationAttendance(
                                            r.id,
                                            e.target.checked
                                          )
                                        }
                                        className="h-4 w-4 accent-emerald-600"
                                      />
                                      <span
                                        className={
                                          r.attended
                                            ? "text-emerald-700"
                                            : "text-slate-400"
                                        }
                                      >
                                        {r.attended ? "Có mặt" : "Chưa"}
                                      </span>
                                    </label>
                                  ) : (
                                    "-"
                                  )}
                                </td>
                                <td className="px-3.5 py-3 text-right">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleRemoveRegistration(
                                        r.id,
                                        r.studentName
                                      )
                                    }
                                    className="rounded-lg bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100"
                                    title="Xóa đơn này"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </td>
                              </>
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

          {tab === "RESULTS" && (
            <div className="space-y-6">
              {/* Current Awards List */}
              <div className="space-y-3">
                <h3 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
                  <Trophy className="h-5 w-5 text-amber-500" />
                  Danh sách Giải thưởng ({results.length})
                </h3>

                {results.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500">
                    Chưa có giải thưởng nào. Thầy/cô hãy chọn học sinh/đội từ
                    khung bên dưới để trao giải nhé!
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {[...results]
                      .sort((a, b) => a.rank - b.rank)
                      .map((aw) => (
                        <div
                          key={aw.id}
                          className="flex items-start justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50/60 p-3.5"
                        >
                          <div>
                            <div className="text-xs font-extrabold text-amber-800">
                              {aw.title}
                            </div>
                            <div className="font-extrabold text-slate-900">
                              {aw.winnerName} · Lớp {aw.className}
                            </div>
                            {aw.metric && (
                              <div className="text-xs font-semibold text-blue-700">
                                {aw.metric}
                              </div>
                            )}
                            {aw.note && (
                              <div className="mt-1 text-xs text-slate-600">
                                &ldquo;{aw.note}&rdquo;
                              </div>
                            )}
                          </div>
                          {canManage && (
                            <button
                              type="button"
                              onClick={() => handleRemoveAward(aw.id)}
                              className="rounded-lg bg-white p-1.5 text-rose-600 shadow-sm hover:bg-rose-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      ))}
                  </div>
                )}
              </div>

              {canManage && (
                <>
                  {/* Add Award Form */}
                  <form
                    onSubmit={handleAddAward}
                    className="rounded-2xl border border-violet-200 bg-violet-50/60 p-4 space-y-3"
                  >
                    <div className="font-extrabold text-violet-900">
                      ➕ Thêm Học sinh / Đội vào Bảng Vinh Danh
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-bold text-slate-700">
                          Chọn nhanh từ danh sách tham gia
                        </label>
                        <select
                          value={pickedRegId}
                          onChange={(e) =>
                            handlePickConfirmedParticipant(e.target.value)
                          }
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold outline-none"
                        >
                          <option value="">
                            -- Chọn từ danh sách hoặc tự gõ dưới --
                          </option>
                          {confirmedList.map((r) => (
                            <option key={r.id} value={r.id}>
                              {event.registrationType === "TEAM" && r.teamName
                                ? r.teamName
                                : r.studentName}{" "}
                              ({r.className})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-bold text-slate-700">
                          Hạng giải thưởng *
                        </label>
                        <select
                          value={awardRank}
                          onChange={(e) =>
                            setAwardRank(Number(e.target.value) as 1 | 2 | 3 | 4)
                          }
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold outline-none"
                        >
                          <option value={1}>Giải Nhất 🥇</option>
                          <option value={2}>Giải Nhì 🥈</option>
                          <option value={3}>Giải Ba 🥉</option>
                          <option value={4}>
                            Giải Phong trào / Ấn tượng 🎖️
                          </option>
                        </select>
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-bold text-slate-700">
                          Tên cá nhân / đội đạt giải *
                        </label>
                        <input
                          type="text"
                          required
                          value={winnerName}
                          onChange={(e) => setWinnerName(e.target.value)}
                          placeholder="VD: Nguyễn Minh Khôi"
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs outline-none"
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-bold text-slate-700">
                          Lớp *
                        </label>
                        <input
                          type="text"
                          required
                          value={winnerClass}
                          onChange={(e) => setWinnerClass(e.target.value)}
                          placeholder="VD: 7A2"
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs outline-none"
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-bold text-slate-700">
                          Thành tích / Điểm số / Tỉ số
                        </label>
                        <input
                          type="text"
                          value={metric}
                          onChange={(e) => setMetric(e.target.value)}
                          placeholder="VD: 9.5 điểm / Thắng 5 ván"
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs outline-none"
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-bold text-slate-700">
                          Lời khen ngắn
                        </label>
                        <input
                          type="text"
                          value={awardNote}
                          onChange={(e) => setAwardNote(e.target.value)}
                          placeholder="VD: Phong thái tự tin, sáng tạo"
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs outline-none"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="rounded-xl bg-violet-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-violet-700"
                    >
                      + Đưa vào danh sách giải thưởng
                    </button>
                  </form>

                  {/* Optional Commemorative Photo Upload */}
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="font-extrabold text-slate-900">
                          📷 Hình ảnh kỷ niệm hoạt động{" "}
                          <span className="font-normal text-slate-500">
                            (Không bắt buộc)
                          </span>
                        </div>
                        <p className="text-xs text-slate-500">
                          Ảnh tự động nén WebP gọn nhẹ (&lt;120KB). Nếu không
                          tải ảnh, mục này sẽ tự ẩn gọn trên trang học sinh.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleInsertSamplePhoto}
                        className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                      >
                        ✨ Chèn thử 1 ảnh mẫu
                      </button>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 items-center">
                      <input
                        type="text"
                        value={photoCaption}
                        onChange={(e) => setPhotoCaption(e.target.value)}
                        placeholder="Chú thích ảnh trước khi tải lên (tùy chọn)..."
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs outline-none"
                      />
                      <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-violet-400 bg-white px-4 py-2 text-xs font-bold text-violet-700 hover:bg-violet-50">
                        <ImagePlus className="h-4 w-4" />
                        <span>
                          {uploadingPhoto
                            ? "Đang nén & tải ảnh..."
                            : "Chọn ảnh từ điện thoại / máy tính"}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          disabled={uploadingPhoto}
                          onChange={handlePhotoFilesSelected}
                          className="hidden"
                        />
                      </label>
                    </div>

                    {photos.length > 0 && (
                      <div className="grid grid-cols-2 gap-3 pt-2 sm:grid-cols-4">
                        {photos.map((p) => (
                          <div
                            key={p.id}
                            className="relative overflow-hidden rounded-xl border border-slate-200 bg-white"
                          >
                            <button
                              type="button"
                              onClick={() => deleteEventPhoto(p.id)}
                              className="absolute right-1.5 top-1.5 rounded-full bg-rose-600 p-1 text-white shadow"
                              title="Xóa ảnh"
                            >
                              <X className="h-3 w-3" />
                            </button>
                            <img
                              src={p.dataUrl}
                              alt={p.caption}
                              className="h-24 w-full object-cover"
                            />
                            {p.caption && (
                              <div className="truncate p-1.5 text-[11px] font-semibold text-slate-600">
                                {p.caption}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Summary & Publish Buttons */}
                  <div className="space-y-3 border-t border-slate-200 pt-4">
                    <label className="block text-xs font-bold text-slate-700">
                      Lời nhắn / Nhận xét tổng kết của thầy/cô:
                    </label>
                    <textarea
                      rows={2}
                      value={summary}
                      onChange={(e) => setSummary(e.target.value)}
                      placeholder="VD: Cô rất khen ngợi tinh thần thi đấu đoàn kết của các lớp! Phần thưởng sẽ trao vào giờ Chào cờ sáng Thứ Hai..."
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs sm:text-sm outline-none focus:border-violet-600"
                    />
                    <div className="flex flex-wrap justify-end gap-2">
                      <button
                        type="button"
                        disabled={savingResults}
                        onClick={() => handlePublishResults(false)}
                        className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                      >
                        💾 Lưu nháp (Chưa công bố)
                      </button>
                      <button
                        type="button"
                        disabled={savingResults}
                        onClick={() => handlePublishResults(true)}
                        className="rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-emerald-700"
                      >
                        🏆 Lưu & Chính thức Công bố Kết quả
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {tab === "SETTINGS" && (
            <div className="space-y-6">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 space-y-3">
                <div className="font-extrabold text-slate-900">
                  Trạng thái mở / đóng cổng đăng ký
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {(["OPEN", "CLOSED", "PUBLISHED"] as EventStatus[]).map(
                    (stKey) => (
                      <button
                        key={stKey}
                        type="button"
                        disabled={!canManage}
                        onClick={() => handleChangeStatus(stKey)}
                        className={`rounded-xl border px-4 py-2.5 text-xs font-extrabold transition ${
                          event.status === stKey
                            ? "border-violet-600 bg-violet-600 text-white shadow-sm"
                            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        {STATUS_CONFIG[stKey].label}
                      </button>
                    )
                  )}
                </div>
              </div>

              {canManage && (
                <div className="rounded-2xl border border-rose-200 bg-rose-50/60 p-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="font-extrabold text-rose-900">
                      Xóa hoạt động này
                    </div>
                    <p className="text-xs text-rose-700">
                      Chỉ xóa khi tạo nhầm sự kiện. Thao tác này không thể hoàn
                      tác.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleDeleteEvent}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-rose-700"
                  >
                    <Trash2 className="h-4 w-4" /> Xóa sự kiện
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
