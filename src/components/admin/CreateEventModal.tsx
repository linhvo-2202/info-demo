"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { createSchoolEvent } from "@/lib/data-service";
import type {
  EventCategory,
  RegistrationType,
  TeacherProfile
} from "@/types/models";

interface CreateEventModalProps {
  teacher: TeacherProfile;
  onClose: () => void;
  onCreated: (eventId: string) => void;
}

export default function CreateEventModal({
  teacher,
  onClose,
  onCreated
}: CreateEventModalProps) {
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<EventCategory>("SPORTS");
  const [registrationType, setRegistrationType] =
    useState<RegistrationType>("INDIVIDUAL");
  const [eventDate, setEventDate] = useState("");
  const [location, setLocation] = useState("");
  const [deadline, setDeadline] = useState("");
  const [maxSlots, setMaxSlots] = useState<number>(20);
  const [maxPerClass, setMaxPerClass] = useState<string>("");
  const [targetGrades, setTargetGrades] = useState<number[]>([6, 7, 8, 9]);
  const [allowWaitlist, setAllowWaitlist] = useState(true);
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function toggleGrade(grade: number) {
    setTargetGrades((prev) =>
      prev.includes(grade) ? prev.filter((g) => g !== grade) : [...prev, grade]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (targetGrades.length === 0) {
      setError("Vui lòng chọn ít nhất 1 Khối được tham gia.");
      return;
    }
    setError(null);
    setSaving(true);
    try {
      const id = await createSchoolEvent(teacher, {
        title,
        category,
        registrationType,
        eventDate,
        location,
        deadline,
        maxSlots: Number(maxSlots),
        maxPerClass: maxPerClass ? Number(maxPerClass) : null,
        targetGrades,
        allowWaitlist,
        description
      });
      onCreated(id);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Không thể tạo hoạt động mới."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              ➕ Tạo Hoạt Động Ngoại Khóa Mới
            </h2>
            <p className="text-xs text-slate-500">
              Người tạo & trực tiếp quản lý: <strong>{teacher.fullName}</strong>{" "}
              ({teacher.department})
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-full bg-slate-100 p-2 text-slate-500 hover:bg-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-4 overflow-y-auto p-6 text-xs sm:text-sm"
        >
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-700">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1 block font-bold text-slate-700">
              Tên hoạt động / cuộc thi *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="VD: Giải Cầu Lông Học Sinh Toàn Trường 2027"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 outline-none focus:border-violet-600"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-bold text-slate-700">
                Danh mục *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as EventCategory)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 outline-none focus:border-violet-600"
              >
                <option value="SPORTS">⚽ Thể thao</option>
                <option value="ARTS">🎨 Văn nghệ - Mỹ thuật</option>
                <option value="STEM">🔬 Học thuật - STEM</option>
                <option value="VOLUNTEER">🌱 Tình nguyện - Đội</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block font-bold text-slate-700">
                Hình thức đăng ký *
              </label>
              <select
                value={registrationType}
                onChange={(e) =>
                  setRegistrationType(e.target.value as RegistrationType)
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 outline-none focus:border-violet-600"
              >
                <option value="INDIVIDUAL">👤 Cá nhân</option>
                <option value="TEAM">👥 Theo đội / nhóm</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block font-bold text-slate-700">
                Thời gian diễn ra *
              </label>
              <input
                type="text"
                required
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                placeholder="VD: 07:30 Chủ Nhật, 27/12/2026"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 outline-none focus:border-violet-600"
              />
            </div>

            <div>
              <label className="mb-1 block font-bold text-slate-700">
                Địa điểm *
              </label>
              <input
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="VD: Nhà đa năng trường"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 outline-none focus:border-violet-600"
              />
            </div>

            <div>
              <label className="mb-1 block font-bold text-slate-700">
                Hạn chót đăng ký
              </label>
              <input
                type="text"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                placeholder="VD: 24/12/2026"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 outline-none focus:border-violet-600"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block font-bold text-slate-700">
                  Tổng chỉ tiêu *
                </label>
                <input
                  type="number"
                  min={1}
                  max={1000}
                  required
                  value={maxSlots}
                  onChange={(e) => setMaxSlots(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 outline-none focus:border-violet-600"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold text-slate-700">
                  Tối đa / lớp
                </label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={maxPerClass}
                  onChange={(e) => setMaxPerClass(e.target.value)}
                  placeholder="Không GH"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 outline-none focus:border-violet-600"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block font-bold text-slate-700">
              Khối lớp được phép tham gia *
            </label>
            <div className="flex flex-wrap gap-3">
              {[6, 7, 8, 9].map((g) => {
                const checked = targetGrades.includes(g);
                return (
                  <label
                    key={g}
                    className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2 font-bold transition ${
                      checked
                        ? "border-violet-600 bg-violet-50 text-violet-800"
                        : "border-slate-200 bg-slate-50 text-slate-500"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleGrade(g)}
                      className="accent-violet-600"
                    />
                    Khối {g}
                  </label>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-1 block font-bold text-slate-700">
              Thể lệ, nội dung & dụng cụ cần chuẩn bị *
            </label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Mô tả chi tiết thể lệ để học sinh và phụ huynh nắm rõ..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 outline-none focus:border-violet-600"
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={allowWaitlist}
              onChange={(e) => setAllowWaitlist(e.target.checked)}
              className="h-4 w-4 accent-violet-600"
            />
            Cho phép học sinh đăng ký vào Danh sách dự bị khi đã đủ chỉ tiêu
          </label>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2.5 font-bold text-slate-600 hover:bg-slate-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-violet-600 px-5 py-2.5 font-extrabold text-white shadow-sm hover:bg-violet-700 disabled:opacity-50"
            >
              {saving ? "Đang tạo..." : "🚀 Đăng hoạt động lên cổng trường"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
